import Link from "next/link";

export function PageHero({
  eyebrow,
  title,
  description,
  backHref,
  backLabel,
}: {
  eyebrow: string;
  title: string;
  description: string;
  backHref?: string;
  backLabel?: string;
}) {
  return (
    <section className="border-b border-[#1B1612]/10 bg-[#FBF8F3] pb-16 pt-32 sm:pb-20 sm:pt-40">
      <div className="mx-auto max-w-7xl px-6 sm:px-8">
        {backHref && backLabel && (
          <Link
            href={backHref}
            className="mb-6 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#A44E24] hover:underline underline-offset-4"
          >
            ← {backLabel}
          </Link>
        )}
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#A44E24]">
          {eyebrow}
        </p>
        <h1 className="mt-3 max-w-4xl font-display text-4xl font-medium leading-[1.08] text-[#1B1612] sm:text-5xl lg:text-6xl">
          {title}
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#1B1612]/75 sm:text-lg">
          {description}
        </p>
      </div>
    </section>
  );
}
