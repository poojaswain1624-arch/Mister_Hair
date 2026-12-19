import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentAdmin } from "@/lib/rbac";
import { AdminSetupForm } from "@/components/admin/AdminSetupForm";

export const dynamic = "force-dynamic";

export default async function AdminSetupPage() {
  const admin = await getCurrentAdmin();
  if (admin) {
    redirect("/admin");
  }

  const pendingUser = await prisma.user.findFirst({
    where: { passwordHash: "PENDING_SETUP", isActive: true },
    select: { email: true },
  });

  if (!pendingUser) {
    redirect("/admin/login");
  }

  return <AdminSetupForm pendingEmail={pendingUser.email} />;
}
