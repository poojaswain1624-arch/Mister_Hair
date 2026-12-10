"use server";

export interface ContactFormValues {
  name: string;
  email: string;
  phone: string;
  concern: string;
  preferredClinic: string;
  date: string;
}

export interface ContactActionState {
  status: "idle" | "success" | "error";
  message: string;
  submittedAt?: number;
  values?: ContactFormValues;
  fieldErrors?: Partial<Record<keyof ContactFormValues, string>>;
}

interface DeliveryResult {
  target: string;
  ok: boolean;
  detail?: string;
}

async function sendToGoogleSheet(
  url: string,
  values: ContactFormValues
): Promise<DeliveryResult> {
  const params = new URLSearchParams({
    name: values.name,
    phone: values.phone,
    email: values.email,
    hairIssue: values.concern,
    duration: "",
    notes: `Preferred date: ${values.date} | Preferred clinic: ${values.preferredClinic}`,
    source: "misterhair.in/contact",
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

async function sendToLeadSquared(
  url: string,
  values: ContactFormValues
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
    notes: `Preferred date: ${values.date} | Preferred clinic: ${values.preferredClinic} | Concern: ${values.concern}`,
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

export async function submitConsultationRequest(
  _prevState: ContactActionState,
  formData: FormData
): Promise<ContactActionState> {
  const values: ContactFormValues = {
    name: String(formData.get("name") ?? "").trim(),
    email: String(formData.get("email") ?? "").trim(),
    phone: String(formData.get("phone") ?? "").trim(),
    concern: String(formData.get("concern") ?? "").trim(),
    preferredClinic: String(formData.get("preferredClinic") ?? "").trim(),
    date: String(formData.get("date") ?? "").trim(),
  };

  const fieldErrors: ContactActionState["fieldErrors"] = {};

  if (values.name.length < 2) {
    fieldErrors.name = "Please enter your full name (at least 2 characters).";
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
    fieldErrors.email = "Please enter a valid email address.";
  }

  const phoneDigits = values.phone.replace(/[^\d+]/g, "");
  if (phoneDigits.length < 7) {
    fieldErrors.phone = "Please provide a valid phone number.";
  }

  if (!values.concern) {
    fieldErrors.concern = "Please select your primary concern.";
  }

  if (!values.preferredClinic) {
    fieldErrors.preferredClinic = "Please select a preferred clinic.";
  }

  const todayIstIso = new Date(Date.now() + 5.5 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  if (!values.date) {
    fieldErrors.date = "Please choose a preferred consultation date.";
  } else if (!/^\d{4}-\d{2}-\d{2}$/.test(values.date) || values.date < todayIstIso) {
    fieldErrors.date = "Please select today or an upcoming date.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      status: "error",
      message: "Please review the highlighted fields below.",
      values,
      fieldErrors,
    };
  }

  const sheetUrl = process.env.GOOGLE_SHEET_WEBHOOK_URL?.trim();
  const leadSquaredUrl = process.env.LEADSQUARED_WEBHOOK_URL?.trim();

  if (!sheetUrl && !leadSquaredUrl) {
    console.error("Contact form submission aborted: no intake webhook configured.");
    return {
      status: "error",
      message:
        "Our online booking endpoint is temporarily unavailable. Please call or WhatsApp +91 73386 71338 directly.",
      values,
    };
  }

  const tasks: Promise<DeliveryResult>[] = [];
  if (sheetUrl) tasks.push(sendToGoogleSheet(sheetUrl, values));
  if (leadSquaredUrl) tasks.push(sendToLeadSquared(leadSquaredUrl, values));

  const settled = await Promise.allSettled(tasks);
  const results: DeliveryResult[] = settled.map((item, index) => {
    if (item.status === "fulfilled") return item.value;
    return {
      target: index === 0 && sheetUrl ? "google_sheet" : "leadsquared",
      ok: false,
      detail: item.reason instanceof Error ? item.reason.message : String(item.reason),
    };
  });

  for (const res of results) {
    if (!res.ok) {
      console.error(`[ContactForm] Delivery failed for ${res.target}: ${res.detail}`);
    }
  }

  const anySucceeded = results.some((r) => r.ok);
  if (!anySucceeded) {
    return {
      status: "error",
      message:
        "We could not submit your request right now. Please try again or call +91 73386 71338 directly.",
      values,
    };
  }

  return {
    status: "success",
    submittedAt: Date.now(),
    message: `Thank you, ${values.name}. Your consultation request for ${values.preferredClinic} on ${values.date} has been received. Our coordination team will contact you shortly.`,
  };
}
