import fs from "node:fs";
import path from "node:path";
import { siteData } from "@/data/site";

const REAL_DIR = path.join(process.cwd(), "public", "assets", "real");

function resolveAsset(realCandidates: string[], fallbackUrl: string): {
  src: string;
  isPlaceholder: boolean;
} {
  for (const candidate of realCandidates) {
    if (fs.existsSync(path.join(REAL_DIR, candidate))) {
      return { src: `/assets/real/${candidate}`, isPlaceholder: false };
    }
  }
  return { src: fallbackUrl, isPlaceholder: true };
}

export function getResolvedHeroImage() {
  // Stock hero, replace with real clinic photo.
  return resolveAsset(
    ["hero-portrait.webp", "hero-portrait.jpg", "hero-portrait.png"],
    "/assets/hero-stock.webp"
  );
}

export function getResolvedDoctors() {
  return siteData.doctors.map((doc, idx) => {
    const n = idx + 1;
    const resolved = resolveAsset(
      [`doctor-${n}.webp`, `doctors-0${n}.webp`, `doctor-${n}.jpg`, `doctor-${n}.png`],
      doc.image
    );
    return {
      ...doc,
      image: resolved.src,
      needsRealPhoto: resolved.isPlaceholder,
    };
  });
}

export function getResolvedResults() {
  return siteData.results.map((item, idx) => {
    const n = idx + 1;
    const before = resolveAsset(
      [`results-${n}-before.webp`, `results-0${n}-before.webp`, `results-${n}-before.jpg`],
      item.beforeImage
    );
    const after = resolveAsset(
      [`results-${n}-after.webp`, `results-0${n}-after.webp`, `results-${n}-after.jpg`],
      item.afterImage
    );
    return {
      ...item,
      beforeImage: before.src,
      afterImage: after.src,
      needsRealPhoto: before.isPlaceholder || after.isPlaceholder,
    };
  });
}

export function getResolvedClinics() {
  return siteData.clinics.map((clinic, idx) => {
    const n = idx + 1;
    const resolved = resolveAsset(
      [`clinic-${n}.webp`, `clinics-0${n}.webp`, `clinic-${n}.jpg`],
      clinic.image
    );
    return {
      ...clinic,
      image: resolved.src,
      isRealPhoto: !resolved.isPlaceholder,
    };
  });
}
