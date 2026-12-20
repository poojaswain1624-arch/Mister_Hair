import { NextResponse } from "next/server";
import { ContentStatus } from "@prisma/client";
import { z } from "zod";
import { handleAdminApiError, revalidateClinicRoutes } from "@/lib/admin-api";
import {
  deleteAdminDoctor,
  listAdminDoctors,
  saveAdminDoctor,
} from "@/lib/clinic-service";
import { requireAdminApi } from "@/lib/rbac";

const doctorSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(2, "Doctor name is required.").max(140),
  displayName: z.string().max(140).nullable().optional(),
  slug: z.string().max(140).optional(),
  role: z.string().min(2, "Role / specialty is required.").max(120),
  qualification: z.string().min(2, "Qualification is required.").max(160),
  registrationNumber: z.string().min(2, "Registration number or label is required.").max(120),
  yearsExperience: z.string().min(1, "Experience label is required.").max(80),
  primaryClinicLabel: z.string().min(2, "Primary clinic label is required.").max(160),
  focus: z.string().min(2, "Clinical focus is required.").max(280),
  bio: z.string().min(4, "Bio is required.").max(1200),
  imageUrl: z.string().min(1, "Portrait image URL is required.").max(500),
  imageAlt: z.string().min(2, "Image alt text is required.").max(240),
  credentialsVerified: z.boolean().default(false),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
  status: z.nativeEnum(ContentStatus).default(ContentStatus.DRAFT),
  branchIds: z.array(z.string()).optional(),
  serviceIds: z.array(z.string()).optional(),
});

export async function GET() {
  try {
    await requireAdminApi("doctors:read");
    const doctors = await listAdminDoctors();
    return NextResponse.json({ doctors });
  } catch (err) {
    return handleAdminApiError(err, "GET /api/admin/doctors", "Failed to load doctors.");
  }
}

export async function POST(req: Request) {
  try {
    const admin = await requireAdminApi("doctors:manage");
    const body = await req.json();
    const parsed = doctorSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid doctor payload." },
        { status: 400 }
      );
    }
    const doctor = await saveAdminDoctor(parsed.data, admin.id);
    revalidateClinicRoutes();
    return NextResponse.json({ doctor }, { status: 201 });
  } catch (err) {
    return handleAdminApiError(err, "POST /api/admin/doctors", "Failed to create doctor.");
  }
}

export async function PATCH(req: Request) {
  try {
    const admin = await requireAdminApi("doctors:manage");
    const body = await req.json();
    const parsed = doctorSchema.extend({ id: z.string().min(1) }).safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid doctor update." },
        { status: 400 }
      );
    }
    const doctor = await saveAdminDoctor(parsed.data, admin.id);
    revalidateClinicRoutes();
    return NextResponse.json({ doctor });
  } catch (err) {
    return handleAdminApiError(err, "PATCH /api/admin/doctors", "Failed to update doctor.");
  }
}

export async function DELETE(req: Request) {
  try {
    const admin = await requireAdminApi("doctors:manage");
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Doctor id is required." }, { status: 400 });
    }
    await deleteAdminDoctor(id, admin.id);
    revalidateClinicRoutes();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleAdminApiError(err, "DELETE /api/admin/doctors", "Failed to delete doctor.");
  }
}
