import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { siteData } from "@/data/site";
import { getPublishedPageBySlug } from "@/lib/page-service";
import { PageBlockRenderer } from "@/components/PageBlockRenderer";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = await getPublishedPageBySlug(slug);
  if (!page) {
    return {
      title: `Page Not Found | ${siteData.brand.name}`,
    };
  }

  const title = page.seo.metaTitle || page.title;
  const description =
    page.seo.metaDescription ||
    page.summary ||
    `${page.title} — ${siteData.brand.name}`;
  const canonical =
    page.seo.canonicalUrl || `${siteData.brand.domain}/p/${page.slug}`;

  return {
    title,
    description,
    alternates: { canonical },
    robots: {
      index: page.seo.robotsIndex,
      follow: page.seo.robotsFollow,
    },
    openGraph: {
      title: page.seo.ogTitle || title,
      description: page.seo.ogDescription || description,
      url: canonical,
      type: "website",
      images: [page.seo.ogImageUrl || "/assets/hero-stock.webp"],
    },
  };
}

export default async function CustomPublicPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = await getPublishedPageBySlug(slug);
  if (!page) notFound();

  return <PageBlockRenderer blocks={page.blocks} />;
}
