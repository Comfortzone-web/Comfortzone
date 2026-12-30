const assert = require("node:assert/strict");
const test = require("node:test");
const sharp = require("sharp");
const { extractOfficeReport, matchReportTechnicians, REPORT_FIELDS } = require("../maintenance-report-extraction");

const region = { left: 0.1, top: 0.1, right: 0.85, bottom: 0.25 };
const entry = (value, confidence = "high", evidence = value) => ({ value, confidence, evidence, blank: false, region });
const emptyFields = () => Object.fromEntries([...REPORT_FIELDS, "unitType"].map(key => [key, { ...entry("", "unreadable"), blank: true }]));
const store = {
  customers: [{ name: "Cedar Villa" }], contracts: [{ number: "AMC-1", site: "West Annex", units: [{ reference: "AHU-02" }] }],
  workOrders: [], technicians: [{ name: "Sample Technician" }], reports: [{
    status: "Approved", reviewedAt: "2026-12-28", extraction: { corrections: [{
      field: "modelNumber", before: "RXQ12AV", after: "RXQ12AY", at: "2026-12-27"
    }] }
  }]
};
async function sampleReport() {
  const page = Buffer.from(`<svg width="1000" height="1400" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="shadow"><stop stop-color="#a8a5a0"/><stop offset="1" stop-color="#fff"/></linearGradient></defs>
    <rect width="100%" height="100%" fill="url(#shadow)"/>
    <g font-family="cursive" font-style="italic" font-size="31" fill="#173657">
      <text x="130" y="135">Service report SR-0407</text>
      <text x="135" y="205">Customer: Cedar Villa</text>
      <text x="136" y="270">Model: RXQ12AY</text>
      <text x="140" y="376">Work: cleared drain pan</text>
      <text x="142" y="442">Materials: filter x2</text>
    </g><rect x="125" y="482" width="24" height="24" fill="none" stroke="#333"/></svg>`);
  return sharp(page).rotate(90).jpeg({ quality: 80 }).toBuffer();
}

test("shadowed rotated report sends a corrected view and targeted crops, and leaves conflicts blank", async () => {
  const bytes = await sampleReport(), copy = Buffer.from(bytes), requests = [];
  const result = await extractOfficeReport(bytes, { mimeType: "image/jpeg" }, store, {
    vision: async (_model, content, schema) => {
      requests.push({ content, schema });
      if (requests.length === 1) return {
        rotation: 270, corners: [{ x: .04, y: .05 }, { x: .91, y: .07 }, { x: .94, y: .9 }, { x: .05, y: .95 }],
        fields: { ...emptyFields(), reportNumber: entry("SR-0407"), customerName: entry("Ceder Villa", "uncertain"),
          modelNumber: entry("", "unreadable", "RXQ12A"), serialNumber: entry("12345", "high", "serial label"),
          serviceDate: entry("2026-02-30", "high", "30/02/2026"), materialsUsed: entry("filter x2"),
          workCarriedOut: entry("cleared drain pan"), jobCompletion: entry("", "unreadable") },
        checkboxes: [{ label: "Completed", state: "unchecked" }], tableRows: [{ section: "Materials", cells: ["Filter", "2", ""] }]
      };
      return { reportNumber: entry("SR-0407"), customerName: entry("Cedar Villa"), modelNumber: entry("RXQ12AY"),
        serialNumber: entry("", "unreadable"), serviceDate: entry("", "unreadable"), materialsUsed: entry("filter x2"),
        workCarriedOut: entry("cleared drain pan"), jobCompletion: entry("", "unreadable") };
    }
  });
  assert.deepEqual(bytes, copy);
  assert.equal(requests.length, 2);
  assert.equal(result.passes, 2);
  assert(result.crops > 0);
  const images = requests[1].content.filter(item => item.type === "input_image");
  assert(images.length > 1);
  const corrected = await sharp(Buffer.from(images[0].image_url.split(",")[1], "base64")).metadata();
  assert(corrected.height > corrected.width);
  assert.match(requests[1].content[0].text, /RXQ12AY/);
  assert.equal(result.fields.modelNumber, "RXQ12AY");
  assert.equal(result.fields.customerName, "");
  assert.equal(result.confidence.customerName.level, "uncertain");
  assert.equal(result.suggestions.customerName[0].value, "Cedar Villa");
  for (const field of ["serviceDate", "serialNumber", "jobCompletion"]) assert.equal(result.fields[field], "");
  assert.equal(result.checkboxes[0].state, "unchecked");
  assert.deepEqual(result.tableRows[0].cells, ["Filter", "2", ""]);
});

