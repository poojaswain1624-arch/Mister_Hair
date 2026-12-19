import Link from "next/link";
import { ContentStatus } from "@prisma/client";
import { ExternalLink, FilePlus2, Pencil } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { hasPermission, requireAdminPage } from "@/lib/rbac";
import { AdminNav } from "@/components/admin/AdminNav";

export const dynamic = "force-dynamic";

const STATUS_TABS: { key: string; label: string }[] = [
  { key: "ALL", label: "All" },
  { key: ContentStatus.PUBLISHED, label: "Published" },
  { key: ContentStatus.DRAFT, label: "Drafts" },
  { key: ContentStatus.IN_REVIEW, label: "In Review" },
  { key: ContentStatus.SCHEDULED, label: "Scheduled" },
  { key: ContentStatus.ARCHIVED, label: "Archived" },
];

export default async function AdminBlogsListPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const admin = await requireAdminPage("blogs:read");
  const { status = "ALL", q = "" } = await searchParams;
  const query = q.trim();
  const canCreate = hasPermission(admin, "blogs:create");

  const posts = await prisma.blogPost.findMany({
    where: {
      ...(status !== "ALL" && Object.values(ContentStatus).includes(status as ContentStatus)
        ? { status: status as ContentStatus }
        : {}),
      ...(query
        ? {
            OR: [
              { title: { contains: query, mode: "insensitive" } },
              { slug: { contains: query, mode: "insensitive" } },
              { authorName: { contains: query, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: {
      categories: { include: { category: true } },
    },
    orderBy: [{ updatedAt: "desc" }],
  });

  return (
    <>
      <AdminNav userName={admin.name} roleName={admin.roles[0] ?? "Staff"} />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#A44E24]">
              BLOG MANAGEMENT
            </p>
            <h1 className="mt-1 font-display text-3xl font-medium text-[#1B1612]">
              Clinical Journal Posts
            </h1>
          </div>

          {canCreate && (
            <Link
              href="/admin/blogs/new"
              className="inline-flex items-center gap-2 rounded-full bg-[#1B1612] px-5 py-2.5 text-sm font-semibold text-[#FBF8F3] hover:bg-[#A44E24]"
            >
              <FilePlus2 className="h-4 w-4" />
              <span>Write New Post</span>
            </Link>
          )}
        </div>

        <div className="mt-8 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex flex-wrap gap-2">
            {STATUS_TABS.map((tab) => {
              const active = status === tab.key;
              return (
                <Link
                  key={tab.key}
                  href={`/admin/blogs?status=${tab.key}${
                    query ? `&q=${encodeURIComponent(query)}` : ""
                  }`}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-[#1B1612] text-[#FBF8F3]"
                      : "border border-[#1B1612]/15 bg-[#F3EBDF]/60 text-[#1B1612]/75 hover:border-[#A44E24]"
                  }`}
                >
                  {tab.label}
                </Link>
              );
            })}
          </div>

          <form method="GET" action="/admin/blogs" className="flex gap-2">
            <input type="hidden" name="status" value={status} />
            <input
              type="search"
              name="q"
              defaultValue={query}
              placeholder="Search title, slug, or doctor..."
              className="w-full rounded-full border border-[#1B1612]/15 bg-[#FBF8F3] px-4 py-2 text-xs sm:w-64"
            />
            <button
              type="submit"
              className="rounded-full border border-[#1B1612]/20 bg-[#F3EBDF] px-4 py-2 text-xs font-semibold hover:border-[#A44E24]"
            >
              Search
            </button>
          </form>
        </div>

        <div className="mt-6 overflow-x-auto rounded-[24px] border border-[#1B1612]/10 bg-[#F3EBDF]/45">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#1B1612]/10 font-mono text-[11px] uppercase tracking-[0.14em] text-[#1B1612]/65">
                <th className="px-5 py-3.5">Article</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Author</th>
                <th className="px-4 py-3.5">Updated</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1B1612]/10">
              {posts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-[#1B1612]/60">
                    No blog posts match your filter.
                  </td>
                </tr>
              ) : (
                posts.map((post) => (
                  <tr key={post.id} className="hover:bg-[#FBF8F3]/60">
                    <td className="px-5 py-4">
                      <Link
                        href={`/admin/blogs/${post.id}`}
                        className="font-display text-base font-medium text-[#1B1612] hover:text-[#A44E24]"
                      >
                        {post.title}
                      </Link>
                      <p className="mt-0.5 font-mono text-[11px] text-[#1B1612]/55">
                        /blog/{post.slug}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-xs text-[#1B1612]/80">
                      {post.categories[0]?.category?.name ?? "Clinical Journal"}
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] ${
                          post.status === ContentStatus.PUBLISHED
                            ? "bg-[#1B1612] text-[#FBF8F3]"
                            : post.status === ContentStatus.IN_REVIEW
                              ? "border border-[#A44E24] text-[#A44E24]"
                              : "border border-[#1B1612]/20 bg-[#FBF8F3] text-[#1B1612]/75"
                        }`}
                      >
                        {post.status}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-xs text-[#1B1612]/75">
                      {post.authorName}
                    </td>
                    <td className="px-4 py-4 text-xs text-[#1B1612]/65">
                      {post.updatedAt.toLocaleDateString("en-IN")}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        {post.status === ContentStatus.PUBLISHED && (
                          <Link
                            href={`/blog/${post.slug}`}
                            target="_blank"
                            className="inline-flex items-center gap-1 rounded-full border border-[#1B1612]/15 px-3 py-1.5 text-xs font-medium hover:border-[#A44E24]"
                          >
                            <span>View</span>
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        )}
                        <Link
                          href={`/admin/blogs/${post.id}`}
                          className="inline-flex items-center gap-1 rounded-full bg-[#1B1612] px-3 py-1.5 text-xs font-semibold text-[#FBF8F3] hover:bg-[#A44E24]"
                        >
                          <Pencil className="h-3 w-3" />
                          <span>Edit</span>
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
