import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const catalogue = fs.readFileSync(path.join(root, "lib", "catalog.ts"), "utf8");
const business = fs.readFileSync(path.join(root, "lib", "business.ts"), "utf8");

test("catalogue includes every requested sellable product", () => {
  assert.equal((catalogue.match(/id: "/g) ?? []).length, 18);
  assert.equal((catalogue.match(/category: "fresh"/g) ?? []).length, 9);
  assert.equal((catalogue.match(/category: "mix"/g) ?? []).length, 6);
  assert.equal((catalogue.match(/category: "grow-kit"/g) ?? []).length, 1);
  assert.equal((catalogue.match(/category: "grow-rack"/g) ?? []).length, 2);
});

test("every catalogue image exists and is non-empty", () => {
  const imagePaths = [...catalogue.matchAll(/image: "(\/images\/products\/[^"]+)"/g)].map((match) => match[1]);
  assert.equal(imagePaths.length, 18);
  for (const imagePath of imagePaths) {
    const filePath = path.join(root, "public", imagePath.replace(/^\/images\//, "images/"));
    assert.ok(fs.existsSync(filePath), `${imagePath} is missing`);
    assert.ok(fs.statSync(filePath).size > 10_000, `${imagePath} is unexpectedly small`);
  }
});

test("business contact data uses the approved number and Noida location", () => {
  assert.match(business, /phone: "8130377588"/);
  assert.match(business, /Sector 150, Noida, Uttar Pradesh, India/);
});

test("fresh varieties share the central introductory price", () => {
  const freshEntries = catalogue.split("category: \"fresh\"").slice(1, 10);
  assert.equal(freshEntries.length, 9);
  freshEntries.forEach((entry) => assert.match(entry, /price: 199/));
});
