import React from "react";
import Link from "next/link";
import { ExternalLink, Info } from "lucide-react";

/**
 * Plain-English orientation banner placed at the top of each CMS module
 * so any staff member immediately understands what to update and where it appears live.
 */
export function AdminModuleHeader({
  eyebrow,
  title,
  description,
  liveHref,
  liveLabel,
  steps,
}: {
  eyebrow: string;
  title: string;
  description: string;
  liveHref: string;
  liveLabel: string;
  steps: [string, string, string];
}) {
  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#A44E24]">
            {eyebrow}
          </p>
          <h1 className="mt-1 font-display text-3xl font-medium text-[#1B1612]">
            {title}
          </h1>
          <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-[#1B1612]/75">
            {description}
          </p>
        </div>

        <Link
          href={liveHref}
          target="_blank"
          className="inline-flex h-10 shrink-0 items-center gap-2 self-start rounded-full border border-[#1B1612]/20 bg-[#F3EBDF]/75 px-4 text-xs font-semibold text-[#1B1612] hover:border-[#A44E24] hover:text-[#A44E24] sm:self-auto"
        >
          <span>{liveLabel}</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid gap-3 rounded-[20px] border border-[#A44E24]/25 bg-[#F3EBDF]/55 p-4 sm:grid-cols-3">
        {steps.map((step, i) => (
          <div key={step} className="flex items-start gap-2.5">
            <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#1B1612] font-mono text-[10px] font-semibold text-[#FBF8F3]">
              {i + 1}
            </span>
            <p className="text-xs leading-relaxed text-[#1B1612]/80">{step}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Consistent plain-English field wrapper with optional "where this shows" hint.
 */
export function AdminField({
  label,
  hint,
  required,
  children,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="block text-xs font-semibold text-[#1B1612]">
        {label}
        {required && <span className="ml-0.5 text-[#A44E24]">*</span>}
      </label>
      <div className="mt-1.5">{children}</div>
      {hint && (
        <p className="mt-1 flex items-start gap-1 text-[11px] leading-snug text-[#1B1612]/60">
          <Info className="mt-0.5 h-3 w-3 shrink-0 text-[#A44E24]/75" />
          <span>{hint}</span>
        </p>
      )}
    </div>
  );
}

/**
 * Clean grouped card section inside CMS editors.
 */
export function AdminFormSection({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-[20px] border border-[#1B1612]/10 bg-[#FBF8F3] p-5 space-y-4">
      <div className="border-b border-[#1B1612]/8 pb-2.5">
        <h3 className="font-display text-lg font-medium text-[#1B1612]">
          {title}
        </h3>
        <p className="text-xs text-[#1B1612]/65">{subtitle}</p>
      </div>
      {children}
    </div>
  );
}

export const ADMIN_INPUT_CLASS =
  "h-10 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 text-sm text-[#1B1612] placeholder:text-[#1B1612]/35 focus:border-[#A44E24] focus:outline-none disabled:opacity-60";

export const ADMIN_TEXTAREA_CLASS =
  "w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm leading-relaxed text-[#1B1612] placeholder:text-[#1B1612]/35 focus:border-[#A44E24] focus:outline-none disabled:opacity-60";
