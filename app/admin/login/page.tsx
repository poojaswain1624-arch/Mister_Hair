import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentAdmin } from "@/lib/rbac";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  let admin = null;
  let hasPendingSetup = false;
  let defaultEmail = "";
  let dbError = "";

  try {
    admin = await getCurrentAdmin();
  } catch (err) {
    console.error("[/admin/login] session check failed:", err);
  }

  if (admin) {
    redirect("/admin");
  }

  try {
    const pendingUser = await prisma.user.findFirst({
      where: { passwordHash: "PENDING_SETUP", isActive: true },
      select: { email: true },
    });
    hasPendingSetup = Boolean(pendingUser);
    defaultEmail = pendingUser?.email ?? "";
  } catch (err) {
    console.error("[/admin/login] database check failed:", err);
    dbError =
      "Database connection failed. Check DATABASE_URL in Vercel Environment Variables (must start with postgresql:// with no quotes).";
  }

  return (
    <AdminLoginForm
      hasPendingSetup={hasPendingSetup}
      defaultEmail={defaultEmail}
      initialError={dbError}
    />
  );
}
