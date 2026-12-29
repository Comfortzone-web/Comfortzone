const fs = require("node:fs/promises");
const path = require("node:path");
const { askVision, extractOfficeReport, REPORT_FIELDS } = require("../maintenance-report-extraction");

function score(expected, fields, confidence = {}) {
  const normalize = value => String(value || "").trim().replace(/\s+/g, " ");
  const rows = Object.entries(expected).map(([field, value]) => {
    const truth = normalize(value), actual = normalize(fields[field]);
    return { field, correct: actual === truth, blankReference: !truth,
      falseFill: !truth && !!actual, review: confidence[field]?.level || null };
  });
  return rows;
}

async function main() {
  const manifestPath = process.argv[2];
  if (!manifestPath) throw Error("Provide a benchmark JSON manifest containing files and verified field values.");
  if (!process.env.OPENAI_API_KEY) throw Error("OPENAI_API_KEY is required for live accuracy and latency measurements.");
  const cases = JSON.parse(await fs.readFile(manifestPath, "utf8"));
  const metrics = { before: [], after: [] };
  const store = { customers: [], contacts: [], contracts: [], workOrders: [], technicians: [], reports: [] };
  const baselineSchema = { type: "object", additionalProperties: false, required: REPORT_FIELDS,
    properties: Object.fromEntries(REPORT_FIELDS.map(key => [key, { type: "string" }])) };
  const baselineModel = process.env.OPENAI_MODEL || "gpt-4.1-mini";
  const samples = [];

  for (const sample of cases) {
    if (!sample.expected || !Object.keys(sample.expected).length || Object.keys(sample.expected).some(key => !REPORT_FIELDS.includes(key)))
      throw Error("Each benchmark sample needs manually verified Service Report fields.");
    const filename = path.resolve(path.dirname(manifestPath), sample.file);
    const bytes = await fs.readFile(filename);
    const file = { originalName: path.basename(filename), mimeType: sample.mimeType };
    const dataUrl = `data:${file.mimeType};base64,${bytes.toString("base64")}`;
    const input = file.mimeType === "application/pdf"
      ? { type: "input_file", filename: file.originalName, file_data: dataUrl } : { type: "input_image", image_url: dataUrl };
    const started = Date.now();
    const baseline = await askVision(baselineModel, [{ type: "input_text", text:
      "Extract only fields clearly visible in this HVAC service report. Use YYYY-MM-DD for serviceDate when the date is clear. Return empty strings for missing or unreadable fields. Never infer or invent values. Keep uncertain fields empty. Return JSON only." }, input], baselineSchema, 50000);
    const elapsedBefore = Date.now() - started;
    const next = await extractOfficeReport(bytes, file, store);
    const before = score(sample.expected, baseline);
    const after = score(sample.expected, next.fields, next.confidence);
    metrics.before.push(...before);
    metrics.after.push(...after);
    samples.push({ sample: samples.length + 1, baselineMs: elapsedBefore, newMs: next.durationMs,
      passes: next.passes, crops: next.crops, verificationFailed: next.verificationFailed, before, after });
  }
  const tally = rows => {
    const present = rows.filter(row => !row.blankReference);
    return { correctNonblank: present.filter(row => row.correct).length, nonblankFields: present.length,
      correctlyBlank: rows.filter(row => row.blankReference && row.correct).length,
      falseFills: rows.filter(row => row.falseFill).length,
      percentCorrectNonblank: present.length ? Math.round(1000 * present.filter(row => row.correct).length / present.length) / 10 : null };
  };
  console.log(JSON.stringify({ baselineModel, extractionModel: process.env.MAINTENANCE_VISION_MODEL || "gpt-5.4-mini",
    before: tally(metrics.before), after: tally(metrics.after), samples }, null, 2));
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
