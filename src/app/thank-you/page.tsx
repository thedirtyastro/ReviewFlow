import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Legacy route — redirects to the first active business */
export default async function LegacyThankYouPage() {
  const business = await prisma.business.findFirst({
    where: { status: { in: ["TRIAL", "ACTIVE"] } },
    orderBy: { createdAt: "asc" },
    select: { slug: true },
  });

  if (business) {
    redirect(`/b/${business.slug}/thank-you`);
  }

  redirect("/");
}
