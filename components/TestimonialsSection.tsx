import { Star } from "lucide-react";
import { getPublishedTestimonials } from "@/lib/engagement-service";
import { RevealOnScroll } from "@/components/RevealOnScroll";

export async function TestimonialsSection() {
  const testimonials = await getPublishedTestimonials();
  if (testimonials.length === 0) return null;

  return (
    <section className="border-t border-[#1B1612]/8 bg-[#FBF8F3] py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-6 sm:px-8">
        <RevealOnScroll className="max-w-2xl">
          <p
            data-reveal
            className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A44E24]"
          >
            PATIENT EXPERIENCES
          </p>
          <h2
            data-reveal
            className="mt-3 font-display text-3xl font-medium text-[#1B1612] sm:text-4xl lg:text-5xl"
          >
            Verified stories from clinic consultations.
          </h2>
          <p data-reveal className="mt-3 text-sm text-[#1B1612]/75">
            Published only with written patient consent. Individual healing and density results vary.
          </p>
        </RevealOnScroll>

        <RevealOnScroll stagger={0.08} className="mt-12 grid gap-6 md:grid-cols-3">
          {testimonials.map((t) => (
            <article
              key={t.id}
              data-reveal
              className="flex flex-col justify-between rounded-[24px] border border-[#1B1612]/10 bg-[#F3EBDF]/55 p-6"
            >
              <div>
                <div
                  className="flex items-center gap-1"
                  aria-label={`${t.rating} out of 5 stars`}
                >
                  {Array.from({ length: t.rating }).map((_, idx) => (
                    <Star
                      key={idx}
                      className="h-3.5 w-3.5 fill-[#A44E24] text-[#A44E24]"
                    />
                  ))}
                </div>
                <blockquote className="mt-4 text-sm leading-relaxed text-[#1B1612]/85">
                  &ldquo;{t.quote}&rdquo;
                </blockquote>
              </div>

              <div className="mt-6 border-t border-[#1B1612]/10 pt-4">
                <p className="font-display text-lg font-medium text-[#1B1612]">
                  {t.patientName}
                </p>
                <p className="mt-0.5 text-xs text-[#1B1612]/65">
                  {t.treatmentLabel} · {t.city}
                </p>
              </div>
            </article>
          ))}
        </RevealOnScroll>
      </div>
    </section>
  );
}
