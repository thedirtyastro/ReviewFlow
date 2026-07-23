import { redirect } from "next/navigation";
import { readSession } from "@/lib/auth";
import { getSettings } from "../../actions/admin";
import { SettingsClient } from "@/components/rf/settings-client";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const session = await readSession();
  if (!session) redirect("/admin/login");
  if (session.role === "SUPER_ADMIN") redirect("/super-admin");
  if (!session.businessId) redirect("/admin/login");

  const settings = await getSettings();

  return (
    <SettingsClient
      settings={settings}
      user={{ email: session.email, name: session.name, role: session.role }}
    />
  );
}
