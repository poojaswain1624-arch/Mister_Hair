import { siteData } from "@/data/site";
import { getPublishedResults } from "@/lib/clinic-service";
import { buildMetadata } from "@/lib/seo";
import { PageHero } from "@/components/PageHero";
import { BeforeAfterSlider } from "@/components/BeforeAfterSlider";
import { TestimonialsSection } from "@/components/TestimonialsSection";
import { FinalCtaSection } from "@/components/FinalCtaSection";

export const revalidate = 60;

export const metadata = buildMetadata({
  title: "Results",
  description:
    "Interactive clinical before and after comparisons at Mister Hair. Photographs published only with written patient consent.",
  path: "/results",
});

export default async function ResultsPage() {
  const results = await getPublishedResults();
  return (
    <>
      <PageHero
        eyebrow="PATIENT OUTCOMES"
        title="Documented comparisons from Mister Hair Clinic."
        description="Real patient before-and-after comparisons published with written consent from misterhair.in."
      />

      <section className="bg-[#F3EBDF] py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-6 sm:px-8">
          <div className="mb-10 rounded-[20px] border border-[#A44E24]/30 bg-[#FBF8F3] p-5 text-sm text-[#1B1612]/80">
            <strong className="font-semibold text-[#A44E24]">
              Clinical Photography Standard:
            </strong>{" "}
            {siteData.brand.complianceLine} Never publish retouched, AI-generated, or stock portraits as patient outcomes.
          </div>

          <div className="grid gap-8 lg:grid-cols-2">
            {results.map((item) => (
              <BeforeAfterSlider key={item.id} item={item} />
            ))}
          </div>
        </div>
      </section>

      <TestimonialsSection />

      <FinalCtaSection />
    </>
  );
}
