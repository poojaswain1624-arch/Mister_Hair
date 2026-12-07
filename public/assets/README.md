# `/public/assets` Directory Guide

- **`CREDITS.md`**: Complete licence, author, and source URL log for every licensed photo.
- **`zoom-seq/001.webp` … `120.webp`**: Desktop `1920 × 1080` scroll-scrubbed sequence generated from real macro/hair photography via `npm run build:zoom`.
- **`zoom-seq-mobile/001.webp` … `120.webp`**: Mobile `960 × 540` sequence (4 key stills used on `< 768px` and reduced motion).
- **`follicle-cross-section.webp`**: `2400 × 1400` dark-ground (`#1B1612`) anatomical cross-section generated in code via `npm run build:assets`.
- **`treatment-01..08.webp`**, **`about-01..02.webp`**, **`tech-01..03.webp`**, **`clinics-01..05.webp`**, **`blog-01..03.webp`**: Warm-graded WebPs converted from verified `Unsplash License` sources.
- **`real/`**: Drop genuine, consented clinic/doctor/patient photos here (`hero-portrait.webp`, `doctor-1..3.webp`, `results-1/2-before/after.webp`, optional `clinic-1..5.webp`) to replace `[REAL PHOTO NEEDED]` placeholders automatically. Run `npm run assets:check` to see current status.
