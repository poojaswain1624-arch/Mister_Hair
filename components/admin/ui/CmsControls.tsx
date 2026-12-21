"use client";

import React from "react";
import { ContentStatus } from "@prisma/client";
import { ChevronDown } from "lucide-react";

export function CmsCard({
  id,
  title,
  description,
  headerActions,
  children,
  className = "",
}: {
  id?: string;
  title?: string;
  description?: string;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      className={`scroll-mt-24 rounded-[12px] border border-[#DDE3E7] bg-white p-5 sm:p-6 ${className}`}
    >
      {(title || description || headerActions) && (
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3 border-b border-[#DDE3E7] pb-4">
          <div className="min-w-0">
            {title && (
              <h2 className="text-[16px] font-semibold text-[#16232B]">
                {title}
              </h2>
            )}
            {description && (
              <p className="mt-0.5 text-[13px] text-[#5B6B75]">{description}</p>
            )}
          </div>
          {headerActions && <div className="shrink-0">{headerActions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function CmsField({
  label,
  htmlFor,
  required = false,
  error,
  hint,
  className = "col-span-12",
  children,
}: {
  label: string;
  htmlFor?: string;
  required?: boolean;
  error?: string;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`min-w-0 ${className}`}>
      <label
        htmlFor={htmlFor}
        className="mb-[6px] block text-[13px] font-semibold leading-snug text-[#16232B]"
      >
        <span>{label}</span>
        {required && (
          <span className="ml-1 text-[#E36F47]" aria-label="required">
            *
          </span>
        )}
      </label>
      {children}
      {error ? (
        <p className="mt-1.5 text-[12px] font-medium text-[#C53030]" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-[12px] text-[#5B6B75]">{hint}</p>
      ) : null}
    </div>
  );
}

export function CmsInput({
  hasError = false,
  className = "",
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { hasError?: boolean }) {
  return (
    <input
      {...props}
      className={`h-[44px] w-full min-w-0 rounded-[8px] border bg-white px-[12px] text-[14px] text-[#16232B] placeholder:text-[#5B6B75]/65 transition-colors focus:outline-none disabled:cursor-not-allowed disabled:bg-[#F6F8F9] disabled:text-[#5B6B75] ${
        hasError
          ? "border-[#C53030] focus:border-[#C53030] focus:ring-2 focus:ring-[#C53030]/20"
          : "border-[#DDE3E7] focus:border-[#0F4C5C] focus:ring-2 focus:ring-[#0F4C5C]/20"
      } ${className}`}
    />
  );
}

export function CmsSelect({
  hasError = false,
  className = "",
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { hasError?: boolean }) {
  return (
    <div className="relative w-full min-w-0">
      <select
        {...props}
        className={`h-[44px] w-full min-w-0 appearance-none rounded-[8px] border bg-white pl-[12px] pr-9 text-[14px] text-[#16232B] transition-colors focus:outline-none disabled:cursor-not-allowed disabled:bg-[#F6F8F9] disabled:text-[#5B6B75] ${
          hasError
            ? "border-[#C53030] focus:border-[#C53030] focus:ring-2 focus:ring-[#C53030]/20"
            : "border-[#DDE3E7] focus:border-[#0F4C5C] focus:ring-2 focus:ring-[#0F4C5C]/20"
        } ${className}`}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6B75]"
      />
    </div>
  );
}

export function CmsTextarea({
  hasError = false,
  className = "",
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { hasError?: boolean }) {
  return (
    <textarea
      {...props}
      className={`min-h-[120px] w-full min-w-0 rounded-[8px] border bg-white p-[12px] text-[14px] leading-relaxed text-[#16232B] placeholder:text-[#5B6B75]/65 transition-colors focus:outline-none disabled:cursor-not-allowed disabled:bg-[#F6F8F9] disabled:text-[#5B6B75] ${
        hasError
          ? "border-[#C53030] focus:border-[#C53030] focus:ring-2 focus:ring-[#C53030]/20"
          : "border-[#DDE3E7] focus:border-[#0F4C5C] focus:ring-2 focus:ring-[#0F4C5C]/20"
      } ${className}`}
    />
  );
}

export function CmsButton({
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger" | "ghost";
  size?: "sm" | "md";
}) {
  const height = size === "sm" ? "h-[36px] px-3 text-[13px]" : "h-[44px] px-4 text-[14px]";
  const styles: Record<string, string> = {
    primary:
      "bg-[#0F4C5C] text-white hover:bg-[#0B3A46] border border-transparent",
    secondary:
      "bg-white text-[#16232B] border border-[#DDE3E7] hover:bg-[#F6F8F9]",
    danger:
      "bg-white text-[#C53030] border border-[#C53030]/35 hover:bg-[#C53030] hover:text-white",
    ghost:
      "bg-transparent text-[#5B6B75] border border-transparent hover:bg-[#F6F8F9] hover:text-[#16232B]",
  };
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-[8px] font-semibold transition-colors focus:outline-none disabled:cursor-not-allowed disabled:opacity-55 ${height} ${styles[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

const STATUS_STYLE: Record<ContentStatus, { label: string; classes: string }> = {
  PUBLISHED: {
    label: "Published",
    classes: "bg-[#1F8A5B]/12 text-[#1F8A5B] border-[#1F8A5B]/25",
  },
  DRAFT: {
    label: "Draft",
    classes: "bg-[#B7791F]/12 text-[#B7791F] border-[#B7791F]/25",
  },
  IN_REVIEW: {
    label: "In review",
    classes: "bg-[#0F4C5C]/12 text-[#0F4C5C] border-[#0F4C5C]/25",
  },
  APPROVED: {
    label: "Approved",
    classes: "bg-[#1F8A5B]/12 text-[#1F8A5B] border-[#1F8A5B]/25",
  },
  SCHEDULED: {
    label: "Scheduled",
    classes: "bg-[#0F4C5C]/12 text-[#0F4C5C] border-[#0F4C5C]/25",
  },
  ARCHIVED: {
    label: "Archived",
    classes: "bg-[#5B6B75]/12 text-[#5B6B75] border-[#5B6B75]/25",
  },
};

export function CmsStatusBadge({ status }: { status: ContentStatus }) {
  const meta = STATUS_STYLE[status] ?? STATUS_STYLE.DRAFT;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.classes}`}
    >
      {meta.label}
    </span>
  );
}
