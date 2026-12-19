import { PrismaClient, ContentStatus } from "@prisma/client";

const prisma = new PrismaClient();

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
  ["media", "read", "Browse media library"],
  ["media", "upload", "Upload images to media library"],
  ["media", "delete", "Delete unused media assets"],
  ["seo", "manage", "Edit SEO metadata, canonical URLs, and schema markup"],
  ["redirects", "manage", "Create and edit 301 redirects"],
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
    "media:read",
    "media:upload",
    "media:delete",
    "seo:manage",
    "redirects:manage",
    "audit:read",
  ],
  "SEO Manager": [
    "blogs:read",
    "blogs:edit",
    "blogs:review",
    "media:read",
    "seo:manage",
    "redirects:manage",
  ],
  "Content Editor": [
    "blogs:read",
    "blogs:create",
    "blogs:edit",
    "blogs:review",
    "media:read",
    "media:upload",
  ],
  "Marketing Manager": [
    "blogs:read",
    "blogs:create",
    "blogs:edit",
    "blogs:review",
    "media:read",
    "media:upload",
    "seo:manage",
  ],
  "Branch Manager": ["blogs:read", "media:read"],
  Developer: ["blogs:read", "media:read", "seo:manage", "redirects:manage", "audit:read"],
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
  for (const r of ROLES) {
    await prisma.role.upsert({
      where: { name: r.name },
      update: { description: r.description },
      create: r,
    });
  }

  for (const [resource, action, description] of PERMISSIONS) {
    await prisma.permission.upsert({
      where: { resource_action: { resource, action } },
      update: { description },
      create: { resource, action, description },
    });
  }

  const allRoles = await prisma.role.findMany();
  const allPermissions = await prisma.permission.findMany();
  const permByKey = new Map(allPermissions.map((p) => [`${p.resource}:${p.action}`, p.id]));

  for (const role of allRoles) {
    const keys = ROLE_PERMISSION_MAP[role.name] ?? [];
    for (const key of keys) {
      const permissionId = permByKey.get(key);
      if (!permissionId) continue;
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId } },
        update: {},
        create: { roleId: role.id, permissionId },
      });
    }
  }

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

  console.log(`Seeded RBAC, Super Admin (${adminEmail}), and initial blog posts.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
