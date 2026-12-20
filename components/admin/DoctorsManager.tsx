"use client";

import React, { useState } from "react";
import { ContentStatus } from "@prisma/client";
import { Loader2, Plus, Save, ShieldCheck, Trash2 } from "lucide-react";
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
  const [form, setForm] = useState<DoctorFormState>(
    initialDoctors[0] ? toForm(initialDoctors[0]) : emptyDoctor(1)
  );
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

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
        text: `Saved "${saved.name}" (${saved.status}). Live site updated immediately.`,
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
    <div className="mt-8 grid gap-8 lg:grid-cols-12">
      <div className="lg:col-span-4 space-y-3">
        <div className="flex items-center justify-between">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#1B1612]/65">
            {doctors.length} Doctors
          </p>
          {canManage && (
            <button
              type="button"
              onClick={() => {
                setForm(emptyDoctor(doctors.length + 1));
                setBanner(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1B1612] px-3.5 py-1.5 text-xs font-semibold text-[#FBF8F3] hover:bg-[#A44E24]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Doctor</span>
            </button>
          )}
        </div>

        <div className="space-y-2">
          {doctors.map((d) => {
            const active = form.id === d.id;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  setForm(toForm(d));
                  setBanner(null);
                }}
                className={`w-full rounded-[18px] border p-4 text-left transition-colors ${
                  active
                    ? "border-[#A44E24] bg-[#F3EBDF]"
                    : "border-[#1B1612]/10 bg-[#FBF8F3] hover:border-[#A44E24]/40 hover:bg-[#F3EBDF]/55"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#A44E24]">
                    {d.role}
                  </span>
                  <span className="rounded-full border border-[#1B1612]/15 bg-[#FBF8F3] px-2 py-0.5 font-mono text-[10px] uppercase text-[#1B1612]/75">
                    {d.status}
                  </span>
                </div>
                <p className="mt-1 font-display text-lg font-medium text-[#1B1612]">
                  {d.name}
                </p>
                <p className="mt-1 text-[11px] text-[#1B1612]/65">
                  {d.credentialsVerified
                    ? "✓ Credentials verified"
                    : "Pending credential check"}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="lg:col-span-8 rounded-[26px] border border-[#1B1612]/10 bg-[#F3EBDF]/45 p-6 sm:p-8 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1B1612]/10 pb-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#A44E24]">
              {form.id ? "EDIT DOCTOR" : "NEW DOCTOR"}
            </p>
            <h2 className="font-display text-2xl font-medium text-[#1B1612]">
              {form.name || "Untitled Surgeon Profile"}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {canManage && form.id && (
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="inline-flex items-center gap-1.5 rounded-full border border-red-700/30 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-900 hover:bg-red-100 disabled:opacity-60"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{deleting ? "Deleting..." : "Delete"}</span>
              </button>
            )}
            {canManage && (
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#1B1612] px-5 py-2 text-xs font-semibold text-[#FBF8F3] hover:bg-[#A44E24] disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                <span>{saving ? "Saving..." : "Save Doctor"}</span>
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

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
              Full Name *
            </label>
            <input
              type="text"
              required
              disabled={!canManage}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#1B1612] focus:border-[#A44E24] focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
              Role / Specialty *
            </label>
            <input
              type="text"
              required
              disabled={!canManage}
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#1B1612] focus:border-[#A44E24] focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
              Qualification *
            </label>
            <input
              type="text"
              required
              disabled={!canManage}
              value={form.qualification}
              onChange={(e) => setForm({ ...form, qualification: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#1B1612] focus:border-[#A44E24] focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
              Registration Number *
            </label>
            <input
              type="text"
              required
              disabled={!canManage}
              value={form.registrationNumber}
              onChange={(e) =>
                setForm({ ...form, registrationNumber: e.target.value })
              }
              className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#1B1612] focus:border-[#A44E24] focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
              Years Experience *
            </label>
            <input
              type="text"
              required
              disabled={!canManage}
              value={form.yearsExperience}
              onChange={(e) => setForm({ ...form, yearsExperience: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#1B1612] focus:border-[#A44E24] focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
              Primary Clinic Label *
            </label>
            <input
              type="text"
              required
              disabled={!canManage}
              value={form.primaryClinicLabel}
              onChange={(e) =>
                setForm({ ...form, primaryClinicLabel: e.target.value })
              }
              className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#1B1612] focus:border-[#A44E24] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
            Clinical Focus *
          </label>
          <input
            type="text"
            required
            disabled={!canManage}
            value={form.focus}
            onChange={(e) => setForm({ ...form, focus: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#1B1612] focus:border-[#A44E24] focus:outline-none"
          />
        </div>

        <div>
          <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
            Clinical Bio *
          </label>
          <textarea
            rows={3}
            required
            disabled={!canManage}
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#1B1612] focus:border-[#A44E24] focus:outline-none"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
              Publish Status &amp; Order
            </label>
            <div className="mt-1.5 flex gap-2">
              <select
                disabled={!canManage}
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as ContentStatus })
                }
                className="flex-1 rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3 py-2.5 text-sm text-[#1B1612] focus:border-[#A44E24] focus:outline-none"
              >
                <option value={ContentStatus.PUBLISHED}>Published (Live)</option>
                <option value={ContentStatus.DRAFT}>Draft (Hidden)</option>
                <option value={ContentStatus.ARCHIVED}>Archived</option>
              </select>
              <input
                type="number"
                min={0}
                max={999}
                disabled={!canManage}
                value={form.sortOrder}
                onChange={(e) =>
                  setForm({ ...form, sortOrder: Number(e.target.value) || 0 })
                }
                className="w-20 rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3 py-2.5 text-sm text-[#1B1612] focus:border-[#A44E24] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-end pb-1.5">
            <label className="inline-flex items-center gap-2 rounded-xl border border-[#A44E24]/30 bg-[#FBF8F3] px-3.5 py-2.5 text-xs font-semibold text-[#1B1612]">
              <input
                type="checkbox"
                disabled={!canManage}
                checked={form.credentialsVerified}
                onChange={(e) =>
                  setForm({ ...form, credentialsVerified: e.target.checked })
                }
                className="h-4 w-4 accent-[#A44E24]"
              />
              <ShieldCheck className="h-4 w-4 text-[#A44E24]" />
              <span>Credentials verified for public display</span>
            </label>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-[18px] border border-[#1B1612]/10 bg-[#FBF8F3] p-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
              Assigned Branches
            </p>
            <div className="mt-2.5 max-h-40 space-y-1.5 overflow-y-auto">
              {allBranches.map((b) => (
                <label key={b.id} className="flex items-center gap-2 text-xs text-[#1B1612]">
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

          <div className="rounded-[18px] border border-[#1B1612]/10 bg-[#FBF8F3] p-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
              Treatments Performed
            </p>
            <div className="mt-2.5 max-h-40 space-y-1.5 overflow-y-auto">
              {allServices.map((s) => (
                <label key={s.id} className="flex items-center gap-2 text-xs text-[#1B1612]">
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

        <AdminImageField
          label="Doctor Portrait"
          imageUrl={form.imageUrl}
          imageAlt={form.imageAlt}
          folder="doctors"
          disabled={!canManage}
          onChangeUrl={(url) => setForm((f) => ({ ...f, imageUrl: url }))}
          onChangeAlt={(alt) => setForm((f) => ({ ...f, imageAlt: alt }))}
        />
      </form>
    </div>
  );
}
