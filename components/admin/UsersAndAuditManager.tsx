"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  History,
  KeyRound,
  Loader2,
  LogOut,
  Plus,
  RefreshCw,
  Save,
  Search,
  Shield,
  Users,
} from "lucide-react";
import type { McpAccessTokenSummary } from "@/lib/mcp-staff-auth";
import type {
  AdminAuditLogRecord,
  AdminRoleItem,
  AdminUserRecord,
} from "@/lib/user-service";
import { StaffMcpTokensPanel } from "@/components/admin/StaffMcpTokensPanel";
import { CmsConfirmDialog } from "@/components/admin/ui/CmsConfirmDialog";
import {
  CmsButton,
  CmsCard,
  CmsField,
  CmsInput,
  CmsSelect,
} from "@/components/admin/ui/CmsControls";
import { CmsPageHeader } from "@/components/admin/ui/CmsPageHeader";
import { CmsToast, type CmsToastMessage } from "@/components/admin/ui/CmsToast";

interface UserFormState {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
  roleIds: string[];
  password: string;
  lastLoginAt: string | null;
  sessionVersion: number;
  auditCount: number;
}

type FieldErrorMap = Record<string, string>;

const ENTITY_FILTER_OPTIONS = [
  { value: "ALL", label: "All activity" },
  { value: "user", label: "Staff accounts" },
  { value: "blog_post", label: "Blogs" },
  { value: "service", label: "Treatments" },
  { value: "doctor", label: "Doctors" },
  { value: "branch", label: "Branches" },
  { value: "result_case", label: "Before & after" },
  { value: "testimonial", label: "Testimonials" },
  { value: "enquiry", label: "Enquiries" },
  { value: "mcp_staff", label: "Staff MCP access" },
  { value: "mcp_token", label: "Staff MCP tokens" },
  { value: "redirect", label: "301 Redirects" },
  { value: "global_settings", label: "Global SEO" },
  { value: "code_snippet", label: "Custom Code" },
  { value: "media", label: "Media" },
];

function toForm(user: AdminUserRecord): UserFormState {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    isActive: user.isActive,
    roleIds: user.roles.map((r) => r.id),
    password: "",
    lastLoginAt: user.lastLoginAt,
    sessionVersion: user.sessionVersion,
    auditCount: user.auditCount,
  };
}

function emptyUser(defaultRoleId?: string): UserFormState {
  return {
    id: "",
    name: "",
    email: "",
    isActive: true,
    roleIds: defaultRoleId ? [defaultRoleId] : [],
    password: "",
    lastLoginAt: null,
    sessionVersion: 1,
    auditCount: 0,
  };
}

