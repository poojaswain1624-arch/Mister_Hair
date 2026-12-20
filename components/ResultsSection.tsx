import Link from "next/link";
import { siteData } from "@/data/site";
import { getPublishedResults } from "@/lib/clinic-service";
import { BeforeAfterSlider } from "@/components/BeforeAfterSlider";
import { RevealOnScroll } from "@/components/RevealOnScroll";

export async function ResultsSection() {
  const results = (await getPublishedResults()).slice(0, 4);

  return (
    <section className="border-t border-[#1B1612]/8 bg-[#F3EBDF] py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-6 sm:px-8">
        <RevealOnScroll className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div data-reveal className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A44E24]">
              DOCUMENTED OUTCOMES
            </p>
            <h2 className="mt-3 font-display text-3xl font-medium text-[#1B1612] sm:text-4xl lg:text-5xl">
              Consistent lighting. Unedited follow-ups.
            </h2>
            <p className="mt-3 text-sm text-[#1B1612]/75">
              Drag the copper handle or use Left / Right arrow keys to compare baseline and follow-up views.
            </p>
          </div>
          <Link
            data-reveal
            href="/results"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#A44E24] hover:underline underline-offset-4"
          >
            View results gallery <span aria-hidden="true">→</span>
          </Link>
        </RevealOnScroll>

        <RevealOnScroll stagger={0.08} className="mt-14 grid gap-8 lg:grid-cols-2">
          {results.map((item) => (
            <div key={item.id} data-reveal>
              <BeforeAfterSlider item={item} />
            </div>
          ))}
        </RevealOnScroll>

        <p className="mt-8 text-center text-xs text-[#1B1612]/65">
          {siteData.brand.complianceLine}
        </p>
      </div>
    </section>
  );
}
