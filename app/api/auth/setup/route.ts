import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword, setAdminSessionCookie } from "@/lib/auth";
import { writeAuditLog } from "@/lib/rbac";

const setupSchema = z.object({
  email: z.string().email(),
  setupKey: z.string().min(8),
  password: z
    .string()
    .min(10, "Password must be at least 10 characters long.")
    .max(128),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = setupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid setup fields." },
        { status: 400 }
      );
    }

    const expectedSecret = process.env.AUTH_SECRET?.trim() || "";
    const provided = Buffer.from(parsed.data.setupKey.trim(), "utf8");
    const expected = Buffer.from(expectedSecret, "utf8");
    if (
      !expectedSecret ||
      provided.length !== expected.length ||
      !crypto.timingSafeEqual(provided, expected)
    ) {
      return NextResponse.json(
        { error: "Invalid setup key." },
        { status: 403 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.isActive || user.passwordHash !== "PENDING_SETUP") {
      return NextResponse.json(
        { error: "This account is not awaiting first-time setup." },
        { status: 403 }
      );
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: hashPassword(parsed.data.password),
        lastLoginAt: new Date(),
      },
    });

    await setAdminSessionCookie(updated.id, updated.sessionVersion);
    await writeAuditLog({
      userId: updated.id,
      action: "AUTH_FIRST_PASSWORD_SET",
      entityType: "User",
      entityId: updated.id,
      summary: `Initial Super Admin password configured for ${email}`,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[/api/auth/setup]", err);
    return NextResponse.json(
      { error: "Unable to complete setup right now." },
      { status: 500 }
    );
  }
}
