import { ContentStatus, EnquiryStatus } from "@prisma/client";
import { siteData } from "@/data/site";
import { sendToGoogleSheet, sendToLeadSquared } from "@/lib/crm-delivery";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/rbac";

// -----------------------------------------------------------------------------
// PUBLIC TESTIMONIALS
// -----------------------------------------------------------------------------

export interface PublicTestimonial {
  id: string;
  patientName: string;
  city: string;
  treatmentLabel: string;
  rating: number;
  quote: string;
}

export async function getPublishedTestimonials(): Promise<PublicTestimonial[]> {
  try {
    const rows = await prisma.testimonial.findMany({
      where: {
        status: ContentStatus.PUBLISHED,
        consentVerified: true,
      },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    });
    return rows.map((r) => ({
      id: r.id,
      patientName: r.patientName,
      city: r.city,
      treatmentLabel: r.treatmentLabel,
      rating: r.rating,
      quote: r.quote,
    }));
  } catch (err) {
    console.error("[engagement-service] Falling back to empty testimonials:", err);
    return [];
  }
}

// -----------------------------------------------------------------------------
// ADMIN TESTIMONIALS
// -----------------------------------------------------------------------------

export interface SaveTestimonialInput {
  id?: string;
  patientName: string;
  city: string;
  treatmentLabel: string;
  rating: number;
  quote: string;
  consentVerified: boolean;
  consentRef?: string | null;
  sortOrder?: number;
  status: ContentStatus;
}

export async function listAdminTestimonials() {
  return prisma.testimonial.findMany({
    orderBy: [{ sortOrder: "asc" }, { updatedAt: "desc" }],
  });
}

export async function saveAdminTestimonial(
  input: SaveTestimonialInput,
  adminId: string
) {
  if (input.status === ContentStatus.PUBLISHED && !input.consentVerified) {
    throw new Error(
      "Written patient consent verification is required before publishing a testimonial."
    );
  }

  const existing = input.id
    ? await prisma.testimonial.findUnique({ where: { id: input.id } })
    : null;
  const isPublishing = input.status === ContentStatus.PUBLISHED;

  const data = {
    patientName: input.patientName.trim(),
    city: input.city.trim(),
    treatmentLabel: input.treatmentLabel.trim(),
    rating: Math.min(5, Math.max(1, Math.round(input.rating || 5))),
    quote: input.quote.trim(),
    consentVerified: Boolean(input.consentVerified),
    consentRef: input.consentRef?.trim() || null,
    sortOrder: Number.isFinite(input.sortOrder) ? Number(input.sortOrder) : 0,
    status: input.status,
    publishedAt: isPublishing ? existing?.publishedAt ?? new Date() : existing?.publishedAt ?? null,
    updatedById: adminId,
  };

  const saved = existing
    ? await prisma.testimonial.update({ where: { id: existing.id }, data })
    : await prisma.testimonial.create({
        data: { ...data, createdById: adminId },
      });

  await writeAuditLog({
    userId: adminId,
    action: existing ? "testimonial.update" : "testimonial.create",
    entityType: "testimonial",
    entityId: saved.id,
    summary: `${existing ? "Updated" : "Created"} testimonial from "${saved.patientName}" (${saved.status})`,
  });

  return saved;
}

export async function deleteAdminTestimonial(id: string, adminId: string) {
  const existing = await prisma.testimonial.findUnique({ where: { id } });
  if (!existing) throw new Error("NOT_FOUND");
  await prisma.testimonial.delete({ where: { id } });
  await writeAuditLog({
    userId: adminId,
    action: "testimonial.delete",
    entityType: "testimonial",
    entityId: id,
    summary: `Deleted testimonial from "${existing.patientName}"`,
  });
}

// -----------------------------------------------------------------------------
// ENQUIRY LOG & CRM RETRY
// -----------------------------------------------------------------------------

