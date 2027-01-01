import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const ts = require("typescript");
const ROOT = process.cwd();

// -----------------------------------------------------------------------------
// IN-MEMORY DATABASE & SERVICE FIXTURES FOR SAFE ISOLATED INTEGRATION TESTING
// -----------------------------------------------------------------------------

const auditLogs = [];
const tokenRecords = [];
const enquiryRecords = [
  {
    id: "enq_sada_1",
    name: "Aarav Sharma",
    email: "aarav.sharma@example.com",
    phone: "+91 98765 43210",
    concern: "FUE Hair Transplant",
    preferredClinic: "MisterHair Clinic — Sadashivanagar",
    preferredDate: "2027-01-10",
    utmSource: "google",
    utmMedium: "cpc",
    utmCampaign: "blr",
    utmTerm: null,
    utmContent: null,
    sourcePage: "/contact",
    googleSheetOk: true,
    googleSheetDetail: "OK",
    leadSquaredOk: true,
    leadSquaredDetail: "OK",
    leadStatus: "NEW",
    staffNotes: "Callback at 4pm",
    createdAt: new Date("2027-01-01T10:00:00Z"),
    updatedAt: new Date("2027-01-01T10:00:00Z"),
  },
  {
    id: "enq_jaya_2",
    name: "Vikram Nair",
    email: "vikram.nair@example.com",
    phone: "+91 99887 76655",
    concern: "PRP & Growth Factors",
    preferredClinic: "MisterHair Clinic — Jayanagar",
    preferredDate: "2027-01-11",
    utmSource: null,
    utmMedium: null,
    utmCampaign: null,
    utmTerm: null,
    utmContent: null,
    sourcePage: "/contact",
    googleSheetOk: false,
    googleSheetDetail: "Timeout",
    leadSquaredOk: true,
    leadSquaredDetail: "OK",
    leadStatus: "NEW",
    staffNotes: null,
    createdAt: new Date("2027-01-01T09:00:00Z"),
    updatedAt: new Date("2027-01-01T09:00:00Z"),
  },
];
const createdBlogDraftCalls = [];
const updatedEnquiryCalls = [];

