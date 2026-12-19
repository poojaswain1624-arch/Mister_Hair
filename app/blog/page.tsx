import Link from "next/link";
import Image from "next/image";
import { buildMetadata } from "@/lib/seo";
import { getPublishedBlogPosts } from "@/lib/blog-service";
import { PageHero } from "@/components/PageHero";
import { FinalCtaSection } from "@/components/FinalCtaSection";

export const revalidate = 60;

export const metadata = buildMetadata({
  title: "Blog & Clinical Journal",
  description:
    "Doctor-authored guides on digital trichoscopy, FUE vs DHI hair transplantation, and follicle regrowth timelines.",
  path: "/blog",
});

export default async function BlogPage() {
  const posts = await getPublishedBlogPosts();

  return (
    <>
      <PageHero
        eyebrow="CLINICAL JOURNAL"
        title="Reading hair biology without marketing jargon."
        description="Educational articles reviewed by the Mister Hair medical team on hair loss diagnosis, restoration options, and recovery."
      />

      <section className="bg-[#FBF8F3] py-20 sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-8 px-6 sm:px-8 md:grid-cols-3">
          {posts.map((post) => (
            <Link
              key={post.slug}
              href={`/blog/${post.slug}`}
              className="group flex flex-col overflow-hidden rounded-[24px] border border-[#1B1612]/10 bg-[#F3EBDF]/55 p-5 transition-transform duration-300 ease-out hover:-translate-y-1.5 hover:border-[#A44E24]/40 hover:bg-[#F3EBDF]"
            >
              <div className="relative aspect-[3/2] w-full overflow-hidden rounded-[18px] bg-[#1B1612]">
                <Image
                  src={post.image}
                  alt={post.imageAlt}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                />
              </div>

              <div className="mt-5 flex flex-1 flex-col">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#A44E24]">
                  {post.category} · {post.readTime}
                </p>
                <h2 className="mt-2 font-display text-2xl font-medium leading-snug text-[#1B1612]">
                  {post.title}
                </h2>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-[#1B1612]/75">
                  {post.excerpt}
                </p>
                <p className="mt-5 border-t border-[#1B1612]/10 pt-4 text-xs text-[#1B1612]/65">
                  {post.author} · {post.publishedAt}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <FinalCtaSection />
    </>
  );
}
