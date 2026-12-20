"use client";

import React, { useState } from "react";
import { ContentStatus } from "@prisma/client";
import { Loader2, Plus, Save, Trash2, X } from "lucide-react";
import { AdminImageField } from "@/components/admin/AdminImageField";

export interface AdminTreatmentRecord {
  id: string;
  slug: string;
  number: string;
  category: string;
  title: string;
  shortDescription: string;
  sessionsDowntime: string;
  imageUrl: string;
  imageAlt: string;
  overview: string;
  protocolNote: string;
  candidacy: unknown;
  steps: unknown;
  recovery: string;
  sortOrder: number;
  status: ContentStatus;
  faqs: { faq: { id: string; question: string; answer: string } }[];
}

interface TreatmentFormState {
  id: string;
  slug: string;
  number: string;
  category: string;
  title: string;
  shortDescription: string;
  sessionsDowntime: string;
  imageUrl: string;
  imageAlt: string;
  overview: string;
  protocolNote: string;
  candidacy: string[];
  steps: { title: string; detail: string }[];
  recovery: string;
  faq: { q: string; a: string }[];
  sortOrder: number;
  status: ContentStatus;
}

function toForm(t: AdminTreatmentRecord): TreatmentFormState {
  const candidacy = Array.isArray(t.candidacy)
    ? t.candidacy.map((c) => String(c))
    : [];
  const steps = Array.isArray(t.steps)
    ? t.steps.map((s) => {
        const obj = (s && typeof s === "object" ? s : {}) as Record<string, unknown>;
        return {
          title: String(obj.title ?? ""),
          detail: String(obj.detail ?? ""),
        };
      })
    : [];
  return {
    id: t.id,
    slug: t.slug,
    number: t.number,
    category: t.category,
    title: t.title,
    shortDescription: t.shortDescription,
    sessionsDowntime: t.sessionsDowntime,
    imageUrl: t.imageUrl,
    imageAlt: t.imageAlt,
    overview: t.overview,
    protocolNote: t.protocolNote,
    candidacy: candidacy.length ? candidacy : [""],
    steps: steps.length ? steps : [{ title: "", detail: "" }],
    recovery: t.recovery,
    faq: t.faqs.length
      ? t.faqs.map((f) => ({ q: f.faq.question, a: f.faq.answer }))
      : [{ q: "", a: "" }],
    sortOrder: t.sortOrder,
    status: t.status,
  };
}

function emptyTreatment(nextOrder: number): TreatmentFormState {
  const num = String(nextOrder).padStart(2, "0");
  return {
    id: "",
    slug: "",
    number: num,
    category: "Surgical Restoration",
    title: "",
    shortDescription: "",
    sessionsDowntime: "Confirmed at consultation",
    imageUrl: "/assets/treatment-01.webp",
    imageAlt: "Clinical hair restoration treatment",
    overview: "",
    protocolNote: "Planned after in-person digital trichoscopy.",
    candidacy: [""],
    steps: [{ title: "", detail: "" }],
    recovery: "Confirmed at consultation.",
    faq: [{ q: "", a: "" }],
    sortOrder: nextOrder,
    status: ContentStatus.DRAFT,
  };
}

