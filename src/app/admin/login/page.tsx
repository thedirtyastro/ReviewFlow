import { redirect } from "next/navigation";
import { readSession } from "@/lib/auth";
import { LoginClient } from "@/components/rf/login-client";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const session = await readSession();
  if (session?.role === "BUSINESS_ADMIN") redirect("/admin");
  if (session?.role === "SUPER_ADMIN") redirect("/super-admin");

  return <LoginClient />;
}
