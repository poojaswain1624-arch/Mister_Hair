import Link from "next/link";
import { ContentStatus } from "@prisma/client";
import { ExternalLink, FilePlus2, Pencil, Search } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { hasPermission, requireAdminPage } from "@/lib/rbac";
import { CmsShell } from "@/components/admin/ui/CmsShell";
import { CmsPageHeader } from "@/components/admin/ui/CmsPageHeader";
import { CmsCard, CmsStatusBadge } from "@/components/admin/ui/CmsControls";

export const dynamic = "force-dynamic";

const STATUS_TABS: { key: string; label: string }[] = [
  { key: "ALL", label: "All" },
  { key: ContentStatus.PUBLISHED, label: "Published" },
  { key: ContentStatus.DRAFT, label: "Drafts" },
  { key: ContentStatus.IN_REVIEW, label: "In review" },
  { key: ContentStatus.SCHEDULED, label: "Scheduled" },
  { key: ContentStatus.ARCHIVED, label: "Archived" },
];

const ADMIN_PAGE_SIZE = 25;

export default async function AdminBlogsListPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; page?: string }>;
}) {
  const admin = await requireAdminPage("blogs:read");
  const { status = "ALL", q = "", page = "1" } = await searchParams;
  const query = q.trim();
  const requestedPage = Math.max(1, Number.parseInt(page, 10) || 1);
  const canCreate = hasPermission(admin, "blogs:create");

  const where = {
    ...(status !== "ALL" && Object.values(ContentStatus).includes(status as ContentStatus)
      ? { status: status as ContentStatus }
      : {}),
    ...(query
      ? {
          OR: [
            { title: { contains: query, mode: "insensitive" as const } },
            { slug: { contains: query, mode: "insensitive" as const } },
            { authorName: { contains: query, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const totalCount = await prisma.blogPost.count({ where });
  const totalPages = Math.max(1, Math.ceil(totalCount / ADMIN_PAGE_SIZE));
  const currentPage = Math.min(requestedPage, totalPages);

  const posts = await prisma.blogPost.findMany({
    where,
    select: {
      id: true,
      title: true,
      slug: true,
      status: true,
      authorName: true,
      updatedAt: true,
      categories: {
        select: {
          category: { select: { name: true } },
        },
      },
    },
    orderBy: [{ updatedAt: "desc" }],
    skip: (currentPage - 1) * ADMIN_PAGE_SIZE,
    take: ADMIN_PAGE_SIZE,
  });

  return (
    <CmsShell userName={admin.name} roleName={admin.roles[0] ?? "Staff"}>
      <CmsPageHeader
        eyebrow="Blog management"
        title="Clinical journal posts"
        description="Write, review, schedule, and publish SEO-ready clinical articles for /blog."
        actions={
          canCreate && (
            <Link
              href="/admin/blogs/new"
              className="inline-flex h-[44px] items-center gap-2 rounded-[8px] bg-[#0F4C5C] px-4 text-[14px] font-semibold text-white transition-colors hover:bg-[#0B3A46]"
            >
              <FilePlus2 className="h-4 w-4" />
              <span>Write new post</span>
            </Link>
          )
        }
      />

      <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => {
            const active = status === tab.key;
            return (
              <Link
                key={tab.key}
                href={`/admin/blogs?status=${tab.key}${
                  query ? `&q=${encodeURIComponent(query)}` : ""
                }`}
                className={`rounded-[8px] px-3.5 py-2 text-[13px] font-semibold transition-colors ${
                  active
                    ? "bg-[#0F4C5C] text-white"
                    : "border border-[#DDE3E7] bg-white text-[#5B6B75] hover:bg-[#F6F8F9] hover:text-[#16232B]"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>

        <form method="GET" action="/admin/blogs" className="flex gap-2">
          <input type="hidden" name="status" value={status} />
          <div className="relative flex-1 sm:w-64">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6B75]"
            />
            <input
              type="search"
              name="q"
              defaultValue={query}
              placeholder="Search title, slug, or doctor..."
              className="h-[44px] w-full rounded-[8px] border border-[#DDE3E7] bg-white pl-9 pr-3 text-[14px] text-[#16232B] placeholder:text-[#5B6B75] focus:border-[#0F4C5C] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/20"
            />
          </div>
          <button
            type="submit"
            className="h-[44px] rounded-[8px] border border-[#DDE3E7] bg-white px-4 text-[14px] font-semibold text-[#16232B] hover:bg-[#F6F8F9]"
          >
            Search
          </button>
        </form>
      </div>

      <CmsCard className="overflow-hidden !p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[14px]">
            <thead>
              <tr className="border-b border-[#DDE3E7] bg-[#F6F8F9] text-[12px] font-semibold text-[#5B6B75]">
                <th className="px-5 py-3.5">Article</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Author</th>
                <th className="px-4 py-3.5">Updated</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DDE3E7]">
              {posts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-[#5B6B75]">
                    No blog posts match your filter.
                  </td>
                </tr>
              ) : (
                posts.map((post) => (
                  <tr key={post.id} className="hover:bg-[#F6F8F9]/60">
                    <td className="px-5 py-4">
                      <Link
                        href={`/admin/blogs/${post.id}`}
                        className="text-[15px] font-semibold text-[#16232B] hover:text-[#0F4C5C]"
                      >
                        {post.title}
                      </Link>
                      <p className="mt-0.5 text-[12px] text-[#5B6B75]">
                        /blog/{post.slug}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-[13px] text-[#5B6B75]">
                      {post.categories[0]?.category?.name ?? "Clinical Journal"}
                    </td>
                    <td className="px-4 py-4">
                      <CmsStatusBadge status={post.status} />
                    </td>
                    <td className="px-4 py-4 text-[13px] text-[#16232B]">
                      {post.authorName}
                    </td>
                    <td className="px-4 py-4 text-[13px] text-[#5B6B75]">
                      {post.updatedAt.toLocaleDateString("en-IN")}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        {post.status === ContentStatus.PUBLISHED && (
                          <Link
                            href={`/blog/${post.slug}`}
                            target="_blank"
                            className="inline-flex h-[34px] items-center gap-1.5 rounded-[8px] border border-[#DDE3E7] bg-white px-3 text-[12px] font-semibold text-[#16232B] hover:bg-[#F6F8F9]"
                          >
                            <span>View</span>
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        )}
                        <Link
                          href={`/admin/blogs/${post.id}`}
                          className="inline-flex h-[34px] items-center gap-1.5 rounded-[8px] bg-[#0F4C5C] px-3 text-[12px] font-semibold text-white hover:bg-[#0B3A46]"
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
        {totalCount > ADMIN_PAGE_SIZE && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DDE3E7] bg-[#F6F8F9] px-5 py-3 text-[13px] text-[#5B6B75]">
            <span>
              Showing {(currentPage - 1) * ADMIN_PAGE_SIZE + 1}–
              {Math.min(currentPage * ADMIN_PAGE_SIZE, totalCount)} of {totalCount} posts
            </span>
            <div className="flex items-center gap-2">
              {currentPage > 1 && (
                <Link
                  href={`/admin/blogs?status=${status}&page=${currentPage - 1}${query ? `&q=${encodeURIComponent(query)}` : ""}`}
                  className="rounded-[8px] border border-[#DDE3E7] bg-white px-3 py-1.5 font-semibold text-[#16232B] hover:bg-[#F6F8F9]"
                >
                  Previous
                </Link>
              )}
              <span>
                Page {currentPage} of {totalPages}
              </span>
              {currentPage < totalPages && (
                <Link
                  href={`/admin/blogs?status=${status}&page=${currentPage + 1}${query ? `&q=${encodeURIComponent(query)}` : ""}`}
                  className="rounded-[8px] border border-[#DDE3E7] bg-white px-3 py-1.5 font-semibold text-[#16232B] hover:bg-[#F6F8F9]"
                >
                  Next
                </Link>
              )}
            </div>
          </div>
        )}
      </CmsCard>
    </CmsShell>
  );
}