export function UsersAndAuditManager({
  currentAdminId,
  canManageUsers,
  canReadAudit,
  initialTab,
  initialUsers,
  roles,
  initialLogs,
  initialMcpTokens,
}: {
  currentAdminId: string;
  canManageUsers: boolean;
  canReadAudit: boolean;
  initialTab: "users" | "audit" | "mcp";
  initialUsers: AdminUserRecord[];
  roles: AdminRoleItem[];
  initialLogs: AdminAuditLogRecord[];
  initialMcpTokens: McpAccessTokenSummary[];
}) {
  const [tab, setTab] = useState<"users" | "audit" | "mcp">(initialTab);
  const [users, setUsers] = useState<AdminUserRecord[]>(initialUsers);

  const defaultEditorRoleId = useMemo(
    () => roles.find((r) => r.name === "Content Editor")?.id ?? roles[0]?.id,
    [roles]
  );

  const initialForm = useMemo(
    () =>
      initialUsers[0]
        ? toForm(initialUsers[0])
        : emptyUser(defaultEditorRoleId),
    [initialUsers, defaultEditorRoleId]
  );

  const [form, setFormState] = useState<UserFormState>(initialForm);
  const [isDirty, setIsDirty] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [searchUsers, setSearchUsers] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "INACTIVE">(
    "ALL"
  );
  const [fieldErrors, setFieldErrors] = useState<FieldErrorMap>({});
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const [revokeDialogOpen, setRevokeDialogOpen] = useState(false);
  const [pendingSwitch, setPendingSwitch] = useState<UserFormState | null>(null);
  const [toast, setToast] = useState<CmsToastMessage | null>(null);

  // Audit logs state
  const [logs, setLogs] = useState<AdminAuditLogRecord[]>(initialLogs);
  const [logSearch, setLogSearch] = useState("");
  const [entityFilter, setEntityFilter] = useState("ALL");
  const [loadingLogs, setLoadingLogs] = useState(false);

  const setForm: React.Dispatch<React.SetStateAction<UserFormState>> =
    useCallback((action) => {
      setFormState(action);
      setIsDirty(true);
    }, []);

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!isDirty) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty]);

  const filteredUsers = useMemo(() => {
    const q = searchUsers.trim().toLowerCase();
    return users.filter((u) => {
      if (statusFilter === "ACTIVE" && !u.isActive) return false;
      if (statusFilter === "INACTIVE" && u.isActive) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.roles.some((r) => r.name.toLowerCase().includes(q))
      );
    });
  }, [users, searchUsers, statusFilter]);

  const applySelection = (nextForm: UserFormState) => {
    setFormState(nextForm);
    setIsDirty(false);
    setShowPassword(false);
    setFieldErrors({});
    setServerError("");
  };

  const requestSwitch = (nextForm: UserFormState) => {
    if (isDirty) {
      setPendingSwitch(nextForm);
      return;
    }
    applySelection(nextForm);
  };

  const toggleRole = (roleId: string) => {
    setForm((prev) => {
      const exists = prev.roleIds.includes(roleId);
      const next = exists
        ? prev.roleIds.filter((id) => id !== roleId)
        : [...prev.roleIds, roleId];
      return { ...prev, roleIds: next };
    });
  };

  const validateForm = (): boolean => {
    const errors: FieldErrorMap = {};
    if (form.name.trim().length < 2) {
      errors.name = "Enter full staff name (at least 2 characters).";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errors.email = "Enter a valid staff email address.";
    }
    if (!form.id && form.password.trim().length < 8) {
      errors.password = "Set an initial password of at least 8 characters.";
    }
    if (
      form.id &&
      form.password.trim().length > 0 &&
      form.password.trim().length < 8
    ) {
      errors.password = "New password must be at least 8 characters.";
    }
    if (form.roleIds.length === 0) {
      errors.roleIds = "Select at least one role for this staff account.";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageUsers) return;
    setServerError("");
    if (!validateForm()) {
      setToast({
        id: Date.now(),
        type: "error",
        text: "Please check highlighted fields before saving.",
      });
      return;
    }

    setSaving(true);
    try {
      const isEdit = Boolean(form.id);
      const res = await fetch("/api/admin/users", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: form.id || undefined,
          name: form.name,
          email: form.email,
          isActive: form.isActive,
          roleIds: form.roleIds,
          password: form.password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Failed to save staff account.";
        setServerError(msg);
        setToast({ id: Date.now(), type: "error", text: msg });
        return;
      }

      const saved: AdminUserRecord = data.user;
      setUsers((prev) => {
        const exists = prev.some((u) => u.id === saved.id);
        const next = exists
          ? prev.map((u) => (u.id === saved.id ? saved : u))
          : [...prev, saved];
        return next.sort(
          (a, b) => Number(b.isActive) - Number(a.isActive) || a.name.localeCompare(b.name)
        );
      });
      const hadPasswordUpdate = Boolean(form.password.trim());
      applySelection(toForm(saved));
      setToast({
        id: Date.now(),
        type: "success",
        text: `Saved "${saved.name}" (${saved.isActive ? "Active" : "Inactive"}${
          hadPasswordUpdate ? " · password updated" : ""
        }).`,
      });
    } catch {
      const msg = "Network error while saving staff account.";
      setServerError(msg);
      setToast({ id: Date.now(), type: "error", text: msg });
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmRevoke = async () => {
    if (!canManageUsers || !form.id) return;
    setRevoking(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: form.id, action: "revoke_sessions" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setToast({
          id: Date.now(),
          type: "error",
          text: data.error || "Could not revoke active sessions.",
        });
        return;
      }
      const saved: AdminUserRecord = data.user;
      setUsers((prev) => prev.map((u) => (u.id === saved.id ? saved : u)));
      setFormState((prev) => ({
        ...prev,
        sessionVersion: saved.sessionVersion,
      }));
      setRevokeDialogOpen(false);
      setToast({
        id: Date.now(),
        type: "success",
        text: `Signed out all active sessions for "${saved.name}".`,
      });
    } catch {
      setToast({
        id: Date.now(),
        type: "error",
        text: "Network error revoking sessions.",
      });
    } finally {
      setRevoking(false);
    }
  };

  const refreshAuditLogs = async (nextQ = logSearch, nextEntity = entityFilter) => {
    if (!canReadAudit) return;
    setLoadingLogs(true);
    try {
      const qs = new URLSearchParams({
        q: nextQ,
        entityType: nextEntity,
        limit: "150",
      });
      const res = await fetch(`/api/admin/audit-logs?${qs.toString()}`);
      const data = await res.json();
      if (res.ok && Array.isArray(data.logs)) {
        setLogs(data.logs);
      } else {
        setToast({
          id: Date.now(),
          type: "error",
          text: data.error || "Could not refresh audit logs.",
        });
      }
    } catch {
      setToast({
        id: Date.now(),
        type: "error",
        text: "Network error refreshing audit logs.",
      });
    } finally {
      setLoadingLogs(false);
    }
  };

  return (
    <>
      <CmsPageHeader
        eyebrow="Access control & activity history"
        title="Staff Accounts & Audit Logs"
        description="Manage clinic staff logins, assign role permissions, reset passwords or force sign-out, and inspect CMS audit logs."
        actions={
          canManageUsers &&
          tab === "users" && (
            <CmsButton
              type="button"
              variant="primary"
              onClick={() => requestSwitch(emptyUser(defaultEditorRoleId))}
            >
              <Plus className="h-4 w-4" />
              <span>Add staff member</span>
            </CmsButton>
          )
        }
      />

      {/* Top tab switcher */}
      <div className="mb-6 flex flex-wrap gap-2">
        {canManageUsers && (
          <button
            type="button"
            onClick={() => setTab("users")}
            className={`inline-flex h-[42px] items-center gap-2 rounded-[8px] px-4 text-[14px] font-semibold transition-colors ${
              tab === "users"
                ? "bg-[#0F4C5C] text-white"
                : "border border-[#DDE3E7] bg-white text-[#5B6B75] hover:bg-[#F6F8F9] hover:text-[#16232B]"
            }`}
          >
            <Users className="h-4 w-4" />
            <span>Staff Accounts ({users.length})</span>
          </button>
        )}
        {canManageUsers && (
          <button
            type="button"
            onClick={() => setTab("mcp")}
            className={`inline-flex h-[42px] items-center gap-2 rounded-[8px] px-4 text-[14px] font-semibold transition-colors ${
              tab === "mcp"
                ? "bg-[#0F4C5C] text-white"
                : "border border-[#DDE3E7] bg-white text-[#5B6B75] hover:bg-[#F6F8F9] hover:text-[#16232B]"
            }`}
          >
            <KeyRound className="h-4 w-4" />
            <span>Staff MCP Tokens ({initialMcpTokens.length})</span>
          </button>
        )}
        {canReadAudit && (
          <button
            type="button"
            onClick={() => setTab("audit")}
            className={`inline-flex h-[42px] items-center gap-2 rounded-[8px] px-4 text-[14px] font-semibold transition-colors ${
              tab === "audit"
                ? "bg-[#0F4C5C] text-white"
                : "border border-[#DDE3E7] bg-white text-[#5B6B75] hover:bg-[#F6F8F9] hover:text-[#16232B]"
            }`}
          >
            <History className="h-4 w-4" />
            <span>Audit Logs ({logs.length})</span>
          </button>
        )}
      </div>

      {/* TAB 1: STAFF ACCOUNTS */}
      {tab === "users" && canManageUsers && (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
          {/* Left sticky staff directory */}
          <aside className="flex flex-col rounded-[12px] border border-[#DDE3E7] bg-white lg:sticky lg:top-[32px] lg:h-[calc(100vh-64px)]">
            <div className="space-y-3 border-b border-[#DDE3E7] p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-semibold text-[#16232B]">
                  All staff ({users.length})
                </span>
                <CmsButton
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => requestSwitch(emptyUser(defaultEditorRoleId))}
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add</span>
                </CmsButton>
              </div>

              <div className="relative">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6B75]"
                />
                <input
                  type="search"
                  value={searchUsers}
                  onChange={(e) => setSearchUsers(e.target.value)}
                  placeholder="Filter name, email, role..."
                  className="h-[40px] w-full rounded-[8px] border border-[#DDE3E7] bg-[#F6F8F9] pl-9 pr-3 text-[13px] text-[#16232B] placeholder:text-[#5B6B75] focus:border-[#0F4C5C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/20"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: "ALL", label: "All" },
                    { id: "ACTIVE", label: "Active" },
                    { id: "INACTIVE", label: "Inactive" },
                  ] as const
                ).map((pill) => (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setStatusFilter(pill.id)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      statusFilter === pill.id
                        ? "bg-[#0F4C5C] text-white"
                        : "bg-[#F6F8F9] text-[#5B6B75] hover:bg-[#DDE3E7]/50 hover:text-[#16232B]"
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="max-h-[340px] flex-1 space-y-1.5 overflow-y-auto p-3 lg:max-h-none">
              {filteredUsers.length === 0 ? (
                <p className="px-2 py-6 text-center text-[13px] text-[#5B6B75]">
                  No staff accounts match your filter.
                </p>
              ) : (
                filteredUsers.map((u) => {
                  const selected = form.id === u.id;
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => requestSwitch(toForm(u))}
                      className={`w-full rounded-[8px] border p-3 text-left transition-colors ${
                        selected
                          ? "border-[#0F4C5C] bg-[#0F4C5C]/6"
                          : "border-transparent bg-white hover:border-[#DDE3E7] hover:bg-[#F6F8F9]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[11px] font-semibold text-[#0F4C5C]">
                          {u.roles.map((r) => r.name).join(", ") || "No role"}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                            u.isActive
                              ? "border-[#1F8A5B]/25 bg-[#1F8A5B]/12 text-[#1F8A5B]"
                              : "border-[#DDE3E7] bg-[#F6F8F9] text-[#5B6B75]"
                          }`}
                        >
                          {u.isActive ? "Active" : "Inactive"}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-[14px] font-semibold text-[#16232B]">
                        {u.name}
                        {u.id === currentAdminId ? " (You)" : ""}
                      </p>
                      <p className="mt-0.5 truncate text-[12px] text-[#5B6B75]">
                        {u.email}
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Right staff form */}
          <form
            onSubmit={handleSave}
            noValidate
            className="w-full max-w-[900px] min-w-0 space-y-5"
          >
            {/* Sticky form header */}
            <div className="sticky top-[56px] z-20 rounded-[12px] border border-[#DDE3E7] bg-white/95 px-5 py-3.5 shadow-xs backdrop-blur-sm sm:px-6 lg:top-[16px]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate text-[18px] font-bold text-[#16232B]">
                      {form.name || "New staff account"}
                    </h2>
                    {form.id === currentAdminId && (
                      <span className="rounded-full border border-[#0F4C5C]/25 bg-[#0F4C5C]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#0F4C5C]">
                        Your account
                      </span>
                    )}
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        form.isActive
                          ? "border-[#1F8A5B]/25 bg-[#1F8A5B]/12 text-[#1F8A5B]"
                          : "border-[#DDE3E7] bg-[#F6F8F9] text-[#5B6B75]"
                      }`}
                    >
                      {form.isActive ? "Active" : "Inactive"}
                    </span>
                    {isDirty && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#B7791F]/30 bg-[#B7791F]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#B7791F]">
                        <AlertTriangle className="h-3 w-3" />
                        <span>Unsaved changes</span>
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[12px] text-[#5B6B75]">
                    {form.id
                      ? `Session v${form.sessionVersion} · ${form.auditCount} logged actions${
                          form.lastLoginAt
                            ? ` · Last sign-in ${new Date(form.lastLoginAt).toLocaleDateString("en-IN")}`
                            : " · Not signed in yet"
                        }`
                      : "Create a staff account and assign one or more access roles."}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {form.id && (
                    <CmsButton
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setRevokeDialogOpen(true)}
                    >
                      <LogOut className="h-3.5 w-3.5 text-[#C53030]" />
                      <span>Force sign out</span>
                    </CmsButton>
                  )}
                  <CmsButton
                    type="submit"
                    variant="primary"
                    size="sm"
                    disabled={saving}
                  >
                    {saving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    <span>{saving ? "Saving..." : "Save account"}</span>
                  </CmsButton>
                </div>
              </div>
            </div>

            {serverError && (
              <div
                role="alert"
                className="rounded-[10px] border border-[#C53030]/35 bg-[#C53030]/8 px-4 py-3 text-[13px] font-medium text-[#C53030]"
              >
                {serverError}
              </div>
            )}

            {/* Card 1: Account details */}
            <CmsCard
              title="Account details"
              description="Staff member's display name, login email, and active status."
            >
              <div className="grid grid-cols-1 gap-x-[24px] gap-y-[20px] md:grid-cols-12">
                <CmsField
                  label="Full name"
                  htmlFor="staff-name"
                  required
                  error={fieldErrors.name}
                  className="col-span-12 md:col-span-6"
                >
                  <CmsInput
                    id="staff-name"
                    type="text"
                    required
                    autoComplete="off"
                    hasError={Boolean(fieldErrors.name)}
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Clinic Coordinator"
                  />
                </CmsField>

                <CmsField
                  label="Login email"
                  htmlFor="staff-email"
                  required
                  error={fieldErrors.email}
                  className="col-span-12 md:col-span-6"
                >
                  <CmsInput
                    id="staff-email"
                    type="email"
                    required
                    autoComplete="off"
                    hasError={Boolean(fieldErrors.email)}
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="coordinator@misterhair.in"
                  />
                </CmsField>

                <CmsField
                  label="Account status"
                  htmlFor="staff-status"
                  hint="Inactive users are blocked from signing in immediately."
                  className="col-span-12 md:col-span-6"
                >
                  <CmsSelect
                    id="staff-status"
                    value={form.isActive ? "active" : "inactive"}
                    onChange={(e) =>
                      setForm({ ...form, isActive: e.target.value === "active" })
                    }
                  >
                    <option value="active">Active (Can sign in)</option>
                    <option value="inactive">Inactive (Access suspended)</option>
                  </CmsSelect>
                </CmsField>
              </div>
            </CmsCard>

            {/* Card 2: Password */}
            <CmsCard
              title="Password"
              description={
                form.id
                  ? "Leave blank to keep the existing password, or enter a new password to reset it."
                  : "Set an initial password (at least 8 characters) for this staff account."
              }
            >
              <div className="grid grid-cols-1 gap-x-[24px] gap-y-[20px] md:grid-cols-12">
                <CmsField
                  label={form.id ? "New password (optional)" : "Password"}
                  htmlFor="staff-password"
                  required={!form.id}
                  error={fieldErrors.password}
                  hint={
                    form.id
                      ? "Resetting another staff member's password signs out their existing sessions automatically."
                      : "Share this password privately with the staff member."
                  }
                  className="col-span-12 md:col-span-8"
                >
                  <div className="relative">
                    <KeyRound
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6B75]"
                    />
                    <CmsInput
                      id="staff-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      hasError={Boolean(fieldErrors.password)}
                      value={form.password}
                      onChange={(e) =>
                        setForm({ ...form, password: e.target.value })
                      }
                      placeholder={
                        form.id
                          ? "Leave blank to keep current password"
                          : "Minimum 8 characters"
                      }
                      className="pl-9 pr-11"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-[#5B6B75] hover:bg-[#F6F8F9] hover:text-[#16232B]"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </CmsField>
              </div>
            </CmsCard>

            {/* Card 3: Roles & Permissions */}
            <CmsCard
              title="Roles & access permissions"
              description="Select one or more roles to control which modules and actions this staff member can access."
            >
              {fieldErrors.roleIds && (
                <p
                  role="alert"
                  className="mb-4 text-[13px] font-medium text-[#C53030]"
                >
                  {fieldErrors.roleIds}
                </p>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {roles.map((role) => {
                  const checked = form.roleIds.includes(role.id);
                  return (
                    <label
                      key={role.id}
                      className={`flex cursor-pointer flex-col justify-between rounded-[10px] border p-4 transition-colors ${
                        checked
                          ? "border-[#0F4C5C] bg-[#0F4C5C]/5"
                          : "border-[#DDE3E7] bg-white hover:bg-[#F6F8F9]"
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleRole(role.id)}
                              className="h-4 w-4 accent-[#0F4C5C]"
                            />
                            <span className="text-[14px] font-semibold text-[#16232B]">
                              {role.name}
                            </span>
                          </div>
                          {checked && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0F4C5C]" />
                          )}
                        </div>
                        {role.description && (
                          <p className="mt-1.5 pl-6 text-[12px] leading-relaxed text-[#5B6B75]">
                            {role.description}
                          </p>
                        )}
                      </div>

                      <div className="mt-3 flex flex-wrap gap-1 pl-6">
                        {role.name === "Super Admin" ? (
                          <span className="inline-flex items-center gap-1 rounded bg-[#0F4C5C]/12 px-2 py-0.5 text-[10px] font-semibold text-[#0F4C5C]">
                            <Shield className="h-3 w-3" />
                            <span>Full access to all modules</span>
                          </span>
                        ) : (
                          <>
                            {role.permissions.slice(0, 5).map((p) => (
                              <span
                                key={p.key}
                                className="rounded bg-[#F6F8F9] px-1.5 py-0.5 font-mono text-[10px] text-[#5B6B75]"
                              >
                                {p.key}
                              </span>
                            ))}
                            {role.permissions.length > 5 && (
                              <span className="rounded bg-[#F6F8F9] px-1.5 py-0.5 text-[10px] font-medium text-[#5B6B75]">
                                +{role.permissions.length - 5} more
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    </label>
                  );
                })}
              </div>
            </CmsCard>
          </form>
        </div>
      )}

      {/* TAB 2: STAFF MCP TOKENS */}
      {tab === "mcp" && canManageUsers && (
        <StaffMcpTokensPanel
          users={users}
          initialTokens={initialMcpTokens}
          onToast={setToast}
        />
      )}

      {/* TAB 3: AUDIT LOGS */}
      {tab === "audit" && canReadAudit && (
        <div className="space-y-5">
          <CmsCard>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                refreshAuditLogs();
              }}
              className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end"
            >
              <CmsField
                label="Search audit trail"
                htmlFor="audit-q"
                className="col-span-12 md:col-span-6"
              >
                <div className="relative">
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6B75]"
                  />
                  <CmsInput
                    id="audit-q"
                    type="search"
                    value={logSearch}
                    onChange={(e) => setLogSearch(e.target.value)}
                    placeholder="Search summary, action, staff name or email..."
                    className="pl-9"
                  />
                </div>
              </CmsField>

              <CmsField
                label="Module / entity type"
                htmlFor="audit-entity"
                className="col-span-12 md:col-span-4"
              >
                <CmsSelect
                  id="audit-entity"
                  value={entityFilter}
                  onChange={(e) => {
                    const next = e.target.value;
                    setEntityFilter(next);
                    refreshAuditLogs(logSearch, next);
                  }}
                >
                  {ENTITY_FILTER_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </CmsSelect>
              </CmsField>

              <div className="col-span-12 md:col-span-2">
                <CmsButton
                  type="submit"
                  variant="primary"
                  disabled={loadingLogs}
                  className="w-full"
                >
                  {loadingLogs ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <RefreshCw className="h-4 w-4" />
                  )}
                  <span>Filter</span>
                </CmsButton>
              </div>
            </form>
          </CmsCard>

          <CmsCard className="overflow-hidden !p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[#DDE3E7] bg-[#F6F8F9] text-[12px] font-semibold text-[#5B6B75]">
                    <th className="px-5 py-3.5">Date &amp; time</th>
                    <th className="px-4 py-3.5">Staff user</th>
                    <th className="px-4 py-3.5">Action</th>
                    <th className="px-5 py-3.5">Summary</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDE3E7]">
                  {logs.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-5 py-10 text-center text-[#5B6B75]"
                      >
                        No audit log events match your filter.
                      </td>
                    </tr>
                  ) : (
                    logs.map((log) => (
                      <tr key={log.id} className="hover:bg-[#F6F8F9]/60">
                        <td className="whitespace-nowrap px-5 py-3.5 text-[12px] text-[#5B6B75]">
                          {new Date(log.createdAt).toLocaleString("en-IN", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-[#16232B]">
                            {log.actorName}
                          </p>
                          {log.actorEmail && (
                            <p className="text-[11px] text-[#5B6B75]">
                              {log.actorEmail}
                            </p>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <span className="inline-flex rounded-md border border-[#DDE3E7] bg-[#F6F8F9] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#0F4C5C]">
                            {log.action}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-[#16232B]">
                          {log.summary || `${log.entityType} (${log.entityId ?? "-"})`}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CmsCard>
        </div>
      )}

      {/* Force sign-out confirmation dialog */}
      <CmsConfirmDialog
        open={revokeDialogOpen}
        title="Force sign out active sessions?"
        message={`All browsers currently logged in as "${form.name}" (${form.email}) will be signed out immediately on their next request.`}
        confirmLabel="Force sign out"
        busy={revoking}
        onConfirm={handleConfirmRevoke}
        onCancel={() => setRevokeDialogOpen(false)}
      />

      {/* Unsaved changes warning */}
      <CmsConfirmDialog
        open={Boolean(pendingSwitch)}
        title="Discard unsaved changes?"
        message="You have unsaved edits on this staff account. Switch anyway and discard them?"
        confirmLabel="Discard edits"
        onConfirm={() => {
          if (pendingSwitch) {
            applySelection(pendingSwitch);
            setPendingSwitch(null);
          }
        }}
        onCancel={() => setPendingSwitch(null)}
      />

      <CmsToast toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}
