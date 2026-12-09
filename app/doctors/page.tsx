import Image from "next/image";
import { getResolvedDoctors } from "@/lib/assets";
import { buildMetadata } from "@/lib/seo";
import { PageHero } from "@/components/PageHero";
import { FinalCtaSection } from "@/components/FinalCtaSection";

export const metadata = buildMetadata({
  title: "Doctors",
  description:
    "Meet the registered hair restoration surgeons and dermatology clinicians at Mister Hair.",
  path: "/doctors",
});

export default function DoctorsPage() {
  const doctors = getResolvedDoctors();
  return (
    <>
      <PageHero
        eyebrow="MEDICAL FACULTY"
        title="Surgeon-led from trichoscopy to final follow-up."
        description="Meet the registered hair restoration surgeons at Mister Hair Clinic, Bengaluru."
      />

      <section className="bg-[#FBF8F3] py-20 sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-10 px-6 sm:px-8 md:grid-cols-3">
          {doctors.map((doc) => (
            <article
              key={doc.id}
              className="flex flex-col rounded-[28px] border border-[#1B1612]/10 bg-[#F3EBDF]/50 p-6"
            >
              <div
                className={`relative aspect-[4/5] w-full overflow-hidden rounded-t-[999px] rounded-b-[18px] bg-[#F3EBDF] ${
                  doc.id === "doc-03" ? "mx-auto max-w-[854px]" : ""
                }`}
              >
                <Image
                  src={doc.image}
                  alt={doc.imageAlt}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className={`object-cover ${
                    doc.id === "doc-01"
                      ? "object-[50%_24%]"
                      : doc.id === "doc-02"
                        ? "object-[50%_20%]"
                        : "object-[50%_22%]"
                  }`}
                />
              </div>

              <div className="mt-6 flex-1">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#A44E24]">
                  {doc.role}
                </p>
                <h2 className="mt-2 font-display text-2xl font-medium text-[#1B1612]">
                  {doc.name}
                </h2>
                <p className="mt-1.5 text-sm font-medium text-[#1B1612]/80">
                  {doc.qualification}
                </p>
                <p className="mt-4 text-sm leading-relaxed text-[#1B1612]/75">
                  {doc.bio}
                </p>

                <dl className="mt-6 space-y-2 border-t border-[#1B1612]/10 pt-4 text-xs text-[#1B1612]/75">
                  <div className="flex justify-between gap-4">
                    <dt className="font-semibold text-[#1B1612]">Registration</dt>
                    <dd>{doc.registrationNumber}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="font-semibold text-[#1B1612]">Experience</dt>
                    <dd>{doc.yearsExperience}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="font-semibold text-[#1B1612]">Primary Clinic</dt>
                    <dd>{doc.clinic}</dd>
                  </div>
                  <div className="pt-1">
                    <dt className="font-semibold text-[#1B1612]">Clinical Focus</dt>
                    <dd className="mt-0.5">{doc.focus}</dd>
                  </div>
                </dl>
              </div>
            </article>
          ))}
        </div>
      </section>

      <FinalCtaSection />
    </>
  );
}
