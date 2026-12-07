import { siteData } from "@/data/site";
import { buildMetadata } from "@/lib/seo";
import { PageHero } from "@/components/PageHero";
import { MagneticButton } from "@/components/MagneticButton";
import { FinalCtaSection } from "@/components/FinalCtaSection";

export const metadata = buildMetadata({
  title: "Pricing",
  description:
    "Transparent pricing framework for trichoscopy diagnostics, FUE & DHI hair restoration, and PRP medical protocols at Mister Hair.",
  path: "/pricing",
});

export default function PricingPage() {
  return (
    <>
      <PageHero
        eyebrow="PUBLISHED FEES"
        title="Our consultation and procedure charges are explained at clinic."
        description="Every care plan starts with a medical diagnosis of your hair loss and donor reserve so you receive an itemized, transparent written quote with no obligation."
      />

      <section className="bg-[#FBF8F3] py-20 sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-8 px-6 sm:px-8 lg:grid-cols-3">
          {siteData.pricing.map((tier, idx) => (
            <article
              key={tier.id}
              className={`flex flex-col rounded-[28px] border p-7 ${
                idx === 1
                  ? "border-[#A44E24]/45 bg-[#1B1612] text-[#FBF8F3]"
                  : "border-[#1B1612]/12 bg-[#F3EBDF]/60 text-[#1B1612]"
              }`}
            >
              <p
                className={`text-xs font-semibold uppercase tracking-[0.18em] ${
                  idx === 1 ? "text-[#E7B58C]" : "text-[#A44E24]"
                }`}
              >
                {tier.category}
              </p>
              <h2 className="mt-2 font-display text-2xl font-medium">
                {tier.title}
              </h2>
              <p className="mt-5 font-display text-3xl font-medium">
                {tier.price}
              </p>
              <p
                className={`mt-1 text-xs ${
                  idx === 1 ? "text-[#FBF8F3]/70" : "text-[#1B1612]/65"
                }`}
              >
                {tier.unit}
              </p>

              <p
                className={`mt-5 text-sm leading-relaxed ${
                  idx === 1 ? "text-[#FBF8F3]/80" : "text-[#1B1612]/75"
                }`}
              >
                {tier.description}
              </p>

              <ul className="mt-6 flex-1 space-y-3 border-t border-current/15 pt-6 text-sm">
                {tier.includes.map((inc) => (
                  <li key={inc} className="flex items-start gap-2.5">
                    <span
                      className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                        idx === 1 ? "bg-[#E7B58C]" : "bg-[#A44E24]"
                      }`}
                    />
                    <span>{inc}</span>
                  </li>
                ))}
              </ul>

              <p
                className={`mt-6 text-xs leading-relaxed ${
                  idx === 1 ? "text-[#E7B58C]/90" : "text-[#A44E24]"
                }`}
              >
                {tier.note}
              </p>

              <MagneticButton
                href="/contact"
                className={`mt-6 w-full px-6 py-3.5 text-sm font-semibold ${
                  idx === 1
                    ? "bg-[#A44E24] text-[#FBF8F3] hover:bg-[#E7B58C] hover:text-[#1B1612]"
                    : "bg-[#1B1612] text-[#FBF8F3] hover:bg-[#A44E24]"
                }`}
              >
                Request itemized quote →
              </MagneticButton>
            </article>
          ))}
        </div>
      </section>

      <FinalCtaSection />
    </>
  );
}
