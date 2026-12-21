"use client";

import React, { useMemo, useState } from "react";
import { Check, Search, X } from "lucide-react";

export interface MultiSelectOption {
  id: string;
  label: string;
}

export function CmsSearchableMultiSelect({
  label,
  placeholder = "Search options...",
  options,
  selectedIds,
  onChange,
  disabled = false,
}: {
  label: string;
  placeholder?: string;
  options: MultiSelectOption[];
  selectedIds: string[];
  onChange: (nextIds: string[]) => void;
  disabled?: boolean;
}) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => opt.label.toLowerCase().includes(q));
  }, [options, query]);

  const selectedOptions = useMemo(
    () => options.filter((opt) => selectedIds.includes(opt.id)),
    [options, selectedIds]
  );

  const toggleId = (id: string) => {
    if (disabled) return;
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((item) => item !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  return (
    <div className="min-w-0">
      <div className="mb-[6px] flex items-center justify-between gap-2">
        <span className="text-[13px] font-semibold text-[#16232B]">{label}</span>
        <span className="text-[12px] font-medium text-[#5B6B75]">
          {selectedIds.length} selected
        </span>
      </div>

      <div className="rounded-[8px] border border-[#DDE3E7] bg-white">
        {selectedOptions.length > 0 && (
          <div className="flex flex-wrap gap-1.5 border-b border-[#DDE3E7] bg-[#F6F8F9]/60 p-2.5">
            {selectedOptions.map((opt) => (
              <span
                key={opt.id}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0F4C5C]/10 px-2.5 py-1 text-[12px] font-semibold text-[#0F4C5C]"
              >
                <span className="max-w-[200px] truncate">{opt.label}</span>
                {!disabled && (
                  <button
                    type="button"
                    onClick={() => toggleId(opt.id)}
                    aria-label={`Remove ${opt.label}`}
                    className="rounded-full p-0.5 hover:bg-[#0F4C5C]/15"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </span>
            ))}
          </div>
        )}

        <div className="relative border-b border-[#DDE3E7] p-2">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-4.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5B6B75]"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            disabled={disabled}
            placeholder={placeholder}
            className="h-[36px] w-full rounded-[6px] border border-[#DDE3E7] bg-[#F6F8F9] pl-8 pr-3 text-[13px] text-[#16232B] placeholder:text-[#5B6B75] focus:border-[#0F4C5C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/20"
          />
        </div>

        <div className="max-h-48 divide-y divide-[#DDE3E7]/60 overflow-y-auto">
          {filtered.length === 0 ? (
            <p className="px-3 py-4 text-center text-[13px] text-[#5B6B75]">
              No matches found.
            </p>
          ) : (
            filtered.map((opt) => {
              const checked = selectedIds.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => toggleId(opt.id)}
                  className={`flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left text-[13px] transition-colors ${
                    checked
                      ? "bg-[#0F4C5C]/5 font-semibold text-[#0F4C5C]"
                      : "text-[#16232B] hover:bg-[#F6F8F9]"
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border ${
                      checked
                        ? "border-[#0F4C5C] bg-[#0F4C5C] text-white"
                        : "border-[#DDE3E7] bg-white"
                    }`}
                  >
                    {checked && <Check className="h-3 w-3" />}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
