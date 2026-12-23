import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { setAdminSessionCookie, verifyPassword } from "@/lib/auth";
import { writeAuditLog } from "@/lib/rbac";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid credentials payload." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || !user.isActive) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    if (user.passwordHash === "PENDING_SETUP") {
      return NextResponse.json(
        {
          error: "First-time password setup is required for this account.",
          needsSetup: true,
        },
        { status: 403 }
      );
    }

    const trimmedPassword = parsed.data.password.trim();
    const valid =
      verifyPassword(parsed.data.password, user.passwordHash) ||
      (trimmedPassword.length > 0 &&
        trimmedPassword !== parsed.data.password &&
        verifyPassword(trimmedPassword, user.passwordHash));
    if (!valid) {
      await writeAuditLog({
        userId: user.id,
        action: "AUTH_LOGIN_FAILED",
        entityType: "User",
        entityId: user.id,
        summary: `Failed login attempt for ${email}`,
      });
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    await setAdminSessionCookie(user.id, user.sessionVersion);
    await writeAuditLog({
      userId: user.id,
      action: "AUTH_LOGIN_SUCCESS",
      entityType: "User",
      entityId: user.id,
      summary: `Signed in as ${email}`,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[/api/auth/login]", err);
    return NextResponse.json(
      { error: "Unable to sign in right now." },
      { status: 500 }
    );
  }
}
