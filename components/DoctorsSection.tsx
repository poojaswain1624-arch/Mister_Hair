import Link from "next/link";
import Image from "next/image";
import { getResolvedDoctors } from "@/lib/assets";
import { RevealOnScroll } from "@/components/RevealOnScroll";

export function DoctorsSection() {
  const doctors = getResolvedDoctors();

  return (
    <section className="border-t border-[#1B1612]/8 bg-[#FBF8F3] py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-6 sm:px-8">
        <RevealOnScroll className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div data-reveal className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A44E24]">
              SURGICAL FACULTY
            </p>
            <h2 className="mt-3 font-display text-3xl font-medium text-[#1B1612] sm:text-4xl lg:text-5xl">
              Led by registered physicians, never sales brokers.
            </h2>
          </div>
          <Link
            data-reveal
            href="/doctors"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#A44E24] hover:underline underline-offset-4"
          >
            Meet the full medical team <span aria-hidden="true">→</span>
          </Link>
        </RevealOnScroll>

        <RevealOnScroll stagger={0.08} className="mt-14 grid gap-8 md:grid-cols-3">
          {doctors.map((doc) => (
            <article
              key={doc.id}
              data-reveal
              className="flex flex-col rounded-[24px] border border-[#1B1612]/10 bg-[#F3EBDF]/45 p-5"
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
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#A44E24]">
                  {doc.role}
                </p>
                <h3 className="mt-1.5 font-display text-2xl font-medium text-[#1B1612]">
                  {doc.name}
                </h3>
                <p className="mt-2 text-sm font-medium text-[#1B1612]/80">
                  {doc.qualification}
                </p>
                <div className="mt-4 space-y-1 border-t border-[#1B1612]/10 pt-4 text-xs text-[#1B1612]/70">
                  <p>{doc.registrationNumber}</p>
                  <p>{doc.yearsExperience}</p>
                </div>
              </div>
            </article>
          ))}
        </RevealOnScroll>
      </div>
    </section>
  );
}
