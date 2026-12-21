import type { Metadata } from "next";
import localFont from "next/font/local";
import Script from "next/script";
import "./globals.css";
import { siteData } from "@/data/site";
import { getGlobalSettings } from "@/lib/engagement-service";
import { getActivePublicSnippets } from "@/lib/snippet-service";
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

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getGlobalSettings();
  return {
    title: {
      default: settings.defaultTitle,
      template: settings.titleTemplate,
    },
    description: settings.defaultDescription,
    metadataBase: new URL(siteData.brand.domain),
    robots: settings.robotsAllowIndex
      ? { index: true, follow: true }
      : { index: false, follow: false },
    ...(settings.googleSiteVerification
      ? { verification: { google: settings.googleSiteVerification } }
      : {}),
    openGraph: {
      title: settings.defaultTitle,
      description: settings.defaultDescription,
      type: "website",
      images: [settings.defaultOgImageUrl || "/assets/hero-stock.webp"],
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [settings, snippets] = await Promise.all([
    getGlobalSettings(),
    getActivePublicSnippets(),
  ]);
  const clinicLd = getMedicalClinicJsonLd();
  const physiciansLd = getPhysiciansJsonLd();
  const gaId = /^(G|AW|GT)-[A-Z0-9-]+$/i.test(settings.googleAnalyticsId)
    ? settings.googleAnalyticsId
    : "";

  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${manrope.variable} ${ibmPlexMono.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-[#FBF8F3] text-[#1B1612] antialiased selection:bg-[#E7B58C]/40 selection:text-[#1B1612]">
        {gaId && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
              strategy="afterInteractive"
            />
            <Script id="ga4-init" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', '${gaId}');`}
            </Script>
          </>
        )}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify([clinicLd, ...physiciansLd]),
          }}
        />
        <SiteShell snippets={snippets}>{children}</SiteShell>
      </body>
    </html>
  );
}
