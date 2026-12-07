# Mister Hair — Surgeon-Led Hair Restoration Clinic Website

A Next.js App Router marketing website for **Mister Hair**, featuring a 5-stage pinned GSAP/ScrollTrigger scalp-to-follicle scroll story (`<canvas>` 80-frame WebP sequence + anatomical cross-section), Lenis smooth scroll, Framer Motion micro-transitions, accessible before/after sliders, and a single centralized content file (`/data/site.ts`).

## Tech Stack
- **Next.js 15 (App Router)** + **TypeScript** + **Tailwind CSS v4**
- **GSAP + ScrollTrigger** for pinned scroll choreography & reveal entrances
- **Lenis** for desktop smooth scroll (automatically disabled on `< 768px` and `prefers-reduced-motion: reduce`)
- **Framer Motion** for rotating hero phrases, clinic card crossfades, and mobile drawer transitions

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Production Build

```bash
npm run build
npm start
```

Deploy-ready for Vercel (`next.config.ts` enables AVIF/WebP image optimization).

## Editing Content & Assets
- **All copy, placeholders, treatments, doctors, clinics, pricing, and blog posts**: edit [`data/site.ts`](./data/site.ts).
- **Asset inventory, dimensions, and generation prompts**: see [`ASSETS.md`](./ASSETS.md) and [`public/assets/README.md`](./public/assets/README.md).
- **Contact form server action**: [`app/actions/contact.ts`](./app/actions/contact.ts) validates fields server-side and provides a clean stub to wire into your clinic CRM or booking API.

## What You Must Supply Before Launch
1. Replace all `[PLACEHOLDER]` tokens in `data/site.ts` (city name, phone numbers, WhatsApp, addresses, doctor credentials & registration numbers, verified review metrics, pricing).
2. Verify all `[VERIFY]` regulatory badges (`FDA-cleared` vs `FDA-approved` or local equivalents) and clinical claims with your medical director and compliance counsel.
3. Replace placeholder images in `/public/assets/` with real clinic photography, real registered physician portraits (`doctors-01..03.webp`), and real consented, unedited patient before/after photographs (`results-*-before/after.webp`).
4. Connect `app/actions/contact.ts` to your email/CRM/EHR intake webhook and finalize `app/privacy-policy/page.tsx`.
