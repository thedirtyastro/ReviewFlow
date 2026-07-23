import { notFound } from "next/navigation";
import { getBusinessBySlug } from "@/app/actions/public";
import { FeedbackClient } from "@/components/rf/feedback-client";

export const dynamic = "force-dynamic";

export default async function BusinessFeedbackPage({
  params,
}: {
  params: Promise<{ businessSlug: string }>;
}) {
  const { businessSlug } = await params;
  const business = await getBusinessBySlug(businessSlug);
  if (!business) notFound();

  return <FeedbackClient business={business} />;
}
