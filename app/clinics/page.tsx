import Image from "next/image";
import Link from "next/link";
import { getResolvedClinics } from "@/lib/assets";
import { buildMetadata } from "@/lib/seo";
import { PageHero } from "@/components/PageHero";
import { FinalCtaSection } from "@/components/FinalCtaSection";

export const metadata = buildMetadata({
  title: "Clinics",
  description:
    "Visit Mister Hair surgical suites and trichoscopy consultation lounges. Addresses, hours, and direct click-to-call numbers.",
  path: "/clinics",
});

export default function ClinicsPage() {
  const clinics = getResolvedClinics();
  return (
    <>
      <PageHero
        eyebrow="LOCATIONS"
        title="Find a MisterHair Clinic near you across Bengaluru & South India."
        description="Twelve consultation and hair restoration clinics across Karnataka, Telangana, and Andhra Pradesh — open daily from 10:00 AM to 8:00 PM."
      />

      <section className="bg-[#1B1612] py-20 text-[#FBF8F3] sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-8 px-6 sm:px-8 md:grid-cols-2">
          {clinics.map((clinic, idx) => (
            <article
              key={clinic.id}
              className={`overflow-hidden rounded-[28px] border border-[#E7B58C]/20 bg-[#251E19] p-6 ${
                idx === 0 ? "md:col-span-2 lg:grid lg:grid-cols-12 lg:gap-8" : ""
              }`}
            >
              <div
                className={`relative aspect-[16/10] w-full overflow-hidden rounded-[20px] bg-[#120D0A] ${
                  idx === 0 ? "lg:col-span-6 lg:aspect-auto lg:min-h-[320px]" : ""
                }`}
              >
                {clinic.isRealPhoto ? (
                  <Image
                    src={clinic.image}
                    alt={clinic.imageAlt}
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center border border-dashed border-[#E7B58C]/25 p-6 text-center">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#E7B58C]">
                      [REAL PHOTO NEEDED]
                    </p>
                    <p className="mt-2 font-display text-lg font-medium text-[#FBF8F3]">
                      {clinic.name}
                    </p>
                    <p className="mt-1 text-xs text-[#FBF8F3]/60">
                      Clinic interior & reception photo pending
                    </p>
                  </div>
                )}
                <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                  {clinic.isFlagship && (
                    <span className="rounded-full bg-[#A44E24] px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#FBF8F3]">
                      Flagship
                    </span>
                  )}
                  <span className="rounded-full border border-[#E7B58C]/35 bg-[#1B1612]/80 px-3 py-1 text-xs text-[#E7B58C]">
                    {clinic.hours}
                  </span>
                </div>
              </div>

              <div
                className={`mt-6 flex flex-col justify-between ${
                  idx === 0 ? "lg:col-span-6 lg:mt-0 lg:py-2" : ""
                }`}
              >
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E7B58C]">
                    {clinic.city}
                  </p>
                  <h2 className="mt-2 font-display text-2xl font-medium sm:text-3xl">
                    {clinic.name}
                  </h2>
                  <p className="mt-3 text-sm text-[#FBF8F3]/80">
                    {clinic.address}
                  </p>
                  <p className="mt-2 text-xs text-[#E7B58C]/85">
                    {clinic.suites}
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <a
                    href={clinic.phoneHref}
                    className="inline-flex items-center rounded-full bg-[#A44E24] px-5 py-2.5 text-sm font-semibold text-[#FBF8F3] hover:bg-[#E7B58C] hover:text-[#1B1612]"
                  >
                    Call {clinic.phone}
                  </a>
                  <a
                    href={clinic.directionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center rounded-full border border-[#E7B58C]/35 px-5 py-2.5 text-sm font-semibold text-[#FBF8F3] hover:border-[#E7B58C]"
                  >
                    Directions ↗
                  </a>
                  <Link
                    href="/contact"
                    className="inline-flex items-center rounded-full border border-[#FBF8F3]/20 px-5 py-2.5 text-sm font-semibold text-[#FBF8F3] hover:border-[#E7B58C]"
                  >
                    Book here
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <FinalCtaSection />
    </>
  );
}
