import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const REAL_DIR = path.join(ROOT, "public", "assets", "real");
const ASSETS_DIR = path.join(ROOT, "public", "assets");
const STORY_DIR = path.join(ASSETS_DIR, "story");

const STORY_NAMES = [
  "01-portrait",
  "02-hairline",
  "03-scalp",
  "04-follicle",
  "05-anatomy",
];

const REAL_PHOTO_SLOTS = [
  { slot: "Doctor 01", realFile: "doctor-1.webp", fallback: "doctors-01.webp" },
  { slot: "Doctor 02", realFile: "doctor-2.webp", fallback: "doctors-02.webp" },
  { slot: "Doctor 03", realFile: "doctor-3.webp", fallback: "doctors-03.webp" },
  { slot: "Results Case 01 (Before)", realFile: "results-1-before.webp", fallback: "results-01-before.webp" },
  { slot: "Results Case 01 (After)", realFile: "results-1-after.webp", fallback: "results-01-after.webp" },
  { slot: "Results Case 02 (Before)", realFile: "results-2-before.webp", fallback: "results-02-before.webp" },
  { slot: "Results Case 02 (After)", realFile: "results-2-after.webp", fallback: "results-02-after.webp" },
  { slot: "Clinic 01 (Optional real photo override)", realFile: "clinic-1.webp", fallback: "clinics-01.webp", licensedStockOk: true },
  { slot: "Clinic 02 (Optional real photo override)", realFile: "clinic-2.webp", fallback: "clinics-02.webp", licensedStockOk: true },
  { slot: "Clinic 03 (Optional real photo override)", realFile: "clinic-3.webp", fallback: "clinics-03.webp", licensedStockOk: true },
  { slot: "Clinic 04 (Optional real photo override)", realFile: "clinic-4.webp", fallback: "clinics-04.webp", licensedStockOk: true },
  { slot: "Clinic 05 (Optional real photo override)", realFile: "clinic-5.webp", fallback: "clinics-05.webp", licensedStockOk: true },
];

console.log("\n=== Mister Hair Asset Audit ===\n");

let missingRequired = 0;

for (const item of REAL_PHOTO_SLOTS) {
  const realExists = fs.existsSync(path.join(REAL_DIR, item.realFile));
  const fallbackExists = fs.existsSync(path.join(ASSETS_DIR, item.fallback));

  if (realExists) {
    console.log(`[REAL SUPPLIED]  ${item.slot.padEnd(38)} -> /assets/real/${item.realFile}`);
  } else if (item.licensedStockOk && fallbackExists) {
    console.log(`[STOCK INTERIOR] ${item.slot.padEnd(38)} -> /assets/${item.fallback} (or drop /assets/real/${item.realFile})`);
  } else {
    missingRequired++;
    console.log(`[PLACEHOLDER]    ${item.slot.padEnd(38)} -> needs /public/assets/real/${item.realFile}`);
  }
}

const storyOk = STORY_NAMES.filter(
  (n) =>
    fs.existsSync(path.join(STORY_DIR, `${n}.webp`)) &&
    fs.existsSync(path.join(STORY_DIR, `${n}-m.webp`))
).length;

console.log(`\n5-Stage Story WebPs: ${storyOk}/${STORY_NAMES.length} pairs ready`);
console.log(`Required [REAL PHOTO NEEDED] slots still pending: ${missingRequired}\n`);
