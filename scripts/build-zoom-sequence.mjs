import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const SOURCE_DIR = path.join(ROOT, "assets-source");
const DESKTOP_OUT = path.join(ROOT, "public", "assets", "zoom-seq");
const MOBILE_OUT = path.join(ROOT, "public", "assets", "zoom-seq-mobile");

const TOTAL_FRAMES = 120;
const OVERLAP_FRAMES = 12; // 12-frame cross-dissolve overlap across stage boundaries
const WIDTH = 1920;
const HEIGHT = 1080;
const MOBILE_WIDTH = 960;
const MOBILE_HEIGHT = 540;
const WEBP_QUALITY = 78;

/**
 * Editable stages config: swap any sourceFile or crop rect and run `npm run build:zoom`.
 * Normalized rects [0..1]: { cx, cy, scale } where scale=1.0 fits a 16:9 crop inside the image,
 * and scale=2.0 crops to 1/2 the linear dimensions (2x optical zoom) centered at (cx, cy).
 */
export const STAGES = [
  {
    id: "stage-1-hairline",
    frames: [1, 30],
    sourceFile: "hairline-closeup.jpg",
    startRect: { cx: 0.5, cy: 0.42, scale: 1.0 },
    endRect: { cx: 0.5, cy: 0.34, scale: 1.8 },
    brightness: [1.0, 0.85],
    saturation: [0.95, 0.9],
    warmTint: [0.04, 0.06],
    vignette: [0.12, 0.28],
    fadeToBlack: [0, 0],
  },
  {
    id: "stage-2-scalp",
    frames: [31, 60],
    sourceFile: "scalp-macro.jpg",
    startRect: { cx: 0.52, cy: 0.48, scale: 1.0 },
    endRect: { cx: 0.5, cy: 0.5, scale: 2.0 },
    brightness: [0.92, 0.78],
    saturation: [0.92, 0.85],
    warmTint: [0.06, 0.09],
    vignette: [0.2, 0.55],
    fadeToBlack: [0, 0],
  },
  {
    id: "stage-3-hair-macro",
    frames: [61, 90],
    sourceFile: "hair-macro.jpg",
    startRect: { cx: 0.5, cy: 0.5, scale: 1.0 },
    endRect: { cx: 0.54, cy: 0.46, scale: 2.2 },
    brightness: [0.78, 0.56],
    saturation: [0.85, 0.78],
    warmTint: [0.1, 0.14],
    vignette: [0.35, 0.72],
    fadeToBlack: [0, 0.18],
  },
  {
    id: "stage-4-fade-dark",
    frames: [91, 120],
    sourceFile: "skin-texture.jpg",
    startRect: { cx: 0.5, cy: 0.5, scale: 1.15 },
    endRect: { cx: 0.5, cy: 0.5, scale: 1.8 },
    brightness: [0.5, 0.18],
    saturation: [0.75, 0.5],
    warmTint: [0.12, 0.08],
    vignette: [0.55, 0.92],
    fadeToBlack: [0.35, 0.96],
  },
];

