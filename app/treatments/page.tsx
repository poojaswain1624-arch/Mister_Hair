import Link from "next/link";
import Image from "next/image";
import { getPublishedTreatments } from "@/lib/clinic-service";
import { buildMetadata } from "@/lib/seo";
import { PageHero } from "@/components/PageHero";
import { FinalCtaSection } from "@/components/FinalCtaSection";

export const revalidate = 60;

export const metadata = buildMetadata({
  title: "Treatments",
  description:
    "Explore FUE hair transplantation, DHI implanters, PRP growth factor therapy, digital trichoscopy, and medical hair loss protocols at Mister Hair.",
  path: "/treatments",
});

export default async function TreatmentsPage() {
  const treatments = await getPublishedTreatments();
  return (
    <>
      <PageHero
        eyebrow="CLINICAL TREATMENTS"
        title="Eight evidence-led pathways for hair restoration."
        description="Every protocol starts with high-magnification trichoscopy so surgical and medical plans match your exact follicular biology."
      />

      <section className="bg-[#FBF8F3] py-20 sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-8 px-6 sm:grid-cols-2 sm:px-8 lg:grid-cols-4">
          {treatments.map((t) => (
            <Link
              key={t.slug}
              href={`/treatments/${t.slug}`}
              className="group flex flex-col rounded-[24px] border border-[#1B1612]/10 bg-[#F3EBDF]/55 p-5 transition-transform duration-300 ease-out hover:-translate-y-1.5 hover:border-[#A44E24]/40 hover:bg-[#F3EBDF]"
            >
              <div className="relative aspect-[3/2] w-full overflow-hidden rounded-[14px] bg-[#1B1612]">
                <Image
                  src={t.image}
                  alt={t.imageAlt}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  className="object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                />
                <span className="absolute left-3 top-3 rounded-full bg-[#FBF8F3]/90 px-2.5 py-1 text-[11px] font-semibold tracking-[0.16em] text-[#1B1612]">
                  {t.number}
                </span>
              </div>

              <div className="mt-5 flex flex-1 flex-col">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#A44E24]">
                  {t.category}
                </p>
                <h2 className="mt-1.5 font-display text-xl font-medium text-[#1B1612]">
                  {t.title}
                </h2>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-[#1B1612]/75">
                  {t.shortDescription}
                </p>
                <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#1B1612]/10 pt-4">
                  <span className="text-xs font-medium text-[#1B1612]/70">
                    {t.sessionsDowntime}
                  </span>
                  <span
                    aria-hidden="true"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#1B1612]/15 bg-[#FBF8F3] text-[#1B1612] transition-all duration-300 group-hover:rotate-45 group-hover:border-[#A44E24] group-hover:bg-[#A44E24] group-hover:text-[#FBF8F3]"
                  >
                    ↗
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <FinalCtaSection />
    </>
  );
}
