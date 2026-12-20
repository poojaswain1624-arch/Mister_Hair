"use client";

import React, { useMemo, useState } from "react";
import { ContentStatus } from "@prisma/client";
import { ExternalLink, Loader2, Plus, Save, Search, Trash2, X } from "lucide-react";
import {
  ADMIN_INPUT_CLASS,
  ADMIN_TEXTAREA_CLASS,
  AdminField,
  AdminFormSection,
} from "@/components/admin/AdminGuideBanner";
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
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<TreatmentFormState>(
    initialTreatments[0] ? toForm(initialTreatments[0]) : emptyTreatment(1)
  );
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return treatments;
    return treatments.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.slug.toLowerCase().includes(q)
    );
  }, [treatments, search]);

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
        text: `Saved "${saved.title}" (${saved.status}). Public pages and FAQs are now live.`,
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
    <div className="mt-7 grid items-start gap-6 lg:grid-cols-12">
      {/* Left column: Treatment list */}
      <aside className="rounded-[24px] border border-[#1B1612]/10 bg-[#F3EBDF]/40 p-4 lg:col-span-4 lg:sticky lg:top-20">
        <div className="flex items-center justify-between gap-2 pb-3">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#1B1612]/65">
              {treatments.length} Treatments
            </p>
            <p className="text-[11px] text-[#1B1612]/55">Click one below to edit</p>
          </div>
          {canManage && (
            <button
              type="button"
              onClick={() => {
                setForm(emptyTreatment(treatments.length + 1));
                setBanner(null);
              }}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#1B1612] px-3.5 text-xs font-semibold text-[#FBF8F3] hover:bg-[#A44E24]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Treatment</span>
            </button>
          )}
        </div>

        <div className="relative mb-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#1B1612]/40" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search treatments..."
            className="h-9 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] pl-9 pr-3 text-xs text-[#1B1612] placeholder:text-[#1B1612]/40 focus:border-[#A44E24] focus:outline-none"
          />
        </div>

        <div className="max-h-[600px] space-y-2 overflow-y-auto pr-1">
          {filtered.map((t) => {
            const active = form.id === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setForm(toForm(t));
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
                    {t.number} · {t.category}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[10px] uppercase ${
                      t.status === ContentStatus.PUBLISHED
                        ? "bg-emerald-950/10 text-emerald-900"
                        : "bg-[#1B1612]/8 text-[#1B1612]/65"
                    }`}
                  >
                    {t.status}
                  </span>
                </div>
                <p className="mt-1 font-display text-base font-medium text-[#1B1612]">
                  {t.title}
                </p>
                <p className="mt-0.5 text-[11px] text-[#1B1612]/60">
                  {t.faqs.length} FAQ{t.faqs.length === 1 ? "" : "s"} · Order #{t.sortOrder}
                </p>
              </button>
            );
          })}
          {filtered.length === 0 && (
            <p className="py-6 text-center text-xs text-[#1B1612]/60">
              No treatments match &ldquo;{search}&rdquo;.
            </p>
          )}
        </div>
      </aside>

      {/* Right column: Treatment Editor */}
      <form
        onSubmit={handleSave}
        className="rounded-[24px] border border-[#1B1612]/10 bg-[#F3EBDF]/40 p-5 sm:p-7 space-y-5 lg:col-span-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1B1612]/10 pb-4">
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#A44E24]">
              {form.id ? "EDITING TREATMENT" : "CREATING NEW TREATMENT"}
            </p>
            <h2 className="truncate font-display text-2xl font-medium text-[#1B1612]">
              {form.title || "Untitled Treatment"}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {form.slug && form.status === ContentStatus.PUBLISHED && (
              <a
                href={`/treatments/${form.slug}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#1B1612]/20 bg-[#FBF8F3] px-3.5 text-xs font-semibold text-[#1B1612] hover:border-[#A44E24] hover:text-[#A44E24]"
              >
                <span>Preview Page</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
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
          title="1. Card & Page Basics"
          subtitle="Controls what patients see on the Homepage grid card and the top of /treatments."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField
              label="Treatment Title"
              hint="Main card heading on Homepage & /treatments."
              required
            >
              <input
                type="text"
                required
                disabled={!canManage}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className={ADMIN_INPUT_CLASS}
              />
            </AdminField>

            <AdminField
              label="Category Label"
              hint="Small copper label shown above the title (e.g. Surgical Restoration)."
              required
            >
              <input
                type="text"
                required
                disabled={!canManage}
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className={ADMIN_INPUT_CLASS}
              />
            </AdminField>

            <AdminField
              label="Website URL Slug"
              hint="Creates misterhair.in/treatments/[slug]. Leave blank to auto-generate."
            >
              <input
                type="text"
                disabled={!canManage}
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                placeholder="fue-hair-transplant"
                className={`${ADMIN_INPUT_CLASS} font-mono text-xs`}
              />
            </AdminField>

            <div className="grid grid-cols-2 gap-3">
              <AdminField
                label="Badge Number"
                hint="Corner pill on photo (01..08)."
                required
              >
                <input
                  type="text"
                  required
                  disabled={!canManage}
                  value={form.number}
                  onChange={(e) => setForm({ ...form, number: e.target.value })}
                  className={ADMIN_INPUT_CLASS}
                />
              </AdminField>

              <AdminField
                label="Display Order"
                hint="1 shows first on the grid."
              >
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
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField
              label="Visibility Status"
              hint="Published = visible to patients · Draft = saved privately."
            >
              <select
                disabled={!canManage}
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as ContentStatus })
                }
                className={ADMIN_INPUT_CLASS}
              >
                <option value={ContentStatus.PUBLISHED}>Published (Live on Website)</option>
                <option value={ContentStatus.DRAFT}>Draft (Hidden from Website)</option>
                <option value={ContentStatus.ARCHIVED}>Archived</option>
              </select>
            </AdminField>

            <AdminField
              label="Sessions & Downtime Summary"
              hint="Shown at the bottom of the card & inside Protocol Cadence box."
              required
            >
              <input
                type="text"
                required
                disabled={!canManage}
                value={form.sessionsDowntime}
                onChange={(e) =>
                  setForm({ ...form, sessionsDowntime: e.target.value })
                }
                className={ADMIN_INPUT_CLASS}
              />
            </AdminField>
          </div>

          <AdminField
            label="Short Card Summary"
            hint="2-line description shown on the treatment card and in Google search snippets."
            required
          >
            <textarea
              rows={2}
              required
              disabled={!canManage}
              value={form.shortDescription}
              onChange={(e) =>
                setForm({ ...form, shortDescription: e.target.value })
              }
              className={ADMIN_TEXTAREA_CLASS}
            />
          </AdminField>
        </AdminFormSection>

        <AdminFormSection
          title="2. Detailed Treatment Page Content"
          subtitle="Appears when a patient opens the treatment page (/treatments/[slug])."
        >
          <AdminField
            label="Clinical Overview"
            hint="Main explanation paragraph under the hero on the treatment detail page."
            required
          >
            <textarea
              rows={3}
              required
              disabled={!canManage}
              value={form.overview}
              onChange={(e) => setForm({ ...form, overview: e.target.value })}
              className={ADMIN_TEXTAREA_CLASS}
            />
          </AdminField>

          <AdminField
            label="Protocol Cadence Note"
            hint="Short clinical note shown inside the booking card next to the treatment photo."
          >
            <input
              type="text"
              disabled={!canManage}
              value={form.protocolNote}
              onChange={(e) => setForm({ ...form, protocolNote: e.target.value })}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminField>

          <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-[#1B1612]">
                  Typical Candidacy Points
                </p>
                <p className="text-[11px] text-[#1B1612]/60">
                  Bullet points telling patients who this treatment is best suited for.
                </p>
              </div>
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
                  placeholder={`Candidacy point ${idx + 1}...`}
                  className={ADMIN_INPUT_CLASS}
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
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#1B1612]/15 text-[#1B1612]/60 hover:text-red-700"
                    title="Remove bullet"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="space-y-2.5 pt-2">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-[#1B1612]">
                  Step-by-Step Clinical Sequence
                </p>
                <p className="text-[11px] text-[#1B1612]/60">
                  Shown as numbered step cards (Step 01, Step 02...) explaining how the procedure works.
                </p>
              </div>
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
                className="rounded-xl border border-[#1B1612]/10 bg-[#F3EBDF]/35 p-3 space-y-2"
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
                    className={`${ADMIN_INPUT_CLASS} h-9 font-semibold`}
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
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] text-[#1B1612]/60 hover:text-red-700"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <textarea
                  rows={2}
                  disabled={!canManage}
                  placeholder="Step description..."
                  value={step.detail}
                  onChange={(e) => {
                    const next = [...form.steps];
                    next[idx] = { ...next[idx], detail: e.target.value };
                    setForm({ ...form, steps: next });
                  }}
                  className={ADMIN_TEXTAREA_CLASS}
                />
              </div>
            ))}
          </div>

          <AdminField
            label="Recovery & Follow-up Guidance"
            hint="Displayed in the dark highlight callout box near the bottom of the page."
            required
          >
            <textarea
              rows={2}
              required
              disabled={!canManage}
              value={form.recovery}
              onChange={(e) => setForm({ ...form, recovery: e.target.value })}
              className={ADMIN_TEXTAREA_CLASS}
            />
          </AdminField>
        </AdminFormSection>

        <AdminFormSection
          title="3. Treatment FAQs & Photo"
          subtitle="Patient questions added here also generate Google FAQ rich snippets automatically."
        >
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-[#1B1612]">
                Frequently Asked Questions
              </p>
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
                className="rounded-xl border border-[#1B1612]/10 bg-[#F3EBDF]/35 p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    disabled={!canManage}
                    placeholder="Question asked by patients..."
                    value={fItem.q}
                    onChange={(e) => {
                      const next = [...form.faq];
                      next[idx] = { ...next[idx], q: e.target.value };
                      setForm({ ...form, faq: next });
                    }}
                    className={`${ADMIN_INPUT_CLASS} h-9 font-semibold`}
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
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] text-[#1B1612]/60 hover:text-red-700"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <textarea
                  rows={2}
                  disabled={!canManage}
                  placeholder="Clear, accurate clinical answer..."
                  value={fItem.a}
                  onChange={(e) => {
                    const next = [...form.faq];
                    next[idx] = { ...next[idx], a: e.target.value };
                    setForm({ ...form, faq: next });
                  }}
                  className={ADMIN_TEXTAREA_CLASS}
                />
              </div>
            ))}
          </div>

          <AdminImageField
            label="Treatment Photograph"
            hint="Displayed on the card and as the arched hero photo on the treatment page."
            imageUrl={form.imageUrl}
            imageAlt={form.imageAlt}
            folder="treatments"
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
