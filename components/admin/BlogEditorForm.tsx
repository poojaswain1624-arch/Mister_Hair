"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ContentStatus } from "@prisma/client";
import { ArrowLeft, CalendarClock, Eye, History, RotateCcw, Upload } from "lucide-react";
import { RichTextEditor } from "@/components/admin/RichTextEditor";
import { slugify } from "@/lib/sanitize";

export interface EditorRevision {
  id: string;
  version: number;
  summary: string | null;
  createdAt: string;
  authorLabel: string;
}

export interface BlogEditorInitialData {
  id?: string;
  title: string;
  slug: string;
  excerpt: string;
  contentHtml: string;
  contentJson?: unknown;
  status: ContentStatus;
  authorName: string;
  categoryName: string;
  tagsCsv: string;
  featuredMediaId: string | null;
  featuredImageUrl: string;
  featuredImageAlt: string;
  scheduledFor: string;
  seo: {
    metaTitle: string;
    metaDescription: string;
    canonicalUrl: string;
    robotsIndex: boolean;
    robotsFollow: boolean;
    ogTitle: string;
    ogDescription: string;
    ogImageUrl: string;
    sitemapEnabled: boolean;
  };
  revisions: EditorRevision[];
}

export function BlogEditorForm({
  initial,
  canPublish,
  canArchive,
}: {
  initial: BlogEditorInitialData;
  canPublish: boolean;
  canArchive: boolean;
}) {
  const router = useRouter();
  const isNew = !initial.id;

  const [title, setTitle] = useState(initial.title);
  const [slug, setSlug] = useState(initial.slug);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(!isNew);
  const [excerpt, setExcerpt] = useState(initial.excerpt);
  const [contentHtml, setContentHtml] = useState(initial.contentHtml);
  const [contentJson, setContentJson] = useState<unknown>(initial.contentJson);
  const [authorName, setAuthorName] = useState(initial.authorName);
  const [categoryName, setCategoryName] = useState(initial.categoryName);
  const [tagsCsv, setTagsCsv] = useState(initial.tagsCsv);
  const [featuredMediaId, setFeaturedMediaId] = useState<string | null>(
    initial.featuredMediaId
  );
  const [featuredImageUrl, setFeaturedImageUrl] = useState(initial.featuredImageUrl);
  const [featuredImageAlt, setFeaturedImageAlt] = useState(initial.featuredImageAlt);
  const [scheduledFor, setScheduledFor] = useState(initial.scheduledFor);
  const [createRedirectOnSlugChange, setCreateRedirectOnSlugChange] = useState(true);
  const [revisionSummary, setRevisionSummary] = useState("");

  const [metaTitle, setMetaTitle] = useState(initial.seo.metaTitle);
  const [metaDescription, setMetaDescription] = useState(initial.seo.metaDescription);
  const [canonicalUrl, setCanonicalUrl] = useState(initial.seo.canonicalUrl);
  const [robotsIndex, setRobotsIndex] = useState(initial.seo.robotsIndex);
  const [robotsFollow, setRobotsFollow] = useState(initial.seo.robotsFollow);
  const [ogTitle, setOgTitle] = useState(initial.seo.ogTitle);
  const [ogDescription, setOgDescription] = useState(initial.seo.ogDescription);
  const [ogImageUrl, setOgImageUrl] = useState(initial.seo.ogImageUrl);
  const [sitemapEnabled, setSitemapEnabled] = useState(initial.seo.sitemapEnabled);

  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const slugChangedFromSaved =
    !isNew && initial.slug && slugify(slug) && slugify(slug) !== initial.slug;

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugManuallyEdited) {
      setSlug(slugify(val));
    }
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    setMessage(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("altText", featuredImageAlt || title || file.name);
      fd.append("folder", "blog");
      const res = await fetch("/api/admin/media", { method: "POST", body: fd });
      const data = (await res.json()) as {
        asset?: { id: string; url: string; altText: string };
        error?: string;
      };
      if (!res.ok || !data.asset) {
        setMessage({ type: "err", text: data.error || "Cover upload failed." });
        return;
      }
      setFeaturedMediaId(data.asset.id);
      setFeaturedImageUrl(data.asset.url);
      if (!featuredImageAlt) setFeaturedImageAlt(data.asset.altText);
      if (!ogImageUrl) setOgImageUrl(data.asset.url);
      setMessage({ type: "ok", text: "Featured image uploaded to Supabase Media." });
    } finally {
      setUploadingCover(false);
    }
  };

  const saveWithStatus = async (targetStatus: ContentStatus) => {
    setSaving(true);
    setMessage(null);
    try {
      if (targetStatus === ContentStatus.SCHEDULED && !scheduledFor) {
        setMessage({
          type: "err",
          text: "Pick a schedule date & time before scheduling.",
        });
        setSaving(false);
        return;
      }

      const payload = {
        title,
        slug: slugify(slug || title),
        excerpt,
        contentHtml,
        contentJson,
        authorName,
        categoryName,
        tagsCsv,
        featuredMediaId,
        featuredImageUrl: featuredImageUrl || null,
        featuredImageAlt: featuredImageAlt || title,
        targetStatus,
        scheduledFor:
          targetStatus === ContentStatus.SCHEDULED && scheduledFor
            ? new Date(scheduledFor).toISOString()
            : null,
        createRedirectOnSlugChange,
        revisionSummary: revisionSummary || undefined,
        seo: {
          metaTitle,
          metaDescription,
          canonicalUrl,
          robotsIndex,
          robotsFollow,
          ogTitle,
          ogDescription,
          ogImageUrl,
          sitemapEnabled,
        },
      };

      const endpoint = isNew ? "/api/admin/blogs" : `/api/admin/blogs/${initial.id}`;
      const method = isNew ? "POST" : "PATCH";
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        post?: { id: string; slug: string; status: ContentStatus };
        error?: string;
      };
      if (!res.ok || !data.post) {
        setMessage({ type: "err", text: data.error || "Failed to save blog post." });
        return;
      }

      setRevisionSummary("");
      setMessage({
        type: "ok",
        text: `Saved as ${data.post.status}. Public /blog updated.`,
      });

      if (isNew) {
        router.push(`/admin/blogs/${data.post.id}`);
      } else {
        router.refresh();
      }
    } catch {
      setMessage({ type: "err", text: "Network error while saving." });
    } finally {
      setSaving(false);
    }
  };

  const handleOpenPreview = async () => {
    if (!initial.id) return;
    const res = await fetch(`/api/admin/blogs/${initial.id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "preview" }),
    });
    const data = (await res.json()) as { previewUrl?: string; error?: string };
    if (res.ok && data.previewUrl) {
      window.open(data.previewUrl, "_blank", "noopener,noreferrer");
    } else {
      setMessage({ type: "err", text: data.error || "Could not create preview link." });
    }
  };

  const handleRollback = async (revisionId: string, version: number) => {
    if (!initial.id) return;
    if (!window.confirm(`Restore article content from version v${version}?`)) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/blogs/${initial.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "rollback", revisionId }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setMessage({ type: "err", text: data.error || "Rollback failed." });
        return;
      }
      setMessage({ type: "ok", text: `Restored content from v${version}. Reloading...` });
      window.location.reload();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/blogs"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#1B1612]/15 bg-[#F3EBDF]/70 px-3.5 py-2 text-xs font-semibold text-[#1B1612] hover:border-[#A44E24]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>All Blogs</span>
          </Link>
          <span className="rounded-full border border-[#A44E24]/30 bg-[#F3EBDF] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-[#A44E24]">
            {isNew ? "NEW DRAFT" : initial.status}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!isNew && (
            <button
              type="button"
              onClick={handleOpenPreview}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#1B1612]/20 bg-[#FBF8F3] px-4 py-2 text-xs font-semibold text-[#1B1612] hover:border-[#A44E24]"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Private Preview</span>
            </button>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={() => saveWithStatus(ContentStatus.DRAFT)}
            className="rounded-full border border-[#1B1612]/20 bg-[#F3EBDF] px-4 py-2 text-xs font-semibold text-[#1B1612] hover:border-[#1B1612] disabled:opacity-60"
          >
            Save Draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => saveWithStatus(ContentStatus.IN_REVIEW)}
            className="rounded-full border border-[#A44E24]/40 bg-[#FBF8F3] px-4 py-2 text-xs font-semibold text-[#A44E24] hover:bg-[#A44E24]/10 disabled:opacity-60"
          >
            Submit for Review
          </button>
          {canPublish && (
            <button
              type="button"
              disabled={saving}
              onClick={() => saveWithStatus(ContentStatus.PUBLISHED)}
              className="rounded-full bg-[#1B1612] px-5 py-2 text-xs font-semibold text-[#FBF8F3] hover:bg-[#A44E24] disabled:opacity-60"
            >
              {saving ? "Saving..." : "Publish Now"}
            </button>
          )}
        </div>
      </div>

      {message && (
        <div
          role="status"
          className={`mt-5 rounded-[16px] border px-4 py-3 text-sm ${
            message.type === "ok"
              ? "border-[#A44E24]/30 bg-[#F3EBDF] text-[#1B1612]"
              : "border-red-700/30 bg-red-50 text-red-900"
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Main Editorial Column */}
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-[24px] border border-[#1B1612]/10 bg-[#F3EBDF]/55 p-6 space-y-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#1B1612]">
                Article title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="e.g., Digital Trichoscopy Before Graft Estimates"
                className="mt-1.5 w-full rounded-[14px] border border-[#1B1612]/15 bg-[#FBF8F3] px-4 py-3 font-display text-xl text-[#1B1612]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#1B1612]">
                URL Slug *
              </label>
              <div className="mt-1.5 flex items-center overflow-hidden rounded-[14px] border border-[#1B1612]/15 bg-[#FBF8F3]">
                <span className="border-r border-[#1B1612]/10 bg-[#F3EBDF]/60 px-3 py-3 font-mono text-xs text-[#1B1612]/65">
                  /blog/
                </span>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => {
                    setSlugManuallyEdited(true);
                    setSlug(e.target.value);
                  }}
                  className="w-full bg-transparent px-3 py-3 font-mono text-xs text-[#1B1612]"
                />
              </div>
              {slugChangedFromSaved && (
                <label className="mt-2 flex items-center gap-2 text-xs text-[#A44E24]">
                  <input
                    type="checkbox"
                    checked={createRedirectOnSlugChange}
                    onChange={(e) => setCreateRedirectOnSlugChange(e.target.checked)}
                  />
                  <span>
                    Create automatic 301 redirect from{" "}
                    <code>/blog/{initial.slug}</code> to{" "}
                    <code>/blog/{slugify(slug)}</code>
                  </span>
                </label>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#1B1612]">
                Excerpt / Summary *
              </label>
              <textarea
                rows={3}
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="Concise 1–2 sentence clinical summary for cards and social shares..."
                className="mt-1.5 w-full rounded-[14px] border border-[#1B1612]/15 bg-[#FBF8F3] px-4 py-3 text-sm text-[#1B1612]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-[#1B1612]">
                Article Body *
              </label>
              <RichTextEditor
                initialHtml={contentHtml}
                onChange={(html, json) => {
                  setContentHtml(html);
                  setContentJson(json);
                }}
              />
            </div>
          </div>

          {/* SEO Metadata Card */}
          <div className="rounded-[24px] border border-[#1B1612]/10 bg-[#F3EBDF]/55 p-6 space-y-4">
            <h2 className="font-display text-2xl font-medium text-[#1B1612]">
              SEO & Metadata
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#1B1612]">
                  SEO Meta Title ({metaTitle.length}/65 recommended)
                </label>
                <input
                  type="text"
                  value={metaTitle}
                  onChange={(e) => setMetaTitle(e.target.value)}
                  placeholder="Defaults to article title if left blank"
                  className="mt-1.5 w-full rounded-[14px] border border-[#1B1612]/15 bg-[#FBF8F3] px-4 py-2.5 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#1B1612]">
                  SEO Meta Description ({metaDescription.length}/160 recommended)
                </label>
                <textarea
                  rows={2}
                  value={metaDescription}
                  onChange={(e) => setMetaDescription(e.target.value)}
                  placeholder="Defaults to article excerpt if left blank"
                  className="mt-1.5 w-full rounded-[14px] border border-[#1B1612]/15 bg-[#FBF8F3] px-4 py-2.5 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#1B1612]">
                  Canonical URL
                </label>
                <input
                  type="text"
                  value={canonicalUrl}
                  onChange={(e) => setCanonicalUrl(e.target.value)}
                  placeholder={`https://misterhair.in/blog/${slugify(slug || title)}`}
                  className="mt-1.5 w-full rounded-[14px] border border-[#1B1612]/15 bg-[#FBF8F3] px-4 py-2.5 font-mono text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#1B1612]">
                  Open Graph Title
                </label>
                <input
                  type="text"
                  value={ogTitle}
                  onChange={(e) => setOgTitle(e.target.value)}
                  className="mt-1.5 w-full rounded-[14px] border border-[#1B1612]/15 bg-[#FBF8F3] px-4 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#1B1612]">
                  Open Graph Image URL
                </label>
                <input
                  type="text"
                  value={ogImageUrl}
                  onChange={(e) => setOgImageUrl(e.target.value)}
                  className="mt-1.5 w-full rounded-[14px] border border-[#1B1612]/15 bg-[#FBF8F3] px-4 py-2.5 font-mono text-xs"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#1B1612]">
                  Open Graph Description
                </label>
                <input
                  type="text"
                  value={ogDescription}
                  onChange={(e) => setOgDescription(e.target.value)}
                  placeholder="Defaults to SEO meta description if left blank"
                  className="mt-1.5 w-full rounded-[14px] border border-[#1B1612]/15 bg-[#FBF8F3] px-4 py-2.5 text-sm"
                />
              </div>

              <div className="flex flex-wrap gap-5 pt-2 sm:col-span-2">
                <label className="inline-flex items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={robotsIndex}
                    onChange={(e) => setRobotsIndex(e.target.checked)}
                  />
                  Allow Search Indexing (`index`)
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={robotsFollow}
                    onChange={(e) => setRobotsFollow(e.target.checked)}
                  />
                  Follow Links (`follow`)
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={sitemapEnabled}
                    onChange={(e) => setSitemapEnabled(e.target.checked)}
                  />
                  Include in XML Sitemap
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Right Sidebar: Taxonomy, Featured Image, Schedule & Revisions */}
        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-[24px] border border-[#1B1612]/10 bg-[#F3EBDF]/55 p-6 space-y-4">
            <h2 className="font-display text-xl font-medium text-[#1B1612]">
              Publishing & Attribution
            </h2>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#1B1612]">
                Author / Medical Reviewer *
              </label>
              <input
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="e.g., Dr. Saranya Thulasidoss"
                className="mt-1.5 w-full rounded-[14px] border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#1B1612]">
                Category
              </label>
              <input
                type="text"
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
                placeholder="Diagnostics, Surgical Science, Recovery"
                className="mt-1.5 w-full rounded-[14px] border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#1B1612]">
                Tags (comma-separated)
              </label>
              <input
                type="text"
                value={tagsCsv}
                onChange={(e) => setTagsCsv(e.target.value)}
                placeholder="Sapphire FUE, Trichoscopy, Hairline"
                className="mt-1.5 w-full rounded-[14px] border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#1B1612]">
                Revision note (optional)
              </label>
              <input
                type="text"
                value={revisionSummary}
                onChange={(e) => setRevisionSummary(e.target.value)}
                placeholder="e.g., Updated medical review note"
                className="mt-1.5 w-full rounded-[14px] border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm"
              />
            </div>

            {canPublish && (
              <div className="border-t border-[#1B1612]/10 pt-4">
                <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#1B1612]">
                  Schedule Publication
                </label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    type="datetime-local"
                    value={scheduledFor}
                    onChange={(e) => setScheduledFor(e.target.value)}
                    className="w-full rounded-[12px] border border-[#1B1612]/15 bg-[#FBF8F3] px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => saveWithStatus(ContentStatus.SCHEDULED)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-[12px] border border-[#1B1612]/20 bg-[#FBF8F3] px-3 py-2 text-xs font-semibold hover:border-[#A44E24]"
                  >
                    <CalendarClock className="h-3.5 w-3.5" />
                    <span>Schedule</span>
                  </button>
                </div>
              </div>
            )}

            {canArchive && !isNew && initial.status !== ContentStatus.ARCHIVED && (
              <button
                type="button"
                disabled={saving}
                onClick={() => saveWithStatus(ContentStatus.ARCHIVED)}
                className="w-full rounded-full border border-red-700/25 px-4 py-2 text-xs font-semibold text-red-800 hover:bg-red-50"
              >
                Archive Post
              </button>
            )}
          </div>

          {/* Featured Image */}
          <div className="rounded-[24px] border border-[#1B1612]/10 bg-[#F3EBDF]/55 p-6 space-y-4">
            <h2 className="font-display text-xl font-medium text-[#1B1612]">
              Featured Image
            </h2>

            {featuredImageUrl && (
              <div className="overflow-hidden rounded-[16px] border border-[#1B1612]/10 bg-[#1B1612]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={featuredImageUrl}
                  alt={featuredImageAlt || title}
                  className="aspect-[16/10] w-full object-cover"
                />
              </div>
            )}

            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-full border border-dashed border-[#A44E24]/50 bg-[#FBF8F3] px-4 py-2.5 text-xs font-semibold text-[#A44E24] hover:bg-[#A44E24]/5">
              <Upload className="h-3.5 w-3.5" />
              <span>{uploadingCover ? "Uploading..." : "Upload New Cover Image"}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={handleCoverUpload}
                className="hidden"
              />
            </label>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#1B1612]">
                Image URL
              </label>
              <input
                type="text"
                value={featuredImageUrl}
                onChange={(e) => {
                  setFeaturedImageUrl(e.target.value);
                  setFeaturedMediaId(null);
                }}
                placeholder="/assets/blog-01.webp or Supabase URL"
                className="mt-1.5 w-full rounded-[14px] border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2 font-mono text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#1B1612]">
                Alt Text (accessibility & SEO)
              </label>
              <input
                type="text"
                value={featuredImageAlt}
                onChange={(e) => setFeaturedImageAlt(e.target.value)}
                placeholder="Describe the image accurately"
                className="mt-1.5 w-full rounded-[14px] border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          {/* Revision History */}
          {!isNew && initial.revisions.length > 0 && (
            <div className="rounded-[24px] border border-[#1B1612]/10 bg-[#F3EBDF]/55 p-6">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-[#A44E24]" />
                <h2 className="font-display text-xl font-medium text-[#1B1612]">
                  Revisions
                </h2>
              </div>
              <ul className="mt-4 max-h-72 space-y-3 overflow-y-auto pr-1">
                {initial.revisions.map((rev) => (
                  <li
                    key={rev.id}
                    className="flex items-center justify-between gap-2 rounded-[14px] border border-[#1B1612]/10 bg-[#FBF8F3] px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#1B1612]">
                        v{rev.version} · {rev.summary || "Saved"}
                      </p>
                      <p className="text-[11px] text-[#1B1612]/60">
                        {rev.authorLabel} · {rev.createdAt}
                      </p>
                    </div>
                    {canPublish && (
                      <button
                        type="button"
                        onClick={() => handleRollback(rev.id, rev.version)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#1B1612]/15 px-2.5 py-1 text-[11px] font-semibold hover:border-[#A44E24] hover:text-[#A44E24]"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>Restore</span>
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
