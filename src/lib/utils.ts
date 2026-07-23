import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "-";
  const iso = value.includes("T") ? value : value.replace(" ", "T") + "Z";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDateShort(value: string): string {
  const d = new Date(value.includes("T") ? value : value + "T00:00:00Z");
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function telHref(phone: string | null | undefined): string {
  if (!phone) return "";
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

export function directionsHref(address: string | null | undefined): string {
  if (!address) return "";
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`;
}

export function whatsappHref(number: string | null | undefined): string {
  if (!number) return "";
  return `https://wa.me/${number.replace(/[^\d]/g, "")}`;
}

export function ensureUrl(url: string | null | undefined): string {
  if (!url) return "";
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

export function sentimentLabel(s: string | null): { label: string; tone: "pos" | "neu" | "neg" } {
  if (s === "positive") return { label: "Positive", tone: "pos" };
  if (s === "negative") return { label: "Negative", tone: "neg" };
  return { label: "Neutral", tone: "neu" };
}
