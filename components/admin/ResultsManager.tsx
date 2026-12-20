"use client";

import React, { useMemo, useState } from "react";
import { ContentStatus } from "@prisma/client";
import { FileCheck2, Loader2, Plus, Save, Search, Trash2 } from "lucide-react";
import {
  ADMIN_INPUT_CLASS,
  AdminField,
  AdminFormSection,
} from "@/components/admin/AdminGuideBanner";
import { AdminImageField } from "@/components/admin/AdminImageField";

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
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<ResultFormState>(
    initialResults[0] ? toForm(initialResults[0]) : emptyResult(1)
  );
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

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

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage) return;
    setSaving(true);
    setBanner(null);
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
        setBanner({ type: "err", text: data.error || "Failed to save case." });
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
      setForm(toForm(saved));
      setBanner({
        type: "ok",
        text: `Saved case "${saved.code}" (${saved.status}). Live /results gallery updated.`,
      });
    } catch {
      setBanner({ type: "err", text: "Network error while saving case." });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!canManage || !form.id) return;
    if (!window.confirm(`Delete clinical result "${form.code}" permanently?`)) return;
    setDeleting(true);
    setBanner(null);
    try {
      const res = await fetch(
        `/api/admin/results?id=${encodeURIComponent(form.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "err", text: data.error || "Failed to delete case." });
        return;
      }
      const remaining = results.filter((r) => r.id !== form.id);
      setResults(remaining);
      setForm(remaining[0] ? toForm(remaining[0]) : emptyResult(1));
      setBanner({ type: "ok", text: "Result case deleted." });
    } catch {
      setBanner({ type: "err", text: "Network error while deleting case." });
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
              {results.length} Patient Cases
            </p>
            <p className="text-[11px] text-[#1B1612]/55">Click a case to edit</p>
          </div>
          {canManage && (
            <button
              type="button"
              onClick={() => {
                setForm(emptyResult(results.length + 1));
                setBanner(null);
              }}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#1B1612] px-3.5 text-xs font-semibold text-[#FBF8F3] hover:bg-[#A44E24]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Case</span>
            </button>
          )}
        </div>

        <div className="relative mb-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#1B1612]/40" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search cases..."
            className="h-9 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] pl-9 pr-3 text-xs text-[#1B1612] placeholder:text-[#1B1612]/40 focus:border-[#A44E24] focus:outline-none"
          />
        </div>

        <div className="space-y-2">
          {filtered.map((r) => {
            const active = form.id === r.id;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setForm(toForm(r));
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
                    {r.code}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[10px] uppercase ${
                      r.status === ContentStatus.PUBLISHED
                        ? "bg-emerald-950/10 text-emerald-900"
                        : "bg-[#1B1612]/8 text-[#1B1612]/65"
                    }`}
                  >
                    {r.status}
                  </span>
                </div>
                <p className="mt-1 font-display text-base font-medium text-[#1B1612]">
                  {r.procedure}
                </p>
                <p className="mt-0.5 text-[11px] text-[#1B1612]/60">
                  {r.consentVerified
                    ? "✓ Written consent verified"
                    : "Consent confirmation pending"}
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
              {form.id ? "EDITING RESULT CASE" : "CREATING NEW CASE"}
            </p>
            <h2 className="truncate font-display text-2xl font-medium text-[#1B1612]">
              {form.procedure || form.code || "Untitled Result Case"}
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
          title="1. Case Details"
          subtitle="Displayed cleanly below each interactive comparison slider card."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField
              label="Procedure Title"
              hint="Main title below the slider (e.g. Hairline Restoration · Bengaluru)."
              required
            >
              <input
                type="text"
                required
                disabled={!canManage}
                value={form.procedure}
                onChange={(e) => setForm({ ...form, procedure: e.target.value })}
                className={ADMIN_INPUT_CLASS}
              />
            </AdminField>

            <AdminField
              label="Case Code (ID)"
              hint="Unique reference tag, e.g. case-01."
              required
            >
              <input
                type="text"
                required
                disabled={!canManage}
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                className={`${ADMIN_INPUT_CLASS} font-mono text-xs`}
              />
            </AdminField>

            <AdminField
              label="Follow-up Timeline"
              hint="e.g. Documented follow-up or 10 months post-op."
              required
            >
              <input
                type="text"
                required
                disabled={!canManage}
                value={form.monthsSinceSurgery}
                onChange={(e) =>
                  setForm({ ...form, monthsSinceSurgery: e.target.value })
                }
                className={ADMIN_INPUT_CLASS}
              />
            </AdminField>

            <AdminField
              label="Grafts / Protocol Plan"
              hint="e.g. Planned around individual donor density."
              required
            >
              <input
                type="text"
                required
                disabled={!canManage}
                value={form.grafts}
                onChange={(e) => setForm({ ...form, grafts: e.target.value })}
                className={ADMIN_INPUT_CLASS}
              />
            </AdminField>

            <AdminField
              label="Surgeon / Team Label"
              hint="Shown in the card caption."
              required
            >
              <input
                type="text"
                required
                disabled={!canManage}
                value={form.doctorName}
                onChange={(e) =>
                  setForm({ ...form, doctorName: e.target.value })
                }
                className={ADMIN_INPUT_CLASS}
              />
            </AdminField>

            <div className="grid grid-cols-2 gap-3">
              <AdminField label="Visibility Status">
                <select
                  disabled={!canManage}
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value as ContentStatus })
                  }
                  className={ADMIN_INPUT_CLASS}
                >
                  <option value={ContentStatus.PUBLISHED}>Published</option>
                  <option value={ContentStatus.DRAFT}>Draft</option>
                  <option value={ContentStatus.ARCHIVED}>Archived</option>
                </select>
              </AdminField>

              <AdminField label="Order" hint="Top 4 show on Home.">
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

            <AdminField label="Link to Doctor Profile (Optional)">
              <select
                disabled={!canManage}
                value={form.doctorId}
                onChange={(e) => setForm({ ...form, doctorId: e.target.value })}
                className={ADMIN_INPUT_CLASS}
              >
                <option value="">None linked</option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </AdminField>

            <AdminField label="Link to Treatment (Optional)">
              <select
                disabled={!canManage}
                value={form.serviceId}
                onChange={(e) =>
                  setForm({ ...form, serviceId: e.target.value })
                }
                className={ADMIN_INPUT_CLASS}
              >
                <option value="">None linked</option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </AdminField>
          </div>

          <AdminField
            label="Clinical Note & Consent Disclaimer"
            hint="Short transparency note printed at the bottom of the comparison card."
            required
          >
            <input
              type="text"
              required
              disabled={!canManage}
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminField>
        </AdminFormSection>

        <AdminFormSection
          title="2. Patient Consent & Before/After Photos"
          subtitle="Published cases require verified written consent and matched unedited photos."
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-[#A44E24]/30 bg-[#F3EBDF]/50 px-3.5 text-xs font-semibold text-[#1B1612]">
              <input
                type="checkbox"
                disabled={!canManage}
                checked={form.consentVerified}
                onChange={(e) =>
                  setForm({ ...form, consentVerified: e.target.checked })
                }
                className="h-4 w-4 accent-[#A44E24]"
              />
              <FileCheck2 className="h-4 w-4 shrink-0 text-[#A44E24]" />
              <span className="truncate">Signed patient consent &amp; unedited photo</span>
            </label>

            <input
              type="text"
              disabled={!canManage}
              value={form.consentRef}
              onChange={(e) =>
                setForm({ ...form, consentRef: e.target.value })
              }
              placeholder="Internal consent file reference (optional)"
              className={ADMIN_INPUT_CLASS}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <AdminImageField
              label="Before Photograph (Left side of slider)"
              imageUrl={form.beforeImageUrl}
              imageAlt={form.beforeAlt}
              folder="results"
              disabled={!canManage}
              onChangeUrl={(url) =>
                setForm((f) => ({ ...f, beforeImageUrl: url }))
              }
              onChangeAlt={(alt) => setForm((f) => ({ ...f, beforeAlt: alt }))}
            />
            <AdminImageField
              label="After Photograph (Right side of slider)"
              imageUrl={form.afterImageUrl}
              imageAlt={form.afterAlt}
              folder="results"
              disabled={!canManage}
              onChangeUrl={(url) =>
                setForm((f) => ({ ...f, afterImageUrl: url }))
              }
              onChangeAlt={(alt) => setForm((f) => ({ ...f, afterAlt: alt }))}
            />
          </div>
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
