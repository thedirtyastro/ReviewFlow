import { notFound } from "next/navigation";
import { getBusinessBySlug } from "@/app/actions/public";
import { ThankYouClient } from "@/components/rf/thank-you-client";

export const dynamic = "force-dynamic";

export default async function BusinessThankYouPage({
  params,
}: {
  params: Promise<{ businessSlug: string }>;
}) {
  const { businessSlug } = await params;
  const business = await getBusinessBySlug(businessSlug);
  if (!business) notFound();

  return <ThankYouClient business={business} />;
}
