import Link from "next/link";
import { ContentStatus } from "@prisma/client";
import {
  Building2,
  FilePlus2,
  FileText,
  Globe,
  Images,
  Image as ImageIcon,
  Inbox,
  MessageSquareQuote,
  Stethoscope,
  Syringe,
} from "lucide-react";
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

  const [
    publishedCount,
    draftCount,
    mediaCount,
    serviceCount,
    doctorCount,
    branchCount,
    resultCount,
    testimonialCount,
    enquiryCount,
    redirectCount,
    recentLogs,
  ] = await Promise.all([
    prisma.blogPost.count({ where: { status: ContentStatus.PUBLISHED } }),
    prisma.blogPost.count({
      where: { status: { in: [ContentStatus.DRAFT, ContentStatus.IN_REVIEW] } },
    }),
    prisma.mediaAsset.count(),
    prisma.service.count({ where: { status: ContentStatus.PUBLISHED } }),
    prisma.doctor.count({ where: { status: ContentStatus.PUBLISHED } }),
    prisma.branch.count({ where: { status: ContentStatus.PUBLISHED } }),
    prisma.resultCase.count({ where: { status: ContentStatus.PUBLISHED } }),
    prisma.testimonial.count({ where: { status: ContentStatus.PUBLISHED } }),
    prisma.enquirySubmission.count(),
    prisma.redirect.count({ where: { isActive: true } }),
    prisma.auditLog.findMany({
      take: 10,
      orderBy: { createdAt: "desc" },
      include: { user: { select: { name: true, email: true } } },
    }),
  ]);

  const stats = [
    { label: "Published Blogs", value: publishedCount, href: "/admin/blogs" },
    { label: "Draft & Review Blogs", value: draftCount, href: "/admin/blogs?status=DRAFT" },
    { label: "Published Treatments", value: serviceCount, href: "/admin/treatments" },
    { label: "Doctors & Surgeons", value: doctorCount, href: "/admin/doctors" },
    { label: "Clinic Branches", value: branchCount, href: "/admin/branches" },
    { label: "Before & After Cases", value: resultCount, href: "/admin/results" },
    { label: "Logged Enquiries", value: enquiryCount, href: "/admin/enquiries" },
    { label: "Media Assets", value: mediaCount, href: "/admin/media" },
  ];

  const clinicModules = [
    {
      href: "/admin/treatments",
      title: "Treatments & FAQs",
      desc: "Edit procedure descriptions, candidacy lists, clinical steps, recovery guidance, and FAQs.",
      icon: Syringe,
      count: `${serviceCount} live`,
    },
    {
      href: "/admin/doctors",
      title: "Doctors & Credentials",
      desc: "Manage surgeon portraits, qualifications, registration numbers, branches, and verification.",
      icon: Stethoscope,
      count: `${doctorCount} live`,
    },
    {
      href: "/admin/branches",
      title: "Clinic Branches",
      desc: "Update branch addresses, phones, hours, Google Maps links, suites, and flagship badges.",
      icon: Building2,
      count: `${branchCount} live`,
    },
    {
      href: "/admin/results",
      title: "Before & After Gallery",
      desc: "Upload unedited clinical comparisons and enforce written patient consent verification.",
      icon: Images,
      count: `${resultCount} live`,
    },
    {
      href: "/admin/testimonials",
      title: "Testimonials & Reviews",
      desc: "Moderate patient quotes and enforce written consent verification before publication.",
      icon: MessageSquareQuote,
      count: `${testimonialCount} live`,
    },
    {
      href: "/admin/enquiries",
      title: "Enquiries & CRM Sync",
      desc: "View logged /contact leads, UTM campaigns, follow-up notes, and retry Sheet/LSQ sync.",
      icon: Inbox,
      count: `${enquiryCount} logged`,
    },
    {
      href: "/admin/seo",
      title: "Global SEO & 301 Redirects",
      desc: "Manage sitewide meta defaults, analytics/verification IDs, and 301/302 URL redirects.",
      icon: Globe,
      count: `${redirectCount} active`,
    },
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

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((s) => (
            <Link
              key={s.label}
              href={s.href}
              className="rounded-[22px] border border-[#1B1612]/10 bg-[#F3EBDF]/55 p-5 transition-colors hover:border-[#A44E24]/50 hover:bg-[#F3EBDF]"
            >
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#1B1612]/65">
                {s.label}
              </p>
              <p className="mt-2 font-display text-3xl font-medium text-[#1B1612]">
                {s.value}
              </p>
            </Link>
          ))}
        </div>

        <section className="mt-10">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#A44E24]">
            CLINIC CONTENT MODULES
          </p>
          <div className="mt-3 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {clinicModules.map((mod) => {
              const Icon = mod.icon;
              return (
                <Link
                  key={mod.href}
                  href={mod.href}
                  className="group flex flex-col justify-between rounded-[22px] border border-[#1B1612]/10 bg-[#FBF8F3] p-5 transition-colors hover:border-[#A44E24]/50 hover:bg-[#F3EBDF]/50"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#F3EBDF] text-[#A44E24]">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="rounded-full border border-[#1B1612]/10 bg-[#F3EBDF]/80 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#1B1612]/70">
                        {mod.count}
                      </span>
                    </div>
                    <h2 className="mt-4 font-display text-xl font-medium text-[#1B1612] group-hover:text-[#A44E24]">
                      {mod.title}
                    </h2>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#1B1612]/70">
                      {mod.desc}
                    </p>
                  </div>
                  <span className="mt-4 text-xs font-semibold text-[#A44E24]">
                    Open editor →
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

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
