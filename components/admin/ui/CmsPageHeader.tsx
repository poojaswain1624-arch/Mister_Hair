import React from "react";

export function CmsPageHeader({
  title,
  description,
  eyebrow,
  actions,
}: {
  title: string;
  description?: string;
  eyebrow?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col justify-between gap-4 border-b border-[#DDE3E7] pb-5 sm:flex-row sm:items-end">
      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-1 flex items-center gap-1.5 text-[12px] font-semibold text-[#E36F47]">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#E36F47]" />
            <span>{eyebrow}</span>
          </p>
        )}
        <h1 className="text-[24px] font-bold leading-tight text-[#16232B] sm:text-[28px]">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 text-[14px] leading-relaxed text-[#5B6B75]">
            {description}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-3">{actions}</div>
      )}
    </div>
  );
}
