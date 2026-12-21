"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ContentStatus } from "@prisma/client";
import {
  AlertTriangle,
  Loader2,
  Plus,
  Save,
  Search,
  ShieldCheck,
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
import { CmsSearchableMultiSelect } from "@/components/admin/ui/CmsSearchableMultiSelect";
import { CmsToast, type CmsToastMessage } from "@/components/admin/ui/CmsToast";

export interface AdminDoctorRecord {
  id: string;
  slug: string;
  name: string;
  displayName: string | null;
  role: string;
  qualification: string;
  registrationNumber: string;
  yearsExperience: string;
  primaryClinicLabel: string;
  focus: string;
  bio: string;
  imageUrl: string;
  imageAlt: string;
  credentialsVerified: boolean;
  sortOrder: number;
  status: ContentStatus;
  branches: { branch: { id: string; name: string } }[];
  services: { service: { id: string; title: string } }[];
}

interface DoctorFormState {
  id: string;
  slug: string;
  name: string;
  displayName: string;
  role: string;
  qualification: string;
  registrationNumber: string;
  yearsExperience: string;
  primaryClinicLabel: string;
  focus: string;
  bio: string;
  imageUrl: string;
  imageAlt: string;
  credentialsVerified: boolean;
  sortOrder: number;
  status: ContentStatus;
  branchIds: string[];
  serviceIds: string[];
}

type FieldErrorMap = Partial<Record<keyof DoctorFormState, string>>;

const SECTIONS = [
  { id: "doc-basic", label: "Basic info" },
  { id: "doc-credentials", label: "Credentials" },
  { id: "doc-assignments", label: "Assignments" },
  { id: "doc-portrait", label: "Portrait" },
  { id: "doc-publishing", label: "Publishing" },
];

function toForm(d: AdminDoctorRecord): DoctorFormState {
  return {
    id: d.id,
    slug: d.slug,
    name: d.name,
    displayName: d.displayName ?? d.name,
    role: d.role,
    qualification: d.qualification,
    registrationNumber: d.registrationNumber,
    yearsExperience: d.yearsExperience,
    primaryClinicLabel: d.primaryClinicLabel,
    focus: d.focus,
    bio: d.bio,
    imageUrl: d.imageUrl,
    imageAlt: d.imageAlt,
    credentialsVerified: d.credentialsVerified,
    sortOrder: d.sortOrder,
    status: d.status,
    branchIds: d.branches.map((b) => b.branch.id),
    serviceIds: d.services.map((s) => s.service.id),
  };
}

function emptyDoctor(nextOrder: number): DoctorFormState {
  return {
    id: "",
    slug: "",
    name: "",
    displayName: "",
    role: "Surgeon",
    qualification: "Confirmed at consultation",
    registrationNumber: "Confirmed at consultation",
    yearsExperience: "Confirmed at consultation",
    primaryClinicLabel: "Sadashivanagar Flagship, Bengaluru",
    focus: "",
    bio: "Procedures are planned and performed by registered doctors with training in hair restoration.",
    imageUrl: "/assets/real/doctor-1.webp",
    imageAlt: "Surgeon portrait at Mister Hair Clinic",
    credentialsVerified: false,
    sortOrder: nextOrder,
    status: ContentStatus.DRAFT,
    branchIds: [],
    serviceIds: [],
  };
}

export function DoctorsManager({
  initialDoctors,
  allBranches,
  allServices,
  canManage,
}: {
  initialDoctors: AdminDoctorRecord[];
  allBranches: { id: string; name: string }[];
  allServices: { id: string; title: string }[];
  canManage: boolean;
}) {
  const [doctors, setDoctors] = useState<AdminDoctorRecord[]>(initialDoctors);
  const initialSnapshot = useMemo(
    () => (initialDoctors[0] ? toForm(initialDoctors[0]) : emptyDoctor(1)),
    [initialDoctors]
  );
  const [form, setFormState] = useState<DoctorFormState>(initialSnapshot);
  const [isDirty, setIsDirty] = useState(false);

  const setForm: React.Dispatch<React.SetStateAction<DoctorFormState>> =
    useCallback((action) => {
      setFormState(action);
      setIsDirty(true);
    }, []);
  const [search, setSearch] = useState("");
  const [activeSection, setActiveSection] = useState("doc-basic");
  const [fieldErrors, setFieldErrors] = useState<FieldErrorMap>({});
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [pendingSwitch, setPendingSwitch] = useState<DoctorFormState | null>(null);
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

  const filteredDoctors = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return doctors;
    return doctors.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.role.toLowerCase().includes(q) ||
        d.primaryClinicLabel.toLowerCase().includes(q)
    );
  }, [doctors, search]);

  const applySelection = (nextForm: DoctorFormState) => {
    setFormState(nextForm);
    setIsDirty(false);
    setFieldErrors({});
    setServerError("");
  };

  const requestSwitch = (nextForm: DoctorFormState) => {
    if (isDirty) {
      setPendingSwitch(nextForm);
      return;
    }
    applySelection(nextForm);
  };

  const validateForm = (): boolean => {
    const errors: FieldErrorMap = {};
    if (form.name.trim().length < 2) errors.name = "Enter doctor full name.";
    if (form.role.trim().length < 2) errors.role = "Enter role or specialty.";
    if (form.qualification.trim().length < 2)
      errors.qualification = "Enter qualification details.";
    if (form.registrationNumber.trim().length < 2)
      errors.registrationNumber = "Enter registration number or consultation note.";
    if (form.yearsExperience.trim().length < 1)
      errors.yearsExperience = "Enter experience label.";
    if (form.primaryClinicLabel.trim().length < 2)
      errors.primaryClinicLabel = "Enter primary clinic label.";
    if (form.focus.trim().length < 2) errors.focus = "Enter clinical focus.";
    if (form.bio.trim().length < 4) errors.bio = "Enter clinical bio.";
    if (!form.imageUrl.trim()) errors.imageUrl = "Provide or upload portrait URL.";
    if (form.imageAlt.trim().length < 2) errors.imageAlt = "Enter portrait alt text.";
    if (form.status === ContentStatus.PUBLISHED && !form.credentialsVerified) {
      errors.credentialsVerified =
        "Verify credentials before publishing this doctor profile.";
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
        text: "Please resolve the highlighted fields before saving.",
      });
      return;
    }

    setSaving(true);
    try {
      const isEdit = Boolean(form.id);
      const res = await fetch("/api/admin/doctors", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          id: form.id || undefined,
          slug: form.slug || undefined,
          displayName: form.displayName || form.name,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Failed to save doctor.";
        setServerError(msg);
        setToast({ id: Date.now(), type: "error", text: msg });
        return;
      }
      const saved: AdminDoctorRecord = data.doctor;
      setDoctors((prev) => {
        const exists = prev.some((d) => d.id === saved.id);
        const next = exists
          ? prev.map((d) => (d.id === saved.id ? saved : d))
          : [...prev, saved];
        return next.sort((a, b) => a.sortOrder - b.sortOrder);
      });
      applySelection(toForm(saved));
      setToast({
        id: Date.now(),
        type: "success",
        text: `Saved "${saved.name}" (${saved.status.toLowerCase()}). Live pages updated.`,
      });
    } catch {
      setServerError("Network error while saving doctor.");
      setToast({
        id: Date.now(),
        type: "error",
        text: "Network error while saving doctor.",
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
        `/api/admin/doctors?id=${encodeURIComponent(form.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Failed to delete doctor.";
        setServerError(msg);
        setToast({ id: Date.now(), type: "error", text: msg });
        return;
      }
      const deletedName = form.name;
      const remaining = doctors.filter((d) => d.id !== form.id);
      setDoctors(remaining);
      applySelection(remaining[0] ? toForm(remaining[0]) : emptyDoctor(1));
      setDeleteDialogOpen(false);
      setToast({
        id: Date.now(),
        type: "success",
        text: `Deleted doctor "${deletedName}".`,
      });
    } catch {
      setToast({
        id: Date.now(),
        type: "error",
        text: "Network error while deleting doctor.",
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
        eyebrow="Medical team CMS"
        title="Doctors & surgical team"
        description="Manage surgeon portraits, qualifications, medical registration numbers, branch placements, and verification status shown on /doctors."
        actions={
          canManage && (
            <CmsButton
              type="button"
              variant="primary"
              onClick={() => requestSwitch(emptyDoctor(doctors.length + 1))}
            >
              <Plus className="h-4 w-4" />
              <span>Add doctor</span>
            </CmsButton>
          )
        }
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        <aside className="flex flex-col rounded-[12px] border border-[#DDE3E7] bg-white lg:sticky lg:top-[32px] lg:h-[calc(100vh-64px)]">
          <div className="space-y-3 border-b border-[#DDE3E7] p-4">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold text-[#16232B]">
                Doctors ({doctors.length})
              </span>
              {canManage && (
                <CmsButton
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => requestSwitch(emptyDoctor(doctors.length + 1))}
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
                placeholder="Filter doctors..."
                className="h-[40px] w-full rounded-[8px] border border-[#DDE3E7] bg-[#F6F8F9] pl-9 pr-3 text-[13px] text-[#16232B] placeholder:text-[#5B6B75] focus:border-[#0F4C5C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/20"
              />
            </div>
          </div>

          <div className="flex-1 space-y-1.5 overflow-y-auto p-3 max-h-[340px] lg:max-h-none">
            {filteredDoctors.map((d) => {
              const active = form.id === d.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => requestSwitch(toForm(d))}
                  className={`w-full rounded-[8px] border p-3 text-left transition-colors ${
                    active
                      ? "border-[#0F4C5C] bg-[#0F4C5C]/6"
                      : "border-transparent bg-white hover:border-[#DDE3E7] hover:bg-[#F6F8F9]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[12px] font-semibold text-[#0F4C5C]">
                      {d.role}
                    </span>
                    <CmsStatusBadge status={d.status} />
                  </div>
                  <p className="mt-1 truncate text-[14px] font-semibold text-[#16232B]">
                    {d.name}
                  </p>
                  <p className="mt-0.5 text-[12px] text-[#5B6B75]">
                    {d.credentialsVerified
                      ? "Credentials verified"
                      : "Verification pending"}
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
                  {form.name || "New doctor profile"}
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
                    <span>{saving ? "Saving..." : "Save doctor"}</span>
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
            id="doc-basic"
            title="Basic info"
            description="Surgeon display name, role title, clinical focus, and bio."
          >
            <div className="grid grid-cols-1 gap-x-[24px] gap-y-[20px] md:grid-cols-12">
              <CmsField
                label="Full name"
                htmlFor="doc-name"
                required
                error={fieldErrors.name}
                className="col-span-12 md:col-span-6"
              >
                <CmsInput
                  id="doc-name"
                  type="text"
                  disabled={!canManage}
                  hasError={Boolean(fieldErrors.name)}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Dr. Saranya Thulasidoss"
                />
              </CmsField>

              <CmsField
                label="Role / specialty"
                htmlFor="doc-role"
                required
                error={fieldErrors.role}
                className="col-span-12 md:col-span-6"
              >
                <CmsInput
                  id="doc-role"
                  type="text"
                  disabled={!canManage}
                  hasError={Boolean(fieldErrors.role)}
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  placeholder="Plastic Surgeon"
                />
              </CmsField>

              <CmsField
                label="Primary clinic label"
                htmlFor="doc-clinic-label"
                required
                error={fieldErrors.primaryClinicLabel}
                className="col-span-12 md:col-span-6"
              >
                <CmsInput
                  id="doc-clinic-label"
                  type="text"
                  disabled={!canManage}
                  hasError={Boolean(fieldErrors.primaryClinicLabel)}
                  value={form.primaryClinicLabel}
                  onChange={(e) =>
                    setForm({ ...form, primaryClinicLabel: e.target.value })
                  }
                />
              </CmsField>

              <CmsField
                label="URL slug"
                htmlFor="doc-slug"
                hint="Auto-generated from name if left blank."
                className="col-span-12 md:col-span-6"
              >
                <CmsInput
                  id="doc-slug"
                  type="text"
                  disabled={!canManage}
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  placeholder="dr-saranya-thulasidoss"
                />
              </CmsField>

              <CmsField
                label="Clinical focus"
                htmlFor="doc-focus"
                required
                error={fieldErrors.focus}
                className="col-span-12"
              >
                <CmsInput
                  id="doc-focus"
                  type="text"
                  disabled={!canManage}
                  hasError={Boolean(fieldErrors.focus)}
                  value={form.focus}
                  onChange={(e) => setForm({ ...form, focus: e.target.value })}
                />
              </CmsField>

              <CmsField
                label="Clinical bio"
                htmlFor="doc-bio"
                required
                error={fieldErrors.bio}
                className="col-span-12"
              >
                <CmsTextarea
                  id="doc-bio"
                  disabled={!canManage}
                  hasError={Boolean(fieldErrors.bio)}
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                />
              </CmsField>
            </div>
          </CmsCard>

          <CmsCard
            id="doc-credentials"
            title="Credentials"
            description="Qualifications, medical registration, and experience verification."
          >
            <div className="grid grid-cols-1 gap-x-[24px] gap-y-[20px] md:grid-cols-12">
              <CmsField
                label="Qualification"
                htmlFor="doc-qualification"
                required
                error={fieldErrors.qualification}
                className="col-span-12 md:col-span-4"
              >
                <CmsInput
                  id="doc-qualification"
                  type="text"
                  disabled={!canManage}
                  hasError={Boolean(fieldErrors.qualification)}
                  value={form.qualification}
                  onChange={(e) =>
                    setForm({ ...form, qualification: e.target.value })
                  }
                />
              </CmsField>

              <CmsField
                label="Registration number"
                htmlFor="doc-reg"
                required
                error={fieldErrors.registrationNumber}
                className="col-span-12 md:col-span-4"
              >
                <CmsInput
                  id="doc-reg"
                  type="text"
                  disabled={!canManage}
                  hasError={Boolean(fieldErrors.registrationNumber)}
                  value={form.registrationNumber}
                  onChange={(e) =>
                    setForm({ ...form, registrationNumber: e.target.value })
                  }
                />
              </CmsField>

              <CmsField
                label="Years experience"
                htmlFor="doc-exp"
                required
                error={fieldErrors.yearsExperience}
                className="col-span-12 md:col-span-4"
              >
                <CmsInput
                  id="doc-exp"
                  type="text"
                  disabled={!canManage}
                  hasError={Boolean(fieldErrors.yearsExperience)}
                  value={form.yearsExperience}
                  onChange={(e) =>
                    setForm({ ...form, yearsExperience: e.target.value })
                  }
                />
              </CmsField>

              <div className="col-span-12">
                <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-[8px] border border-[#DDE3E7] bg-[#F6F8F9] px-4 py-3 text-[13px] font-semibold text-[#16232B]">
                  <input
                    type="checkbox"
                    disabled={!canManage}
                    checked={form.credentialsVerified}
                    onChange={(e) => {
                      setForm({ ...form, credentialsVerified: e.target.checked });
                      if (fieldErrors.credentialsVerified) {
                        setFieldErrors((p) => ({
                          ...p,
                          credentialsVerified: undefined,
                        }));
                      }
                    }}
                    className="h-4 w-4 accent-[#0F4C5C]"
                  />
                  <ShieldCheck className="h-4 w-4 text-[#1F8A5B]" />
                  <span>Credentials verified for public display (required to publish)</span>
                </label>
                {fieldErrors.credentialsVerified && (
                  <p className="mt-1.5 text-[12px] font-medium text-[#C53030]">
                    {fieldErrors.credentialsVerified}
                  </p>
                )}
              </div>
            </div>
          </CmsCard>

          <CmsCard
            id="doc-assignments"
            title="Assignments"
            description="Search and assign the clinic branches and treatments this doctor performs."
          >
            <div className="grid grid-cols-1 gap-x-[24px] gap-y-[20px] md:grid-cols-12">
              <div className="col-span-12 md:col-span-6">
                <CmsSearchableMultiSelect
                  label="Assigned branches"
                  placeholder="Search clinic branches..."
                  options={allBranches.map((b) => ({ id: b.id, label: b.name }))}
                  selectedIds={form.branchIds}
                  disabled={!canManage}
                  onChange={(branchIds) => setForm({ ...form, branchIds })}
                />
              </div>

              <div className="col-span-12 md:col-span-6">
                <CmsSearchableMultiSelect
                  label="Treatments performed"
                  placeholder="Search treatments..."
                  options={allServices.map((s) => ({ id: s.id, label: s.title }))}
                  selectedIds={form.serviceIds}
                  disabled={!canManage}
                  onChange={(serviceIds) => setForm({ ...form, serviceIds })}
                />
              </div>
            </div>
          </CmsCard>

          <CmsCard
            id="doc-portrait"
            title="Portrait"
            description="4:5 vertical portrait preview ensures surgeon faces remain framed cleanly."
          >
            <CmsImageUploader
              label="Doctor portrait"
              imageUrl={form.imageUrl}
              imageAlt={form.imageAlt}
              folder="doctors"
              ratio="4:5"
              disabled={!canManage}
              urlError={fieldErrors.imageUrl}
              altError={fieldErrors.imageAlt}
              onChangeUrl={(url) => setForm((f) => ({ ...f, imageUrl: url }))}
              onChangeAlt={(alt) => setForm((f) => ({ ...f, imageAlt: alt }))}
            />
          </CmsCard>

          <CmsCard
            id="doc-publishing"
            title="Publishing"
            description="Control visibility and display order on /doctors."
          >
            <div className="grid grid-cols-1 gap-x-[24px] gap-y-[20px] md:grid-cols-12">
              <CmsField
                label="Publish status"
                htmlFor="doc-status"
                className="col-span-12 md:col-span-6"
              >
                <CmsSelect
                  id="doc-status"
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
                htmlFor="doc-order"
                className="col-span-12 md:col-span-6"
              >
                <CmsInput
                  id="doc-order"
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
        title="Delete doctor profile?"
        message={`Are you sure you want to permanently delete "${form.name || "this doctor"}"?`}
        confirmLabel="Delete doctor"
        variant="danger"
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteDialogOpen(false)}
      />

      <CmsConfirmDialog
        open={pendingSwitch !== null}
        title="Discard unsaved changes?"
        message="You have unsaved edits in the current doctor form. Switching profiles will discard them."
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
