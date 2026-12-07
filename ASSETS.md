# ASSETS.md — Mister Hair Production Asset Specification

## Status Summary

- **5-Stage Scroll Story (`/public/assets/story/`)**: `01-portrait.webp`..`05-anatomy.webp` (`2400px` wide, `quality: 82`) and mobile `01-portrait-m.webp`..`05-anatomy-m.webp` (`1200px` wide, `quality: 78`), built from `/assets-source/story/` via `npm run build:story`.
- **Real licensed photography (`Unsplash License`, faceless verified)**: Used for all **8 treatment cards** (`treatment-01..08.webp`), **about** (`about-01..02.webp`), **technology** (`tech-01..03.webp`), **illustrative architectural clinic interiors** (`clinics-01..05.webp`), and **journal** (`blog-01..03.webp`).
  - Full source URLs, authors, and licence records are logged in [`public/assets/CREDITS.md`](./public/assets/CREDITS.md).
  - High-resolution originals are kept unserved in `/assets-source/`.
- **`[REAL PHOTO NEEDED]` slots (auto-detected from `/public/assets/real/`)**:
  Doctors, clinical before/after outcomes, and actual clinic suite photos switch automatically when real files exist in `/public/assets/real/`.

---

## Real Photos You Still Need to Supply

Drop real, consented WebP files into **`/public/assets/real/`** using these exact filenames:

| Slot | Drop Exact File Here | Recommended Size | Notes |
| :--- | :--- | :--- | :--- |
| Doctor 01 | `/public/assets/real/doctor-1.webp` | `800 × 1000` | Genuine portrait of registered physician 01 |
| Doctor 02 | `/public/assets/real/doctor-2.webp` | `800 × 1000` | Genuine portrait of registered physician 02 |
| Doctor 03 | `/public/assets/real/doctor-3.webp` | `800 × 1000` | Genuine portrait of registered physician 03 |
| Results Case 01 (Before) | `/public/assets/real/results-1-before.webp` | `1200 × 900` | Unedited baseline photo with written patient consent |
| Results Case 01 (After) | `/public/assets/real/results-1-after.webp` | `1200 × 900` | Unedited follow-up photo matching framing & lighting |
| Results Case 02 (Before) | `/public/assets/real/results-2-before.webp` | `1200 × 900` | Unedited baseline photo with written patient consent |
| Results Case 02 (After) | `/public/assets/real/results-2-after.webp` | `1200 × 900` | Unedited follow-up photo matching framing & lighting |
| Clinics 01–05 *(real suites)* | `/public/assets/real/clinic-1.webp` … `clinic-5.webp` | `1200 × 900` | Replaces the illustrative architectural interiors with your actual clinic rooms |
| Hero Portrait *(optional custom shoot)* | `/public/assets/real/hero-portrait.webp` | `2400 × 1600` | Overrides `/public/assets/hero-stock.webp` when supplied |

---

## Asset Pipeline Scripts

- **Rebuild 5-stage scroll story WebPs (`2400px` desktop + `1200px` mobile)**: `npm run build:story`
- **Rebuild graded treatment/clinic/about/blog WebPs & placeholders**: `npm run build:assets`
- **Audit real vs placeholder/stock slots**: `npm run assets:check`
