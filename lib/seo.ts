import type { Metadata } from "next";
import { siteData } from "@/data/site";

export function buildMetadata({
  title,
  description,
  path = "/",
}: {
  title: string;
  description: string;
  path?: string;
}): Metadata {
  const fullTitle =
    title === siteData.brand.name
      ? `${siteData.brand.name} — Surgeon-Led Hair Restoration Clinic`
      : `${title} | ${siteData.brand.name}`;
  const url = `${siteData.brand.domain}${path}`;

  return {
    title: fullTitle,
    description,
    metadataBase: new URL(siteData.brand.domain),
    alternates: { canonical: url },
    openGraph: {
      title: fullTitle,
      description,
      url,
      siteName: siteData.brand.name,
      type: "website",
      images: [
        {
          url: "/assets/hero-stock.webp",
          width: 2400,
          height: 3600,
          alt: siteData.hero.imageAlt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: ["/assets/hero-stock.webp"],
    },
  };
}

export function getMedicalClinicJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "MedicalClinic",
    name: siteData.brand.name,
    description: siteData.brand.tagline,
    url: siteData.brand.domain,
    telephone: siteData.contact.phoneDisplay,
    email: siteData.contact.email,
    medicalSpecialty: "Dermatology",
    address: {
      "@type": "PostalAddress",
      streetAddress: siteData.contact.headquartersAddress,
    },
    department: siteData.clinics.map((c) => ({
      "@type": "MedicalClinic",
      name: c.name,
      telephone: c.phone,
      address: {
        "@type": "PostalAddress",
        streetAddress: c.address,
      },
      openingHours: c.hours,
    })),
  };
}

export function getPhysiciansJsonLd() {
  return siteData.doctors.map((doc) => ({
    "@context": "https://schema.org",
    "@type": "Physician",
    name: doc.name,
    jobTitle: doc.role,
    description: doc.focus,
    medicalSpecialty: "Hair Restoration",
    identifier: doc.registrationNumber,
    worksFor: {
      "@type": "MedicalClinic",
      name: siteData.brand.name,
    },
  }));
}

export function getFaqJsonLd(items: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };
}
