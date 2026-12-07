import type { Metadata } from "next";
import { Fraunces, Manrope, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { siteData } from "@/data/site";
import { getMedicalClinicJsonLd, getPhysiciansJsonLd } from "@/lib/seo";
import { SmoothScrollProvider } from "@/components/SmoothScrollProvider";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { MobileWhatsAppFab } from "@/components/MobileWhatsAppFab";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
  weight: ["400", "500", "600"],
});

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
  weight: ["400", "500"],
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
        <SmoothScrollProvider>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-[#1B1612] focus:px-4 focus:py-2 focus:text-sm focus:text-[#FBF8F3]"
          >
            Skip to main content
          </a>
          <Header />
          <main id="main-content">{children}</main>
          <Footer />
          <MobileWhatsAppFab />
        </SmoothScrollProvider>
      </body>
    </html>
  );
}
