"use client";

import React, { useMemo, useState } from "react";
import { ContentStatus } from "@prisma/client";
import { Loader2, Plus, Save, Search, Trash2 } from "lucide-react";
import {
  ADMIN_INPUT_CLASS,
  ADMIN_TEXTAREA_CLASS,
  AdminField,
  AdminFormSection,
} from "@/components/admin/AdminGuideBanner";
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
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<AdminBranchRecord>(
    initialBranches[0] ?? emptyBranch(1)
  );
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return branches;
    return branches.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.city.toLowerCase().includes(q) ||
        b.state.toLowerCase().includes(q)
    );
  }, [branches, search]);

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
        text: `Saved "${saved.name}" (${saved.status}). Live /clinics and Homepage updated.`,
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
    <div className="mt-7 grid items-start gap-6 lg:grid-cols-12">
      <aside className="rounded-[24px] border border-[#1B1612]/10 bg-[#F3EBDF]/40 p-4 lg:col-span-4 lg:sticky lg:top-20">
        <div className="flex items-center justify-between gap-2 pb-3">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#1B1612]/65">
              {branches.length} Branches
            </p>
            <p className="text-[11px] text-[#1B1612]/55">Click a branch to edit</p>
          </div>
          {canManage && (
            <button
              type="button"
              onClick={() => {
                setForm(emptyBranch(branches.length + 1));
                setBanner(null);
              }}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#1B1612] px-3.5 text-xs font-semibold text-[#FBF8F3] hover:bg-[#A44E24]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Branch</span>
            </button>
          )}
        </div>

        <div className="relative mb-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#1B1612]/40" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search branch or city..."
            className="h-9 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] pl-9 pr-3 text-xs text-[#1B1612] placeholder:text-[#1B1612]/40 focus:border-[#A44E24] focus:outline-none"
          />
        </div>

        <div className="max-h-[600px] space-y-2 overflow-y-auto pr-1">
          {filtered.map((b) => {
            const active = form.id === b.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  setForm({ ...b });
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
                    {b.city}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[10px] uppercase ${
                      b.status === ContentStatus.PUBLISHED
                        ? "bg-emerald-950/10 text-emerald-900"
                        : "bg-[#1B1612]/8 text-[#1B1612]/65"
                    }`}
                  >
                    {b.status}
                  </span>
                </div>
                <p className="mt-1 font-display text-base font-medium text-[#1B1612]">
                  {b.name}
                </p>
                {b.isFlagship && (
                  <p className="mt-0.5 text-[11px] font-semibold text-[#A44E24]">
                    ★ Flagship Centre
                  </p>
                )}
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
              {form.id ? "EDITING CLINIC BRANCH" : "CREATING NEW BRANCH"}
            </p>
            <h2 className="truncate font-display text-2xl font-medium text-[#1B1612]">
              {form.name || "Untitled Clinic Branch"}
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
          title="1. Branch Name & Location"
          subtitle="Shown on the /clinics directory and the Homepage dark clinics selector."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField
              label="Branch Display Name"
              hint="e.g. MisterHair Clinic — Sadashivanagar."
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
              label="URL Slug (ID)"
              hint="Optional short identifier (auto-generated if blank)."
            >
              <input
                type="text"
                disabled={!canManage}
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                placeholder="sadashivanagar"
                className={`${ADMIN_INPUT_CLASS} font-mono text-xs`}
              />
            </AdminField>

            <AdminField
              label="City Label"
              hint="Shown above the clinic name (e.g. Bengaluru, Karnataka)."
              required
            >
              <input
                type="text"
                required
                disabled={!canManage}
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className={ADMIN_INPUT_CLASS}
              />
            </AdminField>

            <AdminField label="State" required>
              <input
                type="text"
                required
                disabled={!canManage}
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                className={ADMIN_INPUT_CLASS}
              />
            </AdminField>
          </div>

          <AdminField
            label="Full Street Address"
            hint="Displayed on the clinic card below the branch name."
            required
          >
            <textarea
              rows={2}
              required
              disabled={!canManage}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className={ADMIN_TEXTAREA_CLASS}
            />
          </AdminField>
        </AdminFormSection>

        <AdminFormSection
          title="2. Contact, Hours & Map Link"
          subtitle="Powers the Call button, opening hours pill, and Directions ↗ link."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField
              label="Phone Number"
              hint="Powers the 'Call +91...' button."
              required
            >
              <input
                type="text"
                required
                disabled={!canManage}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className={ADMIN_INPUT_CLASS}
              />
            </AdminField>

            <AdminField
              label="Opening Hours"
              hint="Displayed as a badge on top of the clinic photo."
              required
            >
              <input
                type="text"
                required
                disabled={!canManage}
                value={form.hours}
                onChange={(e) => setForm({ ...form, hours: e.target.value })}
                className={ADMIN_INPUT_CLASS}
              />
            </AdminField>
          </div>

          <AdminField
            label="Suites & Facilities Note"
            hint="Short 1-line summary of available services at this branch."
            required
          >
            <input
              type="text"
              required
              disabled={!canManage}
              value={form.suites}
              onChange={(e) => setForm({ ...form, suites: e.target.value })}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminField>

          <AdminField
            label="Google Maps Directions Link"
            hint="Destination when a patient clicks Directions ↗."
            required
          >
            <input
              type="url"
              required
              disabled={!canManage}
              value={form.directionsUrl}
              onChange={(e) =>
                setForm({ ...form, directionsUrl: e.target.value })
              }
              className={`${ADMIN_INPUT_CLASS} font-mono text-xs`}
            />
          </AdminField>
        </AdminFormSection>

        <AdminFormSection
          title="3. Visibility, Order & Branch Photograph"
          subtitle="Top 5 published branches also appear inside the Homepage showcase."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField
              label="Visibility Status"
              hint="Published = visible on /clinics · Draft = hidden."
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

            <AdminField label="Display Order" hint="1 shows first after Flagship.">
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
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-[#1B1612]/15 bg-[#F3EBDF]/40 px-3.5 text-xs font-medium text-[#1B1612]">
              <input
                type="checkbox"
                disabled={!canManage}
                checked={form.isFlagship}
                onChange={(e) =>
                  setForm({ ...form, isFlagship: e.target.checked })
                }
                className="h-4 w-4 accent-[#A44E24]"
              />
              <span>Show &ldquo;Flagship&rdquo; badge (appears first)</span>
            </label>

            <label className="flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-[#1B1612]/15 bg-[#F3EBDF]/40 px-3.5 text-xs font-medium text-[#1B1612]">
              <input
                type="checkbox"
                disabled={!canManage}
                checked={form.isRealPhoto}
                onChange={(e) =>
                  setForm({ ...form, isRealPhoto: e.target.checked })
                }
                className="h-4 w-4 accent-[#A44E24]"
              />
              <span>Real on-site clinic photo (hides Illustrative tag)</span>
            </label>
          </div>

          <AdminImageField
            label="Branch Photograph"
            hint="Landscape 16:10 photo works best."
            imageUrl={form.imageUrl}
            imageAlt={form.imageAlt}
            folder="branches"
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