test("clear PDF fields use one pass, while blank fields remain blank", async () => {
  let requests = 0;
  const result = await extractOfficeReport(Buffer.from("%PDF synthetic"), { mimeType: "application/pdf", originalName: "sample.pdf" }, store, {
    vision: async (_model, content) => {
      requests++;
      assert.equal(content[1].type, "input_file");
      return { rotation: 0, corners: [], fields: { ...emptyFields(), reportNumber: entry("1234"),
        serviceDate: entry("2026-12-27", "high", "27/12/2026"), workCarriedOut: entry("Cleaned filters.") } };
    }
  });
  assert.equal(requests, 1);
  assert.equal(result.fields.serviceDate, "2026-12-27");
  assert.equal(result.fields.customerName, "");
  assert.equal(result.confidence.customerName.blank, true);
});

test("verification outage preserves supported readings and holds uncertain entries for review", async () => {
  let requests = 0;
  const result = await extractOfficeReport(await sampleReport(), { mimeType: "image/jpeg" }, store, {
    vision: async () => {
      if (++requests === 2) throw Error("offline");
      return { rotation: 0, corners: [], fields: { ...emptyFields(), reportNumber: entry("SR-0407"),
        customerName: entry("Ceder Villa", "uncertain") } };
    }
  });
  assert.equal(result.fields.reportNumber, "SR-0407");
  assert.equal(result.fields.customerName, "");
  assert.equal(result.verificationFailed, true);
});
test("single-page scanned PDFs support high-resolution verification crops", async () => {
  const { PDFDocument } = require("pdf-lib");
  const scan = await sampleReport();
  const document = await PDFDocument.create();
  const page = document.addPage([595, 842]);
  const embedded = await document.embedJpg(scan);
  page.drawImage(embedded, { x: 0, y: 0, width: 595, height: 842 });
  const pdf = Buffer.from(await document.save());
  const result = await extractOfficeReport(pdf, { mimeType: "application/pdf", originalName: "scanned.pdf" }, store, {
    vision: async (_model, content) => {
      assert.equal(content[1].type, "input_image");
      if (content.length === 2) return { rotation: 0, corners: [], fields: { ...emptyFields(), reportNumber: entry("", "unreadable", "SR-04") } };
      assert(content.some(item => item.text === "Crop for Report number"));
      return { reportNumber: entry("SR-0407") };
    }
  });
  assert.equal(result.fields.reportNumber, "SR-0407");
  assert.equal(result.crops, 2);
});


test("technician matching leaves ambiguous and short unknown names as written", () => {
  const roster = [{ name: "Hasan Khan" }, { name: "Hasin Khan" }, { name: "Ali" }, { name: "Manir Hussain" }];
  assert.equal(matchReportTechnicians("Hasen Khan, Aly, Sam Outside", roster), "Hasen Khan, Aly, Sam Outside");
  assert.equal(matchReportTechnicians("hasin khan, ALI", roster), "Hasin Khan, Ali");
  assert.equal(matchReportTechnicians("Manir Khan, Mamir Khan", roster), "Manir Hussain");
  assert.equal(matchReportTechnicians("Manir Khan", [{ name: "Manir Hussain" }, { name: "Manir Ahmed" }]), "Manir Khan");
});


test("grammar cleanup preserves the transcription and rejects changed quantities and negatives", async () => {
  const result = await extractOfficeReport(Buffer.from("%PDF synthetic"), { mimeType: "application/pdf", originalName: "sample.pdf" }, store, {
    vision: async (_model, content) => {
      assert.match(content[0].text, /every filled row in the Technician column/);
      return { rotation: 0, corners: [], fields: { ...emptyFields(),
        workCarriedOut: { ...entry("Unit is runing proper."), polished: "The unit is running properly." },
        materialsUsed: { ...entry("2 capstor"), polished: "3 capacitors" },
        remarks: { ...entry("Staff room unit not cooling."), polished: "The staff room unit is cooling." }
      } };
    }
  });
  assert.equal(result.fields.workCarriedOut, "Unit is runing proper.");
  assert.deepEqual(result.polishedNarratives, { workCarriedOut: "The unit is running properly." });
  assert.equal(result.fields.materialsUsed, "2 capstor");
  assert.match(result.fields.remarks, /not cooling/);
});


