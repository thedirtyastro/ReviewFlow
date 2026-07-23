import { redirect, notFound } from "next/navigation";
import { readSession } from "@/lib/auth";
import { getBusinessDetail } from "@/app/actions/superadmin";
import { CompanyDetailClient } from "@/components/rf/company-detail-client";

export const dynamic = "force-dynamic";

export default async function CompanyDetailPage({
  params,
}: {
  params: Promise<{ businessId: string }>;
}) {
  const session = await readSession();
  if (!session || session.role !== "SUPER_ADMIN") redirect("/super-admin/login");

  const { businessId } = await params;
  const detail = await getBusinessDetail(businessId);
  if (!detail) notFound();

  return <CompanyDetailClient business={detail} />;
}
