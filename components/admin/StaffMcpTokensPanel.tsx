"use client";

import React, { useMemo, useState } from "react";
import {
  Check,
  Copy,
  KeyRound,
  Loader2,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import type { McpAccessTokenSummary } from "@/lib/mcp-staff-auth";
import { MCP_STAFF_SCOPE_DEFINITIONS } from "@/lib/mcp-staff-scopes";
import type { AdminUserRecord } from "@/lib/user-service";
import { CmsConfirmDialog } from "@/components/admin/ui/CmsConfirmDialog";
import {
  CmsButton,
  CmsCard,
  CmsField,
  CmsInput,
  CmsSelect,
} from "@/components/admin/ui/CmsControls";
import type { CmsToastMessage } from "@/components/admin/ui/CmsToast";

export function StaffMcpTokensPanel({
  users,
  initialTokens,
  onToast,
}: {
  users: AdminUserRecord[];
  initialTokens: McpAccessTokenSummary[];
  onToast: (toast: CmsToastMessage) => void;
}) {
  const activeUsers = useMemo(() => users.filter((u) => u.isActive), [users]);
  const [tokens, setTokens] = useState<McpAccessTokenSummary[]>(initialTokens);
  const [name, setName] = useState("");
  const [userId, setUserId] = useState(activeUsers[0]?.id ?? "");
  const [expiresInDays, setExpiresInDays] = useState("90");
  const [selectedScopes, setSelectedScopes] = useState<string[]>(() =>
    MCP_STAFF_SCOPE_DEFINITIONS.filter((s) => s.defaultSelected).map((s) => s.key)
  );
  const [creating, setCreating] = useState(false);
  const [revealedToken, setRevealedToken] = useState<{
    rawToken: string;
    label: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [revokeTarget, setRevokeTarget] =
    useState<McpAccessTokenSummary | null>(null);
  const [revoking, setRevoking] = useState(false);

  const toggleScope = (scopeKey: string) => {
    setSelectedScopes((prev) =>
      prev.includes(scopeKey)
        ? prev.filter((item) => item !== scopeKey)
        : [...prev, scopeKey]
    );
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 3) {
      onToast({
        id: Date.now(),
        type: "error",
        text: "Enter a descriptive token label (at least 3 characters).",
      });
      return;
    }
    if (!userId) {
      onToast({
        id: Date.now(),
        type: "error",
        text: "Select an active staff user.",
      });
      return;
    }
    if (selectedScopes.length === 0) {
      onToast({
        id: Date.now(),
        type: "error",
        text: "Select at least one MCP permission scope.",
      });
      return;
    }

    setCreating(true);
    try {
      const res = await fetch("/api/admin/mcp-tokens", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          userId,
          allowedScopes: selectedScopes,
          expiresInDays: Number.parseInt(expiresInDays, 10) || 90,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast({
          id: Date.now(),
          type: "error",
          text: data.error || "Failed to create Staff MCP token.",
        });
        return;
      }

      setTokens((prev) => [data.token, ...prev]);
      setRevealedToken({
        rawToken: data.rawToken,
        label: data.token.name,
      });
      setCopied(false);
      setName("");
      onToast({
        id: Date.now(),
        type: "success",
        text: "Staff MCP token issued. Copy it now — it will not be shown again.",
      });
    } catch {
      onToast({
        id: Date.now(),
        type: "error",
        text: "Network error creating Staff MCP token.",
      });
    } finally {
      setCreating(false);
    }
  };

  const handleConfirmRevoke = async () => {
    if (!revokeTarget) return;
    setRevoking(true);
    try {
      const res = await fetch("/api/admin/mcp-tokens", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: revokeTarget.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast({
          id: Date.now(),
          type: "error",
          text: data.error || "Failed to revoke token.",
        });
        return;
      }
      setTokens((prev) =>
        prev.map((item) => (item.id === data.token.id ? data.token : item))
      );
      setRevokeTarget(null);
      onToast({
        id: Date.now(),
        type: "success",
        text: `Token "${data.token.name}" revoked immediately.`,
      });
    } catch {
      onToast({
        id: Date.now(),
        type: "error",
        text: "Network error revoking token.",
      });
    } finally {
      setRevoking(false);
    }
  };

  const copyRawToken = async () => {
    if (!revealedToken) return;
    await navigator.clipboard.writeText(revealedToken.rawToken);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="space-y-6">
      <CmsCard className="border-[#0F4C5C]/25 bg-[#F6F8F9]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-[14px] font-semibold text-[#0F4C5C]">
              <ShieldCheck className="h-4 w-4" />
              <span>Private Staff MCP Security Architecture</span>
            </div>
            <p className="text-[13px] text-[#16232B]">
              Endpoint:{" "}
              <code className="rounded bg-white px-2 py-0.5 font-mono text-[12px] text-[#0F4C5C] border border-[#DDE3E7]">
                https://www.misterhair.in/api/mcp/staff
              </code>
            </p>
            <p className="text-[12px] text-[#5B6B75] max-w-3xl leading-relaxed">
              Protected by SHA-256 hashed Bearer tokens, double-lock RBAC &amp; token
              scope intersection, clinic branch isolation, masked bulk enquiry lists,
              draft-only blog creation, rate limiting, and immutable AuditLog entries.
              Deleting records or changing user accounts is disabled inside MCP.
            </p>
          </div>
        </div>
      </CmsCard>

      {revealedToken && (
        <CmsCard className="border-[#C5630A]/40 bg-[#FFF8F1]">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2 text-[14px] font-semibold text-[#9A4B05]">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>
                  Copy your new token now ({revealedToken.label}) — shown only once
                </span>
              </div>
              <button
                type="button"
                onClick={() => setRevealedToken(null)}
                className="text-[12px] font-semibold text-[#5B6B75] hover:text-[#16232B]"
              >
                Dismiss
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <code className="flex-1 break-all rounded-[8px] border border-[#DDE3E7] bg-white px-3 py-2 font-mono text-[12px] text-[#16232B]">
                {revealedToken.rawToken}
              </code>
              <CmsButton type="button" variant="primary" onClick={copyRawToken}>
                {copied ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                <span>{copied ? "Copied" : "Copy token"}</span>
              </CmsButton>
            </div>
            <p className="text-[12px] text-[#5B6B75]">
              Header format for Cursor / Claude / API clients:{" "}
              <code className="font-mono text-[11px] text-[#16232B]">
                Authorization: Bearer {revealedToken.rawToken.slice(0, 18)}...
              </code>
            </p>
          </div>
        </CmsCard>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[420px_minmax(0,1fr)]">
        <CmsCard>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="flex items-center gap-2 border-b border-[#DDE3E7] pb-3">
              <KeyRound className="h-4 w-4 text-[#0F4C5C]" />
              <h2 className="text-[15px] font-semibold text-[#16232B]">
                Issue New Staff MCP Token
              </h2>
            </div>

            <CmsField label="Token label" htmlFor="mcp-token-name" required>
              <CmsInput
                id="mcp-token-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Coordinator Desk Claude"
                maxLength={80}
              />
            </CmsField>

            <CmsField label="Bind to staff account" htmlFor="mcp-token-user" required>
              <CmsSelect
                id="mcp-token-user"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
              >
                {activeUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.roles.map((r) => r.name).join(", ") || "No role"})
                  </option>
                ))}
              </CmsSelect>
            </CmsField>

            <CmsField label="Expires in" htmlFor="mcp-token-expiry">
              <CmsSelect
                id="mcp-token-expiry"
                value={expiresInDays}
                onChange={(e) => setExpiresInDays(e.target.value)}
              >
                <option value="30">30 days</option>
                <option value="90">90 days (Recommended)</option>
                <option value="180">180 days</option>
                <option value="365">365 days (Max)</option>
              </CmsSelect>
            </CmsField>

            <div className="space-y-2">
              <span className="block text-[13px] font-semibold text-[#16232B]">
                Allowed token scopes (intersected with staff role)
              </span>
              <div className="max-h-[280px] space-y-2 overflow-y-auto rounded-[8px] border border-[#DDE3E7] bg-[#F6F8F9] p-3">
                {MCP_STAFF_SCOPE_DEFINITIONS.map((scope) => {
                  const checked = selectedScopes.includes(scope.key);
                  return (
                    <label
                      key={scope.key}
                      className="flex cursor-pointer items-start gap-2.5 rounded-[6px] bg-white p-2.5 border border-[#DDE3E7]"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleScope(scope.key)}
                        className="mt-0.5 h-4 w-4 rounded border-[#DDE3E7] text-[#0F4C5C] focus:ring-[#0F4C5C]"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block text-[12px] font-semibold text-[#16232B]">
                          {scope.label}{" "}
                          <code className="font-mono text-[11px] font-normal text-[#0F4C5C]">
                            ({scope.key})
                          </code>
                        </span>
                        <span className="block text-[11px] text-[#5B6B75]">
                          {scope.description}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            <CmsButton
              type="submit"
              variant="primary"
              disabled={creating || activeUsers.length === 0}
              className="w-full"
            >
              {creating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              <span>Generate Bearer Token</span>
            </CmsButton>
          </form>
        </CmsCard>

        <CmsCard className="overflow-hidden !p-0">
          <div className="border-b border-[#DDE3E7] px-5 py-3.5">
            <h2 className="text-[15px] font-semibold text-[#16232B]">
              Issued Staff MCP Tokens ({tokens.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-[#DDE3E7] bg-[#F6F8F9] text-[12px] font-semibold text-[#5B6B75]">
                  <th className="px-4 py-3">Label &amp; Prefix</th>
                  <th className="px-4 py-3">Staff User</th>
                  <th className="px-4 py-3">Scopes</th>
                  <th className="px-4 py-3">Usage &amp; Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE3E7]">
                {tokens.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-5 py-10 text-center text-[#5B6B75]"
                    >
                      No Staff MCP tokens issued yet. Create one on the left to
                      authorize an AI client safely.
                    </td>
                  </tr>
                ) : (
                  tokens.map((t) => {
                    const expired = new Date(t.expiresAt) <= new Date();
                    const active = t.isActive && !t.revokedAt && !expired && t.userIsActive;
                    return (
                      <tr key={t.id} className="hover:bg-[#F6F8F9]/60">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#16232B]">{t.name}</p>
                          <code className="text-[11px] font-mono text-[#5B6B75]">
                            {t.tokenPrefix}...
                          </code>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-[#16232B]">{t.userName}</p>
                          <p className="text-[11px] text-[#5B6B75]">{t.userEmail}</p>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1 max-w-[220px]">
                            {t.allowedScopes.map((s) => (
                              <span
                                key={s}
                                className="rounded border border-[#DDE3E7] bg-[#F6F8F9] px-1.5 py-0.5 font-mono text-[10px] text-[#0F4C5C]"
                              >
                                {s}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-[12px]">
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              active
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : "bg-rose-50 text-rose-700 border border-rose-200"
                            }`}
                          >
                            {t.revokedAt
                              ? "Revoked"
                              : expired
                                ? "Expired"
                                : !t.userIsActive
                                  ? "User Disabled"
                                  : active
                                    ? "Active"
                                    : "Inactive"}
                          </span>
                          <p className="mt-1 text-[11px] text-[#5B6B75]">
                            Expires:{" "}
                            {new Date(t.expiresAt).toLocaleDateString("en-IN", {
                              dateStyle: "medium",
                            })}
                          </p>
                          {t.lastUsedAt && (
                            <p className="text-[11px] text-[#5B6B75]">
                              Last used:{" "}
                              {new Date(t.lastUsedAt).toLocaleString("en-IN", {
                                dateStyle: "short",
                                timeStyle: "short",
                              })}
                              {t.lastUsedIp ? ` (${t.lastUsedIp})` : ""}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {active && (
                            <CmsButton
                              type="button"
                              size="sm"
                              variant="secondary"
                              onClick={() => setRevokeTarget(t)}
                            >
                              <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                              <span>Revoke</span>
                            </CmsButton>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </CmsCard>
      </div>

      <CmsConfirmDialog
        open={Boolean(revokeTarget)}
        title="Revoke Staff MCP token?"
        message={
          revokeTarget
            ? `Any AI tool or script using "${revokeTarget.name}" (${revokeTarget.tokenPrefix}...) will be blocked immediately.`
            : ""
        }
        confirmLabel="Revoke token"
        busy={revoking}
        onConfirm={handleConfirmRevoke}
        onCancel={() => setRevokeTarget(null)}
      />
    </div>
  );
}
