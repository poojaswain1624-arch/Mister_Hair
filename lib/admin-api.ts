import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";

export function handleAdminApiError(err: unknown, label: string, fallbackMessage: string) {
  const msg = err instanceof Error ? err.message : "";
  if (msg === "UNAUTHORIZED") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (msg === "FORBIDDEN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (msg === "NOT_FOUND") {
    return NextResponse.json({ error: "Record not found" }, { status: 404 });
  }
  if (
    msg.includes("already exists") ||
    msg.includes("required") ||
    msg.includes("Invalid") ||
    msg.includes("must be") ||
    msg.includes("Cannot")
  ) {
    return NextResponse.json({ error: msg }, { status: 400 });
  }
  console.error(`[${label}]`, err);
  return NextResponse.json({ error: fallbackMessage }, { status: 500 });
}

export function revalidateClinicRoutes(treatmentSlug?: string) {
  revalidatePath("/");
  revalidatePath("/clinics");
  revalidatePath("/doctors");
  revalidatePath("/treatments");
  if (treatmentSlug) {
    revalidatePath(`/treatments/${treatmentSlug}`);
  }
  revalidatePath("/results");
  revalidatePath("/sitemap.xml");
  revalidatePath("/llms.txt");
}
