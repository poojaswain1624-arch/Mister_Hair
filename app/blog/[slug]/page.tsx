import type { Metadata } from "next";
import Image from "next/image";
import { notFound, permanentRedirect } from "next/navigation";
import { siteData } from "@/data/site";
import { buildMetadata } from "@/lib/seo";
import {
  getPublishedBlogPostBySlug,
  getPublishedBlogPosts,
} from "@/lib/blog-service";
import { PageHero } from "@/components/PageHero";
import { FinalCtaSection } from "@/components/FinalCtaSection";

export const revalidate = 60;

export async function generateStaticParams() {
  const posts = await getPublishedBlogPosts();
  return posts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { post } = await getPublishedBlogPostBySlug(slug);
  if (!post) {
    return buildMetadata({
      title: "Article Not Found",
      description: "Requested journal article could not be found.",
      path: `/blog/${slug}`,
    });
  }

  return {
    title: post.seo.metaTitle,
    description: post.seo.metaDescription,
    alternates: { canonical: post.seo.canonicalUrl },
    robots: {
      index: post.seo.robotsIndex,
      follow: post.seo.robotsFollow,
    },
    openGraph: {
      title: post.seo.ogTitle,
      description: post.seo.ogDescription,
      url: post.seo.canonicalUrl,
      siteName: siteData.brand.name,
      type: "article",
      images: [{ url: post.seo.ogImageUrl, alt: post.imageAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title: post.seo.ogTitle,
      description: post.seo.ogDescription,
      images: [post.seo.ogImageUrl],
    },
  };
}

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { post, redirectTo } = await getPublishedBlogPostBySlug(slug);

  if (redirectTo) {
    permanentRedirect(redirectTo);
  }
  if (!post) notFound();

  const articleLd = post.seo.schemaJson ?? {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.excerpt,
    author: { "@type": "Person", name: post.author },
    publisher: {
      "@type": "Organization",
      name: siteData.brand.name,
      url: siteData.brand.domain,
    },
    mainEntityOfPage: post.seo.canonicalUrl,
    image: post.image.startsWith("http")
      ? post.image
      : `${siteData.brand.domain}${post.image}`,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleLd) }}
      />

      <PageHero
        eyebrow={`${post.category} · ${post.readTime}`}
        title={post.title}
        description={post.excerpt}
        backHref="/blog"
        backLabel="Back to journal"
      />

      <article className="bg-[#FBF8F3] py-16 sm:py-24">
        <div className="mx-auto max-w-4xl px-6 sm:px-8">
          <p className="mb-8 text-xs font-medium uppercase tracking-[0.14em] text-[#1B1612]/65">
            Reviewed by {post.author} · Published {post.publishedAt}
          </p>

          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[28px] border border-[#1B1612]/10 bg-[#1B1612]">
            <Image
              src={post.image}
              alt={post.imageAlt}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 896px"
              className="object-cover"
            />
          </div>

          <div
            className="mt-12 space-y-6 text-base leading-relaxed text-[#1B1612]/80 [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-medium [&_h2]:text-[#1B1612] sm:[&_h2]:text-3xl [&_h3]:mt-7 [&_h3]:font-display [&_h3]:text-xl [&_h3]:font-medium [&_h3]:text-[#1B1612] [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_blockquote]:border-l-2 [&_blockquote]:border-[#A44E24] [&_blockquote]:pl-4 [&_blockquote]:italic [&_a]:text-[#A44E24] [&_a]:underline"
            dangerouslySetInnerHTML={{ __html: post.contentHtml }}
          />

          {post.tags.length > 0 && (
            <div className="mt-12 flex flex-wrap gap-2 border-t border-[#1B1612]/10 pt-6">
              {post.tags.map((tag) => (
                <span
                  key={tag.slug}
                  className="rounded-full border border-[#1B1612]/15 bg-[#F3EBDF]/70 px-3 py-1 text-xs font-medium text-[#1B1612]/75"
                >
                  #{tag.name}
                </span>
              ))}
            </div>
          )}
        </div>
      </article>

      <FinalCtaSection />
    </>
  );
}
