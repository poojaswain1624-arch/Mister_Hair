"use client";

import React, { useState } from "react";
import { ContentStatus } from "@prisma/client";
import { Loader2, Plus, Save, Trash2 } from "lucide-react";
import { AdminImageField } from "@/components/admin/AdminImageField";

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
  const [form, setForm] = useState<AdminBranchRecord>(
    initialBranches[0] ?? emptyBranch(1)
  );
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const selectBranch = (b: AdminBranchRecord) => {
    setForm({ ...b });
    setBanner(null);
  };

  const handleNew = () => {
    setForm(emptyBranch(branches.length + 1));
    setBanner(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage) return;
    setSaving(true);
    setBanner(null);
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
        setBanner({ type: "err", text: data.error || "Failed to save branch." });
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
      setForm(saved);
      setBanner({
        type: "ok",
        text: `Saved "${saved.name}" (${saved.status}). Live site updated immediately.`,
      });
    } catch {
      setBanner({ type: "err", text: "Network error while saving branch." });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!canManage || !form.id) return;
    if (!window.confirm(`Delete clinic branch "${form.name}" permanently?`)) return;
    setDeleting(true);
    setBanner(null);
    try {
      const res = await fetch(
        `/api/admin/branches?id=${encodeURIComponent(form.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "err", text: data.error || "Failed to delete branch." });
        return;
      }
      const remaining = branches.filter((b) => b.id !== form.id);
      setBranches(remaining);
      setForm(remaining[0] ?? emptyBranch(1));
      setBanner({ type: "ok", text: "Branch deleted." });
    } catch {
      setBanner({ type: "err", text: "Network error while deleting branch." });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-12">
      <div className="lg:col-span-4 space-y-3">
        <div className="flex items-center justify-between">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#1B1612]/65">
            {branches.length} Branches
          </p>
          {canManage && (
            <button
              type="button"
              onClick={handleNew}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1B1612] px-3.5 py-1.5 text-xs font-semibold text-[#FBF8F3] hover:bg-[#A44E24]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Branch</span>
            </button>
          )}
        </div>

        <div className="max-h-[680px] space-y-2 overflow-y-auto pr-1">
          {branches.map((b) => {
            const active = form.id === b.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => selectBranch(b)}
                className={`w-full rounded-[18px] border p-4 text-left transition-colors ${
                  active
                    ? "border-[#A44E24] bg-[#F3EBDF]"
                    : "border-[#1B1612]/10 bg-[#FBF8F3] hover:border-[#A44E24]/40 hover:bg-[#F3EBDF]/55"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#A44E24]">
                    {b.city}
                  </span>
                  <span className="rounded-full border border-[#1B1612]/15 bg-[#FBF8F3] px-2 py-0.5 font-mono text-[10px] uppercase text-[#1B1612]/75">
                    {b.status}
                  </span>
                </div>
                <p className="mt-1 font-display text-lg font-medium text-[#1B1612]">
                  {b.name}
                </p>
                {b.isFlagship && (
                  <p className="mt-1 text-[11px] font-semibold text-[#A44E24]">
                    ★ Flagship Centre
                  </p>
                )}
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
              {form.id ? "EDIT BRANCH" : "NEW BRANCH"}
            </p>
            <h2 className="font-display text-2xl font-medium text-[#1B1612]">
              {form.name || "Untitled Clinic Branch"}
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
                <span>{saving ? "Saving..." : "Save Branch"}</span>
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
              Branch Display Name *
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
              URL Slug (auto if blank)
            </label>
            <input
              type="text"
              disabled={!canManage}
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
              placeholder="sadashivanagar"
              className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 font-mono text-xs text-[#1B1612] focus:border-[#A44E24] focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
              City Label *
            </label>
            <input
              type="text"
              required
              disabled={!canManage}
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#1B1612] focus:border-[#A44E24] focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
              State *
            </label>
            <input
              type="text"
              required
              disabled={!canManage}
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#1B1612] focus:border-[#A44E24] focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
              Phone *
            </label>
            <input
              type="text"
              required
              disabled={!canManage}
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#1B1612] focus:border-[#A44E24] focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
              Hours *
            </label>
            <input
              type="text"
              required
              disabled={!canManage}
              value={form.hours}
              onChange={(e) => setForm({ ...form, hours: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#1B1612] focus:border-[#A44E24] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
            Street Address *
          </label>
          <textarea
            rows={2}
            required
            disabled={!canManage}
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#1B1612] focus:border-[#A44E24] focus:outline-none"
          />
        </div>

        <div>
          <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
            Suites &amp; Facilities Summary *
          </label>
          <input
            type="text"
            required
            disabled={!canManage}
            value={form.suites}
            onChange={(e) => setForm({ ...form, suites: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#1B1612] focus:border-[#A44E24] focus:outline-none"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
              Google Maps Directions URL *
            </label>
            <input
              type="url"
              required
              disabled={!canManage}
              value={form.directionsUrl}
              onChange={(e) => setForm({ ...form, directionsUrl: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 font-mono text-xs text-[#1B1612] focus:border-[#A44E24] focus:outline-none"
            />
          </div>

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
                title="Display order"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-6 pt-1">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1B1612]">
            <input
              type="checkbox"
              disabled={!canManage}
              checked={form.isFlagship}
              onChange={(e) => setForm({ ...form, isFlagship: e.target.checked })}
              className="h-4 w-4 accent-[#A44E24]"
            />
            <span>Flagship Centre badge</span>
          </label>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1B1612]">
            <input
              type="checkbox"
              disabled={!canManage}
              checked={form.isRealPhoto}
              onChange={(e) => setForm({ ...form, isRealPhoto: e.target.checked })}
              className="h-4 w-4 accent-[#A44E24]"
            />
            <span>Verified on-site clinic photograph</span>
          </label>
        </div>

        <AdminImageField
          label="Branch Photograph"
          imageUrl={form.imageUrl}
          imageAlt={form.imageAlt}
          folder="branches"
          disabled={!canManage}
          onChangeUrl={(url) => setForm((f) => ({ ...f, imageUrl: url }))}
          onChangeAlt={(alt) => setForm((f) => ({ ...f, imageAlt: alt }))}
        />
      </form>
    </div>
  );
}