export async function listAdminEnquiries(statusFilter?: string, q?: string) {
  const trimmed = q?.trim();
  return prisma.enquirySubmission.findMany({
    where: {
      ...(statusFilter &&
      statusFilter !== "ALL" &&
      Object.values(EnquiryStatus).includes(statusFilter as EnquiryStatus)
        ? { leadStatus: statusFilter as EnquiryStatus }
        : {}),
      ...(trimmed
        ? {
            OR: [
              { name: { contains: trimmed, mode: "insensitive" } },
              { phone: { contains: trimmed, mode: "insensitive" } },
              { email: { contains: trimmed, mode: "insensitive" } },
              { preferredClinic: { contains: trimmed, mode: "insensitive" } },
              { concern: { contains: trimmed, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
}

export async function updateAdminEnquiry(
  id: string,
  input: { leadStatus: EnquiryStatus; staffNotes?: string | null },
  adminId: string
) {
  const existing = await prisma.enquirySubmission.findUnique({ where: { id } });
  if (!existing) throw new Error("NOT_FOUND");

  const updated = await prisma.enquirySubmission.update({
    where: { id },
    data: {
      leadStatus: input.leadStatus,
      staffNotes: input.staffNotes?.trim() || null,
    },
  });

  await writeAuditLog({
    userId: adminId,
    action: "enquiry.update",
    entityType: "enquiry",
    entityId: id,
    summary: `Updated enquiry "${updated.name}" status to ${updated.leadStatus}`,
  });

  return updated;
}

export async function retryAdminEnquirySync(id: string, adminId: string) {
  const existing = await prisma.enquirySubmission.findUnique({ where: { id } });
  if (!existing) throw new Error("NOT_FOUND");

  const sheetUrl = process.env.GOOGLE_SHEET_WEBHOOK_URL?.trim();
  const leadSquaredUrl = process.env.LEADSQUARED_WEBHOOK_URL?.trim();

  const payload = {
    name: existing.name,
    email: existing.email,
    phone: existing.phone,
    concern: existing.concern,
    preferredClinic: existing.preferredClinic,
    date: existing.preferredDate,
    utmSource: existing.utmSource,
    utmMedium: existing.utmMedium,
    utmCampaign: existing.utmCampaign,
    utmTerm: existing.utmTerm,
    utmContent: existing.utmContent,
    sourcePage: existing.sourcePage,
  };

  let googleSheetOk = existing.googleSheetOk;
  let googleSheetDetail = existing.googleSheetDetail;
  let leadSquaredOk = existing.leadSquaredOk;
  let leadSquaredDetail = existing.leadSquaredDetail;

  if (!googleSheetOk && sheetUrl) {
    try {
      const res = await sendToGoogleSheet(sheetUrl, payload);
      googleSheetOk = res.ok;
      googleSheetDetail = res.ok ? "Synced on retry" : res.detail ?? "Retry failed";
    } catch (err) {
      googleSheetOk = false;
      googleSheetDetail = err instanceof Error ? err.message : String(err);
    }
  }

  if (!leadSquaredOk && leadSquaredUrl) {
    try {
      const res = await sendToLeadSquared(leadSquaredUrl, payload);
      leadSquaredOk = res.ok;
      leadSquaredDetail = res.ok ? "Synced on retry" : res.detail ?? "Retry failed";
    } catch (err) {
      leadSquaredOk = false;
      leadSquaredDetail = err instanceof Error ? err.message : String(err);
    }
  }

  const updated = await prisma.enquirySubmission.update({
    where: { id },
    data: {
      googleSheetOk,
      googleSheetDetail,
      leadSquaredOk,
      leadSquaredDetail,
    },
  });

  await writeAuditLog({
    userId: adminId,
    action: "enquiry.retry_sync",
    entityType: "enquiry",
    entityId: id,
    summary: `Retried CRM sync for "${updated.name}" (Sheet=${googleSheetOk}, LSQ=${leadSquaredOk})`,
  });

  return updated;
}

// -----------------------------------------------------------------------------
// GLOBAL SEO SETTINGS & REDIRECTS
// -----------------------------------------------------------------------------

export interface GlobalSeoSettingsData {
  siteName: string;
  defaultTitle: string;
  titleTemplate: string;
  defaultDescription: string;
  defaultOgImageUrl: string;
  phoneDisplay: string;
  whatsappNumber: string;
  contactEmail: string;
  googleSiteVerification: string;
  googleAnalyticsId: string;
  metaPixelId: string;
  instagramUrl: string;
  youtubeUrl: string;
  robotsAllowIndex: boolean;
}

const DEFAULT_SETTINGS: GlobalSeoSettingsData = {
  siteName: siteData.brand.name,
  defaultTitle: `${siteData.brand.name} — Surgeon-Led Hair Restoration Clinic`,
  titleTemplate: `%s | ${siteData.brand.name}`,
  defaultDescription:
    "Surgeon-led hair restoration clinic combining digital trichoscopy, FUE & DHI implantation, and medical hair therapy in a calm clinical setting.",
  defaultOgImageUrl: "/assets/hero-stock.webp",
  phoneDisplay: siteData.contact.phoneDisplay,
  whatsappNumber: siteData.contact.whatsappNumber,
  contactEmail: siteData.contact.email,
  googleSiteVerification: "",
  googleAnalyticsId: "",
  metaPixelId: "",
  instagramUrl: "",
  youtubeUrl: "",
  robotsAllowIndex: true,
};

export async function getGlobalSettings(): Promise<GlobalSeoSettingsData> {
  try {
    const row = await prisma.globalSettings.findUnique({
      where: { key: "default" },
    });
    if (!row) return DEFAULT_SETTINGS;
    return {
      siteName: row.siteName,
      defaultTitle: row.defaultTitle,
      titleTemplate: row.titleTemplate,
      defaultDescription: row.defaultDescription,
      defaultOgImageUrl: row.defaultOgImageUrl,
      phoneDisplay: row.phoneDisplay,
      whatsappNumber: row.whatsappNumber,
      contactEmail: row.contactEmail,
      googleSiteVerification: row.googleSiteVerification ?? "",
      googleAnalyticsId: row.googleAnalyticsId ?? "",
      metaPixelId: row.metaPixelId ?? "",
      instagramUrl: row.instagramUrl ?? "",
      youtubeUrl: row.youtubeUrl ?? "",
      robotsAllowIndex: row.robotsAllowIndex,
    };
  } catch (err) {
    console.error("[engagement-service] Falling back to default GlobalSettings:", err);
    return DEFAULT_SETTINGS;
  }
}

export async function saveGlobalSettings(
  input: GlobalSeoSettingsData,
  adminId: string
) {
  const data = {
    siteName: input.siteName.trim(),
    defaultTitle: input.defaultTitle.trim(),
    titleTemplate: input.titleTemplate.trim(),
    defaultDescription: input.defaultDescription.trim(),
    defaultOgImageUrl: input.defaultOgImageUrl.trim() || "/assets/hero-stock.webp",
    phoneDisplay: input.phoneDisplay.trim(),
    whatsappNumber: input.whatsappNumber.trim(),
    contactEmail: input.contactEmail.trim(),
    googleSiteVerification: input.googleSiteVerification.trim() || null,
    googleAnalyticsId: input.googleAnalyticsId.trim() || null,
    metaPixelId: input.metaPixelId.trim() || null,
    instagramUrl: input.instagramUrl.trim() || null,
    youtubeUrl: input.youtubeUrl.trim() || null,
    robotsAllowIndex: Boolean(input.robotsAllowIndex),
    updatedById: adminId,
  };

  const saved = await prisma.globalSettings.upsert({
    where: { key: "default" },
    update: data,
    create: { key: "default", ...data },
  });

  await writeAuditLog({
    userId: adminId,
    action: "seo.global_settings_update",
    entityType: "global_settings",
    entityId: saved.id,
    summary: `Updated Global SEO & Site Settings (${saved.siteName})`,
  });

  return saved;
}

export function normalizeRedirectPath(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "/";
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  let clean = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  if (clean.length > 1 && clean.endsWith("/")) {
    clean = clean.slice(0, -1);
  }
  return clean;
}

export async function listAdminRedirects() {
  return prisma.redirect.findMany({
    orderBy: [{ updatedAt: "desc" }],
  });
}

export async function saveAdminRedirect(
  input: {
    id?: string;
    fromPath: string;
    toPath: string;
    statusCode: number;
    isActive: boolean;
  },
  adminId: string
) {
  const fromPath = normalizeRedirectPath(input.fromPath);
  const toPath = normalizeRedirectPath(input.toPath);

  if (fromPath.startsWith("http://") || fromPath.startsWith("https://")) {
    throw new Error("Source path must be a relative site path starting with /.");
  }
  if (fromPath === "/" || fromPath.startsWith("/admin") || fromPath.startsWith("/api")) {
    throw new Error("Cannot override root, /admin, or /api paths.");
  }
  if (fromPath === toPath) {
    throw new Error("Source path and target path cannot be the same.");
  }

  const existing = input.id
    ? await prisma.redirect.findUnique({ where: { id: input.id } })
    : null;

  const duplicate = await prisma.redirect.findFirst({
    where: {
      fromPath,
      ...(existing ? { id: { not: existing.id } } : {}),
    },
    select: { id: true },
  });
  if (duplicate) {
    throw new Error("A redirect rule for this source path already exists.");
  }

  const statusCode = input.statusCode === 302 ? 302 : 301;

  const saved = existing
    ? await prisma.redirect.update({
        where: { id: existing.id },
        data: { fromPath, toPath, statusCode, isActive: Boolean(input.isActive) },
      })
    : await prisma.redirect.create({
        data: {
          fromPath,
          toPath,
          statusCode,
          isActive: Boolean(input.isActive),
          createdById: adminId,
        },
      });

  await writeAuditLog({
    userId: adminId,
    action: existing ? "redirect.update" : "redirect.create",
    entityType: "redirect",
    entityId: saved.id,
    summary: `${saved.statusCode} redirect ${saved.fromPath} -> ${saved.toPath} (${saved.isActive ? "active" : "inactive"})`,
  });

  return saved;
}

export async function deleteAdminRedirect(id: string, adminId: string) {
  const existing = await prisma.redirect.findUnique({ where: { id } });
  if (!existing) throw new Error("NOT_FOUND");
  await prisma.redirect.delete({ where: { id } });
  await writeAuditLog({
    userId: adminId,
    action: "redirect.delete",
    entityType: "redirect",
    entityId: id,
    summary: `Deleted redirect ${existing.fromPath} -> ${existing.toPath}`,
  });
}
