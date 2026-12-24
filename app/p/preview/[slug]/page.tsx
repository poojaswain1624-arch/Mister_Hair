import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPagePreviewBySlugAndToken } from "@/lib/page-service";
import { PageBlockRenderer } from "@/components/PageBlockRenderer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Draft Preview | Mister Hair",
  robots: { index: false, follow: false },
};

export default async function CustomPagePreview({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { slug } = await params;
  const { token = "" } = await searchParams;
  const page = await getPagePreviewBySlugAndToken(slug, token);
  if (!page) notFound();

  return (
    <>
      <div className="border-b border-[#A44E24]/30 bg-[#1B1612] px-4 py-2.5 text-center font-mono text-[11px] uppercase tracking-[0.16em] text-[#E7B58C]">
        PRIVATE PAGE PREVIEW · /p/{page.slug} · NOT INDEXED
      </div>
      <PageBlockRenderer blocks={page.blocks} />
    </>
  );
}