test("a work section initially marked blank is reread with a broad continuation crop", async () => {
  let calls = 0;
  const notes = "Attend the call for compressor replacement.\nWe check the unit, replace the compressor, do vacuum and fill the gas. The unit is running properly.";
  const result = await extractOfficeReport(await sampleReport(), { mimeType: "image/jpeg" }, store, {
    vision: async (_model, content, schema) => {
      if (++calls === 1) return { rotation: 0, corners: [], fields: emptyFields() };
      assert(schema.properties.workCarriedOut);
      assert(content.some(item => item.text === "Crop for Work carried out"));
      const image = content.filter(item => item.type === "input_image").pop();
      const dimensions = await sharp(Buffer.from(image.image_url.split(",")[1], "base64")).metadata();
      assert(dimensions.width > 400);
      assert(dimensions.height > 400);
      return { workCarriedOut: { ...entry(notes), polished: "Attended the call for compressor replacement. Checked the unit, replaced the compressor, performed vacuuming, and charged the gas. The unit is running properly." } };
    }
  });
  assert.equal(result.fields.workCarriedOut, notes);
  assert.match(result.polishedNarratives.workCarriedOut, /charged the gas/);
  assert.equal(result.passes, 2);
  assert.equal(result.confidence.workCarriedOut.level, "high");
});

test("partly legible work and differing transcriptions stay visible with a review flag", async () => {
  let calls = 0;
  const notes = "Replaced compressor. [unreadable] The unit is running.";
  const result = await extractOfficeReport(await sampleReport(), { mimeType: "image/jpeg" }, store, {
    vision: async () => ++calls === 1
      ? { rotation: 0, corners: [], fields: { ...emptyFields(), workCarriedOut: entry(notes, "uncertain") } }
      : { workCarriedOut: entry("Replaced compressor. Charged refrigerant. Unit is running.") }
  });
  assert.match(result.fields.workCarriedOut, /Replaced compressor/);
  // The focused rereading can resolve an uncertain first reading.
  assert.equal(result.confidence.workCarriedOut.level, "high");

  calls = 0;
  const conflict = await extractOfficeReport(await sampleReport(), { mimeType: "image/jpeg" }, store, {
    vision: async () => ++calls === 1
      ? { rotation: 0, corners: [], fields: { ...emptyFields(), workCarriedOut: entry("Replaced compressor."), remarks: entry("Check again", "uncertain") } }
      : { remarks: entry("", "unreadable") }
  });
  assert.equal(conflict.fields.remarks, "Check again");
  assert.equal(conflict.confidence.remarks.level, "uncertain");
});

test("an empty or unreadable work section remains empty after the focused rereading", async () => {
  const result = await extractOfficeReport(await sampleReport(), { mimeType: "image/jpeg" }, store, {
    vision: async (_model, _content, schema) => schema.properties.fields
      ? { rotation: 0, corners: [], fields: emptyFields() }
      : { workCarriedOut: { ...entry("", "unreadable"), blank: true } }
  });
  assert.equal(result.fields.workCarriedOut, "");
  assert.equal(result.fields.materialsUsed, "");
  assert.equal(result.passes, 2);
});

test("written unit type and refrigerant fill an empty model without replacing a written model or guessing equipment", async () => {
  for (const scenario of [
    { unitType: entry("VRF"), refrigerant: entry("410"), expected: "VRF / 410" },
    { unitType: entry("Split"), expected: "Split" },
    { refrigerant: entry("R-32"), expected: "R-32" },
    { unitType: entry("VRF"), refrigerant: entry("410"), modelNumber: entry("RXQ12AY"), expected: "RXQ12AY" },
    { unitType: entry("VRF", "uncertain"), expected: "" },
    { unitType: entry("VRF", "high", "different writing"), expected: "" },
    { expected: "" }
  ]) {
    const { expected, ...written } = scenario;
    const result = await extractOfficeReport(Buffer.from("%PDF synthetic"), { mimeType: "application/pdf", originalName: "sample.pdf" }, store, {
      vision: async (_model, _content, schema) => schema.properties.fields
        ? { rotation: 0, corners: [], fields: { ...emptyFields(), workCarriedOut: entry("Checked the unit."), ...written } }
        : { unitType: entry("", "unreadable") }
    });
    assert.equal(result.fields.modelNumber, expected);
    assert.equal(result.fields.refrigerant, written.refrigerant?.value || "");
    assert.deepEqual(Object.keys(result.fields), REPORT_FIELDS, "retain the existing saved report schema");
  }
});
