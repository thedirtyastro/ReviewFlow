import { redirect } from "next/navigation";
import { readSession } from "@/lib/auth";
import { getDashboard } from "../actions/admin";
import { DashboardClient } from "@/components/rf/dashboard-client";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const session = await readSession();
  if (!session) redirect("/admin/login");
  if (session.role === "SUPER_ADMIN") redirect("/super-admin");
  if (!session.businessId) redirect("/admin/login");

  const { stats, businessName } = await getDashboard();

  return (
    <DashboardClient
      stats={stats}
      businessName={businessName}
      user={{ email: session.email, name: session.name, role: session.role }}
    />
  );
}
