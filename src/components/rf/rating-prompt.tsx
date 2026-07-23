"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { trackEvent } from "@/app/actions/public";
import type { PublicBusiness } from "@/lib/types";
import { InteractiveStars } from "./stars";

export function RatingPrompt({ business }: { business: PublicBusiness }) {
  const router = useRouter();
  const [selected, setSelected] = useState(0);
  const [navigating, setNavigating] = useState(false);

  // Prefetch both possible destinations so navigation is instant
  useEffect(() => {
    router.prefetch(`/b/${business.slug}/thank-you`);
    router.prefetch(`/b/${business.slug}/feedback`);
  }, [router, business.slug]);

  function handleSelect(rating: number) {
    if (navigating) return;
    setSelected(rating);
    setNavigating(true);

    // Fire analytics in background (don't await)
    trackEvent(business.slug, { type: "rating_select", rating });

    // Navigate quickly — just enough delay for the star animation to feel satisfying
    setTimeout(() => {
      if (rating >= business.positiveThreshold) {
        router.push(`/b/${business.slug}/thank-you?rating=${rating}`);
      } else {
        router.push(`/b/${business.slug}/feedback?rating=${rating}`);
      }
    }, 180);
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.15 }}
      className="rounded-[26px] px-5 py-6 text-center"
      style={{ background: "var(--rf-surface)", boxShadow: "var(--rf-shadow-lg)" }}
    >
      <h2
        className="text-[17px] font-extrabold tracking-tight"
        style={{ color: "var(--rf-ink)" }}
      >
        How was your experience?
      </h2>
      <p className="mt-1 text-[13px]" style={{ color: "var(--rf-muted)" }}>
        Tap a star to rate your visit
      </p>
      <div className="mt-5 flex justify-center">
        <InteractiveStars value={selected} onChange={handleSelect} size={46} />
      </div>

      {/* Navigating indicator */}
      <AnimatePresence>
        {navigating && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="mt-4"
          >
            <motion.div
              animate={{ opacity: [0.4, 1, 0.4] }}
              transition={{ repeat: Infinity, duration: 1 }}
              className="text-[13px] font-medium"
              style={{ color: "var(--rf-muted)" }}
            >
              {selected >= business.positiveThreshold ? "✨ Taking you there..." : "Loading..."}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
