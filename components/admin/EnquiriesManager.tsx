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
import {
  CmsButton,
  CmsCard,
  CmsField,
  CmsSelect,
  CmsTextarea,
} from "@/components/admin/ui/CmsControls";
import { CmsPageHeader } from "@/components/admin/ui/CmsPageHeader";
import { CmsToast, type CmsToastMessage } from "@/components/admin/ui/CmsToast";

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
  { value: "ALL", label: "All enquiries" },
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
  const [toast, setToast] = useState<CmsToastMessage | null>(null);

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
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage || !selected) return;
    setSaving(true);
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
        setToast({
          id: Date.now(),
          type: "error",
          text: data.error || "Failed to update enquiry.",
        });
        return;
      }
      const updated: AdminEnquiryRecord = data.enquiry;
      setEnquiries((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
      setToast({
        id: Date.now(),
        type: "success",
        text: `Updated status to ${updated.leadStatus}.`,
      });
    } catch {
      setToast({
        id: Date.now(),
        type: "error",
        text: "Network error updating enquiry.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleRetrySync = async () => {
    if (!canManage || !selected) return;
    setRetrying(true);
    try {
      const res = await fetch("/api/admin/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: selected.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setToast({
          id: Date.now(),
          type: "error",
          text: data.error || "CRM sync retry failed.",
        });
        return;
      }
      const updated: AdminEnquiryRecord = data.enquiry;
      setEnquiries((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
      setToast({
        id: Date.now(),
        type: updated.googleSheetOk && updated.leadSquaredOk ? "success" : "error",
        text: `Sync retry finished (Sheet: ${
          updated.googleSheetOk ? "OK" : "Failed"
        }, LeadSquared: ${updated.leadSquaredOk ? "OK" : "Failed"}).`,
      });
    } catch {
      setToast({
        id: Date.now(),
        type: "error",
        text: "Network error retrying CRM sync.",
      });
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
    const escape = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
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
    const csv = [
      headers.map(escape).join(","),
      ...rows.map((r) => r.map(escape).join(",")),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `misterhair-enquiries-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <CmsPageHeader
        eyebrow="Consultation intake & CRM monitor"
        title="Website enquiries & CRM sync"
        description="Track every /contact booking submission alongside Google Sheets, Kraya WhatsApp, and LeadSquared sync status."
        actions={
          <CmsButton type="button" variant="secondary" onClick={exportCsv}>
            <Download className="h-4 w-4" />
            <span>Export CSV ({filtered.length})</span>
          </CmsButton>
        }
      />

      <div className="mb-6 flex flex-wrap gap-2">
        {STATUS_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => setFilterStatus(opt.value)}
            className={`rounded-[8px] px-3.5 py-2 text-[13px] font-semibold transition-colors ${
              filterStatus === opt.value
                ? "bg-[#0F4C5C] text-white"
                : "border border-[#DDE3E7] bg-white text-[#5B6B75] hover:bg-[#F6F8F9] hover:text-[#16232B]"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <CmsCard>
          <p className="py-6 text-center text-[14px] text-[#5B6B75]">
            No enquiries logged yet matching your filter.
          </p>
        </CmsCard>
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
          <aside className="flex flex-col rounded-[12px] border border-[#DDE3E7] bg-white lg:sticky lg:top-[32px] lg:h-[calc(100vh-64px)]">
            <div className="border-b border-[#DDE3E7] p-4">
              <div className="relative">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6B75]"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, phone, clinic..."
                  className="h-[40px] w-full rounded-[8px] border border-[#DDE3E7] bg-[#F6F8F9] pl-9 pr-3 text-[13px] text-[#16232B] placeholder:text-[#5B6B75] focus:border-[#0F4C5C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/20"
                />
              </div>
            </div>

            <div className="flex-1 space-y-1.5 overflow-y-auto p-3 max-h-[340px] lg:max-h-none">
              {filtered.map((item) => {
                const active = selected?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectItem(item)}
                    className={`w-full rounded-[8px] border p-3 text-left transition-colors ${
                      active
                        ? "border-[#0F4C5C] bg-[#0F4C5C]/6"
                        : "border-transparent bg-white hover:border-[#DDE3E7] hover:bg-[#F6F8F9]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[12px] font-semibold text-[#0F4C5C]">
                        {item.concern}
                      </span>
                      <span className="rounded-full border border-[#DDE3E7] bg-[#F6F8F9] px-2 py-0.5 text-[10px] font-semibold text-[#5B6B75]">
                        {item.leadStatus}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-[14px] font-semibold text-[#16232B]">
                      {item.name} · {item.phone}
                    </p>
                    <div className="mt-1 flex gap-2 text-[11px] font-medium">
                      <span
                        className={
                          item.googleSheetOk ? "text-[#1F8A5B]" : "text-[#C53030]"
                        }
                      >
                        Sheet: {item.googleSheetOk ? "OK" : "Failed"}
                      </span>
                      <span
                        className={
                          item.leadSquaredOk ? "text-[#1F8A5B]" : "text-[#C53030]"
                        }
                      >
                        LSQ: {item.leadSquaredOk ? "OK" : "Failed"}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {selected && (
            <form
              onSubmit={handleSave}
              className="w-full max-w-[900px] min-w-0 space-y-5"
            >
              <div className="sticky top-[56px] z-20 flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#DDE3E7] bg-white/95 px-5 py-3.5 shadow-xs backdrop-blur-sm sm:px-6 lg:top-[16px]">
                <h2 className="truncate text-[18px] font-bold text-[#16232B]">
                  {selected.name}
                </h2>
                <div className="flex flex-wrap items-center gap-2.5">
                  {canManage && (!selected.googleSheetOk || !selected.leadSquaredOk) && (
                    <CmsButton
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={retrying}
                      onClick={handleRetrySync}
                    >
                      {retrying ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <RefreshCw className="h-3.5 w-3.5" />
                      )}
                      <span>{retrying ? "Retrying..." : "Retry failed sync"}</span>
                    </CmsButton>
                  )}
                  {canManage && (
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
                      <span>{saving ? "Saving..." : "Save follow-up"}</span>
                    </CmsButton>
                  )}
                </div>
              </div>

              <CmsCard title="Patient submission" description="Contact details and CRM delivery status.">
                <dl className="grid grid-cols-1 gap-x-[24px] gap-y-[20px] sm:grid-cols-2">
                  <div>
                    <dt className="text-[12px] font-semibold text-[#5B6B75]">
                      Phone / WhatsApp
                    </dt>
                    <dd className="mt-1 text-[14px] font-semibold text-[#16232B]">
                      {selected.phone}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[12px] font-semibold text-[#5B6B75]">Email</dt>
                    <dd className="mt-1 text-[14px] font-semibold text-[#16232B]">
                      {selected.email}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[12px] font-semibold text-[#5B6B75]">
                      Primary concern
                    </dt>
                    <dd className="mt-1 text-[14px] text-[#16232B]">
                      {selected.concern}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[12px] font-semibold text-[#5B6B75]">
                      Clinic &amp; requested date
                    </dt>
                    <dd className="mt-1 text-[14px] text-[#16232B]">
                      {selected.preferredClinic} ({selected.preferredDate})
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[12px] font-semibold text-[#5B6B75]">
                      Google Sheet sync
                    </dt>
                    <dd className="mt-1 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#16232B]">
                      {selected.googleSheetOk ? (
                        <CheckCircle2 className="h-4 w-4 text-[#1F8A5B]" />
                      ) : (
                        <AlertTriangle className="h-4 w-4 text-[#C53030]" />
                      )}
                      <span>{selected.googleSheetDetail || "Pending"}</span>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[12px] font-semibold text-[#5B6B75]">
                      LeadSquared CRM sync
                    </dt>
                    <dd className="mt-1 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#16232B]">
                      {selected.leadSquaredOk ? (
                        <CheckCircle2 className="h-4 w-4 text-[#1F8A5B]" />
                      ) : (
                        <AlertTriangle className="h-4 w-4 text-[#C53030]" />
                      )}
                      <span>{selected.leadSquaredDetail || "Pending"}</span>
                    </dd>
                  </div>
                </dl>
              </CmsCard>

              <CmsCard title="Coordinator follow-up">
                <div className="grid grid-cols-1 gap-x-[24px] gap-y-[20px] md:grid-cols-12">
                  <CmsField
                    label="Follow-up status"
                    htmlFor="enq-status"
                    className="col-span-12 md:col-span-6"
                  >
                    <CmsSelect
                      id="enq-status"
                      disabled={!canManage}
                      value={draftStatus}
                      onChange={(e) =>
                        setDraftStatus(e.target.value as EnquiryStatus)
                      }
                    >
                      {STATUS_OPTIONS.filter((s) => s.value !== "ALL").map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </CmsSelect>
                  </CmsField>

                  <CmsField
                    label="Coordinator notes"
                    htmlFor="enq-notes"
                    className="col-span-12"
                  >
                    <CmsTextarea
                      id="enq-notes"
                      disabled={!canManage}
                      value={draftNotes}
                      onChange={(e) => setDraftNotes(e.target.value)}
                      placeholder="Call outcome, booked slot, follow-up notes..."
                    />
                  </CmsField>
                </div>
              </CmsCard>
            </form>
          )}
        </div>
      )}

      <CmsToast toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}