// Lightweight Next.js + Prisma module loader so real route handlers execute in Node
function createTsHarness() {
  const moduleCache = new Map();

  class MockNextResponse extends Response {
    static json(body, init = {}) {
      const headers = new Headers(init.headers || {});
      if (!headers.has("content-type")) {
        headers.set("content-type", "application/json");
      }
      return new MockNextResponse(JSON.stringify(body), {
        status: init.status ?? 200,
        headers,
      });
    }
  }

  const mockPrisma = {
    auditLog: {
      create: async ({ data }) => {
        const entry = {
          id: `audit_${auditLogs.length + 1}`,
          userId: data.userId ?? null,
          action: data.action,
          entityType: data.entityType,
          entityId: data.entityId ?? null,
          summary: data.summary ?? null,
          metadata: data.metadata ?? null,
          ipAddress: data.ipAddress ?? null,
          createdAt: new Date(),
        };
        auditLogs.push(entry);
        return entry;
      },
      findMany: async ({ where = {}, take = 25 }) => {
        return auditLogs
          .filter((row) => {
            if (where.entityType && row.entityType !== where.entityType) return false;
            return true;
          })
          .slice(-take)
          .reverse()
          .map((row) => ({
            ...row,
            user: { name: "Test Staff", email: "staff@misterhair.in" },
          }));
      },
    },
    mcpAccessToken: {
      findUnique: async ({ where }) => {
        if (where.tokenHash) {
          return tokenRecords.find((t) => t.tokenHash === where.tokenHash) ?? null;
        }
        if (where.id) {
          return tokenRecords.find((t) => t.id === where.id) ?? null;
        }
        return null;
      },
      findMany: async () => [...tokenRecords],
      create: async ({ data }) => {
        const row = { id: `tok_${tokenRecords.length + 1}`, ...data, createdAt: new Date(), updatedAt: new Date() };
        tokenRecords.push(row);
        return row;
      },
      update: async ({ where, data }) => {
        const idx = tokenRecords.findIndex((t) => t.id === where.id);
        if (idx === -1) throw new Error("NOT_FOUND");
        tokenRecords[idx] = { ...tokenRecords[idx], ...data, updatedAt: new Date() };
        return tokenRecords[idx];
      },
    },
    user: {
      findUnique: async ({ where }) => {
        const tok = tokenRecords.find((t) => t.user.id === where.id);
        return tok ? tok.user : null;
      },
    },
    enquirySubmission: {
      findMany: async () => [...enquiryRecords],
      findUnique: async ({ where }) =>
        enquiryRecords.find((e) => e.id === where.id) ?? null,
      update: async ({ where, data }) => {
        const idx = enquiryRecords.findIndex((e) => e.id === where.id);
        if (idx === -1) throw new Error("NOT_FOUND");
        enquiryRecords[idx] = { ...enquiryRecords[idx], ...data, updatedAt: new Date() };
        updatedEnquiryCalls.push({ id: where.id, data });
        return enquiryRecords[idx];
      },
    },
    blogPost: {
      findMany: async () => [
        {
          id: "blog_1",
          slug: "draft-trichoscopy-notes",
          title: "Draft Trichoscopy Notes",
          excerpt: "Internal clinical draft excerpt.",
          status: "DRAFT",
          readTime: "4 min read",
          publishedAt: null,
          updatedAt: new Date("2027-01-01T08:00:00Z"),
          categories: [],
        },
        {
          id: "blog_2",
          slug: "why-trichoscopy-comes-before-graft-counts",
          title: "Why Digital Trichoscopy Always Comes Before Graft Counts",
          excerpt: "Published article excerpt.",
          status: "PUBLISHED",
          readTime: "5 min read",
          publishedAt: new Date("2026-12-20T08:00:00Z"),
          updatedAt: new Date("2026-12-20T08:00:00Z"),
          categories: [{ category: { name: "Diagnostics" } }],
        },
      ],
    },
    page: { findMany: async () => [] },
    service: { findMany: async () => [] },
    doctor: { findMany: async () => [] },
    branch: { findMany: async () => [] },
    resultCase: { count: async () => 2 },
    testimonial: { count: async () => 3 },
  };

  const builtinMocks = {
    "next/server": { NextResponse: MockNextResponse },
    "next/cache": { revalidatePath: () => {} },
    "next/headers": {
      cookies: async () => ({ get: () => undefined, set: () => {}, delete: () => {} }),
    },
    "react": { cache: (fn) => fn },
    "@prisma/client": {
      ContentStatus: {
        DRAFT: "DRAFT",
        IN_REVIEW: "IN_REVIEW",
        APPROVED: "APPROVED",
        SCHEDULED: "SCHEDULED",
        PUBLISHED: "PUBLISHED",
        ARCHIVED: "ARCHIVED",
      },
      EnquiryStatus: {
        NEW: "NEW",
        CONTACTED: "CONTACTED",
        SCHEDULED: "SCHEDULED",
        CLOSED: "CLOSED",
        SPAM: "SPAM",
      },
    },
    "@/lib/prisma": { prisma: mockPrisma },
    "@/lib/blog-service": {
      getPublishedBlogSummaries: async () => [
        {
          id: "blog_2",
          slug: "why-trichoscopy-comes-before-graft-counts",
          title: "Why Digital Trichoscopy Always Comes Before Graft Counts",
          excerpt: "Published article excerpt.",
          category: "Diagnostics",
          readTime: "5 min read",
          author: "Mister Hair Medical Team",
          publishedAt: "20 Dec 2026",
          image: "/assets/blog-01.webp",
          imageAlt: "Trichoscopy",
          tags: [],
          robotsIndex: true,
        },
      ],
      getPublishedBlogPostBySlug: async (slug) => ({
        post:
          slug === "why-trichoscopy-comes-before-graft-counts"
            ? {
                slug,
                title: "Why Digital Trichoscopy Always Comes Before Graft Counts",
                category: "Diagnostics",
                author: "Mister Hair Medical Team",
                publishedAt: "20 Dec 2026",
                readTime: "5 min read",
                excerpt: "Published article excerpt.",
                tags: [],
                contentHtml: "<p>Published guide text.</p>",
                seo: { robotsIndex: true },
              }
            : null,
        redirectTo: null,
      }),
      upsertBlogPost: async (input, actorId, canPublish) => {
        createdBlogDraftCalls.push({ input, actorId, canPublish });
        return {
          id: "blog_new_draft_1",
          slug: input.slug || "test-draft-slug",
          title: input.title,
          status: input.targetStatus,
        };
      },
    },
    "@/lib/clinic-service": {
      getPublishedTreatments: async () => [
        {
          slug: "fue-hair-transplant",
          number: "01",
          category: "Surgical",
          title: "FUE Hair Transplant",
          shortDescription: "Individual follicular unit extraction.",
          sessionsDowntime: "Confirmed at consultation",
        },
      ],
      getPublishedTreatmentBySlug: async (slug) =>
        slug === "fue-hair-transplant"
          ? {
              slug,
              title: "FUE Hair Transplant",
              category: "Surgical",
              shortDescription: "Individual follicular unit extraction.",
            }
          : null,
      getPublishedDoctors: async () => [
        {
          name: "Dr. Saranya Thulasidoss",
          role: "Plastic Surgeon",
          qualification: "MBBS, MCh",
          registrationNumber: "TNMC",
          yearsExperience: "12+ yrs",
          clinic: "Sadashivanagar Flagship",
          focus: "Hairline architecture",
        },
      ],
      getPublishedBranches: async () => [
        {
          id: "br_1",
          name: "MisterHair Clinic — Sadashivanagar",
          city: "Bengaluru",
          isFlagship: true,
          address: "Sadashivanagar, Bengaluru",
          phone: "+91 73386 71338",
          phoneHref: "tel:+917338671338",
          directionsUrl: "https://maps.google.com",
          hours: "Mon-Sun 10am-8pm",
          suites: "3",
        },
      ],
      getPublishedResults: async () => [],
    },
    "@/lib/engagement-service": {
      getGlobalSettings: async () => ({
        siteName: "Mister Hair",
        defaultDescription: "Surgeon-led hair restoration clinic.",
        phoneDisplay: "+91 73386 71338",
        whatsappNumber: "917338671338",
        contactEmail: "reachus@misterhair.in",
        robotsAllowIndex: true,
      }),
      getPublishedTestimonials: async () => [],
      updateAdminEnquiry: async (id, input) => {
        const idx = enquiryRecords.findIndex((e) => e.id === id);
        if (idx === -1) throw new Error("NOT_FOUND");
        enquiryRecords[idx] = {
          ...enquiryRecords[idx],
          leadStatus: input.leadStatus,
          staffNotes: input.staffNotes ?? null,
          updatedAt: new Date(),
        };
        updatedEnquiryCalls.push({ id, input });
        return enquiryRecords[idx];
      },
      retryAdminEnquirySync: async (id) => {
        const row = enquiryRecords.find((e) => e.id === id);
        if (!row) throw new Error("NOT_FOUND");
        return { ...row, googleSheetOk: true };
      },
    },
  };

  function resolveModulePath(specifier, fromDir) {
    if (builtinMocks[specifier]) return { mock: builtinMocks[specifier] };

    let basePath;
    if (specifier.startsWith("@/")) {
      basePath = path.join(ROOT, specifier.slice(2));
    } else if (specifier.startsWith("./") || specifier.startsWith("../")) {
      basePath = path.resolve(fromDir, specifier);
    } else {
      return { external: specifier };
    }

    const candidates = [
      basePath,
      `${basePath}.ts`,
      `${basePath}.tsx`,
      path.join(basePath, "index.ts"),
    ];
    for (const candidate of candidates) {
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        return { file: candidate };
      }
    }
    throw new Error(`Cannot resolve module "${specifier}" from "${fromDir}"`);
  }

  function loadTs(specifier, fromDir = ROOT) {
    const resolved = resolveModulePath(specifier, fromDir);
    if (resolved.mock) return resolved.mock;
    if (resolved.external) return require(resolved.external);

    const filePath = resolved.file;
    if (moduleCache.has(filePath)) return moduleCache.get(filePath).exports;

    const source = fs.readFileSync(filePath, "utf8");
    const out = ts.transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true,
      },
    }).outputText;

    const mod = { exports: {} };
    moduleCache.set(filePath, mod);
    const localRequire = (dep) => loadTs(dep, path.dirname(filePath));
    new Function("exports", "require", "module", out)(
      mod.exports,
      localRequire,
      mod
    );
    return mod.exports;
  }

  return { loadTs };
}

