export const MCP_STAFF_SCOPE_DEFINITIONS = [
  {
    key: "enquiries:read",
    label: "Read Patient Enquiries",
    description:
      "List masked enquiries and look up single patient follow-ups (individually audited).",
    defaultSelected: true,
  },
  {
    key: "enquiries:manage",
    label: "Manage Enquiry Follow-Ups",
    description:
      "Update lead status, coordinator notes, and retry CRM sync (no deletes).",
    defaultSelected: false,
  },
  {
    key: "blogs:read",
    label: "Read Blog Drafts & Posts",
    description:
      "Search and read unpublished blog drafts, scheduled articles, and published posts.",
    defaultSelected: true,
  },
  {
    key: "blogs:create",
    label: "Create Blog Drafts",
    description:
      "Create new blog articles strictly as DRAFT for human review (cannot publish live).",
    defaultSelected: false,
  },
  {
    key: "services:read",
    label: "Read Treatments",
    description: "View draft and published clinic treatment statuses in CMS.",
    defaultSelected: true,
  },
  {
    key: "doctors:read",
    label: "Read Doctors",
    description: "View draft and published doctor profiles in CMS.",
    defaultSelected: true,
  },
  {
    key: "branches:read",
    label: "Read Clinic Branches",
    description: "View draft and published clinic branches in CMS.",
    defaultSelected: true,
  },
  {
    key: "pages:read",
    label: "Read Landing Pages",
    description: "View Page Builder landing page drafts and statuses.",
    defaultSelected: true,
  },
  {
    key: "results:read",
    label: "Read Before & After Results",
    description: "View consent status and overview of clinical results.",
    defaultSelected: false,
  },
  {
    key: "testimonials:read",
    label: "Read Patient Testimonials",
    description: "View consent status and overview of patient testimonials.",
    defaultSelected: false,
  },
  {
    key: "audit:read",
    label: "Read Security Audit Logs",
    description: "Inspect recent CMS and Staff MCP audit trail events.",
    defaultSelected: false,
  },
] as const;

export type AllowedMcpScope =
  (typeof MCP_STAFF_SCOPE_DEFINITIONS)[number]["key"];

export const ALLOWED_MCP_SCOPE_SET = new Set<string>(
  MCP_STAFF_SCOPE_DEFINITIONS.map((s) => s.key)
);
