"use client";

import React, { useState } from "react";
import { ContentStatus } from "@prisma/client";
import { FileCheck2, Loader2, Plus, Save, Trash2 } from "lucide-react";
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
  const [form, setForm] = useState<ResultFormState>(
    initialResults[0] ? toForm(initialResults[0]) : emptyResult(1)
  );
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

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
        text: `Saved case "${saved.code}" (${saved.status}). Live gallery updated immediately.`,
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
    <div className="mt-8 grid gap-8 lg:grid-cols-12">
      <div className="lg:col-span-4 space-y-3">
        <div className="flex items-center justify-between">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#1B1612]/65">
            {results.length} Patient Cases
          </p>
          {canManage && (
            <button
              type="button"
              onClick={() => {
                setForm(emptyResult(results.length + 1));
                setBanner(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1B1612] px-3.5 py-1.5 text-xs font-semibold text-[#FBF8F3] hover:bg-[#A44E24]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Case</span>
            </button>
          )}
        </div>

        <div className="space-y-2">
          {results.map((r) => {
            const active = form.id === r.id;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setForm(toForm(r));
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
                    {r.code}
                  </span>
                  <span className="rounded-full border border-[#1B1612]/15 bg-[#FBF8F3] px-2 py-0.5 font-mono text-[10px] uppercase text-[#1B1612]/75">
                    {r.status}
                  </span>
                </div>
                <p className="mt-1 font-display text-lg font-medium text-[#1B1612]">
                  {r.procedure}
                </p>
                <p className="mt-1 text-[11px] text-[#1B1612]/65">
                  {r.consentVerified
                    ? "✓ Written consent verified"
                    : "Consent confirmation pending"}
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
              {form.id ? "EDIT RESULT CASE" : "NEW RESULT CASE"}
            </p>
            <h2 className="font-display text-2xl font-medium text-[#1B1612]">
              {form.procedure || form.code || "Untitled Result Case"}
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
                <span>{saving ? "Saving..." : "Save Case"}</span>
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
              Case Code *
            </label>
            <input
              type="text"
              required
              disabled={!canManage}
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 font-mono text-xs text-[#1B1612]"
            />
          </div>

          <div>
            <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
              Procedure Title *
            </label>
            <input
              type="text"
              required
              disabled={!canManage}
              value={form.procedure}
              onChange={(e) => setForm({ ...form, procedure: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#1B1612]"
            />
          </div>

          <div>
            <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
              Follow-up Timeline
            </label>
            <input
              type="text"
              required
              disabled={!canManage}
              value={form.monthsSinceSurgery}
              onChange={(e) =>
                setForm({ ...form, monthsSinceSurgery: e.target.value })
              }
              className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#1B1612]"
            />
          </div>

          <div>
            <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
              Grafts / Protocol Plan
            </label>
            <input
              type="text"
              required
              disabled={!canManage}
              value={form.grafts}
              onChange={(e) => setForm({ ...form, grafts: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#1B1612]"
            />
          </div>

          <div>
            <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
              Lead Doctor Display Label
            </label>
            <input
              type="text"
              required
              disabled={!canManage}
              value={form.doctorName}
              onChange={(e) => setForm({ ...form, doctorName: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#1B1612]"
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
                className="flex-1 rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3 py-2.5 text-sm text-[#1B1612]"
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
                className="w-20 rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3 py-2.5 text-sm text-[#1B1612]"
              />
            </div>
          </div>

          <div>
            <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
              Linked Surgeon (Optional)
            </label>
            <select
              disabled={!canManage}
              value={form.doctorId}
              onChange={(e) => setForm({ ...form, doctorId: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3 py-2.5 text-sm text-[#1B1612]"
            >
              <option value="">None linked</option>
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
              Linked Treatment (Optional)
            </label>
            <select
              disabled={!canManage}
              value={form.serviceId}
              onChange={(e) => setForm({ ...form, serviceId: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3 py-2.5 text-sm text-[#1B1612]"
            >
              <option value="">None linked</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
            Clinical Note &amp; Disclaimer
          </label>
          <input
            type="text"
            required
            disabled={!canManage}
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#1B1612]"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 rounded-[18px] border border-[#A44E24]/30 bg-[#FBF8F3] p-4">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1B1612]">
            <input
              type="checkbox"
              disabled={!canManage}
              checked={form.consentVerified}
              onChange={(e) =>
                setForm({ ...form, consentVerified: e.target.checked })
              }
              className="h-4 w-4 accent-[#A44E24]"
            />
            <FileCheck2 className="h-4 w-4 text-[#A44E24]" />
            <span>Written patient consent signed &amp; unedited photo</span>
          </label>

          <input
            type="text"
            disabled={!canManage}
            value={form.consentRef}
            onChange={(e) => setForm({ ...form, consentRef: e.target.value })}
            placeholder="Consent record reference (optional)"
            className="rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3 py-2 text-xs text-[#1B1612]"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <AdminImageField
            label="Before Photograph"
            imageUrl={form.beforeImageUrl}
            imageAlt={form.beforeAlt}
            folder="results"
            disabled={!canManage}
            onChangeUrl={(url) => setForm((f) => ({ ...f, beforeImageUrl: url }))}
            onChangeAlt={(alt) => setForm((f) => ({ ...f, beforeAlt: alt }))}
          />
          <AdminImageField
            label="After Photograph"
            imageUrl={form.afterImageUrl}
            imageAlt={form.afterAlt}
            folder="results"
            disabled={!canManage}
            onChangeUrl={(url) => setForm((f) => ({ ...f, afterImageUrl: url }))}
            onChangeAlt={(alt) => setForm((f) => ({ ...f, afterAlt: alt }))}
          />
        </div>
      </form>
    </div>
  );
}
