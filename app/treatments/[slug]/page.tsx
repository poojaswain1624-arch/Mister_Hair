import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getPublishedTreatmentBySlug,
  getPublishedTreatments,
} from "@/lib/clinic-service";
import { buildMetadata, getFaqJsonLd } from "@/lib/seo";
import { PageHero } from "@/components/PageHero";
import { MagneticButton } from "@/components/MagneticButton";
import { FinalCtaSection } from "@/components/FinalCtaSection";

export const revalidate = 60;
export const dynamicParams = true;

export async function generateStaticParams() {
  const treatments = await getPublishedTreatments();
  return treatments.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const treatment = await getPublishedTreatmentBySlug(slug);
  if (!treatment) {
    return buildMetadata({
      title: "Treatment Not Found",
      description: "Requested treatment page could not be found.",
      path: `/treatments/${slug}`,
    });
  }
  return buildMetadata({
    title: treatment.title,
    description: treatment.shortDescription,
    path: `/treatments/${treatment.slug}`,
  });
}

export default async function TreatmentDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const allTreatments = await getPublishedTreatments();
  const treatment = allTreatments.find((t) => t.slug === slug);
  if (!treatment) notFound();

  const faqLd = getFaqJsonLd(treatment.faq);
  const otherTreatments = allTreatments
    .filter((t) => t.slug !== treatment.slug)
    .slice(0, 3);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
      />

      <PageHero
        eyebrow={`${treatment.number} · ${treatment.category}`}
        title={treatment.title}
        description={treatment.shortDescription}
        backHref="/treatments"
        backLabel="All treatments"
      />

      <section className="bg-[#FBF8F3] py-16 sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-12 px-6 sm:px-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-t-[999px] rounded-b-[24px] border border-[#1B1612]/10 bg-[#1B1612]">
              <Image
                src={treatment.image}
                alt={treatment.imageAlt}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 40vw"
                className="object-cover"
              />
            </div>

            <div className="mt-6 rounded-[22px] border border-[#1B1612]/10 bg-[#F3EBDF] p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A44E24]">
                Protocol Cadence
              </p>
              <p className="mt-2 text-sm font-medium text-[#1B1612]">
                {treatment.sessionsDowntime}
              </p>
              <p className="mt-3 text-xs leading-relaxed text-[#1B1612]/70">
                {treatment.protocolNote}
              </p>
              <MagneticButton
                href="/contact"
                className="mt-5 w-full bg-[#1B1612] px-6 py-3.5 text-sm font-semibold text-[#FBF8F3] hover:bg-[#A44E24]"
              >
                Book assessment for {treatment.title} →
              </MagneticButton>
            </div>
          </div>

          <div className="space-y-12 lg:col-span-7">
            <div>
              <h2 className="font-display text-2xl font-medium text-[#1B1612] sm:text-3xl">
                Clinical overview
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#1B1612]/80">
                {treatment.overview}
              </p>
            </div>

            <div className="rounded-[24px] border border-[#1B1612]/10 bg-[#F3EBDF]/55 p-6 sm:p-8">
              <h2 className="font-display text-2xl font-medium text-[#1B1612]">
                Typical candidacy
              </h2>
              <ul className="mt-4 space-y-3">
                {treatment.candidacy.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-3 text-sm leading-relaxed text-[#1B1612]/80"
                  >
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#A44E24]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="font-display text-2xl font-medium text-[#1B1612] sm:text-3xl">
                Step-by-step clinical sequence
              </h2>
              <div className="mt-6 space-y-4">
                {treatment.steps.map((step, idx) => (
                  <div
                    key={step.title}
                    className="rounded-[20px] border border-[#1B1612]/10 bg-[#FBF8F3] p-5"
                  >
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A44E24]">
                      Step 0{idx + 1}
                    </p>
                    <h3 className="mt-1 font-display text-xl font-medium text-[#1B1612]">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#1B1612]/75">
                      {step.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[24px] border border-[#1B1612]/10 bg-[#1B1612] p-6 text-[#FBF8F3] sm:p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E7B58C]">
                RECOVERY &amp; FOLLOW-UP
              </p>
              <p className="mt-3 text-sm leading-relaxed text-[#FBF8F3]/85">
                {treatment.recovery}
              </p>
            </div>

            <div>
              <h2 className="font-display text-2xl font-medium text-[#1B1612]">
                Frequently asked questions
              </h2>
              <div className="mt-5 space-y-4">
                {treatment.faq.map((f) => (
                  <div
                    key={f.q}
                    className="rounded-[20px] border border-[#1B1612]/10 bg-[#F3EBDF]/45 p-5"
                  >
                    <h3 className="font-display text-lg font-medium text-[#1B1612]">
                      {f.q}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#1B1612]/75">
                      {f.a}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Related treatments */}
        <div className="mx-auto mt-20 max-w-7xl border-t border-[#1B1612]/10 px-6 pt-16 sm:px-8">
          <h2 className="font-display text-2xl font-medium text-[#1B1612]">
            Related protocols
          </h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {otherTreatments.map((other) => (
              <Link
                key={other.slug}
                href={`/treatments/${other.slug}`}
                className="rounded-[22px] border border-[#1B1612]/10 bg-[#F3EBDF]/55 p-5 transition-colors hover:border-[#A44E24]/40 hover:bg-[#F3EBDF]"
              >
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A44E24]">
                  {other.number} · {other.category}
                </p>
                <h3 className="mt-2 font-display text-xl font-medium text-[#1B1612]">
                  {other.title}
                </h3>
                <p className="mt-2 text-sm text-[#1B1612]/75">
                  {other.shortDescription}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <FinalCtaSection />
    </>
  );
}
