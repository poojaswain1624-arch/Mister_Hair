"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ContentStatus } from "@prisma/client";
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Copy,
  Eye,
  EyeOff,
  ExternalLink,
  GripVertical,
  History,
  Layers,
  Loader2,
  Monitor,
  Plus,
  RotateCcw,
  Save,
  Settings,
  Smartphone,
  Trash2,
} from "lucide-react";
import type { AdminPageDetail, PageSeoInput } from "@/lib/page-service";
import {
  BLOCK_CATALOG,
  createDefaultBlock,
  type CollectionBlockData,
  type CtaBlockData,
  type FaqBlockData,
  type HeroBlockData,
  type PageBlock,
  type PageBlockType,
  type RichTextBlockData,
} from "@/lib/page-blocks";
import { slugify } from "@/lib/sanitize";
import {
  PageBlockRendererView,
  type PageRenderContext,
} from "@/components/PageBlockRendererView";
import { RichTextEditor } from "@/components/admin/RichTextEditor";
import { CmsConfirmDialog } from "@/components/admin/ui/CmsConfirmDialog";
import {
  CmsButton,
  CmsCard,
  CmsField,
  CmsInput,
  CmsSelect,
  CmsStatusBadge,
  CmsTextarea,
} from "@/components/admin/ui/CmsControls";
import { CmsImageUploader } from "@/components/admin/ui/CmsImageUploader";
import { CmsToast, type CmsToastMessage } from "@/components/admin/ui/CmsToast";

type BuilderMode = "builder" | "desktop" | "mobile" | "settings" | "revisions";

const BLOCK_LABEL_MAP = new Map<PageBlockType, string>(
  BLOCK_CATALOG.map((b) => [b.type, b.label])
);

