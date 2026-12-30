const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const sharp = require("sharp");
const { createMaintenanceApi } = require("../maintenance-api");
const { REPORT_FIELDS } = require("../maintenance-report-extraction");

test("office Upload SR saves the original before AI, supports corrections, and protects manual edits during extraction", async () => {
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "maintenance-sr-"));
  const originalFetch = global.fetch, priorKey = process.env.OPENAI_API_KEY;
  const image = await sharp({ create: { width: 120, height: 180, channels: 3, background: "white" } }).jpeg().toBuffer();
  let savedBytes, aiCalls = 0, release, started, hold = false;
  const field = (value, blank = false) => ({ value, evidence: value, blank, confidence: blank ? "unreadable" : "high",
    region: { left: 0, top: 0, right: 0, bottom: 0 } });
  const raw = { rotation: 0, corners: [], sections: [], tableRows: [], checkboxes: [],
    fields: { ...Object.fromEntries([...REPORT_FIELDS, "unitType"].map(key => [key, field("", true)])),
      reportNumber: field("SR-PAPER-17"), customerName: field("Ceder Villa"), refrigerant: field("R-410A"), technicianName: field("Mamir Khan, Outside Engineer"),
      workCarriedOut: { ...field("We change capstor and unit is runing."), polished: "We replaced the capacitor, and the unit is running." } } };
  process.env.OPENAI_API_KEY = "mock-extraction-key";
  global.fetch = async (_url, options) => {
    aiCalls++;
    const verification = !JSON.parse(options.body).text.format.schema.properties.fields;
    if (hold && !verification) await new Promise(resolve => { release = resolve; started(); });
    return { ok: true, json: async () => ({ output_text: JSON.stringify(verification ? { technicianName: raw.fields.technicianName } : raw) }) };
  };
  const api = createMaintenanceApi({
    dataDir, supabase: null, send: (res, status, value) => { res.status = status; res.value = value; },
    readJson: async req => req.body || {}, collect: async req => req.rawBody,
    parseMultipart: bytes => [{ filename: "paper.jpg", body: bytes }],
    saveUpload: async (_scope, _name, bytes) => { savedBytes = Buffer.from(bytes); },
    readUpload: async () => savedBytes
  });
  async function request(method, route, body, rawBody, role = "Admin") {
    const response = {};
    const req = { method, headers: { host: "localhost" }, body, rawBody };
    await api.routeOffice(req, response, new URL(route, "http://localhost"), { role, name: "Office" });
    return response;
  }
  try {
    const url = "/api/maintenance/reports/upload?submit=1&extract=deferred";
    const upload = await request("POST", url, undefined, image);
    assert.equal(upload.status, 201);
    assert.equal(upload.value.report.extraction.status, "pending");
    assert.equal(upload.value.report.extracted.reportNumber, "");
    assert.equal(aiCalls, 0);
    assert.deepEqual(image, savedBytes);

    assert.equal((await request("POST", "/api/maintenance/technicians", { name: "Manir Hussain", phone: "0501111111" })).status, 201);
    const reportUrl = `/api/maintenance/reports/${upload.value.report.id}`;
    assert.equal((await request("POST", reportUrl + "/extract", {}, undefined, "Staff")).status, 403);
    const ready = await request("POST", reportUrl + "/extract");
    assert.equal(ready.status, 200);
    assert.equal(ready.value.number, "SR-PAPER-17");
    assert.equal(ready.value.extraction.status, "ready");
    assert.equal(ready.value.extraction.confidence.refrigerant.level, "high");
    assert.equal(ready.value.extracted.customerName, "Ceder Villa");
    assert.equal(ready.value.extracted.technicianName, "Manir Hussain, Outside Engineer");
    assert.equal(ready.value.extraction.originalFields.technicianName, "Mamir Khan, Outside Engineer");

    assert.equal(ready.value.details.workCarriedOut, "We replaced the capacitor, and the unit is running.");
    assert.equal(ready.value.extraction.originalFields.workCarriedOut, "We change capstor and unit is runing.");
    const edited = await request("PUT", reportUrl, { extracted: { ...ready.value.extracted, customerName: "Cedar Villa" } });
    assert.equal(edited.status, 200);
    assert.equal(edited.value.extraction.status, "reviewed");
    assert.equal(edited.value.extraction.originalFields.customerName, "Ceder Villa");
    assert(edited.value.extraction.corrections.some(entry => entry.field === "customerName" && entry.after === "Cedar Villa"));

    const blankWork = await request("PUT", reportUrl, { extracted: { ...edited.value.extracted, workCarriedOut: "" }, details: { workCarriedOut: "" } });
    const corrections = structuredClone(blankWork.value.extraction.corrections);
    const recovered = await request("POST", reportUrl + "/extract?field=workCarriedOut");
    assert.equal(recovered.value.details.workCarriedOut, "We replaced the capacitor, and the unit is running.");
    assert.equal(recovered.value.extracted.customerName, "Cedar Villa");
    assert.equal(recovered.value.number, "SR-PAPER-17");
    assert.deepEqual(recovered.value.extraction.corrections, corrections);
    const callsBeforeRepeat = aiCalls;
    await request("POST", reportUrl + "/extract?field=workCarriedOut");
    assert.equal(aiCalls, callsBeforeRepeat, "recovery must never overwrite an existing work description");

    const second = await request("POST", url, undefined, image);
    const secondUrl = `/api/maintenance/reports/${second.value.report.id}`;
    hold = true;
    const progress = new Promise(resolve => { started = resolve; });
    const pending = request("POST", secondUrl + "/extract");
    await progress;
    assert.equal((await request("POST", secondUrl + "/extract")).status, 409);
    const manual = await request("PUT", secondUrl, { extracted: { reportNumber: second.value.report.number, customerName: "Manually verified" } });
    assert.equal(manual.status, 200);
    release();
    const late = await pending;
    assert.equal(late.value.extracted.customerName, "Manually verified");
    assert.equal(late.value.extraction.status, "reviewed");
    const recoveryProgress = new Promise(resolve => { started = resolve; });
    const recoveryPending = request("POST", secondUrl + "/extract?field=workCarriedOut");
    await recoveryProgress;
    await request("PUT", secondUrl, { extracted: { reportNumber: second.value.report.number, customerName: "Protected customer" },
      details: { workCarriedOut: "Manually entered work notes" } });
    release();
    const recoveredLate = await recoveryPending;
    assert.equal(recoveredLate.value.details.workCarriedOut, "Manually entered work notes");
    assert.equal(recoveredLate.value.extracted.customerName, "Protected customer");
    assert.deepEqual(image, savedBytes);
  } finally {
    global.fetch = originalFetch;
    if (priorKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = priorKey;
    await fs.rm(dataDir, { recursive: true, force: true });
  }
});
