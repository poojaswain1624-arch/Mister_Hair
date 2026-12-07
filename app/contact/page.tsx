import { siteData } from "@/data/site";
import { buildMetadata } from "@/lib/seo";
import { PageHero } from "@/components/PageHero";
import { ContactForm } from "@/components/ContactForm";

export const metadata = buildMetadata({
  title: "Contact & Consultation",
  description:
    "Book a private trichoscopy and surgeon consultation at Mister Hair, call our triage line, or connect via WhatsApp.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <>
      <PageHero
        eyebrow="CONSULTATION DESK"
        title="Schedule a private scalp & hairline assessment."
        description="Speak directly with our clinical coordination team or request an in-clinic trichoscopy appointment."
      />

      <section className="bg-[#FBF8F3] py-16 sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-12 px-6 sm:px-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <ContactForm />
          </div>

          <aside className="space-y-6 lg:col-span-5">
            <div className="rounded-[24px] border border-[#1B1612]/10 bg-[#1B1612] p-7 text-[#FBF8F3]">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E7B58C]">
                DIRECT LINE
              </p>
              <h2 className="mt-2 font-display text-2xl font-medium">
                {siteData.hero.consultationLabel}
              </h2>
              <p className="mt-3 text-sm text-[#FBF8F3]/75">
                {siteData.contact.hoursSummary}
              </p>
              <a
                href={siteData.contact.phoneHref}
                className="mt-5 inline-flex rounded-full bg-[#A44E24] px-6 py-3 text-sm font-semibold text-[#FBF8F3] hover:bg-[#E7B58C] hover:text-[#1B1612]"
              >
                Call {siteData.contact.phoneDisplay}
              </a>
              <div className="mt-5 border-t border-[#FBF8F3]/15 pt-5 text-sm">
                <p className="text-[#FBF8F3]/70">Email</p>
                <a
                  href={`mailto:${siteData.contact.email}`}
                  className="font-medium text-[#E7B58C] hover:underline"
                >
                  {siteData.contact.email}
                </a>
                <p className="mt-3 text-[#FBF8F3]/70">WhatsApp Concierge</p>
                <a
                  href={siteData.contact.whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-[#E7B58C] hover:underline"
                >
                  {siteData.contact.whatsappDisplay} ↗
                </a>
              </div>
            </div>

            <div className="rounded-[24px] border border-[#1B1612]/10 bg-[#F3EBDF]/60 p-7">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#A44E24]">
                CLINIC LOCATIONS
              </p>
              <ul className="mt-4 space-y-4">
                {siteData.clinics.slice(0, 3).map((c) => (
                  <li
                    key={c.id}
                    className="border-b border-[#1B1612]/10 pb-4 last:border-0 last:pb-0"
                  >
                    <p className="font-display text-lg font-medium text-[#1B1612]">
                      {c.name}
                    </p>
                    <p className="mt-1 text-xs text-[#1B1612]/70">{c.address}</p>
                    <a
                      href={c.phoneHref}
                      className="mt-1.5 inline-block text-xs font-semibold text-[#A44E24] hover:underline"
                    >
                      {c.phone}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
