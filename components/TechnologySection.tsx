import Image from "next/image";
import { siteData } from "@/data/site";
import { RevealOnScroll } from "@/components/RevealOnScroll";

export function TechnologySection() {
  return (
    <section className="border-t border-[#1B1612]/8 bg-[#F3EBDF] py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-6 sm:px-8">
        <RevealOnScroll className="max-w-2xl">
          <p
            data-reveal
            className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A44E24]"
          >
            INSTRUMENTATION &amp; OPTICS
          </p>
          <h2
            data-reveal
            className="mt-3 font-display text-3xl font-medium text-[#1B1612] sm:text-4xl lg:text-5xl"
          >
            Clinical precision, verified by optical diagnostics.
          </h2>
          <p
            data-reveal
            className="mt-4 text-sm text-[#1B1612]/70"
          >
            Diagnostic, surgical, and regenerative modalities planned around your scalp assessment.
          </p>
        </RevealOnScroll>

        <RevealOnScroll
          stagger={0.08}
          className="mt-14 grid gap-7 md:grid-cols-2 lg:grid-cols-3"
        >
          {siteData.technologies.map((tech) => (
            <article
              key={tech.id}
              data-reveal
              className="flex flex-col overflow-hidden rounded-[24px] border border-[#1B1612]/10 bg-[#FBF8F3] p-5"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[18px] bg-[#1B1612]">
                <Image
                  src={tech.image}
                  alt={tech.imageAlt}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover"
                />
                <span className="absolute bottom-3 right-3 rounded-full border border-[#FBF8F3]/25 bg-[#1B1612]/80 px-3 py-1 text-[11px] font-medium text-[#FBF8F3]/85 backdrop-blur-sm">
                  Illustrative imagery
                </span>
              </div>
              <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#A44E24]">
                {tech.category}
              </p>
              <h3 className="mt-1.5 font-display text-xl font-medium text-[#1B1612]">
                {tech.name}
              </h3>
              <p className="mt-2.5 flex-1 text-sm leading-relaxed text-[#1B1612]/75">
                {tech.description}
              </p>
              <p className="mt-4 border-t border-[#1B1612]/10 pt-3.5 text-xs font-medium text-[#1B1612]/80">
                {tech.clinicalRole}
              </p>
            </article>
          ))}
        </RevealOnScroll>
      </div>
    </section>
  );
}
