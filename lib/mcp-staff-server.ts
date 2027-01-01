import { ContentStatus, EnquiryStatus } from "@prisma/client";
import { z } from "zod";
import { upsertBlogPost } from "@/lib/blog-service";
import {
  retryAdminEnquirySync,
  updateAdminEnquiry,
} from "@/lib/engagement-service";
import {
  type StaffMcpActor,
  hasStaffMcpPermission,
  isBranchAllowedForActor,
  maskEmail,
  maskPhone,
} from "@/lib/mcp-staff-auth";
import { SUPPORTED_PROTOCOL_VERSIONS, type McpToolDefinition } from "@/lib/mcp-server";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/rbac";
import { listAdminAuditLogs } from "@/lib/user-service";

export const STAFF_MCP_SERVER_INFO = {
  name: "mister-hair-staff-mcp",
  title: "Mister Hair Clinic Private Staff MCP Server",
  version: "1.0.0",
};

export { SUPPORTED_PROTOCOL_VERSIONS };

export interface StaffMcpToolSpec extends McpToolDefinition {
  requiredPermission?: string;
  anyOfPermissions?: string[];
}

export const STAFF_MCP_TOOLS: StaffMcpToolSpec[] = [
  {
    name: "staff_whoami",
    description:
      "Inspect your authenticated staff identity, roles, clinic branch scopes, and active MCP permissions.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: "staff_list_enquiries",
    requiredPermission: "enquiries:read",
    description:
      "List recent patient enquiries (email and phone are masked for privacy; automatically scoped to your assigned branches). Max 25 per request.",
    inputSchema: {
      type: "object",
      properties: {
        leadStatus: {
          type: "string",
          enum: ["ALL", "NEW", "CONTACTED", "SCHEDULED", "CLOSED", "SPAM"],
          description: "Optional lead status filter (default ALL).",
        },
        q: {
          type: "string",
          description: "Optional search text across name, concern, or clinic.",
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 25,
          description: "Maximum rows to return (1–25, default 15).",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "staff_get_enquiry",
    requiredPermission: "enquiries:read",
    description:
      "Look up one specific patient enquiry by ID for coordinator follow-up (branch-scoped and individually audit-logged).",
    inputSchema: {
      type: "object",
      properties: {
        id: {
          type: "string",
          description: "Enquiry record ID.",
        },
      },
      required: ["id"],
      additionalProperties: false,
    },
  },
  {
    name: "staff_update_enquiry",
    requiredPermission: "enquiries:manage",
    description:
      "Update a patient enquiry's follow-up status and coordinator notes (never modifies patient contact fields or deletes records).",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Enquiry record ID." },
        leadStatus: {
          type: "string",
          enum: ["NEW", "CONTACTED", "SCHEDULED", "CLOSED", "SPAM"],
          description: "Updated follow-up status.",
        },
        staffNotes: {
          type: ["string", "null"],
          description: "Coordinator follow-up notes (max 1000 chars).",
        },
      },
      required: ["id", "leadStatus"],
      additionalProperties: false,
    },
  },
  {
    name: "staff_retry_enquiry_sync",
    requiredPermission: "enquiries:manage",
    description:
      "Retry failed Google Sheet or LeadSquared CRM delivery for a specific enquiry.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Enquiry record ID." },
      },
      required: ["id"],
      additionalProperties: false,
    },
  },
  {
    name: "staff_list_blog_drafts",
    requiredPermission: "blogs:read",
    description:
      "List or search Mister Hair blog posts across DRAFT, IN_REVIEW, APPROVED, SCHEDULED, PUBLISHED, and ARCHIVED statuses.",
    inputSchema: {
      type: "object",
      properties: {
        status: {
          type: "string",
          enum: [
            "ALL",
            "DRAFT",
            "IN_REVIEW",
            "APPROVED",
            "SCHEDULED",
            "PUBLISHED",
            "ARCHIVED",
          ],
          description: "Optional workflow status filter (default ALL).",
        },
        query: {
          type: "string",
          description: "Optional search filter on title or slug.",
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 25,
          description: "Maximum posts to return (1–25, default 15).",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "staff_create_blog_draft",
    requiredPermission: "blogs:create",
    description:
      "Create a new blog post strictly as a DRAFT in CMS for human review (cannot publish live or alter existing posts).",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string", description: "Article title (3–180 chars)." },
        slug: { type: "string", description: "Optional URL slug." },
        excerpt: {
          type: "string",
          description: "Short article summary (10–400 chars).",
        },
        contentHtml: {
          type: "string",
          description: "Sanitized HTML body content.",
        },
        authorName: {
          type: "string",
          description: "Optional author label (default Mister Hair Medical Team).",
        },
        categoryName: { type: "string", description: "Optional category name." },
        tagsCsv: {
          type: "string",
          description: "Optional comma-separated tags.",
        },
      },
      required: ["title", "excerpt", "contentHtml"],
      additionalProperties: false,
    },
  },
  {
    name: "staff_list_cms_overview",
    anyOfPermissions: [
      "services:read",
      "doctors:read",
      "branches:read",
      "pages:read",
      "results:read",
      "testimonials:read",
    ],
    description:
      "View CMS draft and published content counts across treatments, doctors, branches, landing pages, results, and testimonials (only shows permitted modules).",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: "staff_get_audit_logs",
    requiredPermission: "audit:read",
    description:
      "Read recent security and CMS audit trail entries (filterable by entityType and search query).",
    inputSchema: {
      type: "object",
      properties: {
        entityType: {
          type: "string",
          description:
            "Optional entityType filter (e.g. ALL, mcp_staff, mcp_token, enquiry, blog_post, user).",
        },
        q: {
          type: "string",
          description: "Optional search string across action, summary, or actor.",
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 50,
          description: "Maximum audit entries to return (1–50, default 25).",
        },
      },
      additionalProperties: false,
    },
  },
];