const { loadTs } = createTsHarness();
const authMod = loadTs("@/lib/mcp-staff-auth");
const staffServerMod = loadTs("@/lib/mcp-staff-server");
const staffRoute = loadTs("@/app/api/mcp/staff/route.ts");
const publicRoute = loadTs("@/app/api/mcp/route.ts");
const llmsRoute = loadTs("@/app/llms.txt/route.ts");

function makeUser(opts) {
  return {
    id: opts.id,
    name: opts.name,
    email: opts.email,
    isActive: opts.isActive ?? true,
    roles: opts.roles.map((r) => ({
      role: {
        name: r.name,
        permissions: r.permissions.map((perm) => {
          const [resource, action] = perm.split(":");
          return { permission: { resource, action } };
        }),
      },
    })),
    branchScopes: (opts.branches ?? []).map((b) => ({ branch: b })),
  };
}

function registerToken(opts) {
  const { rawToken, tokenPrefix, tokenHash } = authMod.generateMcpTokenString();
  const row = {
    id: opts.id,
    name: opts.name,
    tokenPrefix,
    tokenHash,
    userId: opts.user.id,
    user: opts.user,
    allowedScopes: opts.allowedScopes,
    isActive: opts.isActive ?? true,
    expiresAt: opts.expiresAt ?? new Date(Date.now() + 86400_000),
    revokedAt: opts.revokedAt ?? null,
    lastUsedAt: null,
    lastUsedIp: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  tokenRecords.push(row);
  return { rawToken, row };
}

function makeStaffReq({ method = "POST", token, ip = "203.0.113.10", body }) {
  const headers = new Headers({
    "x-forwarded-for": ip,
    "content-type": "application/json",
  });
  if (token) headers.set("authorization", `Bearer ${token}`);
  return new Request("https://www.misterhair.in/api/mcp/staff", {
    method,
    headers,
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  });
}

function resetState() {
  auditLogs.length = 0;
  tokenRecords.length = 0;
  createdBlogDraftCalls.length = 0;
  updatedEnquiryCalls.length = 0;
  authMod.resetMcpRateLimitersForTest();
}

// -----------------------------------------------------------------------------
// SECURITY & INTEGRATION TESTS
// -----------------------------------------------------------------------------

test("1. Fail-closed auth & security headers on /api/mcp/staff", async () => {
  resetState();

  const resGet = await staffRoute.GET(makeStaffReq({ method: "GET" }));
  assert.equal(resGet.status, 401);
  assert.match(resGet.headers.get("cache-control") || "", /no-store/);
  assert.equal(resGet.headers.get("x-robots-tag"), "noindex, nofollow");
  assert.equal(resGet.headers.get("access-control-allow-origin"), null);

  const resPost = await staffRoute.POST(
    makeStaffReq({
      method: "POST",
      token: "not-a-valid-secret",
      body: { jsonrpc: "2.0", id: 1, method: "tools/list" },
    })
  );
  assert.equal(resPost.status, 401);
  assert.ok(auditLogs.some((a) => a.action === "mcp.auth_failed"));
});

test("2. Rejects revoked, expired, and disabled-user Bearer tokens without leaking secrets", async () => {
  resetState();

  const activeUser = makeUser({
    id: "usr_1",
    name: "Active Admin",
    email: "admin@misterhair.in",
    roles: [{ name: "Super Admin", permissions: [] }],
  });
  const disabledUser = makeUser({
    id: "usr_2",
    name: "Disabled Staff",
    email: "disabled@misterhair.in",
    isActive: false,
    roles: [{ name: "Super Admin", permissions: [] }],
  });

  const revoked = registerToken({
    id: "tok_revoked",
    name: "Revoked Key",
    user: activeUser,
    allowedScopes: ["enquiries:read"],
    isActive: false,
    revokedAt: new Date(),
  });
  const expired = registerToken({
    id: "tok_expired",
    name: "Expired Key",
    user: activeUser,
    allowedScopes: ["enquiries:read"],
    expiresAt: new Date(Date.now() - 60_000),
  });
  const disabledTok = registerToken({
    id: "tok_disabled_user",
    name: "Disabled User Key",
    user: disabledUser,
    allowedScopes: ["enquiries:read"],
  });

  for (const [label, tok] of [
    ["revoked", revoked.rawToken],
    ["expired", expired.rawToken],
    ["disabled", disabledTok.rawToken],
  ]) {
    const res = await staffRoute.GET(
      makeStaffReq({ method: "GET", token: tok, ip: `198.51.100.${label.length}` })
    );
    assert.equal(res.status, 401, `${label} token must be rejected`);
    for (const entry of auditLogs) {
      assert.equal(
        JSON.stringify(entry).includes(tok),
        false,
        "Audit log must never store plaintext Bearer token"
      );
    }
  }
});

test("3. Enforces double-lock RBAC + token scope intersection", async () => {
  resetState();

  const editorUser = makeUser({
    id: "usr_editor",
    name: "Content Editor",
    email: "editor@misterhair.in",
    roles: [
      {
        name: "Content Editor",
        permissions: ["blogs:read", "blogs:create", "services:read"],
      },
    ],
  });

  // Token claims enquiries:read & audit:read, but user role lacks them!
  const { rawToken: editorToken } = registerToken({
    id: "tok_editor",
    name: "Editor Claude",
    user: editorUser,
    allowedScopes: ["blogs:read", "blogs:create", "enquiries:read", "audit:read"],
  });

  const listRes = await staffRoute.POST(
    makeStaffReq({
      token: editorToken,
      body: { jsonrpc: "2.0", id: 1, method: "tools/list" },
    })
  );
  assert.equal(listRes.status, 200);
  const listJson = await listRes.json();
  const exposedNames = listJson.result.tools.map((t) => t.name);
  assert.ok(exposedNames.includes("staff_list_blog_drafts"));
  assert.ok(exposedNames.includes("staff_create_blog_draft"));
  assert.equal(exposedNames.includes("staff_list_enquiries"), false);
  assert.equal(exposedNames.includes("staff_get_audit_logs"), false);

  const deniedCall = await staffRoute.POST(
    makeStaffReq({
      token: editorToken,
      body: {
        jsonrpc: "2.0",
        id: 2,
        method: "tools/call",
        params: { name: "staff_list_enquiries", arguments: {} },
      },
    })
  );
  const deniedJson = await deniedCall.json();
  assert.equal(deniedJson.error.code, -32003);
  assert.ok(auditLogs.some((a) => a.action === "mcp.permission_denied"));
});

test("4. Masks patient PII in list mode and audits single-patient lookup", async () => {
  resetState();

  const adminUser = makeUser({
    id: "usr_super",
    name: "Super Admin",
    email: "owner@misterhair.in",
    roles: [{ name: "Super Admin", permissions: [] }],
  });
  const { rawToken } = registerToken({
    id: "tok_super",
    name: "Owner Key",
    user: adminUser,
    allowedScopes: ["enquiries:read"],
  });

  const listRes = await staffRoute.POST(
    makeStaffReq({
      token: rawToken,
      body: {
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "staff_list_enquiries", arguments: {} },
      },
    })
  );
  const listPayload = JSON.parse((await listRes.json()).result.content[0].text);
  assert.equal(listPayload.count, 2);
  assert.equal(listPayload.enquiries[0].emailMasked, "a***@e***.com");
  assert.equal(listPayload.enquiries[0].phoneMasked, "+91 ••••••3210");
  assert.equal(listPayload.enquiries[0].email, undefined);
  assert.equal(listPayload.enquiries[0].phone, undefined);

  const getRes = await staffRoute.POST(
    makeStaffReq({
      token: rawToken,
      body: {
        jsonrpc: "2.0",
        id: 2,
        method: "tools/call",
        params: { name: "staff_get_enquiry", arguments: { id: "enq_sada_1" } },
      },
    })
  );
  const getPayload = JSON.parse((await getRes.json()).result.content[0].text);
  assert.equal(getPayload.enquiry.id, "enq_sada_1");
  assert.ok(
    auditLogs.some(
      (a) =>
        a.action === "mcp.patient_enquiry_view" &&
        a.entityType === "enquiry" &&
        a.entityId === "enq_sada_1"
    )
  );
});

