"use client";

import { motion, AnimatePresence } from "framer-motion";

export function StarDisplay({ value, size = 20 }: { value: number; size?: number }) {
  return (
    <div className="flex gap-0.5" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <svg
          key={star}
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill={star <= value ? "var(--rf-gold)" : "var(--rf-line)"}
        >
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
        </svg>
      ))}
    </div>
  );
}

export function InteractiveStars({
  value,
  onChange,
  size = 36,
}: {
  value: number;
  onChange: (rating: number) => void;
  size?: number;
}) {
  return (
    <div className="flex gap-2" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((star) => {
        const isSelected = star <= value;
        return (
          <motion.button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            aria-label={`${star} star${star > 1 ? "s" : ""}`}
            aria-checked={star === value}
            role="radio"
            whileHover={{ scale: 1.15 }}
            whileTap={{ scale: 0.85 }}
            animate={
              isSelected
                ? { scale: [1, 1.3, 1], rotate: [0, -8, 8, 0] }
                : { scale: 1, rotate: 0 }
            }
            transition={
              isSelected
                ? { type: "spring", stiffness: 500, damping: 15, duration: 0.4 }
                : { duration: 0.2 }
            }
            className="relative"
          >
            <svg
              width={size}
              height={size}
              viewBox="0 0 24 24"
              fill={isSelected ? "var(--rf-gold)" : "var(--rf-line)"}
              className="drop-shadow-sm"
              style={{
                filter: isSelected ? "drop-shadow(0 2px 6px rgba(245,179,1,0.4))" : undefined,
              }}
            >
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
            {/* Ripple effect on select */}
            <AnimatePresence>
              {star === value && (
                <motion.span
                  initial={{ scale: 0.5, opacity: 0.6 }}
                  animate={{ scale: 2.2, opacity: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.5 }}
                  className="absolute inset-0 rounded-full"
                  style={{ background: "var(--rf-gold)" }}
                />
              )}
            </AnimatePresence>
          </motion.button>
        );
      })}
    </div>
  );
}
