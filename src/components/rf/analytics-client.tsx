"use client";

import type { AnalyticsSummary } from "@/lib/types";
import { AdminShell } from "./admin-shell";

export function AnalyticsClient({
  summary,
  businessName,
  user,
}: {
  summary: AnalyticsSummary;
  businessName: string;
  user: { email: string; name: string | null; role: string };
}) {
  return (
    <AdminShell active="analytics" user={user} businessName={businessName}>
      <h1 className="mb-4 text-[22px] font-extrabold tracking-tight">Analytics</h1>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <StatCard label="Total visitors" value={summary.totalVisitors} />
        <StatCard label="Feedback submitted" value={summary.feedbackSubmitted} />
        <StatCard label="Google clicks" value={summary.googleClicks} />
        <StatCard label="Avg rating" value={summary.averageRating.toFixed(2)} />
        <StatCard label="Conversion rate" value={`${summary.conversionRate}%`} />
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        {/* Top complaints */}
        <div
          className="rounded-2xl border p-4"
          style={{ borderColor: "var(--rf-line)", background: "var(--rf-surface)" }}
        >
          <h3 className="mb-3 text-sm font-semibold" style={{ color: "var(--rf-ink-soft)" }}>
            Top complaints
          </h3>
          {summary.topComplaints.length === 0 ? (
            <p className="text-[13px]" style={{ color: "var(--rf-muted)" }}>
              No negative feedback yet.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {summary.topComplaints.map((item) => (
                <li key={item.term} className="flex justify-between text-sm">
                  <span style={{ color: "var(--rf-ink)" }}>{item.term}</span>
                  <span className="rf-tabular" style={{ color: "var(--rf-muted)" }}>
                    {item.count}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Top positive keywords */}
        <div
          className="rounded-2xl border p-4"
          style={{ borderColor: "var(--rf-line)", background: "var(--rf-surface)" }}
        >
          <h3 className="mb-3 text-sm font-semibold" style={{ color: "var(--rf-ink-soft)" }}>
            Top positive keywords
          </h3>
          {summary.topPositiveKeywords.length === 0 ? (
            <p className="text-[13px]" style={{ color: "var(--rf-muted)" }}>
              No positive feedback yet.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {summary.topPositiveKeywords.map((item) => (
                <li key={item.term} className="flex justify-between text-sm">
                  <span style={{ color: "var(--rf-ink)" }}>{item.term}</span>
                  <span className="rf-tabular" style={{ color: "var(--rf-muted)" }}>
                    {item.count}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Category breakdown */}
        <div
          className="rounded-2xl border p-4"
          style={{ borderColor: "var(--rf-line)", background: "var(--rf-surface)" }}
        >
          <h3 className="mb-3 text-sm font-semibold" style={{ color: "var(--rf-ink-soft)" }}>
            Category breakdown
          </h3>
          {summary.categoryBreakdown.length === 0 ? (
            <p className="text-[13px]" style={{ color: "var(--rf-muted)" }}>
              No data yet.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {summary.categoryBreakdown.map((item) => (
                <li key={item.category} className="flex justify-between text-sm">
                  <span style={{ color: "var(--rf-ink)" }}>{item.category}</span>
                  <span className="rf-tabular" style={{ color: "var(--rf-muted)" }}>
                    {item.count}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Monthly growth */}
        <div
          className="rounded-2xl border p-4"
          style={{ borderColor: "var(--rf-line)", background: "var(--rf-surface)" }}
        >
          <h3 className="mb-3 text-sm font-semibold" style={{ color: "var(--rf-ink-soft)" }}>
            Monthly growth
          </h3>
          <div className="flex items-baseline gap-2">
            <span
              className="rf-tabular text-3xl font-extrabold"
              style={{
                color:
                  summary.monthlyGrowth >= 0 ? "var(--rf-success)" : "var(--rf-alert)",
              }}
            >
              {summary.monthlyGrowth >= 0 ? "+" : ""}
              {summary.monthlyGrowth}%
            </span>
            <span className="text-[13px]" style={{ color: "var(--rf-muted)" }}>
              vs previous 30 days
            </span>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}

function StatCard({ label, value }: { label: string; value: number | string }) {
  return (
    <div
      className="rounded-2xl border p-4"
      style={{ borderColor: "var(--rf-line)", background: "var(--rf-surface)" }}
    >
      <p className="text-[12px] font-semibold" style={{ color: "var(--rf-muted)" }}>
        {label}
      </p>
      <p className="mt-1 text-xl font-extrabold rf-tabular" style={{ color: "var(--rf-ink)" }}>
        {value}
      </p>
    </div>
  );
}
