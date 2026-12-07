"use server";

export interface ContactActionState {
  status: "idle" | "success" | "error";
  message: string;
  fieldErrors?: Partial<
    Record<"name" | "phone" | "concern" | "preferredClinic" | "date", string>
  >;
}

export async function submitConsultationRequest(
  _prevState: ContactActionState,
  formData: FormData
): Promise<ContactActionState> {
  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const concern = String(formData.get("concern") ?? "").trim();
  const preferredClinic = String(formData.get("preferredClinic") ?? "").trim();
  const date = String(formData.get("date") ?? "").trim();

  const fieldErrors: ContactActionState["fieldErrors"] = {};

  if (name.length < 2) {
    fieldErrors.name = "Please enter your full name (at least 2 characters).";
  }

  const phoneDigits = phone.replace(/[^\d+]/g, "");
  if (phoneDigits.length < 7) {
    fieldErrors.phone = "Please provide a valid phone number.";
  }

  if (!concern) {
    fieldErrors.concern = "Please select your primary concern.";
  }

  if (!preferredClinic) {
    fieldErrors.preferredClinic = "Please select a preferred clinic.";
  }

  if (!date) {
    fieldErrors.date = "Please choose a preferred consultation date.";
  } else {
    const parsed = new Date(date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (Number.isNaN(parsed.getTime()) || parsed < today) {
      fieldErrors.date = "Please select today or an upcoming date.";
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      status: "error",
      message: "Please review the highlighted fields below.",
      fieldErrors,
    };
  }

  // Server action stub: wire CRM / EHR / email provider here before production launch.
  return {
    status: "success",
    message: `Thank you, ${name}. Your consultation request for ${preferredClinic} on ${date} has been logged (server action stub — connect clinic booking API before production).`,
  };
}
