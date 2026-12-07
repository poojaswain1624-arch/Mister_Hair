import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const SOURCE_DIR = path.join(ROOT, "assets-source");
const PUBLIC_ASSETS = path.join(ROOT, "public", "assets");

fs.mkdirSync(PUBLIC_ASSETS, { recursive: true });
fs.mkdirSync(path.join(PUBLIC_ASSETS, "real"), { recursive: true });

async function gradePhotoToWebp({
  sourceName,
  outName,
  width,
  height,
  brightness = 0.98,
  saturation = 0.9,
  position = "centre",
  quality = 82,
}) {
  const srcPath = path.join(SOURCE_DIR, sourceName);
  if (!fs.existsSync(srcPath)) {
    throw new Error(`Missing source file: ${srcPath}`);
  }
  await sharp(srcPath)
    .rotate()
    .resize(width, height, { fit: "cover", position })
    .modulate({ brightness, saturation })
    .webp({ quality, effort: 4 })
    .toFile(path.join(PUBLIC_ASSETS, outName));
  console.log(`Built ${outName} (${width}x${height}) from ${sourceName}`);
}

async function buildFollicleCrossSection() {
  const real3dPath = path.join(SOURCE_DIR, "follicle-blausen-0806.png");
  const outPath = path.join(PUBLIC_ASSETS, "follicle-cross-section.webp");
  if (fs.existsSync(real3dPath) && fs.existsSync(outPath)) {
    console.log("Preserving 3D follicle-cross-section.webp (built from follicle-blausen-0806.png)");
    return;
  }
  // Fallback 2400x1400 dark background (#1B1612) anatomical vector illustration
  // Aligned to pointer targets in HomeScrollStory:
  // 01 Epidermis: (38%, 22%) -> (912, 308)
  // 02 Dermis: (62%, 41%) -> (1488, 574)
  // 03 Follicle bulb: (48%, 75%) -> (1152, 1050)
  // 04 Sebaceous gland: (58%, 54%) -> (1392, 756)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="2400" height="1400" viewBox="0 0 2400 1400">
    <defs>
      <radialGradient id="bgGlow" cx="50%" cy="54%" r="58%">
        <stop offset="0%" stop-color="#2B1E17"/>
        <stop offset="55%" stop-color="#1B1612"/>
        <stop offset="100%" stop-color="#120D0A"/>
      </radialGradient>
      <linearGradient id="epiGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#E7B58C" stop-opacity="0.34"/>
        <stop offset="100%" stop-color="#A44E24" stop-opacity="0.28"/>
      </linearGradient>
      <linearGradient id="dermisGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#4A2B1B" stop-opacity="0.35"/>
        <stop offset="100%" stop-color="#1E140F" stop-opacity="0.72"/>
      </linearGradient>
      <radialGradient id="papillaGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#E7B58C" stop-opacity="0.72"/>
        <stop offset="48%" stop-color="#A44E24" stop-opacity="0.45"/>
        <stop offset="100%" stop-color="#1B1612" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="glandGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#E7B58C" stop-opacity="0.38"/>
        <stop offset="100%" stop-color="#1B1612" stop-opacity="0"/>
      </radialGradient>
    </defs>

    <rect width="2400" height="1400" fill="url(#bgGlow)"/>

    <!-- Subtle architectural cross-section grid -->
    <g stroke="#E7B58C" stroke-opacity="0.06" stroke-width="1">
      <line x1="500" y1="180" x2="1900" y2="180"/>
      <line x1="500" y1="365" x2="1900" y2="365"/>
      <line x1="500" y1="955" x2="1900" y2="955"/>
      <line x1="720" y1="120" x2="720" y2="1280"/>
      <line x1="1200" y1="120" x2="1200" y2="1280"/>
      <line x1="1680" y1="120" x2="1680" y2="1280"/>
    </g>

    <!-- Epidermis Band (y=265..365) -->
    <path d="M 480,268 C 720,256 960,270 1132,272 L 1166,320 L 1222,320 L 1256,272 C 1450,268 1690,256 1920,268 L 1920,365 C 1660,350 1445,374 1260,366 L 1128,366 C 940,375 720,352 480,365 Z"
      fill="url(#epiGrad)" stroke="#E7B58C" stroke-opacity="0.65" stroke-width="2"/>
    <path d="M 480,295 C 740,285 960,296 1138,298 M 1250,298 C 1450,294 1680,285 1920,295"
      fill="none" stroke="#E7B58C" stroke-opacity="0.32" stroke-width="1.2" stroke-dasharray="6 10"/>

    <!-- Dermis Layer (y=365..955) -->
    <path d="M 480,365 C 720,352 940,375 1128,366 L 1260,366 C 1445,374 1660,350 1920,365 L 1920,955 C 1600,975 800,975 480,955 Z"
      fill="url(#dermisGrad)" stroke="#A44E24" stroke-opacity="0.4" stroke-width="1.5"/>

    <!-- Collagen matrix wave filaments inside Dermis -->
    <g fill="none" stroke="#E7B58C" stroke-opacity="0.12" stroke-width="1.5">
      <path d="M 520,470 Q 780,435 1040,485 T 1880,465"/>
      <path d="M 520,610 Q 820,655 1060,605 T 1880,625"/>
      <path d="M 520,760 Q 790,720 1050,775 T 1880,750"/>
      <path d="M 520,885 Q 840,915 1080,875 T 1880,895"/>
    </g>

    <!-- Subcutis / Vascular Plexus -->
    <path d="M 480,955 C 800,975 1600,975 1920,955 L 1920,1210 L 480,1210 Z"
      fill="#15100D" fill-opacity="0.88" stroke="#A44E24" stroke-opacity="0.22" stroke-width="1.2"/>

    <!-- Micro-capillary supply network feeding the Follicle Bulb -->
    <g fill="none" stroke-linecap="round">
      <path d="M 540,1135 C 760,1115 950,1135 1095,1090 C 1135,1076 1154,1055 1166,1028"
        stroke="#A44E24" stroke-width="3.5" stroke-opacity="0.9"/>
      <path d="M 1860,1140 C 1630,1115 1420,1130 1255,1088 C 1214,1076 1198,1054 1188,1028"
        stroke="#E7B58C" stroke-width="2.5" stroke-opacity="0.72"/>
      <path d="M 1340,565 C 1440,545 1540,585 1640,565" stroke="#A44E24" stroke-width="2.2" stroke-opacity="0.55"/>
      <path d="M 1360,590 C 1455,610 1535,575 1630,595" stroke="#E7B58C" stroke-width="1.6" stroke-opacity="0.45"/>
    </g>

    <!-- Arrector Pili Muscle -->
    <path d="M 1226,810 C 1340,730 1450,590 1545,380 L 1575,388 C 1475,605 1365,750 1234,838 Z"
      fill="#A44E24" fill-opacity="0.22" stroke="#E7B58C" stroke-opacity="0.35" stroke-width="1.5"/>

    <!-- Sebaceous Gland (centered near 58%, 54% -> 1392, 756) -->
    <ellipse cx="1365" cy="750" rx="140" ry="105" fill="url(#glandGlow)"/>
    <path d="M 1228,672 C 1300,636 1395,644 1445,704 C 1484,752 1462,824 1398,840 C 1332,856 1260,812 1224,762 Z"
      fill="#A44E24" fill-opacity="0.38" stroke="#E7B58C" stroke-width="2.6" stroke-opacity="0.88"/>
    <circle cx="1388" cy="744" r="24" fill="#E7B58C" fill-opacity="0.22" stroke="#E7B58C" stroke-opacity="0.45" stroke-width="1.2"/>
    <circle cx="1340" cy="780" r="18" fill="#E7B58C" fill-opacity="0.18" stroke="#E7B58C" stroke-opacity="0.4" stroke-width="1.2"/>
    <circle cx="1325" cy="722" r="15" fill="#E7B58C" fill-opacity="0.2" stroke="#E7B58C" stroke-opacity="0.35" stroke-width="1.2"/>

    <!-- Follicle Sheath & Bulb Glow (centered near 48%, 75% -> 1152, 1050) -->
    <ellipse cx="1176" cy="1038" rx="175" ry="145" fill="url(#papillaGlow)"/>
    <path d="M 1142,300 C 1138,540 1122,765 1102,945 C 1088,1065 1128,1135 1178,1135 C 1228,1135 1268,1065 1254,945 C 1236,765 1222,540 1220,300"
      fill="#221712" stroke="#E7B58C" stroke-width="3" stroke-opacity="0.9"/>
    <!-- Inner root sheath contour -->
    <path d="M 1154,320 C 1150,550 1138,770 1126,945 C 1118,1035 1146,1085 1178,1085 C 1210,1085 1238,1035 1230,945 C 1218,770 1208,550 1206,320"
      fill="none" stroke="#A44E24" stroke-width="2" stroke-opacity="0.72"/>

    <!-- Dermal Papilla -->
    <path d="M 1144,1126 C 1150,1054 1166,1026 1178,1026 C 1190,1026 1206,1054 1212,1126 Z"
      fill="#A44E24" fill-opacity="0.85" stroke="#E7B58C" stroke-width="2"/>

    <!-- Emerging Hair Shaft -->
    <path d="M 1165,1028 C 1167,780 1174,520 1180,295 C 1185,180 1196,105 1214,55"
      fill="none" stroke="#FBF8F3" stroke-width="16" stroke-linecap="round" stroke-opacity="0.9"/>
    <path d="M 1165,1028 C 1167,780 1174,520 1180,295 C 1185,180 1196,105 1214,55"
      fill="none" stroke="#A44E24" stroke-width="5" stroke-linecap="round" stroke-opacity="0.65"/>

    <!-- Exact anchor target pins -->
    <circle cx="912" cy="308" r="7" fill="#E7B58C"/>
    <circle cx="1488" cy="574" r="7" fill="#E7B58C"/>
    <circle cx="1152" cy="1050" r="7" fill="#E7B58C"/>
    <circle cx="1392" cy="756" r="7" fill="#E7B58C"/>
  </svg>`;

  await sharp(Buffer.from(svg))
    .webp({ quality: 88, effort: 5 })
    .toFile(path.join(PUBLIC_ASSETS, "follicle-cross-section.webp"));
  console.log("Built follicle-cross-section.webp (2400x1400)");
}

function escapeXml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

async function buildRealPhotoNeededSlot({
  outName,
  width,
  height,
  title,
  realPathHint,
  dark = false,
}) {
  const bg = dark ? "#1B1612" : "#F3EBDF";
  const fg = dark ? "#FBF8F3" : "#1B1612";
  const accent = dark ? "#E7B58C" : "#A44E24";
  const border = dark ? "#E7B58C" : "#A44E24";

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="${width}" height="${height}" fill="${bg}"/>
    <rect x="${width * 0.08}" y="${height * 0.08}" width="${width * 0.84}" height="${height * 0.84}" rx="28" fill="none" stroke="${border}" stroke-opacity="0.35" stroke-width="2" stroke-dasharray="12 10"/>
    <circle cx="${width * 0.5}" cy="${height * 0.42}" r="${Math.min(width, height) * 0.14}" fill="none" stroke="${accent}" stroke-opacity="0.45" stroke-width="2"/>
    <path d="M ${width * 0.43} ${height * 0.45} L ${width * 0.48} ${height * 0.39} L ${width * 0.52} ${height * 0.44} L ${width * 0.55} ${height * 0.41} L ${width * 0.58} ${height * 0.45}" fill="none" stroke="${accent}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="${width * 0.5}" y="${height * 0.64}" text-anchor="middle" font-family="Arial, sans-serif" font-size="${Math.round(width * 0.026)}" font-weight="bold" letter-spacing="4" fill="${accent}">[REAL PHOTO NEEDED]</text>
    <text x="${width * 0.5}" y="${height * 0.71}" text-anchor="middle" font-family="Georgia, serif" font-size="${Math.round(width * 0.036)}" fill="${fg}">${escapeXml(title)}</text>
    <text x="${width * 0.5}" y="${height * 0.77}" text-anchor="middle" font-family="Arial, sans-serif" font-size="${Math.round(width * 0.019)}" fill="${fg}" fill-opacity="0.65">Add file: ${escapeXml(realPathHint)}</text>
  </svg>`;

  await sharp(Buffer.from(svg))
    .webp({ quality: 84 })
    .toFile(path.join(PUBLIC_ASSETS, outName));
  console.log(`Built [REAL PHOTO NEEDED] slot: ${outName}`);
}

