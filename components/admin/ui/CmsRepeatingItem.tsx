"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronRight, GripVertical, Trash2 } from "lucide-react";

export function CmsRepeatingItem({
  index,
  title,
  canEdit,
  canRemove,
  onRemove,
  onReorder,
  defaultCollapsed = false,
  children,
}: {
  index: number;
  title: string;
  canEdit: boolean;
  canRemove: boolean;
  onRemove: () => void;
  onReorder: (fromIndex: number, toIndex: number) => void;
  defaultCollapsed?: boolean;
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const [isDragOver, setIsDragOver] = useState(false);

  return (
    <div
      draggable={canEdit}
      onDragStart={(e) => {
        if (!canEdit) return;
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", String(index));
      }}
      onDragOver={(e) => {
        if (!canEdit) return;
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        if (!canEdit) return;
        e.preventDefault();
        setIsDragOver(false);
        const raw = e.dataTransfer.getData("text/plain");
        const fromIndex = Number.parseInt(raw, 10);
        if (!Number.isNaN(fromIndex) && fromIndex !== index) {
          onReorder(fromIndex, index);
        }
      }}
      className={`rounded-[10px] border bg-[#F6F8F9]/65 transition-colors ${
        isDragOver ? "border-[#0F4C5C] bg-[#0F4C5C]/5" : "border-[#DDE3E7]"
      }`}
    >
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {canEdit && (
            <span
              title="Drag to reorder"
              className="cursor-grab text-[#5B6B75] hover:text-[#16232B] active:cursor-grabbing"
            >
              <GripVertical className="h-4 w-4" />
            </span>
          )}
          <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-white px-1.5 text-[12px] font-semibold text-[#0F4C5C] ring-1 ring-[#DDE3E7]">
            #{index + 1}
          </span>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="flex min-w-0 flex-1 items-center gap-1.5 text-left text-[13px] font-semibold text-[#16232B] hover:text-[#0F4C5C]"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4 shrink-0 text-[#5B6B75]" />
            ) : (
              <ChevronDown className="h-4 w-4 shrink-0 text-[#5B6B75]" />
            )}
            <span className="truncate">{title}</span>
          </button>
        </div>

        {canEdit && canRemove && (
          <button
            type="button"
            onClick={onRemove}
            title="Remove item"
            aria-label={`Remove item ${index + 1}`}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] text-[#5B6B75] transition-colors hover:bg-[#C53030]/10 hover:text-[#C53030]"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      {!collapsed && (
        <div className="border-t border-[#DDE3E7] bg-white p-4 rounded-b-[10px]">
          {children}
        </div>
      )}
    </div>
  );
}
