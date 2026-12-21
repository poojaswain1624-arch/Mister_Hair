export interface EnquiryDeliveryPayload {
  name: string;
  email: string;
  phone: string;
  concern: string;
  preferredClinic: string;
  date: string;
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
  utmTerm?: string | null;
  utmContent?: string | null;
  sourcePage?: string | null;
}

export interface DeliveryResult {
  target: "google_sheet" | "leadsquared";
  ok: boolean;
  detail?: string;
}

function formatUtmSummary(values: EnquiryDeliveryPayload): string {
  const parts = [
    values.utmSource ? `utm_source=${values.utmSource}` : "",
    values.utmMedium ? `utm_medium=${values.utmMedium}` : "",
    values.utmCampaign ? `utm_campaign=${values.utmCampaign}` : "",
    values.utmTerm ? `utm_term=${values.utmTerm}` : "",
    values.utmContent ? `utm_content=${values.utmContent}` : "",
  ].filter(Boolean);
  return parts.length > 0 ? ` | UTM: ${parts.join(", ")}` : "";
}

export async function sendToGoogleSheet(
  url: string,
  values: EnquiryDeliveryPayload
): Promise<DeliveryResult> {
  const params = new URLSearchParams({
    name: values.name,
    phone: values.phone,
    email: values.email,
    hairIssue: values.concern,
    duration: "",
    notes: `Preferred date: ${values.date} | Preferred clinic: ${values.preferredClinic}${formatUtmSummary(values)}`,
    source: values.sourcePage ? `misterhair.in${values.sourcePage}` : "misterhair.in/contact",
  });

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
    body: params.toString(),
    redirect: "follow",
    signal: AbortSignal.timeout(12000),
  });

  const text = await response.text();
  if (!response.ok) {
    return {
      target: "google_sheet",
      ok: false,
      detail: `HTTP ${response.status}: ${text.slice(0, 200)}`,
    };
  }

  try {
    const json = JSON.parse(text) as { ok?: boolean; error?: string };
    if (json.ok === false) {
      return {
        target: "google_sheet",
        ok: false,
        detail: json.error || "Apps Script returned ok: false",
      };
    }
  } catch {
    // Non-JSON 2xx response from Apps Script redirect still indicates delivery succeeded.
  }

  return { target: "google_sheet", ok: true };
}

export async function sendToLeadSquared(
  url: string,
  values: EnquiryDeliveryPayload
): Promise<DeliveryResult> {
  const payload = {
    name: values.name,
    FirstName: values.name,
    phone: values.phone,
    Phone: values.phone,
    email: values.email,
    EmailAddress: values.email,
    concern: values.concern,
    preferredClinic: values.preferredClinic,
    preferredDate: values.date,
    utm_source: values.utmSource || undefined,
    utm_medium: values.utmMedium || undefined,
    utm_campaign: values.utmCampaign || undefined,
    notes: `Preferred date: ${values.date} | Preferred clinic: ${values.preferredClinic} | Concern: ${values.concern}${formatUtmSummary(values)}`,
    source: "misterhair.in",
    Source: "Website - misterhair.in",
  };

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(12000),
  });

  const text = await response.text();
  if (!response.ok) {
    return {
      target: "leadsquared",
      ok: false,
      detail: `HTTP ${response.status}: ${text.slice(0, 200)}`,
    };
  }

  try {
    const json = JSON.parse(text) as { status?: string; message?: string };
    if (json.status && json.status.toLowerCase() === "error") {
      return {
        target: "leadsquared",
        ok: false,
        detail: json.message || "LeadSquared returned Error status",
      };
    }
  } catch {
    // Ignore non-JSON body on 2xx
  }

  return { target: "leadsquared", ok: true };
}
