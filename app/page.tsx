import type { Metadata } from "next";
import { siteData } from "@/data/site";
import { getFaqJsonLd } from "@/lib/seo";
import { getPublishedBranches } from "@/lib/clinic-service";
import { getGlobalSettings } from "@/lib/engagement-service";
import { HomeScrollStory } from "@/components/HomeScrollStory";
import { AboutSection } from "@/components/AboutSection";
import { TreatmentsGridSection } from "@/components/TreatmentsGridSection";
import { TechnologySection } from "@/components/TechnologySection";
import { ProcessSection } from "@/components/ProcessSection";
import { ResultsSection } from "@/components/ResultsSection";
import { DoctorsSection } from "@/components/DoctorsSection";
import { ClinicsSection } from "@/components/ClinicsSection";
import { TestimonialsSection } from "@/components/TestimonialsSection";
import { FinalCtaSection } from "@/components/FinalCtaSection";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getGlobalSettings();
  const ogImage = settings.defaultOgImageUrl || "/assets/hero-stock.webp";
  return {
    title: { absolute: settings.defaultTitle },
    description: settings.defaultDescription,
    metadataBase: new URL(siteData.brand.domain),
    alternates: { canonical: siteData.brand.domain },
    openGraph: {
      title: settings.defaultTitle,
      description: settings.defaultDescription,
      url: siteData.brand.domain,
      siteName: settings.siteName,
      type: "website",
      images: [
        {
          url: ogImage,
          width: 2400,
          height: 3600,
          alt: siteData.hero.imageAlt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: settings.defaultTitle,
      description: settings.defaultDescription,
      images: [ogImage],
    },
  };
}

export default async function HomePage() {
  const faqLd = getFaqJsonLd(siteData.faqs);
  const resolvedClinics = await getPublishedBranches();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
      />
      <HomeScrollStory />
      <AboutSection />
      <TreatmentsGridSection />
      <TechnologySection />
      <ProcessSection />
      <ResultsSection />
      <TestimonialsSection />
      <DoctorsSection />
      <ClinicsSection clinics={resolvedClinics} />
      <FinalCtaSection />
    </>
  );
}
