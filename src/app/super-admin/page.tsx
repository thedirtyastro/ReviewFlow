import { redirect } from "next/navigation";
import { readSession } from "@/lib/auth";
import { listBusinesses } from "@/app/actions/superadmin";
import { SuperAdminDashboardClient } from "@/components/rf/super-admin-dashboard-client";

export const dynamic = "force-dynamic";

export default async function SuperAdminPage() {
  const session = await readSession();
  if (!session || session.role !== "SUPER_ADMIN") redirect("/super-admin/login");

  const { items, total } = await listBusinesses();

  return (
    <SuperAdminDashboardClient
      businesses={items}
      total={total}
      user={{ email: session.email }}
    />
  );
}
