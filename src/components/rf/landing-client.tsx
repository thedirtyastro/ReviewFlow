"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { trackEvent } from "@/app/actions/public";
import type { PublicBusiness } from "@/lib/types";
import { PublicShell } from "./public-shell";
import { BusinessCard } from "./business-card";
import { RatingPrompt } from "./rating-prompt";

export function LandingClient({ business }: { business: PublicBusiness }) {
  const router = useRouter();

  useEffect(() => {
    trackEvent(business.slug, { type: "visit", path: `/b/${business.slug}` });
    // Prefetch destination pages for instant navigation after star tap
    router.prefetch(`/b/${business.slug}/thank-you`);
    router.prefetch(`/b/${business.slug}/feedback`);
  }, [business.slug, router]);

  return (
    <PublicShell>
      <BusinessCard business={business} />
      <RatingPrompt business={business} />
    </PublicShell>
  );
}
