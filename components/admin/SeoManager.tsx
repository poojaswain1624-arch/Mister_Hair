"use client";

import React, { useState } from "react";
import { ArrowRightLeft, Globe, Loader2, Plus, Save, Trash2 } from "lucide-react";
import type { GlobalSeoSettingsData } from "@/lib/engagement-service";

export interface AdminRedirectRecord {
  id: string;
  fromPath: string;
  toPath: string;
  statusCode: number;
  isActive: boolean;
  hitCount: number;
  lastHitAt: string | Date | null;
}

export function SeoManager({
  initialSettings,
  initialRedirects,
  canManageSeo,
  canManageRedirects,
}: {
  initialSettings: GlobalSeoSettingsData;
  initialRedirects: AdminRedirectRecord[];
  canManageSeo: boolean;
  canManageRedirects: boolean;
}) {
  const [tab, setTab] = useState<"global" | "redirects">(
    canManageSeo ? "global" : "redirects"
  );
  const [settings, setSettings] = useState<GlobalSeoSettingsData>(initialSettings);
  const [savingSettings, setSavingSettings] = useState(false);

  const [redirects, setRedirects] =
    useState<AdminRedirectRecord[]>(initialRedirects);
  const [redirectForm, setRedirectForm] = useState({
    id: "",
    fromPath: "",
    toPath: "",
    statusCode: 301,
    isActive: true,
  });
  const [savingRedirect, setSavingRedirect] = useState(false);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageSeo) return;
    setSavingSettings(true);
    setBanner(null);
    try {
      const res = await fetch("/api/admin/seo", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "err", text: data.error || "Failed to save SEO settings." });
        return;
      }
      setBanner({
        type: "ok",
        text: "Saved global SEO & site settings. Metadata revalidated across the site.",
      });
    } catch {
      setBanner({ type: "err", text: "Network error saving SEO settings." });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveRedirect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageRedirects) return;
    setSavingRedirect(true);
    setBanner(null);
    try {
      const isEdit = Boolean(redirectForm.id);
      const res = await fetch("/api/admin/seo", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...redirectForm,
          id: redirectForm.id || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "err", text: data.error || "Failed to save redirect rule." });
        return;
      }
      const saved: AdminRedirectRecord = data.redirect;
      setRedirects((prev) => {
        const exists = prev.some((r) => r.id === saved.id);
        return exists
          ? prev.map((r) => (r.id === saved.id ? saved : r))
          : [saved, ...prev];
      });
      setRedirectForm({
        id: "",
        fromPath: "",
        toPath: "",
        statusCode: 301,
        isActive: true,
      });
      setBanner({
        type: "ok",
        text: `Saved ${saved.statusCode} redirect: ${saved.fromPath} → ${saved.toPath}`,
      });
    } catch {
      setBanner({ type: "err", text: "Network error saving redirect." });
    } finally {
      setSavingRedirect(false);
    }
  };

  const handleToggleRedirect = async (rule: AdminRedirectRecord) => {
    if (!canManageRedirects) return;
    setBanner(null);
    try {
      const res = await fetch("/api/admin/seo", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: rule.id,
          fromPath: rule.fromPath,
          toPath: rule.toPath,
          statusCode: rule.statusCode,
          isActive: !rule.isActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "err", text: data.error || "Failed to toggle redirect." });
        return;
      }
      const saved: AdminRedirectRecord = data.redirect;
      setRedirects((prev) => prev.map((r) => (r.id === saved.id ? saved : r)));
    } catch {
      setBanner({ type: "err", text: "Network error updating redirect." });
    }
  };

  const handleDeleteRedirect = async (id: string, fromPath: string) => {
    if (!canManageRedirects) return;
    if (!window.confirm(`Delete redirect rule for "${fromPath}"?`)) return;
    setBanner(null);
    try {
      const res = await fetch(`/api/admin/seo?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "err", text: data.error || "Failed to delete redirect." });
        return;
      }
      setRedirects((prev) => prev.filter((r) => r.id !== id));
      if (redirectForm.id === id) {
        setRedirectForm({
          id: "",
          fromPath: "",
          toPath: "",
          statusCode: 301,
          isActive: true,
        });
      }
      setBanner({ type: "ok", text: `Deleted redirect for ${fromPath}.` });
    } catch {
      setBanner({ type: "err", text: "Network error deleting redirect." });
    }
  };

  return (
    <div className="mt-8 space-y-6">
      <div className="flex flex-wrap gap-2">
        {canManageSeo && (
          <button
            type="button"
            onClick={() => {
              setTab("global");
              setBanner(null);
            }}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
              tab === "global"
                ? "bg-[#1B1612] text-[#FBF8F3]"
                : "border border-[#1B1612]/15 bg-[#F3EBDF]/70 text-[#1B1612]"
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            <span>Global SEO &amp; Defaults</span>
          </button>
        )}
        {canManageRedirects && (
          <button
            type="button"
            onClick={() => {
              setTab("redirects");
              setBanner(null);
            }}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
              tab === "redirects"
                ? "bg-[#1B1612] text-[#FBF8F3]"
                : "border border-[#1B1612]/15 bg-[#F3EBDF]/70 text-[#1B1612]"
            }`}
          >
            <ArrowRightLeft className="h-3.5 w-3.5" />
            <span>301 / 302 Redirects ({redirects.length})</span>
          </button>
        )}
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

      {tab === "global" && canManageSeo && (
        <form
          onSubmit={handleSaveSettings}
          className="rounded-[26px] border border-[#1B1612]/10 bg-[#F3EBDF]/45 p-6 sm:p-8 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1B1612]/10 pb-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#A44E24]">
                SITEWIDE SEO &amp; VERIFICATION
              </p>
              <h2 className="font-display text-2xl font-medium text-[#1B1612]">
                Global Metadata &amp; Tracking
              </h2>
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1B1612] px-5 py-2.5 text-xs font-semibold text-[#FBF8F3] hover:bg-[#A44E24] disabled:opacity-60"
            >
              {savingSettings ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              <span>{savingSettings ? "Saving..." : "Save Global Settings"}</span>
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
                Site Name *
              </label>
              <input
                type="text"
                required
                value={settings.siteName}
                onChange={(e) =>
                  setSettings({ ...settings, siteName: e.target.value })
                }
                className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#1B1612]"
              />
            </div>

            <div>
              <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
                Title Template *
              </label>
              <input
                type="text"
                required
                value={settings.titleTemplate}
                onChange={(e) =>
                  setSettings({ ...settings, titleTemplate: e.target.value })
                }
                placeholder="%s | Mister Hair"
                className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 font-mono text-xs text-[#1B1612]"
              />
            </div>
          </div>

          <div>
            <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
              Default Homepage Title *
            </label>
            <input
              type="text"
              required
              value={settings.defaultTitle}
              onChange={(e) =>
                setSettings({ ...settings, defaultTitle: e.target.value })
              }
              className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#1B1612]"
            />
          </div>

          <div>
            <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
              Default Meta Description *
            </label>
            <textarea
              rows={2}
              required
              value={settings.defaultDescription}
              onChange={(e) =>
                setSettings({ ...settings, defaultDescription: e.target.value })
              }
              className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#1B1612]"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
                Contact Phone Display
              </label>
              <input
                type="text"
                required
                value={settings.phoneDisplay}
                onChange={(e) =>
                  setSettings({ ...settings, phoneDisplay: e.target.value })
                }
                className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#1B1612]"
              />
            </div>
            <div>
              <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
                WhatsApp Number
              </label>
              <input
                type="text"
                required
                value={settings.whatsappNumber}
                onChange={(e) =>
                  setSettings({ ...settings, whatsappNumber: e.target.value })
                }
                className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 font-mono text-xs text-[#1B1612]"
              />
            </div>
            <div>
              <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
                Clinic Email *
              </label>
              <input
                type="email"
                required
                value={settings.contactEmail}
                onChange={(e) =>
                  setSettings({ ...settings, contactEmail: e.target.value })
                }
                className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#1B1612]"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
                Google Site Verification
              </label>
              <input
                type="text"
                value={settings.googleSiteVerification}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    googleSiteVerification: e.target.value,
                  })
                }
                placeholder="verification token..."
                className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 font-mono text-xs text-[#1B1612]"
              />
            </div>
            <div>
              <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
                Google Analytics ID (GA4)
              </label>
              <input
                type="text"
                value={settings.googleAnalyticsId}
                onChange={(e) =>
                  setSettings({ ...settings, googleAnalyticsId: e.target.value })
                }
                placeholder="G-XXXXXXXXXX"
                className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 font-mono text-xs text-[#1B1612]"
              />
            </div>
            <div>
              <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
                Default OG Image Path / URL
              </label>
              <input
                type="text"
                required
                value={settings.defaultOgImageUrl}
                onChange={(e) =>
                  setSettings({ ...settings, defaultOgImageUrl: e.target.value })
                }
                className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 font-mono text-xs text-[#1B1612]"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
                Instagram URL
              </label>
              <input
                type="text"
                value={settings.instagramUrl}
                onChange={(e) =>
                  setSettings({ ...settings, instagramUrl: e.target.value })
                }
                placeholder="https://instagram.com/..."
                className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 font-mono text-xs text-[#1B1612]"
              />
            </div>
            <div>
              <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
                YouTube URL
              </label>
              <input
                type="text"
                value={settings.youtubeUrl}
                onChange={(e) =>
                  setSettings({ ...settings, youtubeUrl: e.target.value })
                }
                placeholder="https://youtube.com/..."
                className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 font-mono text-xs text-[#1B1612]"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1B1612]">
            <input
              type="checkbox"
              checked={settings.robotsAllowIndex}
              onChange={(e) =>
                setSettings({ ...settings, robotsAllowIndex: e.target.checked })
              }
              className="h-4 w-4 accent-[#A44E24]"
            />
            <span>Allow search engines to index public pages (robots: index, follow)</span>
          </label>
        </form>
      )}

      {tab === "redirects" && canManageRedirects && (
        <div className="space-y-6">
          <form
            onSubmit={handleSaveRedirect}
            className="rounded-[26px] border border-[#1B1612]/10 bg-[#F3EBDF]/45 p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-medium text-[#1B1612]">
                {redirectForm.id ? "Edit Redirect Rule" : "Add 301 / 302 Redirect"}
              </h2>
              {redirectForm.id && (
                <button
                  type="button"
                  onClick={() =>
                    setRedirectForm({
                      id: "",
                      fromPath: "",
                      toPath: "",
                      statusCode: 301,
                      isActive: true,
                    })
                  }
                  className="text-xs font-semibold text-[#A44E24] hover:underline"
                >
                  Cancel edit
                </button>
              )}
            </div>

            <div className="grid gap-4 md:grid-cols-12 md:items-end">
              <div className="md:col-span-4">
                <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
                  Old Path (From) *
                </label>
                <input
                  type="text"
                  required
                  value={redirectForm.fromPath}
                  onChange={(e) =>
                    setRedirectForm({ ...redirectForm, fromPath: e.target.value })
                  }
                  placeholder="/old-wordpress-url"
                  className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 font-mono text-xs text-[#1B1612]"
                />
              </div>

              <div className="md:col-span-4">
                <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
                  New Destination (To) *
                </label>
                <input
                  type="text"
                  required
                  value={redirectForm.toPath}
                  onChange={(e) =>
                    setRedirectForm({ ...redirectForm, toPath: e.target.value })
                  }
                  placeholder="/treatments/fue-hair-transplant"
                  className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 font-mono text-xs text-[#1B1612]"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
                  Code
                </label>
                <select
                  value={redirectForm.statusCode}
                  onChange={(e) =>
                    setRedirectForm({
                      ...redirectForm,
                      statusCode: Number(e.target.value) || 301,
                    })
                  }
                  className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3 py-2.5 text-sm text-[#1B1612]"
                >
                  <option value={301}>301 Permanent</option>
                  <option value={302}>302 Temporary</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <button
                  type="submit"
                  disabled={savingRedirect}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#1B1612] px-4 py-2.5 text-xs font-semibold text-[#FBF8F3] hover:bg-[#A44E24] disabled:opacity-60"
                >
                  {savingRedirect ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Plus className="h-3.5 w-3.5" />
                  )}
                  <span>{redirectForm.id ? "Update" : "Add Rule"}</span>
                </button>
              </div>
            </div>
          </form>

          <div className="overflow-hidden rounded-[24px] border border-[#1B1612]/10 bg-[#FBF8F3]">
            {redirects.length === 0 ? (
              <p className="p-8 text-center text-sm text-[#1B1612]/65">
                No URL redirects configured yet. Add any legacy WordPress URLs above to preserve search equity.
              </p>
            ) : (
              <div className="divide-y divide-[#1B1612]/10">
                {redirects.map((rule) => (
                  <div
                    key={rule.id}
                    className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                        <span className="rounded-full border border-[#1B1612]/15 bg-[#F3EBDF] px-2 py-0.5 text-[10px] font-semibold">
                          {rule.statusCode}
                        </span>
                        <span className="font-semibold text-[#1B1612]">
                          {rule.fromPath}
                        </span>
                        <span className="text-[#A44E24]">→</span>
                        <span className="text-[#1B1612]/80">{rule.toPath}</span>
                      </div>
                      <p className="text-[11px] text-[#1B1612]/60">
                        Hits: {rule.hitCount}
                        {rule.lastHitAt
                          ? ` · Last hit ${new Date(rule.lastHitAt).toLocaleDateString("en-IN")}`
                          : ""}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleRedirect(rule)}
                        className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                          rule.isActive
                            ? "border border-emerald-700/30 bg-emerald-50 text-emerald-900"
                            : "border border-[#1B1612]/15 bg-[#F3EBDF] text-[#1B1612]/65"
                        }`}
                      >
                        {rule.isActive ? "Active" : "Paused"}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setRedirectForm({
                            id: rule.id,
                            fromPath: rule.fromPath,
                            toPath: rule.toPath,
                            statusCode: rule.statusCode,
                            isActive: rule.isActive,
                          })
                        }
                        className="rounded-full border border-[#1B1612]/15 px-3 py-1 text-[11px] font-semibold text-[#1B1612] hover:border-[#A44E24]"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteRedirect(rule.id, rule.fromPath)}
                        className="rounded-full border border-red-700/25 p-1.5 text-red-800 hover:bg-red-50"
                        title="Delete redirect"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
