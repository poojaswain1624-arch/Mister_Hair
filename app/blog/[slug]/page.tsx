import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { siteData } from "@/data/site";
import { buildMetadata } from "@/lib/seo";
import { PageHero } from "@/components/PageHero";
import { FinalCtaSection } from "@/components/FinalCtaSection";

export function generateStaticParams() {
  return siteData.blog.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = siteData.blog.find((p) => p.slug === slug);
  if (!post) {
    return buildMetadata({
      title: "Article Not Found",
      description: "Requested journal article could not be found.",
      path: `/blog/${slug}`,
    });
  }
  return buildMetadata({
    title: post.title,
    description: post.excerpt,
    path: `/blog/${post.slug}`,
  });
}

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = siteData.blog.find((p) => p.slug === slug);
  if (!post) notFound();

  return (
    <>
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

          <div className="mt-12 space-y-10">
            {post.sections.map((section) => (
              <section key={section.heading}>
                <h2 className="font-display text-2xl font-medium text-[#1B1612] sm:text-3xl">
                  {section.heading}
                </h2>
                <p className="mt-3 text-base leading-relaxed text-[#1B1612]/80">
                  {section.body}
                </p>
              </section>
            ))}
          </div>
        </div>
      </article>

      <FinalCtaSection />
    </>
  );
}
