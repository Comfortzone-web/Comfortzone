"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const PDFDocument = require("pdfkit");

const root = path.join(__dirname, "..");
const source = fs.readFileSync(path.join(root, "server.js"), "utf8");
const start = source.indexOf("function deliveryChallanNo(");
const end = source.indexOf("async function purchaseOrderPdfBuffer(", start);
assert.ok(start >= 0 && end > start);

let textCalls = [];
let imageCalls = [];
class RecordingPdf extends PDFDocument {
  text(value, x, y, options) {
    textCalls.push({ value: String(value), x, y, options });
    return super.text(value, x, y, options);
  }

  image(sourcePath, x, y, options) {
    imageCalls.push(path.basename(sourcePath));
    return super.image(sourcePath, x, y, options);
  }
}

const render = vm.runInNewContext(
  `${source.slice(start, end)}\nreturnDeliveryNotePdfBuffer`,
  {
    PDFDocument: RecordingPdf,
    fs,
    path,
    PUBLIC: path.join(root, "public"),
    todayISO: () => "2026-12-08",
    Buffer
  }
);

async function sample(name, note) {
  textCalls = [];
  imageCalls = [];
  const buffer = await render(note);
  const outputDir = process.env.RETURN_DELIVERY_NOTE_PDF_QA_OUTPUT_DIR;
  if (outputDir) {
    fs.mkdirSync(outputDir, { recursive: true });
    fs.writeFileSync(path.join(outputDir, `return-delivery-note-${name}.pdf`), buffer);
  }
  return { buffer, calls: textCalls, images: imageCalls };
}

test("return delivery note uses the Delivery Note letterhead and footer", async () => {
  const result = await sample("sample", {
    rdnNo: "RDN-0002", date: "2026-12-08", deliveryNoteNo: "DN-2075",
    customerName: "IWIN Electrical and Plumbing Works LLC", projectName: "Warehouse VRV",
    status: "Confirmed", notes: "Two units received back at the warehouse.",
    lines: [
      { modelNo: "FXSQ25A", description: "VRV indoor unit - Czech Republic", qty: 2, usableQty: 2 },
      { modelNo: "BHFP22P1006", description: "REFNETS - ODU - INDIA", qty: 3, usableQty: 1 }
    ]
  });
  assert.equal(result.buffer.subarray(0, 4).toString(), "%PDF");
  assert.equal(result.images.filter(image => image === "letterhead-full.jpg").length, 1);
  assert.equal(result.images.filter(image => image === "quotation-footer.jpg").length, 1);
  for (const value of ["RETURN DELIVERY NOTE", "Return Delivery Note# RDN-0002", "Return From", "Original DN", "DN-2075", "Model / Description", "Returned Qty", "Notes", "Date & Signature"]) {
    assert.ok(result.calls.some(call => call.value === value), value);
  }
  assert.ok(!result.calls.some(call => call.value === "Total Units"));
  assert.ok(!result.calls.some(call => call.value === "Usable Qty"));
  assert.ok(!result.calls.some(call => call.value === "Received at warehouse by"));
  assert.equal(result.calls.find(call => call.value === "RETURN DELIVERY NOTE").y, 136);
  assert.ok(Math.abs(result.calls.find(call => call.value === "Return Date").x - (595.28 - 46 - 76 - 90)) < 0.01);
  for (const value of ["08 Dec 2026", "DN-2075", "Warehouse VRV", "Confirmed"]) {
    const call = result.calls.find(call => call.value === value);
    assert.ok(Math.abs(call.x - (595.28 - 46 - 76)) < 0.01);
    assert.notEqual(call.options.align, "right");
    assert.ok(Math.abs(call.x + call.options.width - (595.28 - 46)) < 0.01);
  }
  assert.ok(result.calls.some(call => call.value === "2" && call.x === 439));
});

test("blank notes do not add a Notes section", async () => {
  const result = await sample("blank-notes", {
    rdnNo: "RDN-0003", date: "2026-12-08", customerName: "Sample Customer",
    notes: "  \n  ", lines: [{ modelNo: "FXSQ25A", qty: 1, usableQty: 1 }]
  });
  assert.ok(!result.calls.some(call => call.value === "Notes"));
  assert.ok(!result.calls.some(call => call.value === "Usable Qty"));
});

test("long return notes and item lists repeat the page artwork", async () => {
  const result = await sample("multipage", {
    rdnNo: "RDN-0088", date: "2026-12-08", customerName: "Long Customer Name and Mechanical Contracting LLC",
    projectName: "Warehouse Refurbishment and Air Conditioning Replacement", status: "Draft",
    notes: "Checked quantity and condition at the warehouse. ".repeat(150),
    lines: Array.from({ length: 26 }, (_, index) => ({
      modelNo: `MODEL-${String(index + 1).padStart(3, "0")}`,
      description: "Indoor equipment returned from project site after inspection.", qty: 2, usableQty: 1
    }))
  });
  const pages = (result.buffer.toString("latin1").match(/\/Type \/Page\b/g) || []).length;
  assert.ok(pages >= 3);
  assert.equal(result.images.filter(image => image === "letterhead-full.jpg").length, pages);
  assert.equal(result.images.filter(image => image === "quotation-footer.jpg").length, pages);
  const project = result.calls.find(call => call.value === "Warehouse Refurbishment and Air Conditioning Replacement");
  const status = result.calls.find(call => call.value === "Status");
  assert.equal(project.options.width, 145);
  assert.ok(Math.abs(project.x + project.options.width - (595.28 - 46)) < 0.01);
  assert.ok(status.y > project.y + 20, "long project details should wrap before the status row");
  assert.ok(result.calls.some(call => call.value === "Notes (continued)"));
  assert.ok(result.calls.some(call => call.value === "Date & Signature"));
});
