import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getBlogPreviewBySlugAndToken } from "@/lib/blog-service";
import { PageHero } from "@/components/PageHero";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Draft Preview | Mister Hair",
  robots: { index: false, follow: false },
};

export default async function BlogPreviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { slug } = await params;
  const { token = "" } = await searchParams;
  const post = await getBlogPreviewBySlugAndToken(slug, token);
  if (!post) notFound();

  return (
    <>
      <div className="border-b border-[#A44E24]/30 bg-[#1B1612] px-4 py-2.5 text-center font-mono text-[11px] uppercase tracking-[0.16em] text-[#E7B58C]">
        PRIVATE DRAFT PREVIEW · NOT VISIBLE TO SEARCH ENGINES
      </div>

      <PageHero
        eyebrow={`${post.category} · ${post.readTime}`}
        title={post.title}
        description={post.excerpt}
        backHref="/admin/blogs"
        backLabel="Back to CMS"
      />

      <article className="bg-[#FBF8F3] py-16 sm:py-24">
        <div className="mx-auto max-w-4xl px-6 sm:px-8">
          <p className="mb-8 text-xs font-medium uppercase tracking-[0.14em] text-[#1B1612]/65">
            Reviewed by {post.author}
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
            className="mt-12 space-y-6 text-base leading-relaxed text-[#1B1612]/80 [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-medium [&_h2]:text-[#1B1612] [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_a]:text-[#A44E24] [&_a]:underline"
            dangerouslySetInnerHTML={{ __html: post.contentHtml }}
          />
        </div>
      </article>
    </>
  );
}