async function main() {
  // 8 Treatment Cards (800x1000)
  await gradePhotoToWebp({ sourceName: "tool-1.jpg", outName: "treatment-01.webp", width: 800, height: 1000, brightness: 0.96, saturation: 0.85 });
  await gradePhotoToWebp({ sourceName: "tool-2.jpg", outName: "treatment-02.webp", width: 800, height: 1000, brightness: 0.96, saturation: 0.85 });
  await gradePhotoToWebp({ sourceName: "hair-macro.jpg", outName: "treatment-03.webp", width: 800, height: 1000, brightness: 0.92, saturation: 0.88 });
  await gradePhotoToWebp({ sourceName: "editorial-1.jpg", outName: "treatment-04.webp", width: 800, height: 1000, brightness: 0.98, saturation: 0.95 });
  await gradePhotoToWebp({ sourceName: "editorial-5.jpg", outName: "treatment-05.webp", width: 800, height: 1000, brightness: 0.98, saturation: 0.95 });
  await gradePhotoToWebp({ sourceName: "scalp-macro.jpg", outName: "treatment-06.webp", width: 800, height: 1000, brightness: 0.95, saturation: 0.9 });
  await gradePhotoToWebp({ sourceName: "skin-texture.jpg", outName: "treatment-07.webp", width: 800, height: 1000, brightness: 0.96, saturation: 0.88 });
  await gradePhotoToWebp({ sourceName: "editorial-7.jpg", outName: "treatment-08.webp", width: 800, height: 1000, brightness: 0.97, saturation: 0.92 });

  // About overlapping photos (1000x1200)
  await gradePhotoToWebp({ sourceName: "editorial-4.jpg", outName: "about-01.webp", width: 1000, height: 1200, brightness: 0.98, saturation: 0.92 });
  await gradePhotoToWebp({ sourceName: "editorial-2.jpg", outName: "about-02.webp", width: 1000, height: 1200, brightness: 0.96, saturation: 0.9 });

  // Tech 3 cards (1000x750)
  await gradePhotoToWebp({ sourceName: "tool-2.jpg", outName: "tech-01.webp", width: 1000, height: 750, brightness: 0.96, saturation: 0.85 });
  await gradePhotoToWebp({ sourceName: "tool-1.jpg", outName: "tech-02.webp", width: 1000, height: 750, brightness: 0.95, saturation: 0.82 });
  await gradePhotoToWebp({ sourceName: "editorial-8.jpg", outName: "tech-03.webp", width: 1000, height: 750, brightness: 0.98, saturation: 0.94 });

  // 5 Clinic interiors (1200x900)
  for (let i = 1; i <= 5; i++) {
    await gradePhotoToWebp({
      sourceName: `clinic-interior-${i}.jpg`,
      outName: `clinics-0${i}.webp`,
      width: 1200,
      height: 900,
      brightness: 0.96,
      saturation: 0.92,
    });
  }

  // 3 Blog cards (1200x800)
  await gradePhotoToWebp({ sourceName: "hair-strands.jpg", outName: "blog-01.webp", width: 1200, height: 800, brightness: 0.94, saturation: 0.9 });
  await gradePhotoToWebp({ sourceName: "editorial-3.jpg", outName: "blog-02.webp", width: 1200, height: 800, brightness: 0.98, saturation: 0.92 });
  await gradePhotoToWebp({ sourceName: "editorial-6.jpg", outName: "blog-03.webp", width: 1200, height: 800, brightness: 0.97, saturation: 0.92 });

  // Follicle cross-section (Stage 4)
  await buildFollicleCrossSection();

  // [REAL PHOTO NEEDED] slots (doctors & results never use stock people)
  for (let i = 1; i <= 3; i++) {
    await buildRealPhotoNeededSlot({
      outName: `doctors-0${i}.webp`,
      width: 800,
      height: 1000,
      title: `Registered Physician 0${i}`,
      realPathHint: `/public/assets/real/doctor-${i}.webp`,
      dark: false,
    });
  }

  for (let i = 1; i <= 2; i++) {
    await buildRealPhotoNeededSlot({
      outName: `results-0${i}-before.webp`,
      width: 1200,
      height: 900,
      title: `Case 0${i} — Consented Baseline`,
      realPathHint: `/public/assets/real/results-${i}-before.webp`,
      dark: true,
    });
    await buildRealPhotoNeededSlot({
      outName: `results-0${i}-after.webp`,
      width: 1200,
      height: 900,
      title: `Case 0${i} — Consented Follow-Up`,
      realPathHint: `/public/assets/real/results-${i}-after.webp`,
      dark: true,
    });
  }

  console.log("All web assets and [REAL PHOTO NEEDED] placeholders built.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
