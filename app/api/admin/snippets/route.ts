import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import {
  SnippetDevice,
  SnippetDisplayScope,
  SnippetLocation,
  SnippetType,
} from "@prisma/client";
import { z } from "zod";
import { handleAdminApiError } from "@/lib/admin-api";
import { requireAdminApi } from "@/lib/rbac";
import {
  deleteAdminSnippet,
  listAdminSnippets,
  PUBLIC_SNIPPETS_CACHE_TAG,
  saveAdminSnippet,
  toggleAdminSnippet,
} from "@/lib/snippet-service";

const snippetSchema = z
  .object({
    id: z.string().optional(),
    name: z
      .string()
      .trim()
      .min(2, "Enter a descriptive snippet name (at least 2 characters).")
      .max(120),
    snippetType: z.nativeEnum(SnippetType).default(SnippetType.HTML),
    location: z.nativeEnum(SnippetLocation).default(SnippetLocation.HEADER),
    displayScope: z
      .nativeEnum(SnippetDisplayScope)
      .default(SnippetDisplayScope.ALL_PAGES),
    includePaths: z.array(z.string().max(240)).default([]),
    excludePaths: z.array(z.string().max(240)).default([]),
    deviceType: z.nativeEnum(SnippetDevice).default(SnippetDevice.ALL),
    code: z.string().trim().min(1, "Paste your code snippet before saving.").max(60000),
    notes: z.string().max(500).nullable().optional(),
    priority: z.coerce.number().int().min(1).max(999).default(10),
    isActive: z.boolean().default(true),
  })
  .superRefine((val, ctx) => {
    if (
      val.displayScope === SnippetDisplayScope.SPECIFIC_PATHS &&
      val.includePaths.map((p) => p.trim()).filter(Boolean).length === 0
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["includePaths"],
        message:
          "Add at least one URL path (e.g. /contact or /treatments/*) when targeting specific pages.",
      });
    }
  });

const toggleSchema = z.object({
  id: z.string().min(1),
  toggleOnly: z.literal(true),
  isActive: z.boolean(),
});

function revalidatePublicSnippets() {
  revalidateTag(PUBLIC_SNIPPETS_CACHE_TAG);
  revalidatePath("/", "layout");
}

export async function GET() {
  try {
    await requireAdminApi("snippets:manage");
    const snippets = await listAdminSnippets();
    return NextResponse.json({ snippets });
  } catch (err) {
    return handleAdminApiError(
      err,
      "GET /api/admin/snippets",
      "Failed to load custom code snippets."
    );
  }
}

export async function POST(req: Request) {
  try {
    const admin = await requireAdminApi("snippets:manage");
    const body = await req.json();
    const parsed = snippetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid snippet input." },
        { status: 400 }
      );
    }

    const snippet = await saveAdminSnippet(parsed.data, admin.id);
    revalidatePublicSnippets();
    return NextResponse.json({ snippet }, { status: 201 });
  } catch (err) {
    return handleAdminApiError(
      err,
      "POST /api/admin/snippets",
      "Failed to create custom code snippet."
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const admin = await requireAdminApi("snippets:manage");
    const body = await req.json();

    const toggleParsed = toggleSchema.safeParse(body);
    if (toggleParsed.success) {
      const snippet = await toggleAdminSnippet(
        toggleParsed.data.id,
        toggleParsed.data.isActive,
        admin.id
      );
      revalidatePublicSnippets();
      return NextResponse.json({ snippet });
    }

    const parsed = snippetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid snippet input." },
        { status: 400 }
      );
    }
    if (!parsed.data.id) {
      return NextResponse.json(
        { error: "Snippet ID is required for update." },
        { status: 400 }
      );
    }

    const snippet = await saveAdminSnippet(parsed.data, admin.id);
    revalidatePublicSnippets();
    return NextResponse.json({ snippet });
  } catch (err) {
    return handleAdminApiError(
      err,
      "PATCH /api/admin/snippets",
      "Failed to update custom code snippet."
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const admin = await requireAdminApi("snippets:manage");
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json(
        { error: "Snippet ID is required." },
        { status: 400 }
      );
    }

    await deleteAdminSnippet(id, admin.id);
    revalidatePublicSnippets();
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handleAdminApiError(
      err,
      "DELETE /api/admin/snippets",
      "Failed to delete custom code snippet."
    );
  }
}
