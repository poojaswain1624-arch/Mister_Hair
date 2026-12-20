"use client";

import React, { useMemo, useState } from "react";
import { ContentStatus } from "@prisma/client";
import { Loader2, Plus, Save, Search, ShieldCheck, Trash2 } from "lucide-react";
import {
  ADMIN_INPUT_CLASS,
  ADMIN_TEXTAREA_CLASS,
  AdminField,
  AdminFormSection,
} from "@/components/admin/AdminGuideBanner";
import { AdminImageField } from "@/components/admin/AdminImageField";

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
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<DoctorFormState>(
    initialDoctors[0] ? toForm(initialDoctors[0]) : emptyDoctor(1)
  );
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return doctors;
    return doctors.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.role.toLowerCase().includes(q) ||
        d.primaryClinicLabel.toLowerCase().includes(q)
    );
  }, [doctors, search]);

  const toggleInArray = (list: string[], value: string) =>
    list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage) return;
    setSaving(true);
    setBanner(null);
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
        setBanner({ type: "err", text: data.error || "Failed to save doctor." });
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
      setForm(toForm(saved));
      setBanner({
        type: "ok",
        text: `Saved "${saved.name}" (${saved.status}). Live /doctors and Homepage updated.`,
      });
    } catch {
      setBanner({ type: "err", text: "Network error while saving doctor." });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!canManage || !form.id) return;
    if (!window.confirm(`Delete doctor profile "${form.name}" permanently?`)) return;
    setDeleting(true);
    setBanner(null);
    try {
      const res = await fetch(
        `/api/admin/doctors?id=${encodeURIComponent(form.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "err", text: data.error || "Failed to delete doctor." });
        return;
      }
      const remaining = doctors.filter((d) => d.id !== form.id);
      setDoctors(remaining);
      setForm(remaining[0] ? toForm(remaining[0]) : emptyDoctor(1));
      setBanner({ type: "ok", text: "Doctor profile deleted." });
    } catch {
      setBanner({ type: "err", text: "Network error while deleting doctor." });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mt-7 grid items-start gap-6 lg:grid-cols-12">
      <aside className="rounded-[24px] border border-[#1B1612]/10 bg-[#F3EBDF]/40 p-4 lg:col-span-4 lg:sticky lg:top-20">
        <div className="flex items-center justify-between gap-2 pb-3">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#1B1612]/65">
              {doctors.length} Doctors
            </p>
            <p className="text-[11px] text-[#1B1612]/55">Click a doctor to edit</p>
          </div>
          {canManage && (
            <button
              type="button"
              onClick={() => {
                setForm(emptyDoctor(doctors.length + 1));
                setBanner(null);
              }}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#1B1612] px-3.5 text-xs font-semibold text-[#FBF8F3] hover:bg-[#A44E24]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Doctor</span>
            </button>
          )}
        </div>

        <div className="relative mb-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#1B1612]/40" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search doctors..."
            className="h-9 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] pl-9 pr-3 text-xs text-[#1B1612] placeholder:text-[#1B1612]/40 focus:border-[#A44E24] focus:outline-none"
          />
        </div>

        <div className="space-y-2">
          {filtered.map((d) => {
            const active = form.id === d.id;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  setForm(toForm(d));
                  setBanner(null);
                }}
                className={`w-full rounded-[16px] border p-3.5 text-left transition-colors ${
                  active
                    ? "border-[#A44E24] bg-[#FBF8F3] shadow-sm"
                    : "border-[#1B1612]/10 bg-[#FBF8F3]/70 hover:border-[#A44E24]/40 hover:bg-[#FBF8F3]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#A44E24]">
                    {d.role}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[10px] uppercase ${
                      d.status === ContentStatus.PUBLISHED
                        ? "bg-emerald-950/10 text-emerald-900"
                        : "bg-[#1B1612]/8 text-[#1B1612]/65"
                    }`}
                  >
                    {d.status}
                  </span>
                </div>
                <p className="mt-1 font-display text-base font-medium text-[#1B1612]">
                  {d.name}
                </p>
                <p className="mt-0.5 text-[11px] text-[#1B1612]/60">
                  {d.credentialsVerified
                    ? "✓ Credentials verified"
                    : "Pending credential verification"}
                </p>
              </button>
            );
          })}
        </div>
      </aside>

      <form
        onSubmit={handleSave}
        className="rounded-[24px] border border-[#1B1612]/10 bg-[#F3EBDF]/40 p-5 sm:p-7 space-y-5 lg:col-span-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1B1612]/10 pb-4">
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#A44E24]">
              {form.id ? "EDITING DOCTOR PROFILE" : "CREATING NEW DOCTOR PROFILE"}
            </p>
            <h2 className="truncate font-display text-2xl font-medium text-[#1B1612]">
              {form.name || "Untitled Doctor"}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {canManage && form.id && (
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-red-700/30 bg-red-50 px-3.5 text-xs font-semibold text-red-900 hover:bg-red-100 disabled:opacity-60"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{deleting ? "Deleting..." : "Delete"}</span>
              </button>
            )}
            {canManage && (
              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1B1612] px-5 text-xs font-semibold text-[#FBF8F3] hover:bg-[#A44E24] disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                <span>{saving ? "Saving..." : "Save Changes"}</span>
              </button>
            )}
          </div>
        </div>

        {banner && (
          <div
            className={`rounded-2xl border px-4 py-3 text-xs font-medium ${
              banner.type === "ok"
                ? "border-emerald-800/25 bg-emerald-50 text-emerald-950"
                : "border-red-700/30 bg-red-50 text-red-900"
            }`}
          >
            {banner.text}
          </div>
        )}

        <AdminFormSection
          title="1. Doctor Identity & Credentials"
          subtitle="Displayed on both the Homepage faculty cards and /doctors."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField
              label="Full Name"
              hint="Include title, e.g. Dr. Saranya Thulasidoss."
              required
            >
              <input
                type="text"
                required
                disabled={!canManage}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={ADMIN_INPUT_CLASS}
              />
            </AdminField>

            <AdminField
              label="Specialty / Role Title"
              hint="Copper heading shown above the doctor's name (e.g. Plastic Surgeon)."
              required
            >
              <input
                type="text"
                required
                disabled={!canManage}
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className={ADMIN_INPUT_CLASS}
              />
            </AdminField>

            <AdminField
              label="Medical Qualification"
              hint="Degrees shown directly below the doctor's name."
              required
            >
              <input
                type="text"
                required
                disabled={!canManage}
                value={form.qualification}
                onChange={(e) =>
                  setForm({ ...form, qualification: e.target.value })
                }
                className={ADMIN_INPUT_CLASS}
              />
            </AdminField>

            <AdminField
              label="Medical Registration Number"
              hint="Stored for clinical verification & compliance."
              required
            >
              <input
                type="text"
                required
                disabled={!canManage}
                value={form.registrationNumber}
                onChange={(e) =>
                  setForm({ ...form, registrationNumber: e.target.value })
                }
                className={ADMIN_INPUT_CLASS}
              />
            </AdminField>

            <AdminField label="Years of Experience" required>
              <input
                type="text"
                required
                disabled={!canManage}
                value={form.yearsExperience}
                onChange={(e) =>
                  setForm({ ...form, yearsExperience: e.target.value })
                }
                className={ADMIN_INPUT_CLASS}
              />
            </AdminField>

            <AdminField
              label="Primary Clinic Label"
              hint="e.g. Sadashivanagar Flagship, Bengaluru."
              required
            >
              <input
                type="text"
                required
                disabled={!canManage}
                value={form.primaryClinicLabel}
                onChange={(e) =>
                  setForm({ ...form, primaryClinicLabel: e.target.value })
                }
                className={ADMIN_INPUT_CLASS}
              />
            </AdminField>
          </div>

          <AdminField
            label="Clinical Focus"
            hint="Listed under 'Clinical Focus' on the /doctors page."
            required
          >
            <input
              type="text"
              required
              disabled={!canManage}
              value={form.focus}
              onChange={(e) => setForm({ ...form, focus: e.target.value })}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminField>

          <AdminField
            label="Short Bio"
            hint="2–3 sentence summary describing the doctor's practice."
            required
          >
            <textarea
              rows={3}
              required
              disabled={!canManage}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              className={ADMIN_TEXTAREA_CLASS}
            />
          </AdminField>
        </AdminFormSection>

        <AdminFormSection
          title="2. Publishing Rules & Clinic Assignments"
          subtitle="Verify medical credentials before making a doctor profile live."
        >
          <div className="grid gap-4 sm:grid-cols-3">
            <AdminField
              label="Visibility Status"
              hint="Published = visible live."
            >
              <select
                disabled={!canManage}
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as ContentStatus })
                }
                className={ADMIN_INPUT_CLASS}
              >
                <option value={ContentStatus.PUBLISHED}>Published (Live)</option>
                <option value={ContentStatus.DRAFT}>Draft (Hidden)</option>
                <option value={ContentStatus.ARCHIVED}>Archived</option>
              </select>
            </AdminField>

            <AdminField label="Display Order" hint="1 shows first left-to-right.">
              <input
                type="number"
                min={0}
                max={999}
                disabled={!canManage}
                value={form.sortOrder}
                onChange={(e) =>
                  setForm({ ...form, sortOrder: Number(e.target.value) || 0 })
                }
                className={ADMIN_INPUT_CLASS}
              />
            </AdminField>

            <AdminField
              label="Compliance Verification"
              hint="Required to publish."
            >
              <label className="flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-[#A44E24]/30 bg-[#F3EBDF]/50 px-3 text-xs font-semibold text-[#1B1612]">
                <input
                  type="checkbox"
                  disabled={!canManage}
                  checked={form.credentialsVerified}
                  onChange={(e) =>
                    setForm({ ...form, credentialsVerified: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#A44E24]"
                />
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#A44E24]" />
                <span className="truncate">Verified Credentials</span>
              </label>
            </AdminField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-[#1B1612]/10 bg-[#F3EBDF]/30 p-3.5">
              <p className="text-xs font-semibold text-[#1B1612]">
                Branches Where This Doctor Consults
              </p>
              <div className="mt-2.5 max-h-40 space-y-1.5 overflow-y-auto pr-1">
                {allBranches.map((b) => (
                  <label
                    key={b.id}
                    className="flex cursor-pointer items-center gap-2 text-xs text-[#1B1612]/85"
                  >
                    <input
                      type="checkbox"
                      disabled={!canManage}
                      checked={form.branchIds.includes(b.id)}
                      onChange={() =>
                        setForm((f) => ({
                          ...f,
                          branchIds: toggleInArray(f.branchIds, b.id),
                        }))
                      }
                      className="h-3.5 w-3.5 accent-[#A44E24]"
                    />
                    <span>{b.name}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-[#1B1612]/10 bg-[#F3EBDF]/30 p-3.5">
              <p className="text-xs font-semibold text-[#1B1612]">
                Treatments Performed
              </p>
              <div className="mt-2.5 max-h-40 space-y-1.5 overflow-y-auto pr-1">
                {allServices.map((s) => (
                  <label
                    key={s.id}
                    className="flex cursor-pointer items-center gap-2 text-xs text-[#1B1612]/85"
                  >
                    <input
                      type="checkbox"
                      disabled={!canManage}
                      checked={form.serviceIds.includes(s.id)}
                      onChange={() =>
                        setForm((f) => ({
                          ...f,
                          serviceIds: toggleInArray(f.serviceIds, s.id),
                        }))
                      }
                      className="h-3.5 w-3.5 accent-[#A44E24]"
                    />
                    <span>{s.title}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </AdminFormSection>

        <AdminFormSection
          title="3. Portrait Photograph"
          subtitle="High-resolution headshot used in arched cards across the website."
        >
          <AdminImageField
            label="Doctor Portrait"
            hint="Recommended: clean clinical or studio portrait (4:5 vertical ratio)."
            imageUrl={form.imageUrl}
            imageAlt={form.imageAlt}
            folder="doctors"
            disabled={!canManage}
            onChangeUrl={(url) => setForm((f) => ({ ...f, imageUrl: url }))}
            onChangeAlt={(alt) => setForm((f) => ({ ...f, imageAlt: alt }))}
          />
        </AdminFormSection>

        {canManage && (
          <div className="flex justify-end border-t border-[#1B1612]/10 pt-4">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-[#1B1612] px-6 text-xs font-semibold text-[#FBF8F3] hover:bg-[#A44E24] disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              <span>{saving ? "Saving..." : "Save Changes & Update Site"}</span>
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
