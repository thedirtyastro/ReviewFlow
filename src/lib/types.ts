// Shared types — safe to import from both client and server.

export type BusinessHours = {
  day: string;
  open: string;
  close: string;
  closed?: boolean;
};

export type BusinessStatus = "TRIAL" | "ACTIVE" | "SUSPENDED" | "CANCELLED";

/** Public business profile — the safe subset rendered on the landing page. */
export type PublicBusiness = {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  logoUrl: string | null;
  coverUrl: string | null;
  address: string | null;
  phone: string | null;
  whatsapp: string | null;
  websiteUrl: string | null;
  googleReviewUrl: string | null;
  contactEmail: string | null;
  hours: BusinessHours[];
  brandPrimary: string;
  brandAccent: string;
  googleRating: number;
  googleReviewsCount: number;
  positiveThreshold: number;
  categories: { name: string; slug: string }[];
  gaMeasurementId: string | null;
  metaPixelId: string | null;
  clarityId: string | null;
};

/** Full business record for the admin settings screen. */
export type BusinessSettings = PublicBusiness & {
  googlePlaceId: string | null;
};

export type Sentiment = "positive" | "neutral" | "negative";
export type FeedbackStatus = "new" | "read" | "resolved";

export type FeedbackRecord = {
  id: string;
  rating: number;
  name: string | null;
  email: string | null;
  phone: string | null;
  comment: string | null;
  category: string | null;
  sentiment: Sentiment | null;
  sentimentScore: number;
  keywords: string[];
  isSpam: boolean;
  isDuplicate: boolean;
  status: FeedbackStatus;
  createdAt: string;
};

export type DashboardStats = {
  today: number;
  week: number;
  month: number;
  total: number;
  averageRating: number;
  ratingDistribution: { rating: number; count: number }[];
  unresolved: number;
};

export type AnalyticsSummary = {
  totalVisitors: number;
  feedbackSubmitted: number;
  googleClicks: number;
  averageRating: number;
  conversionRate: number;
  ratingSelects: number;
  monthlyGrowth: number;
  topComplaints: { term: string; count: number }[];
  topPositiveKeywords: { term: string; count: number }[];
  trend: { date: string; feedback: number; visitors: number; googleClicks: number }[];
  ratingDistribution: { rating: number; count: number }[];
  categoryBreakdown: { category: string; count: number }[];
};

export type SessionUser = {
  id: string;
  email: string;
  name: string | null;
  role: "SUPER_ADMIN" | "BUSINESS_ADMIN";
  businessId: string | null;
};

/** Super Admin company list item */
export type BusinessListItem = {
  id: string;
  slug: string;
  name: string;
  status: BusinessStatus;
  adminEmail: string | null;
  feedbackCount: number;
  averageRating: number;
  createdAt: string;
};

export const FEEDBACK_CATEGORIES = [
  { name: "Staff", slug: "staff" },
  { name: "Food", slug: "food" },
  { name: "Cleanliness", slug: "cleanliness" },
  { name: "Delivery", slug: "delivery" },
  { name: "Price", slug: "price" },
  { name: "Other", slug: "other" },
] as const;
