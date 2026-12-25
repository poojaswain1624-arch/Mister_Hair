import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ChevronDown, MapPin, Phone, Star } from "lucide-react";
import {
  siteData,
  type ClinicItem,
  type DoctorItem,
  type ResultCase,
  type TreatmentItem,
} from "@/data/site";
import type { PublicTestimonial } from "@/lib/engagement-service";
import type { PageBlock } from "@/lib/page-blocks";

export interface PageRenderContext {
  treatments: TreatmentItem[];
  doctors: DoctorItem[];
  branches: (ClinicItem & { isRealPhoto?: boolean })[];
  results: ResultCase[];
  testimonials: PublicTestimonial[];
}

function takeLimit<T>(items: T[], limit: number): T[] {
  if (!limit || limit <= 0) return items;
  return items.slice(0, limit);
}

export function PageBlockRendererView({
  blocks,
  context,
  isPreview = false,
  forceMobile = false,
}: {
  blocks: PageBlock[];
  context: PageRenderContext;
  isPreview?: boolean;
  forceMobile?: boolean;
}) {
  const visibleBlocks = blocks.filter((b) => b.visible);

  if (visibleBlocks.length === 0) {
    return (
      <section className="public-preview-scope bg-[#FBF8F3] px-6 py-24 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#A44E24]">
          EMPTY PAGE
        </p>
        <p className="mt-2 font-display text-2xl text-[#1B1612]">
          Add visible blocks in the Page Builder to populate this page.
        </p>
      </section>
    );
  }

  const sectionPad = forceMobile ? "py-12" : "py-16 sm:py-20";
  const containerPad = forceMobile ? "px-5" : "px-6 sm:px-8";
  const headingSize = forceMobile ? "text-2xl" : "text-3xl sm:text-4xl";

  return (
    <div className="public-preview-scope bg-[#FBF8F3] text-[#1B1612]">
      {visibleBlocks.map((block) => {
        switch (block.type) {
          case "hero": {
            const d = block.data;
            const dark = d.theme === "dark";
            return (
              <section
                key={block.id}
                className={`${
                  dark
                    ? "bg-[#1B1612] text-[#FBF8F3]"
                    : "border-b border-[#1B1612]/10 bg-[#F3EBDF]/65 text-[#1B1612]"
                } ${forceMobile ? "py-12" : "py-16 sm:py-24"}`}
              >
                <div
                  className={`mx-auto grid max-w-7xl items-center gap-8 ${containerPad} ${
                    forceMobile ? "grid-cols-1" : "lg:grid-cols-12 lg:gap-10"
                  }`}
                >
                  <div
                    className={
                      forceMobile || !d.imageUrl
                        ? d.imageUrl
                          ? ""
                          : "mx-auto max-w-3xl text-center lg:col-span-12"
                        : "lg:col-span-7"
                    }
                  >
                    {d.eyebrow && (
                      <p
                        className={`font-mono text-xs font-medium uppercase tracking-[0.2em] ${
                          dark ? "text-[#E7B58C]" : "text-[#A44E24]"
                        }`}
                      >
                        {d.eyebrow}
                      </p>
                    )}
                    <h1
                      className={`mt-4 font-display font-medium leading-[1.1] tracking-tight ${
                        forceMobile ? "text-3xl" : "text-3xl sm:text-5xl"
                      }`}
                    >
                      {d.title}
                    </h1>
                    {d.description && (
                      <p
                        className={`mt-4 max-w-2xl leading-relaxed ${
                          forceMobile ? "text-sm" : "mt-5 text-base sm:text-lg"
                        } ${d.imageUrl ? "" : "mx-auto"} ${
                          dark ? "text-[#FBF8F3]/75" : "text-[#1B1612]/75"
                        }`}
                      >
                        {d.description}
                      </p>
                    )}
                    {(d.primaryCtaLabel || d.secondaryCtaLabel) && (
                      <div
                        className={`mt-6 flex flex-wrap gap-3 ${
                          forceMobile ? "" : "mt-8 gap-3.5"
                        } ${d.imageUrl ? "" : "justify-center"}`}
                      >
                        {d.primaryCtaLabel && (
                          <Link
                            href={isPreview ? "#" : d.primaryCtaHref || "/contact"}
                            className={`inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition-colors ${
                              dark
                                ? "bg-[#E7B58C] text-[#1B1612] hover:bg-[#FBF8F3]"
                                : "bg-[#1B1612] text-[#FBF8F3] hover:bg-[#A44E24]"
                            }`}
                          >
                            <span>{d.primaryCtaLabel}</span>
                            <ArrowUpRight className="h-4 w-4" />
                          </Link>
                        )}
                        {d.secondaryCtaLabel && (
                          <Link
                            href={isPreview ? "#" : d.secondaryCtaHref || "/treatments"}
                            className={`inline-flex items-center gap-2 rounded-full border px-5 py-3 text-sm font-semibold transition-colors ${
                              dark
                                ? "border-[#FBF8F3]/25 text-[#FBF8F3] hover:bg-[#FBF8F3]/10"
                                : "border-[#1B1612]/20 bg-white/70 text-[#1B1612] hover:bg-white"
                            }`}
                          >
                            <span>{d.secondaryCtaLabel}</span>
                          </Link>
                        )}
                      </div>
                    )}
                  </div>

                  {d.imageUrl && (
                    <div className={forceMobile ? "" : "lg:col-span-5"}>
                      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[20px] border border-[#1B1612]/10 bg-[#1B1612]">
                        <Image
                          src={d.imageUrl}
                          alt={d.imageAlt || d.title}
                          fill
                          unoptimized
                          className="object-cover"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </section>
            );
          }

          case "rich_text": {
            const d = block.data;
            return (
              <section key={block.id} className={`bg-[#FBF8F3] ${sectionPad}`}>
                <div className={`mx-auto max-w-4xl ${containerPad}`}>
                  {d.eyebrow && (
                    <p className="font-mono text-xs font-medium uppercase tracking-[0.2em] text-[#A44E24]">
                      {d.eyebrow}
                    </p>
                  )}
                  {d.heading && (
                    <h2 className={`mt-2 font-display font-medium tracking-tight text-[#1B1612] ${headingSize}`}>
                      {d.heading}
                    </h2>
                  )}
                  <div
                    className="mt-6 space-y-4 text-base leading-relaxed text-[#1B1612]/80 [&_h2]:mt-8 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-medium [&_h2]:text-[#1B1612] [&_h3]:mt-6 [&_h3]:font-display [&_h3]:text-xl [&_h3]:text-[#1B1612] [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:space-y-1.5 [&_ol]:pl-6 [&_a]:text-[#A44E24] [&_a]:underline"
                    dangerouslySetInnerHTML={{ __html: d.html }}
                  />
                </div>
              </section>
            );
          }

          case "treatments": {
            const d = block.data;
            const list = takeLimit(context.treatments, d.limit);
            return (
              <section key={block.id} className={`border-t border-[#1B1612]/10 bg-[#FBF8F3] ${sectionPad}`}>
                <div className={`mx-auto max-w-7xl ${containerPad}`}>
                  <div className="max-w-2xl">
                    {d.eyebrow && (
                      <p className="font-mono text-xs font-medium uppercase tracking-[0.2em] text-[#A44E24]">
                        {d.eyebrow}
                      </p>
                    )}
                    <h2 className={`mt-2 font-display font-medium tracking-tight text-[#1B1612] ${headingSize}`}>
                      {d.heading}
                    </h2>
                    {d.description && (
                      <p className="mt-3 text-base text-[#1B1612]/70">{d.description}</p>
                    )}
                  </div>

                  <div
                    className={`mt-8 grid gap-6 ${
                      forceMobile ? "grid-cols-1" : "sm:mt-10 sm:grid-cols-2 lg:grid-cols-3"
                    }`}
                  >
                    {list.map((t) => (
                      <article
                        key={t.slug}
                        className="flex flex-col overflow-hidden rounded-[24px] border border-[#1B1612]/10 bg-[#F3EBDF]/55"
                      >
                        <div className="relative aspect-[16/10] w-full bg-[#1B1612]">
                          <Image
                            src={t.image}
                            alt={t.imageAlt}
                            fill
                            unoptimized
                            className="object-cover"
                          />
                        </div>
                        <div className="flex flex-1 flex-col justify-between p-6">
                          <div>
                            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#A44E24]">
                              {t.number} · {t.category}
                            </p>
                            <h3 className="mt-1.5 font-display text-xl font-medium text-[#1B1612]">
                              {t.title}
                            </h3>
                            <p className="mt-2 text-sm leading-relaxed text-[#1B1612]/75">
                              {t.shortDescription}
                            </p>
                          </div>
                          <Link
                            href={isPreview ? "#" : `/treatments/${t.slug}`}
                            className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#A44E24] hover:underline"
                          >
                            <span>View protocol</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              </section>
            );
          }

          case "doctors": {
            const d = block.data;
            const list = takeLimit(context.doctors, d.limit);
            return (
              <section key={block.id} className={`border-t border-[#1B1612]/10 bg-[#FBF8F3] ${sectionPad}`}>
                <div className={`mx-auto max-w-7xl ${containerPad}`}>
                  <div className="max-w-2xl">
                    {d.eyebrow && (
                      <p className="font-mono text-xs font-medium uppercase tracking-[0.2em] text-[#A44E24]">
                        {d.eyebrow}
                      </p>
                    )}
                    <h2 className={`mt-2 font-display font-medium tracking-tight text-[#1B1612] ${headingSize}`}>
                      {d.heading}
                    </h2>
                    {d.description && (
                      <p className="mt-3 text-base text-[#1B1612]/70">{d.description}</p>
                    )}
                  </div>

                  <div
                    className={`mt-8 grid gap-8 ${
                      forceMobile ? "grid-cols-1" : "sm:mt-10 md:grid-cols-3"
                    }`}
                  >
                    {list.map((doc) => (
                      <article
                        key={doc.id}
                        className="flex flex-col rounded-[28px] border border-[#1B1612]/10 bg-[#F3EBDF]/50 p-6"
                      >
                        <div className="relative aspect-[4/5] w-full overflow-hidden rounded-t-[999px] rounded-b-[18px] bg-[#F3EBDF]">
                          <Image
                            src={doc.image}
                            alt={doc.imageAlt}
                            fill
                            unoptimized
                            className="object-cover object-[50%_20%]"
                          />
                        </div>
                        <div className="mt-5 flex-1">
                          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A44E24]">
                            {doc.role}
                          </p>
                          <h3 className="mt-1.5 font-display text-2xl font-medium text-[#1B1612]">
                            {doc.name}
                          </h3>
                          <p className="mt-1 text-sm font-medium text-[#1B1612]/80">
                            {doc.qualification}
                          </p>
                          <p className="mt-3 text-sm leading-relaxed text-[#1B1612]/75">
                            {doc.bio}
                          </p>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              </section>
            );
          }

          case "branches": {
            const d = block.data;
            const list = takeLimit(context.branches, d.limit);
            return (
              <section key={block.id} className={`border-t border-[#1B1612]/10 bg-[#F3EBDF]/45 ${sectionPad}`}>
                <div className={`mx-auto max-w-7xl ${containerPad}`}>
                  <div className="max-w-2xl">
                    {d.eyebrow && (
                      <p className="font-mono text-xs font-medium uppercase tracking-[0.2em] text-[#A44E24]">
                        {d.eyebrow}
                      </p>
                    )}
                    <h2 className={`mt-2 font-display font-medium tracking-tight text-[#1B1612] ${headingSize}`}>
                      {d.heading}
                    </h2>
                    {d.description && (
                      <p className="mt-3 text-base text-[#1B1612]/70">{d.description}</p>
                    )}
                  </div>

                  <div
                    className={`mt-8 grid gap-6 ${
                      forceMobile ? "grid-cols-1" : "sm:mt-10 md:grid-cols-2"
                    }`}
                  >
                    {list.map((clinic) => (
                      <article
                        key={clinic.id}
                        className="flex flex-col justify-between rounded-[24px] border border-[#1B1612]/10 bg-[#FBF8F3] p-6"
                      >
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#A44E24]">
                              {clinic.city}
                            </p>
                            {clinic.isFlagship && (
                              <span className="rounded-full bg-[#1B1612] px-2.5 py-0.5 text-[11px] font-semibold text-[#E7B58C]">
                                Flagship
                              </span>
                            )}
                          </div>
                          <h3 className="mt-1.5 font-display text-2xl font-medium text-[#1B1612]">
                            {clinic.name}
                          </h3>
                          <p className="mt-2 text-sm leading-relaxed text-[#1B1612]/75">
                            {clinic.address}
                          </p>
                          <p className="mt-2 text-xs text-[#1B1612]/65">
                            {clinic.hours} · {clinic.suites}
                          </p>
                        </div>

                        <div className="mt-5 flex flex-wrap gap-3 border-t border-[#1B1612]/10 pt-4">
                          <a
                            href={isPreview ? "#" : clinic.phoneHref}
                            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B1612] hover:text-[#A44E24]"
                          >
                            <Phone className="h-3.5 w-3.5 text-[#A44E24]" />
                            <span>{clinic.phone}</span>
                          </a>
                          <a
                            href={isPreview ? "#" : clinic.directionsUrl}
                            target={isPreview ? undefined : "_blank"}
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-sm font-semibold text-[#A44E24] hover:underline"
                          >
                            <MapPin className="h-3.5 w-3.5" />
                            <span>Directions</span>
                          </a>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              </section>
            );
          }

          case "results": {
            const d = block.data;
            const list = takeLimit(context.results, d.limit);
            return (
              <section key={block.id} className={`border-t border-[#1B1612]/10 bg-[#FBF8F3] ${sectionPad}`}>
                <div className={`mx-auto max-w-7xl ${containerPad}`}>
                  <div className="max-w-2xl">
                    {d.eyebrow && (
                      <p className="font-mono text-xs font-medium uppercase tracking-[0.2em] text-[#A44E24]">
                        {d.eyebrow}
                      </p>
                    )}
                    <h2 className={`mt-2 font-display font-medium tracking-tight text-[#1B1612] ${headingSize}`}>
                      {d.heading}
                    </h2>
                    {d.description && (
                      <p className="mt-3 text-base text-[#1B1612]/70">{d.description}</p>
                    )}
                  </div>

                  <div
                    className={`mt-8 grid gap-8 ${
                      forceMobile ? "grid-cols-1" : "sm:mt-10 md:grid-cols-2"
                    }`}
                  >
                    {list.map((c) => (
                      <article
                        key={c.id}
                        className="rounded-[24px] border border-[#1B1612]/10 bg-[#F3EBDF]/55 p-6"
                      >
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[14px] bg-[#1B1612]">
                              <Image
                                src={c.beforeImage}
                                alt={c.beforeAlt}
                                fill
                                unoptimized
                                className="object-cover"
                              />
                            </div>
                            <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#1B1612]/65">
                              Before
                            </p>
                          </div>
                          <div>
                            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[14px] bg-[#1B1612]">
                              <Image
                                src={c.afterImage}
                                alt={c.afterAlt}
                                fill
                                unoptimized
                                className="object-cover"
                              />
                            </div>
                            <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#A44E24]">
                              After · {c.monthsSinceSurgery}
                            </p>
                          </div>
                        </div>

                        <h3 className="mt-4 font-display text-xl font-medium text-[#1B1612]">
                          {c.procedure}
                        </h3>
                        <p className="mt-1 text-xs font-medium text-[#1B1612]/70">
                          {c.grafts} · {c.doctor}
                        </p>
                        {c.note && (
                          <p className="mt-2.5 text-sm leading-relaxed text-[#1B1612]/80">
                            {c.note}
                          </p>
                        )}
                      </article>
                    ))}
                  </div>
                </div>
              </section>
            );
          }

          case "testimonials": {
            const d = block.data;
            const list = takeLimit(context.testimonials, d.limit);
            return (
              <section key={block.id} className={`border-t border-[#1B1612]/10 bg-[#F3EBDF]/50 ${sectionPad}`}>
                <div className={`mx-auto max-w-7xl ${containerPad}`}>
                  <div className="max-w-2xl">
                    {d.eyebrow && (
                      <p className="font-mono text-xs font-medium uppercase tracking-[0.2em] text-[#A44E24]">
                        {d.eyebrow}
                      </p>
                    )}
                    <h2 className={`mt-2 font-display font-medium tracking-tight text-[#1B1612] ${headingSize}`}>
                      {d.heading}
                    </h2>
                    {d.description && (
                      <p className="mt-3 text-base text-[#1B1612]/70">{d.description}</p>
                    )}
                  </div>

                  {list.length === 0 ? (
                    <p className="mt-8 rounded-[18px] border border-[#1B1612]/10 bg-[#FBF8F3] p-6 text-sm text-[#1B1612]/70">
                      Publish consent-verified patient testimonials in /admin/testimonials to display reviews here.
                    </p>
                  ) : (
                    <div
                      className={`mt-8 grid gap-6 ${
                        forceMobile ? "grid-cols-1" : "sm:mt-10 md:grid-cols-3"
                      }`}
                    >
                      {list.map((t) => (
                        <blockquote
                          key={t.id}
                          className="flex flex-col justify-between rounded-[24px] border border-[#1B1612]/10 bg-[#FBF8F3] p-6"
                        >
                          <div>
                            <div className="flex gap-1 text-[#A44E24]">
                              {Array.from({ length: t.rating }).map((_, idx) => (
                                <Star
                                  key={idx}
                                  className="h-4 w-4 fill-[#A44E24]"
                                />
                              ))}
                            </div>
                            <p className="mt-4 text-sm leading-relaxed text-[#1B1612]/85">
                              &ldquo;{t.quote}&rdquo;
                            </p>
                          </div>
                          <footer className="mt-5 border-t border-[#1B1612]/10 pt-3">
                            <p className="text-sm font-semibold text-[#1B1612]">
                              {t.patientName}
                            </p>
                            <p className="text-xs text-[#1B1612]/65">
                              {t.treatmentLabel} · {t.city}
                            </p>
                          </footer>
                        </blockquote>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            );
          }

          case "faq": {
            const d = block.data;
            return (
              <section key={block.id} className={`border-t border-[#1B1612]/10 bg-[#FBF8F3] ${sectionPad}`}>
                <div className={`mx-auto max-w-4xl ${containerPad}`}>
                  {d.eyebrow && (
                    <p className="font-mono text-xs font-medium uppercase tracking-[0.2em] text-[#A44E24]">
                      {d.eyebrow}
                    </p>
                  )}
                  <h2 className={`mt-2 font-display font-medium tracking-tight text-[#1B1612] ${headingSize}`}>
                    {d.heading}
                  </h2>
                  {d.description && (
                    <p className="mt-3 text-base text-[#1B1612]/70">{d.description}</p>
                  )}

                  <div className="mt-8 space-y-3">
                    {d.items.map((item, idx) => (
                      <details
                        key={idx}
                        className="group rounded-[18px] border border-[#1B1612]/12 bg-[#F3EBDF]/45 p-5"
                      >
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-lg font-medium text-[#1B1612]">
                          <span>{item.q}</span>
                          <ChevronDown className="h-5 w-5 shrink-0 text-[#A44E24] transition-transform group-open:rotate-180" />
                        </summary>
                        <p className="mt-3 text-sm leading-relaxed text-[#1B1612]/80">
                          {item.a}
                        </p>
                      </details>
                    ))}
                  </div>
                </div>
              </section>
            );
          }

          case "cta": {
            const d = block.data;
            const dark = d.theme === "dark";
            return (
              <section
                key={block.id}
                className={`${
                  dark
                    ? "bg-[#1B1612] text-[#FBF8F3]"
                    : "border-t border-[#1B1612]/10 bg-[#F3EBDF] text-[#1B1612]"
                } ${sectionPad}`}
              >
                <div className={`mx-auto max-w-4xl text-center ${containerPad}`}>
                  {d.eyebrow && (
                    <p
                      className={`font-mono text-xs font-medium uppercase tracking-[0.2em] ${
                        dark ? "text-[#E7B58C]" : "text-[#A44E24]"
                      }`}
                    >
                      {d.eyebrow}
                    </p>
                  )}
                  <h2 className={`mt-3 font-display font-medium tracking-tight ${headingSize}`}>
                    {d.heading}
                  </h2>
                  {d.description && (
                    <p
                      className={`mx-auto mt-4 max-w-2xl text-base leading-relaxed ${
                        dark ? "text-[#FBF8F3]/75" : "text-[#1B1612]/75"
                      }`}
                    >
                      {d.description}
                    </p>
                  )}
                  <div className="mt-8 flex flex-wrap justify-center gap-3.5">
                    {d.primaryLabel && (
                      <Link
                        href={isPreview ? "#" : d.primaryHref || "/contact"}
                        className={`inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold transition-colors ${
                          dark
                            ? "bg-[#E7B58C] text-[#1B1612] hover:bg-[#FBF8F3]"
                            : "bg-[#1B1612] text-[#FBF8F3] hover:bg-[#A44E24]"
                        }`}
                      >
                        <span>{d.primaryLabel}</span>
                        <ArrowUpRight className="h-4 w-4" />
                      </Link>
                    )}
                    {d.showCallButton && (
                      <a
                        href={isPreview ? "#" : siteData.contact.phoneHref}
                        className={`inline-flex items-center gap-2 rounded-full border px-6 py-3.5 text-sm font-semibold transition-colors ${
                          dark
                            ? "border-[#FBF8F3]/25 text-[#FBF8F3] hover:bg-[#FBF8F3]/10"
                            : "border-[#1B1612]/25 text-[#1B1612] hover:bg-[#1B1612]/5"
                        }`}
                      >
                        <Phone className="h-4 w-4" />
                        <span>Call {siteData.contact.phoneDisplay}</span>
                      </a>
                    )}
                  </div>
                </div>
              </section>
            );
          }
        }
      })}
    </div>
  );
}
