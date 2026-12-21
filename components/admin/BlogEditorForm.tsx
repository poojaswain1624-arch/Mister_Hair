"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ContentStatus } from "@prisma/client";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  Eye,
  History,
  RotateCcw,
} from "lucide-react";
import { RichTextEditor } from "@/components/admin/RichTextEditor";
import { slugify } from "@/lib/sanitize";
import { CmsConfirmDialog } from "@/components/admin/ui/CmsConfirmDialog";
import {
  CmsButton,
  CmsCard,
  CmsField,
  CmsInput,
  CmsStatusBadge,
  CmsTextarea,
} from "@/components/admin/ui/CmsControls";
import { CmsImageUploader } from "@/components/admin/ui/CmsImageUploader";
import { CmsToast, type CmsToastMessage } from "@/components/admin/ui/CmsToast";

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
  const [rollbackTarget, setRollbackTarget] = useState<{
    id: string;
    version: number;
  } | null>(null);
  const [toast, setToast] = useState<CmsToastMessage | null>(null);
  const [inlineError, setInlineError] = useState("");

  const currentSnapshot = useMemo(
    () =>
      JSON.stringify({
        title,
        slug,
        excerpt,
        contentHtml,
        authorName,
        categoryName,
        tagsCsv,
        featuredImageUrl,
        featuredImageAlt,
        scheduledFor,
        metaTitle,
        metaDescription,
        canonicalUrl,
        robotsIndex,
        robotsFollow,
        ogTitle,
        ogDescription,
        ogImageUrl,
        sitemapEnabled,
      }),
    [
      title,
      slug,
      excerpt,
      contentHtml,
      authorName,
      categoryName,
      tagsCsv,
      featuredImageUrl,
      featuredImageAlt,
      scheduledFor,
      metaTitle,
      metaDescription,
      canonicalUrl,
      robotsIndex,
      robotsFollow,
      ogTitle,
      ogDescription,
      ogImageUrl,
      sitemapEnabled,
    ]
  );

  const [savedSnapshot, setSavedSnapshot] = useState(currentSnapshot);
  const isDirty = currentSnapshot !== savedSnapshot;

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!isDirty) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty]);

  const slugChangedFromSaved =
    !isNew && initial.slug && slugify(slug) && slugify(slug) !== initial.slug;

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugManuallyEdited) {
      setSlug(slugify(val));
    }
  };

  const saveWithStatus = async (targetStatus: ContentStatus) => {
    setInlineError("");
    if (targetStatus === ContentStatus.SCHEDULED && !scheduledFor) {
      const msg = "Pick a schedule date & time before scheduling.";
      setInlineError(msg);
      setToast({ id: Date.now(), type: "error", text: msg });
      return;
    }

    setSaving(true);
    try {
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
        const msg = data.error || "Failed to save blog post.";
        setInlineError(msg);
        setToast({ id: Date.now(), type: "error", text: msg });
        return;
      }

      setRevisionSummary("");
      setSavedSnapshot(currentSnapshot);
      setToast({
        id: Date.now(),
        type: "success",
        text: `Saved as ${data.post.status}. Public /blog updated.`,
      });

      if (isNew) {
        router.push(`/admin/blogs/${data.post.id}`);
      } else {
        router.refresh();
      }
    } catch {
      const msg = "Network error while saving.";
      setInlineError(msg);
      setToast({ id: Date.now(), type: "error", text: msg });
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
      setToast({
        id: Date.now(),
        type: "error",
        text: data.error || "Could not create preview link.",
      });
    }
  };

  const handleConfirmRollback = async () => {
    if (!initial.id || !rollbackTarget) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/blogs/${initial.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "rollback", revisionId: rollbackTarget.id }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setToast({
          id: Date.now(),
          type: "error",
          text: data.error || "Rollback failed.",
        });
        return;
      }
      setToast({
        id: Date.now(),
        type: "success",
        text: `Restored content from v${rollbackTarget.version}. Reloading...`,
      });
      setRollbackTarget(null);
      window.location.reload();
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="space-y-6">
        {/* Sticky editor action bar */}
        <div className="sticky top-[56px] z-20 flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#DDE3E7] bg-white/95 px-5 py-3.5 shadow-xs backdrop-blur-sm sm:px-6 lg:top-[16px]">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/admin/blogs"
              className="inline-flex h-[36px] items-center gap-1.5 rounded-[8px] border border-[#DDE3E7] bg-white px-3 text-[13px] font-semibold text-[#16232B] hover:bg-[#F6F8F9]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>All blogs</span>
            </Link>
            <CmsStatusBadge status={isNew ? ContentStatus.DRAFT : initial.status} />
            {isDirty && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#B7791F]/30 bg-[#B7791F]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#B7791F]">
                <AlertTriangle className="h-3 w-3" />
                <span>Unsaved changes</span>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isNew && (
              <CmsButton
                type="button"
                size="sm"
                variant="secondary"
                onClick={handleOpenPreview}
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Preview</span>
              </CmsButton>
            )}
            <CmsButton
              type="button"
              size="sm"
              variant="secondary"
              disabled={saving}
              onClick={() => saveWithStatus(ContentStatus.DRAFT)}
            >
              Save draft
            </CmsButton>
            <CmsButton
              type="button"
              size="sm"
              variant="secondary"
              disabled={saving}
              onClick={() => saveWithStatus(ContentStatus.IN_REVIEW)}
            >
              Submit review
            </CmsButton>
            {canPublish && (
              <CmsButton
                type="button"
                size="sm"
                variant="primary"
                disabled={saving}
                onClick={() => saveWithStatus(ContentStatus.PUBLISHED)}
              >
                {saving ? "Saving..." : "Publish now"}
              </CmsButton>
            )}
          </div>
        </div>

        {inlineError && (
          <div
            role="alert"
            className="rounded-[10px] border border-[#C53030]/35 bg-[#C53030]/8 px-4 py-3 text-[13px] font-medium text-[#C53030]"
          >
            {inlineError}
          </div>
        )}

        <div className="grid grid-cols-1 items-start gap-[24px] lg:grid-cols-12">
          {/* Main Editorial Column */}
          <div className="space-y-6 lg:col-span-8">
            <CmsCard
              title="Article content"
              description="Headline, URL slug, summary excerpt, and editorial body."
            >
              <div className="grid grid-cols-1 gap-x-[24px] gap-y-[20px] md:grid-cols-12">
                <CmsField
                  label="Article title"
                  htmlFor="blog-title"
                  required
                  className="col-span-12"
                >
                  <CmsInput
                    id="blog-title"
                    type="text"
                    value={title}
                    onChange={(e) => handleTitleChange(e.target.value)}
                    placeholder="e.g., Digital Trichoscopy Before Graft Estimates"
                  />
                </CmsField>

                <CmsField label="URL slug" htmlFor="blog-slug" required className="col-span-12">
                  <div className="flex h-[44px] items-center overflow-hidden rounded-[8px] border border-[#DDE3E7] bg-white focus-within:border-[#0F4C5C] focus-within:ring-2 focus-within:ring-[#0F4C5C]/20">
                    <span className="flex h-full items-center border-r border-[#DDE3E7] bg-[#F6F8F9] px-3 text-[13px] font-medium text-[#5B6B75]">
                      /blog/
                    </span>
                    <input
                      id="blog-slug"
                      type="text"
                      value={slug}
                      onChange={(e) => {
                        setSlugManuallyEdited(true);
                        setSlug(e.target.value);
                      }}
                      className="h-full w-full bg-transparent px-[12px] text-[14px] text-[#16232B] focus:outline-none"
                    />
                  </div>
                  {slugChangedFromSaved && (
                    <label className="mt-2 flex items-center gap-2 text-[12px] font-medium text-[#0F4C5C]">
                      <input
                        type="checkbox"
                        checked={createRedirectOnSlugChange}
                        onChange={(e) =>
                          setCreateRedirectOnSlugChange(e.target.checked)
                        }
                        className="h-4 w-4 accent-[#0F4C5C]"
                      />
                      <span>
                        Create automatic 301 redirect from{" "}
                        <code>/blog/{initial.slug}</code> to{" "}
                        <code>/blog/{slugify(slug)}</code>
                      </span>
                    </label>
                  )}
                </CmsField>

                <CmsField
                  label="Excerpt / summary"
                  htmlFor="blog-excerpt"
                  required
                  className="col-span-12"
                >
                  <CmsTextarea
                    id="blog-excerpt"
                    value={excerpt}
                    onChange={(e) => setExcerpt(e.target.value)}
                    placeholder="Concise 1–2 sentence clinical summary for cards and social shares..."
                  />
                </CmsField>

                <div className="col-span-12">
                  <span className="mb-[6px] block text-[13px] font-semibold text-[#16232B]">
                    Article body <span className="text-[#E36F47]">*</span>
                  </span>
                  <RichTextEditor
                    initialHtml={contentHtml}
                    onChange={(html, json) => {
                      setContentHtml(html);
                      setContentJson(json);
                    }}
                  />
                </div>
              </div>
            </CmsCard>

            <CmsCard
              title="SEO & metadata"
              description="Override search title, meta description, canonical URL, and Open Graph tags."
            >
              <div className="grid grid-cols-1 gap-x-[24px] gap-y-[20px] md:grid-cols-12">
                <CmsField
                  label={`SEO meta title (${metaTitle.length}/65 recommended)`}
                  htmlFor="blog-meta-title"
                  className="col-span-12"
                >
                  <CmsInput
                    id="blog-meta-title"
                    type="text"
                    value={metaTitle}
                    onChange={(e) => setMetaTitle(e.target.value)}
                    placeholder="Defaults to article title if left blank"
                  />
                </CmsField>

                <CmsField
                  label={`SEO meta description (${metaDescription.length}/160 recommended)`}
                  htmlFor="blog-meta-desc"
                  className="col-span-12"
                >
                  <CmsTextarea
                    id="blog-meta-desc"
                    value={metaDescription}
                    onChange={(e) => setMetaDescription(e.target.value)}
                    placeholder="Defaults to article excerpt if left blank"
                  />
                </CmsField>

                <CmsField
                  label="Canonical URL"
                  htmlFor="blog-canonical"
                  className="col-span-12"
                >
                  <CmsInput
                    id="blog-canonical"
                    type="text"
                    value={canonicalUrl}
                    onChange={(e) => setCanonicalUrl(e.target.value)}
                    placeholder={`https://misterhair.in/blog/${slugify(slug || title)}`}
                  />
                </CmsField>

                <CmsField
                  label="Open Graph title"
                  htmlFor="blog-og-title"
                  className="col-span-12 md:col-span-6"
                >
                  <CmsInput
                    id="blog-og-title"
                    type="text"
                    value={ogTitle}
                    onChange={(e) => setOgTitle(e.target.value)}
                  />
                </CmsField>

                <CmsField
                  label="Open Graph image URL"
                  htmlFor="blog-og-image"
                  className="col-span-12 md:col-span-6"
                >
                  <CmsInput
                    id="blog-og-image"
                    type="text"
                    value={ogImageUrl}
                    onChange={(e) => setOgImageUrl(e.target.value)}
                  />
                </CmsField>

                <CmsField
                  label="Open Graph description"
                  htmlFor="blog-og-desc"
                  className="col-span-12"
                >
                  <CmsInput
                    id="blog-og-desc"
                    type="text"
                    value={ogDescription}
                    onChange={(e) => setOgDescription(e.target.value)}
                    placeholder="Defaults to SEO meta description if left blank"
                  />
                </CmsField>

                <div className="col-span-12 flex flex-wrap gap-5 pt-1">
                  <label className="inline-flex items-center gap-2 text-[13px] font-medium text-[#16232B]">
                    <input
                      type="checkbox"
                      checked={robotsIndex}
                      onChange={(e) => setRobotsIndex(e.target.checked)}
                      className="h-4 w-4 accent-[#0F4C5C]"
                    />
                    <span>Allow search indexing (index)</span>
                  </label>
                  <label className="inline-flex items-center gap-2 text-[13px] font-medium text-[#16232B]">
                    <input
                      type="checkbox"
                      checked={robotsFollow}
                      onChange={(e) => setRobotsFollow(e.target.checked)}
                      className="h-4 w-4 accent-[#0F4C5C]"
                    />
                    <span>Follow links (follow)</span>
                  </label>
                  <label className="inline-flex items-center gap-2 text-[13px] font-medium text-[#16232B]">
                    <input
                      type="checkbox"
                      checked={sitemapEnabled}
                      onChange={(e) => setSitemapEnabled(e.target.checked)}
                      className="h-4 w-4 accent-[#0F4C5C]"
                    />
                    <span>Include in XML sitemap</span>
                  </label>
                </div>
              </div>
            </CmsCard>
          </div>

          {/* Right Sidebar: Taxonomy, Featured Image, Schedule & Revisions */}
          <div className="space-y-6 lg:col-span-4">
            <CmsCard title="Publishing & attribution">
              <div className="grid grid-cols-1 gap-y-[20px]">
                <CmsField
                  label="Author / medical reviewer"
                  htmlFor="blog-author"
                  required
                >
                  <CmsInput
                    id="blog-author"
                    type="text"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="e.g., Dr. Saranya Thulasidoss"
                  />
                </CmsField>

                <CmsField label="Category" htmlFor="blog-cat">
                  <CmsInput
                    id="blog-cat"
                    type="text"
                    value={categoryName}
                    onChange={(e) => setCategoryName(e.target.value)}
                    placeholder="Diagnostics, Surgical Science, Recovery"
                  />
                </CmsField>

                <CmsField label="Tags (comma-separated)" htmlFor="blog-tags">
                  <CmsInput
                    id="blog-tags"
                    type="text"
                    value={tagsCsv}
                    onChange={(e) => setTagsCsv(e.target.value)}
                    placeholder="Sapphire FUE, Trichoscopy, Hairline"
                  />
                </CmsField>

                <CmsField label="Revision note (optional)" htmlFor="blog-rev-note">
                  <CmsInput
                    id="blog-rev-note"
                    type="text"
                    value={revisionSummary}
                    onChange={(e) => setRevisionSummary(e.target.value)}
                    placeholder="e.g., Updated medical review note"
                  />
                </CmsField>

                {canPublish && (
                  <div className="border-t border-[#DDE3E7] pt-4">
                    <CmsField label="Schedule publication" htmlFor="blog-schedule">
                      <div className="flex gap-2">
                        <CmsInput
                          id="blog-schedule"
                          type="datetime-local"
                          value={scheduledFor}
                          onChange={(e) => setScheduledFor(e.target.value)}
                        />
                        <CmsButton
                          type="button"
                          variant="secondary"
                          disabled={saving}
                          onClick={() => saveWithStatus(ContentStatus.SCHEDULED)}
                          className="shrink-0"
                        >
                          <CalendarClock className="h-4 w-4" />
                          <span>Schedule</span>
                        </CmsButton>
                      </div>
                    </CmsField>
                  </div>
                )}

                {canArchive && !isNew && initial.status !== ContentStatus.ARCHIVED && (
                  <CmsButton
                    type="button"
                    variant="danger"
                    disabled={saving}
                    onClick={() => saveWithStatus(ContentStatus.ARCHIVED)}
                    className="w-full"
                  >
                    Archive post
                  </CmsButton>
                )}
              </div>
            </CmsCard>

            <CmsCard title="Featured image">
              <CmsImageUploader
                label="Cover image"
                imageUrl={featuredImageUrl}
                imageAlt={featuredImageAlt}
                folder="blog"
                ratio="16:9"
                onChangeUrl={(url) => {
                  setFeaturedImageUrl(url);
                  setFeaturedMediaId(null);
                  if (!ogImageUrl) setOgImageUrl(url);
                }}
                onChangeAlt={(alt) => setFeaturedImageAlt(alt)}
              />
            </CmsCard>

            {!isNew && initial.revisions.length > 0 && (
              <CmsCard
                title="Revisions"
                headerActions={<History className="h-4 w-4 text-[#0F4C5C]" />}
              >
                <ul className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
                  {initial.revisions.map((rev) => (
                    <li
                      key={rev.id}
                      className="flex items-center justify-between gap-2 rounded-[8px] border border-[#DDE3E7] bg-[#F6F8F9] px-3 py-2.5 text-[12px]"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#16232B]">
                          v{rev.version} · {rev.summary || "Saved"}
                        </p>
                        <p className="text-[11px] text-[#5B6B75]">
                          {rev.authorLabel} · {rev.createdAt}
                        </p>
                      </div>
                      {canPublish && (
                        <CmsButton
                          type="button"
                          size="sm"
                          variant="secondary"
                          onClick={() =>
                            setRollbackTarget({ id: rev.id, version: rev.version })
                          }
                        >
                          <RotateCcw className="h-3 w-3" />
                          <span>Restore</span>
                        </CmsButton>
                      )}
                    </li>
                  ))}
                </ul>
              </CmsCard>
            )}
          </div>
        </div>
      </div>

      <CmsConfirmDialog
        open={rollbackTarget !== null}
        title={`Restore version v${rollbackTarget?.version ?? ""}?`}
        message="This replaces the current article body and title with that saved revision."
        confirmLabel="Restore version"
        variant="primary"
        busy={saving}
        onConfirm={handleConfirmRollback}
        onCancel={() => setRollbackTarget(null)}
      />

      <CmsToast toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}
