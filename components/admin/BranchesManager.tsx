"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ContentStatus } from "@prisma/client";
import {
  AlertTriangle,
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
import { CmsImageUploader } from "@/components/admin/ui/CmsImageUploader";
import { CmsPageHeader } from "@/components/admin/ui/CmsPageHeader";
import { CmsToast, type CmsToastMessage } from "@/components/admin/ui/CmsToast";

export interface AdminBranchRecord {
  id: string;
  slug: string;
  name: string;
  city: string;
  state: string;
  country: string;
  isFlagship: boolean;
  address: string;
  phone: string;
  email: string | null;
  directionsUrl: string;
  hours: string;
  suites: string;
  imageUrl: string;
  imageAlt: string;
  isRealPhoto: boolean;
  sortOrder: number;
  status: ContentStatus;
}

type FieldErrorMap = Partial<Record<keyof AdminBranchRecord, string>>;

const SECTIONS = [
  { id: "br-basic", label: "Basic info" },
  { id: "br-location", label: "Location & hours" },
  { id: "br-image", label: "Image" },
  { id: "br-publishing", label: "Publishing" },
];

function emptyBranch(nextOrder: number): AdminBranchRecord {
  return {
    id: "",
    slug: "",
    name: "",
    city: "Bengaluru, Karnataka",
    state: "Karnataka",
    country: "India",
    isFlagship: false,
    address: "Address confirmed on request",
    phone: "+91 73386 71338",
    email: "reachus@misterhair.in",
    directionsUrl: "https://maps.google.com/?q=Mister+Hair+Clinic",
    hours: "Mon–Sun · 10:00 AM – 8:00 PM",
    suites: "Consultation, trichoscopy & hair restoration care",
    imageUrl: "/assets/clinics-01.webp",
    imageAlt: "Mister Hair Clinic interior",
    isRealPhoto: false,
    sortOrder: nextOrder,
    status: ContentStatus.PUBLISHED,
  };
}

export function BranchesManager({
  initialBranches,
  canManage,
}: {
  initialBranches: AdminBranchRecord[];
  canManage: boolean;
}) {
  const [branches, setBranches] = useState<AdminBranchRecord[]>(initialBranches);
  const initialSnapshot = useMemo(
    () => (initialBranches[0] ? { ...initialBranches[0] } : emptyBranch(1)),
    [initialBranches]
  );
  const [form, setFormState] = useState<AdminBranchRecord>(initialSnapshot);
  const [isDirty, setIsDirty] = useState(false);

  const setForm: React.Dispatch<React.SetStateAction<AdminBranchRecord>> =
    useCallback((action) => {
      setFormState(action);
      setIsDirty(true);
    }, []);
  const [search, setSearch] = useState("");
  const [activeSection, setActiveSection] = useState("br-basic");
  const [fieldErrors, setFieldErrors] = useState<FieldErrorMap>({});
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [pendingSwitch, setPendingSwitch] = useState<AdminBranchRecord | null>(
    null
  );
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
    if (!q) return branches;
    return branches.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.city.toLowerCase().includes(q) ||
        b.address.toLowerCase().includes(q)
    );
  }, [branches, search]);

  const applySelection = (nextForm: AdminBranchRecord) => {
    setFormState({ ...nextForm });
    setIsDirty(false);
    setFieldErrors({});
    setServerError("");
  };

  const requestSwitch = (nextForm: AdminBranchRecord) => {
    if (isDirty) {
      setPendingSwitch(nextForm);
      return;
    }
    applySelection(nextForm);
  };

  const validateForm = (): boolean => {
    const errors: FieldErrorMap = {};
    if (form.name.trim().length < 2) errors.name = "Enter branch display name.";
    if (form.city.trim().length < 2) errors.city = "Enter city label.";
    if (form.state.trim().length < 2) errors.state = "Enter state.";
    if (form.phone.trim().length < 6) errors.phone = "Enter clinic phone number.";
    if (form.hours.trim().length < 2) errors.hours = "Enter operating hours.";
    if (form.address.trim().length < 4) errors.address = "Enter branch address.";
    if (form.suites.trim().length < 2)
      errors.suites = "Enter suites and facilities summary.";
    if (form.directionsUrl.trim().length < 4)
      errors.directionsUrl = "Enter Google Maps URL.";
    if (!form.imageUrl.trim()) errors.imageUrl = "Provide or upload branch photo.";
    if (form.imageAlt.trim().length < 2)
      errors.imageAlt = "Enter descriptive alt text.";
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
      const res = await fetch("/api/admin/branches", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          id: form.id || undefined,
          slug: form.slug || undefined,
          email: form.email || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Failed to save branch.";
        setServerError(msg);
        setToast({ id: Date.now(), type: "error", text: msg });
        return;
      }
      const saved: AdminBranchRecord = data.branch;
      setBranches((prev) => {
        const exists = prev.some((item) => item.id === saved.id);
        const next = exists
          ? prev.map((item) => (item.id === saved.id ? saved : item))
          : [...prev, saved];
        return next.sort(
          (a, b) =>
            Number(b.isFlagship) - Number(a.isFlagship) ||
            a.sortOrder - b.sortOrder
        );
      });
      applySelection(saved);
      setToast({
        id: Date.now(),
        type: "success",
        text: `Saved "${saved.name}" (${saved.status.toLowerCase()}).`,
      });
    } catch {
      setServerError("Network error while saving branch.");
      setToast({
        id: Date.now(),
        type: "error",
        text: "Network error while saving branch.",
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
        `/api/admin/branches?id=${encodeURIComponent(form.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Failed to delete branch.";
        setServerError(msg);
        setToast({ id: Date.now(), type: "error", text: msg });
        return;
      }
      const deletedName = form.name;
      const remaining = branches.filter((b) => b.id !== form.id);
      setBranches(remaining);
      applySelection(remaining[0] ?? emptyBranch(1));
      setDeleteDialogOpen(false);
      setToast({
        id: Date.now(),
        type: "success",
        text: `Deleted branch "${deletedName}".`,
      });
    } catch {
      setToast({
        id: Date.now(),
        type: "error",
        text: "Network error while deleting branch.",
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
        eyebrow="Clinic directory CMS"
        title="Clinic branches & locations"
        description="Update branch addresses, phone numbers, hours, Google Maps links, suites, and flagship photographs shown on /clinics."
        actions={
          canManage && (
            <CmsButton
              type="button"
              variant="primary"
              onClick={() => requestSwitch(emptyBranch(branches.length + 1))}
            >
              <Plus className="h-4 w-4" />
              <span>Add branch</span>
            </CmsButton>
          )
        }
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        <aside className="flex flex-col rounded-[12px] border border-[#DDE3E7] bg-white lg:sticky lg:top-[32px] lg:h-[calc(100vh-64px)]">
          <div className="space-y-3 border-b border-[#DDE3E7] p-4">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold text-[#16232B]">
                Branches ({branches.length})
              </span>
              {canManage && (
                <CmsButton
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => requestSwitch(emptyBranch(branches.length + 1))}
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
                placeholder="Filter branches..."
                className="h-[40px] w-full rounded-[8px] border border-[#DDE3E7] bg-[#F6F8F9] pl-9 pr-3 text-[13px] text-[#16232B] placeholder:text-[#5B6B75] focus:border-[#0F4C5C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/20"
              />
            </div>
          </div>

          <div className="flex-1 space-y-1.5 overflow-y-auto p-3 max-h-[340px] lg:max-h-none">
            {filtered.map((b) => {
              const active = form.id === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => requestSwitch(b)}
                  className={`w-full rounded-[8px] border p-3 text-left transition-colors ${
                    active
                      ? "border-[#0F4C5C] bg-[#0F4C5C]/6"
                      : "border-transparent bg-white hover:border-[#DDE3E7] hover:bg-[#F6F8F9]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[12px] font-semibold text-[#0F4C5C]">
                      {b.city}
                    </span>
                    <CmsStatusBadge status={b.status} />
                  </div>
                  <p className="mt-1 truncate text-[14px] font-semibold text-[#16232B]">
                    {b.name}
                  </p>
                  {b.isFlagship && (
                    <p className="mt-0.5 inline-flex items-center gap-1 text-[12px] font-medium text-[#E36F47]">
                      <Star className="h-3 w-3 fill-[#E36F47]" />
                      <span>Flagship centre</span>
                    </p>
                  )}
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
                  {form.name || "New clinic branch"}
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
                    <span>{saving ? "Saving..." : "Save branch"}</span>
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
            id="br-basic"
            title="Basic info"
            description="Clinic display name, slug, city, and state."
          >
            <div className="grid grid-cols-1 gap-x-[24px] gap-y-[20px] md:grid-cols-12">
              <CmsField
                label="Branch display name"
                htmlFor="br-name"
                required
                error={fieldErrors.name}
                className="col-span-12 md:col-span-7"
              >
                <CmsInput
                  id="br-name"
                  type="text"
                  disabled={!canManage}
                  hasError={Boolean(fieldErrors.name)}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </CmsField>

              <CmsField
                label="URL slug"
                htmlFor="br-slug"
                hint="Auto-generated if left blank."
                className="col-span-12 md:col-span-5"
              >
                <CmsInput
                  id="br-slug"
                  type="text"
                  disabled={!canManage}
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  placeholder="sadashivanagar"
                />
              </CmsField>

              <CmsField
                label="City label"
                htmlFor="br-city"
                required
                error={fieldErrors.city}
                className="col-span-12 md:col-span-6"
              >
                <CmsInput
                  id="br-city"
                  type="text"
                  disabled={!canManage}
                  hasError={Boolean(fieldErrors.city)}
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                />
              </CmsField>

              <CmsField
                label="State"
                htmlFor="br-state"
                required
                error={fieldErrors.state}
                className="col-span-12 md:col-span-6"
              >
                <CmsInput
                  id="br-state"
                  type="text"
                  disabled={!canManage}
                  hasError={Boolean(fieldErrors.state)}
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                />
              </CmsField>
            </div>
          </CmsCard>

          <CmsCard
            id="br-location"
            title="Location & hours"
            description="Full street address, contact phone, hours, suites, and map directions link."
          >
            <div className="grid grid-cols-1 gap-x-[24px] gap-y-[20px] md:grid-cols-12">
              <CmsField
                label="Phone"
                htmlFor="br-phone"
                required
                error={fieldErrors.phone}
                className="col-span-12 md:col-span-6"
              >
                <CmsInput
                  id="br-phone"
                  type="text"
                  disabled={!canManage}
                  hasError={Boolean(fieldErrors.phone)}
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </CmsField>

              <CmsField
                label="Operating hours"
                htmlFor="br-hours"
                required
                error={fieldErrors.hours}
                className="col-span-12 md:col-span-6"
              >
                <CmsInput
                  id="br-hours"
                  type="text"
                  disabled={!canManage}
                  hasError={Boolean(fieldErrors.hours)}
                  value={form.hours}
                  onChange={(e) => setForm({ ...form, hours: e.target.value })}
                />
              </CmsField>

              <CmsField
                label="Street address"
                htmlFor="br-address"
                required
                error={fieldErrors.address}
                className="col-span-12"
              >
                <CmsTextarea
                  id="br-address"
                  disabled={!canManage}
                  hasError={Boolean(fieldErrors.address)}
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </CmsField>

              <CmsField
                label="Suites & facilities summary"
                htmlFor="br-suites"
                required
                error={fieldErrors.suites}
                className="col-span-12"
              >
                <CmsInput
                  id="br-suites"
                  type="text"
                  disabled={!canManage}
                  hasError={Boolean(fieldErrors.suites)}
                  value={form.suites}
                  onChange={(e) => setForm({ ...form, suites: e.target.value })}
                />
              </CmsField>

              <CmsField
                label="Google Maps directions URL"
                htmlFor="br-directions"
                required
                error={fieldErrors.directionsUrl}
                className="col-span-12"
              >
                <CmsInput
                  id="br-directions"
                  type="url"
                  disabled={!canManage}
                  hasError={Boolean(fieldErrors.directionsUrl)}
                  value={form.directionsUrl}
                  onChange={(e) =>
                    setForm({ ...form, directionsUrl: e.target.value })
                  }
                />
              </CmsField>
            </div>
          </CmsCard>

          <CmsCard
            id="br-image"
            title="Image"
            description="16:9 photograph preview for clinic cards and /clinics directory."
          >
            <div className="space-y-4">
              <CmsImageUploader
                label="Branch photograph"
                imageUrl={form.imageUrl}
                imageAlt={form.imageAlt}
                folder="branches"
                ratio="16:9"
                disabled={!canManage}
                urlError={fieldErrors.imageUrl}
                altError={fieldErrors.imageAlt}
                onChangeUrl={(url) => setForm((f) => ({ ...f, imageUrl: url }))}
                onChangeAlt={(alt) => setForm((f) => ({ ...f, imageAlt: alt }))}
              />

              <label className="inline-flex cursor-pointer items-center gap-2.5 text-[13px] font-medium text-[#16232B]">
                <input
                  type="checkbox"
                  disabled={!canManage}
                  checked={form.isRealPhoto}
                  onChange={(e) =>
                    setForm({ ...form, isRealPhoto: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#0F4C5C]"
                />
                <span>Verified on-site clinic photograph (uncheck for illustrative interior)</span>
              </label>
            </div>
          </CmsCard>

          <CmsCard
            id="br-publishing"
            title="Publishing"
            description="Control visibility, display order, and flagship badge."
          >
            <div className="grid grid-cols-1 gap-x-[24px] gap-y-[20px] md:grid-cols-12">
              <CmsField
                label="Publish status"
                htmlFor="br-status"
                className="col-span-12 md:col-span-6"
              >
                <CmsSelect
                  id="br-status"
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
                htmlFor="br-order"
                className="col-span-12 md:col-span-6"
              >
                <CmsInput
                  id="br-order"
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

              <div className="col-span-12">
                <label className="inline-flex cursor-pointer items-center gap-2.5 text-[13px] font-semibold text-[#16232B]">
                  <input
                    type="checkbox"
                    disabled={!canManage}
                    checked={form.isFlagship}
                    onChange={(e) =>
                      setForm({ ...form, isFlagship: e.target.checked })
                    }
                    className="h-4 w-4 accent-[#0F4C5C]"
                  />
                  <span>Show Flagship centre badge</span>
                </label>
              </div>
            </div>
          </CmsCard>
        </form>
      </div>

      <CmsConfirmDialog
        open={deleteDialogOpen}
        title="Delete clinic branch?"
        message={`Are you sure you want to permanently delete "${form.name || "this branch"}"?`}
        confirmLabel="Delete branch"
        variant="danger"
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteDialogOpen(false)}
      />

      <CmsConfirmDialog
        open={pendingSwitch !== null}
        title="Discard unsaved changes?"
        message="You have unsaved edits in the current branch form. Switching branches will discard them."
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
