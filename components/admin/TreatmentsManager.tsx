"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ContentStatus } from "@prisma/client";
import {
  AlertTriangle,
  ExternalLink,
  Loader2,
  Plus,
  Save,
  Search,
  Trash2,
} from "lucide-react";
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
import { CmsPageHeader } from "@/components/admin/ui/CmsPageHeader";
import { CmsRepeatingItem } from "@/components/admin/ui/CmsRepeatingItem";
import { CmsToast, type CmsToastMessage } from "@/components/admin/ui/CmsToast";

export interface AdminTreatmentRecord {
  id: string;
  slug: string;
  number: string;
  category: string;
  title: string;
  shortDescription: string;
  sessionsDowntime: string;
  imageUrl: string;
  imageAlt: string;
  overview: string;
  protocolNote: string;
  candidacy: unknown;
  steps: unknown;
  recovery: string;
  sortOrder: number;
  status: ContentStatus;
  faqs: { faq: { id: string; question: string; answer: string } }[];
}

interface TreatmentFormState {
  id: string;
  slug: string;
  number: string;
  category: string;
  title: string;
  shortDescription: string;
  sessionsDowntime: string;
  imageUrl: string;
  imageAlt: string;
  overview: string;
  protocolNote: string;
  candidacy: string[];
  steps: { title: string; detail: string }[];
  recovery: string;
  faq: { q: string; a: string }[];
  sortOrder: number;
  status: ContentStatus;
}

type FieldErrorMap = Partial<Record<keyof TreatmentFormState, string>>;

const SECTION_LINKS = [
  { id: "sec-basic", label: "Basic info" },
  { id: "sec-content", label: "Content" },
  { id: "sec-faqs", label: "FAQs" },
  { id: "sec-image", label: "Image" },
  { id: "sec-publishing", label: "Publishing" },
];

function toForm(t: AdminTreatmentRecord): TreatmentFormState {
  const candidacy = Array.isArray(t.candidacy)
    ? t.candidacy.map((c) => String(c))
    : [];
  const steps = Array.isArray(t.steps)
    ? t.steps.map((s) => {
        const obj = (s && typeof s === "object" ? s : {}) as Record<string, unknown>;
        return {
          title: String(obj.title ?? ""),
          detail: String(obj.detail ?? ""),
        };
      })
    : [];
  return {
    id: t.id,
    slug: t.slug,
    number: t.number,
    category: t.category,
    title: t.title,
    shortDescription: t.shortDescription,
    sessionsDowntime: t.sessionsDowntime,
    imageUrl: t.imageUrl,
    imageAlt: t.imageAlt,
    overview: t.overview,
    protocolNote: t.protocolNote,
    candidacy: candidacy.length ? candidacy : [""],
    steps: steps.length ? steps : [{ title: "", detail: "" }],
    recovery: t.recovery,
    faq: t.faqs.length
      ? t.faqs.map((f) => ({ q: f.faq.question, a: f.faq.answer }))
      : [{ q: "", a: "" }],
    sortOrder: t.sortOrder,
    status: t.status,
  };
}

function emptyTreatment(nextOrder: number): TreatmentFormState {
  const num = String(nextOrder).padStart(2, "0");
  return {
    id: "",
    slug: "",
    number: num,
    category: "Surgical Restoration",
    title: "",
    shortDescription: "",
    sessionsDowntime: "Confirmed at consultation",
    imageUrl: "/assets/treatment-01.webp",
    imageAlt: "Clinical hair restoration treatment",
    overview: "",
    protocolNote: "Planned after in-person digital trichoscopy.",
    candidacy: [""],
    steps: [{ title: "", detail: "" }],
    recovery: "Confirmed at consultation.",
    faq: [{ q: "", a: "" }],
    sortOrder: nextOrder,
    status: ContentStatus.DRAFT,
  };
}

