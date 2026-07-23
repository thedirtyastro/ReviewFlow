-- CreateEnum
CREATE TYPE "BusinessStatus" AS ENUM ('TRIAL', 'ACTIVE', 'SUSPENDED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "AdminRole" AS ENUM ('SUPER_ADMIN', 'BUSINESS_ADMIN');

-- CreateTable
CREATE TABLE "businesses" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" "BusinessStatus" NOT NULL DEFAULT 'TRIAL',
    "tagline" TEXT,
    "logo_url" TEXT,
    "cover_url" TEXT,
    "address" TEXT,
    "phone" TEXT,
    "whatsapp" TEXT,
    "website_url" TEXT,
    "google_review_url" TEXT,
    "google_place_id" TEXT,
    "contact_email" TEXT,
    "hours_json" TEXT,
    "brand_primary" TEXT NOT NULL DEFAULT '#1A73E8',
    "brand_accent" TEXT NOT NULL DEFAULT '#F5B301',
    "google_rating" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "google_reviews_count" INTEGER NOT NULL DEFAULT 0,
    "positive_threshold" INTEGER NOT NULL DEFAULT 4,
    "ga_measurement_id" TEXT,
    "meta_pixel_id" TEXT,
    "clarity_id" TEXT,
    "created_by_super_admin_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "businesses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_users" (
    "id" TEXT NOT NULL,
    "business_id" TEXT,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "password_hash" TEXT NOT NULL,
    "role" "AdminRole" NOT NULL DEFAULT 'BUSINESS_ADMIN',
    "must_reset_password" BOOLEAN NOT NULL DEFAULT false,
    "invite_token" TEXT,
    "invite_token_expires_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_login_at" TIMESTAMP(3),

    CONSTRAINT "admin_users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categories" (
    "id" TEXT NOT NULL,
    "business_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "feedback" (
    "id" TEXT NOT NULL,
    "business_id" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "name" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "comment" TEXT,
    "category" TEXT,
    "sentiment" TEXT,
    "sentiment_score" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "keywords" TEXT,
    "is_spam" BOOLEAN NOT NULL DEFAULT false,
    "is_duplicate" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'new',
    "ip_hash" TEXT,
    "user_agent" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "feedback_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "analytics_events" (
    "id" TEXT NOT NULL,
    "business_id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "rating" INTEGER,
    "session_id" TEXT,
    "path" TEXT,
    "ip_hash" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "analytics_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "email_logs" (
    "id" TEXT NOT NULL,
    "business_id" TEXT NOT NULL,
    "feedback_id" TEXT,
    "to_email" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'resend',
    "status" TEXT NOT NULL,
    "error" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "email_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "businesses_slug_key" ON "businesses"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "admin_users_email_key" ON "admin_users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "admin_users_invite_token_key" ON "admin_users"("invite_token");

-- CreateIndex
CREATE INDEX "admin_users_business_id_idx" ON "admin_users"("business_id");

-- CreateIndex
CREATE INDEX "feedback_business_id_created_at_idx" ON "feedback"("business_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "feedback_business_id_rating_idx" ON "feedback"("business_id", "rating");

-- CreateIndex
CREATE INDEX "feedback_business_id_status_idx" ON "feedback"("business_id", "status");

-- CreateIndex
CREATE INDEX "analytics_events_business_id_type_created_at_idx" ON "analytics_events"("business_id", "type", "created_at" DESC);

-- CreateIndex
CREATE INDEX "email_logs_business_id_created_at_idx" ON "email_logs"("business_id", "created_at" DESC);

-- AddForeignKey
ALTER TABLE "admin_users" ADD CONSTRAINT "admin_users_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "categories" ADD CONSTRAINT "categories_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feedback" ADD CONSTRAINT "feedback_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analytics_events" ADD CONSTRAINT "analytics_events_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "email_logs" ADD CONSTRAINT "email_logs_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;
