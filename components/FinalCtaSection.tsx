import { siteData } from "@/data/site";
import { MagneticButton } from "@/components/MagneticButton";
import { RevealOnScroll } from "@/components/RevealOnScroll";

export function FinalCtaSection({
  heading = "Begin with a calm, surgeon-reviewed scalp diagnostic.",
  subcopy = "Receive a written graft and medical therapy plan with zero sales pressure and clear pricing before you decide.",
}: {
  heading?: string;
  subcopy?: string;
}) {
  return (
    <section className="border-t border-[#1B1612]/8 bg-[#FBF8F3] py-24 sm:py-32">
      <div className="mx-auto max-w-5xl px-6 text-center sm:px-8">
        <RevealOnScroll>
          <p
            data-reveal
            className="text-xs font-semibold uppercase tracking-[0.22em] text-[#A44E24]"
          >
            PRIVATE CONSULTATION
          </p>
          <h2
            data-reveal
            className="mt-4 font-display text-3xl font-medium leading-tight text-[#1B1612] sm:text-5xl"
          >
            {heading}
          </h2>
          <p
            data-reveal
            className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[#1B1612]/75"
          >
            {subcopy}
          </p>

          <div
            data-reveal
            className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row"
          >
            <MagneticButton
              href="/contact"
              className="bg-[#1B1612] px-8 py-4 text-sm font-semibold text-[#FBF8F3] hover:bg-[#A44E24]"
            >
              Book a consultation <span aria-hidden="true">→</span>
            </MagneticButton>
            <a
              href={siteData.contact.phoneHref}
              className="inline-flex items-center gap-2 rounded-full border border-[#1B1612]/20 bg-[#F3EBDF] px-7 py-4 text-sm font-semibold text-[#1B1612] transition-colors hover:border-[#A44E24] hover:text-[#A44E24]"
            >
              Call {siteData.contact.phoneDisplay}
            </a>
          </div>
        </RevealOnScroll>
      </div>
    </section>
  );
}
