"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ContentStatus } from "@prisma/client";
import {
  AlertTriangle,
  FileCheck2,
  Loader2,
  Plus,
  Save,
  Search,
  Star,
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
import { CmsPageHeader } from "@/components/admin/ui/CmsPageHeader";
import { CmsToast, type CmsToastMessage } from "@/components/admin/ui/CmsToast";

export interface AdminTestimonialRecord {
  id: string;
  patientName: string;
  city: string;
  treatmentLabel: string;
  rating: number;
  quote: string;
  consentVerified: boolean;
  consentRef: string | null;
  sortOrder: number;
  status: ContentStatus;
}

interface FormState {
  id: string;
  patientName: string;
  city: string;
  treatmentLabel: string;
  rating: number;
  quote: string;
  consentVerified: boolean;
  consentRef: string;
  sortOrder: number;
  status: ContentStatus;
}

type FieldErrorMap = Partial<Record<keyof FormState, string>>;

function toForm(t: AdminTestimonialRecord): FormState {
  return {
    id: t.id,
    patientName: t.patientName,
    city: t.city,
    treatmentLabel: t.treatmentLabel,
    rating: t.rating,
    quote: t.quote,
    consentVerified: t.consentVerified,
    consentRef: t.consentRef ?? "",
    sortOrder: t.sortOrder,
    status: t.status,
  };
}

function emptyForm(nextOrder: number): FormState {
  return {
    id: "",
    patientName: "",
    city: "Bengaluru",
    treatmentLabel: "FUE Hair Transplant",
    rating: 5,
    quote: "",
    consentVerified: false,
    consentRef: "",
    sortOrder: nextOrder,
    status: ContentStatus.DRAFT,
  };
}

export function TestimonialsManager({
  initialTestimonials,
  canManage,
}: {
  initialTestimonials: AdminTestimonialRecord[];
  canManage: boolean;
}) {
  const [items, setItems] = useState<AdminTestimonialRecord[]>(initialTestimonials);
  const initialSnapshot = useMemo(
    () => (initialTestimonials[0] ? toForm(initialTestimonials[0]) : emptyForm(1)),
    [initialTestimonials]
  );
  const [form, setFormState] = useState<FormState>(initialSnapshot);
  const [isDirty, setIsDirty] = useState(false);

  const setForm: React.Dispatch<React.SetStateAction<FormState>> =
    useCallback((action) => {
      setFormState(action);
      setIsDirty(true);
    }, []);
  const [search, setSearch] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrorMap>({});
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [pendingSwitch, setPendingSwitch] = useState<FormState | null>(null);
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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.patientName.toLowerCase().includes(q) ||
        i.city.toLowerCase().includes(q) ||
        i.treatmentLabel.toLowerCase().includes(q)
    );
  }, [items, search]);

  const applySelection = (nextForm: FormState) => {
    setFormState(nextForm);
    setIsDirty(false);
    setFieldErrors({});
    setServerError("");
  };

  const requestSwitch = (nextForm: FormState) => {
    if (isDirty) {
      setPendingSwitch(nextForm);
      return;
    }
    applySelection(nextForm);
  };

  const validateForm = (): boolean => {
    const errors: FieldErrorMap = {};
    if (form.patientName.trim().length < 2)
      errors.patientName = "Enter patient name or initials.";
    if (form.city.trim().length < 2) errors.city = "Enter clinic or city.";
    if (form.treatmentLabel.trim().length < 2)
      errors.treatmentLabel = "Enter treatment label.";
    if (form.quote.trim().length < 10)
      errors.quote = "Enter patient quote (at least 10 characters).";
    if (form.status === ContentStatus.PUBLISHED && !form.consentVerified) {
      errors.consentVerified =
        "Written patient consent verification is required before publishing.";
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
        text: "Please check highlighted fields before saving.",
      });
      return;
    }

    setSaving(true);
    try {
      const isEdit = Boolean(form.id);
      const res = await fetch("/api/admin/testimonials", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          id: form.id || undefined,
          consentRef: form.consentRef || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Failed to save testimonial.";
        setServerError(msg);
        setToast({ id: Date.now(), type: "error", text: msg });
        return;
      }
      const saved: AdminTestimonialRecord = data.testimonial;
      setItems((prev) => {
        const exists = prev.some((i) => i.id === saved.id);
        const next = exists
          ? prev.map((i) => (i.id === saved.id ? saved : i))
          : [saved, ...prev];
        return next.sort((a, b) => a.sortOrder - b.sortOrder);
      });
      applySelection(toForm(saved));
      setToast({
        id: Date.now(),
        type: "success",
        text: `Saved testimonial from "${saved.patientName}" (${saved.status.toLowerCase()}).`,
      });
    } catch {
      setServerError("Network error while saving testimonial.");
      setToast({
        id: Date.now(),
        type: "error",
        text: "Network error while saving testimonial.",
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
        `/api/admin/testimonials?id=${encodeURIComponent(form.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Failed to delete testimonial.";
        setServerError(msg);
        setToast({ id: Date.now(), type: "error", text: msg });
        return;
      }
      const deletedName = form.patientName;
      const remaining = items.filter((i) => i.id !== form.id);
      setItems(remaining);
      applySelection(remaining[0] ? toForm(remaining[0]) : emptyForm(1));
      setDeleteDialogOpen(false);
      setToast({
        id: Date.now(),
        type: "success",
        text: `Deleted testimonial from "${deletedName}".`,
      });
    } catch {
      setToast({
        id: Date.now(),
        type: "error",
        text: "Network error while deleting testimonial.",
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <CmsPageHeader
        eyebrow="Patient trust CMS"
        title="Patient testimonials & consent"
        description="Verify written patient consent before publishing stories to / and /results."
        actions={
          canManage && (
            <CmsButton
              type="button"
              variant="primary"
              onClick={() => requestSwitch(emptyForm(items.length + 1))}
            >
              <Plus className="h-4 w-4" />
              <span>Add testimonial</span>
            </CmsButton>
          )
        }
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        <aside className="flex flex-col rounded-[12px] border border-[#DDE3E7] bg-white lg:sticky lg:top-[32px] lg:h-[calc(100vh-64px)]">
          <div className="space-y-3 border-b border-[#DDE3E7] p-4">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold text-[#16232B]">
                Testimonials ({items.length})
              </span>
              {canManage && (
                <CmsButton
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => requestSwitch(emptyForm(items.length + 1))}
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
                placeholder="Filter testimonials..."
                className="h-[40px] w-full rounded-[8px] border border-[#DDE3E7] bg-[#F6F8F9] pl-9 pr-3 text-[13px] text-[#16232B] placeholder:text-[#5B6B75] focus:border-[#0F4C5C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/20"
              />
            </div>
          </div>

          <div className="flex-1 space-y-1.5 overflow-y-auto p-3 max-h-[340px] lg:max-h-none">
            {filtered.map((item) => {
              const active = form.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => requestSwitch(toForm(item))}
                  className={`w-full rounded-[8px] border p-3 text-left transition-colors ${
                    active
                      ? "border-[#0F4C5C] bg-[#0F4C5C]/6"
                      : "border-transparent bg-white hover:border-[#DDE3E7] hover:bg-[#F6F8F9]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[12px] font-semibold text-[#0F4C5C]">
                      {item.treatmentLabel}
                    </span>
                    <CmsStatusBadge status={item.status} />
                  </div>
                  <p className="mt-1 truncate text-[14px] font-semibold text-[#16232B]">
                    {item.patientName}
                  </p>
                  <p className="mt-0.5 text-[12px] text-[#5B6B75]">
                    {item.city} · {item.consentVerified ? "Consent signed" : "Consent pending"}
                  </p>
                </button>
              );
            })}
          </div>
        </aside>

        <form
          onSubmit={handleSave}
          noValidate
          className="w-full max-w-[900px] min-w-0 space-y-5"
        >
          <div className="sticky top-[56px] z-20 rounded-[12px] border border-[#DDE3E7] bg-white/95 shadow-xs backdrop-blur-sm lg:top-[16px]">
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 sm:px-6">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <h2 className="truncate text-[18px] font-bold text-[#16232B]">
                  {form.patientName || "New testimonial"}
                </h2>
                <CmsStatusBadge status={form.status} />
                {isDirty && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#B7791F]/30 bg-[#B7791F]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#B7791F]">
                    <AlertTriangle className="h-3 w-3" />
                    <span>Unsaved changes</span>
                  </span>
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
                    <span>{saving ? "Saving..." : "Save testimonial"}</span>
                  </CmsButton>
                )}
              </div>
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

          <CmsCard
            title="Patient details"
            description="Patient name or initials, clinic city, procedure label, and rating."
          >
            <div className="grid grid-cols-1 gap-x-[24px] gap-y-[20px] md:grid-cols-12">
              <CmsField
                label="Patient name or initials"
                htmlFor="test-name"
                required
                error={fieldErrors.patientName}
                className="col-span-12 md:col-span-6"
              >
                <CmsInput
                  id="test-name"
                  type="text"
                  disabled={!canManage}
                  hasError={Boolean(fieldErrors.patientName)}
                  value={form.patientName}
                  onChange={(e) =>
                    setForm({ ...form, patientName: e.target.value })
                  }
                  placeholder="e.g. Rohan S."
                />
              </CmsField>

              <CmsField
                label="Clinic / city"
                htmlFor="test-city"
                required
                error={fieldErrors.city}
                className="col-span-12 md:col-span-6"
              >
                <CmsInput
                  id="test-city"
                  type="text"
                  disabled={!canManage}
                  hasError={Boolean(fieldErrors.city)}
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                />
              </CmsField>

              <CmsField
                label="Treatment / procedure"
                htmlFor="test-treatment"
                required
                error={fieldErrors.treatmentLabel}
                className="col-span-12 md:col-span-6"
              >
                <CmsInput
                  id="test-treatment"
                  type="text"
                  disabled={!canManage}
                  hasError={Boolean(fieldErrors.treatmentLabel)}
                  value={form.treatmentLabel}
                  onChange={(e) =>
                    setForm({ ...form, treatmentLabel: e.target.value })
                  }
                />
              </CmsField>

              <CmsField
                label="Rating (1–5 stars)"
                htmlFor="test-rating"
                className="col-span-12 md:col-span-6"
              >
                <div className="relative">
                  <CmsSelect
                    id="test-rating"
                    disabled={!canManage}
                    value={form.rating}
                    onChange={(e) =>
                      setForm({ ...form, rating: Number(e.target.value) || 5 })
                    }
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {n} Star{n > 1 ? "s" : ""}
                      </option>
                    ))}
                  </CmsSelect>
                  <Star className="pointer-events-none absolute right-9 top-1/2 h-4 w-4 -translate-y-1/2 fill-[#E36F47] text-[#E36F47]" />
                </div>
              </CmsField>
            </div>
          </CmsCard>

          <CmsCard title="Quote" description="Exact consented patient words.">
            <div className="grid grid-cols-1 gap-x-[24px] gap-y-[20px] md:grid-cols-12">
              <CmsField
                label="Patient quote / story"
                htmlFor="test-quote"
                required
                error={fieldErrors.quote}
                className="col-span-12"
              >
                <CmsTextarea
                  id="test-quote"
                  disabled={!canManage}
                  hasError={Boolean(fieldErrors.quote)}
                  value={form.quote}
                  onChange={(e) => setForm({ ...form, quote: e.target.value })}
                />
              </CmsField>
            </div>
          </CmsCard>

          <CmsCard
            title="Consent & publishing"
            description="Written patient consent verification is required before publishing."
          >
            <div className="grid grid-cols-1 gap-x-[24px] gap-y-[20px] md:grid-cols-12">
              <div className="col-span-12 md:col-span-7">
                <label className="inline-flex h-[44px] w-full cursor-pointer items-center gap-2.5 rounded-[8px] border border-[#DDE3E7] bg-[#F6F8F9] px-3.5 text-[13px] font-semibold text-[#16232B]">
                  <input
                    type="checkbox"
                    disabled={!canManage}
                    checked={form.consentVerified}
                    onChange={(e) => {
                      setForm({ ...form, consentVerified: e.target.checked });
                      if (fieldErrors.consentVerified) {
                        setFieldErrors((p) => ({
                          ...p,
                          consentVerified: undefined,
                        }));
                      }
                    }}
                    className="h-4 w-4 accent-[#0F4C5C]"
                  />
                  <FileCheck2 className="h-4 w-4 shrink-0 text-[#1F8A5B]" />
                  <span>Written patient consent verified</span>
                </label>
                {fieldErrors.consentVerified && (
                  <p className="mt-1.5 text-[12px] font-medium text-[#C53030]">
                    {fieldErrors.consentVerified}
                  </p>
                )}
              </div>

              <CmsField
                label="Consent record reference"
                htmlFor="test-consent-ref"
                className="col-span-12 md:col-span-5"
              >
                <CmsInput
                  id="test-consent-ref"
                  type="text"
                  disabled={!canManage}
                  value={form.consentRef}
                  onChange={(e) =>
                    setForm({ ...form, consentRef: e.target.value })
                  }
                  placeholder="Optional reference ID"
                />
              </CmsField>

              <CmsField
                label="Publish status"
                htmlFor="test-status"
                className="col-span-12 md:col-span-6"
              >
                <CmsSelect
                  id="test-status"
                  disabled={!canManage}
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value as ContentStatus })
                  }
                >
                  <option value={ContentStatus.DRAFT}>Draft (Hidden)</option>
                  <option value={ContentStatus.PUBLISHED}>Published (Live)</option>
                  <option value={ContentStatus.ARCHIVED}>Archived</option>
                </CmsSelect>
              </CmsField>

              <CmsField
                label="Display order"
                htmlFor="test-order"
                className="col-span-12 md:col-span-6"
              >
                <CmsInput
                  id="test-order"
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

      <CmsConfirmDialog
        open={deleteDialogOpen}
        title="Delete testimonial?"
        message={`Are you sure you want to permanently delete the testimonial from "${form.patientName || "this patient"}"?`}
        confirmLabel="Delete testimonial"
        variant="danger"
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteDialogOpen(false)}
      />

      <CmsConfirmDialog
        open={pendingSwitch !== null}
        title="Discard unsaved changes?"
        message="You have unsaved edits in this testimonial. Switching items will discard them."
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
