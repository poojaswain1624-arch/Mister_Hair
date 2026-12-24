import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { PrismaClient, ContentStatus } from "@prisma/client";

const require = createRequire(import.meta.url);

function normalizeDbUrl(raw) {
  if (!raw) return undefined;
  let val = raw.trim();
  if (val.startsWith("DATABASE_URL=")) val = val.slice("DATABASE_URL=".length).trim();
  if (val.startsWith("DIRECT_URL=")) val = val.slice("DIRECT_URL=".length).trim();
  if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
    val = val.slice(1, -1).trim();
  }
  return val.replace(/\s+@/, "@") || undefined;
}

const seedDbUrl = normalizeDbUrl(process.env.DIRECT_URL || process.env.DATABASE_URL);
const prisma = new PrismaClient(
  seedDbUrl ? { datasources: { db: { url: seedDbUrl } } } : undefined
);

function loadSiteData() {
  const ts = require("typescript");
  const src = fs.readFileSync(path.join(process.cwd(), "data", "site.ts"), "utf8");
  const out = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const mod = { exports: {} };
  new Function("exports", "module", out)(mod.exports, mod);
  return mod.exports.siteData;
}

function slugifySeed(input) {
  return String(input || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

const ROLES = [
  {
    name: "Super Admin",
    description: "All modules, users, roles, settings, integrations and publishing.",
  },
  {
    name: "Website Admin",
    description: "Website content and publishing; no access to secrets unless separately granted.",
  },
  {
    name: "SEO Manager",
    description: "SEO fields, schema, redirects, sitemap controls and SEO review.",
  },
  {
    name: "Content Editor",
    description: "Create/edit assigned pages and blogs; submit for review.",
  },
  {
    name: "Marketing Manager",
    description: "Landing pages, approved media, forms, testimonials and campaign content.",
  },
  {
    name: "Branch Manager",
    description: "Read/update only assigned branch and permitted branch-specific content.",
  },
  {
    name: "Developer",
    description: "Technical configuration and diagnostics.",
  },
];

const PERMISSIONS = [
  ["blogs", "read", "View blog drafts and published posts"],
  ["blogs", "create", "Create new blog drafts"],
  ["blogs", "edit", "Edit blog drafts and content"],
  ["blogs", "review", "Submit and review posts for publication"],
  ["blogs", "publish", "Publish, schedule, unpublish, and rollback blog posts"],
  ["blogs", "archive", "Archive blog posts"],
  ["branches", "read", "View clinic branches in CMS"],
  ["branches", "manage", "Create, edit, publish, and archive clinic branches"],
  ["services", "read", "View treatments and FAQs in CMS"],
  ["services", "manage", "Create, edit, publish, and archive treatments"],
  ["doctors", "read", "View doctor profiles in CMS"],
  ["doctors", "manage", "Create, edit, publish, and verify doctors"],
  ["results", "read", "View before-and-after clinical results in CMS"],
  ["results", "manage", "Create, edit, publish, and verify patient consent on results"],
  ["testimonials", "read", "View patient testimonials in CMS"],
  ["testimonials", "manage", "Create, edit, verify consent, and publish testimonials"],
  ["enquiries", "read", "View logged website enquiries and CRM sync status"],
  ["enquiries", "manage", "Update enquiry follow-up status, notes, and retry CRM sync"],
  ["media", "read", "Browse media library"],
  ["media", "upload", "Upload images to media library"],
  ["media", "delete", "Delete unused media assets"],
  ["seo", "manage", "Edit SEO metadata, canonical URLs, and schema markup"],
  ["redirects", "manage", "Create and edit 301 redirects"],
  ["snippets", "manage", "Create, edit, and toggle custom header/footer code snippets"],
  ["pages", "read", "View custom landing pages in Page Builder"],
  ["pages", "manage", "Create, edit, reorder blocks, and publish custom landing pages"],
  ["users", "manage", "Manage staff accounts and role assignments"],
  ["audit", "read", "View security and content audit logs"],
];

const ROLE_PERMISSION_MAP = {
  "Super Admin": PERMISSIONS.map(([r, a]) => `${r}:${a}`),
  "Website Admin": [
    "blogs:read",
    "blogs:create",
    "blogs:edit",
    "blogs:review",
    "blogs:publish",
    "blogs:archive",
    "branches:read",
    "branches:manage",
    "services:read",
    "services:manage",
    "doctors:read",
    "doctors:manage",
    "results:read",
    "results:manage",
    "testimonials:read",
    "testimonials:manage",
    "enquiries:read",
    "enquiries:manage",
    "media:read",
    "media:upload",
    "media:delete",
    "seo:manage",
    "redirects:manage",
    "snippets:manage",
    "pages:read",
    "pages:manage",
    "audit:read",
  ],
  "SEO Manager": [
    "blogs:read",
    "blogs:edit",
    "blogs:review",
    "branches:read",
    "services:read",
    "doctors:read",
    "results:read",
    "media:read",
    "seo:manage",
    "redirects:manage",
    "pages:read",
  ],
  "Content Editor": [
    "blogs:read",
    "blogs:create",
    "blogs:edit",
    "blogs:review",
    "branches:read",
    "services:read",
    "services:manage",
    "doctors:read",
    "results:read",
    "media:read",
    "media:upload",
  ],
  "Marketing Manager": [
    "blogs:read",
    "blogs:create",
    "blogs:edit",
    "blogs:review",
    "branches:read",
    "services:read",
    "doctors:read",
    "results:read",
    "results:manage",
    "testimonials:read",
    "testimonials:manage",
    "enquiries:read",
    "enquiries:manage",
    "media:read",
    "media:upload",
    "seo:manage",
    "pages:read",
    "pages:manage",
  ],
  "Branch Manager": [
    "blogs:read",
    "branches:read",
    "branches:manage",
    "doctors:read",
    "enquiries:read",
    "media:read",
  ],
  Developer: [
    "blogs:read",
    "branches:read",
    "services:read",
    "doctors:read",
    "results:read",
    "media:read",
    "seo:manage",
    "redirects:manage",
    "snippets:manage",
    "audit:read",
  ],
};

const INITIAL_POSTS = [
  {
    slug: "why-trichoscopy-comes-before-graft-counts",
    category: { name: "Diagnostics", slug: "diagnostics" },
    tags: [
      { name: "Trichoscopy", slug: "trichoscopy" },
      { name: "Donor Assessment", slug: "donor-assessment" },
    ],
    title: "Why Digital Trichoscopy Always Comes Before Graft Counts",
    excerpt:
      "Estimating transplant numbers from a quick photograph risks over-harvesting. Here is what microscopic scalp mapping reveals first.",
    readTime: "4 min read",
    authorName: "Dr. Saranya Thulasidoss",
    featuredImageUrl: "/assets/blog-01.webp",
    featuredImageAlt: "Macro view of scalp hair shafts, illustrative editorial image",
    publishedAt: new Date("2026-10-01T09:00:00.000Z"),
    contentHtml:
      "<h2>Measuring donor capacity objectively</h2><p>Every safe hair transplant respects the finite supply of the occipital donor zone. Digital trichoscopy measures follicular units per square centimetre, average hairs per unit, and shaft diameter before any surgical design is proposed.</p><h2>Spotting miniaturisation early</h2><p>When native hairs show significant diameter variation, active miniaturisation may be underway. Identifying this early allows physicians to evaluate medical stabilization before proposing surgical density planning.</p>",
  },
  {
    slug: "fue-vs-dhi-what-actually-changes",
    category: { name: "Surgical Science", slug: "surgical-science" },
    tags: [
      { name: "Sapphire FUE", slug: "sapphire-fue" },
      { name: "DHI", slug: "dhi" },
    ],
    title: "FUE vs DHI Implanters: What Actually Changes in the Theatre",
    excerpt:
      "Both approaches harvest follicles individually. The real difference lies in channel creation, graft handling time, and patient suitability.",
    readTime: "5 min read",
    authorName: "Dr. Chetan Hawaldar",
    featuredImageUrl: "/assets/blog-02.webp",
    featuredImageAlt: "Clean minimalist clinical instrument surface, illustrative image",
    publishedAt: new Date("2026-10-08T09:00:00.000Z"),
    contentHtml:
      "<h2>Shared foundation: individual follicular extraction</h2><p>In both FUE and DHI protocols, donor units are extracted one by one with micro-punches so there is no linear strip incision.</p><h2>Pre-made micro-channels vs implanter pens</h2><p>Classic sapphire FUE creates precise recipient micro-channels first and places grafts with fine forceps. DHI loads each graft into a hollow needle implanter to open and place simultaneously. Neither tool replaces surgical judgement on hairline angulation.</p>",
  },
  {
    slug: "twelve-month-follicle-growth-timeline",
    category: { name: "Recovery", slug: "recovery" },
    tags: [
      { name: "Recovery", slug: "recovery" },
      { name: "Post-Procedure Care", slug: "post-procedure-care" },
    ],
    title: "The 12-Month Follicle Growth Timeline, Month by Month",
    excerpt:
      "From early shedding in weeks three to six to final shaft thickening at one year—what patients actually observe after restoration.",
    readTime: "4 min read",
    authorName: "Dr. Souvik Roy",
    featuredImageUrl: "/assets/blog-03.webp",
    featuredImageAlt: "Healthy hair sheen, illustrative editorial image",
    publishedAt: new Date("2026-10-15T09:00:00.000Z"),
    contentHtml:
      "<h2>Weeks 1–6: healing and expected shedding</h2><p>Surface crusts clear during the first 10 days. Shortly afterward, transplanted hair shafts often enter a temporary resting phase and shed while the follicle bulb remains anchored beneath the dermis.</p><h2>Months 4–12: emergence and calibre maturation</h2><p>Fine new hairs typically begin emerging over the following months, gradually darkening and thickening as follow-up checkpoints track maturation.</p>",
  },
];

async function main() {
  console.log("Seeding roles & permissions...");
  await Promise.all(
    ROLES.map((r) =>
      prisma.role.upsert({
        where: { name: r.name },
        update: { description: r.description },
        create: r,
      })
    )
  );

  await Promise.all(
    PERMISSIONS.map(([resource, action, description]) =>
      prisma.permission.upsert({
        where: { resource_action: { resource, action } },
        update: { description },
        create: { resource, action, description },
      })
    )
  );

  const allRoles = await prisma.role.findMany();
  const allPermissions = await prisma.permission.findMany();
  const permByKey = new Map(allPermissions.map((p) => [`${p.resource}:${p.action}`, p.id]));

  const rolePermRows = [];
  for (const role of allRoles) {
    const keys = ROLE_PERMISSION_MAP[role.name] ?? [];
    for (const key of keys) {
      const permissionId = permByKey.get(key);
      if (permissionId) {
        rolePermRows.push({ roleId: role.id, permissionId });
      }
    }
  }
  if (rolePermRows.length > 0) {
    await prisma.rolePermission.createMany({
      data: rolePermRows,
      skipDuplicates: true,
    });
  }
  console.log(`Synced ${allRoles.length} roles and ${allPermissions.length} permissions.`);

  const adminEmail = (process.env.ADMIN_BOOTSTRAP_EMAIL || "poojaswain1624@gmail.com")
    .trim()
    .toLowerCase();

  const superAdminRole = allRoles.find((r) => r.name === "Super Admin");
  const adminUser = await prisma.user.upsert({
    where: { email: adminEmail },
    update: { isActive: true },
    create: {
      email: adminEmail,
      name: "Pooja Swain",
      passwordHash: "PENDING_SETUP",
      isActive: true,
    },
  });

  if (superAdminRole) {
    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: adminUser.id, roleId: superAdminRole.id } },
      update: {},
      create: { userId: adminUser.id, roleId: superAdminRole.id },
    });
  }

  for (const item of INITIAL_POSTS) {
    const existing = await prisma.blogPost.findUnique({ where: { slug: item.slug } });
    if (existing) continue;

    const category = await prisma.blogCategory.upsert({
      where: { slug: item.category.slug },
      update: { name: item.category.name },
      create: item.category,
    });

    const seo = await prisma.seoMetadata.create({
      data: {
        metaTitle: item.title,
        metaDescription: item.excerpt,
        canonicalUrl: `https://www.misterhair.in/blog/${item.slug}`,
        robotsIndex: true,
        robotsFollow: true,
        ogTitle: item.title,
        ogDescription: item.excerpt,
        ogImageUrl: item.featuredImageUrl,
        sitemapEnabled: true,
      },
    });

    const post = await prisma.blogPost.create({
      data: {
        slug: item.slug,
        title: item.title,
        excerpt: item.excerpt,
        contentHtml: item.contentHtml,
        status: ContentStatus.PUBLISHED,
        readTime: item.readTime,
        authorName: item.authorName,
        featuredImageUrl: item.featuredImageUrl,
        featuredImageAlt: item.featuredImageAlt,
        seoMetadataId: seo.id,
        publishedAt: item.publishedAt,
        authorId: adminUser.id,
        createdById: adminUser.id,
        updatedById: adminUser.id,
        publishedById: adminUser.id,
      },
    });

    await prisma.blogPostCategory.create({
      data: { blogPostId: post.id, categoryId: category.id },
    });

    for (const t of item.tags) {
      const tag = await prisma.blogTag.upsert({
        where: { slug: t.slug },
        update: { name: t.name },
        create: t,
      });
      await prisma.blogPostTag.create({
        data: { blogPostId: post.id, tagId: tag.id },
      });
    }

    await prisma.blogPostRevision.create({
      data: {
        blogPostId: post.id,
        version: 1,
        title: post.title,
        slug: post.slug,
        excerpt: post.excerpt,
        contentHtml: post.contentHtml,
        summary: "Initial seeded article",
        createdById: adminUser.id,
      },
    });
  }

  const siteData = loadSiteData();
  const branchRecords = [];

  for (let i = 0; i < siteData.clinics.length; i++) {
    const clinic = siteData.clinics[i];
    const slug = slugifySeed(clinic.name.replace(/MisterHair Clinic\s*[—-]\s*/i, "")) || clinic.id;
    let branch = await prisma.branch.findUnique({ where: { slug } });
    if (!branch) {
      const cityParts = String(clinic.city || "").split(",");
      const state = cityParts[1] ? cityParts[1].trim() : "Karnataka";
      const seo = await prisma.seoMetadata.create({
        data: {
          metaTitle: `${clinic.name} | Hair Restoration Clinic`,
          metaDescription: `${clinic.name} in ${clinic.city}. ${clinic.suites}`,
          canonicalUrl: `https://www.misterhair.in/clinics#${slug}`,
          robotsIndex: true,
          robotsFollow: true,
          sitemapEnabled: true,
        },
      });
      branch = await prisma.branch.create({
        data: {
          slug,
          name: clinic.name,
          city: clinic.city,
          state,
          country: "India",
          isFlagship: Boolean(clinic.isFlagship),
          address: clinic.address,
          phone: clinic.phone,
          email: "reachus@misterhair.in",
          directionsUrl: clinic.directionsUrl,
          hours: clinic.hours,
          suites: clinic.suites,
          imageUrl: clinic.image,
          imageAlt: clinic.imageAlt,
          isRealPhoto: clinic.id === "clinic-01" || clinic.id === "clinic-02",
          sortOrder: i + 1,
          status: ContentStatus.PUBLISHED,
          publishedAt: new Date(),
          seoMetadataId: seo.id,
          createdById: adminUser.id,
          updatedById: adminUser.id,
        },
      });
    }
    branchRecords.push(branch);
  }

  const serviceRecords = [];
  for (let i = 0; i < siteData.treatments.length; i++) {
    const t = siteData.treatments[i];
    let service = await prisma.service.findUnique({ where: { slug: t.slug } });
    if (!service) {
      const seo = await prisma.seoMetadata.create({
        data: {
          metaTitle: `${t.title} | Mister Hair Clinic`,
          metaDescription: t.shortDescription,
          canonicalUrl: `https://www.misterhair.in/treatments/${t.slug}`,
          robotsIndex: true,
          robotsFollow: true,
          ogImageUrl: t.image,
          sitemapEnabled: true,
        },
      });
      service = await prisma.service.create({
        data: {
          slug: t.slug,
          number: t.number,
          category: t.category,
          title: t.title,
          shortDescription: t.shortDescription,
          sessionsDowntime: t.sessionsDowntime,
          imageUrl: t.image,
          imageAlt: t.imageAlt,
          overview: t.overview,
          protocolNote: t.protocolNote,
          candidacy: t.candidacy,
          steps: t.steps,
          recovery: t.recovery,
          sortOrder: i + 1,
          status: ContentStatus.PUBLISHED,
          publishedAt: new Date(),
          seoMetadataId: seo.id,
          createdById: adminUser.id,
          updatedById: adminUser.id,
        },
      });

      const faqs = Array.isArray(t.faq) ? t.faq : [];
      for (let fIdx = 0; fIdx < faqs.length; fIdx++) {
        const f = faqs[fIdx];
        const faq = await prisma.fAQ.create({
          data: {
            question: f.q,
            answer: f.a,
            sortOrder: fIdx + 1,
            status: ContentStatus.PUBLISHED,
          },
        });
        await prisma.fAQAssociation.create({
          data: {
            faqId: faq.id,
            serviceId: service.id,
            sortOrder: fIdx + 1,
          },
        });
      }
    }
    serviceRecords.push(service);
  }

  const flagshipBranch = branchRecords[0] ?? null;
  const doctorRecords = [];
  for (let i = 0; i < siteData.doctors.length; i++) {
    const doc = siteData.doctors[i];
    const slug = slugifySeed(doc.name) || doc.id;
    let doctor = await prisma.doctor.findUnique({ where: { slug } });
    if (!doctor) {
      const seo = await prisma.seoMetadata.create({
        data: {
          metaTitle: `${doc.name} — ${doc.role} | Mister Hair`,
          metaDescription: doc.focus,
          canonicalUrl: `https://www.misterhair.in/doctors#${slug}`,
          robotsIndex: true,
          robotsFollow: true,
          ogImageUrl: doc.image,
          sitemapEnabled: true,
        },
      });
      doctor = await prisma.doctor.create({
        data: {
          slug,
          name: doc.name,
          displayName: doc.name,
          role: doc.role,
          qualification: doc.qualification,
          registrationNumber: doc.registrationNumber,
          yearsExperience: doc.yearsExperience,
          primaryClinicLabel: doc.clinic,
          focus: doc.focus,
          bio: doc.bio,
          imageUrl: doc.image,
          imageAlt: doc.imageAlt,
          credentialsVerified: true,
          sortOrder: i + 1,
          status: ContentStatus.PUBLISHED,
          publishedAt: new Date(),
          seoMetadataId: seo.id,
          createdById: adminUser.id,
          updatedById: adminUser.id,
        },
      });
      if (flagshipBranch) {
        await prisma.doctorBranch.create({
          data: { doctorId: doctor.id, branchId: flagshipBranch.id },
        });
      }
      for (const srv of serviceRecords.slice(0, 3)) {
        await prisma.doctorService.create({
          data: { doctorId: doctor.id, serviceId: srv.id },
        });
      }
    }
    doctorRecords.push(doctor);
  }

  for (let i = 0; i < siteData.results.length; i++) {
    const resCase = siteData.results[i];
    const existing = await prisma.resultCase.findUnique({ where: { code: resCase.id } });
    if (existing) continue;
    await prisma.resultCase.create({
      data: {
        code: resCase.id,
        procedure: resCase.procedure,
        monthsSinceSurgery: resCase.monthsSinceSurgery,
        grafts: resCase.grafts,
        doctorName: resCase.doctor,
        doctorId: doctorRecords[0]?.id ?? null,
        serviceId: serviceRecords[0]?.id ?? null,
        note: resCase.note,
        beforeImageUrl: resCase.beforeImage,
        afterImageUrl: resCase.afterImage,
        beforeAlt: resCase.beforeAlt,
        afterAlt: resCase.afterAlt,
        consentVerified: true,
        consentRef: "Initial consented clinical archive",
        sortOrder: i + 1,
        status: ContentStatus.PUBLISHED,
        publishedAt: new Date(),
        createdById: adminUser.id,
        updatedById: adminUser.id,
      },
    });
  }

  await prisma.globalSettings.upsert({
    where: { key: "default" },
    update: {},
    create: {
      key: "default",
      siteName: siteData.brand.name,
      defaultTitle: `${siteData.brand.name} — Surgeon-Led Hair Restoration Clinic`,
      titleTemplate: `%s | ${siteData.brand.name}`,
      defaultDescription:
        "Surgeon-led hair restoration clinic combining digital trichoscopy, FUE & DHI implantation, and medical hair therapy in a calm clinical setting.",
      defaultOgImageUrl: "/assets/hero-stock.webp",
      phoneDisplay: siteData.contact.phoneDisplay,
      whatsappNumber: siteData.contact.whatsappNumber,
      contactEmail: siteData.contact.email,
      robotsAllowIndex: true,
      updatedById: adminUser.id,
    },
  });

  const existingTestimonials = await prisma.testimonial.count();
  if (existingTestimonials === 0) {
    await prisma.testimonial.create({
      data: {
        patientName: "Patient Initials (Draft Sample)",
        city: "Sadashivanagar, Bengaluru",
        treatmentLabel: "FUE Hair Transplant",
        rating: 5,
        quote:
          "Replace with an approved, consented patient experience note before publishing.",
        consentVerified: false,
        consentRef: "",
        sortOrder: 1,
        status: ContentStatus.DRAFT,
        createdById: adminUser.id,
        updatedById: adminUser.id,
      },
    });
  }

  try {
    await prisma.$executeRawUnsafe('GRANT USAGE ON SCHEMA public TO service_role;');
    await prisma.$executeRawUnsafe('GRANT SELECT, UPDATE ON public."Redirect" TO service_role;');
  } catch (grantErr) {
    console.warn("Skipped service_role grant on Redirect:", grantErr);
  }

  console.log(
    `Seeded RBAC, Super Admin (${adminEmail}), blog posts, ${branchRecords.length} branches, ${serviceRecords.length} treatments, ${doctorRecords.length} doctors, ${siteData.results.length} results, and GlobalSettings.`
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
