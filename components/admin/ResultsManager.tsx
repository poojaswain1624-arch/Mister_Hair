"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ContentStatus } from "@prisma/client";
import {
  AlertTriangle,
  FileCheck2,
  Image as ImageIcon,
  Loader2,
  Plus,
  Save,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import { uploadAdminMediaFile } from "@/lib/client-upload";
import { CmsConfirmDialog } from "@/components/admin/ui/CmsConfirmDialog";
import {
  CmsButton,
  CmsCard,
  CmsField,
  CmsInput,
  CmsSelect,
  CmsStatusBadge,
} from "@/components/admin/ui/CmsControls";
import { CmsPageHeader } from "@/components/admin/ui/CmsPageHeader";
import { CmsToast, type CmsToastMessage } from "@/components/admin/ui/CmsToast";

export interface AdminResultRecord {
  id: string;
  code: string;
  procedure: string;
  monthsSinceSurgery: string;
  grafts: string;
  doctorName: string;
  doctorId: string | null;
  serviceId: string | null;
  note: string;
  beforeImageUrl: string;
  afterImageUrl: string;
  beforeAlt: string;
  afterAlt: string;
  consentVerified: boolean;
  consentRef: string | null;
  sortOrder: number;
  status: ContentStatus;
}

interface ResultFormState {
  id: string;
  code: string;
  procedure: string;
  monthsSinceSurgery: string;
  grafts: string;
  doctorName: string;
  doctorId: string;
  serviceId: string;
  note: string;
  beforeImageUrl: string;
  afterImageUrl: string;
  beforeAlt: string;
  afterAlt: string;
  consentVerified: boolean;
  consentRef: string;
  sortOrder: number;
  status: ContentStatus;
}

type FieldErrorMap = Partial<Record<keyof ResultFormState, string>>;

const SECTIONS = [
  { id: "res-details", label: "Case details" },
  { id: "res-photos", label: "Before & After" },
  { id: "res-consent", label: "Consent & Publishing" },
];

function toForm(r: AdminResultRecord): ResultFormState {
  return {
    id: r.id,
    code: r.code,
    procedure: r.procedure,
    monthsSinceSurgery: r.monthsSinceSurgery,
    grafts: r.grafts,
    doctorName: r.doctorName,
    doctorId: r.doctorId ?? "",
    serviceId: r.serviceId ?? "",
    note: r.note,
    beforeImageUrl: r.beforeImageUrl,
    afterImageUrl: r.afterImageUrl,
    beforeAlt: r.beforeAlt,
    afterAlt: r.afterAlt,
    consentVerified: r.consentVerified,
    consentRef: r.consentRef ?? "",
    sortOrder: r.sortOrder,
    status: r.status,
  };
}

function emptyResult(nextOrder: number): ResultFormState {
  const num = String(nextOrder).padStart(2, "0");
  return {
    id: "",
    code: `case-${num}`,
    procedure: "",
    monthsSinceSurgery: "Documented follow-up",
    grafts: "Planned around individual donor density",
    doctorName: "Mister Hair Surgical Team",
    doctorId: "",
    serviceId: "",
    note: "Unedited patient comparison published with written consent.",
    beforeImageUrl: "/assets/real/results-1-before.webp",
    afterImageUrl: "/assets/real/results-1-after.webp",
    beforeAlt: "Patient baseline photograph prior to restoration",
    afterAlt: "Patient follow-up photograph after hair restoration",
    consentVerified: false,
    consentRef: "",
    sortOrder: nextOrder,
    status: ContentStatus.DRAFT,
  };
}

function ComparisonPhotoSlot({
  label,
  url,
  alt,
  disabled,
  urlError,
  altError,
  onChangeUrl,
  onChangeAlt,
}: {
  label: string;
  url: string;
  alt: string;
  disabled: boolean;
  urlError?: string;
  altError?: string;
  onChangeUrl: (next: string) => void;
  onChangeAlt: (next: string) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [err, setErr] = useState("");

  const uploadFile = async (file: File) => {
    setUploading(true);
    setErr("");
    try {
      const asset = await uploadAdminMediaFile({
        file,
        altText: alt,
        folder: "results",
      });
      onChangeUrl(asset.url);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-4 rounded-[10px] border border-[#DDE3E7] bg-[#F6F8F9]/60 p-4">
      <div className="flex items-center justify-between">
        <span className="text-[14px] font-semibold text-[#16232B]">{label}</span>
        {!disabled && (
          <CmsButton
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => ref.current?.click()}
            disabled={uploading}
          >
            {uploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Upload className="h-3.5 w-3.5" />
            )}
            <span>{uploading ? "Uploading..." : "Upload photo"}</span>
          </CmsButton>
        )}
      </div>

      {/* Equal 4:3 preview container on both sides */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={async (e) => {
          e.preventDefault();
          setDragging(false);
          if (disabled || uploading) return;
          const f = e.dataTransfer.files?.[0];
          if (f) await uploadFile(f);
        }}
        className={`relative aspect-[4/3] w-full overflow-hidden rounded-[8px] border bg-white ${
          dragging ? "border-[#0F4C5C] ring-2 ring-[#0F4C5C]/25" : "border-[#DDE3E7]"
        }`}
      >
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={url}
            alt={alt || label}
            className="h-full w-full object-cover object-center"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[#5B6B75]">
            <ImageIcon className="h-6 w-6 opacity-50" />
            <span className="text-[13px]">Drop image here or click Upload</span>
          </div>
        )}
        <input
          ref={ref}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (f) await uploadFile(f);
            e.target.value = "";
          }}
          className="hidden"
        />
      </div>

      {err && (
        <p className="text-[12px] font-medium text-[#C53030]">{err}</p>
      )}

      <CmsField label="Image URL" required error={urlError}>
        <CmsInput
          type="text"
          value={url}
          disabled={disabled}
          hasError={Boolean(urlError)}
          onChange={(e) => onChangeUrl(e.target.value)}
        />
      </CmsField>

      <CmsField label="Alt text" required error={altError}>
        <CmsInput
          type="text"
          value={alt}
          disabled={disabled}
          hasError={Boolean(altError)}
          onChange={(e) => onChangeAlt(e.target.value)}
        />
      </CmsField>
    </div>
  );
}

