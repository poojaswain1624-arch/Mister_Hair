import { NextResponse } from "next/server";
import { ContentStatus } from "@prisma/client";
import { siteData } from "@/data/site";
import { getPublishedBlogPosts } from "@/lib/blog-service";
import {
  getPublishedBranches,
  getPublishedDoctors,
  getPublishedTreatments,
} from "@/lib/clinic-service";
import { getGlobalSettings } from "@/lib/engagement-service";
import { prisma } from "@/lib/prisma";

export const revalidate = 300;

function cleanLine(value: string | null | undefined): string {
  return (value ?? "").replace(/\s+/g, " ").trim();
}

export async function GET() {
  const baseUrl = siteData.brand.domain.replace(/\/$/, "");

  const [settings, treatments, doctors, branches, posts] = await Promise.all([
    getGlobalSettings(),
    getPublishedTreatments(),
    getPublishedDoctors(),
    getPublishedBranches(),
    getPublishedBlogPosts(),
  ]);

  let customPages: { slug: string; title: string; summary: string | null }[] = [];
  try {
    customPages = await prisma.page.findMany({
      where: {
        status: ContentStatus.PUBLISHED,
        OR: [
          { seoMetadataId: null },
          { seoMetadata: { is: { robotsIndex: true } } },
        ],
      },
      select: { slug: true, title: true, summary: true },
      orderBy: [{ updatedAt: "desc" }],
    });
  } catch (err) {
    console.error("[llms.txt] Skipping custom pages query:", err);
  }

  const lines: string[] = [
    `# ${cleanLine(settings.siteName) || siteData.brand.name}`,
    "",
    `> ${cleanLine(settings.defaultDescription)}`,
    "",
    `- Website: ${baseUrl}`,
    `- Phone: ${cleanLine(settings.phoneDisplay) || siteData.contact.phoneDisplay}`,
    `- WhatsApp: ${cleanLine(settings.whatsappNumber) || siteData.contact.whatsappNumber}`,
    `- Email: ${cleanLine(settings.contactEmail) || siteData.contact.email}`,
    `- Book Consultation: ${baseUrl}/contact`,
    `- Sitemap: ${baseUrl}/sitemap.xml`,
    "",
    "## Key Pages",
    "",
    `- [Home](${baseUrl}/): Surgeon-led hair restoration & trichoscopy clinics across India.`,
    `- [Treatments](${baseUrl}/treatments): Surgical (FUE, DHI, Facial Hair) and non-surgical hair restoration protocols.`,
    `- [Doctors](${baseUrl}/doctors): Registered plastic surgeons and trichology specialists.`,
    `- [Clinic Branches](${baseUrl}/clinics): Verified clinic addresses, hours, and phone lines.`,
    `- [Pricing](${baseUrl}/pricing): Consultation and procedure charge guidance.`,
    `- [Results](${baseUrl}/results): Consent-verified clinical before & after outcomes.`,
    `- [Blog & Clinical Journal](${baseUrl}/blog): Patient education and hair restoration guides.`,
    `- [Contact & Consultation](${baseUrl}/contact): Book an appointment or trichoscopy assessment.`,
    `- [Privacy Policy](${baseUrl}/privacy-policy): Patient privacy and clinical policy information.`,
    "",
    "## Treatments",
    "",
    ...treatments.map(
      (t) =>
        `- [${cleanLine(t.title)}](${baseUrl}/treatments/${t.slug}): ${cleanLine(t.shortDescription)} (${cleanLine(t.sessionsDowntime)})`
    ),
    "",
    "## Doctors",
    "",
    ...doctors.map(
      (d) =>
        `- [${cleanLine(d.name)} — ${cleanLine(d.role)}](${baseUrl}/doctors): ${cleanLine(d.qualification)} (${cleanLine(d.registrationNumber)}), ${cleanLine(d.yearsExperience)} at ${cleanLine(d.clinic)}. Focus: ${cleanLine(d.focus)}`
    ),
    "",
    "## Clinic Branches",
    "",
    ...branches.map(
      (b) =>
        `- [${cleanLine(b.name)} (${cleanLine(b.city)})](${baseUrl}/clinics): ${cleanLine(b.address)} | Hours: ${cleanLine(b.hours)} | Phone: ${cleanLine(b.phone)}`
    ),
    "",
    "## Pricing Overview",
    "",
    ...siteData.pricing.map(
      (p) =>
        `- [${cleanLine(p.title)}](${baseUrl}/pricing): ${cleanLine(p.price)} — ${cleanLine(p.description)}`
    ),
    "",
    "## Blog Posts",
    "",
    ...posts
      .filter((post) => (post as { seo?: { robotsIndex?: boolean } }).seo?.robotsIndex !== false)
      .map(
        (post) =>
          `- [${cleanLine(post.title)}](${baseUrl}/blog/${post.slug}): ${cleanLine(post.excerpt)}`
      ),
  ];

  if (customPages.length > 0) {
    lines.push("", "## Landing Pages", "");
    for (const page of customPages) {
      const desc = cleanLine(page.summary);
      lines.push(
        desc
          ? `- [${cleanLine(page.title)}](${baseUrl}/p/${page.slug}): ${desc}`
          : `- [${cleanLine(page.title)}](${baseUrl}/p/${page.slug})`
      );
    }
  }

  lines.push(
    "",
    "## Optional",
    "",
    `- [Agent (MCP protocol)](${baseUrl}/api/mcp): Model Context Protocol endpoint for AI assistants to query live treatments, doctors, clinic branches, pricing, and blog posts.`,
    ""
  );

  const headers: Record<string, string> = {
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
  };
  if (!settings.robotsAllowIndex) {
    headers["X-Robots-Tag"] = "noindex";
  }

  return new NextResponse(lines.join("\n"), {
    status: 200,
    headers,
  });
}
