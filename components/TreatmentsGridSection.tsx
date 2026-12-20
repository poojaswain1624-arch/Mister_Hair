import Link from "next/link";
import Image from "next/image";
import { getPublishedTreatments } from "@/lib/clinic-service";
import { RevealOnScroll } from "@/components/RevealOnScroll";

export async function TreatmentsGridSection() {
  const treatments = await getPublishedTreatments();
  return (
    <section
      id="treatments"
      className="border-t border-[#1B1612]/8 bg-[#FBF8F3] py-24 sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-6 sm:px-8">
        <RevealOnScroll className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div data-reveal className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A44E24]">
              CLINICAL PROTOCOLS
            </p>
            <h2 className="mt-3 font-display text-3xl font-medium text-[#1B1612] sm:text-4xl lg:text-5xl">
              Treatments matched to follicle biology.
            </h2>
          </div>
          <Link
            data-reveal
            href="/treatments"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#A44E24] hover:underline underline-offset-4"
          >
            Explore all treatments <span aria-hidden="true">→</span>
          </Link>
        </RevealOnScroll>

        <RevealOnScroll
          stagger={0.08}
          className="mt-14 grid gap-7 sm:grid-cols-2 lg:grid-cols-4"
        >
          {treatments.map((t) => (
            <Link
              key={t.slug}
              data-reveal
              href={`/treatments/${t.slug}`}
              className="group flex flex-col rounded-[24px] border border-[#1B1612]/10 bg-[#F3EBDF]/55 p-5 transition-transform duration-300 ease-out hover:-translate-y-1.5 hover:border-[#A44E24]/35 hover:bg-[#F3EBDF]"
            >
              <div className="relative aspect-[3/2] w-full overflow-hidden rounded-[14px] bg-[#1B1612]">
                <Image
                  src={t.image}
                  alt={t.imageAlt}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  className="object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                />
                <span className="absolute left-3 top-3 rounded-full bg-[#FBF8F3]/90 px-2.5 py-1 text-[11px] font-semibold tracking-[0.16em] text-[#1B1612] backdrop-blur-sm">
                  {t.number}
                </span>
              </div>

              <div className="mt-5 flex flex-1 flex-col">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#A44E24]">
                  {t.category}
                </p>
                <h3 className="mt-1.5 font-display text-xl font-medium text-[#1B1612]">
                  {t.title}
                </h3>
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
        </RevealOnScroll>
      </div>
    </section>
  );
}