function reorderArray<T>(list: T[], fromIndex: number, toIndex: number): T[] {
  const next = [...list];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function TreatmentsManager({
  initialTreatments,
  canManage,
}: {
  initialTreatments: AdminTreatmentRecord[];
  canManage: boolean;
}) {
  const [treatments, setTreatments] =
    useState<AdminTreatmentRecord[]>(initialTreatments);
  const initialSnapshot = useMemo(
    () => (initialTreatments[0] ? toForm(initialTreatments[0]) : emptyTreatment(1)),
    [initialTreatments]
  );
  const [form, setFormState] = useState<TreatmentFormState>(initialSnapshot);
  const [isDirty, setIsDirty] = useState(false);

  const setForm: React.Dispatch<React.SetStateAction<TreatmentFormState>> =
    useCallback((action) => {
      setFormState(action);
      setIsDirty(true);
    }, []);
  const [search, setSearch] = useState("");
  const [activeSection, setActiveSection] = useState("sec-basic");
  const [fieldErrors, setFieldErrors] = useState<FieldErrorMap>({});
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [pendingSwitch, setPendingSwitch] = useState<TreatmentFormState | null>(null);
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

  const filteredTreatments = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return treatments;
    return treatments.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.number.toLowerCase().includes(q)
    );
  }, [treatments, search]);

  const applySelection = (nextForm: TreatmentFormState) => {
    setFormState(nextForm);
    setIsDirty(false);
    setFieldErrors({});
    setServerError("");
  };

  const requestSwitch = (nextForm: TreatmentFormState) => {
    if (isDirty) {
      setPendingSwitch(nextForm);
      return;
    }
    applySelection(nextForm);
  };

  const validateForm = (): boolean => {
    const errors: FieldErrorMap = {};
    if (form.title.trim().length < 2) {
      errors.title = "Enter a treatment title (at least 2 characters).";
    }
    if (form.category.trim().length < 2) {
      errors.category = "Enter a treatment category.";
    }
    if (form.shortDescription.trim().length < 5) {
      errors.shortDescription = "Enter a short summary (at least 5 characters).";
    }
    if (form.sessionsDowntime.trim().length < 2) {
      errors.sessionsDowntime = "Specify sessions and downtime guidance.";
    }
    if (form.overview.trim().length < 10) {
      errors.overview = "Enter a clinical overview (at least 10 characters).";
    }
    if (form.recovery.trim().length < 4) {
      errors.recovery = "Enter recovery and follow-up guidance.";
    }
    if (!form.imageUrl.trim()) {
      errors.imageUrl = "Provide or upload a treatment image URL.";
    }
    if (form.imageAlt.trim().length < 2) {
      errors.imageAlt = "Provide descriptive alt text for accessibility.";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage) return;
    setServerError("");
    if (!validateForm()) {
      setToast({
        id: Date.now(),
        type: "error",
        text: "Please fix the highlighted fields before saving.",
      });
      return;
    }

    setSaving(true);
    try {
      const isEdit = Boolean(form.id);
      const res = await fetch("/api/admin/treatments", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          id: form.id || undefined,
          slug: form.slug || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Failed to save treatment.";
        setServerError(msg);
        setToast({ id: Date.now(), type: "error", text: msg });
        return;
      }
      const saved: AdminTreatmentRecord = data.treatment;
      setTreatments((prev) => {
        const exists = prev.some((item) => item.id === saved.id);
        const next = exists
          ? prev.map((item) => (item.id === saved.id ? saved : item))
          : [...prev, saved];
        return next.sort((a, b) => a.sortOrder - b.sortOrder);
      });
      const nextForm = toForm(saved);
      applySelection(nextForm);
      setToast({
        id: Date.now(),
        type: "success",
        text: `Saved "${saved.title}" (${saved.status.toLowerCase()}). Live pages updated.`,
      });
    } catch {
      setServerError("Network error while saving treatment.");
      setToast({
        id: Date.now(),
        type: "error",
        text: "Network error while saving treatment.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!canManage || !form.id) return;
    setDeleting(true);
    setServerError("");
    try {
      const res = await fetch(
        `/api/admin/treatments?id=${encodeURIComponent(form.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Failed to delete treatment.";
        setServerError(msg);
        setToast({ id: Date.now(), type: "error", text: msg });
        return;
      }
      const deletedTitle = form.title;
      const remaining = treatments.filter((t) => t.id !== form.id);
      setTreatments(remaining);
      applySelection(remaining[0] ? toForm(remaining[0]) : emptyTreatment(1));
      setDeleteDialogOpen(false);
      setToast({
        id: Date.now(),
        type: "success",
        text: `Deleted treatment "${deletedTitle}".`,
      });
    } catch {
      setToast({
        id: Date.now(),
        type: "error",
        text: "Network error while deleting treatment.",
      });
    } finally {
      setDeleting(false);
    }
  };

  const jumpToSection = (sectionId: string) => {
    setActiveSection(sectionId);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <>
      <CmsPageHeader
        eyebrow="Clinical protocols CMS"
        title="Treatments & FAQs"
        description="Manage procedure overviews, candidacy criteria, clinical steps, recovery guidance, and FAQs shown on /treatments and treatment detail pages."
        actions={
          canManage && (
            <CmsButton
              type="button"
              variant="primary"
              onClick={() => requestSwitch(emptyTreatment(treatments.length + 1))}
            >
              <Plus className="h-4 w-4" />
              <span>New treatment</span>
            </CmsButton>
          )
        }
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        {/* Sticky left item list (300px on desktop, full viewport height) */}
        <aside className="flex flex-col rounded-[12px] border border-[#DDE3E7] bg-white lg:sticky lg:top-[32px] lg:h-[calc(100vh-64px)]">
          <div className="border-b border-[#DDE3E7] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-[#16232B]">
                All treatments ({treatments.length})
              </span>
              {canManage && (
                <CmsButton
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    requestSwitch(emptyTreatment(treatments.length + 1))
                  }
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add</span>
                </CmsButton>
              )}
            </div>

            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6B75]"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter treatments..."
                className="h-[40px] w-full rounded-[8px] border border-[#DDE3E7] bg-[#F6F8F9] pl-9 pr-3 text-[13px] text-[#16232B] placeholder:text-[#5B6B75] focus:border-[#0F4C5C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/20"
              />
            </div>
          </div>

          <div className="flex-1 space-y-1.5 overflow-y-auto p-3 max-h-[340px] lg:max-h-none">
            {filteredTreatments.length === 0 ? (
              <p className="px-2 py-6 text-center text-[13px] text-[#5B6B75]">
                No treatments match &ldquo;{search}&rdquo;.
              </p>
            ) : (
              filteredTreatments.map((t) => {
                const selected = form.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => requestSwitch(toForm(t))}
                    className={`w-full rounded-[8px] border p-3 text-left transition-colors ${
                      selected
                        ? "border-[#0F4C5C] bg-[#0F4C5C]/6"
                        : "border-transparent bg-white hover:border-[#DDE3E7] hover:bg-[#F6F8F9]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-semibold text-[#0F4C5C]">
                        {t.number} · {t.category}
                      </span>
                      <CmsStatusBadge status={t.status} />
                    </div>
                    <p className="mt-1 truncate text-[14px] font-semibold text-[#16232B]">
                      {t.title}
                    </p>
                    <p className="mt-0.5 text-[12px] text-[#5B6B75]">
                      {t.faqs.length} FAQ{t.faqs.length === 1 ? "" : "s"}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right edit form (max 900px, top-aligned with list) */}
        <form
          onSubmit={handleSave}
          noValidate
          className="w-full max-w-[900px] min-w-0 space-y-5"
        >
          {/* Sticky form header + section jump bar */}
          <div className="sticky top-[56px] z-20 rounded-[12px] border border-[#DDE3E7] bg-white/95 shadow-xs backdrop-blur-sm lg:top-[16px]">
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 sm:px-6">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-[18px] font-bold text-[#16232B]">
                    {form.title || "New treatment"}
                  </h2>
                  <CmsStatusBadge status={form.status} />
                  {isDirty && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#B7791F]/30 bg-[#B7791F]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#B7791F]">
                      <AlertTriangle className="h-3 w-3" />
                      <span>Unsaved changes</span>
                    </span>
                  )}
                </div>
                {form.slug && (
                  <a
                    href={`/treatments/${form.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-0.5 inline-flex items-center gap-1 text-[12px] font-medium text-[#0F4C5C] hover:underline"
                  >
                    <span>/treatments/{form.slug}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {canManage && form.id && (
                  <CmsButton
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={() => setDeleteDialogOpen(true)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </CmsButton>
                )}
                {canManage && (
                  <CmsButton type="submit" variant="primary" size="sm" disabled={saving}>
                    {saving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    <span>{saving ? "Saving..." : "Save treatment"}</span>
                  </CmsButton>
                )}
              </div>
            </div>

            {/* Section jump navigation */}
            <div className="flex items-center gap-1.5 overflow-x-auto border-t border-[#DDE3E7] px-5 py-2 sm:px-6">
              {SECTION_LINKS.map((sec) => {
                const isActive = activeSection === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => jumpToSection(sec.id)}
                    className={`shrink-0 rounded-[6px] px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                      isActive
                        ? "bg-[#0F4C5C] text-white"
                        : "text-[#5B6B75] hover:bg-[#F6F8F9] hover:text-[#16232B]"
                    }`}
                  >
                    {sec.label}
                  </button>
                );
              })}
            </div>
          </div>

          {serverError && (
            <div
              role="alert"
              className="rounded-[10px] border border-[#C53030]/35 bg-[#C53030]/8 px-4 py-3 text-[13px] font-medium text-[#C53030]"
            >
              {serverError}
            </div>
          )}

          {/* Section 1: Basic info */}
          <CmsCard
            id="sec-basic"
            title="Basic info"
            description="Core treatment title, URL slug, badge number, and short summary card copy."
          >
            <div className="grid grid-cols-1 gap-x-[24px] gap-y-[20px] md:grid-cols-12">
              <CmsField
                label="Treatment title"
                htmlFor="treatment-title"
                required
                error={fieldErrors.title}
                className="col-span-12 md:col-span-7"
              >
                <CmsInput
                  id="treatment-title"
                  type="text"
                  disabled={!canManage}
                  hasError={Boolean(fieldErrors.title)}
                  value={form.title}
                  onChange={(e) => {
                    setForm({ ...form, title: e.target.value });
                    if (fieldErrors.title) {
                      setFieldErrors((prev) => ({ ...prev, title: undefined }));
                    }
                  }}
                  placeholder="e.g. FUE Hair Transplant"
                />
              </CmsField>

              <CmsField
                label="URL slug"
                htmlFor="treatment-slug"
                hint="Leave blank to auto-generate from title."
                className="col-span-12 md:col-span-5"
              >
                <CmsInput
                  id="treatment-slug"
                  type="text"
                  disabled={!canManage}
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  placeholder="fue-hair-transplant"
                />
              </CmsField>

              <CmsField
                label="Number badge"
                htmlFor="treatment-number"
                required
                className="col-span-12 md:col-span-2"
              >
                <CmsInput
                  id="treatment-number"
                  type="text"
                  disabled={!canManage}
                  value={form.number}
                  onChange={(e) => setForm({ ...form, number: e.target.value })}
                  placeholder="01"
                />
              </CmsField>

              <CmsField
                label="Category"
                htmlFor="treatment-category"
                required
                error={fieldErrors.category}
                className="col-span-12 md:col-span-5"
              >
                <CmsInput
                  id="treatment-category"
                  type="text"
                  disabled={!canManage}
                  hasError={Boolean(fieldErrors.category)}
                  value={form.category}
                  onChange={(e) => {
                    setForm({ ...form, category: e.target.value });
                    if (fieldErrors.category) {
                      setFieldErrors((prev) => ({ ...prev, category: undefined }));
                    }
                  }}
                  placeholder="Surgical Restoration"
                />
              </CmsField>

              <CmsField
                label="Sessions & downtime"
                htmlFor="treatment-downtime"
                required
                error={fieldErrors.sessionsDowntime}
                className="col-span-12 md:col-span-5"
              >
                <CmsInput
                  id="treatment-downtime"
                  type="text"
                  disabled={!canManage}
                  hasError={Boolean(fieldErrors.sessionsDowntime)}
                  value={form.sessionsDowntime}
                  onChange={(e) => {
                    setForm({ ...form, sessionsDowntime: e.target.value });
                    if (fieldErrors.sessionsDowntime) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        sessionsDowntime: undefined,
                      }));
                    }
                  }}
                />
              </CmsField>

              <CmsField
                label="Short card summary"
                htmlFor="treatment-short-desc"
                required
                error={fieldErrors.shortDescription}
                className="col-span-12"
              >
                <CmsTextarea
                  id="treatment-short-desc"
                  disabled={!canManage}
                  hasError={Boolean(fieldErrors.shortDescription)}
                  value={form.shortDescription}
                  onChange={(e) => {
                    setForm({ ...form, shortDescription: e.target.value });
                    if (fieldErrors.shortDescription) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        shortDescription: undefined,
                      }));
                    }
                  }}
                  placeholder="Concise 1–2 sentence description shown on treatment cards..."
                />
              </CmsField>

              <CmsField
                label="Protocol note"
                htmlFor="treatment-protocol-note"
                className="col-span-12"
              >
                <CmsInput
                  id="treatment-protocol-note"
                  type="text"
                  disabled={!canManage}
                  value={form.protocolNote}
                  onChange={(e) =>
                    setForm({ ...form, protocolNote: e.target.value })
                  }
                />
              </CmsField>
            </div>
          </CmsCard>

          {/* Section 2: Content */}
          <CmsCard
            id="sec-content"
            title="Content"
            description="Clinical overview, candidacy criteria, step-by-step protocol sequence, and recovery notes."
          >
            <div className="grid grid-cols-1 gap-x-[24px] gap-y-[20px] md:grid-cols-12">
              <CmsField
                label="Clinical overview"
                htmlFor="treatment-overview"
                required
                error={fieldErrors.overview}
                className="col-span-12"
              >
                <CmsTextarea
                  id="treatment-overview"
                  disabled={!canManage}
                  hasError={Boolean(fieldErrors.overview)}
                  value={form.overview}
                  onChange={(e) => {
                    setForm({ ...form, overview: e.target.value });
                    if (fieldErrors.overview) {
                      setFieldErrors((prev) => ({ ...prev, overview: undefined }));
                    }
                  }}
                />
              </CmsField>

              {/* Repeating candidacy bullets */}
              <div className="col-span-12 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[13px] font-semibold text-[#16232B]">
                      Typical candidacy bullets
                    </p>
                    <p className="text-[12px] text-[#5B6B75]">
                      Drag handles to reorder candidacy points.
                    </p>
                  </div>
                  {canManage && (
                    <CmsButton
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          candidacy: [...f.candidacy, ""],
                        }))
                      }
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add bullet</span>
                    </CmsButton>
                  )}
                </div>

                <div className="space-y-2.5">
                  {form.candidacy.map((item, idx) => (
                    <CmsRepeatingItem
                      key={`cand-${idx}`}
                      index={idx}
                      title={item.trim() || `Candidacy bullet #${idx + 1}`}
                      canEdit={canManage}
                      canRemove={form.candidacy.length > 1}
                      onRemove={() =>
                        setForm((f) => ({
                          ...f,
                          candidacy: f.candidacy.filter((_, i) => i !== idx),
                        }))
                      }
                      onReorder={(from, to) =>
                        setForm((f) => ({
                          ...f,
                          candidacy: reorderArray(f.candidacy, from, to),
                        }))
                      }
                    >
                      <CmsField label={`Bullet #${idx + 1}`}>
                        <CmsInput
                          type="text"
                          disabled={!canManage}
                          value={item}
                          onChange={(e) => {
                            const next = [...form.candidacy];
                            next[idx] = e.target.value;
                            setForm({ ...form, candidacy: next });
                          }}
                          placeholder="e.g. Stable donor density verified via digital trichoscopy"
                        />
                      </CmsField>
                    </CmsRepeatingItem>
                  ))}
                </div>
              </div>

              {/* Repeating sequence steps */}
              <div className="col-span-12 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[13px] font-semibold text-[#16232B]">
                      Clinical sequence steps
                    </p>
                    <p className="text-[12px] text-[#5B6B75]">
                      Numbered steps shown on the treatment detail page. Drag to reorder.
                    </p>
                  </div>
                  {canManage && (
                    <CmsButton
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          steps: [...f.steps, { title: "", detail: "" }],
                        }))
                      }
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add step</span>
                    </CmsButton>
                  )}
                </div>

                <div className="space-y-2.5">
                  {form.steps.map((step, idx) => (
                    <CmsRepeatingItem
                      key={`step-${idx}`}
                      index={idx}
                      title={step.title.trim() || `Step ${idx + 1}`}
                      canEdit={canManage}
                      canRemove={form.steps.length > 1}
                      onRemove={() =>
                        setForm((f) => ({
                          ...f,
                          steps: f.steps.filter((_, i) => i !== idx),
                        }))
                      }
                      onReorder={(from, to) =>
                        setForm((f) => ({
                          ...f,
                          steps: reorderArray(f.steps, from, to),
                        }))
                      }
                    >
                      <div className="grid grid-cols-1 gap-x-[24px] gap-y-[20px] md:grid-cols-12">
                        <CmsField label="Step title" className="col-span-12">
                          <CmsInput
                            type="text"
                            disabled={!canManage}
                            value={step.title}
                            onChange={(e) => {
                              const next = [...form.steps];
                              next[idx] = { ...next[idx], title: e.target.value };
                              setForm({ ...form, steps: next });
                            }}
                            placeholder="e.g. Trichoscopic donor audit"
                          />
                        </CmsField>
                        <CmsField label="Step detail" className="col-span-12">
                          <CmsTextarea
                            disabled={!canManage}
                            value={step.detail}
                            onChange={(e) => {
                              const next = [...form.steps];
                              next[idx] = { ...next[idx], detail: e.target.value };
                              setForm({ ...form, steps: next });
                            }}
                            placeholder="Explain what happens during this step..."
                          />
                        </CmsField>
                      </div>
                    </CmsRepeatingItem>
                  ))}
                </div>
              </div>

              <CmsField
                label="Recovery & follow-up"
                htmlFor="treatment-recovery"
                required
                error={fieldErrors.recovery}
                className="col-span-12"
              >
                <CmsTextarea
                  id="treatment-recovery"
                  disabled={!canManage}
                  hasError={Boolean(fieldErrors.recovery)}
                  value={form.recovery}
                  onChange={(e) => {
                    setForm({ ...form, recovery: e.target.value });
                    if (fieldErrors.recovery) {
                      setFieldErrors((prev) => ({ ...prev, recovery: undefined }));
                    }
                  }}
                />
              </CmsField>
            </div>
          </CmsCard>

          {/* Section 3: FAQs */}
          <CmsCard
            id="sec-faqs"
            title="FAQs"
            description="Frequently asked questions (automatically included in treatment JSON-LD FAQ schema)."
            headerActions={
              canManage && (
                <CmsButton
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    setForm((f) => ({ ...f, faq: [...f.faq, { q: "", a: "" }] }))
                  }
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add FAQ</span>
                </CmsButton>
              )
            }
          >
            <div className="space-y-3">
              {form.faq.map((fItem, idx) => (
                <CmsRepeatingItem
                  key={`faq-${idx}`}
                  index={idx}
                  title={fItem.q.trim() || `Question #${idx + 1}`}
                  canEdit={canManage}
                  canRemove={form.faq.length > 1}
                  onRemove={() =>
                    setForm((f) => ({
                      ...f,
                      faq: f.faq.filter((_, i) => i !== idx),
                    }))
                  }
                  onReorder={(from, to) =>
                    setForm((f) => ({
                      ...f,
                      faq: reorderArray(f.faq, from, to),
                    }))
                  }
                >
                  <div className="grid grid-cols-1 gap-x-[24px] gap-y-[20px] md:grid-cols-12">
                    <CmsField label="Question" className="col-span-12">
                      <CmsInput
                        type="text"
                        disabled={!canManage}
                        value={fItem.q}
                        onChange={(e) => {
                          const next = [...form.faq];
                          next[idx] = { ...next[idx], q: e.target.value };
                          setForm({ ...form, faq: next });
                        }}
                        placeholder="Enter patient question..."
                      />
                    </CmsField>
                    <CmsField label="Clinical answer" className="col-span-12">
                      <CmsTextarea
                        disabled={!canManage}
                        value={fItem.a}
                        onChange={(e) => {
                          const next = [...form.faq];
                          next[idx] = { ...next[idx], a: e.target.value };
                          setForm({ ...form, faq: next });
                        }}
                        placeholder="Enter clear medical answer..."
                      />
                    </CmsField>
                  </div>
                </CmsRepeatingItem>
              ))}
            </div>
          </CmsCard>

          {/* Section 4: Image (16:9 preview) */}
          <CmsCard
            id="sec-image"
            title="Image"
            description="Upload or link the treatment hero/card image (16:9 aspect ratio preview)."
          >
            <CmsImageUploader
              label="Treatment image"
              imageUrl={form.imageUrl}
              imageAlt={form.imageAlt}
              folder="treatments"
              ratio="16:9"
              disabled={!canManage}
              urlError={fieldErrors.imageUrl}
              altError={fieldErrors.imageAlt}
              onChangeUrl={(url) => {
                setForm((f) => ({ ...f, imageUrl: url }));
                if (fieldErrors.imageUrl) {
                  setFieldErrors((prev) => ({ ...prev, imageUrl: undefined }));
                }
              }}
              onChangeAlt={(alt) => {
                setForm((f) => ({ ...f, imageAlt: alt }));
                if (fieldErrors.imageAlt) {
                  setFieldErrors((prev) => ({ ...prev, imageAlt: undefined }));
                }
              }}
            />
          </CmsCard>

          {/* Section 5: Publishing */}
          <CmsCard
            id="sec-publishing"
            title="Publishing"
            description="Control public visibility and display sort order on /treatments."
          >
            <div className="grid grid-cols-1 gap-x-[24px] gap-y-[20px] md:grid-cols-12">
              <CmsField
                label="Publish status"
                htmlFor="treatment-status"
                className="col-span-12 md:col-span-6"
              >
                <CmsSelect
                  id="treatment-status"
                  disabled={!canManage}
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value as ContentStatus })
                  }
                >
                  <option value={ContentStatus.PUBLISHED}>Published (Live)</option>
                  <option value={ContentStatus.DRAFT}>Draft (Hidden)</option>
                  <option value={ContentStatus.ARCHIVED}>Archived</option>
                </CmsSelect>
              </CmsField>

              <CmsField
                label="Display order"
                htmlFor="treatment-order"
                hint="Lower numbers appear first on /treatments."
                className="col-span-12 md:col-span-6"
              >
                <CmsInput
                  id="treatment-order"
                  type="number"
                  min={0}
                  max={999}
                  disabled={!canManage}
                  value={form.sortOrder}
                  onChange={(e) =>
                    setForm({ ...form, sortOrder: Number(e.target.value) || 0 })
                  }
                />
              </CmsField>
            </div>
          </CmsCard>
        </form>
      </div>

      {/* Confirmation modal for delete */}
      <CmsConfirmDialog
        open={deleteDialogOpen}
        title="Delete treatment?"
        message={`Are you sure you want to permanently delete "${form.title || "this treatment"}"? This removes it from the public website and cannot be undone.`}
        confirmLabel="Delete treatment"
        variant="danger"
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteDialogOpen(false)}
      />

      {/* Confirmation modal for unsaved changes when switching items */}
      <CmsConfirmDialog
        open={pendingSwitch !== null}
        title="Discard unsaved changes?"
        message="You have unsaved edits in the current treatment form. Switching treatments will discard those edits."
        confirmLabel="Discard changes"
        cancelLabel="Keep editing"
        variant="primary"
        onConfirm={() => {
          if (pendingSwitch) applySelection(pendingSwitch);
          setPendingSwitch(null);
        }}
        onCancel={() => setPendingSwitch(null)}
      />

      <CmsToast toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}
