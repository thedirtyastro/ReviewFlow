// Lightweight, dependency-free text analysis: sentiment scoring, keyword
// extraction, and spam heuristics. Runs on submit and during analytics.
import type { Sentiment } from "./types";

const POSITIVE = new Map<string, number>([
  ["amazing", 2], ["awesome", 2], ["excellent", 2], ["fantastic", 2], ["perfect", 2],
  ["love", 2], ["loved", 2], ["wonderful", 2], ["outstanding", 2], ["delicious", 2],
  ["great", 1.5], ["good", 1], ["nice", 1], ["friendly", 1.5], ["helpful", 1.5],
  ["clean", 1], ["fast", 1], ["quick", 1], ["fresh", 1.5], ["tasty", 1.5],
  ["recommend", 1.5], ["best", 1.5], ["happy", 1.5], ["comfortable", 1], ["welcoming", 1.5],
  ["polite", 1.5], ["attentive", 1.5], ["cozy", 1], ["affordable", 1], ["value", 1],
  ["professional", 1.5], ["smooth", 1], ["enjoyed", 1.5], ["pleasant", 1.5], ["superb", 2],
]);

const NEGATIVE = new Map<string, number>([
  ["terrible", 2], ["awful", 2], ["horrible", 2], ["disgusting", 2], ["worst", 2],
  ["bad", 1.5], ["poor", 1.5], ["rude", 2], ["slow", 1.5], ["cold", 1.5],
  ["dirty", 2], ["expensive", 1.5], ["overpriced", 1.5], ["late", 1.5], ["wrong", 1.5],
  ["disappointed", 2], ["disappointing", 2], ["unfriendly", 2], ["waited", 1], ["wait", 1],
  ["broken", 1.5], ["stale", 1.5], ["burnt", 1.5], ["unprofessional", 2], ["ignored", 2],
  ["messy", 1.5], ["noisy", 1], ["uncomfortable", 1.5], ["mistake", 1.5], ["refund", 1.5],
  ["complaint", 1.5], ["never", 1], ["avoid", 2], ["awkward", 1], ["unacceptable", 2],
]);

const NEGATIONS = new Set([
  "not", "no", "never", "without", "hardly", "barely",
  "wasn't", "isn't", "didn't", "don't", "doesn't", "won't",
]);

const STOPWORDS = new Set([
  "the", "a", "an", "and", "or", "but", "if", "then", "so", "of", "to", "in", "on", "at",
  "for", "with", "as", "by", "is", "are", "was", "were", "be", "been", "being", "it", "its",
  "this", "that", "these", "those", "i", "we", "you", "they", "he", "she", "them", "us", "me",
  "my", "our", "your", "their", "his", "her", "there", "here", "very", "really", "just", "too",
  "also", "have", "has", "had", "do", "did", "does", "will", "would", "can", "could", "should",
  "about", "from", "when", "what", "which", "who", "how", "all", "some", "any", "more", "most",
  "get", "got", "went", "go", "were", "am", "im", "was", "up", "out", "than", "into", "over",
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9'\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

export type TextAnalysis = {
  sentiment: Sentiment;
  score: number;
  keywords: string[];
};

export function analyzeText(comment: string | null | undefined, rating: number): TextAnalysis {
  const text = (comment ?? "").trim();
  const tokens = tokenize(text);
  let raw = 0;
  for (let i = 0; i < tokens.length; i++) {
    const word = tokens[i];
    const negated = i > 0 && NEGATIONS.has(tokens[i - 1]);
    if (POSITIVE.has(word)) raw += (negated ? -1 : 1) * (POSITIVE.get(word) as number);
    else if (NEGATIVE.has(word)) raw += (negated ? 1 : -1) * (NEGATIVE.get(word) as number);
  }
  const ratingSignal = (rating - 3) / 2;
  const textSignal = Math.max(-1, Math.min(1, raw / 4));
  const weightText = Math.min(0.6, tokens.length / 25);
  const score = Number(
    (ratingSignal * (1 - weightText) + textSignal * weightText).toFixed(3),
  );
  const sentiment: Sentiment = score > 0.2 ? "positive" : score < -0.2 ? "negative" : "neutral";
  return { sentiment, score, keywords: extractKeywords(tokens) };
}

export function extractKeywords(tokensOrText: string[] | string): string[] {
  const tokens = Array.isArray(tokensOrText) ? tokensOrText : tokenize(tokensOrText);
  const counts = new Map<string, number>();
  for (const t of tokens) {
    if (t.length < 3 || STOPWORDS.has(t) || /^\d+$/.test(t)) continue;
    counts.set(t, (counts.get(t) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([term]) => term);
}

export function tallyTerms(
  items: { comment: string | null; sentiment: string | null }[],
  want: Sentiment,
  limit = 8,
): { term: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const item of items) {
    if (want === "positive" && item.sentiment !== "positive") continue;
    if (want === "negative" && item.sentiment !== "negative") continue;
    for (const term of extractKeywords(item.comment ?? "")) {
      if ((POSITIVE.has(term) && want === "negative") || (NEGATIVE.has(term) && want === "positive")) {
        continue;
      }
      counts.set(term, (counts.get(term) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([term, count]) => ({ term, count }));
}

const SPAM_PHRASES = [
  "viagra", "casino", "crypto", "bitcoin", "forex", "loan", "seo service",
  "click here", "buy now", "make money", "free money", "work from home",
  "weight loss", "porn", "xxx", "escort", "telegram", "whatsapp me", "http://", "https://", "www.",
];

export function detectSpam(input: {
  comment?: string | null;
  name?: string | null;
  email?: string | null;
}): boolean {
  const comment = (input.comment ?? "").toLowerCase();
  const name = (input.name ?? "").toLowerCase();
  const haystack = `${comment} ${name} ${(input.email ?? "").toLowerCase()}`;

  const linkCount = (comment.match(/https?:\/\/|www\.|\.[a-z]{2,}\//g) ?? []).length;
  if (linkCount >= 2) return true;
  if (SPAM_PHRASES.some((p) => haystack.includes(p))) return true;
  if (/(.)\1{6,}/.test(comment)) return true;
  const longWord = comment.split(/\s+/).find((w) => w.length >= 15);
  if (longWord && !/[aeiou]/.test(longWord)) return true;

  return false;
}

export function normalizeComment(comment: string | null | undefined): string {
  return (comment ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