test("5. Enforces branch scope isolation on enquiries", async () => {
  resetState();

  const branchCoordinator = makeUser({
    id: "usr_branch",
    name: "Sadashivanagar Coordinator",
    email: "sada@misterhair.in",
    roles: [
      {
        name: "Branch Manager",
        permissions: ["enquiries:read", "enquiries:manage"],
      },
    ],
    branches: [{ id: "br_sada", name: "Sadashivanagar", city: "Bengaluru" }],
  });
  const { rawToken } = registerToken({
    id: "tok_branch",
    name: "Branch Key",
    user: branchCoordinator,
    allowedScopes: ["enquiries:read", "enquiries:manage"],
  });

  const listRes = await staffRoute.POST(
    makeStaffReq({
      token: rawToken,
      body: {
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "staff_list_enquiries", arguments: {} },
      },
    })
  );
  const listPayload = JSON.parse((await listRes.json()).result.content[0].text);
  assert.equal(listPayload.count, 1);
  assert.equal(listPayload.enquiries[0].id, "enq_sada_1");

  const crossBranchGet = await staffRoute.POST(
    makeStaffReq({
      token: rawToken,
      body: {
        jsonrpc: "2.0",
        id: 2,
        method: "tools/call",
        params: { name: "staff_get_enquiry", arguments: { id: "enq_jaya_2" } },
      },
    })
  );
  const crossJson = await crossBranchGet.json();
  assert.equal(crossJson.error.code, -32003);
  assert.ok(auditLogs.some((a) => a.action === "mcp.permission_denied"));
});

