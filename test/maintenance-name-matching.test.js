const test = require("node:test");
const assert = require("node:assert/strict");
const { customer, technicians } = require("../public/maintenance-name-matching");

test("customer names tolerate extra words, punctuation, order and spelling differences", () => {
  const records = ["Citymax", "Cedar Villa 20", "Gulf Engineering LLC"];
  assert.equal(customer("City Max Hotell", records), "Citymax");
  assert.equal(customer("Citymax Hotel Sharjah", records), "Citymax");
  assert.equal(customer("Citymx Hotel", records), "Citymax");
  assert.equal(customer("20 Ceder Villa - Dubai", records), "Cedar Villa 20");
  assert.equal(customer("Gulf Engineering Trading L.L.C.", records), "Gulf Engineering LLC");
  assert.equal(customer("Cedar Villa 21", records), "");
  assert.equal(customer("Completely different customer", records), "");
  assert.equal(customer("Citymax Hotel", ["Citymax Sharjah", "Citymax Dubai"]), "");
  assert.equal(customer("", records), "");
});

test("technicians match extra names and misspellings without choosing ambiguous colleagues", () => {
  const records = [{name:"Manir Hussain"}, {name:"Hasan Khan"}, {name:"Hasin Khan"}, {name:"Waris"}];
  assert.equal(technicians("Mr. Manir Khan, Mamir Hussain, Wariss", records), "Manir Hussain, Waris");
  assert.equal(technicians("Hasen Khan, Other Engineer", records), "Hasen Khan, Other Engineer");
  assert.equal(technicians("Manir Khan", [{name:"Manir Hussain"},{name:"Manir Ahmed"}]), "Manir Khan");
  assert.equal(technicians("Hasan Ali Khan", records), "Hasan Khan");
});
