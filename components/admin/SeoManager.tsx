"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRightLeft,
  Globe,
  Loader2,
  Pencil,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import type { GlobalSeoSettingsData } from "@/lib/engagement-service";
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
  const [settings, setSettingsState] =
    useState<GlobalSeoSettingsData>(initialSettings);
  const [isDirty, setIsDirty] = useState(false);

  const setSettings: React.Dispatch<React.SetStateAction<GlobalSeoSettingsData>> =
    useCallback((action) => {
      setSettingsState(action);
      setIsDirty(true);
    }, []);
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
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    fromPath: string;
  } | null>(null);
  const [deletingRedirect, setDeletingRedirect] = useState(false);
  const [toast, setToast] = useState<CmsToastMessage | null>(null);

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!isDirty) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageSeo) return;
    setSavingSettings(true);
    try {
      const res = await fetch("/api/admin/seo", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = await res.json();
      if (!res.ok) {
        setToast({
          id: Date.now(),
          type: "error",
          text: data.error || "Failed to save SEO settings.",
        });
        return;
      }
      setIsDirty(false);
      setToast({
        id: Date.now(),
        type: "success",
        text: "Saved global SEO & site settings. Metadata revalidated across the site.",
      });
    } catch {
      setToast({
        id: Date.now(),
        type: "error",
        text: "Network error saving SEO settings.",
      });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveRedirect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageRedirects) return;
    setSavingRedirect(true);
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
        setToast({
          id: Date.now(),
          type: "error",
          text: data.error || "Failed to save redirect rule.",
        });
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
      setToast({
        id: Date.now(),
        type: "success",
        text: `Saved ${saved.statusCode} redirect: ${saved.fromPath} → ${saved.toPath}`,
      });
    } catch {
      setToast({
        id: Date.now(),
        type: "error",
        text: "Network error saving redirect.",
      });
    } finally {
      setSavingRedirect(false);
    }
  };

  const handleToggleRedirect = async (rule: AdminRedirectRecord) => {
    if (!canManageRedirects) return;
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
        setToast({
          id: Date.now(),
          type: "error",
          text: data.error || "Failed to update redirect.",
        });
        return;
      }
      const saved: AdminRedirectRecord = data.redirect;
      setRedirects((prev) => prev.map((r) => (r.id === saved.id ? saved : r)));
    } catch {
      setToast({
        id: Date.now(),
        type: "error",
        text: "Network error updating redirect.",
      });
    }
  };

  const handleConfirmDeleteRedirect = async () => {
    if (!canManageRedirects || !deleteTarget) return;
    setDeletingRedirect(true);
    try {
      const res = await fetch(
        `/api/admin/seo?id=${encodeURIComponent(deleteTarget.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) {
        setToast({
          id: Date.now(),
          type: "error",
          text: data.error || "Failed to delete redirect.",
        });
        return;
      }
      setRedirects((prev) => prev.filter((r) => r.id !== deleteTarget.id));
      if (redirectForm.id === deleteTarget.id) {
        setRedirectForm({
          id: "",
          fromPath: "",
          toPath: "",
          statusCode: 301,
          isActive: true,
        });
      }
      setToast({
        id: Date.now(),
        type: "success",
        text: `Deleted redirect for ${deleteTarget.fromPath}.`,
      });
      setDeleteTarget(null);
    } catch {
      setToast({
        id: Date.now(),
        type: "error",
        text: "Network error deleting redirect.",
      });
    } finally {
      setDeletingRedirect(false);
    }
  };

  return (
    <>
      <CmsPageHeader
        eyebrow="Search & migration controls"
        title="Global SEO & 301 redirects"
        description="Configure sitewide search metadata, contact details, tracking IDs, social URLs, and 301/302 URL redirects."
        actions={
          <div className="flex flex-wrap gap-2">
            {canManageSeo && (
              <CmsButton
                type="button"
                size="sm"
                variant={tab === "global" ? "primary" : "secondary"}
                onClick={() => setTab("global")}
              >
                <Globe className="h-4 w-4" />
                <span>Global SEO &amp; defaults</span>
              </CmsButton>
            )}
            {canManageRedirects && (
              <CmsButton
                type="button"
                size="sm"
                variant={tab === "redirects" ? "primary" : "secondary"}
                onClick={() => setTab("redirects")}
              >
                <ArrowRightLeft className="h-4 w-4" />
                <span>301 / 302 redirects ({redirects.length})</span>
              </CmsButton>
            )}
          </div>
        }
      />

      {tab === "global" && canManageSeo && (
        <form onSubmit={handleSaveSettings} className="max-w-[900px] space-y-5">
          {/* Sticky Save Header */}
          <div className="sticky top-[56px] z-20 flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#DDE3E7] bg-white/95 px-5 py-3.5 shadow-xs backdrop-blur-sm sm:px-6 lg:top-[16px]">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-[18px] font-bold text-[#16232B]">
                Sitewide SEO settings
              </h2>
              {isDirty && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#B7791F]/30 bg-[#B7791F]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#B7791F]">
                  <AlertTriangle className="h-3 w-3" />
                  <span>Unsaved changes</span>
                </span>
              )}
            </div>

            <CmsButton
              type="submit"
              variant="primary"
              size="sm"
              disabled={savingSettings}
            >
              {savingSettings ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              <span>{savingSettings ? "Saving..." : "Save global settings"}</span>
            </CmsButton>
          </div>

          {/* Card 1: Metadata */}
          <CmsCard
            title="Metadata"
            description="Default page titles, descriptions, social share image, and search indexing preference."
          >
            <div className="grid grid-cols-1 gap-x-[24px] gap-y-[20px] md:grid-cols-12">
              <CmsField
                label="Site name"
                htmlFor="seo-site-name"
                required
                className="col-span-12 md:col-span-6"
              >
                <CmsInput
                  id="seo-site-name"
                  type="text"
                  required
                  value={settings.siteName}
                  onChange={(e) =>
                    setSettings({ ...settings, siteName: e.target.value })
                  }
                />
              </CmsField>

              <CmsField
                label="Title template"
                htmlFor="seo-template"
                required
                className="col-span-12 md:col-span-6"
              >
                <CmsInput
                  id="seo-template"
                  type="text"
                  required
                  value={settings.titleTemplate}
                  onChange={(e) =>
                    setSettings({ ...settings, titleTemplate: e.target.value })
                  }
                  placeholder="%s | Mister Hair"
                />
              </CmsField>

              <CmsField
                label="Default homepage title"
                htmlFor="seo-default-title"
                required
                className="col-span-12"
              >
                <CmsInput
                  id="seo-default-title"
                  type="text"
                  required
                  value={settings.defaultTitle}
                  onChange={(e) =>
                    setSettings({ ...settings, defaultTitle: e.target.value })
                  }
                />
              </CmsField>

              <CmsField
                label="Default meta description"
                htmlFor="seo-default-desc"
                required
                className="col-span-12"
              >
                <CmsTextarea
                  id="seo-default-desc"
                  required
                  value={settings.defaultDescription}
                  onChange={(e) =>
                    setSettings({ ...settings, defaultDescription: e.target.value })
                  }
                />
              </CmsField>

              <CmsField
                label="Default Open Graph image path / URL"
                htmlFor="seo-og-img"
                required
                className="col-span-12"
              >
                <CmsInput
                  id="seo-og-img"
                  type="text"
                  required
                  value={settings.defaultOgImageUrl}
                  onChange={(e) =>
                    setSettings({ ...settings, defaultOgImageUrl: e.target.value })
                  }
                />
              </CmsField>

              <div className="col-span-12">
                <label className="inline-flex cursor-pointer items-center gap-2.5 text-[13px] font-semibold text-[#16232B]">
                  <input
                    type="checkbox"
                    checked={settings.robotsAllowIndex}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        robotsAllowIndex: e.target.checked,
                      })
                    }
                    className="h-4 w-4 accent-[#0F4C5C]"
                  />
                  <span>
                    Allow search engines to index public pages (robots: index, follow)
                  </span>
                </label>
              </div>
            </div>
          </CmsCard>

          {/* Card 2: Contact */}
          <CmsCard
            title="Contact"
            description="Clinic phone, WhatsApp triage number, and primary email address."
          >
            <div className="grid grid-cols-1 gap-x-[24px] gap-y-[20px] md:grid-cols-12">
              <CmsField
                label="Contact phone display"
                htmlFor="seo-phone"
                required
                className="col-span-12 md:col-span-4"
              >
                <CmsInput
                  id="seo-phone"
                  type="text"
                  required
                  value={settings.phoneDisplay}
                  onChange={(e) =>
                    setSettings({ ...settings, phoneDisplay: e.target.value })
                  }
                />
              </CmsField>

              <CmsField
                label="WhatsApp number"
                htmlFor="seo-wa"
                required
                className="col-span-12 md:col-span-4"
              >
                <CmsInput
                  id="seo-wa"
                  type="text"
                  required
                  value={settings.whatsappNumber}
                  onChange={(e) =>
                    setSettings({ ...settings, whatsappNumber: e.target.value })
                  }
                />
              </CmsField>

              <CmsField
                label="Clinic email"
                htmlFor="seo-email"
                required
                className="col-span-12 md:col-span-4"
              >
                <CmsInput
                  id="seo-email"
                  type="email"
                  required
                  value={settings.contactEmail}
                  onChange={(e) =>
                    setSettings({ ...settings, contactEmail: e.target.value })
                  }
                />
              </CmsField>
            </div>
          </CmsCard>

          {/* Card 3: Tracking */}
          <CmsCard
            title="Tracking"
            description="Search Console verification and analytics measurement IDs."
          >
            <div className="grid grid-cols-1 gap-x-[24px] gap-y-[20px] md:grid-cols-12">
              <CmsField
                label="Google Site Verification"
                htmlFor="seo-gsc"
                className="col-span-12 md:col-span-4"
              >
                <CmsInput
                  id="seo-gsc"
                  type="text"
                  value={settings.googleSiteVerification}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      googleSiteVerification: e.target.value,
                    })
                  }
                  placeholder="Verification token..."
                />
              </CmsField>

              <CmsField
                label="Google Analytics ID (GA4)"
                htmlFor="seo-ga4"
                className="col-span-12 md:col-span-4"
              >
                <CmsInput
                  id="seo-ga4"
                  type="text"
                  value={settings.googleAnalyticsId}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      googleAnalyticsId: e.target.value,
                    })
                  }
                  placeholder="G-XXXXXXXXXX"
                />
              </CmsField>

              <CmsField
                label="Meta Pixel ID"
                htmlFor="seo-pixel"
                className="col-span-12 md:col-span-4"
              >
                <CmsInput
                  id="seo-pixel"
                  type="text"
                  value={settings.metaPixelId}
                  onChange={(e) =>
                    setSettings({ ...settings, metaPixelId: e.target.value })
                  }
                  placeholder="Optional pixel ID"
                />
              </CmsField>
            </div>
          </CmsCard>

          {/* Card 4: Social */}
          <CmsCard
            title="Social"
            description="Official social channel links associated with Mister Hair."
          >
            <div className="grid grid-cols-1 gap-x-[24px] gap-y-[20px] md:grid-cols-12">
              <CmsField
                label="Instagram URL"
                htmlFor="seo-ig"
                className="col-span-12 md:col-span-6"
              >
                <CmsInput
                  id="seo-ig"
                  type="text"
                  value={settings.instagramUrl}
                  onChange={(e) =>
                    setSettings({ ...settings, instagramUrl: e.target.value })
                  }
                  placeholder="https://instagram.com/..."
                />
              </CmsField>

              <CmsField
                label="YouTube URL"
                htmlFor="seo-yt"
                className="col-span-12 md:col-span-6"
              >
                <CmsInput
                  id="seo-yt"
                  type="text"
                  value={settings.youtubeUrl}
                  onChange={(e) =>
                    setSettings({ ...settings, youtubeUrl: e.target.value })
                  }
                  placeholder="https://youtube.com/..."
                />
              </CmsField>
            </div>
          </CmsCard>
        </form>
      )}

      {tab === "redirects" && canManageRedirects && (
        <div className="max-w-[1000px] space-y-5">
          <CmsCard
            title={redirectForm.id ? "Edit redirect rule" : "Add 301 / 302 redirect"}
            description="Map legacy WordPress URLs or campaign short links to active Mister Hair pages."
            headerActions={
              redirectForm.id && (
                <CmsButton
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    setRedirectForm({
                      id: "",
                      fromPath: "",
                      toPath: "",
                      statusCode: 301,
                      isActive: true,
                    })
                  }
                >
                  Cancel edit
                </CmsButton>
              )
            }
          >
            <form
              onSubmit={handleSaveRedirect}
              className="grid grid-cols-1 items-end gap-x-[24px] gap-y-[20px] md:grid-cols-12"
            >
              <CmsField
                label="Old path (from)"
                htmlFor="red-from"
                required
                className="col-span-12 md:col-span-4"
              >
                <CmsInput
                  id="red-from"
                  type="text"
                  required
                  value={redirectForm.fromPath}
                  onChange={(e) =>
                    setRedirectForm({ ...redirectForm, fromPath: e.target.value })
                  }
                  placeholder="/old-wordpress-url"
                />
              </CmsField>

              <CmsField
                label="New destination (to)"
                htmlFor="red-to"
                required
                className="col-span-12 md:col-span-4"
              >
                <CmsInput
                  id="red-to"
                  type="text"
                  required
                  value={redirectForm.toPath}
                  onChange={(e) =>
                    setRedirectForm({ ...redirectForm, toPath: e.target.value })
                  }
                  placeholder="/treatments/fue-hair-transplant"
                />
              </CmsField>

              <CmsField
                label="HTTP code"
                htmlFor="red-code"
                className="col-span-12 md:col-span-2"
              >
                <CmsSelect
                  id="red-code"
                  value={redirectForm.statusCode}
                  onChange={(e) =>
                    setRedirectForm({
                      ...redirectForm,
                      statusCode: Number(e.target.value) || 301,
                    })
                  }
                >
                  <option value={301}>301</option>
                  <option value={302}>302</option>
                </CmsSelect>
              </CmsField>

              <div className="col-span-12 md:col-span-2">
                <CmsButton
                  type="submit"
                  variant="primary"
                  disabled={savingRedirect}
                  className="w-full"
                >
                  {savingRedirect ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  <span>{redirectForm.id ? "Update" : "Add rule"}</span>
                </CmsButton>
              </div>
            </form>
          </CmsCard>

          <CmsCard
            title={`Active & paused rules (${redirects.length})`}
            description="Hits update in real time when visitors or search engines hit legacy paths."
          >
            {redirects.length === 0 ? (
              <p className="py-6 text-center text-[14px] text-[#5B6B75]">
                No URL redirects configured yet. Add any legacy WordPress URLs above.
              </p>
            ) : (
              <div className="divide-y divide-[#DDE3E7]">
                {redirects.map((rule) => (
                  <div
                    key={rule.id}
                    className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-[13px]">
                        <span className="rounded-md border border-[#DDE3E7] bg-[#F6F8F9] px-2 py-0.5 text-[11px] font-semibold text-[#16232B]">
                          {rule.statusCode}
                        </span>
                        <span className="font-semibold text-[#16232B]">
                          {rule.fromPath}
                        </span>
                        <span className="text-[#E36F47]">→</span>
                        <span className="truncate text-[#5B6B75]">{rule.toPath}</span>
                      </div>
                      <p className="text-[12px] text-[#5B6B75]">
                        Hits: {rule.hitCount}
                        {rule.lastHitAt
                          ? ` · Last hit ${new Date(rule.lastHitAt).toLocaleDateString("en-IN")}`
                          : ""}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleRedirect(rule)}
                        className={`rounded-full border px-3 py-1 text-[12px] font-semibold transition-colors ${
                          rule.isActive
                            ? "border-[#1F8A5B]/30 bg-[#1F8A5B]/10 text-[#1F8A5B]"
                            : "border-[#DDE3E7] bg-[#F6F8F9] text-[#5B6B75]"
                        }`}
                      >
                        {rule.isActive ? "Active" : "Paused"}
                      </button>
                      <CmsButton
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          setRedirectForm({
                            id: rule.id,
                            fromPath: rule.fromPath,
                            toPath: rule.toPath,
                            statusCode: rule.statusCode,
                            isActive: rule.isActive,
                          })
                        }
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </CmsButton>
                      <CmsButton
                        type="button"
                        size="sm"
                        variant="danger"
                        onClick={() =>
                          setDeleteTarget({ id: rule.id, fromPath: rule.fromPath })
                        }
                        title="Delete redirect"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </CmsButton>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CmsCard>
        </div>
      )}

      <CmsConfirmDialog
        open={deleteTarget !== null}
        title="Delete redirect rule?"
        message={`Are you sure you want to delete the redirect from "${deleteTarget?.fromPath ?? ""}"?`}
        confirmLabel="Delete rule"
        variant="danger"
        busy={deletingRedirect}
        onConfirm={handleConfirmDeleteRedirect}
        onCancel={() => setDeleteTarget(null)}
      />

      <CmsToast toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}