test("6. Draft-only blog creation & zero destructive tools inside Staff MCP", async () => {
  resetState();

  const toolNames = staffServerMod.STAFF_MCP_TOOLS.map((t) => t.name);
  for (const dangerous of ["delete", "user", "snippet", "publish", "password"]) {
    assert.equal(
      toolNames.some((n) => n.toLowerCase().includes(dangerous)),
      false,
      `Forbidden dangerous tool surface found: ${dangerous}`
    );
  }

  const editor = makeUser({
    id: "usr_blog",
    name: "Blog Writer",
    email: "writer@misterhair.in",
    roles: [{ name: "Content Editor", permissions: ["blogs:create"] }],
  });
  const { rawToken } = registerToken({
    id: "tok_blog",
    name: "Draft Writer Token",
    user: editor,
    allowedScopes: ["blogs:create"],
  });

  const res = await staffRoute.POST(
    makeStaffReq({
      token: rawToken,
      body: {
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: {
          name: "staff_create_blog_draft",
          arguments: {
            title: "Safe Scalp Preparation Checklist",
            excerpt: "A patient checklist to review before trichoscopy.",
            contentHtml: "<p>Clinical preparation checklist content.</p>",
          },
        },
      },
    })
  );
  assert.equal(res.status, 200);
  assert.equal(createdBlogDraftCalls.length, 1);
  assert.equal(createdBlogDraftCalls[0].input.targetStatus, "DRAFT");
  assert.equal(createdBlogDraftCalls[0].canPublish, false);
});

