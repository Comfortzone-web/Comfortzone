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
    textCalls.push({ value: String(value), x, y, options, fontSize: this._fontSize });
    return super.text(value, x, y, options);
  }

  image(source, x, y, options) {
    imageCalls.push(path.basename(source));
    return super.image(source, x, y, options);
  }
}

const render = vm.runInNewContext(
  `${source.slice(start, end)}\ndeliveryNotePdfBuffer`,
  {
    PDFDocument: RecordingPdf,
    fs,
    path,
    PUBLIC: path.join(root, "public"),
    todayISO: () => "2026-11-25",
    money: value => Number(value).toFixed(2),
    Buffer
  }
);

async function sample(name, projectName, deliveryLocation, customerName = "Marco Electromechanical Contracting LLC", lines = [{ modelNo: "FWW1200VANLEH-AOAE", description: "DAIKIN CHW FCU", qtyGoingOut: 2 }]) {
  textCalls = [];
  imageCalls = [];
  const buffer = await render({ deliveryNote: {
    dnNo: "DN-1913",
    date: "2026-11-25",
    customerName,
    projectName,
    deliveryLocation,
    lines
  } });
  const outputDir = process.env.DELIVERY_NOTE_PDF_QA_OUTPUT_DIR;
  if (outputDir) {
    fs.mkdirSync(outputDir, { recursive: true });
    fs.writeFileSync(path.join(outputDir, `delivery-challan-${name}.pdf`), buffer);
  }
  return { buffer, calls: textCalls, images: imageCalls };
}

test("delivery challan aligns heading and detail columns, and expands for long values", async () => {
  const short = await sample("short", "Warehouse VRV Replacement", "Dubai Investment Park");
  const long = await sample("long",
    "Warehouse VRV Replacement and Mechanical Equipment Supply for the North and South Building Wings ".repeat(2),
    "Dubai Investment Park, Building 14, North Loading Bay, Ground Floor, Unit 25, Opposite the Main Service Entrance ".repeat(2));
  const tallCustomer = await sample("tall-customer", "Warehouse VRV Replacement", "Dubai Investment Park",
    "Marco Electromechanical Contracting and Construction Services LLC ".repeat(5));

  for (const { buffer, calls, images } of [short, long, tallCustomer]) {
    assert.equal(buffer.subarray(0, 4).toString(), "%PDF");
    assert.ok(images.includes("letterhead-full.jpg"));
    const pageCount = (buffer.toString("latin1").match(/\/Type \/Page\b/g) || []).length;
    assert.equal(images.filter(image => image === "quotation-footer.jpg").length, pageCount);
    assert.equal(calls.find(call => call.value === "DELIVERY CHALLAN").y, 134);
    assert.equal(calls.find(call => call.value === "DELIVERY CHALLAN").fontSize, 20);
    assert.equal(calls.find(call => call.value === "Challan Date").x, 308);
    assert.deepEqual(calls.filter(call => call.value === ":").map(call => call.x), [414, 414, 414]);
    assert.equal(calls.find(call => call.value.startsWith("Warehouse VRV Replacement")).x, 422);
    assert.equal(calls.find(call => call.value.startsWith("Dubai Investment Park")).x, 422);
    const receiverFields = ["Receiver Name & Number", "Date & Signature"].map(label => calls.find(call => call.value === label));
    assert.ok(receiverFields.every(Boolean));
    assert.ok(receiverFields.every(call => call.x === 331));
    assert.equal(receiverFields[1].y - receiverFields[0].y, 44);
    assert.ok(receiverFields[0].y >= 542);
    assert.ok(receiverFields[1].y < 700);
    assert.ok(!calls.some(call => call.value === "Receiver Number"));
  }

  const tableY = result => result.calls.find(call => call.value === "Model / Description").y;
  assert.ok(tableY(short) < 350 + 8);
  assert.ok(tableY(long) > tableY(short) + 20);
  assert.ok(tableY(tallCustomer) > tableY(short));
});

test("delivery challan table keeps long item descriptions within paginated rows", async () => {
  const lines = Array.from({ length: 24 }, (_, index) => ({
    modelNo: `MODEL-${String(index + 1).padStart(3, "0")}`,
    description: "Indoor equipment supplied for the replacement project and checked against the delivery schedule.",
    qtyGoingOut: index + 1
  }));
  const result = await sample("multipage", "Warehouse VRV Replacement", "Dubai Investment Park", "Marco Electromechanical Contracting LLC", lines);
  const pages = (result.buffer.toString("latin1").match(/\/Type \/Page\b/g) || []).length;
  assert.ok(pages >= 2);
  assert.equal(result.images.filter(image => image === "letterhead-full.jpg").length, pages);
  assert.equal(result.images.filter(image => image === "quotation-footer.jpg").length, pages);
  assert.equal(result.calls.filter(call => call.value === "Model / Description").length, pages);
  assert.ok(result.calls.some(call => call.value === "MODEL-024"));
});