function easeInOutCubic(t) {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

// Precompute normalized radial vignette mask [0..1] for 1920x1080
const radialDist = new Float32Array(WIDTH * HEIGHT);
for (let y = 0; y < HEIGHT; y++) {
  const ny = (y / HEIGHT - 0.5) * 2;
  for (let x = 0; x < WIDTH; x++) {
    const nx = (x / WIDTH - 0.5) * 2;
    const d = Math.sqrt(nx * nx + ny * ny) / 1.4142;
    radialDist[y * WIDTH + x] = Math.min(1, d);
  }
}

async function loadSources() {
  const cache = new Map();
  for (const stage of STAGES) {
    if (cache.has(stage.sourceFile)) continue;
    const fullPath = path.join(SOURCE_DIR, stage.sourceFile);
    if (!fs.existsSync(fullPath)) {
      throw new Error(`Missing source image: ${fullPath}`);
    }
    const img = sharp(fullPath).rotate();
    const meta = await img.metadata();
    cache.set(stage.sourceFile, {
      path: fullPath,
      width: meta.width,
      height: meta.height,
    });
  }
  return cache;
}

async function renderStageFrame(stage, sourceMeta, frameNum) {
  const [fStart, fEnd] = stage.frames;
  // Allow slight extrapolation inside cross-dissolve tails so zoom never freezes
  const rawT = (frameNum - fStart) / Math.max(1, fEnd - fStart);
  const clampedT = Math.max(-0.2, Math.min(1.2, rawT));
  const eased =
    clampedT <= 0
      ? 0
      : clampedT >= 1
      ? 1 + (clampedT - 1) * 0.35
      : easeInOutCubic(clampedT);

  const zoomScale = lerp(stage.startRect.scale, stage.endRect.scale, eased);
  const cx = lerp(stage.startRect.cx, stage.endRect.cx, Math.min(1, Math.max(0, eased)));
  const cy = lerp(stage.startRect.cy, stage.endRect.cy, Math.min(1, Math.max(0, eased)));

  const targetAspect = WIDTH / HEIGHT;
  const srcAspect = sourceMeta.width / sourceMeta.height;

  // Base 16:9 crop dimensions at scale=1.0
  let baseCropW, baseCropH;
  if (srcAspect > targetAspect) {
    baseCropH = sourceMeta.height;
    baseCropW = Math.round(baseCropH * targetAspect);
  } else {
    baseCropW = sourceMeta.width;
    baseCropH = Math.round(baseCropW / targetAspect);
  }

  const cropW = Math.max(320, Math.round(baseCropW / Math.max(1, zoomScale)));
  const cropH = Math.max(180, Math.round(baseCropH / Math.max(1, zoomScale)));

  const left = Math.max(
    0,
    Math.min(sourceMeta.width - cropW, Math.round(cx * sourceMeta.width - cropW / 2))
  );
  const top = Math.max(
    0,
    Math.min(sourceMeta.height - cropH, Math.round(cy * sourceMeta.height - cropH / 2))
  );

  const unitT = Math.max(0, Math.min(1, rawT));
  const brightness = lerp(stage.brightness[0], stage.endRect ? stage.brightness[1] : 1, unitT);
  const saturation = lerp(stage.saturation[0], stage.saturation[1], unitT);
  const warmTint = lerp(stage.warmTint[0], stage.warmTint[1], unitT);
  const vignette = lerp(stage.vignette[0], stage.vignette[1], unitT);
  const fadeToBlack = lerp(stage.fadeToBlack[0], stage.fadeToBlack[1], unitT);

  const rawBuf = await sharp(sourceMeta.path)
    .rotate()
    .extract({ left, top, width: cropW, height: cropH })
    .resize(WIDTH, HEIGHT, { kernel: sharp.kernel.lanczos3 })
    .modulate({ brightness, saturation })
    .removeAlpha()
    .raw()
    .toBuffer();

  // Apply warm clinical grading + radial vignette + near-black fade (#120D0A = 18,13,10)
  for (let i = 0, p = 0; i < rawBuf.length; i += 3, p++) {
    const d = radialDist[p];
    const vigFactor = 1 - vignette * Math.pow(d, 1.85);
    const keep = vigFactor * (1 - fadeToBlack);

    // Subtle warm copper/gold bias on highlights & midtones
    const r = rawBuf[i] * (1 + warmTint * 0.5) * keep + 18 * fadeToBlack;
    const g = rawBuf[i + 1] * (1 + warmTint * 0.1) * keep + 13 * fadeToBlack;
    const b = rawBuf[i + 2] * (1 - warmTint * 0.35) * keep + 10 * fadeToBlack;

    rawBuf[i] = r < 0 ? 0 : r > 255 ? 255 : r;
    rawBuf[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
    rawBuf[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
  }

  return rawBuf;
}

function blendBuffers(bufA, bufB, alpha) {
  const out = Buffer.allocUnsafe(bufA.length);
  const inv = 1 - alpha;
  for (let i = 0; i < bufA.length; i++) {
    out[i] = Math.round(bufA[i] * inv + bufB[i] * alpha);
  }
  return out;
}

async function main() {
  fs.mkdirSync(DESKTOP_OUT, { recursive: true });
  fs.mkdirSync(MOBILE_OUT, { recursive: true });

  const sources = await loadSources();
  const halfOverlap = Math.floor(OVERLAP_FRAMES / 2);

  console.log(`Building ${TOTAL_FRAMES}-frame zoom sequence (desktop 1920x1080 + mobile 960x540)...`);

  let totalDesktopBytes = 0;
  let totalMobileBytes = 0;

  for (let frame = 1; frame <= TOTAL_FRAMES; frame++) {
    const stageIdx = STAGES.findIndex(
      (s) => frame >= s.frames[0] && frame <= s.frames[1]
    );
    const stage = STAGES[stageIdx];
    const primaryBuf = await renderStageFrame(
      stage,
      sources.get(stage.sourceFile),
      frame
    );

    let finalBuf = primaryBuf;

    // Check overlap near end of current stage (into next stage)
    if (stageIdx < STAGES.length - 1) {
      const boundary = stage.frames[1];
      if (frame > boundary - halfOverlap) {
        const nextStage = STAGES[stageIdx + 1];
        const nextBuf = await renderStageFrame(
          nextStage,
          sources.get(nextStage.sourceFile),
          frame
        );
        const rawAlpha = (frame - (boundary - halfOverlap)) / OVERLAP_FRAMES;
        const alpha = easeInOutCubic(rawAlpha);
        finalBuf = blendBuffers(primaryBuf, nextBuf, alpha);
      }
    }

    // Check overlap near start of current stage (from previous stage)
    if (stageIdx > 0) {
      const prevStage = STAGES[stageIdx - 1];
      const boundary = prevStage.frames[1];
      if (frame <= boundary + halfOverlap) {
        const prevBuf = await renderStageFrame(
          prevStage,
          sources.get(prevStage.sourceFile),
          frame
        );
        const rawAlpha = (frame - (boundary - halfOverlap)) / OVERLAP_FRAMES;
        const alpha = easeInOutCubic(rawAlpha);
        finalBuf = blendBuffers(prevBuf, primaryBuf, alpha);
      }
    }

    const fileName = `${String(frame).padStart(3, "0")}.webp`;

    const desktopWebp = await sharp(finalBuf, {
      raw: { width: WIDTH, height: HEIGHT, channels: 3 },
    })
      .webp({ quality: WEBP_QUALITY, effort: 4 })
      .toBuffer();
    fs.writeFileSync(path.join(DESKTOP_OUT, fileName), desktopWebp);
    totalDesktopBytes += desktopWebp.length;

    const mobileWebp = await sharp(finalBuf, {
      raw: { width: WIDTH, height: HEIGHT, channels: 3 },
    })
      .resize(MOBILE_WIDTH, MOBILE_HEIGHT)
      .webp({ quality: 75, effort: 4 })
      .toBuffer();
    fs.writeFileSync(path.join(MOBILE_OUT, fileName), mobileWebp);
    totalMobileBytes += mobileWebp.length;

    if (frame % 20 === 0 || frame === TOTAL_FRAMES) {
      console.log(`  Rendered frame ${frame}/${TOTAL_FRAMES}`);
    }
  }

  console.log(
    `Done. Desktop sequence: ${(totalDesktopBytes / (1024 * 1024)).toFixed(2)} MB | Mobile sequence: ${(totalMobileBytes / (1024 * 1024)).toFixed(2)} MB`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