export function ResultsManager({
  initialResults,
  doctors,
  services,
  canManage,
}: {
  initialResults: AdminResultRecord[];
  doctors: { id: string; name: string }[];
  services: { id: string; title: string }[];
  canManage: boolean;
}) {
  const [results, setResults] = useState<AdminResultRecord[]>(initialResults);
  const initialSnapshot = useMemo(
    () => (initialResults[0] ? toForm(initialResults[0]) : emptyResult(1)),
    [initialResults]
  );
  const [form, setFormState] = useState<ResultFormState>(initialSnapshot);
  const [isDirty, setIsDirty] = useState(false);

  const setForm: React.Dispatch<React.SetStateAction<ResultFormState>> =
    useCallback((action) => {
      setFormState(action);
      setIsDirty(true);
    }, []);
  const [search, setSearch] = useState("");
  const [activeSection, setActiveSection] = useState("res-details");
  const [fieldErrors, setFieldErrors] = useState<FieldErrorMap>({});
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [pendingSwitch, setPendingSwitch] = useState<ResultFormState | null>(null);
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
    if (!q) return results;
    return results.filter(
      (r) =>
        r.code.toLowerCase().includes(q) ||
        r.procedure.toLowerCase().includes(q) ||
        r.doctorName.toLowerCase().includes(q)
    );
  }, [results, search]);

  const applySelection = (nextForm: ResultFormState) => {
    setFormState(nextForm);
    setIsDirty(false);
    setFieldErrors({});
    setServerError("");
  };

  const requestSwitch = (nextForm: ResultFormState) => {
    if (isDirty) {
      setPendingSwitch(nextForm);
      return;
    }
    applySelection(nextForm);
  };

  const validateForm = (): boolean => {
    const errors: FieldErrorMap = {};
    if (form.code.trim().length < 2) errors.code = "Enter unique case code.";
    if (form.procedure.trim().length < 2) errors.procedure = "Enter procedure title.";
    if (!form.beforeImageUrl.trim())
      errors.beforeImageUrl = "Provide Before photograph URL.";
    if (!form.afterImageUrl.trim())
      errors.afterImageUrl = "Provide After photograph URL.";
    if (form.beforeAlt.trim().length < 2)
      errors.beforeAlt = "Enter Before image alt text.";
    if (form.afterAlt.trim().length < 2)
      errors.afterAlt = "Enter After image alt text.";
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
        text: "Please fix highlighted fields before saving.",
      });
      return;
    }

    setSaving(true);
    try {
      const isEdit = Boolean(form.id);
      const res = await fetch("/api/admin/results", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          id: form.id || undefined,
          doctorId: form.doctorId || null,
          serviceId: form.serviceId || null,
          consentRef: form.consentRef || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Failed to save case.";
        setServerError(msg);
        setToast({ id: Date.now(), type: "error", text: msg });
        return;
      }
      const saved: AdminResultRecord = data.result;
      setResults((prev) => {
        const exists = prev.some((item) => item.id === saved.id);
        const next = exists
          ? prev.map((item) => (item.id === saved.id ? saved : item))
          : [...prev, saved];
        return next.sort((a, b) => a.sortOrder - b.sortOrder);
      });
      applySelection(toForm(saved));
      setToast({
        id: Date.now(),
        type: "success",
        text: `Saved case "${saved.code}" (${saved.status.toLowerCase()}).`,
      });
    } catch {
      setServerError("Network error while saving case.");
      setToast({
        id: Date.now(),
        type: "error",
        text: "Network error while saving case.",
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
        `/api/admin/results?id=${encodeURIComponent(form.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Failed to delete case.";
        setServerError(msg);
        setToast({ id: Date.now(), type: "error", text: msg });
        return;
      }
      const deletedCode = form.code;
      const remaining = results.filter((r) => r.id !== form.id);
      setResults(remaining);
      applySelection(remaining[0] ? toForm(remaining[0]) : emptyResult(1));
      setDeleteDialogOpen(false);
      setToast({
        id: Date.now(),
        type: "success",
        text: `Deleted case "${deletedCode}".`,
      });
    } catch {
      setToast({
        id: Date.now(),
        type: "error",
        text: "Network error while deleting case.",
      });
    } finally {
      setDeleting(false);
    }
  };

  const jumpTo = (id: string) => {
    setActiveSection(id);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      <CmsPageHeader
        eyebrow="Clinical outcomes CMS"
        title="Before & after gallery"
        description="Manage unedited patient comparisons shown on /results and the homepage. Written patient consent is enforced before publishing."
        actions={
          canManage && (
            <CmsButton
              type="button"
              variant="primary"
              onClick={() => requestSwitch(emptyResult(results.length + 1))}
            >
              <Plus className="h-4 w-4" />
              <span>Add case</span>
            </CmsButton>
          )
        }
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        <aside className="flex flex-col rounded-[12px] border border-[#DDE3E7] bg-white lg:sticky lg:top-[32px] lg:h-[calc(100vh-64px)]">
          <div className="space-y-3 border-b border-[#DDE3E7] p-4">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold text-[#16232B]">
                Patient cases ({results.length})
              </span>
              {canManage && (
                <CmsButton
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => requestSwitch(emptyResult(results.length + 1))}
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
                placeholder="Filter cases..."
                className="h-[40px] w-full rounded-[8px] border border-[#DDE3E7] bg-[#F6F8F9] pl-9 pr-3 text-[13px] text-[#16232B] placeholder:text-[#5B6B75] focus:border-[#0F4C5C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/20"
              />
            </div>
          </div>

          <div className="flex-1 space-y-1.5 overflow-y-auto p-3 max-h-[340px] lg:max-h-none">
            {filtered.map((r) => {
              const active = form.id === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => requestSwitch(toForm(r))}
                  className={`w-full rounded-[8px] border p-3 text-left transition-colors ${
                    active
                      ? "border-[#0F4C5C] bg-[#0F4C5C]/6"
                      : "border-transparent bg-white hover:border-[#DDE3E7] hover:bg-[#F6F8F9]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-semibold text-[#0F4C5C]">
                      {r.code}
                    </span>
                    <CmsStatusBadge status={r.status} />
                  </div>
                  <p className="mt-1 truncate text-[14px] font-semibold text-[#16232B]">
                    {r.procedure}
                  </p>
                  <p className="mt-0.5 text-[12px] text-[#5B6B75]">
                    {r.consentVerified ? "Consent verified" : "Consent pending"}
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
                  {form.procedure || form.code || "New result case"}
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
                    <span>{saving ? "Saving..." : "Save case"}</span>
                  </CmsButton>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto border-t border-[#DDE3E7] px-5 py-2 sm:px-6">
              {SECTIONS.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => jumpTo(sec.id)}
                  className={`shrink-0 rounded-[6px] px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                    activeSection === sec.id
                      ? "bg-[#0F4C5C] text-white"
                      : "text-[#5B6B75] hover:bg-[#F6F8F9] hover:text-[#16232B]"
                  }`}
                >
                  {sec.label}
                </button>
              ))}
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
            id="res-details"
            title="Case details"
            description="Procedure label, follow-up timeline, graft planning note, and clinical links."
          >
            <div className="grid grid-cols-1 gap-x-[24px] gap-y-[20px] md:grid-cols-12">
              <CmsField
                label="Case code"
                htmlFor="res-code"
                required
                error={fieldErrors.code}
                className="col-span-12 md:col-span-4"
              >
                <CmsInput
                  id="res-code"
                  type="text"
                  disabled={!canManage}
                  hasError={Boolean(fieldErrors.code)}
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                />
              </CmsField>

              <CmsField
                label="Procedure title"
                htmlFor="res-procedure"
                required
                error={fieldErrors.procedure}
                className="col-span-12 md:col-span-8"
              >
                <CmsInput
                  id="res-procedure"
                  type="text"
                  disabled={!canManage}
                  hasError={Boolean(fieldErrors.procedure)}
                  value={form.procedure}
                  onChange={(e) =>
                    setForm({ ...form, procedure: e.target.value })
                  }
                />
              </CmsField>

              <CmsField
                label="Follow-up timeline"
                htmlFor="res-months"
                className="col-span-12 md:col-span-6"
              >
                <CmsInput
                  id="res-months"
                  type="text"
                  disabled={!canManage}
                  value={form.monthsSinceSurgery}
                  onChange={(e) =>
                    setForm({ ...form, monthsSinceSurgery: e.target.value })
                  }
                />
              </CmsField>

              <CmsField
                label="Grafts / protocol plan"
                htmlFor="res-grafts"
                className="col-span-12 md:col-span-6"
              >
                <CmsInput
                  id="res-grafts"
                  type="text"
                  disabled={!canManage}
                  value={form.grafts}
                  onChange={(e) => setForm({ ...form, grafts: e.target.value })}
                />
              </CmsField>

              <CmsField
                label="Lead doctor display label"
                htmlFor="res-doc-name"
                className="col-span-12 md:col-span-4"
              >
                <CmsInput
                  id="res-doc-name"
                  type="text"
                  disabled={!canManage}
                  value={form.doctorName}
                  onChange={(e) =>
                    setForm({ ...form, doctorName: e.target.value })
                  }
                />
              </CmsField>

              <CmsField
                label="Linked surgeon"
                htmlFor="res-doctor-id"
                className="col-span-12 md:col-span-4"
              >
                <CmsSelect
                  id="res-doctor-id"
                  disabled={!canManage}
                  value={form.doctorId}
                  onChange={(e) => setForm({ ...form, doctorId: e.target.value })}
                >
                  <option value="">None linked</option>
                  {doctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </CmsSelect>
              </CmsField>

              <CmsField
                label="Linked treatment"
                htmlFor="res-service-id"
                className="col-span-12 md:col-span-4"
              >
                <CmsSelect
                  id="res-service-id"
                  disabled={!canManage}
                  value={form.serviceId}
                  onChange={(e) =>
                    setForm({ ...form, serviceId: e.target.value })
                  }
                >
                  <option value="">None linked</option>
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </CmsSelect>
              </CmsField>

              <CmsField
                label="Clinical note & disclaimer"
                htmlFor="res-note"
                className="col-span-12"
              >
                <CmsInput
                  id="res-note"
                  type="text"
                  disabled={!canManage}
                  value={form.note}
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
                />
              </CmsField>
            </div>
          </CmsCard>

          {/* Before & After side-by-side at equal size and ratio */}
          <CmsCard
            id="res-photos"
            title="Before & After comparison"
            description="Both baseline and follow-up photographs are displayed side by side at an equal 4:3 ratio."
          >
            <div className="grid grid-cols-1 gap-[24px] md:grid-cols-2">
              <ComparisonPhotoSlot
                label="Before photograph"
                url={form.beforeImageUrl}
                alt={form.beforeAlt}
                disabled={!canManage}
                urlError={fieldErrors.beforeImageUrl}
                altError={fieldErrors.beforeAlt}
                onChangeUrl={(url) =>
                  setForm((f) => ({ ...f, beforeImageUrl: url }))
                }
                onChangeAlt={(alt) => setForm((f) => ({ ...f, beforeAlt: alt }))}
              />
              <ComparisonPhotoSlot
                label="After photograph"
                url={form.afterImageUrl}
                alt={form.afterAlt}
                disabled={!canManage}
                urlError={fieldErrors.afterImageUrl}
                altError={fieldErrors.afterAlt}
                onChangeUrl={(url) =>
                  setForm((f) => ({ ...f, afterImageUrl: url }))
                }
                onChangeAlt={(alt) => setForm((f) => ({ ...f, afterAlt: alt }))}
              />
            </div>
          </CmsCard>

          <CmsCard
            id="res-consent"
            title="Consent & publishing"
            description="Patient written consent verification is enforced before any comparison can go live."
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
                  <span>Written patient consent signed &amp; unedited photo</span>
                </label>
                {fieldErrors.consentVerified && (
                  <p className="mt-1.5 text-[12px] font-medium text-[#C53030]">
                    {fieldErrors.consentVerified}
                  </p>
                )}
              </div>

              <CmsField
                label="Consent record reference"
                htmlFor="res-consent-ref"
                className="col-span-12 md:col-span-5"
              >
                <CmsInput
                  id="res-consent-ref"
                  type="text"
                  disabled={!canManage}
                  value={form.consentRef}
                  onChange={(e) =>
                    setForm({ ...form, consentRef: e.target.value })
                  }
                  placeholder="Optional form ID"
                />
              </CmsField>

              <CmsField
                label="Publish status"
                htmlFor="res-status"
                className="col-span-12 md:col-span-6"
              >
                <CmsSelect
                  id="res-status"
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
                htmlFor="res-order"
                className="col-span-12 md:col-span-6"
              >
                <CmsInput
                  id="res-order"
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
        title="Delete result case?"
        message={`Are you sure you want to permanently delete "${form.code || "this case"}"?`}
        confirmLabel="Delete case"
        variant="danger"
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteDialogOpen(false)}
      />

      <CmsConfirmDialog
        open={pendingSwitch !== null}
        title="Discard unsaved changes?"
        message="You have unsaved edits in this case. Switching cases will discard them."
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
