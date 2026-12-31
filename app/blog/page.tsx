import { buildMetadata } from "@/lib/seo";
import { getPublishedBlogSummaries } from "@/lib/blog-service";
import { PageHero } from "@/components/PageHero";
import { BlogCatalogClient } from "@/components/BlogCatalogClient";
import { FinalCtaSection } from "@/components/FinalCtaSection";

export const revalidate = 60;

export const metadata = buildMetadata({
  title: "Blog & Clinical Journal",
  description:
    "Doctor-reviewed guides on digital trichoscopy, FUE vs DHI hair transplantation, PRP therapy, recovery timelines, and clinic care across India.",
  path: "/blog",
});

export default async function BlogPage() {
  const posts = await getPublishedBlogSummaries();

  return (
    <>
      <PageHero
        eyebrow="CLINICAL JOURNAL"
        title="Reading hair biology without marketing jargon."
        description="Educational articles reviewed by the Mister Hair medical team on hair loss diagnosis, restoration options, and recovery."
      />

      <section className="bg-[#FBF8F3] py-20 sm:py-24">
        <BlogCatalogClient posts={posts} />
      </section>

      <FinalCtaSection />
    </>
  );
}
