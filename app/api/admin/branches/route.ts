import { NextResponse } from "next/server";
import { ContentStatus } from "@prisma/client";
import { z } from "zod";
import { handleAdminApiError, revalidateClinicRoutes } from "@/lib/admin-api";
import {
  deleteAdminBranch,
  listAdminBranches,
  saveAdminBranch,
} from "@/lib/clinic-service";
import { requireAdminApi } from "@/lib/rbac";

const branchSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(2, "Branch name is required.").max(140),
  slug: z.string().max(140).optional(),
  city: z.string().min(2, "City is required.").max(120),
  state: z.string().max(80).default("Karnataka"),
  country: z.string().max(80).default("India"),
  isFlagship: z.boolean().default(false),
  address: z.string().min(4, "Address is required.").max(300),
  phone: z.string().min(6, "Phone is required.").max(40),
  email: z.string().max(120).nullable().optional(),
  directionsUrl: z.string().min(4, "Directions URL is required.").max(400),
  hours: z.string().min(2, "Hours are required.").max(120),
  suites: z.string().min(2, "Suites description is required.").max(240),
  imageUrl: z.string().min(1, "Image URL is required.").max(500),
  imageAlt: z.string().min(2, "Image alt text is required.").max(240),
  isRealPhoto: z.boolean().default(false),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
  status: z.nativeEnum(ContentStatus).default(ContentStatus.DRAFT),
});

export async function GET() {
  try {
    await requireAdminApi("branches:read");
    const branches = await listAdminBranches();
    return NextResponse.json({ branches });
  } catch (err) {
    return handleAdminApiError(err, "GET /api/admin/branches", "Failed to load branches.");
  }
}

export async function POST(req: Request) {
  try {
    const admin = await requireAdminApi("branches:manage");
    const body = await req.json();
    const parsed = branchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid branch payload." },
        { status: 400 }
      );
    }
    const branch = await saveAdminBranch(parsed.data, admin.id);
    revalidateClinicRoutes();
    return NextResponse.json({ branch }, { status: 201 });
  } catch (err) {
    return handleAdminApiError(err, "POST /api/admin/branches", "Failed to create branch.");
  }
}

export async function PATCH(req: Request) {
  try {
    const admin = await requireAdminApi("branches:manage");
    const body = await req.json();
    const parsed = branchSchema.extend({ id: z.string().min(1) }).safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid branch update." },
        { status: 400 }
      );
    }
    const branch = await saveAdminBranch(parsed.data, admin.id);
    revalidateClinicRoutes();
    return NextResponse.json({ branch });
  } catch (err) {
    return handleAdminApiError(err, "PATCH /api/admin/branches", "Failed to update branch.");
  }
}

export async function DELETE(req: Request) {
  try {
    const admin = await requireAdminApi("branches:manage");
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Branch id is required." }, { status: 400 });
    }
    await deleteAdminBranch(id, admin.id);
    revalidateClinicRoutes();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleAdminApiError(err, "DELETE /api/admin/branches", "Failed to delete branch.");
  }
}
