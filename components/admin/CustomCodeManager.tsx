"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  SnippetDevice,
  SnippetDisplayScope,
  SnippetLocation,
  SnippetType,
} from "@prisma/client";
import {
  AlertTriangle,
  Code2,
  Loader2,
  PauseCircle,
  PlayCircle,
  Plus,
  Save,
  Search,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import type { AdminCodeSnippetRecord } from "@/lib/snippet-service";
import { parsePathLines } from "@/lib/snippet-matcher";
import { CmsConfirmDialog } from "@/components/admin/ui/CmsConfirmDialog";
import {
  CmsButton,
  CmsCard,
  CmsField,
  CmsInput,
  CmsSelect,
  CmsTextarea,
} from "@/components/admin/ui/CmsControls";
import { CmsPageHeader } from "@/components/admin/ui/CmsPageHeader";
import { CmsToast, type CmsToastMessage } from "@/components/admin/ui/CmsToast";

interface SnippetFormState {
  id: string;
  name: string;
  snippetType: SnippetType;
  location: SnippetLocation;
  displayScope: SnippetDisplayScope;
  includePathsText: string;
  excludePathsText: string;
  deviceType: SnippetDevice;
  code: string;
  notes: string;
  priority: number;
  isActive: boolean;
  updatedByName?: string | null;
  updatedAt?: string;
}

type FieldErrorMap = Record<string, string>;

const TYPE_LABELS: Record<SnippetType, string> = {
  HTML: "HTML",
  JS: "JavaScript",
  CSS: "CSS",
};

const LOCATION_LABELS: Record<SnippetLocation, string> = {
  HEADER: "Header (<head>)",
  BODY_OPEN: "Body Open (top)",
  FOOTER: "Footer (bottom)",
};

const LOCATION_SHORT: Record<SnippetLocation, string> = {
  HEADER: "Head",
  BODY_OPEN: "Body",
  FOOTER: "Footer",
};

const SCOPE_LABELS: Record<SnippetDisplayScope, string> = {
  ALL_PAGES: "Site-wide (All public pages)",
  HOME: "Homepage only (/)",
  TREATMENTS: "Treatments (/treatments/*)",
  BLOG_POSTS: "Blog posts (/blog/*)",
  SPECIFIC_PATHS: "Specific URL paths",
};

const DEVICE_LABELS: Record<SnippetDevice, string> = {
  ALL: "Show on All Devices",
  DESKTOP: "Only Desktop (>= 768px)",
  MOBILE: "Only Mobile (< 768px)",
};

function toForm(item: AdminCodeSnippetRecord): SnippetFormState {
  return {
    id: item.id,
    name: item.name,
    snippetType: item.snippetType,
    location: item.location,
    displayScope: item.displayScope,
    includePathsText: item.includePaths.join("\n"),
    excludePathsText: item.excludePaths.join("\n"),
    deviceType: item.deviceType,
    code: item.code,
    notes: item.notes ?? "",
    priority: item.priority,
    isActive: item.isActive,
    updatedByName: item.updatedByName,
    updatedAt: item.updatedAt,
  };
}

function emptySnippet(nextPriority = 10): SnippetFormState {
  return {
    id: "",
    name: "",
    snippetType: SnippetType.HTML,
    location: SnippetLocation.HEADER,
    displayScope: SnippetDisplayScope.ALL_PAGES,
    includePathsText: "",
    excludePathsText: "",
    deviceType: SnippetDevice.ALL,
    code: "",
    notes: "",
    priority: nextPriority,
    isActive: true,
  };
}

export function CustomCodeManager({
  initialSnippets,
}: {
  initialSnippets: AdminCodeSnippetRecord[];
}) {
  const [snippets, setSnippets] =
    useState<AdminCodeSnippetRecord[]>(initialSnippets);
  const initialSnapshot = useMemo(
    () => (initialSnippets[0] ? toForm(initialSnippets[0]) : emptySnippet(10)),
    [initialSnippets]
  );
  const [form, setFormState] = useState<SnippetFormState>(initialSnapshot);
  const [isDirty, setIsDirty] = useState(false);
  const [search, setSearch] = useState("");
  const [filterMode, setFilterMode] = useState<
    "ALL" | "HEADER" | "FOOTER" | "PAUSED"
  >("ALL");
  const [fieldErrors, setFieldErrors] = useState<FieldErrorMap>({});
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [pendingSwitch, setPendingSwitch] = useState<SnippetFormState | null>(
    null
  );
  const [toast, setToast] = useState<CmsToastMessage | null>(null);

  const setForm: React.Dispatch<React.SetStateAction<SnippetFormState>> =
    useCallback((action) => {
      setFormState(action);
      setIsDirty(true);
    }, []);

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!isDirty) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty]);

  const filteredSnippets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return snippets.filter((item) => {
      if (filterMode === "HEADER" && item.location !== SnippetLocation.HEADER) {
        return false;
      }
      if (filterMode === "FOOTER" && item.location !== SnippetLocation.FOOTER) {
        return false;
      }
      if (filterMode === "PAUSED" && item.isActive) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        item.snippetType.toLowerCase().includes(q) ||
        (item.notes ?? "").toLowerCase().includes(q)
      );
    });
  }, [snippets, search, filterMode]);

  const applySelection = (nextForm: SnippetFormState) => {
    setFormState(nextForm);
    setIsDirty(false);
    setFieldErrors({});
    setServerError("");
  };

  const requestSwitch = (nextForm: SnippetFormState) => {
    if (isDirty) {
      setPendingSwitch(nextForm);
      return;
    }
    applySelection(nextForm);
  };

  const validateForm = (): boolean => {
    const errors: FieldErrorMap = {};
    if (form.name.trim().length < 2) {
      errors.name = "Enter a descriptive snippet name (at least 2 characters).";
    }
    if (!form.code.trim()) {
      errors.code = "Paste your HTML, JavaScript, or CSS code before saving.";
    }
    if (
      form.displayScope === SnippetDisplayScope.SPECIFIC_PATHS &&
      parsePathLines(form.includePathsText).length === 0
    ) {
      errors.includePathsText =
        "Enter at least one URL path (e.g. /contact or /treatments/*).";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const sortSnippets = (list: AdminCodeSnippetRecord[]) =>
    [...list].sort(
      (a, b) =>
        Number(b.isActive) - Number(a.isActive) ||
        a.location.localeCompare(b.location) ||
        a.priority - b.priority
    );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError("");
    if (!validateForm()) {
      setToast({
        id: Date.now(),
        type: "error",
        text: "Please check the highlighted fields before saving.",
      });
      return;
    }

    setSaving(true);
    try {
      const isEdit = Boolean(form.id);
      const res = await fetch("/api/admin/snippets", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: form.id || undefined,
          name: form.name,
          snippetType: form.snippetType,
          location: form.location,
          displayScope: form.displayScope,
          includePaths: parsePathLines(form.includePathsText),
          excludePaths: parsePathLines(form.excludePathsText),
          deviceType: form.deviceType,
          code: form.code,
          notes: form.notes || null,
          priority: Number(form.priority) || 10,
          isActive: form.isActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Failed to save custom code snippet.";
        setServerError(msg);
        setToast({ id: Date.now(), type: "error", text: msg });
        return;
      }

      const saved: AdminCodeSnippetRecord = data.snippet;
      setSnippets((prev) => {
        const exists = prev.some((s) => s.id === saved.id);
        const next = exists
          ? prev.map((s) => (s.id === saved.id ? saved : s))
          : [saved, ...prev];
        return sortSnippets(next);
      });
      applySelection(toForm(saved));
      setToast({
        id: Date.now(),
        type: "success",
        text: `Saved "${saved.name}" (${saved.isActive ? "Active" : "Paused"}). Public site updated.`,
      });
    } catch {
      const msg = "Network error while saving custom code.";
      setServerError(msg);
      setToast({ id: Date.now(), type: "error", text: msg });
    } finally {
      setSaving(false);
    }
  };

  const handleQuickToggle = async (
    target: AdminCodeSnippetRecord,
    e: React.MouseEvent
  ) => {
    e.stopPropagation();
    setTogglingId(target.id);
    try {
      const res = await fetch("/api/admin/snippets", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: target.id,
          toggleOnly: true,
          isActive: !target.isActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setToast({
          id: Date.now(),
          type: "error",
          text: data.error || "Failed to update snippet status.",
        });
        return;
      }
      const saved: AdminCodeSnippetRecord = data.snippet;
      setSnippets((prev) =>
        sortSnippets(prev.map((s) => (s.id === saved.id ? saved : s)))
      );
      if (form.id === saved.id) {
        setFormState((prev) => ({
          ...prev,
          isActive: saved.isActive,
          updatedByName: saved.updatedByName,
          updatedAt: saved.updatedAt,
        }));
      }
      setToast({
        id: Date.now(),
        type: "success",
        text: `${saved.isActive ? "Activated" : "Paused"} "${saved.name}".`,
      });
    } catch {
      setToast({
        id: Date.now(),
        type: "error",
        text: "Network error updating snippet status.",
      });
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!form.id) return;
    setDeleting(true);
    setServerError("");
    try {
      const res = await fetch(
        `/api/admin/snippets?id=${encodeURIComponent(form.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Failed to delete snippet.";
        setServerError(msg);
        setToast({ id: Date.now(), type: "error", text: msg });
        return;
      }

      const deletedName = form.name;
      const remaining = snippets.filter((s) => s.id !== form.id);
      setSnippets(remaining);
      applySelection(
        remaining[0] ? toForm(remaining[0]) : emptySnippet(10)
      );
      setDeleteDialogOpen(false);
      setToast({
        id: Date.now(),
        type: "success",
        text: `Deleted snippet "${deletedName}".`,
      });
    } catch {
      setToast({
        id: Date.now(),
        type: "error",
        text: "Network error deleting snippet.",
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <CmsPageHeader
        eyebrow="Header & footer code manager"
        title="Custom Code"
        description="Add and target HTML, JavaScript, or CSS snippets in the <head>, top of <body>, or footer across www.misterhair.in."
        actions={
          <CmsButton
            type="button"
            variant="primary"
            onClick={() =>
              requestSwitch(emptySnippet((snippets.length + 1) * 10))
            }
          >
            <Plus className="h-4 w-4" />
            <span>New snippet</span>
          </CmsButton>
        }
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        {/* Sticky left snippet list */}
        <aside className="flex flex-col rounded-[12px] border border-[#DDE3E7] bg-white lg:sticky lg:top-[32px] lg:h-[calc(100vh-64px)]">
          <div className="space-y-3 border-b border-[#DDE3E7] p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-[#16232B]">
                All snippets ({snippets.length})
              </span>
              <CmsButton
                type="button"
                size="sm"
                variant="secondary"
                onClick={() =>
                  requestSwitch(emptySnippet((snippets.length + 1) * 10))
                }
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add</span>
              </CmsButton>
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
                placeholder="Filter snippets..."
                className="h-[40px] w-full rounded-[8px] border border-[#DDE3E7] bg-[#F6F8F9] pl-9 pr-3 text-[13px] text-[#16232B] placeholder:text-[#5B6B75] focus:border-[#0F4C5C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/20"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "ALL", label: "All" },
                  { id: "HEADER", label: "Head" },
                  { id: "FOOTER", label: "Footer" },
                  { id: "PAUSED", label: "Paused" },
                ] as const
              ).map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setFilterMode(pill.id)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    filterMode === pill.id
                      ? "bg-[#0F4C5C] text-white"
                      : "bg-[#F6F8F9] text-[#5B6B75] hover:bg-[#DDE3E7]/50 hover:text-[#16232B]"
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>

          <div className="max-h-[340px] flex-1 space-y-1.5 overflow-y-auto p-3 lg:max-h-none">
            {filteredSnippets.length === 0 ? (
              <div className="px-3 py-8 text-center">
                <Code2 className="mx-auto h-6 w-6 text-[#5B6B75]/60" />
                <p className="mt-2 text-[13px] font-medium text-[#16232B]">
                  {snippets.length === 0
                    ? "No custom snippets yet"
                    : "No snippets match filter"}
                </p>
                <p className="mt-1 text-[12px] text-[#5B6B75]">
                  Add Google Tag Manager, Meta Pixel, Schema, or custom CSS.
                </p>
              </div>
            ) : (
              filteredSnippets.map((item) => {
                const selected = form.id === item.id;
                const toggling = togglingId === item.id;
                return (
                  <div
                    key={item.id}
                    onClick={() => requestSwitch(toForm(item))}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        requestSwitch(toForm(item));
                      }
                    }}
                    className={`w-full cursor-pointer rounded-[8px] border p-3 text-left transition-colors ${
                      selected
                        ? "border-[#0F4C5C] bg-[#0F4C5C]/6"
                        : "border-transparent bg-white hover:border-[#DDE3E7] hover:bg-[#F6F8F9]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0F4C5C]">
                        <span className="rounded bg-[#0F4C5C]/10 px-1.5 py-0.5">
                          {item.snippetType}
                        </span>
                        <span>· {LOCATION_SHORT[item.location]}</span>
                      </span>

                      <button
                        type="button"
                        onClick={(e) => handleQuickToggle(item, e)}
                        disabled={toggling}
                        title={
                          item.isActive
                            ? "Click to pause snippet"
                            : "Click to activate snippet"
                        }
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                          item.isActive
                            ? "border-[#1F8A5B]/30 bg-[#1F8A5B]/12 text-[#1F8A5B] hover:bg-[#1F8A5B]/20"
                            : "border-[#DDE3E7] bg-[#F6F8F9] text-[#5B6B75] hover:bg-[#DDE3E7]/60"
                        }`}
                      >
                        {toggling ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : item.isActive ? (
                          <PlayCircle className="h-3 w-3" />
                        ) : (
                          <PauseCircle className="h-3 w-3" />
                        )}
                        <span>{item.isActive ? "Active" : "Paused"}</span>
                      </button>
                    </div>

                    <p className="mt-1.5 truncate text-[14px] font-semibold text-[#16232B]">
                      {item.name}
                    </p>
                    <p className="mt-0.5 truncate text-[12px] text-[#5B6B75]">
                      {SCOPE_LABELS[item.displayScope]} · #{item.priority}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* Right editor form */}
        <form
          onSubmit={handleSave}
          noValidate
          className="w-full max-w-[900px] min-w-0 space-y-5"
        >
          {/* Sticky form header */}
          <div className="sticky top-[56px] z-20 rounded-[12px] border border-[#DDE3E7] bg-white/95 px-5 py-3.5 shadow-xs backdrop-blur-sm sm:px-6 lg:top-[16px]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-[18px] font-bold text-[#16232B]">
                    {form.name || "New custom code snippet"}
                  </h2>
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                      form.isActive
                        ? "border-[#1F8A5B]/25 bg-[#1F8A5B]/12 text-[#1F8A5B]"
                        : "border-[#DDE3E7] bg-[#F6F8F9] text-[#5B6B75]"
                    }`}
                  >
                    {form.isActive ? "Active" : "Paused"}
                  </span>
                  {isDirty && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#B7791F]/30 bg-[#B7791F]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#B7791F]">
                      <AlertTriangle className="h-3 w-3" />
                      <span>Unsaved changes</span>
                    </span>
                  )}
                </div>
                {form.updatedAt ? (
                  <p className="mt-0.5 text-[12px] text-[#5B6B75]">
                    {form.updatedByName
                      ? `Last edited by ${form.updatedByName} · `
                      : "Last edited · "}
                    {new Date(form.updatedAt).toLocaleDateString("en-IN")}
                  </p>
                ) : (
                  <p className="mt-0.5 text-[12px] text-[#5B6B75]">
                    Configure placement, URL rules, device display, and code below.
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {form.id && (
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
                <CmsButton
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={saving}
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>{saving ? "Saving..." : "Save snippet"}</span>
                </CmsButton>
              </div>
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

          {/* Card 1: Basic settings */}
          <CmsCard
            title="Snippet details"
            description="Label your script or stylesheet, choose the code format, and control execution priority."
          >
            <div className="grid grid-cols-1 gap-x-[24px] gap-y-[20px] md:grid-cols-12">
              <CmsField
                label="Snippet name"
                htmlFor="snippet-name"
                required
                error={fieldErrors.name}
                className="col-span-12 md:col-span-6"
              >
                <CmsInput
                  id="snippet-name"
                  type="text"
                  required
                  hasError={Boolean(fieldErrors.name)}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Google Tag Manager, Meta Pixel, Custom CSS"
                />
              </CmsField>

              <CmsField
                label="Snippet type"
                htmlFor="snippet-type"
                required
                className="col-span-12 md:col-span-3"
              >
                <CmsSelect
                  id="snippet-type"
                  value={form.snippetType}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      snippetType: e.target.value as SnippetType,
                    })
                  }
                >
                  {Object.entries(TYPE_LABELS).map(([val, label]) => (
                    <option key={val} value={val}>
                      {label}
                    </option>
                  ))}
                </CmsSelect>
              </CmsField>

              <CmsField
                label="Status"
                htmlFor="snippet-status"
                className="col-span-12 md:col-span-3"
              >
                <CmsSelect
                  id="snippet-status"
                  value={form.isActive ? "active" : "paused"}
                  onChange={(e) =>
                    setForm({ ...form, isActive: e.target.value === "active" })
                  }
                >
                  <option value="active">Active (Live)</option>
                  <option value="paused">Inactive (Paused)</option>
                </CmsSelect>
              </CmsField>

              <CmsField
                label="Load priority"
                htmlFor="snippet-priority"
                hint="Lower numbers load first (default 10)."
                className="col-span-12 md:col-span-3"
              >
                <CmsInput
                  id="snippet-priority"
                  type="number"
                  min={1}
                  max={999}
                  value={form.priority}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      priority: Number.parseInt(e.target.value, 10) || 10,
                    })
                  }
                />
              </CmsField>

              <CmsField
                label="Internal notes (optional)"
                htmlFor="snippet-notes"
                hint="Visible only inside /admin."
                className="col-span-12 md:col-span-9"
              >
                <CmsInput
                  id="snippet-notes"
                  type="text"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Why this code is added, who requested it, or campaign ID"
                />
              </CmsField>
            </div>
          </CmsCard>

          {/* Card 2: Placement & targeting */}
          <CmsCard
            title="Placement & display rules"
            description="Choose where in the HTML document the snippet renders and which pages or devices receive it."
          >
            <div className="grid grid-cols-1 gap-x-[24px] gap-y-[20px] md:grid-cols-12">
              <CmsField
                label="Location"
                htmlFor="snippet-location"
                required
                className="col-span-12 md:col-span-4"
              >
                <CmsSelect
                  id="snippet-location"
                  value={form.location}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      location: e.target.value as SnippetLocation,
                    })
                  }
                >
                  {Object.entries(LOCATION_LABELS).map(([val, label]) => (
                    <option key={val} value={val}>
                      {label}
                    </option>
                  ))}
                </CmsSelect>
              </CmsField>

              <CmsField
                label="Site display"
                htmlFor="snippet-scope"
                required
                className="col-span-12 md:col-span-4"
              >
                <CmsSelect
                  id="snippet-scope"
                  value={form.displayScope}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      displayScope: e.target.value as SnippetDisplayScope,
                    })
                  }
                >
                  {Object.entries(SCOPE_LABELS).map(([val, label]) => (
                    <option key={val} value={val}>
                      {label}
                    </option>
                  ))}
                </CmsSelect>
              </CmsField>

              <CmsField
                label="Device display"
                htmlFor="snippet-device"
                className="col-span-12 md:col-span-4"
              >
                <CmsSelect
                  id="snippet-device"
                  value={form.deviceType}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      deviceType: e.target.value as SnippetDevice,
                    })
                  }
                >
                  {Object.entries(DEVICE_LABELS).map(([val, label]) => (
                    <option key={val} value={val}>
                      {label}
                    </option>
                  ))}
                </CmsSelect>
              </CmsField>

              {form.displayScope === SnippetDisplayScope.SPECIFIC_PATHS && (
                <CmsField
                  label="Specific URL paths to include"
                  htmlFor="snippet-include"
                  required
                  error={fieldErrors.includePathsText}
                  hint="One path per line. Supports exact URLs (/contact) or wildcards (/treatments/*)."
                  className="col-span-12 md:col-span-6"
                >
                  <CmsTextarea
                    id="snippet-include"
                    hasError={Boolean(fieldErrors.includePathsText)}
                    value={form.includePathsText}
                    onChange={(e) =>
                      setForm({ ...form, includePathsText: e.target.value })
                    }
                    placeholder={"/contact\n/treatments/*"}
                    className="min-h-[110px] font-mono text-[13px]"
                  />
                </CmsField>
              )}

              <CmsField
                label="Exclude URL paths (optional)"
                htmlFor="snippet-exclude"
                hint="Paths where this snippet will never load (one per line, e.g. /privacy-policy)."
                className={
                  form.displayScope === SnippetDisplayScope.SPECIFIC_PATHS
                    ? "col-span-12 md:col-span-6"
                    : "col-span-12"
                }
              >
                <CmsTextarea
                  id="snippet-exclude"
                  value={form.excludePathsText}
                  onChange={(e) =>
                    setForm({ ...form, excludePathsText: e.target.value })
                  }
                  placeholder="/privacy-policy"
                  className="min-h-[110px] font-mono text-[13px]"
                />
              </CmsField>

              <div className="col-span-12 flex items-start gap-2.5 rounded-[8px] border border-[#0F4C5C]/20 bg-[#0F4C5C]/5 px-4 py-3 text-[12.5px] text-[#16232B]">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0F4C5C]" />
                <p>
                  <strong>Admin lockout protection:</strong> Snippets only execute on public
                  <span className="font-medium"> www.misterhair.in</span> pages. They never run
                  inside <code className="font-mono text-[#0F4C5C]">/admin</code> or{" "}
                  <code className="font-mono text-[#0F4C5C]">/api</code>, so you can always pause
                  or remove any faulty code safely.
                </p>
              </div>
            </div>
          </CmsCard>

          {/* Card 3: Code editor */}
          <CmsCard
            title="Snippet / code"
            description={
              form.snippetType === SnippetType.HTML
                ? "Paste full HTML tags (<script>, <meta>, <link>, <noscript>, or JSON-LD)."
                : form.snippetType === SnippetType.JS
                  ? "Paste raw JavaScript code — <script> tags are added automatically if omitted."
                  : "Paste raw CSS rules — <style> tags are added automatically if omitted."
            }
          >
            <div className="grid grid-cols-1 gap-y-[20px]">
              <CmsField
                label={`${TYPE_LABELS[form.snippetType]} code`}
                htmlFor="snippet-code"
                required
                error={fieldErrors.code}
              >
                <CmsTextarea
                  id="snippet-code"
                  required
                  spellCheck={false}
                  hasError={Boolean(fieldErrors.code)}
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  placeholder={
                    form.snippetType === SnippetType.HTML
                      ? "<!-- Paste Google Tag Manager, Meta Pixel, or verification tags here -->"
                      : form.snippetType === SnippetType.JS
                        ? "console.log('Custom tracking initialized');"
                        : "/* .my-custom-class { color: #0F4C5C; } */"
                  }
                  className="min-h-[260px] bg-[#16232B] font-mono text-[13px] leading-relaxed text-[#F6F8F9] placeholder:text-[#DDE3E7]/45 focus:bg-[#16232B]"
                />
              </CmsField>
            </div>
          </CmsCard>
        </form>
      </div>

      {/* Confirm delete dialog */}
      <CmsConfirmDialog
        open={deleteDialogOpen}
        title="Delete custom code snippet?"
        message={`"${form.name}" will be permanently removed from ${LOCATION_LABELS[form.location]} and stopped on www.misterhair.in immediately.`}
        confirmLabel="Delete snippet"
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteDialogOpen(false)}
      />

      {/* Unsaved changes switch warning */}
      <CmsConfirmDialog
        open={Boolean(pendingSwitch)}
        title="Discard unsaved changes?"
        message="You have unsaved edits in the current snippet. Switch anyway and discard your edits?"
        confirmLabel="Discard edits"
        onConfirm={() => {
          if (pendingSwitch) {
            applySelection(pendingSwitch);
            setPendingSwitch(null);
          }
        }}
        onCancel={() => setPendingSwitch(null)}
      />

      <CmsToast toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}
