import { notFound } from "next/navigation";
import { getBusinessBySlug } from "@/app/actions/public";
import { LandingClient } from "@/components/rf/landing-client";

export const dynamic = "force-dynamic";

export default async function BusinessLandingPage({
  params,
}: {
  params: Promise<{ businessSlug: string }>;
}) {
  const { businessSlug } = await params;
  const business = await getBusinessBySlug(businessSlug);
  if (!business) notFound();

  return <LandingClient business={business} />;
}
