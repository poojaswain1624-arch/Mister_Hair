import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentAdmin } from "@/lib/rbac";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const admin = await getCurrentAdmin();
  if (admin) {
    redirect("/admin");
  }

  const pendingUser = await prisma.user.findFirst({
    where: { passwordHash: "PENDING_SETUP", isActive: true },
    select: { email: true },
  });

  return (
    <AdminLoginForm
      hasPendingSetup={Boolean(pendingUser)}
      defaultEmail={pendingUser?.email ?? ""}
    />
  );
}
