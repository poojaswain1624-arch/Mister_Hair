import { NextResponse } from "next/server";
import { EnquiryStatus } from "@prisma/client";
import { z } from "zod";
import { handleAdminApiError } from "@/lib/admin-api";
import {
  listAdminEnquiries,
  retryAdminEnquirySync,
  updateAdminEnquiry,
} from "@/lib/engagement-service";
import { requireAdminApi } from "@/lib/rbac";

const updateSchema = z.object({
  id: z.string().min(1),
  leadStatus: z.nativeEnum(EnquiryStatus),
  staffNotes: z.string().max(1000).nullable().optional(),
});

const retrySchema = z.object({
  id: z.string().min(1),
});

export async function GET(req: Request) {
  try {
    await requireAdminApi("enquiries:read");
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") ?? "ALL";
    const q = searchParams.get("q") ?? "";
    const enquiries = await listAdminEnquiries(status, q);
    return NextResponse.json({ enquiries });
  } catch (err) {
    return handleAdminApiError(
      err,
      "GET /api/admin/enquiries",
      "Failed to load enquiries."
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const admin = await requireAdminApi("enquiries:manage");
    const body = await req.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid enquiry update." },
        { status: 400 }
      );
    }
    const enquiry = await updateAdminEnquiry(
      parsed.data.id,
      {
        leadStatus: parsed.data.leadStatus,
        staffNotes: parsed.data.staffNotes,
      },
      admin.id
    );
    return NextResponse.json({ enquiry });
  } catch (err) {
    return handleAdminApiError(
      err,
      "PATCH /api/admin/enquiries",
      "Failed to update enquiry."
    );
  }
}

export async function POST(req: Request) {
  try {
    const admin = await requireAdminApi("enquiries:manage");
    const body = await req.json();
    const parsed = retrySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Enquiry id is required." },
        { status: 400 }
      );
    }
    const enquiry = await retryAdminEnquirySync(parsed.data.id, admin.id);
    return NextResponse.json({ enquiry });
  } catch (err) {
    return handleAdminApiError(
      err,
      "POST /api/admin/enquiries",
      "Failed to retry CRM sync."
    );
  }
}
