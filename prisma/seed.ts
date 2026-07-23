import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const DEFAULT_CATEGORIES = [
  { name: "Staff", slug: "staff" },
  { name: "Food", slug: "food" },
  { name: "Cleanliness", slug: "cleanliness" },
  { name: "Delivery", slug: "delivery" },
  { name: "Price", slug: "price" },
  { name: "Other", slug: "other" },
];

const LUMIERE_HOURS = [
  { day: "Mon", open: "08:00", close: "20:00" },
  { day: "Tue", open: "08:00", close: "20:00" },
  { day: "Wed", open: "08:00", close: "20:00" },
  { day: "Thu", open: "08:00", close: "21:00" },
  { day: "Fri", open: "08:00", close: "22:00" },
  { day: "Sat", open: "09:00", close: "22:00" },
  { day: "Sun", open: "09:00", close: "18:00" },
];

const VERDE_HOURS = [
  { day: "Mon", open: "09:00", close: "19:00" },
  { day: "Tue", open: "09:00", close: "19:00" },
  { day: "Wed", open: "09:00", close: "19:00" },
  { day: "Thu", open: "09:00", close: "20:00" },
  { day: "Fri", open: "09:00", close: "20:00" },
  { day: "Sat", open: "10:00", close: "18:00" },
  { day: "Sun", open: "10:00", close: "16:00", closed: true },
];

async function main() {
  console.log("🌱 Seeding ReviewFlow AI (Multi-Tenant v2)...\n");

  // --- Super Admin ---
  const superEmail = (process.env.SUPER_ADMIN_EMAIL || process.env.ADMIN_EMAIL || "super@reviewflow.ai").toLowerCase();
  const superPassword = process.env.SUPER_ADMIN_PASSWORD || process.env.ADMIN_PASSWORD || "SuperAdmin!2026";

  let superAdmin = await prisma.adminUser.findUnique({ where: { email: superEmail } });
  if (!superAdmin) {
    const hash = await bcrypt.hash(superPassword, 12);
    superAdmin = await prisma.adminUser.create({
      data: {
        email: superEmail,
        name: "Platform Owner",
        passwordHash: hash,
        role: "SUPER_ADMIN",
        businessId: null,
      },
    });
    console.log(`✅ Super Admin created: ${superEmail} / ${superPassword}`);
  } else {
    console.log(`ℹ️  Super Admin already exists: ${superEmail}`);
  }

  // --- Demo Business 1: Lumière Coffee & Kitchen ---
  let lumiere = await prisma.business.findUnique({ where: { slug: "lumiere-coffee" } });
  if (!lumiere) {
    lumiere = await prisma.business.create({
      data: {
        slug: "lumiere-coffee",
        name: "Lumière Coffee & Kitchen",
        status: "ACTIVE",
        tagline: "Specialty coffee, all-day brunch and warm hospitality",
        logoUrl: "/assets/demo-logo.png",
        coverUrl: "/assets/demo-cover.jpg",
        address: "128 Marigold Lane, Riverside, CA 92501",
        phone: "+15095550142",
        whatsapp: "+15095550142",
        websiteUrl: "https://lumiere-coffee.example.com",
        googleReviewUrl: "https://search.google.com/local/writereview?placeid=ChIJexamplePlaceId",
        googlePlaceId: "ChIJexamplePlaceId",
        contactEmail: "owner@lumiere-coffee.example.com",
        hoursJson: JSON.stringify(LUMIERE_HOURS),
        brandPrimary: "#1A73E8",
        brandAccent: "#F5B301",
        googleRating: 4.8,
        googleReviewsCount: 1284,
        positiveThreshold: 4,
        createdBySuperAdminId: superAdmin.id,
      },
    });

    for (let i = 0; i < DEFAULT_CATEGORIES.length; i++) {
      await prisma.category.create({
        data: {
          businessId: lumiere.id,
          name: DEFAULT_CATEGORIES[i].name,
          slug: DEFAULT_CATEGORIES[i].slug,
          sortOrder: i,
        },
      });
    }

    const lumiereAdminEmail = "admin@lumiere-coffee.example.com";
    const lumiereAdminPassword = "Lumiere!2026";
    const hash = await bcrypt.hash(lumiereAdminPassword, 12);
    await prisma.adminUser.create({
      data: {
        businessId: lumiere.id,
        email: lumiereAdminEmail,
        name: "Lumière Owner",
        passwordHash: hash,
        role: "BUSINESS_ADMIN",
        mustResetPassword: false,
      },
    });

    console.log(`✅ Business 1: "${lumiere.name}" (slug: lumiere-coffee)`);
    console.log(`   Admin: ${lumiereAdminEmail} / ${lumiereAdminPassword}`);
  } else {
    console.log(`ℹ️  Business "Lumière Coffee & Kitchen" already exists.`);
  }

  // --- Demo Business 2: Verde Salon & Spa ---
  let verde = await prisma.business.findUnique({ where: { slug: "verde-salon" } });
  if (!verde) {
    verde = await prisma.business.create({
      data: {
        slug: "verde-salon",
        name: "Verde Salon & Spa",
        status: "ACTIVE",
        tagline: "Your urban oasis for hair, nails and relaxation",
        address: "45 Cedar Boulevard, Portland, OR 97205",
        phone: "+15035550198",
        websiteUrl: "https://verde-salon.example.com",
        googleReviewUrl: "https://search.google.com/local/writereview?placeid=ChIJexampleVerdeId",
        googlePlaceId: "ChIJexampleVerdeId",
        contactEmail: "hello@verde-salon.example.com",
        hoursJson: JSON.stringify(VERDE_HOURS),
        brandPrimary: "#2E7D32",
        brandAccent: "#81C784",
        googleRating: 4.6,
        googleReviewsCount: 847,
        positiveThreshold: 4,
        createdBySuperAdminId: superAdmin.id,
      },
    });

    // Verde-specific categories
    const verdeCategories = [
      { name: "Staff", slug: "staff" },
      { name: "Service Quality", slug: "service-quality" },
      { name: "Cleanliness", slug: "cleanliness" },
      { name: "Wait Time", slug: "wait-time" },
      { name: "Price", slug: "price" },
      { name: "Other", slug: "other" },
    ];

    for (let i = 0; i < verdeCategories.length; i++) {
      await prisma.category.create({
        data: {
          businessId: verde.id,
          name: verdeCategories[i].name,
          slug: verdeCategories[i].slug,
          sortOrder: i,
        },
      });
    }

    const verdeAdminEmail = "admin@verde-salon.example.com";
    const verdeAdminPassword = "Verde!2026";
    const hash = await bcrypt.hash(verdeAdminPassword, 12);
    await prisma.adminUser.create({
      data: {
        businessId: verde.id,
        email: verdeAdminEmail,
        name: "Verde Owner",
        passwordHash: hash,
        role: "BUSINESS_ADMIN",
        mustResetPassword: false,
      },
    });

    console.log(`✅ Business 2: "${verde.name}" (slug: verde-salon)`);
    console.log(`   Admin: ${verdeAdminEmail} / ${verdeAdminPassword}`);
  } else {
    console.log(`ℹ️  Business "Verde Salon & Spa" already exists.`);
  }

  console.log("\n🎉 Seed complete!");
  console.log("\nURLs:");
  console.log("  Public: /b/lumiere-coffee");
  console.log("  Public: /b/verde-salon");
  console.log("  Business Admin Login: /admin/login");
  console.log("  Super Admin Login: /super-admin/login");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
