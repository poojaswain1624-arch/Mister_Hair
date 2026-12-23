import Link from "next/link";
import {
  ArrowRight,
  Building2,
  FilePlus2,
  FileText,
  Globe,
  Images,
  Image as ImageIcon,
  MessageSquareQuote,
  Stethoscope,
  Syringe,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { hasPermission, requireAdminPage } from "@/lib/rbac";
import { CmsShell } from "@/components/admin/ui/CmsShell";
import { CmsPageHeader } from "@/components/admin/ui/CmsPageHeader";
import { CmsCard } from "@/components/admin/ui/CmsControls";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ forbidden?: string }>;
}) {
  const admin = await requireAdminPage();
  const params = await searchParams;
  const isSuperAdmin = admin.roles.includes("Super Admin");
  const canCreateBlog = hasPermission(admin, "blogs:create");
  const canReadBlogs = hasPermission(admin, "blogs:read");
  const canReadMedia = hasPermission(admin, "media:read");
  const canReadAudit = hasPermission(admin, "audit:read");
  const canAccessAny = (perms: string[]) =>
    perms.some((p) => hasPermission(admin, p));

  const [countsRows, recentLogs] = await Promise.all([
    prisma.$queryRaw<
      {
        publishedCount: number;
        draftCount: number;
        mediaCount: number;
        serviceCount: number;
        doctorCount: number;
        branchCount: number;
        resultCount: number;
        testimonialCount: number;
        redirectCount: number;
      }[]
    >`
      SELECT
        (SELECT COUNT(*)::int FROM "BlogPost" WHERE status = 'PUBLISHED') AS "publishedCount",
        (SELECT COUNT(*)::int FROM "BlogPost" WHERE status IN ('DRAFT', 'IN_REVIEW')) AS "draftCount",
        (SELECT COUNT(*)::int FROM "MediaAsset") AS "mediaCount",
        (SELECT COUNT(*)::int FROM "Service" WHERE status = 'PUBLISHED') AS "serviceCount",
        (SELECT COUNT(*)::int FROM "Doctor" WHERE status = 'PUBLISHED') AS "doctorCount",
        (SELECT COUNT(*)::int FROM "Branch" WHERE status = 'PUBLISHED') AS "branchCount",
        (SELECT COUNT(*)::int FROM "ResultCase" WHERE status = 'PUBLISHED') AS "resultCount",
        (SELECT COUNT(*)::int FROM "Testimonial" WHERE status = 'PUBLISHED') AS "testimonialCount",
        (SELECT COUNT(*)::int FROM "Redirect" WHERE "isActive" = true) AS "redirectCount"
    `,
    canReadAudit
      ? prisma.auditLog.findMany({
          take: 10,
          orderBy: { createdAt: "desc" },
          include: { user: { select: { name: true, email: true } } },
        })
      : Promise.resolve([]),
  ]);

  const {
    publishedCount,
    draftCount,
    mediaCount,
    serviceCount,
    doctorCount,
    branchCount,
    resultCount,
    testimonialCount,
    redirectCount,
  } = countsRows[0] ?? {
    publishedCount: 0,
    draftCount: 0,
    mediaCount: 0,
    serviceCount: 0,
    doctorCount: 0,
    branchCount: 0,
    resultCount: 0,
    testimonialCount: 0,
    redirectCount: 0,
  };

  const allStats = [
    { label: "Published blogs", value: publishedCount, href: "/admin/blogs", perms: ["blogs:read"] },
    { label: "Draft & review blogs", value: draftCount, href: "/admin/blogs?status=DRAFT", perms: ["blogs:read"] },
    { label: "Published treatments", value: serviceCount, href: "/admin/treatments", perms: ["services:read"] },
    { label: "Doctors & surgeons", value: doctorCount, href: "/admin/doctors", perms: ["doctors:read"] },
    { label: "Clinic branches", value: branchCount, href: "/admin/branches", perms: ["branches:read"] },
    { label: "Before & after cases", value: resultCount, href: "/admin/results", perms: ["results:read"] },
    { label: "Active redirects", value: redirectCount, href: "/admin/seo", perms: ["seo:manage", "redirects:manage"] },
    { label: "Media assets", value: mediaCount, href: "/admin/media", perms: ["media:read"] },
  ];
  const stats = allStats.filter((s) => canAccessAny(s.perms));

  const allClinicModules = [
    {
      href: "/admin/treatments",
      title: "Treatments & FAQs",
      desc: "Edit procedure descriptions, candidacy lists, clinical steps, recovery guidance, and FAQs.",
      icon: Syringe,
      count: `${serviceCount} live`,
      perms: ["services:read"],
    },
    {
      href: "/admin/doctors",
      title: "Doctors & credentials",
      desc: "Manage surgeon portraits, qualifications, registration numbers, branches, and verification.",
      icon: Stethoscope,
      count: `${doctorCount} live`,
      perms: ["doctors:read"],
    },
    {
      href: "/admin/branches",
      title: "Clinic branches",
      desc: "Update branch addresses, phones, hours, Google Maps links, suites, and flagship badges.",
      icon: Building2,
      count: `${branchCount} live`,
      perms: ["branches:read"],
    },
    {
      href: "/admin/results",
      title: "Before & after gallery",
      desc: "Upload unedited clinical comparisons and enforce written patient consent verification.",
      icon: Images,
      count: `${resultCount} live`,
      perms: ["results:read"],
    },
    {
      href: "/admin/testimonials",
      title: "Testimonials & reviews",
      desc: "Moderate patient quotes and enforce written consent verification before publication.",
      icon: MessageSquareQuote,
      count: `${testimonialCount} live`,
      perms: ["testimonials:read"],
    },
    {
      href: "/admin/seo",
      title: "Global SEO & 301 redirects",
      desc: "Manage sitewide meta defaults, analytics/verification IDs, and 301/302 URL redirects.",
      icon: Globe,
      count: `${redirectCount} active`,
      perms: ["seo:manage", "redirects:manage"],
    },
  ];
  const clinicModules = allClinicModules.filter((m) => canAccessAny(m.perms));

  return (
    <CmsShell userName={admin.name} roleName={admin.roles[0] ?? "Staff"}>
      {params.forbidden === "1" && (
        <div
          role="alert"
          className="mb-6 rounded-[10px] border border-[#C53030]/35 bg-[#C53030]/8 px-4 py-3 text-[13px] font-medium text-[#C53030]"
        >
          Your current role does not have permission to open that module.
        </div>
      )}

      <CmsPageHeader
        eyebrow="Website overview"
        title={`Welcome back, ${admin.name}`}
        description={
          isSuperAdmin
            ? "Manage clinical content, editorial articles, search metadata, and verified media for www.misterhair.in."
            : `Signed in as ${admin.roles.join(", ") || "Staff"} · Showing modules and actions assigned to your role.`
        }
        actions={
          <>
            {canCreateBlog && (
              <Link
                href="/admin/blogs/new"
                className="inline-flex h-[42px] items-center gap-2 rounded-[8px] bg-[#0F4C5C] px-4 text-[14px] font-semibold text-white transition-colors hover:bg-[#0B3A46]"
              >
                <FilePlus2 className="h-4 w-4" />
                <span>New blog post</span>
              </Link>
            )}
            {canReadBlogs && (
              <Link
                href="/admin/blogs"
                className="inline-flex h-[42px] items-center gap-2 rounded-[8px] border border-[#DDE3E7] bg-white px-4 text-[14px] font-semibold text-[#16232B] transition-colors hover:bg-[#F6F8F9]"
              >
                <FileText className="h-4 w-4 text-[#5B6B75]" />
                <span>Manage blogs</span>
              </Link>
            )}
            {canReadMedia && (
              <Link
                href="/admin/media"
                className="inline-flex h-[42px] items-center gap-2 rounded-[8px] border border-[#DDE3E7] bg-white px-4 text-[14px] font-semibold text-[#16232B] transition-colors hover:bg-[#F6F8F9]"
              >
                <ImageIcon className="h-4 w-4 text-[#5B6B75]" />
                <span>Media library</span>
              </Link>
            )}
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Link
            key={s.label}
            href={s.href}
            className="group rounded-[12px] border border-[#DDE3E7] bg-white p-5 transition-colors hover:border-[#0F4C5C]/50"
          >
            <p className="text-[13px] font-medium text-[#5B6B75]">{s.label}</p>
            <p className="mt-2 text-[30px] font-bold leading-none text-[#16232B] group-hover:text-[#0F4C5C]">
              {s.value}
            </p>
          </Link>
        ))}
      </div>

      {clinicModules.length > 0 && (
        <section className="mt-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-[18px] font-bold text-[#16232B]">
              Clinic content modules
            </h2>
            <span className="text-[13px] text-[#5B6B75]">
              Select a module to edit live website pages
            </span>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {clinicModules.map((mod) => {
            const Icon = mod.icon;
            return (
              <Link
                key={mod.href}
                href={mod.href}
                className="group flex flex-col justify-between rounded-[12px] border border-[#DDE3E7] bg-white p-5 transition-colors hover:border-[#0F4C5C]/55"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-[8px] bg-[#0F4C5C]/10 text-[#0F4C5C]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="rounded-full border border-[#DDE3E7] bg-[#F6F8F9] px-2.5 py-0.5 text-[12px] font-semibold text-[#5B6B75]">
                      {mod.count}
                    </span>
                  </div>
                  <h3 className="mt-4 text-[16px] font-semibold text-[#16232B] group-hover:text-[#0F4C5C]">
                    {mod.title}
                  </h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-[#5B6B75]">
                    {mod.desc}
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#0F4C5C]">
                  <span>Open editor</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            );
          })}
          </div>
        </section>
      )}

      {canReadAudit && (
        <CmsCard
          className="mt-8"
          title="Recent CMS activity"
          description="Latest content and configuration updates recorded in the audit log."
          headerActions={
            <Link
              href="/admin/users?tab=audit"
              className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#0F4C5C] hover:underline"
            >
              <span>View all audit logs</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          {recentLogs.length === 0 ? (
            <p className="text-[14px] text-[#5B6B75]">
              No CMS activity recorded yet.
            </p>
          ) : (
            <ul className="divide-y divide-[#DDE3E7]">
              {recentLogs.map((log) => (
                <li
                  key={log.id}
                  className="flex flex-col justify-between gap-2 py-3 text-[13px] sm:flex-row sm:items-center"
                >
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded-md border border-[#DDE3E7] bg-[#F6F8F9] px-2 py-0.5 text-[11px] font-semibold text-[#0F4C5C]">
                      {log.action}
                    </span>
                    <span className="font-medium text-[#16232B]">
                      {log.summary || log.entityType}
                    </span>
                  </div>
                  <div className="text-[12px] text-[#5B6B75]">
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
        </CmsCard>
      )}
    </CmsShell>
  );
}
