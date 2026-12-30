const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "..", "server.js"), "utf8");
const configuration = source.slice(source.indexOf("const SUPABASE_URL ="), source.indexOf("const DEFAULT_PURCHASE_NOTES ="));
const initialization = source.slice(source.indexOf("if ((SUPABASE_URL || SUPABASE_KEY)"), source.indexOf("const estimationApi ="));
function clients(env) {
  const calls = [];
  vm.runInNewContext(configuration + initialization, {
    process: { env },
    createClient: (url, key) => { const client = { url, key }; calls.push(client); return client; }
  });
  return calls;
}

test("shared database uses the private server key while dedicated clients keep their own credentials", () => {
  const calls = clients({ SUPABASE_URL: "https://example.supabase.co", SUPABASE_KEY: "public-test-key",
    SUPABASE_ADMINISTRATION_KEY: "private-test-key", SUPABASE_CHEQUE_STORAGE_KEY: "cheque-test-key" });
  assert.equal(calls[0].key, "private-test-key");
  assert.equal(calls[1].key, "cheque-test-key");
  assert.equal(calls[2].key, "private-test-key");
  assert(!calls.some(client => client.key === "public-test-key"));
});

test("legacy server-key deployments and local filesystem mode remain supported", () => {
  assert.equal(clients({ SUPABASE_URL: "https://example.supabase.co", SUPABASE_KEY: "legacy-service-test-key" })[0].key,
    "legacy-service-test-key");
  assert.equal(clients({}).length, 0);
});
