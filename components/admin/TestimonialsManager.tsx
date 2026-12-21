"use client";

import React, { useState } from "react";
import { ContentStatus } from "@prisma/client";
import { FileCheck2, Loader2, Plus, Save, Star, Trash2 } from "lucide-react";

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
  const [form, setForm] = useState<FormState>(
    initialTestimonials[0] ? toForm(initialTestimonials[0]) : emptyForm(1)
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
        setBanner({ type: "err", text: data.error || "Failed to save testimonial." });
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
      setForm(toForm(saved));
      setBanner({
        type: "ok",
        text: `Saved testimonial from "${saved.patientName}" (${saved.status}).`,
      });
    } catch {
      setBanner({ type: "err", text: "Network error while saving testimonial." });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!canManage || !form.id) return;
    if (!window.confirm(`Delete testimonial from "${form.patientName}"?`)) return;
    setDeleting(true);
    setBanner(null);
    try {
      const res = await fetch(
        `/api/admin/testimonials?id=${encodeURIComponent(form.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "err", text: data.error || "Failed to delete testimonial." });
        return;
      }
      const remaining = items.filter((i) => i.id !== form.id);
      setItems(remaining);
      setForm(remaining[0] ? toForm(remaining[0]) : emptyForm(1));
      setBanner({ type: "ok", text: "Testimonial deleted." });
    } catch {
      setBanner({ type: "err", text: "Network error while deleting testimonial." });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-12">
      <div className="lg:col-span-4 space-y-3">
        <div className="flex items-center justify-between">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#1B1612]/65">
            {items.length} Testimonials
          </p>
          {canManage && (
            <button
              type="button"
              onClick={() => {
                setForm(emptyForm(items.length + 1));
                setBanner(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1B1612] px-3.5 py-1.5 text-xs font-semibold text-[#FBF8F3] hover:bg-[#A44E24]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Testimonial</span>
            </button>
          )}
        </div>

        <div className="space-y-2">
          {items.map((item) => {
            const active = form.id === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setForm(toForm(item));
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
                    {item.treatmentLabel}
                  </span>
                  <span className="rounded-full border border-[#1B1612]/15 bg-[#FBF8F3] px-2 py-0.5 font-mono text-[10px] uppercase text-[#1B1612]/75">
                    {item.status}
                  </span>
                </div>
                <p className="mt-1 font-display text-lg font-medium text-[#1B1612]">
                  {item.patientName}
                </p>
                <p className="mt-0.5 text-[11px] text-[#1B1612]/65">
                  {item.city} · {item.consentVerified ? "✓ Consent signed" : "Consent pending"}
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
              {form.id ? "EDIT TESTIMONIAL" : "NEW TESTIMONIAL"}
            </p>
            <h2 className="font-display text-2xl font-medium text-[#1B1612]">
              {form.patientName || "Untitled Patient Experience"}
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
                <span>{saving ? "Saving..." : "Save Testimonial"}</span>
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
              Patient Name or Initials *
            </label>
            <input
              type="text"
              required
              disabled={!canManage}
              value={form.patientName}
              onChange={(e) => setForm({ ...form, patientName: e.target.value })}
              placeholder="e.g. Arjun K."
              className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#1B1612]"
            />
          </div>

          <div>
            <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
              Clinic / City *
            </label>
            <input
              type="text"
              required
              disabled={!canManage}
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              placeholder="Sadashivanagar, Bengaluru"
              className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#1B1612]"
            />
          </div>

          <div>
            <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
              Treatment / Procedure *
            </label>
            <input
              type="text"
              required
              disabled={!canManage}
              value={form.treatmentLabel}
              onChange={(e) => setForm({ ...form, treatmentLabel: e.target.value })}
              placeholder="FUE Hair Transplant"
              className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#1B1612]"
            />
          </div>

          <div>
            <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
              Rating (1–5) &amp; Status
            </label>
            <div className="mt-1.5 flex gap-2">
              <div className="inline-flex items-center gap-1 rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3 py-2">
                <Star className="h-3.5 w-3.5 fill-[#A44E24] text-[#A44E24]" />
                <select
                  disabled={!canManage}
                  value={form.rating}
                  onChange={(e) =>
                    setForm({ ...form, rating: Number(e.target.value) || 5 })
                  }
                  className="bg-transparent text-sm text-[#1B1612] focus:outline-none"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} Stars
                    </option>
                  ))}
                </select>
              </div>
              <select
                disabled={!canManage}
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as ContentStatus })
                }
                className="flex-1 rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3 py-2.5 text-sm text-[#1B1612]"
              >
                <option value={ContentStatus.DRAFT}>Draft (Hidden)</option>
                <option value={ContentStatus.PUBLISHED}>Published (Live)</option>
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
                className="w-16 rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-2.5 py-2.5 text-sm text-[#1B1612]"
                title="Display order"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
            Patient Quote / Story *
          </label>
          <textarea
            rows={4}
            required
            disabled={!canManage}
            value={form.quote}
            onChange={(e) => setForm({ ...form, quote: e.target.value })}
            placeholder="Exact consented patient words..."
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
            <span>Written patient consent verified (required to publish)</span>
          </label>

          <input
            type="text"
            disabled={!canManage}
            value={form.consentRef}
            onChange={(e) => setForm({ ...form, consentRef: e.target.value })}
            placeholder="Consent record / Google review ref (optional)"
            className="rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3 py-2 text-xs text-[#1B1612]"
          />
        </div>
      </form>
    </div>
  );
}
