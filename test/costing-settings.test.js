const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const net = require("node:net");
const { spawn } = require("node:child_process");

async function freePort() {
  const probe = net.createServer();
  await new Promise(resolve => probe.listen(0, "127.0.0.1", resolve));
  const port = probe.address().port;
  await new Promise(resolve => probe.close(resolve));
  return port;
}

test("Costing settings control new sheets and lock every Price List mutation", { timeout: 30000 }, async () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "cz-costing-settings-"));
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const source = fs.readFileSync(path.join(__dirname, "..", "server.js"), "utf8");
  fs.writeFileSync(path.join(temp, "server.js"), source.replace("const PORTS = [5175, 5176, 5177, 8085];", `const PORTS = [${port}];`));
  fs.mkdirSync(path.join(temp, "data"), { recursive: true });
  fs.writeFileSync(path.join(temp, "data", "costing-sheets.json"), JSON.stringify({
    priceItems: [{ id: "legacy-price", model: "LEGACY-AC", listPrice: 100, multiplier: 1, costPrice: 100, finalPrice: 100 }],
    settings: { priceIncrease: 20, priceListLocked: false },
    sheets: [{ id: "legacy-sheet", title: "Existing Costing", rows: [{ model: "LEGACY-AC", qty: 1, finalPrice: 100, increasedFinalPrice: 120, sellingPrice: 150 }] }],
    activeSheetId: "legacy-sheet"
  }));
  for (const file of fs.readdirSync(path.join(__dirname, "..")).filter(file => file.endsWith(".js") && file !== "server.js")) {
    fs.copyFileSync(path.join(__dirname, "..", file), path.join(temp, file));
  }
  fs.mkdirSync(path.join(temp, "data"), { recursive: true });
  fs.writeFileSync(path.join(temp, "data", "ool-opening.json"), JSON.stringify(require("./fixtures/ool-opening")));
  const server = spawn(process.execPath, ["server.js"], {
    cwd: temp, env: { ...process.env, SUPABASE_URL: "", SUPABASE_KEY: "" }, stdio: ["ignore", "pipe", "pipe"]
  });
  let logs = "";
  server.stdout.on("data", chunk => { logs += chunk; });
  server.stderr.on("data", chunk => { logs += chunk; });
  const request = (cookie, endpoint, method = "GET", body) => fetch(`${base}${endpoint}`, {
    method, headers: { Cookie: cookie || "", ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined
  });
  try {
    for (let attempt = 0; attempt < 50; attempt += 1) {
      if (server.exitCode !== null) throw new Error(logs);
      try { await fetch(`${base}/api/auth/me`); break; } catch {}
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    const login = async (email, password) => {
      const response = await request("", "/api/auth/login", "POST", { email, password });
      assert.equal(response.status, 200, logs);
      return response.headers.get("set-cookie").split(";")[0];
    };
    const admin = await login("admin@comfortzone.local", "admin123");
    const initial = await (await request(admin, "/api/costing")).json();
    assert.deepEqual(initial.settings, { priceListLocked: false });
    assert.equal(initial.priceItems.find(entry => entry.model === "LEGACY-AC").finalPrice, 120);
    assert.equal(initial.sheets.find(entry => entry.id === "legacy-sheet").rows[0].increasedFinalPrice, 120);
    const added = await request(admin, "/api/costing/price-items", "POST", { model: "TEST-AC", finalPrice: 100 });
    assert.equal(added.status, 200);
    const item = (await added.json()).priceItems.find(entry => entry.model === "TEST-AC");
    assert.equal(item.finalPrice, 100);

    assert.equal((await request(admin, "/api/costing/settings", "PUT", { priceListLocked: true })).status, 200);
    assert.equal((await (await request(admin, "/api/costing")).json()).priceItems.find(entry => entry.model === "LEGACY-AC").finalPrice, 120);
    assert.equal((await request(admin, "/api/costing/price-items", "POST", { ...item, finalPrice: 200 })).status, 423);
    assert.equal((await request(admin, `/api/costing/price-items/${item.id}`, "DELETE")).status, 423);
    assert.equal((await request(admin, "/api/costing/price-items/import", "POST")).status, 423);

    const saved = await request(admin, "/api/costing/sheets", "POST", { project: "Test", rows: [] });
    assert.equal(saved.status, 200);
    const sheet = (await saved.json()).sheets[0];
    assert.equal(Object.hasOwn(sheet, "priceIncrease"), false);
    assert.equal(sheet.salesPerson, "Admin User");

    // Costing revisions may share an enquiry without replacing the original sheet.
    const originalResponse = await request(admin, "/api/costing/sheets", "POST", {
      project: "Shared enquiry costing", customer: "Revision Customer", enquiryNo: "EN-COST-1",
      rows: [{model:"TEST-AC",qty:1,sellingPrice:150}]
    });
    assert.equal(originalResponse.status, 200);
    const original = (await originalResponse.json()).sheets.find(entry => entry.project === "Shared enquiry costing");
    const previousVersions = [original];
    for (const revision of [1, 2]) {
      const response = await request(admin, "/api/costing/sheets", "POST", {
        ...original, id: `costing-revision-${revision}`, project: `Shared enquiry costing -R${revision}`,
        rows: [{model:"TEST-AC",qty:revision+1,sellingPrice:175}]
      });
      assert.equal(response.status, 200);
      const state = await response.json();
      const revised = state.sheets.find(entry => entry.id === `costing-revision-${revision}`);
      assert.equal(revised.enquiryNo, original.enquiryNo);
      for (const previous of previousVersions) assert.deepEqual(state.sheets.find(entry => entry.id === previous.id), previous);
      previousVersions.push(revised);
    }

    const staffCreated = await request(admin, "/api/settings/users", "POST", { name: "Sales Staff", email: "costing-staff@example.test", role: "Staff", password: "test-password" });
    assert.equal(staffCreated.status, 200);
    const staff = await login("costing-staff@example.test", "test-password");
    assert.equal((await request(staff, "/api/costing/settings", "PUT", { priceListLocked: false })).status, 403);

    assert.equal((await request(admin, "/api/costing/settings", "PUT", { priceListLocked: false })).status, 200);
    const edited = await request(admin, "/api/costing/price-items", "POST", { ...item, finalPrice: 200 });
    assert.equal(edited.status, 200);
    assert.equal((await edited.json()).priceItems.find(entry => entry.id === item.id).finalPrice, 200);
  } finally {
    server.kill();
    await new Promise(resolve => server.once("exit", resolve));
    fs.rmSync(temp, { recursive: true, force: true });
  }
});
