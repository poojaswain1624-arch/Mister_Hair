import { NextResponse } from "next/server";
import { z } from "zod";
import { handleAdminApiError } from "@/lib/admin-api";
import { requireAdminApi } from "@/lib/rbac";
import {
  listAdminUsers,
  listRolesWithPermissions,
  revokeUserSessions,
  saveAdminUser,
} from "@/lib/user-service";

const saveUserSchema = z.object({
  id: z.string().optional(),
  name: z
    .string()
    .trim()
    .min(2, "Enter full staff name (at least 2 characters).")
    .max(120),
  email: z.string().trim().email("Enter a valid email address.").max(180),
  isActive: z.boolean().default(true),
  roleIds: z
    .array(z.string().min(1))
    .min(1, "Select at least one role for this staff account."),
  password: z.string().max(128).optional().default(""),
});

const revokeSchema = z.object({
  id: z.string().min(1),
  action: z.literal("revoke_sessions"),
});

export async function GET() {
  try {
    await requireAdminApi("users:manage");
    const [users, roles] = await Promise.all([
      listAdminUsers(),
      listRolesWithPermissions(),
    ]);
    return NextResponse.json({ users, roles });
  } catch (err) {
    return handleAdminApiError(
      err,
      "GET /api/admin/users",
      "Failed to load staff accounts."
    );
  }
}

export async function POST(req: Request) {
  try {
    const admin = await requireAdminApi("users:manage");
    const body = await req.json();
    const parsed = saveUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid staff details." },
        { status: 400 }
      );
    }

    const user = await saveAdminUser(
      {
        name: parsed.data.name,
        email: parsed.data.email,
        isActive: parsed.data.isActive,
        roleIds: parsed.data.roleIds,
        password: parsed.data.password,
      },
      admin.id
    );
    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    return handleAdminApiError(
      err,
      "POST /api/admin/users",
      "Failed to create staff account."
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const admin = await requireAdminApi("users:manage");
    const body = await req.json();

    const revokeParsed = revokeSchema.safeParse(body);
    if (revokeParsed.success) {
      const user = await revokeUserSessions(revokeParsed.data.id, admin.id);
      return NextResponse.json({ user });
    }

    const parsed = saveUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid staff details." },
        { status: 400 }
      );
    }
    if (!parsed.data.id) {
      return NextResponse.json(
        { error: "Staff user ID is required for update." },
        { status: 400 }
      );
    }

    const user = await saveAdminUser(
      {
        id: parsed.data.id,
        name: parsed.data.name,
        email: parsed.data.email,
        isActive: parsed.data.isActive,
        roleIds: parsed.data.roleIds,
        password: parsed.data.password,
      },
      admin.id
    );
    return NextResponse.json({ user });
  } catch (err) {
    return handleAdminApiError(
      err,
      "PATCH /api/admin/users",
      "Failed to update staff account."
    );
  }
}