test("7. Enforces payload size, batch cap, and auth failure rate limit (429)", async () => {
  resetState();

  const adminUser = makeUser({
    id: "usr_rate",
    name: "Rate Admin",
    email: "rate@misterhair.in",
    roles: [{ name: "Super Admin", permissions: [] }],
  });
  const { rawToken } = registerToken({
    id: "tok_rate",
    name: "Rate Key",
    user: adminUser,
    allowedScopes: ["blogs:read"],
  });

  const hugeBody = "a".repeat(140 * 1024);
  const res413 = await staffRoute.POST(
    makeStaffReq({ token: rawToken, body: hugeBody })
  );
  assert.equal(res413.status, 413);

  const bigBatch = Array.from({ length: 11 }, (_, idx) => ({
    jsonrpc: "2.0",
    id: idx + 1,
    method: "ping",
  }));
  const resBatch = await staffRoute.POST(
    makeStaffReq({ token: rawToken, body: bigBatch })
  );
  assert.equal(resBatch.status, 400);

  const attackerIp = "203.0.113.99";
  for (let i = 0; i < 10; i++) {
    const r = await staffRoute.GET(
      makeStaffReq({ method: "GET", token: "bad", ip: attackerIp })
    );
    assert.equal(r.status, 401);
  }
  const res429 = await staffRoute.GET(
    makeStaffReq({ method: "GET", token: rawToken, ip: attackerIp })
  );
  assert.equal(res429.status, 429);
  assert.ok(res429.headers.get("retry-after"));
});

test("8. Public /api/mcp and /llms.txt remain strictly isolated from staff & patient data", async () => {
  resetState();

  const pubGet = await publicRoute.GET(
    new Request("https://www.misterhair.in/api/mcp", { method: "GET" })
  );
  assert.equal(pubGet.status, 200);
  const pubJson = await pubGet.json();
  assert.equal(pubJson.tools.length, 9);
  assert.equal(
    pubJson.tools.some((t) => t.name.startsWith("staff_")),
    false
  );

  const llmsRes = await llmsRoute.GET();
  assert.equal(llmsRes.status, 200);
  const llmsText = await llmsRes.text();
  assert.match(llmsText, /FUE Hair Transplant/);
  assert.equal(llmsText.includes("aarav.sharma@example.com"), false);
  assert.equal(llmsText.includes("Draft Trichoscopy Notes"), false);
});
