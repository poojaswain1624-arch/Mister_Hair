import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { siteData } from "@/data/site";
import { getMedicalClinicJsonLd, getPhysiciansJsonLd } from "@/lib/seo";
import { SiteShell } from "@/components/SiteShell";

const fraunces = localFont({
  src: [
    {
      path: "./fonts/fraunces-latin.woff2",
      weight: "400 600",
      style: "normal",
    },
    {
      path: "./fonts/fraunces-latin-italic.woff2",
      weight: "400 600",
      style: "italic",
    },
  ],
  variable: "--font-fraunces",
  display: "swap",
});

const manrope = localFont({
  src: [
    {
      path: "./fonts/manrope-latin.woff2",
      weight: "400 700",
      style: "normal",
    },
  ],
  variable: "--font-manrope",
  display: "swap",
});

const ibmPlexMono = localFont({
  src: [
    {
      path: "./fonts/ibm-plex-mono-400.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/ibm-plex-mono-500.woff2",
      weight: "500",
      style: "normal",
    },
  ],
  variable: "--font-ibm-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: `${siteData.brand.name} — Surgeon-Led Hair Restoration Clinic`,
    template: `%s | ${siteData.brand.name}`,
  },
  description:
    "Surgeon-led hair restoration clinic combining digital trichoscopy, FUE & DHI implantation, and medical hair therapy in a calm clinical setting.",
  metadataBase: new URL(siteData.brand.domain),
  openGraph: {
    title: `${siteData.brand.name} — Surgeon-Led Hair Restoration Clinic`,
    description: siteData.brand.tagline,
    type: "website",
    images: ["/assets/hero-stock.webp"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const clinicLd = getMedicalClinicJsonLd();
  const physiciansLd = getPhysiciansJsonLd();

  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${manrope.variable} ${ibmPlexMono.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-[#FBF8F3] text-[#1B1612] antialiased selection:bg-[#E7B58C]/40 selection:text-[#1B1612]">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify([clinicLd, ...physiciansLd]),
          }}
        />
        <SiteShell>{children}</SiteShell>
      </body>
    </html>
  );
}
