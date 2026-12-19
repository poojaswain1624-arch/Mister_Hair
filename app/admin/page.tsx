import Link from "next/link";
import { ContentStatus } from "@prisma/client";
import { FilePlus2, FileText, Image as ImageIcon } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireAdminPage } from "@/lib/rbac";
import { AdminNav } from "@/components/admin/AdminNav";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ forbidden?: string }>;
}) {
  const admin = await requireAdminPage();
  const params = await searchParams;

  const [publishedCount, draftCount, scheduledCount, mediaCount, recentLogs] =
    await Promise.all([
      prisma.blogPost.count({ where: { status: ContentStatus.PUBLISHED } }),
      prisma.blogPost.count({
        where: { status: { in: [ContentStatus.DRAFT, ContentStatus.IN_REVIEW] } },
      }),
      prisma.blogPost.count({ where: { status: ContentStatus.SCHEDULED } }),
      prisma.mediaAsset.count(),
      prisma.auditLog.findMany({
        take: 10,
        orderBy: { createdAt: "desc" },
        include: { user: { select: { name: true, email: true } } },
      }),
    ]);

  const stats = [
    { label: "Published Blogs", value: publishedCount },
    { label: "Drafts & In Review", value: draftCount },
    { label: "Scheduled Posts", value: scheduledCount },
    { label: "Media Assets", value: mediaCount },
  ];

  return (
    <>
      <AdminNav userName={admin.name} roleName={admin.roles[0] ?? "Staff"} />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-8">
        {params.forbidden === "1" && (
          <div className="mb-6 rounded-[16px] border border-red-700/30 bg-red-50 px-4 py-3 text-sm text-red-900">
            Your current role does not have permission to open that module.
          </div>
        )}

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#A44E24]">
              WEBSITE OVERVIEW
            </p>
            <h1 className="mt-1 font-display text-3xl font-medium text-[#1B1612] sm:text-4xl">
              Welcome back, {admin.name}
            </h1>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/admin/blogs/new"
              className="inline-flex items-center gap-2 rounded-full bg-[#1B1612] px-5 py-2.5 text-sm font-semibold text-[#FBF8F3] hover:bg-[#A44E24]"
            >
              <FilePlus2 className="h-4 w-4" />
              <span>New Blog Post</span>
            </Link>
            <Link
              href="/admin/blogs"
              className="inline-flex items-center gap-2 rounded-full border border-[#1B1612]/20 bg-[#F3EBDF]/70 px-5 py-2.5 text-sm font-semibold text-[#1B1612] hover:border-[#A44E24]"
            >
              <FileText className="h-4 w-4" />
              <span>Manage Blogs</span>
            </Link>
            <Link
              href="/admin/media"
              className="inline-flex items-center gap-2 rounded-full border border-[#1B1612]/20 bg-[#F3EBDF]/70 px-5 py-2.5 text-sm font-semibold text-[#1B1612] hover:border-[#A44E24]"
            >
              <ImageIcon className="h-4 w-4" />
              <span>Media Library</span>
            </Link>
          </div>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((s) => (
            <div
              key={s.label}
              className="rounded-[22px] border border-[#1B1612]/10 bg-[#F3EBDF]/55 p-6"
            >
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#1B1612]/65">
                {s.label}
              </p>
              <p className="mt-2 font-display text-4xl font-medium text-[#1B1612]">
                {s.value}
              </p>
            </div>
          ))}
        </div>

        <section className="mt-10 rounded-[24px] border border-[#1B1612]/10 bg-[#F3EBDF]/45 p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-medium text-[#1B1612]">
              Recent CMS Activity
            </h2>
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#1B1612]/60">
              Audit Log
            </span>
          </div>

          {recentLogs.length === 0 ? (
            <p className="mt-4 text-sm text-[#1B1612]/65">
              No CMS activity recorded yet.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-[#1B1612]/10">
              {recentLogs.map((log) => (
                <li
                  key={log.id}
                  className="flex flex-col justify-between gap-2 py-3 text-sm sm:flex-row sm:items-center"
                >
                  <div>
                    <span className="mr-2 rounded-full border border-[#A44E24]/30 bg-[#FBF8F3] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[#A44E24]">
                      {log.action}
                    </span>
                    <span className="font-medium text-[#1B1612]">
                      {log.summary || log.entityType}
                    </span>
                  </div>
                  <div className="text-xs text-[#1B1612]/65">
                    {log.user?.email ?? "System"} ·{" "}
                    {log.createdAt.toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
