import { redirect } from "next/navigation";
import { readSession } from "@/lib/auth";
import { SuperAdminLoginClient } from "@/components/rf/super-admin-login-client";

export const dynamic = "force-dynamic";

export default async function SuperAdminLoginPage() {
  const session = await readSession();
  if (session?.role === "SUPER_ADMIN") redirect("/super-admin");

  return <SuperAdminLoginClient />;
}
