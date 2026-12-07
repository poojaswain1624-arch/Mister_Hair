import { siteData } from "@/data/site";
import { buildMetadata } from "@/lib/seo";
import { PageHero } from "@/components/PageHero";

export const metadata = buildMetadata({
  title: "Privacy Policy",
  description:
    "Patient privacy, consultation data handling, and clinical photography consent standards for Mister Hair.",
  path: "/privacy-policy",
});

export default function PrivacyPolicyPage() {
  return (
    <>
      <PageHero
        eyebrow="COMPLIANCE & PRIVACY"
        title="Privacy Policy & Clinical Consent Standards"
        description="Placeholder legal framework — have your regional healthcare privacy counsel review and finalize this policy prior to launch."
      />

      <section className="bg-[#FBF8F3] py-16 sm:py-24">
        <div className="mx-auto max-w-4xl space-y-8 px-6 text-sm leading-relaxed text-[#1B1612]/80 sm:px-8">
          <div className="rounded-[24px] border border-[#1B1612]/10 bg-[#F3EBDF]/55 p-6 sm:p-8">
            <h2 className="font-display text-2xl font-medium text-[#1B1612]">
              1. Consultation Enquiries
            </h2>
            <p className="mt-3">
              Information submitted via our consultation form (name, phone number, clinical concern, preferred clinic, and requested date) is used solely to coordinate your medical assessment with {siteData.brand.name}.
            </p>
          </div>

          <div className="rounded-[24px] border border-[#1B1612]/10 bg-[#F3EBDF]/55 p-6 sm:p-8">
            <h2 className="font-display text-2xl font-medium text-[#1B1612]">
              2. Clinical Photography &amp; Written Consent
            </h2>
            <p className="mt-3">
              {siteData.brand.complianceLine} No patient image is published on this website or in educational materials without explicit, revocable written authorization.
            </p>
          </div>

          <div className="rounded-[24px] border border-[#1B1612]/10 bg-[#F3EBDF]/55 p-6 sm:p-8">
            <h2 className="font-display text-2xl font-medium text-[#1B1612]">
              3. Data Protection Contact
            </h2>
            <p className="mt-3">
              For records requests or privacy enquiries, contact{" "}
              <a
                href={`mailto:${siteData.contact.email}`}
                className="font-semibold text-[#A44E24] underline"
              >
                {siteData.contact.email}
              </a>
              .
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
