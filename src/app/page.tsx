import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  // Redirect to the first active business, or show a welcome page
  const business = await prisma.business.findFirst({
    where: { status: { in: ["TRIAL", "ACTIVE"] } },
    orderBy: { createdAt: "asc" },
    select: { slug: true },
  });

  if (business) {
    redirect(`/b/${business.slug}`);
  }

  return (
    <div
      className="flex min-h-dvh items-center justify-center px-5"
      style={{ background: "var(--rf-canvas)" }}
    >
      <div
        className="w-full max-w-sm rounded-[26px] px-6 py-10 text-center"
        style={{ background: "var(--rf-surface)", boxShadow: "var(--rf-shadow-lg)" }}
      >
        <span
          className="mx-auto grid h-14 w-14 place-items-center rounded-2xl text-white"
          style={{ background: "var(--rf-primary)" }}
        >
          <svg width={28} height={28} viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2L9.19 8.63 2 9.24l5.46 4.73L5.82 21 12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2z" />
          </svg>
        </span>
        <h1
          className="mt-4 text-xl font-extrabold"
          style={{ color: "var(--rf-ink)" }}
        >
          ReviewFlow AI
        </h1>
        <p className="mt-2 text-sm" style={{ color: "var(--rf-muted)" }}>
          Multi-tenant customer feedback platform. No businesses have been onboarded yet.
        </p>
        <a
          href="/super-admin/login"
          className="mt-5 inline-block text-sm font-semibold"
          style={{ color: "var(--rf-primary)" }}
        >
          Super Admin Login →
        </a>
      </div>
    </div>
  );
}
