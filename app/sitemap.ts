import type { MetadataRoute } from "next";
import { ContentStatus } from "@prisma/client";
import { siteData } from "@/data/site";
import { prisma } from "@/lib/prisma";

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = siteData.brand.domain.replace(/\/$/, "");
  const staticRoutes = [
    "",
    "/treatments",
    "/doctors",
    "/clinics",
    "/pricing",
    "/results",
    "/blog",
    "/contact",
    "/privacy-policy",
  ];

  const entries: MetadataRoute.Sitemap = [
    ...staticRoutes.map((route) => ({
      url: `${baseUrl}${route}`,
      changeFrequency: "weekly" as const,
      priority: route === "" ? 1.0 : 0.8,
    })),
    ...siteData.treatments.map((t) => ({
      url: `${baseUrl}/treatments/${t.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];

  try {
    const posts = await prisma.blogPost.findMany({
      where: {
        OR: [
          { status: ContentStatus.PUBLISHED },
          { status: ContentStatus.SCHEDULED, scheduledFor: { lte: new Date() } },
        ],
        seoMetadata: {
          is: {
            sitemapEnabled: true,
            robotsIndex: true,
          },
        },
      },
      select: { slug: true, updatedAt: true },
    });

    for (const post of posts) {
      entries.push({
        url: `${baseUrl}/blog/${post.slug}`,
        lastModified: post.updatedAt,
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }
  } catch (err) {
    console.error("[sitemap.ts] DB query skipped, using static blog slugs:", err);
    for (const p of siteData.blog) {
      entries.push({
        url: `${baseUrl}/blog/${p.slug}`,
        changeFrequency: "monthly",
        priority: 0.7,
      });
    }
  }

  return entries;
}
