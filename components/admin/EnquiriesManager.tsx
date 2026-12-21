"use client";

import React, { useMemo, useState } from "react";
import { EnquiryStatus } from "@prisma/client";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Loader2,
  RefreshCw,
  Save,
  Search,
} from "lucide-react";

export interface AdminEnquiryRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  concern: string;
  preferredClinic: string;
  preferredDate: string;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  utmTerm: string | null;
  utmContent: string | null;
  sourcePage: string;
  googleSheetOk: boolean;
  googleSheetDetail: string | null;
  leadSquaredOk: boolean;
  leadSquaredDetail: string | null;
  leadStatus: EnquiryStatus;
  staffNotes: string | null;
  createdAt: string | Date;
}

const STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: "ALL", label: "All Enquiries" },
  { value: EnquiryStatus.NEW, label: "New" },
  { value: EnquiryStatus.CONTACTED, label: "Contacted" },
  { value: EnquiryStatus.SCHEDULED, label: "Scheduled" },
  { value: EnquiryStatus.CLOSED, label: "Closed" },
  { value: EnquiryStatus.SPAM, label: "Spam" },
];

export function EnquiriesManager({
  initialEnquiries,
  canManage,
}: {
  initialEnquiries: AdminEnquiryRecord[];
  canManage: boolean;
}) {
  const [enquiries, setEnquiries] = useState<AdminEnquiryRecord[]>(initialEnquiries);
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string>(initialEnquiries[0]?.id ?? "");
  const [draftStatus, setDraftStatus] = useState<EnquiryStatus>(
    initialEnquiries[0]?.leadStatus ?? EnquiryStatus.NEW
  );
  const [draftNotes, setDraftNotes] = useState<string>(
    initialEnquiries[0]?.staffNotes ?? ""
  );
  const [saving, setSaving] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enquiries.filter((item) => {
      if (filterStatus !== "ALL" && item.leadStatus !== filterStatus) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.phone.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.preferredClinic.toLowerCase().includes(q) ||
        item.concern.toLowerCase().includes(q)
      );
    });
  }, [enquiries, filterStatus, search]);

  const selected = enquiries.find((e) => e.id === selectedId) ?? filtered[0] ?? null;

  const selectItem = (item: AdminEnquiryRecord) => {
    setSelectedId(item.id);
    setDraftStatus(item.leadStatus);
    setDraftNotes(item.staffNotes ?? "");
    setBanner(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage || !selected) return;
    setSaving(true);
    setBanner(null);
    try {
      const res = await fetch("/api/admin/enquiries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: selected.id,
          leadStatus: draftStatus,
          staffNotes: draftNotes || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "err", text: data.error || "Failed to update enquiry." });
        return;
      }
      const updated: AdminEnquiryRecord = data.enquiry;
      setEnquiries((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
      setBanner({ type: "ok", text: `Updated status to ${updated.leadStatus}.` });
    } catch {
      setBanner({ type: "err", text: "Network error updating enquiry." });
    } finally {
      setSaving(false);
    }
  };

  const handleRetrySync = async () => {
    if (!canManage || !selected) return;
    setRetrying(true);
    setBanner(null);
    try {
      const res = await fetch("/api/admin/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: selected.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: "err", text: data.error || "CRM sync retry failed." });
        return;
      }
      const updated: AdminEnquiryRecord = data.enquiry;
      setEnquiries((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
      setBanner({
        type: updated.googleSheetOk && updated.leadSquaredOk ? "ok" : "err",
        text: `Sync retry finished — Google Sheet: ${
          updated.googleSheetOk ? "Synced" : updated.googleSheetDetail
        } | LeadSquared: ${
          updated.leadSquaredOk ? "Synced" : updated.leadSquaredDetail
        }`,
      });
    } catch {
      setBanner({ type: "err", text: "Network error retrying CRM sync." });
    } finally {
      setRetrying(false);
    }
  };

  const exportCsv = () => {
    const headers = [
      "Date",
      "Name",
      "Phone",
      "Email",
      "Concern",
      "Preferred Clinic",
      "Preferred Date",
      "UTM Source",
      "UTM Medium",
      "UTM Campaign",
      "Google Sheet",
      "LeadSquared",
      "Lead Status",
    ];
    const escape = (v: unknown) =>
      `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = filtered.map((e) => [
      new Date(e.createdAt).toISOString(),
      e.name,
      e.phone,
      e.email,
      e.concern,
      e.preferredClinic,
      e.preferredDate,
      e.utmSource ?? "",
      e.utmMedium ?? "",
      e.utmCampaign ?? "",
      e.googleSheetOk ? "Synced" : "Failed",
      e.leadSquaredOk ? "Synced" : "Failed",
      e.leadStatus,
    ]);
    const csv = [headers.map(escape).join(","), ...rows.map((r) => r.map(escape).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `misterhair-enquiries-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mt-8 space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="flex flex-wrap gap-2">
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setFilterStatus(opt.value)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                filterStatus === opt.value
                  ? "bg-[#1B1612] text-[#FBF8F3]"
                  : "border border-[#1B1612]/15 bg-[#F3EBDF]/70 text-[#1B1612] hover:border-[#A44E24]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#1B1612]/45" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, phone, clinic..."
              className="rounded-full border border-[#1B1612]/15 bg-[#FBF8F3] py-2 pl-9 pr-4 text-xs text-[#1B1612] focus:border-[#A44E24] focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#1B1612]/20 bg-[#F3EBDF]/70 px-4 py-2 text-xs font-semibold text-[#1B1612] hover:border-[#A44E24]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV ({filtered.length})</span>
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-[24px] border border-[#1B1612]/10 bg-[#F3EBDF]/45 p-10 text-center text-sm text-[#1B1612]/70">
          No enquiries logged yet matching your filter. New{" "}
          <span className="font-mono text-xs">/contact</span> consultation submissions
          will appear here automatically alongside Google Sheets &amp; LeadSquared.
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5 max-h-[680px] space-y-2 overflow-y-auto pr-1">
            {filtered.map((item) => {
              const active = selected?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectItem(item)}
                  className={`w-full rounded-[18px] border p-4 text-left transition-colors ${
                    active
                      ? "border-[#A44E24] bg-[#F3EBDF]"
                      : "border-[#1B1612]/10 bg-[#FBF8F3] hover:border-[#A44E24]/40 hover:bg-[#F3EBDF]/55"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#A44E24]">
                      {item.concern}
                    </span>
                    <span className="rounded-full border border-[#1B1612]/15 bg-[#FBF8F3] px-2 py-0.5 font-mono text-[10px] uppercase text-[#1B1612]/75">
                      {item.leadStatus}
                    </span>
                  </div>
                  <p className="mt-1 font-display text-lg font-medium text-[#1B1612]">
                    {item.name} · <span className="text-sm font-normal">{item.phone}</span>
                  </p>
                  <p className="mt-1 text-[11px] text-[#1B1612]/65">
                    {item.preferredClinic} ·{" "}
                    {new Date(item.createdAt).toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2 text-[10px] font-mono">
                    <span
                      className={
                        item.googleSheetOk ? "text-emerald-800" : "text-red-700"
                      }
                    >
                      Sheet: {item.googleSheetOk ? "OK" : "Failed"}
                    </span>
                    <span
                      className={
                        item.leadSquaredOk ? "text-emerald-800" : "text-red-700"
                      }
                    >
                      LeadSquared: {item.leadSquaredOk ? "OK" : "Failed"}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {selected && (
            <form
              onSubmit={handleSave}
              className="lg:col-span-7 rounded-[26px] border border-[#1B1612]/10 bg-[#F3EBDF]/45 p-6 sm:p-8 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1B1612]/10 pb-4">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#A44E24]">
                    ENQUIRY DETAIL
                  </p>
                  <h2 className="font-display text-2xl font-medium text-[#1B1612]">
                    {selected.name}
                  </h2>
                </div>
                {canManage && (!selected.googleSheetOk || !selected.leadSquaredOk) && (
                  <button
                    type="button"
                    onClick={handleRetrySync}
                    disabled={retrying}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#A44E24] bg-[#FBF8F3] px-4 py-2 text-xs font-semibold text-[#A44E24] hover:bg-[#A44E24] hover:text-[#FBF8F3] disabled:opacity-60"
                  >
                    {retrying ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="h-3.5 w-3.5" />
                    )}
                    <span>{retrying ? "Retrying..." : "Retry Failed CRM Sync"}</span>
                  </button>
                )}
              </div>

              {banner && (
                <div
                  className={`rounded-2xl border px-4 py-3 text-xs font-medium ${
                    banner.type === "ok"
                      ? "border-emerald-800/25 bg-emerald-50 text-emerald-950"
                      : "border-red-700/30 bg-red-50 text-red-900"
                  }`}
                >
                  {banner.text}
                </div>
              )}

              <dl className="grid gap-4 rounded-[18px] border border-[#1B1612]/10 bg-[#FBF8F3] p-4 text-xs sm:grid-cols-2">
                <div>
                  <dt className="font-mono text-[10px] uppercase text-[#1B1612]/60">
                    Phone / WhatsApp
                  </dt>
                  <dd className="mt-1 font-semibold text-[#1B1612]">{selected.phone}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase text-[#1B1612]/60">
                    Email
                  </dt>
                  <dd className="mt-1 font-semibold text-[#1B1612]">{selected.email}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase text-[#1B1612]/60">
                    Primary Concern
                  </dt>
                  <dd className="mt-1 text-[#1B1612]">{selected.concern}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase text-[#1B1612]/60">
                    Clinic &amp; Requested Date
                  </dt>
                  <dd className="mt-1 text-[#1B1612]">
                    {selected.preferredClinic} ({selected.preferredDate})
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase text-[#1B1612]/60">
                    Google Sheet Sync
                  </dt>
                  <dd className="mt-1 inline-flex items-center gap-1.5 font-medium">
                    {selected.googleSheetOk ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5 text-red-700" />
                    )}
                    <span>{selected.googleSheetDetail || "Pending"}</span>
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase text-[#1B1612]/60">
                    LeadSquared CRM Sync
                  </dt>
                  <dd className="mt-1 inline-flex items-center gap-1.5 font-medium">
                    {selected.leadSquaredOk ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5 text-red-700" />
                    )}
                    <span>{selected.leadSquaredDetail || "Pending"}</span>
                  </dd>
                </div>
              </dl>

              {(selected.utmSource || selected.utmMedium || selected.utmCampaign) && (
                <div className="rounded-[18px] border border-[#1B1612]/10 bg-[#FBF8F3] p-4">
                  <p className="font-mono text-[10px] uppercase text-[#1B1612]/60">
                    Campaign Attribution (UTM)
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2 font-mono text-[11px] text-[#1B1612]">
                    {selected.utmSource && (
                      <span className="rounded-full bg-[#F3EBDF] px-2.5 py-1">
                        source: {selected.utmSource}
                      </span>
                    )}
                    {selected.utmMedium && (
                      <span className="rounded-full bg-[#F3EBDF] px-2.5 py-1">
                        medium: {selected.utmMedium}
                      </span>
                    )}
                    {selected.utmCampaign && (
                      <span className="rounded-full bg-[#F3EBDF] px-2.5 py-1">
                        campaign: {selected.utmCampaign}
                      </span>
                    )}
                  </div>
                </div>
              )}

              <div>
                <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
                  Follow-up Status
                </label>
                <select
                  disabled={!canManage}
                  value={draftStatus}
                  onChange={(e) =>
                    setDraftStatus(e.target.value as EnquiryStatus)
                  }
                  className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#1B1612]"
                >
                  {STATUS_OPTIONS.filter((s) => s.value !== "ALL").map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[#1B1612]/70">
                  Coordinator Notes
                </label>
                <textarea
                  rows={3}
                  disabled={!canManage}
                  value={draftNotes}
                  onChange={(e) => setDraftNotes(e.target.value)}
                  placeholder="Call outcome, scheduled surgeon slot, follow-up notes..."
                  className="mt-1.5 w-full rounded-xl border border-[#1B1612]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#1B1612]"
                />
              </div>

              {canManage && (
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#1B1612] px-5 py-2.5 text-xs font-semibold text-[#FBF8F3] hover:bg-[#A44E24] disabled:opacity-60"
                  >
                    {saving ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Save className="h-3.5 w-3.5" />
                    )}
                    <span>{saving ? "Saving..." : "Save Follow-up"}</span>
                  </button>
                </div>
              )}
            </form>
          )}
        </div>
      )}
    </div>
  );
}
