import type { Metadata } from "next";
import { Playfair_Display, Jost } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { siteData } from "@/data/site";
import { getGlobalSettings } from "@/lib/engagement-service";
import { getActivePublicSnippets } from "@/lib/snippet-service";
import { getMedicalClinicJsonLd, getPhysiciansJsonLd } from "@/lib/seo";
import { SiteShell } from "@/components/SiteShell";

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "600", "700", "900"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
  display: "swap",
});

const jost = Jost({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  style: ["normal"],
  variable: "--font-jost",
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
      className={`${playfair.variable} ${jost.variable}`}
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