export function isStaffToolAuthorized(
  actor: StaffMcpActor,
  tool: StaffMcpToolSpec
): boolean {
  if (tool.requiredPermission) {
    return hasStaffMcpPermission(actor, tool.requiredPermission);
  }
  if (tool.anyOfPermissions && tool.anyOfPermissions.length > 0) {
    return tool.anyOfPermissions.some((p) => hasStaffMcpPermission(actor, p));
  }
  return true;
}

export function getAuthorizedStaffTools(
  actor: StaffMcpActor
): McpToolDefinition[] {
  return STAFF_MCP_TOOLS.filter((tool) => isStaffToolAuthorized(actor, tool)).map(
    ({ name, description, inputSchema }) => ({
      name,
      description,
      inputSchema,
    })
  );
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

const emptyArgsSchema = z.object({}).strict();
const listEnquiriesSchema = z
  .object({
    leadStatus: z
      .enum(["ALL", "NEW", "CONTACTED", "SCHEDULED", "CLOSED", "SPAM"])
      .optional(),
    q: z.string().max(120).optional(),
    limit: z.coerce.number().int().min(1).max(25).optional(),
  })
  .strict();
const idOnlySchema = z
  .object({
    id: z.string().trim().min(1).max(100),
  })
  .strict();
const updateEnquirySchema = z
  .object({
    id: z.string().trim().min(1).max(100),
    leadStatus: z.nativeEnum(EnquiryStatus),
    staffNotes: z.string().max(1000).nullable().optional(),
  })
  .strict();
const listBlogDraftsSchema = z
  .object({
    status: z
      .enum([
        "ALL",
        "DRAFT",
        "IN_REVIEW",
        "APPROVED",
        "SCHEDULED",
        "PUBLISHED",
        "ARCHIVED",
      ])
      .optional(),
    query: z.string().max(120).optional(),
    limit: z.coerce.number().int().min(1).max(25).optional(),
  })
  .strict();
const createBlogDraftSchema = z
  .object({
    title: z.string().trim().min(3).max(180),
    slug: z.string().trim().max(180).optional(),
    excerpt: z.string().trim().min(10).max(400),
    contentHtml: z.string().trim().min(10).max(100_000),
    authorName: z.string().trim().min(2).max(120).optional(),
    categoryName: z.string().trim().max(80).optional(),
    tagsCsv: z.string().trim().max(300).optional(),
  })
  .strict();
const auditLogsSchema = z
  .object({
    entityType: z.string().trim().max(60).optional(),
    q: z.string().trim().max(120).optional(),
    limit: z.coerce.number().int().min(1).max(50).optional(),
  })
  .strict();

export type StaffToolCallOutcome =
  | {
      authorized: true;
      result: { content: { type: "text"; text: string }[]; isError?: boolean };
    }
  | { authorized: false; error: string };

export async function callStaffMcpTool(
  actor: StaffMcpActor,
  name: string,
  rawArgs: unknown
): Promise<StaffToolCallOutcome> {
  const tool = STAFF_MCP_TOOLS.find((t) => t.name === name);
  if (!tool) {
    await writeAuditLog({
      userId: actor.userId,
      action: "mcp.tool_unknown",
      entityType: "mcp_staff",
      entityId: actor.tokenId,
      summary: `Unknown Staff MCP tool "${name}" requested by ${actor.userEmail}`,
      metadata: { toolName: name, tokenPrefix: actor.tokenPrefix },
      ipAddress: actor.ipAddress,
    });
    return {
      authorized: true,
      result: textResult(`Unknown Staff MCP tool "${name}".`, true),
    };
  }

  if (!isStaffToolAuthorized(actor, tool)) {
    const required =
      tool.requiredPermission ?? tool.anyOfPermissions?.join(" | ") ?? "unknown";
    await writeAuditLog({
      userId: actor.userId,
      action: "mcp.permission_denied",
      entityType: "mcp_staff",
      entityId: actor.tokenId,
      summary: `Denied Staff MCP tool "${name}" for ${actor.userEmail} (missing ${required})`,
      metadata: {
        toolName: name,
        requiredPermission: required,
        tokenPrefix: actor.tokenPrefix,
      },
      ipAddress: actor.ipAddress,
    });
    return {
      authorized: false,
      error: `Forbidden: token or role lacks required permission (${required}) for "${name}".`,
    };
  }

  const args = rawArgs && typeof rawArgs === "object" ? rawArgs : {};

  const recordToolSuccess = async (
    summary: string,
    extraMeta?: Record<string, unknown>,
    entityId?: string
  ) => {
    await writeAuditLog({
      userId: actor.userId,
      action: "mcp.tool_call",
      entityType: "mcp_staff",
      entityId: entityId ?? actor.tokenId,
      summary,
      metadata: {
        toolName: name,
        tokenId: actor.tokenId,
        tokenPrefix: actor.tokenPrefix,
        ...(extraMeta ?? {}),
      },
      ipAddress: actor.ipAddress,
    });
  };

  switch (name) {
    case "staff_whoami": {
      const parsed = emptyArgsSchema.safeParse(args);
      if (!parsed.success) {
        return { authorized: true, result: textResult("No arguments accepted.", true) };
      }
      await recordToolSuccess(`Staff MCP identity check (${actor.tokenName})`);
      return {
        authorized: true,
        result: textResult({
          user: {
            id: actor.userId,
            name: actor.userName,
            email: actor.userEmail,
            roles: actor.roles,
          },
          token: {
            id: actor.tokenId,
            name: actor.tokenName,
            prefix: actor.tokenPrefix,
            expiresAt: actor.tokenExpiresAt,
          },
          branchScopes:
            actor.branchScopes.length > 0
              ? actor.branchScopes
              : "ALL_BRANCHES",
          effectivePermissions: Array.from(actor.effectivePermissions).sort(),
        }),
      };
    }

    case "staff_list_enquiries": {
      const parsed = listEnquiriesSchema.safeParse(args);
      if (!parsed.success) {
        return {
          authorized: true,
          result: textResult(
            parsed.error.issues[0]?.message || "Invalid enquiry filter parameters.",
            true
          ),
        };
      }
      const limit = parsed.data.limit ?? 15;
      const status = parsed.data.leadStatus ?? "ALL";
      const q = parsed.data.q?.trim();

      const rows = await prisma.enquirySubmission.findMany({
        where: {
          ...(status !== "ALL" ? { leadStatus: status as EnquiryStatus } : {}),
          ...(q
            ? {
                OR: [
                  { name: { contains: q, mode: "insensitive" } },
                  { concern: { contains: q, mode: "insensitive" } },
                  { preferredClinic: { contains: q, mode: "insensitive" } },
                ],
              }
            : {}),
        },
        orderBy: { createdAt: "desc" },
        take: actor.branchScopes.length > 0 ? 100 : limit,
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          concern: true,
          preferredClinic: true,
          preferredDate: true,
          leadStatus: true,
          googleSheetOk: true,
          leadSquaredOk: true,
          staffNotes: true,
          sourcePage: true,
          createdAt: true,
        },
      });

      const scopedRows = rows
        .filter((r) => isBranchAllowedForActor(actor, r.preferredClinic))
        .slice(0, limit);

      await recordToolSuccess(
        `Listed ${scopedRows.length} masked enquiries via Staff MCP (status=${status})`,
        { count: scopedRows.length, status }
      );

      return {
        authorized: true,
        result: textResult({
          privacyNotice:
            "Email and phone are masked in list mode. Call staff_get_enquiry(id) to inspect a single follow-up.",
          count: scopedRows.length,
          enquiries: scopedRows.map((e) => ({
            id: e.id,
            name: e.name,
            emailMasked: maskEmail(e.email),
            phoneMasked: maskPhone(e.phone),
            concern: e.concern,
            preferredClinic: e.preferredClinic,
            preferredDate: e.preferredDate,
            leadStatus: e.leadStatus,
            crmSync: {
              googleSheetOk: e.googleSheetOk,
              leadSquaredOk: e.leadSquaredOk,
            },
            hasStaffNotes: Boolean(e.staffNotes?.trim()),
            sourcePage: e.sourcePage,
            createdAt: e.createdAt.toISOString(),
          })),
        }),
      };
    }

    case "staff_get_enquiry": {
      const parsed = idOnlySchema.safeParse(args);
      if (!parsed.success) {
        return {
          authorized: true,
          result: textResult("Enquiry id is required.", true),
        };
      }
      const row = await prisma.enquirySubmission.findUnique({
        where: { id: parsed.data.id },
      });
      if (!row) {
        return {
          authorized: true,
          result: textResult(`Enquiry "${parsed.data.id}" not found.`, true),
        };
      }
      if (!isBranchAllowedForActor(actor, row.preferredClinic)) {
        await writeAuditLog({
          userId: actor.userId,
          action: "mcp.permission_denied",
          entityType: "mcp_staff",
          entityId: row.id,
          summary: `Denied cross-branch enquiry lookup (${row.preferredClinic}) for ${actor.userEmail}`,
          metadata: {
            toolName: name,
            preferredClinic: row.preferredClinic,
            tokenPrefix: actor.tokenPrefix,
          },
          ipAddress: actor.ipAddress,
        });
        return {
          authorized: false,
          error:
            "Forbidden: this enquiry belongs to a clinic branch outside your assigned scope.",
        };
      }

      await writeAuditLog({
        userId: actor.userId,
        action: "mcp.patient_enquiry_view",
        entityType: "enquiry",
        entityId: row.id,
        summary: `Viewed patient enquiry "${row.id}" (${row.preferredClinic}) via Staff MCP`,
        metadata: { tokenId: actor.tokenId, tokenPrefix: actor.tokenPrefix },
        ipAddress: actor.ipAddress,
      });

      return {
        authorized: true,
        result: textResult({
          enquiry: {
            id: row.id,
            name: row.name,
            email: row.email,
            phone: row.phone,
            concern: row.concern,
            preferredClinic: row.preferredClinic,
            preferredDate: row.preferredDate,
            leadStatus: row.leadStatus,
            staffNotes: row.staffNotes,
            sourcePage: row.sourcePage,
            utmSource: row.utmSource,
            utmMedium: row.utmMedium,
            utmCampaign: row.utmCampaign,
            googleSheetOk: row.googleSheetOk,
            googleSheetDetail: row.googleSheetDetail,
            leadSquaredOk: row.leadSquaredOk,
            leadSquaredDetail: row.leadSquaredDetail,
            createdAt: row.createdAt.toISOString(),
            updatedAt: row.updatedAt.toISOString(),
          },
        }),
      };
    }

    case "staff_update_enquiry": {
      const parsed = updateEnquirySchema.safeParse(args);
      if (!parsed.success) {
        return {
          authorized: true,
          result: textResult(
            parsed.error.issues[0]?.message || "Invalid enquiry update payload.",
            true
          ),
        };
      }
      const existing = await prisma.enquirySubmission.findUnique({
        where: { id: parsed.data.id },
        select: { id: true, preferredClinic: true },
      });
      if (!existing) {
        return {
          authorized: true,
          result: textResult(`Enquiry "${parsed.data.id}" not found.`, true),
        };
      }
      if (!isBranchAllowedForActor(actor, existing.preferredClinic)) {
        await writeAuditLog({
          userId: actor.userId,
          action: "mcp.permission_denied",
          entityType: "mcp_staff",
          entityId: existing.id,
          summary: `Denied cross-branch enquiry update (${existing.preferredClinic}) for ${actor.userEmail}`,
          metadata: { toolName: name, tokenPrefix: actor.tokenPrefix },
          ipAddress: actor.ipAddress,
        });
        return {
          authorized: false,
          error:
            "Forbidden: cannot update an enquiry outside your assigned branch scope.",
        };
      }

      const updated = await updateAdminEnquiry(
        parsed.data.id,
        {
          leadStatus: parsed.data.leadStatus,
          staffNotes: parsed.data.staffNotes,
        },
        actor.userId
      );
      await recordToolSuccess(
        `Updated enquiry "${updated.id}" to ${updated.leadStatus} via Staff MCP`,
        { leadStatus: updated.leadStatus },
        updated.id
      );

      return {
        authorized: true,
        result: textResult({
          ok: true,
          enquiry: {
            id: updated.id,
            leadStatus: updated.leadStatus,
            staffNotes: updated.staffNotes,
            updatedAt: updated.updatedAt.toISOString(),
          },
        }),
      };
    }

    case "staff_retry_enquiry_sync": {
      const parsed = idOnlySchema.safeParse(args);
      if (!parsed.success) {
        return {
          authorized: true,
          result: textResult("Enquiry id is required.", true),
        };
      }
      const existing = await prisma.enquirySubmission.findUnique({
        where: { id: parsed.data.id },
        select: { id: true, preferredClinic: true },
      });
      if (!existing) {
        return {
          authorized: true,
          result: textResult(`Enquiry "${parsed.data.id}" not found.`, true),
        };
      }
      if (!isBranchAllowedForActor(actor, existing.preferredClinic)) {
        await writeAuditLog({
          userId: actor.userId,
          action: "mcp.permission_denied",
          entityType: "mcp_staff",
          entityId: existing.id,
          summary: `Denied cross-branch CRM retry (${existing.preferredClinic}) for ${actor.userEmail}`,
          metadata: { toolName: name, tokenPrefix: actor.tokenPrefix },
          ipAddress: actor.ipAddress,
        });
        return {
          authorized: false,
          error:
            "Forbidden: cannot retry CRM sync for a branch outside your assigned scope.",
        };
      }

      const updated = await retryAdminEnquirySync(parsed.data.id, actor.userId);
      await recordToolSuccess(
        `Retried CRM sync for enquiry "${updated.id}" via Staff MCP`,
        {
          googleSheetOk: updated.googleSheetOk,
          leadSquaredOk: updated.leadSquaredOk,
        },
        updated.id
      );

      return {
        authorized: true,
        result: textResult({
          ok: true,
          enquiryId: updated.id,
          googleSheetOk: updated.googleSheetOk,
          googleSheetDetail: updated.googleSheetDetail,
          leadSquaredOk: updated.leadSquaredOk,
          leadSquaredDetail: updated.leadSquaredDetail,
        }),
      };
    }

    case "staff_list_blog_drafts": {
      const parsed = listBlogDraftsSchema.safeParse(args);
      if (!parsed.success) {
        return {
          authorized: true,
          result: textResult("Invalid blog query parameters.", true),
        };
      }
      const status = parsed.data.status ?? "ALL";
      const query = parsed.data.query?.trim();
      const limit = parsed.data.limit ?? 15;

      const posts = await prisma.blogPost.findMany({
        where: {
          ...(status !== "ALL" ? { status: status as ContentStatus } : {}),
          ...(query
            ? {
                OR: [
                  { title: { contains: query, mode: "insensitive" } },
                  { slug: { contains: query, mode: "insensitive" } },
                ],
              }
            : {}),
        },
        select: {
          id: true,
          slug: true,
          title: true,
          excerpt: true,
          status: true,
          readTime: true,
          publishedAt: true,
          updatedAt: true,
          categories: { include: { category: { select: { name: true } } } },
        },
        orderBy: { updatedAt: "desc" },
        take: limit,
      });

      await recordToolSuccess(
        `Listed ${posts.length} CMS blog records via Staff MCP (status=${status})`,
        { count: posts.length, status }
      );

      return {
        authorized: true,
        result: textResult({
          count: posts.length,
          posts: posts.map((p) => ({
            id: p.id,
            slug: p.slug,
            title: p.title,
            status: p.status,
            category: p.categories[0]?.category?.name ?? "Clinical Journal",
            excerpt: p.excerpt,
            readTime: p.readTime,
            publishedAt: p.publishedAt ? p.publishedAt.toISOString() : null,
            updatedAt: p.updatedAt.toISOString(),
          })),
        }),
      };
    }

    case "staff_create_blog_draft": {
      const parsed = createBlogDraftSchema.safeParse(args);
      if (!parsed.success) {
        return {
          authorized: true,
          result: textResult(
            parsed.error.issues[0]?.message || "Invalid blog draft payload.",
            true
          ),
        };
      }

      try {
        // Hard safety lock: Staff MCP can ONLY create DRAFTs and never publish directly.
        const saved = await upsertBlogPost(
          {
            title: parsed.data.title,
            slug: parsed.data.slug,
            excerpt: parsed.data.excerpt,
            contentHtml: parsed.data.contentHtml,
            authorName: parsed.data.authorName || "Mister Hair Medical Team",
            categoryName: parsed.data.categoryName,
            tagsCsv: parsed.data.tagsCsv,
            targetStatus: ContentStatus.DRAFT,
            revisionSummary: `Draft created via Staff MCP (${actor.tokenName})`,
            seo: {},
          },
          actor.userId,
          false
        );

        await recordToolSuccess(
          `Created blog DRAFT "${saved.title}" (/blog/${saved.slug}) via Staff MCP`,
          { blogId: saved.id, slug: saved.slug },
          saved.id
        );

        return {
          authorized: true,
          result: textResult({
            ok: true,
            note: "Created strictly as DRAFT. A human reviewer must approve and publish in /admin.",
            post: {
              id: saved.id,
              slug: saved.slug,
              title: saved.title,
              status: saved.status,
              adminEditPath: `/admin/blogs/${saved.id}`,
            },
          }),
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to create draft.";
        if (msg === "SLUG_EXISTS") {
          return {
            authorized: true,
            result: textResult(
              "A blog post with this slug already exists. Choose a unique title or slug.",
              true
            ),
          };
        }
        return { authorized: true, result: textResult(msg, true) };
      }
    }

    case "staff_list_cms_overview": {
      const parsed = emptyArgsSchema.safeParse(args);
      if (!parsed.success) {
        return { authorized: true, result: textResult("No arguments accepted.", true) };
      }
      const overview: Record<string, unknown> = {};

      if (hasStaffMcpPermission(actor, "services:read")) {
        const items = await prisma.service.findMany({
          select: { slug: true, title: true, status: true, updatedAt: true },
          orderBy: { sortOrder: "asc" },
        });
        overview.treatments = { total: items.length, items };
      }
      if (hasStaffMcpPermission(actor, "doctors:read")) {
        const items = await prisma.doctor.findMany({
          select: {
            name: true,
            role: true,
            primaryClinicLabel: true,
            status: true,
          },
          orderBy: { sortOrder: "asc" },
        });
        overview.doctors = { total: items.length, items };
      }
      if (hasStaffMcpPermission(actor, "branches:read")) {
        const items = await prisma.branch.findMany({
          select: { name: true, city: true, status: true },
          orderBy: { sortOrder: "asc" },
        });
        overview.branches = { total: items.length, items };
      }
      if (hasStaffMcpPermission(actor, "pages:read")) {
        const items = await prisma.page.findMany({
          select: { slug: true, title: true, status: true, updatedAt: true },
          orderBy: { updatedAt: "desc" },
        });
        overview.pages = { total: items.length, items };
      }
      if (hasStaffMcpPermission(actor, "results:read")) {
        const [total, published, unverified] = await Promise.all([
          prisma.resultCase.count(),
          prisma.resultCase.count({ where: { status: ContentStatus.PUBLISHED } }),
          prisma.resultCase.count({ where: { consentVerified: false } }),
        ]);
        overview.results = { total, published, unverified };
      }
      if (hasStaffMcpPermission(actor, "testimonials:read")) {
        const [total, published, unverified] = await Promise.all([
          prisma.testimonial.count(),
          prisma.testimonial.count({ where: { status: ContentStatus.PUBLISHED } }),
          prisma.testimonial.count({ where: { consentVerified: false } }),
        ]);
        overview.testimonials = { total, published, unverified };
      }

      await recordToolSuccess("Read CMS overview via Staff MCP", {
        modules: Object.keys(overview),
      });

      return { authorized: true, result: textResult({ overview }) };
    }

    case "staff_get_audit_logs": {
      const parsed = auditLogsSchema.safeParse(args);
      if (!parsed.success) {
        return {
          authorized: true,
          result: textResult("Invalid audit log query parameters.", true),
        };
      }
      const limit = parsed.data.limit ?? 25;
      const logs = await listAdminAuditLogs({
        entityType: parsed.data.entityType || "ALL",
        q: parsed.data.q || "",
        limit,
      });

      await recordToolSuccess(`Read ${logs.length} audit log records via Staff MCP`, {
        count: logs.length,
        entityType: parsed.data.entityType || "ALL",
      });

      return {
        authorized: true,
        result: textResult({
          count: logs.length,
          logs,
        }),
      };
    }

    default:
      return {
        authorized: true,
        result: textResult(`Unknown Staff MCP tool "${name}".`, true),
      };
  }
}