export function PageBuilderEditor({
  initialPage,
  isNew,
  canManage,
  renderContext,
}: {
  initialPage: AdminPageDetail;
  isNew: boolean;
  canManage: boolean;
  renderContext: PageRenderContext;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<BuilderMode>("builder");

  const [title, setTitle] = useState(initialPage.title);
  const [slug, setSlug] = useState(initialPage.slug);
  const [slugManual, setSlugManual] = useState(!isNew);
  const [summary, setSummary] = useState(initialPage.summary);
  const [status, setStatus] = useState<ContentStatus>(initialPage.status);
  const [blocks, setBlocks] = useState<PageBlock[]>(initialPage.blocks);
  const [seo, setSeo] = useState<PageSeoInput>(initialPage.seo);
  const [revisionSummary, setRevisionSummary] = useState("");
  const [revisions, setRevisions] = useState(initialPage.revisions);
  const [previewToken, setPreviewToken] = useState(initialPage.previewToken);

  const [expandedIds, setExpandedIds] = useState<Set<string>>(
    () => new Set(initialPage.blocks[0] ? [initialPage.blocks[0].id] : [])
  );
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragCatalogType, setDragCatalogType] = useState<PageBlockType | null>(
    null
  );
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [dragOverBottom, setDragOverBottom] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [rollbackTarget, setRollbackTarget] = useState<{
    id: string;
    version: number;
  } | null>(null);
  const [serverError, setServerError] = useState("");
  const [toast, setToast] = useState<CmsToastMessage | null>(null);

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!isDirty) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty]);

  const markDirty = () => setIsDirty(true);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugManual) {
      setSlug(slugify(val));
    }
    markDirty();
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allExpanded =
    blocks.length > 0 && blocks.every((b) => expandedIds.has(b.id));
  const anyExpanded = expandedIds.size > 0;

  const toggleAllBlocks = () => {
    if (anyExpanded) {
      setExpandedIds(new Set());
    } else {
      setExpandedIds(new Set(blocks.map((b) => b.id)));
    }
  };

  const addBlock = (type: PageBlockType, insertAt?: number) => {
    const newBlock = createDefaultBlock(type);
    setBlocks((prev) => {
      const next = [...prev];
      if (typeof insertAt === "number" && insertAt >= 0 && insertAt <= next.length) {
        next.splice(insertAt, 0, newBlock);
      } else {
        next.push(newBlock);
      }
      return next;
    });
    setExpandedIds((prev) => {
      const next = new Set(prev);
      next.add(newBlock.id);
      return next;
    });
    markDirty();
  };

  const duplicateBlock = (index: number) => {
    setBlocks((prev) => {
      const orig = prev[index];
      if (!orig) return prev;
      const copy: PageBlock = {
        ...JSON.parse(JSON.stringify(orig)),
        id: `blk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
      };
      const next = [...prev];
      next.splice(index + 1, 0, copy);
      setExpandedIds((e) => {
        const s = new Set(e);
        s.add(copy.id);
        return s;
      });
      return next;
    });
    markDirty();
  };

  const removeBlock = (index: number) => {
    setBlocks((prev) => prev.filter((_, i) => i !== index));
    markDirty();
  };

  const moveBlock = (from: number, to: number) => {
    if (to < 0 || to >= blocks.length || from === to) return;
    setBlocks((prev) => {
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
    markDirty();
  };

  const updateBlock = (
    id: string,
    updater: (block: PageBlock) => PageBlock
  ) => {
    setBlocks((prev) => prev.map((b) => (b.id === id ? updater(b) : b)));
    markDirty();
  };

  const handleDropOnIndex = (targetIdx: number) => {
    if (dragCatalogType) {
      addBlock(dragCatalogType, targetIdx);
      setDragCatalogType(null);
      setDragOverIndex(null);
      setDragOverBottom(false);
      return;
    }
    if (dragIndex !== null && dragIndex !== targetIdx) {
      moveBlock(dragIndex, targetIdx);
    }
    setDragIndex(null);
    setDragOverIndex(null);
    setDragOverBottom(false);
  };

  const clearDragState = () => {
    setDragIndex(null);
    setDragCatalogType(null);
    setDragOverIndex(null);
    setDragOverBottom(false);
  };

  const savePage = async (targetStatus: ContentStatus) => {
    if (!canManage) return;
    setServerError("");
    if (title.trim().length < 2) {
      const msg = "Enter a page title (at least 2 characters).";
      setServerError(msg);
      setToast({ id: Date.now(), type: "error", text: msg });
      return;
    }

    setSaving(true);
    try {
      const cleanSlug = slugify(slug || title);
      const endpoint = isNew
        ? "/api/admin/pages"
        : `/api/admin/pages/${initialPage.id}`;
      const method = isNew ? "POST" : "PATCH";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          slug: cleanSlug,
          summary,
          blocks,
          status: targetStatus,
          revisionSummary,
          seo,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.page) {
        const msg = data.error || "Failed to save page.";
        setServerError(msg);
        setToast({ id: Date.now(), type: "error", text: msg });
        return;
      }

      const saved: AdminPageDetail = data.page;
      setStatus(saved.status);
      setSlug(saved.slug);
      setBlocks(saved.blocks);
      setSeo(saved.seo);
      setRevisions(saved.revisions);
      setPreviewToken(saved.previewToken);
      setRevisionSummary("");
      setIsDirty(false);

      setToast({
        id: Date.now(),
        type: "success",
        text:
          saved.status === ContentStatus.PUBLISHED
            ? `Published live at /p/${saved.slug}.`
            : `Saved draft (${saved.blocks.length} blocks).`,
      });

      if (isNew) {
        router.push(`/admin/pages/${saved.id}`);
      } else {
        router.refresh();
      }
    } catch {
      const msg = "Network error while saving page.";
      setServerError(msg);
      setToast({ id: Date.now(), type: "error", text: msg });
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!canManage || isNew) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/pages/${initialPage.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json();
        setToast({
          id: Date.now(),
          type: "error",
          text: data.error || "Could not delete page.",
        });
        return;
      }
      router.push("/admin/pages");
      router.refresh();
    } catch {
      setToast({
        id: Date.now(),
        type: "error",
        text: "Network error deleting page.",
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleConfirmRollback = async () => {
    if (!canManage || !rollbackTarget || isNew) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/pages/${initialPage.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "rollback",
          revisionId: rollbackTarget.id,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.page) {
        setToast({
          id: Date.now(),
          type: "error",
          text: data.error || "Rollback failed.",
        });
        return;
      }
      const restored: AdminPageDetail = data.page;
      setTitle(restored.title);
      setSlug(restored.slug);
      setBlocks(restored.blocks);
      setSeo(restored.seo);
      setRevisions(restored.revisions);
      setIsDirty(false);
      setRollbackTarget(null);
      setMode("builder");
      setToast({
        id: Date.now(),
        type: "success",
        text: `Restored page blocks & SEO from v${rollbackTarget.version}.`,
      });
    } finally {
      setSaving(false);
    }
  };

  const previewUrl =
    !isNew && previewToken
      ? `/p/preview/${slug}?token=${encodeURIComponent(previewToken)}`
      : null;

  return (
    <>
      {/* Top sticky builder toolbar */}
      <div className="sticky top-[56px] z-20 mb-6 rounded-[12px] border border-[#DDE3E7] bg-white/95 px-4 py-3.5 shadow-xs backdrop-blur-sm sm:px-6 lg:top-[16px]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/admin/pages"
                className="inline-flex h-8 items-center gap-1 rounded-[8px] border border-[#DDE3E7] bg-[#F6F8F9] px-2.5 text-[12px] font-semibold text-[#5B6B75] hover:text-[#16232B]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Pages</span>
              </Link>
              <h1 className="truncate text-[18px] font-bold text-[#16232B] sm:text-[20px]">
                {title || "Untitled landing page"}
              </h1>
              <CmsStatusBadge status={status} />
              {isDirty && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#B7791F]/30 bg-[#B7791F]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#B7791F]">
                  <AlertTriangle className="h-3 w-3" />
                  <span>Unsaved</span>
                </span>
              )}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-[12px] text-[#5B6B75]">
              <span className="font-mono">/p/{slug || "your-page-slug"}</span>
              {status === ContentStatus.PUBLISHED && !isNew && (
                <a
                  href={`/p/${slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#0F4C5C] hover:underline"
                >
                  <span>View live</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {previewUrl && (
                <a
                  href={previewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#0F4C5C] hover:underline"
                >
                  <Eye className="h-3 w-3" />
                  <span>Private preview tab</span>
                </a>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canManage && !isNew && (
              <CmsButton
                type="button"
                variant="danger"
                size="sm"
                onClick={() => setDeleteOpen(true)}
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </CmsButton>
            )}
            {canManage && (
              <>
                <CmsButton
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={saving}
                  onClick={() => savePage(ContentStatus.DRAFT)}
                >
                  {saving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  <span>Save draft</span>
                </CmsButton>
                <CmsButton
                  type="button"
                  variant="primary"
                  size="sm"
                  disabled={saving}
                  onClick={() => savePage(ContentStatus.PUBLISHED)}
                >
                  <span>
                    {status === ContentStatus.PUBLISHED
                      ? "Update live page"
                      : "Publish page"}
                  </span>
                </CmsButton>
              </>
            )}
          </div>
        </div>

        {/* Mode / responsive preview tabs */}
        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#DDE3E7] pt-3">
          {(
            [
              { id: "builder", label: `Blocks (${blocks.length})`, icon: Layers },
              { id: "desktop", label: "Desktop preview", icon: Monitor },
              { id: "mobile", label: "Mobile preview", icon: Smartphone },
              { id: "settings", label: "SEO & URL settings", icon: Settings },
              {
                id: "revisions",
                label: `Revisions (${revisions.length})`,
                icon: History,
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                  active
                    ? "bg-[#0F4C5C] text-white"
                    : "bg-[#F6F8F9] text-[#5B6B75] hover:bg-[#DDE3E7]/60 hover:text-[#16232B]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {serverError && (
        <div
          role="alert"
          className="mb-5 rounded-[10px] border border-[#C53030]/35 bg-[#C53030]/8 px-4 py-3 text-[13px] font-medium text-[#C53030]"
        >
          {serverError}
        </div>
      )}

      {/* MODE 1: VISUAL DRAG & DROP BLOCK BUILDER */}
      {mode === "builder" && (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[290px_minmax(0,1fr)]">
          {/* Block Palette & Page Title Quick Box */}
          <aside className="space-y-5 lg:sticky lg:top-[150px]">
            <CmsCard className="!p-4">
              <div className="space-y-3">
                <CmsField label="Page title" htmlFor="pb-title" required>
                  <CmsInput
                    id="pb-title"
                    value={title}
                    disabled={!canManage}
                    onChange={(e) => handleTitleChange(e.target.value)}
                    placeholder="e.g. FUE Hair Transplant Bangalore"
                  />
                </CmsField>
                <CmsField label="URL slug" htmlFor="pb-slug" hint="/p/your-slug">
                  <CmsInput
                    id="pb-slug"
                    value={slug}
                    disabled={!canManage}
                    onChange={(e) => {
                      setSlugManual(true);
                      setSlug(slugify(e.target.value));
                      markDirty();
                    }}
                    placeholder="bangalore-fue-offer"
                    className="font-mono text-[13px]"
                  />
                </CmsField>
              </div>
            </CmsCard>

            <CmsCard
              title="Add blocks"
              description="Click or drag a block into the canvas."
              className="!p-4"
            >
              <div className="space-y-2">
                {BLOCK_CATALOG.map((item) => (
                  <button
                    key={item.type}
                    type="button"
                    draggable={canManage}
                    disabled={!canManage}
                    onDragStart={() => {
                      setDragCatalogType(item.type);
                      setDragIndex(null);
                    }}
                    onDragEnd={clearDragState}
                    onClick={() => addBlock(item.type)}
                    className="flex w-full items-start justify-between gap-2 rounded-[8px] border border-[#DDE3E7] bg-[#F6F8F9]/60 p-2.5 text-left transition-colors hover:border-[#0F4C5C] hover:bg-white disabled:opacity-60"
                  >
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-[#16232B]">
                        {item.label}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-[#5B6B75]">
                        {item.summary}
                      </p>
                    </div>
                    <Plus className="mt-0.5 h-4 w-4 shrink-0 text-[#0F4C5C]" />
                  </button>
                ))}
              </div>
            </CmsCard>
          </aside>

          {/* Reorderable Block Canvas */}
          <div
            className="min-w-0 space-y-4"
            onDragOver={(e) => {
              e.preventDefault();
              if (dragCatalogType || dragIndex !== null) {
                setDragOverBottom(true);
              }
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                setDragOverBottom(false);
              }
            }}
            onDrop={() => {
              if (dragCatalogType) {
                addBlock(dragCatalogType);
              } else if (dragIndex !== null && dragIndex !== blocks.length - 1) {
                moveBlock(dragIndex, blocks.length - 1);
              }
              clearDragState();
            }}
          >
            {blocks.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[#DDE3E7] bg-white px-4 py-2.5">
                <p className="text-[12.5px] font-medium text-[#5B6B75]">
                  <strong className="text-[#16232B]">
                    Page sections ({blocks.length})
                  </strong>{" "}
                  · Use{" "}
                  <span className="font-semibold text-[#0F4C5C]">↑ ↓</span>{" "}
                  arrows or drag{" "}
                  <span className="font-mono text-[#0F4C5C]">⋮⋮</span> to reorder
                </p>
                <div className="flex items-center gap-2">
                  <CmsButton
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={toggleAllBlocks}
                  >
                    {anyExpanded ? (
                      <>
                        <ChevronsDownUp className="h-3.5 w-3.5 text-[#0F4C5C]" />
                        <span>Collapse all</span>
                      </>
                    ) : (
                      <>
                        <ChevronsUpDown className="h-3.5 w-3.5 text-[#0F4C5C]" />
                        <span>{allExpanded ? "Collapse all" : "Expand all"}</span>
                      </>
                    )}
                  </CmsButton>
                </div>
              </div>
            )}

            {blocks.length === 0 ? (
              <div
                className={`rounded-[12px] border-2 border-dashed p-12 text-center transition-colors ${
                  dragCatalogType
                    ? "border-[#0F4C5C] bg-[#0F4C5C]/8 ring-2 ring-[#0F4C5C]/30"
                    : "border-[#DDE3E7] bg-white"
                }`}
              >
                <Layers className="mx-auto h-8 w-8 text-[#0F4C5C]/60" />
                <p className="mt-3 text-[16px] font-semibold text-[#16232B]">
                  {dragCatalogType
                    ? "Drop here to add block"
                    : "Your page canvas is empty"}
                </p>
                <p className="mt-1 text-[13px] text-[#5B6B75]">
                  Click or drag any block from the left palette (Hero, Rich Text, Treatments, Doctors, Results, FAQ, CTA).
                </p>
              </div>
            ) : (
              blocks.map((block, index) => {
                const expanded = expandedIds.has(block.id);
                const label = BLOCK_LABEL_MAP.get(block.type) ?? block.type;
                const previewTitle =
                  "title" in block.data
                    ? block.data.title
                    : "heading" in block.data
                      ? block.data.heading
                      : label;
                const isDropTarget =
                  dragOverIndex === index &&
                  (dragCatalogType !== null ||
                    (dragIndex !== null && dragIndex !== index));

                return (
                  <div
                    key={block.id}
                    draggable={canManage}
                    onDragStart={() => {
                      setDragIndex(index);
                      setDragCatalogType(null);
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (dragIndex !== index) {
                        setDragOverIndex(index);
                        setDragOverBottom(false);
                      }
                    }}
                    onDragLeave={(e) => {
                      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                        setDragOverIndex((prev) => (prev === index ? null : prev));
                      }
                    }}
                    onDrop={(e) => {
                      e.stopPropagation();
                      handleDropOnIndex(index);
                    }}
                    onDragEnd={clearDragState}
                    className={`rounded-[12px] border bg-white transition-all ${
                      dragIndex === index
                        ? "border-dashed border-[#0F4C5C] opacity-55"
                        : isDropTarget
                          ? "border-[#0F4C5C] bg-[#0F4C5C]/[0.04] ring-2 ring-[#0F4C5C]"
                          : block.visible
                            ? "border-[#DDE3E7]"
                            : "border-[#DDE3E7] bg-[#F6F8F9]/60 opacity-75"
                    }`}
                  >
                    {isDropTarget && (
                      <div className="border-b border-dashed border-[#0F4C5C]/40 bg-[#0F4C5C]/10 px-4 py-1.5 text-[11px] font-semibold text-[#0F4C5C]">
                        Drop here to place as Section #{index + 1}
                      </div>
                    )}
                    {/* Block header bar */}
                    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          title="Drag to reorder block"
                          className="cursor-grab text-[#5B6B75] hover:text-[#16232B]"
                        >
                          <GripVertical className="h-4 w-4" />
                        </span>
                        <span className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-md bg-[#0F4C5C]/10 px-1.5 text-[11px] font-bold text-[#0F4C5C]">
                          {index + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleExpand(block.id)}
                          className="flex min-w-0 items-center gap-2 text-left"
                        >
                          {expanded ? (
                            <ChevronDown className="h-4 w-4 shrink-0 text-[#5B6B75]" />
                          ) : (
                            <ChevronRight className="h-4 w-4 shrink-0 text-[#5B6B75]" />
                          )}
                          <span className="rounded bg-[#F6F8F9] px-2 py-0.5 text-[11px] font-semibold text-[#0F4C5C]">
                            {label}
                          </span>
                          <span className="truncate text-[14px] font-semibold text-[#16232B]">
                            {previewTitle}
                          </span>
                        </button>
                      </div>

                      {canManage && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              updateBlock(block.id, (b) => ({
                                ...b,
                                visible: !b.visible,
                              }))
                            }
                            title={block.visible ? "Hide block" : "Show block"}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#5B6B75] hover:bg-[#F6F8F9] hover:text-[#16232B]"
                          >
                            {block.visible ? (
                              <Eye className="h-4 w-4" />
                            ) : (
                              <EyeOff className="h-4 w-4 text-[#B7791F]" />
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={index === 0}
                            onClick={() => moveBlock(index, index - 1)}
                            title="Move up"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#5B6B75] hover:bg-[#F6F8F9] disabled:opacity-35"
                          >
                            <ArrowUp className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            disabled={index === blocks.length - 1}
                            onClick={() => moveBlock(index, index + 1)}
                            title="Move down"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#5B6B75] hover:bg-[#F6F8F9] disabled:opacity-35"
                          >
                            <ArrowDown className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => duplicateBlock(index)}
                            title="Duplicate block"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#5B6B75] hover:bg-[#F6F8F9] hover:text-[#16232B]"
                          >
                            <Copy className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeBlock(index)}
                            title="Remove block"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#C53030] hover:bg-[#C53030]/10"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Expanded block editor fields */}
                    {expanded && (
                      <div className="border-t border-[#DDE3E7] p-5">
                        <BlockFieldsEditor
                          block={block}
                          disabled={!canManage}
                          renderContext={renderContext}
                          onChange={(nextBlock) =>
                            updateBlock(block.id, () => nextBlock)
                          }
                        />
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {blocks.length > 0 && (dragCatalogType !== null || dragIndex !== null) && (
              <div
                className={`rounded-[12px] border-2 border-dashed px-4 py-5 text-center text-[13px] font-semibold transition-all ${
                  dragOverBottom
                    ? "border-[#0F4C5C] bg-[#0F4C5C]/10 text-[#0F4C5C] ring-2 ring-[#0F4C5C]/30"
                    : "border-[#0F4C5C]/40 bg-[#0F4C5C]/[0.03] text-[#0F4C5C]"
                }`}
              >
                Drop here to place at the bottom of the page
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODE 2 & 3: LIVE DESKTOP / MOBILE RESPONSIVE PREVIEW */}
      {(mode === "desktop" || mode === "mobile") && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[#DDE3E7] bg-white px-4 py-2.5 text-[13px] text-[#5B6B75]">
            <span>
              Showing live {mode === "desktop" ? "Desktop" : "Mobile (375px)"}{" "}
              preview with your current unsaved block changes and live CMS clinic data.
            </span>
            <CmsButton
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => setMode("builder")}
            >
              Back to block editor
            </CmsButton>
          </div>

          <div
            className={`mx-auto overflow-hidden rounded-[16px] border border-[#DDE3E7] bg-[#FBF8F3] shadow-sm transition-all ${
              mode === "mobile"
                ? "w-full max-w-[375px] ring-4 ring-[#16232B]/10"
                : "w-full"
            }`}
          >
            <PageBlockRendererView
              blocks={blocks}
              context={renderContext}
              isPreview={true}
              forceMobile={mode === "mobile"}
            />
          </div>
        </div>
      )}

      {/* MODE 4: SEO & URL SETTINGS */}
      {mode === "settings" && (
        <div className="max-w-[900px] space-y-5">
          <CmsCard
            title="Page publishing & URL"
            description="Control the page slug, internal summary, status, and optional revision note."
          >
            <div className="grid grid-cols-1 gap-x-[24px] gap-y-[20px] md:grid-cols-12">
              <CmsField
                label="Page title"
                htmlFor="set-title"
                required
                className="col-span-12 md:col-span-6"
              >
                <CmsInput
                  id="set-title"
                  disabled={!canManage}
                  value={title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                />
              </CmsField>

              <CmsField
                label="URL slug"
                htmlFor="set-slug"
                required
                hint={`Live URL: https://www.misterhair.in/p/${slug || "..."}`}
                className="col-span-12 md:col-span-6"
              >
                <CmsInput
                  id="set-slug"
                  disabled={!canManage}
                  value={slug}
                  onChange={(e) => {
                    setSlugManual(true);
                    setSlug(slugify(e.target.value));
                    markDirty();
                  }}
                  className="font-mono text-[13px]"
                />
              </CmsField>

              <CmsField
                label="Internal page summary"
                htmlFor="set-summary"
                className="col-span-12"
              >
                <CmsTextarea
                  id="set-summary"
                  disabled={!canManage}
                  value={summary}
                  onChange={(e) => {
                    setSummary(e.target.value);
                    markDirty();
                  }}
                  placeholder="Campaign goal, target city, or fallback meta description..."
                />
              </CmsField>

              <CmsField
                label="Revision log note (optional)"
                htmlFor="set-revnote"
                className="col-span-12"
              >
                <CmsInput
                  id="set-revnote"
                  disabled={!canManage}
                  value={revisionSummary}
                  onChange={(e) => {
                    setRevisionSummary(e.target.value);
                    markDirty();
                  }}
                  placeholder="e.g. Added patient FAQ and Bangalore clinic card"
                />
              </CmsField>
            </div>
          </CmsCard>

          <CmsCard
            title="Search & Open Graph SEO"
            description="Customize title tags, meta description, canonical URL, indexing, and social sharing."
          >
            <div className="grid grid-cols-1 gap-x-[24px] gap-y-[20px] md:grid-cols-12">
              <CmsField
                label="Meta title"
                htmlFor="seo-title"
                className="col-span-12 md:col-span-6"
              >
                <CmsInput
                  id="seo-title"
                  disabled={!canManage}
                  value={seo.metaTitle}
                  onChange={(e) => {
                    setSeo({ ...seo, metaTitle: e.target.value });
                    markDirty();
                  }}
                  placeholder={title}
                />
              </CmsField>

              <CmsField
                label="Canonical URL (optional)"
                htmlFor="seo-canon"
                className="col-span-12 md:col-span-6"
              >
                <CmsInput
                  id="seo-canon"
                  disabled={!canManage}
                  value={seo.canonicalUrl}
                  onChange={(e) => {
                    setSeo({ ...seo, canonicalUrl: e.target.value });
                    markDirty();
                  }}
                  placeholder={`https://www.misterhair.in/p/${slug}`}
                />
              </CmsField>

              <CmsField
                label="Meta description"
                htmlFor="seo-desc"
                className="col-span-12"
              >
                <CmsTextarea
                  id="seo-desc"
                  disabled={!canManage}
                  value={seo.metaDescription}
                  onChange={(e) => {
                    setSeo({ ...seo, metaDescription: e.target.value });
                    markDirty();
                  }}
                />
              </CmsField>

              <CmsField
                label="Open Graph title"
                htmlFor="seo-og-title"
                className="col-span-12 md:col-span-6"
              >
                <CmsInput
                  id="seo-og-title"
                  disabled={!canManage}
                  value={seo.ogTitle}
                  onChange={(e) => {
                    setSeo({ ...seo, ogTitle: e.target.value });
                    markDirty();
                  }}
                />
              </CmsField>

              <CmsField
                label="Open Graph image URL"
                htmlFor="seo-og-img"
                className="col-span-12 md:col-span-6"
              >
                <CmsInput
                  id="seo-og-img"
                  disabled={!canManage}
                  value={seo.ogImageUrl}
                  onChange={(e) => {
                    setSeo({ ...seo, ogImageUrl: e.target.value });
                    markDirty();
                  }}
                  placeholder="/assets/hero-stock.webp"
                />
              </CmsField>

              <div className="col-span-12 flex flex-wrap gap-6 pt-1">
                <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-semibold text-[#16232B]">
                  <input
                    type="checkbox"
                    disabled={!canManage}
                    checked={seo.robotsIndex}
                    onChange={(e) => {
                      setSeo({ ...seo, robotsIndex: e.target.checked });
                      markDirty();
                    }}
                    className="h-4 w-4 accent-[#0F4C5C]"
                  />
                  <span>Allow search indexing (index)</span>
                </label>

                <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-semibold text-[#16232B]">
                  <input
                    type="checkbox"
                    disabled={!canManage}
                    checked={seo.robotsFollow}
                    onChange={(e) => {
                      setSeo({ ...seo, robotsFollow: e.target.checked });
                      markDirty();
                    }}
                    className="h-4 w-4 accent-[#0F4C5C]"
                  />
                  <span>Allow link following (follow)</span>
                </label>

                <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-semibold text-[#16232B]">
                  <input
                    type="checkbox"
                    disabled={!canManage}
                    checked={seo.sitemapEnabled}
                    onChange={(e) => {
                      setSeo({ ...seo, sitemapEnabled: e.target.checked });
                      markDirty();
                    }}
                    className="h-4 w-4 accent-[#0F4C5C]"
                  />
                  <span>Include in sitemap.xml</span>
                </label>
              </div>
            </div>
          </CmsCard>
        </div>
      )}

      {/* MODE 5: REVISION HISTORY */}
      {mode === "revisions" && (
        <div className="max-w-[900px]">
          <CmsCard
            title="Page version history"
            description="Every save records a snapshot of your page blocks and SEO settings so you can restore anytime."
          >
            {revisions.length === 0 ? (
              <p className="py-6 text-[14px] text-[#5B6B75]">
                Save the page once to record your first revision snapshot.
              </p>
            ) : (
              <ul className="divide-y divide-[#DDE3E7]">
                {revisions.map((rev) => (
                  <li
                    key={rev.id}
                    className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-[#0F4C5C]/10 px-2 py-0.5 font-mono text-[12px] font-bold text-[#0F4C5C]">
                          v{rev.version}
                        </span>
                        <span className="text-[14px] font-semibold text-[#16232B]">
                          {rev.title}
                        </span>
                      </div>
                      <p className="mt-1 text-[12px] text-[#5B6B75]">
                        {rev.summary || "Saved snapshot"} ·{" "}
                        {rev.createdByName || "Staff"} ·{" "}
                        {new Date(rev.createdAt).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </p>
                    </div>

                    {canManage && (
                      <CmsButton
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          setRollbackTarget({ id: rev.id, version: rev.version })
                        }
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Restore v{rev.version}</span>
                      </CmsButton>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CmsCard>
        </div>
      )}

      <CmsConfirmDialog
        open={deleteOpen}
        title="Delete this custom page?"
        message={`"${title}" (/p/${slug}) and its revision history will be permanently removed.`}
        confirmLabel="Delete page"
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteOpen(false)}
      />

      <CmsConfirmDialog
        open={Boolean(rollbackTarget)}
        title={`Restore revision v${rollbackTarget?.version ?? ""}?`}
        message="Your current block layout and SEO fields will be replaced with this saved snapshot."
        confirmLabel="Restore version"
        busy={saving}
        onConfirm={handleConfirmRollback}
        onCancel={() => setRollbackTarget(null)}
      />

      <CmsToast toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}

function BlockFieldsEditor({
  block,
  disabled,
  renderContext,
  onChange,
}: {
  block: PageBlock;
  disabled: boolean;
  renderContext: PageRenderContext;
  onChange: (next: PageBlock) => void;
}) {
  switch (block.type) {
    case "hero": {
      const d = block.data;
      const update = (patch: Partial<HeroBlockData>) =>
        onChange({ ...block, data: { ...d, ...patch } });
      return (
        <div className="grid grid-cols-1 gap-x-[24px] gap-y-[20px] md:grid-cols-12">
          <CmsField label="Eyebrow label" className="col-span-12 md:col-span-6">
            <CmsInput
              disabled={disabled}
              value={d.eyebrow}
              onChange={(e) => update({ eyebrow: e.target.value })}
            />
          </CmsField>
          <CmsField label="Theme style" className="col-span-12 md:col-span-6">
            <CmsSelect
              disabled={disabled}
              value={d.theme}
              onChange={(e) =>
                update({ theme: e.target.value as "light" | "dark" })
              }
            >
              <option value="light">Warm Sand (Light editorial)</option>
              <option value="dark">Deep Espresso (Dark highlight)</option>
            </CmsSelect>
          </CmsField>
          <CmsField label="Headline" className="col-span-12">
            <CmsInput
              disabled={disabled}
              value={d.title}
              onChange={(e) => update({ title: e.target.value })}
            />
          </CmsField>
          <CmsField label="Description" className="col-span-12">
            <CmsTextarea
              disabled={disabled}
              value={d.description}
              onChange={(e) => update({ description: e.target.value })}
            />
          </CmsField>
          <CmsField
            label="Primary button text"
            className="col-span-12 md:col-span-6"
          >
            <CmsInput
              disabled={disabled}
              value={d.primaryCtaLabel}
              onChange={(e) => update({ primaryCtaLabel: e.target.value })}
            />
          </CmsField>
          <CmsField
            label="Primary button URL"
            className="col-span-12 md:col-span-6"
          >
            <CmsInput
              disabled={disabled}
              value={d.primaryCtaHref}
              onChange={(e) => update({ primaryCtaHref: e.target.value })}
            />
          </CmsField>
          <CmsField
            label="Secondary button text (optional)"
            className="col-span-12 md:col-span-6"
          >
            <CmsInput
              disabled={disabled}
              value={d.secondaryCtaLabel}
              onChange={(e) => update({ secondaryCtaLabel: e.target.value })}
            />
          </CmsField>
          <CmsField
            label="Secondary button URL"
            className="col-span-12 md:col-span-6"
          >
            <CmsInput
              disabled={disabled}
              value={d.secondaryCtaHref}
              onChange={(e) => update({ secondaryCtaHref: e.target.value })}
            />
          </CmsField>
          <div className="col-span-12">
            <CmsImageUploader
              label="Hero image (optional — leave blank for centered layout)"
              imageUrl={d.imageUrl}
              imageAlt={d.imageAlt}
              folder="pages"
              ratio="16:9"
              disabled={disabled}
              onChangeUrl={(url) => update({ imageUrl: url })}
              onChangeAlt={(alt) => update({ imageAlt: alt })}
            />
          </div>
        </div>
      );
    }

    case "rich_text": {
      const d = block.data;
      const update = (patch: Partial<RichTextBlockData>) =>
        onChange({ ...block, data: { ...d, ...patch } });
      return (
        <div className="grid grid-cols-1 gap-x-[24px] gap-y-[20px] md:grid-cols-12">
          <CmsField label="Eyebrow" className="col-span-12 md:col-span-4">
            <CmsInput
              disabled={disabled}
              value={d.eyebrow}
              onChange={(e) => update({ eyebrow: e.target.value })}
            />
          </CmsField>
          <CmsField label="Section heading" className="col-span-12 md:col-span-8">
            <CmsInput
              disabled={disabled}
              value={d.heading}
              onChange={(e) => update({ heading: e.target.value })}
            />
          </CmsField>
          <div className="col-span-12">
            <p className="mb-1.5 text-[13px] font-semibold text-[#16232B]">
              Body content
            </p>
            <RichTextEditor
              key={block.id}
              initialHtml={d.html}
              onChange={(html) => update({ html })}
            />
          </div>
        </div>
      );
    }

    case "treatments":
    case "doctors":
    case "branches":
    case "results":
    case "testimonials": {
      const d = block.data;
      const update = (patch: Partial<CollectionBlockData>) =>
        onChange({ ...block, data: { ...d, ...patch } });
      const liveCounts: Record<typeof block.type, number> = {
        treatments: renderContext.treatments.length,
        doctors: renderContext.doctors.length,
        branches: renderContext.branches.length,
        results: renderContext.results.length,
        testimonials: renderContext.testimonials.length,
      };
      return (
        <div className="grid grid-cols-1 gap-x-[24px] gap-y-[20px] md:grid-cols-12">
          <div className="col-span-12 rounded-[8px] border border-[#0F4C5C]/20 bg-[#0F4C5C]/5 px-3.5 py-2.5 text-[12px] text-[#0F4C5C]">
            Pulls automatically from your CMS ({liveCounts[block.type]} published items available).
          </div>
          <CmsField label="Eyebrow" className="col-span-12 md:col-span-5">
            <CmsInput
              disabled={disabled}
              value={d.eyebrow}
              onChange={(e) => update({ eyebrow: e.target.value })}
            />
          </CmsField>
          <CmsField label="Items to display" className="col-span-12 md:col-span-7">
            <CmsSelect
              disabled={disabled}
              value={String(d.limit)}
              onChange={(e) => update({ limit: Number(e.target.value) || 0 })}
            >
              <option value="0">Show all published</option>
              <option value="2">Up to 2 items</option>
              <option value="3">Up to 3 items</option>
              <option value="4">Up to 4 items</option>
              <option value="6">Up to 6 items</option>
            </CmsSelect>
          </CmsField>
          <CmsField label="Section heading" className="col-span-12">
            <CmsInput
              disabled={disabled}
              value={d.heading}
              onChange={(e) => update({ heading: e.target.value })}
            />
          </CmsField>
          <CmsField label="Subtitle" className="col-span-12">
            <CmsInput
              disabled={disabled}
              value={d.description}
              onChange={(e) => update({ description: e.target.value })}
            />
          </CmsField>
        </div>
      );
    }

    case "faq": {
      const d = block.data;
      const update = (patch: Partial<FaqBlockData>) =>
        onChange({ ...block, data: { ...d, ...patch } });
      return (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-x-[24px] gap-y-[20px] md:grid-cols-12">
            <CmsField label="Eyebrow" className="col-span-12 md:col-span-4">
              <CmsInput
                disabled={disabled}
                value={d.eyebrow}
                onChange={(e) => update({ eyebrow: e.target.value })}
              />
            </CmsField>
            <CmsField
              label="Section heading"
              className="col-span-12 md:col-span-8"
            >
              <CmsInput
                disabled={disabled}
                value={d.heading}
                onChange={(e) => update({ heading: e.target.value })}
              />
            </CmsField>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold text-[#16232B]">
                Questions ({d.items.length})
              </span>
              {!disabled && (
                <CmsButton
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    update({ items: [...d.items, { q: "", a: "" }] })
                  }
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add FAQ</span>
                </CmsButton>
              )}
            </div>

            {d.items.map((faq, idx) => (
              <div
                key={idx}
                className="space-y-3 rounded-[10px] border border-[#DDE3E7] bg-[#F6F8F9]/60 p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-bold text-[#0F4C5C]">
                    Question {idx + 1}
                  </span>
                  {!disabled && (
                    <button
                      type="button"
                      onClick={() =>
                        update({
                          items: d.items.filter((_, i) => i !== idx),
                        })
                      }
                      className="text-[12px] font-semibold text-[#C53030] hover:underline"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <CmsInput
                  disabled={disabled}
                  value={faq.q}
                  onChange={(e) => {
                    const next = [...d.items];
                    next[idx] = { ...faq, q: e.target.value };
                    update({ items: next });
                  }}
                  placeholder="Patient question..."
                />
                <CmsTextarea
                  disabled={disabled}
                  value={faq.a}
                  onChange={(e) => {
                    const next = [...d.items];
                    next[idx] = { ...faq, a: e.target.value };
                    update({ items: next });
                  }}
                  placeholder="Clear clinical answer..."
                />
              </div>
            ))}
          </div>
        </div>
      );
    }

    case "cta": {
      const d = block.data;
      const update = (patch: Partial<CtaBlockData>) =>
        onChange({ ...block, data: { ...d, ...patch } });
      return (
        <div className="grid grid-cols-1 gap-x-[24px] gap-y-[20px] md:grid-cols-12">
          <CmsField label="Eyebrow" className="col-span-12 md:col-span-6">
            <CmsInput
              disabled={disabled}
              value={d.eyebrow}
              onChange={(e) => update({ eyebrow: e.target.value })}
            />
          </CmsField>
          <CmsField label="Banner style" className="col-span-12 md:col-span-6">
            <CmsSelect
              disabled={disabled}
              value={d.theme}
              onChange={(e) =>
                update({ theme: e.target.value as "dark" | "sand" })
              }
            >
              <option value="dark">Deep Espresso (Dark)</option>
              <option value="sand">Warm Sand (Light)</option>
            </CmsSelect>
          </CmsField>
          <CmsField label="Headline" className="col-span-12">
            <CmsInput
              disabled={disabled}
              value={d.heading}
              onChange={(e) => update({ heading: e.target.value })}
            />
          </CmsField>
          <CmsField label="Description" className="col-span-12">
            <CmsTextarea
              disabled={disabled}
              value={d.description}
              onChange={(e) => update({ description: e.target.value })}
            />
          </CmsField>
          <CmsField label="Button text" className="col-span-12 md:col-span-6">
            <CmsInput
              disabled={disabled}
              value={d.primaryLabel}
              onChange={(e) => update({ primaryLabel: e.target.value })}
            />
          </CmsField>
          <CmsField label="Button URL" className="col-span-12 md:col-span-6">
            <CmsInput
              disabled={disabled}
              value={d.primaryHref}
              onChange={(e) => update({ primaryHref: e.target.value })}
            />
          </CmsField>
          <div className="col-span-12">
            <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-semibold text-[#16232B]">
              <input
                type="checkbox"
                disabled={disabled}
                checked={d.showCallButton}
                onChange={(e) => update({ showCallButton: e.target.checked })}
                className="h-4 w-4 accent-[#0F4C5C]"
              />
              <span>Show direct clinic phone call button next to CTA</span>
            </label>
          </div>
        </div>
      );
    }
  }
}
