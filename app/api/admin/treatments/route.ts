import { NextResponse } from "next/server";
import { ContentStatus } from "@prisma/client";
import { z } from "zod";
import { handleAdminApiError, revalidateClinicRoutes } from "@/lib/admin-api";
import {
  deleteAdminTreatment,
  listAdminTreatments,
  saveAdminTreatment,
} from "@/lib/clinic-service";
import { requireAdminApi } from "@/lib/rbac";

const treatmentSchema = z.object({
  id: z.string().optional(),
  slug: z.string().max(140).optional(),
  number: z.string().min(1).max(16).default("01"),
  category: z.string().min(2, "Category is required.").max(80),
  title: z.string().min(2, "Title is required.").max(140),
  shortDescription: z.string().min(5, "Short description is required.").max(400),
  sessionsDowntime: z.string().min(2).max(160),
  imageUrl: z.string().min(1, "Image URL is required.").max(500),
  imageAlt: z.string().min(2, "Image alt text is required.").max(240),
  overview: z.string().min(10, "Overview is required.").max(2000),
  protocolNote: z.string().max(600).default(""),
  candidacy: z.array(z.string()).default([]),
  steps: z
    .array(
      z.object({
        title: z.string(),
        detail: z.string(),
      })
    )
    .default([]),
  recovery: z.string().min(4, "Recovery guidance is required.").max(1200),
  faq: z
    .array(
      z.object({
        q: z.string(),
        a: z.string(),
      })
    )
    .default([]),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
  status: z.nativeEnum(ContentStatus).default(ContentStatus.DRAFT),
});

export async function GET() {
  try {
    await requireAdminApi("services:read");
    const treatments = await listAdminTreatments();
    return NextResponse.json({ treatments });
  } catch (err) {
    return handleAdminApiError(err, "GET /api/admin/treatments", "Failed to load treatments.");
  }
}

export async function POST(req: Request) {
  try {
    const admin = await requireAdminApi("services:manage");
    const body = await req.json();
    const parsed = treatmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid treatment payload." },
        { status: 400 }
      );
    }
    const treatment = await saveAdminTreatment(parsed.data, admin.id);
    revalidateClinicRoutes(treatment.slug);
    return NextResponse.json({ treatment }, { status: 201 });
  } catch (err) {
    return handleAdminApiError(err, "POST /api/admin/treatments", "Failed to create treatment.");
  }
}

export async function PATCH(req: Request) {
  try {
    const admin = await requireAdminApi("services:manage");
    const body = await req.json();
    const parsed = treatmentSchema.extend({ id: z.string().min(1) }).safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid treatment update." },
        { status: 400 }
      );
    }
    const treatment = await saveAdminTreatment(parsed.data, admin.id);
    revalidateClinicRoutes(treatment.slug);
    return NextResponse.json({ treatment });
  } catch (err) {
    return handleAdminApiError(err, "PATCH /api/admin/treatments", "Failed to update treatment.");
  }
}

export async function DELETE(req: Request) {
  try {
    const admin = await requireAdminApi("services:manage");
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Treatment id is required." }, { status: 400 });
    }
    await deleteAdminTreatment(id, admin.id);
    revalidateClinicRoutes();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleAdminApiError(err, "DELETE /api/admin/treatments", "Failed to delete treatment.");
  }
}
