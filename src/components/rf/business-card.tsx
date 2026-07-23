"use client";

import Image from "next/image";
import type { PublicBusiness } from "@/lib/types";
import { telHref, directionsHref, ensureUrl } from "@/lib/utils";
import { StarDisplay } from "./stars";

export function BusinessCard({ business }: { business: PublicBusiness }) {
  return (
    <div
      className="overflow-hidden rounded-[26px]"
      style={{ background: "var(--rf-surface)", boxShadow: "var(--rf-shadow-lg)" }}
    >
      {/* Cover */}
      {business.coverUrl && (
        <div className="relative h-40 w-full overflow-hidden">
          <Image
            src={business.coverUrl}
            alt={`${business.name} cover`}
            fill
            className="object-cover"
            priority
          />
        </div>
      )}

      <div className="px-5 pb-5 pt-4">
        {/* Logo + Name */}
        <div className="flex items-center gap-3">
          {business.logoUrl && (
            <Image
              src={business.logoUrl}
              alt={`${business.name} logo`}
              width={48}
              height={48}
              className="rounded-xl"
            />
          )}
          <div>
            <h1
              className="text-[18px] font-extrabold tracking-tight"
              style={{ color: "var(--rf-ink)" }}
            >
              {business.name}
            </h1>
            {business.tagline && (
              <p className="text-[13px]" style={{ color: "var(--rf-muted)" }}>
                {business.tagline}
              </p>
            )}
          </div>
        </div>

        {/* Rating */}
        <div className="mt-3 flex items-center gap-2">
          <span className="text-sm font-bold" style={{ color: "var(--rf-ink)" }}>
            {business.googleRating.toFixed(1)}
          </span>
          <StarDisplay value={Math.round(business.googleRating)} size={16} />
          <span className="text-[12px]" style={{ color: "var(--rf-faint)" }}>
            ({business.googleReviewsCount.toLocaleString()} reviews)
          </span>
        </div>

        {/* Address */}
        {business.address && (
          <p className="mt-2 text-[13px]" style={{ color: "var(--rf-muted)" }}>
            {business.address}
          </p>
        )}

        {/* Action buttons */}
        <div className="mt-4 flex gap-2">
          {business.phone && (
            <a
              href={telHref(business.phone)}
              className="flex-1 rounded-full border py-2 text-center text-[13px] font-semibold transition-colors hover:bg-[var(--rf-surface-2)]"
              style={{ borderColor: "var(--rf-line)", color: "var(--rf-ink-soft)" }}
            >
              Call
            </a>
          )}
          {business.address && (
            <a
              href={directionsHref(business.address)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 rounded-full border py-2 text-center text-[13px] font-semibold transition-colors hover:bg-[var(--rf-surface-2)]"
              style={{ borderColor: "var(--rf-line)", color: "var(--rf-ink-soft)" }}
            >
              Directions
            </a>
          )}
          {business.websiteUrl && (
            <a
              href={ensureUrl(business.websiteUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 rounded-full border py-2 text-center text-[13px] font-semibold transition-colors hover:bg-[var(--rf-surface-2)]"
              style={{ borderColor: "var(--rf-line)", color: "var(--rf-ink-soft)" }}
            >
              Website
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
