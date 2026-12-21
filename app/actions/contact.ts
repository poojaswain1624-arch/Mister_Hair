"use server";

import {
  sendToGoogleSheet,
  sendToLeadSquared,
  type DeliveryResult,
} from "@/lib/crm-delivery";
import { prisma } from "@/lib/prisma";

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

function cleanOptionalField(value: FormDataEntryValue | null, max = 160): string | null {
  const s = String(value ?? "").trim();
  return s ? s.slice(0, max) : null;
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

  const utmSource = cleanOptionalField(formData.get("utmSource"));
  const utmMedium = cleanOptionalField(formData.get("utmMedium"));
  const utmCampaign = cleanOptionalField(formData.get("utmCampaign"));
  const utmTerm = cleanOptionalField(formData.get("utmTerm"));
  const utmContent = cleanOptionalField(formData.get("utmContent"));
  const sourcePage = cleanOptionalField(formData.get("sourcePage")) ?? "/contact";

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

  const deliveryPayload = {
    ...values,
    utmSource,
    utmMedium,
    utmCampaign,
    utmTerm,
    utmContent,
    sourcePage,
  };

  const activeTargets: ("google_sheet" | "leadsquared")[] = [];
  const tasks: Promise<DeliveryResult>[] = [];
  if (sheetUrl) {
    activeTargets.push("google_sheet");
    tasks.push(sendToGoogleSheet(sheetUrl, deliveryPayload));
  }
  if (leadSquaredUrl) {
    activeTargets.push("leadsquared");
    tasks.push(sendToLeadSquared(leadSquaredUrl, deliveryPayload));
  }

  const settled = await Promise.allSettled(tasks);
  const results: DeliveryResult[] = settled.map((item, index) => {
    if (item.status === "fulfilled") return item.value;
    return {
      target: activeTargets[index] ?? "google_sheet",
      ok: false,
      detail: item.reason instanceof Error ? item.reason.message : String(item.reason),
    };
  });

  const sheetRes = results.find((r) => r.target === "google_sheet");
  const lsqRes = results.find((r) => r.target === "leadsquared");

  for (const res of results) {
    if (!res.ok) {
      console.error(`[ContactForm] Delivery failed for ${res.target}: ${res.detail}`);
    }
  }

  // Record enquiry submission & sync results cleanly in PostgreSQL without blocking booking response
  try {
    await prisma.enquirySubmission.create({
      data: {
        name: values.name,
        email: values.email,
        phone: values.phone,
        concern: values.concern,
        preferredClinic: values.preferredClinic,
        preferredDate: values.date,
        utmSource,
        utmMedium,
        utmCampaign,
        utmTerm,
        utmContent,
        sourcePage,
        googleSheetOk: Boolean(sheetRes?.ok),
        googleSheetDetail: sheetRes
          ? sheetRes.ok
            ? "Synced"
            : sheetRes.detail ?? "Failed"
          : "Not configured",
        leadSquaredOk: Boolean(lsqRes?.ok),
        leadSquaredDetail: lsqRes
          ? lsqRes.ok
            ? "Synced"
            : lsqRes.detail ?? "Failed"
          : "Not configured",
      },
    });
  } catch (dbErr) {
    console.error("[ContactForm] Failed to log enquiry to DB:", dbErr);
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