export function TreatmentsManager({
  initialTreatments,
  canManage,
}: {
  initialTreatments: AdminTreatmentRecord[];
  canManage: boolean;
}) {
  const [treatments, setTreatments] =
    useState<AdminTreatmentRecord[]>(initialTreatments);
  const [form, setForm] = useState<TreatmentFormState>(
    initialTreatments[0] ? toForm(initialTreatments[0]) : emptyTreatment(1)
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
      const res = await fetch("/api/admin/treatments", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          id: form.id || undefined,
          slug: form.slug || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "err", text: data.error || "Failed to save treatment." });
        return;
      }
      const saved: AdminTreatmentRecord = data.treatment;
      setTreatments((prev) => {
        const exists = prev.some((item) => item.id === saved.id);
        const next = exists
          ? prev.map((item) => (item.id === saved.id ? saved : item))
          : [...prev, saved];
        return next.sort((a, b) => a.sortOrder - b.sortOrder);
      });
      setForm(toForm(saved));
      setBanner({
        type: "ok",
        text: `Saved "${saved.title}" (${saved.status}). Live pages & FAQs updated immediately.`,
      });
    } catch {
      setBanner({ type: "err", text: "Network error while saving treatment." });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!canManage || !form.id) return;
    if (!window.confirm(`Delete treatment "${form.title}" permanently?`)) return;
    setDeleting(true);
    setBanner(null);
    try {
      const res = await fetch(
        `/api/admin/treatments?id=${encodeURIComponent(form.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "err", text: data.error || "Failed to delete treatment." });
        return;
      }
      const remaining = treatments.filter((t) => t.id !== form.id);
      setTreatments(remaining);
      setForm(remaining[0] ? toForm(remaining[0]) : emptyTreatment(1));
      setBanner({ type: "ok", text: "Treatment deleted." });
    } catch {
      setBanner({ type: "err", text: "Network error while deleting treatment." });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-12">
      <div className="lg:col-span-4 space-y-3">
        <div className="flex items-center justify-between">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#1B1612]/65">
            {treatments.length} Treatments
          </p>
          {canManage && (
            <button
              type="button"
              onClick={() => {
                setForm(emptyTreatment(treatments.length + 1));
                setBanner(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1B1612] px-3.5 py-1.5 text-xs font-semibold text-[#FBF8F3] hover:bg-[#A44E24]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Treatment</span>
            </button>
          )}
        </div>

        <div className="max-h-[720px] space-y-2 overflow-y-auto pr-1">
          {treatments.map((t) => {
            const active = form.id === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setForm(toForm(t));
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
                    {t.number} · {t.category}
                  </span>
                  <span className="rounded-full border border-[#1B1612]/15 bg-[#FBF8F3] px-2 py-0.5 font-mono text-[10px] uppercase text-[#1B1612]/75">
                    {t.status}
                  </span>
                </div>
                <p className="mt-1 font-display text-lg font-medium text-[#1B1612]">
                  {t.title}
                </p>
                <p className="mt-1 text-[11px] text-[#1B1612]/65">
                  {t.faqs.length} FAQ{t.faqs.length === 1 ? "" : "s"}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="lg:col-span-8 rounded-[26px] border border-[#1B1612]/10 bg-[#F3EBDF]/45 p-6 sm:p-8 space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1B1612]/10 pb-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#A44E24]">
              {form.id ? "EDIT TREATMENT" : "NEW TREATMENT"}
            </p>
            <h2 className="font-display text-2xl font-medium text-[#1B1612]">
              {form.title || "Untitled Treatment"}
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
                <span>{saving ? "Saving..." : "Save Treatment"}</span>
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

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
              Number Badge
            </label>
            <input
              type="text"
              required
              disabled={!canManage}
              value={form.number}
              onChange={(e) => setForm({ ...form, number: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#1B1612]"
            />
          </div>
          <div>
            <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
              Category *
            </label>
            <input
              type="text"
              required
              disabled={!canManage}
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#1B1612]"
            />
          </div>
          <div>
            <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
              Status &amp; Order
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
                <option value={ContentStatus.PUBLISHED}>Published</option>
                <option value={ContentStatus.DRAFT}>Draft</option>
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
              />
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
              Treatment Title *
            </label>
            <input
              type="text"
              required
              disabled={!canManage}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#1B1612]"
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
              className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 font-mono text-xs text-[#1B1612]"
            />
          </div>
        </div>

        <div>
          <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
            Short Card Summary *
          </label>
          <textarea
            rows={2}
            required
            disabled={!canManage}
            value={form.shortDescription}
            onChange={(e) =>
              setForm({ ...form, shortDescription: e.target.value })
            }
            className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#1B1612]"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
              Sessions &amp; Downtime *
            </label>
            <input
              type="text"
              required
              disabled={!canManage}
              value={form.sessionsDowntime}
              onChange={(e) =>
                setForm({ ...form, sessionsDowntime: e.target.value })
              }
              className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#1B1612]"
            />
          </div>
          <div>
            <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
              Protocol Note
            </label>
            <input
              type="text"
              disabled={!canManage}
              value={form.protocolNote}
              onChange={(e) => setForm({ ...form, protocolNote: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#1B1612]"
            />
          </div>
        </div>

        <div>
          <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
            Clinical Overview *
          </label>
          <textarea
            rows={4}
            required
            disabled={!canManage}
            value={form.overview}
            onChange={(e) => setForm({ ...form, overview: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#1B1612]"
          />
        </div>

        <div className="rounded-[18px] border border-[#1B1612]/10 bg-[#FBF8F3] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
              Typical Candidacy Bullets
            </span>
            {canManage && (
              <button
                type="button"
                onClick={() =>
                  setForm((f) => ({ ...f, candidacy: [...f.candidacy, ""] }))
                }
                className="text-xs font-semibold text-[#A44E24] hover:underline"
              >
                + Add bullet
              </button>
            )}
          </div>
          {form.candidacy.map((item, idx) => (
            <div key={idx} className="flex gap-2">
              <input
                type="text"
                disabled={!canManage}
                value={item}
                onChange={(e) => {
                  const next = [...form.candidacy];
                  next[idx] = e.target.value;
                  setForm({ ...form, candidacy: next });
                }}
                className="flex-1 rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3 py-2 text-xs text-[#1B1612]"
              />
              {canManage && form.candidacy.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setForm((f) => ({
                      ...f,
                      candidacy: f.candidacy.filter((_, i) => i !== idx),
                    }))
                  }
                  className="rounded-xl border border-[#1B1612]/15 px-2.5 text-[#1B1612]/60 hover:text-red-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="rounded-[18px] border border-[#1B1612]/10 bg-[#FBF8F3] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
              Clinical Sequence Steps
            </span>
            {canManage && (
              <button
                type="button"
                onClick={() =>
                  setForm((f) => ({
                    ...f,
                    steps: [...f.steps, { title: "", detail: "" }],
                  }))
                }
                className="text-xs font-semibold text-[#A44E24] hover:underline"
              >
                + Add step
              </button>
            )}
          </div>
          {form.steps.map((step, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-[#1B1612]/10 bg-[#F3EBDF]/45 p-3 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  disabled={!canManage}
                  placeholder={`Step 0${idx + 1} title`}
                  value={step.title}
                  onChange={(e) => {
                    const next = [...form.steps];
                    next[idx] = { ...next[idx], title: e.target.value };
                    setForm({ ...form, steps: next });
                  }}
                  className="flex-1 rounded-lg border border-[#1B1612]/15 bg-[#FBF8F3] px-3 py-1.5 text-xs font-semibold text-[#1B1612]"
                />
                {canManage && form.steps.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        steps: f.steps.filter((_, i) => i !== idx),
                      }))
                    }
                    className="rounded-lg border border-[#1B1612]/15 p-1.5 text-[#1B1612]/60 hover:text-red-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <textarea
                rows={2}
                disabled={!canManage}
                placeholder="Step detail..."
                value={step.detail}
                onChange={(e) => {
                  const next = [...form.steps];
                  next[idx] = { ...next[idx], detail: e.target.value };
                  setForm({ ...form, steps: next });
                }}
                className="w-full rounded-lg border border-[#1B1612]/15 bg-[#FBF8F3] px-3 py-1.5 text-xs text-[#1B1612]"
              />
            </div>
          ))}
        </div>

        <div>
          <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
            Recovery &amp; Follow-up *
          </label>
          <textarea
            rows={2}
            required
            disabled={!canManage}
            value={form.recovery}
            onChange={(e) => setForm({ ...form, recovery: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#1B1612]"
          />
        </div>

        <div className="rounded-[18px] border border-[#1B1612]/10 bg-[#FBF8F3] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
              Treatment FAQs (generates JSON-LD FAQ schema automatically)
            </span>
            {canManage && (
              <button
                type="button"
                onClick={() =>
                  setForm((f) => ({ ...f, faq: [...f.faq, { q: "", a: "" }] }))
                }
                className="text-xs font-semibold text-[#A44E24] hover:underline"
              >
                + Add FAQ
              </button>
            )}
          </div>
          {form.faq.map((fItem, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-[#1B1612]/10 bg-[#F3EBDF]/45 p-3 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  disabled={!canManage}
                  placeholder="Question..."
                  value={fItem.q}
                  onChange={(e) => {
                    const next = [...form.faq];
                    next[idx] = { ...next[idx], q: e.target.value };
                    setForm({ ...form, faq: next });
                  }}
                  className="flex-1 rounded-lg border border-[#1B1612]/15 bg-[#FBF8F3] px-3 py-1.5 text-xs font-semibold text-[#1B1612]"
                />
                {canManage && form.faq.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        faq: f.faq.filter((_, i) => i !== idx),
                      }))
                    }
                    className="rounded-lg border border-[#1B1612]/15 p-1.5 text-[#1B1612]/60 hover:text-red-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <textarea
                rows={2}
                disabled={!canManage}
                placeholder="Clinical answer..."
                value={fItem.a}
                onChange={(e) => {
                  const next = [...form.faq];
                  next[idx] = { ...next[idx], a: e.target.value };
                  setForm({ ...form, faq: next });
                }}
                className="w-full rounded-lg border border-[#1B1612]/15 bg-[#FBF8F3] px-3 py-1.5 text-xs text-[#1B1612]"
              />
            </div>
          ))}
        </div>

        <AdminImageField
          label="Treatment Image"
          imageUrl={form.imageUrl}
          imageAlt={form.imageAlt}
          folder="treatments"
          disabled={!canManage}
          onChangeUrl={(url) => setForm((f) => ({ ...f, imageUrl: url }))}
          onChangeAlt={(alt) => setForm((f) => ({ ...f, imageAlt: alt }))}
        />
      </form>
    </div>
  );
}
