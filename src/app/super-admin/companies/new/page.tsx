import { redirect } from "next/navigation";
import { readSession } from "@/lib/auth";
import { AddCompanyClient } from "@/components/rf/add-company-client";

export const dynamic = "force-dynamic";

export default async function AddCompanyPage() {
  const session = await readSession();
  if (!session || session.role !== "SUPER_ADMIN") redirect("/super-admin/login");

  return <AddCompanyClient />;
}
