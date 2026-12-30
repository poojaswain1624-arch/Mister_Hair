import { z } from "zod";
import { siteData } from "@/data/site";
import {
  getPublishedBlogPostBySlug,
  getPublishedBlogPosts,
} from "@/lib/blog-service";
import {
  getPublishedBranches,
  getPublishedDoctors,
  getPublishedResults,
  getPublishedTreatmentBySlug,
  getPublishedTreatments,
} from "@/lib/clinic-service";
import {
  getGlobalSettings,
  getPublishedTestimonials,
} from "@/lib/engagement-service";

export const MCP_SERVER_INFO = {
  name: "mister-hair-mcp",
  title: "Mister Hair Clinic MCP Server",
  version: "1.0.0",
};

export const SUPPORTED_PROTOCOL_VERSIONS = ["2025-03-26", "2024-11-05"] as const;

export interface McpToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

export const MCP_TOOLS: McpToolDefinition[] = [
  {
    name: "list_treatments",
    description:
      "List all published hair restoration and scalp treatments offered at Mister Hair Clinic.",
    inputSchema: {
      type: "object",
      properties: {
        category: {
          type: "string",
          description:
            "Optional category filter (e.g. Surgical, Non-Surgical, Diagnostics).",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "get_treatment_details",
    description:
      "Get full clinical protocol, candidacy, step-by-step process, recovery notes, and FAQs for a specific treatment by slug.",
    inputSchema: {
      type: "object",
      properties: {
        slug: {
          type: "string",
          description:
            "Treatment URL slug (e.g. fue-hair-transplant, dhi-implanter, prp-growth-factors).",
        },
      },
      required: ["slug"],
      additionalProperties: false,
    },
  },
  {
    name: "list_doctors",
    description:
      "List published, credential-verified hair restoration surgeons and specialists at Mister Hair Clinic.",
    inputSchema: {
      type: "object",
      properties: {
        clinicQuery: {
          type: "string",
          description: "Optional city or clinic name filter (e.g. Bengaluru).",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "list_clinics",
    description:
      "List all published Mister Hair clinic branches with addresses, hours, phone numbers, and Google Maps links.",
    inputSchema: {
      type: "object",
      properties: {
        city: {
          type: "string",
          description:
            "Optional city/state filter (e.g. Bengaluru, Hyderabad, Mysore, Tirupati).",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "get_pricing_overview",
    description:
      "Get Mister Hair consultation and procedure pricing guidance along with official booking links.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: "list_blog_posts",
    description:
      "Search or list published Mister Hair clinical blog posts and patient guides.",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "Optional keyword filter across title, category, or excerpt.",
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 50,
          description: "Maximum number of articles to return (default 20).",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "read_blog_post",
    description:
      "Read the full plain-text content and metadata of a published Mister Hair blog post by slug.",
    inputSchema: {
      type: "object",
      properties: {
        slug: {
          type: "string",
          description: "Blog post URL slug.",
        },
      },
      required: ["slug"],
      additionalProperties: false,
    },
  },
  {
    name: "list_results_and_testimonials",
    description:
      "List consent-verified before-and-after hair restoration results and published patient testimonials.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: "get_booking_info",
    description:
      "Get Mister Hair official booking URL, phone number, WhatsApp number, email, and clinic hours.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
];

function baseUrl(): string {
  return siteData.brand.domain.replace(/\/$/, "");
}

function stripHtml(html: string): string {
  return html
    .replace(/<\/(p|div|h1|h2|h3|h4|h5|h6|li|blockquote|section|article|tr)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function textResult(data: unknown, isError = false) {
  return {
    content: [
      {
        type: "text" as const,
        text: typeof data === "string" ? data : JSON.stringify(data, null, 2),
      },
    ],
    ...(isError ? { isError: true } : {}),
  };
}

const slugArgSchema = z.object({ slug: z.string().trim().min(1) });
const treatmentsArgSchema = z.object({ category: z.string().trim().optional() });
const doctorsArgSchema = z.object({ clinicQuery: z.string().trim().optional() });
const clinicsArgSchema = z.object({ city: z.string().trim().optional() });
const blogListArgSchema = z.object({
  query: z.string().trim().optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
});

export async function callMcpTool(
  name: string,
  rawArgs: unknown
): Promise<{
  content: { type: "text"; text: string }[];
  isError?: boolean;
}> {
  const args = rawArgs && typeof rawArgs === "object" ? rawArgs : {};
  const domain = baseUrl();

  switch (name) {
    case "list_treatments": {
      const parsed = treatmentsArgSchema.safeParse(args);
      if (!parsed.success) {
        return textResult("Invalid parameters for list_treatments.", true);
      }
      const filter = parsed.data.category?.toLowerCase();
      const all = await getPublishedTreatments();
      const filtered = filter
        ? all.filter((t) => t.category.toLowerCase().includes(filter))
        : all;
      return textResult({
        count: filtered.length,
        treatments: filtered.map((t) => ({
          slug: t.slug,
          url: `${domain}/treatments/${t.slug}`,
          number: t.number,
          category: t.category,
          title: t.title,
          shortDescription: t.shortDescription,
          sessionsDowntime: t.sessionsDowntime,
        })),
      });
    }

    case "get_treatment_details": {
      const parsed = slugArgSchema.safeParse(args);
      if (!parsed.success) {
        return textResult("Missing required parameter: slug", true);
      }
      const item = await getPublishedTreatmentBySlug(parsed.data.slug);
      if (!item) {
        const available = (await getPublishedTreatments()).map((t) => t.slug);
        return textResult(
          {
            error: `Treatment "${parsed.data.slug}" not found.`,
            availableSlugs: available,
          },
          true
        );
      }
      return textResult({
        ...item,
        url: `${domain}/treatments/${item.slug}`,
      });
    }

    case "list_doctors": {
      const parsed = doctorsArgSchema.safeParse(args);
      if (!parsed.success) {
        return textResult("Invalid parameters for list_doctors.", true);
      }
      const filter = parsed.data.clinicQuery?.toLowerCase();
      const all = await getPublishedDoctors();
      const filtered = filter
        ? all.filter((d) => d.clinic.toLowerCase().includes(filter))
        : all;
      return textResult({
        count: filtered.length,
        pageUrl: `${domain}/doctors`,
        doctors: filtered,
      });
    }

    case "list_clinics": {
      const parsed = clinicsArgSchema.safeParse(args);
      if (!parsed.success) {
        return textResult("Invalid parameters for list_clinics.", true);
      }
      const filter = parsed.data.city?.toLowerCase();
      const all = await getPublishedBranches();
      const filtered = filter
        ? all.filter(
            (b) =>
              b.city.toLowerCase().includes(filter) ||
              b.name.toLowerCase().includes(filter) ||
              b.address.toLowerCase().includes(filter)
          )
        : all;
      return textResult({
        count: filtered.length,
        pageUrl: `${domain}/clinics`,
        clinics: filtered.map((b) => ({
          id: b.id,
          name: b.name,
          city: b.city,
          isFlagship: Boolean(b.isFlagship),
          address: b.address,
          phone: b.phone,
          phoneHref: b.phoneHref,
          directionsUrl: b.directionsUrl,
          hours: b.hours,
          suites: b.suites,
        })),
      });
    }

    case "get_pricing_overview": {
      const settings = await getGlobalSettings();
      return textResult({
        pageUrl: `${domain}/pricing`,
        consultationUrl: `${domain}/contact`,
        phone: settings.phoneDisplay || siteData.contact.phoneDisplay,
        whatsapp: settings.whatsappNumber || siteData.contact.whatsappNumber,
        tiers: siteData.pricing,
      });
    }

    case "list_blog_posts": {
      const parsed = blogListArgSchema.safeParse(args);
      if (!parsed.success) {
        return textResult("Invalid parameters for list_blog_posts.", true);
      }
      const q = parsed.data.query?.toLowerCase();
      const limit = parsed.data.limit ?? 20;
      const posts = (await getPublishedBlogPosts()).filter(
        (post) =>
          (post as { seo?: { robotsIndex?: boolean } }).seo?.robotsIndex !== false
      );
      const filtered = q
        ? posts.filter(
            (p) =>
              p.title.toLowerCase().includes(q) ||
              p.category.toLowerCase().includes(q) ||
              p.excerpt.toLowerCase().includes(q)
          )
        : posts;
      const sliced = filtered.slice(0, limit);
      return textResult({
        totalMatched: filtered.length,
        returned: sliced.length,
        posts: sliced.map((p) => ({
          slug: p.slug,
          url: `${domain}/blog/${p.slug}`,
          title: p.title,
          category: p.category,
          excerpt: p.excerpt,
          readTime: p.readTime,
          author: p.author,
          publishedAt: p.publishedAt,
        })),
      });
    }

    case "read_blog_post": {
      const parsed = slugArgSchema.safeParse(args);
      if (!parsed.success) {
        return textResult("Missing required parameter: slug", true);
      }
      const { post } = await getPublishedBlogPostBySlug(parsed.data.slug);
      if (!post || post.seo?.robotsIndex === false) {
        return textResult(
          `Published blog post "${parsed.data.slug}" not found.`,
          true
        );
      }
      return textResult({
        slug: post.slug,
        url: `${domain}/blog/${post.slug}`,
        title: post.title,
        category: post.category,
        author: post.author,
        publishedAt: post.publishedAt,
        readTime: post.readTime,
        excerpt: post.excerpt,
        tags: post.tags.map((t) => t.name),
        contentText: stripHtml(post.contentHtml),
      });
    }

    case "list_results_and_testimonials": {
      const [results, testimonials] = await Promise.all([
        getPublishedResults(),
        getPublishedTestimonials(),
      ]);
      return textResult({
        resultsPageUrl: `${domain}/results`,
        complianceNote: siteData.brand.complianceLine,
        resultsCount: results.length,
        results,
        testimonialsCount: testimonials.length,
        testimonials,
      });
    }

    case "get_booking_info": {
      const settings = await getGlobalSettings();
      return textResult({
        brandName: settings.siteName || siteData.brand.name,
        website: domain,
        bookingUrl: `${domain}/contact`,
        phone: settings.phoneDisplay || siteData.contact.phoneDisplay,
        whatsappNumber: settings.whatsappNumber || siteData.contact.whatsappNumber,
        whatsappUrl: `https://wa.me/${(settings.whatsappNumber || siteData.contact.whatsappNumber).replace(/[^\d]/g, "")}`,
        email: settings.contactEmail || siteData.contact.email,
        headquartersAddress: siteData.contact.headquartersAddress,
        hoursSummary: siteData.contact.hoursSummary,
        social: {
          instagramUrl: settings.instagramUrl || null,
          youtubeUrl: settings.youtubeUrl || null,
        },
      });
    }

    default:
      return textResult(`Unknown tool "${name}".`, true);
  }
}
