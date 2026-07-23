"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { trackEvent } from "@/app/actions/public";
import type { PublicBusiness } from "@/lib/types";
import { PublicShell } from "./public-shell";
import { fireConfetti } from "./confetti";

export function ThankYouClient({ business }: { business: PublicBusiness }) {
  const searchParams = useSearchParams();
  const rating = Number(searchParams.get("rating")) || 5;
  const submitted = searchParams.get("submitted") === "1";
  const isFeedback = submitted;
  const isCelebration = !isFeedback && rating >= business.positiveThreshold;
  const [showRedirectHint, setShowRedirectHint] = useState(false);

  useEffect(() => {
    trackEvent(business.slug, { type: "visit", path: `/b/${business.slug}/thank-you` });

    if (isCelebration) {
      // Fire confetti immediately for a fast feel
      const t = window.setTimeout(
        () => fireConfetti(rating >= 5 ? "celebrate" : "burst"),
        150,
      );

      // Show "redirecting" hint after 3s if user hasn't clicked
      const hint = window.setTimeout(() => setShowRedirectHint(true), 3000);

      return () => {
        window.clearTimeout(t);
        window.clearTimeout(hint);
      };
    }
  }, [isCelebration, rating, business.slug]);

  function handleGoogleClick() {
    trackEvent(business.slug, { type: "google_click" });
  }

  return (
    <PublicShell>
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="rounded-[26px] px-6 py-9 text-center"
        style={{ background: "var(--rf-surface)", boxShadow: "var(--rf-shadow-lg)" }}
      >
        {/* Icon */}
        <motion.div
          initial={{ scale: 0.3, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 400, damping: 12, delay: 0.05 }}
          className="mx-auto grid h-20 w-20 place-items-center rounded-full"
          style={{
            background: isFeedback ? "var(--rf-primary-soft)" : "var(--rf-gold-soft)",
            color: isFeedback ? "var(--rf-primary)" : "var(--rf-gold)",
          }}
        >
          {isFeedback ? (
            <svg width={38} height={38} viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
          ) : (
            <motion.svg
              width={40}
              height={40}
              viewBox="0 0 24 24"
              fill="none"
              stroke="var(--rf-success)"
              strokeWidth={2.5}
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <motion.polyline
                points="20 6 9 17 4 12"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.4, delay: 0.3 }}
              />
            </motion.svg>
          )}
        </motion.div>

        {/* Animated stars row for celebration */}
        {isCelebration && (
          <div className="mt-4 flex justify-center gap-1.5" aria-hidden="true">
            {Array.from({ length: rating }).map((_, i) => (
              <motion.span
                key={i}
                initial={{ scale: 0, y: 10, rotate: -30 }}
                animate={{ scale: 1, y: 0, rotate: 0 }}
                transition={{
                  delay: 0.15 + i * 0.07,
                  type: "spring",
                  stiffness: 500,
                  damping: 12,
                }}
              >
                <svg width={24} height={24} viewBox="0 0 24 24" fill="var(--rf-gold)">
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                </svg>
              </motion.span>
            ))}
          </div>
        )}

        {/* Title */}
        <motion.h1
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.35 }}
          className="mt-4 text-[24px] font-extrabold tracking-tight"
          style={{ color: "var(--rf-ink)" }}
        >
          {isFeedback ? "Thank you for your feedback" : "Thank you!"}
        </motion.h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.35, duration: 0.4 }}
          className="mx-auto mt-2 max-w-[22rem] text-[15px] leading-relaxed"
          style={{ color: "var(--rf-muted)" }}
        >
          {isFeedback
            ? `Your message has reached the ${business.name} team. We truly appreciate you helping us improve, and we'll act on it.`
            : "We're so happy you enjoyed your visit. Would you share your experience on Google? It only takes a moment and means the world to us."}
        </motion.p>

        {/* Google Review Button — animated & prominent */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45, duration: 0.4 }}
          className="mt-7 flex flex-col items-center gap-3"
        >
          <motion.a
            href={business.googleReviewUrl ?? ""}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleGoogleClick}
            whileHover={{ scale: 1.04, y: -2 }}
            whileTap={{ scale: 0.96 }}
            animate={
              isCelebration
                ? {
                    boxShadow: [
                      "0 4px 14px rgba(26,115,232,0.3)",
                      "0 8px 28px rgba(26,115,232,0.5)",
                      "0 4px 14px rgba(26,115,232,0.3)",
                    ],
                  }
                : {}
            }
            transition={
              isCelebration
                ? { repeat: Infinity, duration: 2, ease: "easeInOut" }
                : { type: "spring", stiffness: 400, damping: 20 }
            }
            className="inline-flex items-center justify-center gap-2.5 rounded-full px-7 py-4 text-[15px] font-bold"
            style={
              isFeedback
                ? {
                    background: "var(--rf-surface-2)",
                    color: "var(--rf-ink-soft)",
                    border: "1px solid var(--rf-line)",
                  }
                : {
                    background: "var(--rf-primary)",
                    color: "var(--rf-primary-ink)",
                    boxShadow: "0 4px 14px rgba(26,115,232,0.3)",
                  }
            }
          >
            <svg width={20} height={20} viewBox="0 0 24 24" fill="currentColor">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            {isFeedback ? "Leave a Google Review" : "Leave a Review on Google ★"}
          </motion.a>

          {/* Redirect hint for celebration mode */}
          {isCelebration && showRedirectHint && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-[12px]"
              style={{ color: "var(--rf-faint)" }}
            >
              Tap the button above to share your experience on Google
            </motion.p>
          )}

          <Link
            href={`/b/${business.slug}`}
            className="text-[13px] font-semibold"
            style={{ color: "var(--rf-faint)" }}
          >
            Back to start
          </Link>
        </motion.div>
      </motion.div>
    </PublicShell>
  );
}
