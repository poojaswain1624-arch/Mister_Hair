import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { ContentStatus } from "@prisma/client";
import { z } from "zod";
import { handleAdminApiError } from "@/lib/admin-api";
import {
  deleteAdminTestimonial,
  listAdminTestimonials,
  saveAdminTestimonial,
} from "@/lib/engagement-service";
import { requireAdminApi } from "@/lib/rbac";

const testimonialSchema = z.object({
  id: z.string().optional(),
  patientName: z.string().min(2, "Patient name or initials is required.").max(100),
  city: z.string().min(2, "City / branch is required.").max(120),
  treatmentLabel: z.string().min(2, "Treatment label is required.").max(120),
  rating: z.coerce.number().int().min(1).max(5).default(5),
  quote: z.string().min(10, "Quote must be at least 10 characters.").max(1000),
  consentVerified: z.boolean().default(false),
  consentRef: z.string().max(160).nullable().optional(),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
  status: z.nativeEnum(ContentStatus).default(ContentStatus.DRAFT),
});

export async function GET() {
  try {
    await requireAdminApi("testimonials:read");
    const testimonials = await listAdminTestimonials();
    return NextResponse.json({ testimonials });
  } catch (err) {
    return handleAdminApiError(
      err,
      "GET /api/admin/testimonials",
      "Failed to load testimonials."
    );
  }
}

export async function POST(req: Request) {
  try {
    const admin = await requireAdminApi("testimonials:manage");
    const body = await req.json();
    const parsed = testimonialSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid testimonial payload." },
        { status: 400 }
      );
    }
    const testimonial = await saveAdminTestimonial(parsed.data, admin.id);
    revalidatePath("/");
    revalidatePath("/results");
    return NextResponse.json({ testimonial }, { status: 201 });
  } catch (err) {
    return handleAdminApiError(
      err,
      "POST /api/admin/testimonials",
      "Failed to create testimonial."
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const admin = await requireAdminApi("testimonials:manage");
    const body = await req.json();
    const parsed = testimonialSchema.extend({ id: z.string().min(1) }).safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid testimonial update." },
        { status: 400 }
      );
    }
    const testimonial = await saveAdminTestimonial(parsed.data, admin.id);
    revalidatePath("/");
    revalidatePath("/results");
    return NextResponse.json({ testimonial });
  } catch (err) {
    return handleAdminApiError(
      err,
      "PATCH /api/admin/testimonials",
      "Failed to update testimonial."
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const admin = await requireAdminApi("testimonials:manage");
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Testimonial id is required." }, { status: 400 });
    }
    await deleteAdminTestimonial(id, admin.id);
    revalidatePath("/");
    revalidatePath("/results");
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleAdminApiError(
      err,
      "DELETE /api/admin/testimonials",
      "Failed to delete testimonial."
    );
  }
}
