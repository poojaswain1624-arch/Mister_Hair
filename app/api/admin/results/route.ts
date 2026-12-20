import { NextResponse } from "next/server";
import { ContentStatus } from "@prisma/client";
import { z } from "zod";
import { handleAdminApiError, revalidateClinicRoutes } from "@/lib/admin-api";
import {
  deleteAdminResult,
  listAdminResults,
  saveAdminResult,
} from "@/lib/clinic-service";
import { requireAdminApi } from "@/lib/rbac";

const resultSchema = z.object({
  id: z.string().optional(),
  code: z.string().min(2, "Case code is required.").max(80),
  procedure: z.string().min(2, "Procedure name is required.").max(180),
  monthsSinceSurgery: z.string().min(2).max(100),
  grafts: z.string().min(2).max(160),
  doctorName: z.string().min(2).max(140),
  doctorId: z.string().nullable().optional(),
  serviceId: z.string().nullable().optional(),
  note: z.string().min(4).max(500),
  beforeImageUrl: z.string().min(1, "Before image URL is required.").max(500),
  afterImageUrl: z.string().min(1, "After image URL is required.").max(500),
  beforeAlt: z.string().min(2, "Before alt text is required.").max(240),
  afterAlt: z.string().min(2, "After alt text is required.").max(240),
  consentVerified: z.boolean().default(false),
  consentRef: z.string().max(160).nullable().optional(),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
  status: z.nativeEnum(ContentStatus).default(ContentStatus.DRAFT),
});

export async function GET() {
  try {
    await requireAdminApi("results:read");
    const results = await listAdminResults();
    return NextResponse.json({ results });
  } catch (err) {
    return handleAdminApiError(err, "GET /api/admin/results", "Failed to load results.");
  }
}

export async function POST(req: Request) {
  try {
    const admin = await requireAdminApi("results:manage");
    const body = await req.json();
    const parsed = resultSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid result payload." },
        { status: 400 }
      );
    }
    const result = await saveAdminResult(parsed.data, admin.id);
    revalidateClinicRoutes();
    return NextResponse.json({ result }, { status: 201 });
  } catch (err) {
    return handleAdminApiError(err, "POST /api/admin/results", "Failed to create result.");
  }
}

export async function PATCH(req: Request) {
  try {
    const admin = await requireAdminApi("results:manage");
    const body = await req.json();
    const parsed = resultSchema.extend({ id: z.string().min(1) }).safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid result update." },
        { status: 400 }
      );
    }
    const result = await saveAdminResult(parsed.data, admin.id);
    revalidateClinicRoutes();
    return NextResponse.json({ result });
  } catch (err) {
    return handleAdminApiError(err, "PATCH /api/admin/results", "Failed to update result.");
  }
}

export async function DELETE(req: Request) {
  try {
    const admin = await requireAdminApi("results:manage");
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Result id is required." }, { status: 400 });
    }
    await deleteAdminResult(id, admin.id);
    revalidateClinicRoutes();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleAdminApiError(err, "DELETE /api/admin/results", "Failed to delete result.");
  }
}
