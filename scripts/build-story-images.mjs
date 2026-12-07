import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, "assets-source", "story");
const OUT_DIR = path.join(ROOT, "public", "assets", "story");

fs.mkdirSync(OUT_DIR, { recursive: true });

const STORY_FILES = [
  {
    out: "01-portrait",
    candidates: [
      "Gemini_Generated_Image_21vl0q21vl0q21vl.png",
      "01-portrait.png",
      "01-portrait.jpg",
      "01-portrait.webp",
    ],
  },
  {
    out: "02-hairline",
    candidates: [
      "Gemini_Generated_Image_21vl0q21vl0q21vl__1_.png",
      "02-hairline.png",
      "02-hairline.jpg",
      "02-hairline.webp",
    ],
  },
  {
    out: "03-scalp",
    candidates: [
      "Gemini_Generated_Image_21vl0q21vl0q21vl__2_.png",
      "03-scalp.png",
      "03-scalp.jpg",
      "03-scalp.webp",
    ],
  },
  {
    out: "04-follicle",
    candidates: [
      "Gemini_Generated_Image_21vl0q21vl0q21vl__3_.png",
      "04-follicle.png",
      "04-follicle.jpg",
      "04-follicle.webp",
    ],
  },
  {
    out: "05-anatomy",
    candidates: [
      "Gemini_Generated_Image_21vl0q21vl0q21vl__4_.png",
      "05-anatomy.png",
      "05-anatomy.jpg",
      "05-anatomy.webp",
    ],
  },
];

async function main() {
  for (const item of STORY_FILES) {
    const found = item.candidates
      .map((name) => path.join(SRC_DIR, name))
      .find((p) => fs.existsSync(p));

    if (!found) {
      throw new Error(
        `Missing source image for ${item.out} in ${SRC_DIR}. Expected one of: ${item.candidates.join(", ")}`
      );
    }

    const desktopOut = path.join(OUT_DIR, `${item.out}.webp`);
    const mobileOut = path.join(OUT_DIR, `${item.out}-m.webp`);

    // No pixel edits, retouching, or inpainting: direct resize & WebP encode only
    await sharp(found)
      .resize({ width: 2400 })
      .webp({ quality: 82, effort: 5 })
      .toFile(desktopOut);

    await sharp(found)
      .resize({ width: 1200 })
      .webp({ quality: 78, effort: 5 })
      .toFile(mobileOut);

    const dStat = fs.statSync(desktopOut);
    const mStat = fs.statSync(mobileOut);
    console.log(
      `Built ${item.out}.webp (${(dStat.size / 1024).toFixed(1)} KB) & ${item.out}-m.webp (${(mStat.size / 1024).toFixed(1)} KB)`
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
