import { siteData } from "@/data/site";
import { buildMetadata, getFaqJsonLd } from "@/lib/seo";
import { getPublishedBranches } from "@/lib/clinic-service";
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

export const metadata = buildMetadata({
  title: siteData.brand.name,
  description:
    "Surgeon-led hair restoration clinic. Digital trichoscopy, FUE & DHI hair transplantation, PRP therapy, and medical hair loss protocols.",
  path: "/",
});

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
