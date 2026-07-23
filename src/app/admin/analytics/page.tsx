import { redirect } from "next/navigation";
import { readSession } from "@/lib/auth";
import { getAnalytics } from "../../actions/admin";
import { AnalyticsClient } from "@/components/rf/analytics-client";

export const dynamic = "force-dynamic";

export default async function AnalyticsPage() {
  const session = await readSession();
  if (!session) redirect("/admin/login");
  if (session.role === "SUPER_ADMIN") redirect("/super-admin");
  if (!session.businessId) redirect("/admin/login");

  const { summary, businessName } = await getAnalytics();

  return (
    <AnalyticsClient
      summary={summary}
      businessName={businessName}
      user={{ email: session.email, name: session.name, role: session.role }}
    />
  );
}
