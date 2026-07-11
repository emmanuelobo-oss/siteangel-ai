/*
  Warnings:

  - The `plan` column on the `organizations` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - You are about to drop the column `replaced_by_id` on the `refresh_sessions` table. All the data in the column will be lost.
  - You are about to drop the column `email_verified_at` on the `users` table. All the data in the column will be lost.
  - You are about to drop the column `last_login_at` on the `users` table. All the data in the column will be lost.
  - You are about to drop the column `password_changed_at` on the `users` table. All the data in the column will be lost.
  - Changed the type of `type` on the `auth_tokens` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Added the required column `updated_at` to the `organization_members` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "OrganizationPlan" AS ENUM ('STARTER', 'PRO', 'AGENCY', 'ENTERPRISE');

-- CreateEnum
CREATE TYPE "WebsitePlatform" AS ENUM ('WORDPRESS', 'SHOPIFY', 'WEBFLOW', 'NEXTJS', 'LARAVEL', 'CUSTOM');

-- CreateEnum
CREATE TYPE "WebsiteStatus" AS ENUM ('PENDING', 'CONNECTED', 'DISCONNECTED', 'ERROR', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "ProjectStatus" AS ENUM ('DRAFT', 'PLANNING', 'GENERATING', 'READY', 'PUBLISHING', 'PUBLISHED', 'FAILED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "PageType" AS ENUM ('PAGE', 'POST', 'LANDING_PAGE', 'TEMPLATE', 'ARCHIVE', 'CUSTOM');

-- CreateEnum
CREATE TYPE "ContentStatus" AS ENUM ('DRAFT', 'GENERATED', 'REVIEWED', 'APPROVED', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "AIJobStatus" AS ENUM ('QUEUED', 'PROCESSING', 'COMPLETED', 'FAILED', 'CANCELLED', 'RETRYING');

-- CreateEnum
CREATE TYPE "AIJobType" AS ENUM ('SITEMAP_GENERATION', 'CONTENT_GENERATION', 'SEO_GENERATION', 'ELEMENTOR_LAYOUT_GENERATION', 'IMAGE_GENERATION', 'IMAGE_OPTIMIZATION', 'WEBSITE_PUBLISH', 'WEBSITE_AUDIT', 'MAINTENANCE_SCAN', 'SECURITY_SCAN', 'BACKUP_CREATE', 'BACKUP_RESTORE', 'ANALYTICS_SUMMARY', 'CUSTOM');

-- CreateEnum
CREATE TYPE "SecuritySeverity" AS ENUM ('INFO', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- CreateEnum
CREATE TYPE "BackupType" AS ENUM ('FULL', 'DATABASE', 'FILES', 'INCREMENTAL');

-- CreateEnum
CREATE TYPE "BackupStatus" AS ENUM ('QUEUED', 'RUNNING', 'COMPLETED', 'FAILED', 'DELETED');

-- CreateEnum
CREATE TYPE "StorageProvider" AS ENUM ('LOCAL', 'AWS_S3', 'GOOGLE_DRIVE', 'DROPBOX', 'CLOUDFLARE_R2', 'OTHER');

-- CreateEnum
CREATE TYPE "SubscriptionStatus" AS ENUM ('TRIALING', 'ACTIVE', 'PAST_DUE', 'CANCELLED', 'UNPAID', 'PAUSED', 'INCOMPLETE', 'EXPIRED');

-- CreateEnum
CREATE TYPE "TokenType" AS ENUM ('EMAIL_VERIFICATION', 'PASSWORD_RESET');

-- DropIndex
DROP INDEX "refresh_sessions_user_id_revoked_at_idx";

-- AlterTable
ALTER TABLE "auth_tokens" DROP COLUMN "type",
ADD COLUMN     "type" "TokenType" NOT NULL,
ALTER COLUMN "token_hash" SET DATA TYPE TEXT,
ALTER COLUMN "expires_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "used_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3);

-- AlterTable
ALTER TABLE "organization_members" ADD COLUMN     "updated_at" TIMESTAMP(3) NOT NULL,
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3);

-- AlterTable
ALTER TABLE "organizations" DROP COLUMN "plan",
ADD COLUMN     "plan" "OrganizationPlan" NOT NULL DEFAULT 'STARTER',
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "updated_at" SET DATA TYPE TIMESTAMP(3);

-- AlterTable
ALTER TABLE "refresh_sessions" DROP COLUMN "replaced_by_id",
ADD COLUMN     "replaced_by" UUID,
ALTER COLUMN "token_hash" SET DATA TYPE TEXT,
ALTER COLUMN "expires_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "revoked_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "ip_address" SET DATA TYPE VARCHAR(64),
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "last_used_at" SET DATA TYPE TIMESTAMP(3);

-- AlterTable
ALTER TABLE "users" DROP COLUMN "email_verified_at",
DROP COLUMN "last_login_at",
DROP COLUMN "password_changed_at",
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "updated_at" SET DATA TYPE TIMESTAMP(3);

-- DropEnum
DROP TYPE "AuthTokenType";

-- CreateTable
CREATE TABLE "websites" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "site_name" VARCHAR(255),
    "site_url" TEXT NOT NULL,
    "platform" "WebsitePlatform" NOT NULL DEFAULT 'WORDPRESS',
    "wordpress_version" VARCHAR(50),
    "php_version" VARCHAR(50),
    "plugin_version" VARCHAR(50),
    "api_key_hash" TEXT,
    "connection_token" TEXT,
    "last_seen" TIMESTAMP(3),
    "status" "WebsiteStatus" NOT NULL DEFAULT 'PENDING',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "websites_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "website_settings" (
    "id" UUID NOT NULL,
    "website_id" UUID NOT NULL,
    "auto_update_plugins" BOOLEAN NOT NULL DEFAULT false,
    "auto_update_themes" BOOLEAN NOT NULL DEFAULT false,
    "auto_backup" BOOLEAN NOT NULL DEFAULT true,
    "auto_optimize_images" BOOLEAN NOT NULL DEFAULT true,
    "auto_fix_broken_links" BOOLEAN NOT NULL DEFAULT false,
    "auto_generate_content" BOOLEAN NOT NULL DEFAULT false,
    "maintenance_mode_enabled" BOOLEAN NOT NULL DEFAULT false,
    "settings" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "website_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "projects" (
    "id" UUID NOT NULL,
    "website_id" UUID NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "business_name" VARCHAR(255),
    "industry" VARCHAR(255),
    "location" VARCHAR(255),
    "business_description" TEXT,
    "style_preference" VARCHAR(255),
    "status" "ProjectStatus" NOT NULL DEFAULT 'DRAFT',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "projects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sitemap_pages" (
    "id" UUID NOT NULL,
    "project_id" UUID NOT NULL,
    "parent_id" UUID,
    "page_name" VARCHAR(255) NOT NULL,
    "slug" VARCHAR(255) NOT NULL,
    "page_order" INTEGER NOT NULL DEFAULT 0,
    "page_type" "PageType" NOT NULL DEFAULT 'PAGE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sitemap_pages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "generated_content" (
    "id" UUID NOT NULL,
    "website_id" UUID NOT NULL,
    "page_id" UUID,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "excerpt" TEXT,
    "meta_title" TEXT,
    "meta_description" TEXT,
    "schema_markup" JSONB,
    "ai_model" VARCHAR(100),
    "prompt_version" VARCHAR(50),
    "status" "ContentStatus" NOT NULL DEFAULT 'GENERATED',
    "version" INTEGER NOT NULL DEFAULT 1,
    "published_url" TEXT,
    "published_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "generated_content_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "media_assets" (
    "id" UUID NOT NULL,
    "website_id" UUID NOT NULL,
    "filename" TEXT NOT NULL,
    "mime_type" VARCHAR(150),
    "asset_type" VARCHAR(50),
    "source" VARCHAR(50),
    "original_url" TEXT,
    "optimized_url" TEXT,
    "alt_text" TEXT,
    "width" INTEGER,
    "height" INTEGER,
    "file_size" BIGINT,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "media_assets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "elementor_templates" (
    "id" UUID NOT NULL,
    "website_id" UUID NOT NULL,
    "page_id" UUID,
    "template_name" VARCHAR(255) NOT NULL,
    "elementor_json" JSONB NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "elementor_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_jobs" (
    "id" UUID NOT NULL,
    "website_id" UUID,
    "project_id" UUID,
    "job_type" "AIJobType" NOT NULL,
    "status" "AIJobStatus" NOT NULL DEFAULT 'QUEUED',
    "priority" INTEGER NOT NULL DEFAULT 5,
    "payload" JSONB,
    "result" JSONB,
    "error_message" TEXT,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "max_attempts" INTEGER NOT NULL DEFAULT 3,
    "started_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ai_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "seo_audits" (
    "id" UUID NOT NULL,
    "website_id" UUID NOT NULL,
    "seo_score" INTEGER,
    "issues" JSONB,
    "recommendations" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "seo_audits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "performance_reports" (
    "id" UUID NOT NULL,
    "website_id" UUID NOT NULL,
    "performance_score" INTEGER,
    "lcp" DECIMAL(10,3),
    "cls" DECIMAL(10,4),
    "inp" DECIMAL(10,3),
    "page_size_mb" DECIMAL(12,3),
    "report" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "performance_reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "security_scans" (
    "id" UUID NOT NULL,
    "website_id" UUID NOT NULL,
    "scan_type" VARCHAR(100) NOT NULL,
    "severity" "SecuritySeverity" NOT NULL DEFAULT 'INFO',
    "findings" JSONB,
    "fixed" BOOLEAN NOT NULL DEFAULT false,
    "fixed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "security_scans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "backups" (
    "id" UUID NOT NULL,
    "website_id" UUID NOT NULL,
    "backup_type" "BackupType" NOT NULL,
    "storage_provider" "StorageProvider" NOT NULL,
    "file_url" TEXT,
    "file_size" BIGINT,
    "checksum" TEXT,
    "status" "BackupStatus" NOT NULL DEFAULT 'QUEUED',
    "error_message" TEXT,
    "expires_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMP(3),

    CONSTRAINT "backups_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "uptime_checks" (
    "id" UUID NOT NULL,
    "website_id" UUID NOT NULL,
    "response_time_ms" INTEGER,
    "http_status" INTEGER,
    "is_online" BOOLEAN NOT NULL,
    "error_message" TEXT,
    "checked_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "uptime_checks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "website_plugins" (
    "id" UUID NOT NULL,
    "website_id" UUID NOT NULL,
    "plugin_name" VARCHAR(255) NOT NULL,
    "plugin_slug" VARCHAR(255) NOT NULL,
    "current_version" VARCHAR(50),
    "latest_version" VARCHAR(50),
    "is_active" BOOLEAN NOT NULL DEFAULT false,
    "auto_update_enabled" BOOLEAN NOT NULL DEFAULT false,
    "vulnerability_score" INTEGER,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "website_plugins_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "plans" (
    "id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "slug" VARCHAR(100) NOT NULL,
    "monthly_price" DECIMAL(10,2) NOT NULL,
    "yearly_price" DECIMAL(10,2) NOT NULL,
    "max_sites" INTEGER NOT NULL,
    "max_ai_jobs" INTEGER NOT NULL,
    "features" JSONB,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subscriptions" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "plan_id" UUID NOT NULL,
    "stripe_customer_id" TEXT,
    "stripe_subscription_id" TEXT,
    "status" "SubscriptionStatus" NOT NULL,
    "current_period_start" TIMESTAMP(3),
    "current_period_end" TIMESTAMP(3),
    "cancel_at_period_end" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "activity_logs" (
    "id" UUID NOT NULL,
    "organization_id" UUID,
    "website_id" UUID,
    "user_id" UUID,
    "action" VARCHAR(255) NOT NULL,
    "metadata" JSONB,
    "ip_address" VARCHAR(64),
    "user_agent" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "activity_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "websites_api_key_hash_key" ON "websites"("api_key_hash");

-- CreateIndex
CREATE UNIQUE INDEX "websites_connection_token_key" ON "websites"("connection_token");

-- CreateIndex
CREATE INDEX "websites_organization_id_idx" ON "websites"("organization_id");

-- CreateIndex
CREATE INDEX "websites_status_idx" ON "websites"("status");

-- CreateIndex
CREATE UNIQUE INDEX "websites_organization_id_site_url_key" ON "websites"("organization_id", "site_url");

-- CreateIndex
CREATE UNIQUE INDEX "website_settings_website_id_key" ON "website_settings"("website_id");

-- CreateIndex
CREATE INDEX "projects_website_id_idx" ON "projects"("website_id");

-- CreateIndex
CREATE INDEX "projects_status_idx" ON "projects"("status");

-- CreateIndex
CREATE INDEX "sitemap_pages_project_id_page_order_idx" ON "sitemap_pages"("project_id", "page_order");

-- CreateIndex
CREATE INDEX "sitemap_pages_parent_id_idx" ON "sitemap_pages"("parent_id");

-- CreateIndex
CREATE UNIQUE INDEX "sitemap_pages_project_id_slug_key" ON "sitemap_pages"("project_id", "slug");

-- CreateIndex
CREATE INDEX "generated_content_website_id_idx" ON "generated_content"("website_id");

-- CreateIndex
CREATE INDEX "generated_content_page_id_idx" ON "generated_content"("page_id");

-- CreateIndex
CREATE INDEX "generated_content_status_idx" ON "generated_content"("status");

-- CreateIndex
CREATE INDEX "media_assets_website_id_idx" ON "media_assets"("website_id");

-- CreateIndex
CREATE INDEX "elementor_templates_website_id_idx" ON "elementor_templates"("website_id");

-- CreateIndex
CREATE INDEX "elementor_templates_page_id_idx" ON "elementor_templates"("page_id");

-- CreateIndex
CREATE INDEX "ai_jobs_status_priority_created_at_idx" ON "ai_jobs"("status", "priority", "created_at");

-- CreateIndex
CREATE INDEX "ai_jobs_job_type_idx" ON "ai_jobs"("job_type");

-- CreateIndex
CREATE INDEX "ai_jobs_website_id_idx" ON "ai_jobs"("website_id");

-- CreateIndex
CREATE INDEX "ai_jobs_project_id_idx" ON "ai_jobs"("project_id");

-- CreateIndex
CREATE INDEX "seo_audits_website_id_created_at_idx" ON "seo_audits"("website_id", "created_at");

-- CreateIndex
CREATE INDEX "performance_reports_website_id_created_at_idx" ON "performance_reports"("website_id", "created_at");

-- CreateIndex
CREATE INDEX "security_scans_website_id_created_at_idx" ON "security_scans"("website_id", "created_at");

-- CreateIndex
CREATE INDEX "security_scans_severity_idx" ON "security_scans"("severity");

-- CreateIndex
CREATE INDEX "backups_website_id_created_at_idx" ON "backups"("website_id", "created_at");

-- CreateIndex
CREATE INDEX "backups_status_idx" ON "backups"("status");

-- CreateIndex
CREATE INDEX "uptime_checks_website_id_checked_at_idx" ON "uptime_checks"("website_id", "checked_at");

-- CreateIndex
CREATE INDEX "uptime_checks_is_online_idx" ON "uptime_checks"("is_online");

-- CreateIndex
CREATE INDEX "website_plugins_website_id_idx" ON "website_plugins"("website_id");

-- CreateIndex
CREATE UNIQUE INDEX "website_plugins_website_id_plugin_slug_key" ON "website_plugins"("website_id", "plugin_slug");

-- CreateIndex
CREATE UNIQUE INDEX "plans_name_key" ON "plans"("name");

-- CreateIndex
CREATE UNIQUE INDEX "plans_slug_key" ON "plans"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "subscriptions_stripe_subscription_id_key" ON "subscriptions"("stripe_subscription_id");

-- CreateIndex
CREATE INDEX "subscriptions_organization_id_idx" ON "subscriptions"("organization_id");

-- CreateIndex
CREATE INDEX "subscriptions_plan_id_idx" ON "subscriptions"("plan_id");

-- CreateIndex
CREATE INDEX "subscriptions_status_idx" ON "subscriptions"("status");

-- CreateIndex
CREATE INDEX "activity_logs_organization_id_created_at_idx" ON "activity_logs"("organization_id", "created_at");

-- CreateIndex
CREATE INDEX "activity_logs_website_id_created_at_idx" ON "activity_logs"("website_id", "created_at");

-- CreateIndex
CREATE INDEX "activity_logs_user_id_created_at_idx" ON "activity_logs"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "activity_logs_action_idx" ON "activity_logs"("action");

-- CreateIndex
CREATE INDEX "auth_tokens_user_id_type_idx" ON "auth_tokens"("user_id", "type");

-- CreateIndex
CREATE INDEX "refresh_sessions_user_id_idx" ON "refresh_sessions"("user_id");

-- AddForeignKey
ALTER TABLE "websites" ADD CONSTRAINT "websites_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_settings" ADD CONSTRAINT "website_settings_website_id_fkey" FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "projects" ADD CONSTRAINT "projects_website_id_fkey" FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sitemap_pages" ADD CONSTRAINT "sitemap_pages_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sitemap_pages" ADD CONSTRAINT "sitemap_pages_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "sitemap_pages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "generated_content" ADD CONSTRAINT "generated_content_website_id_fkey" FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "generated_content" ADD CONSTRAINT "generated_content_page_id_fkey" FOREIGN KEY ("page_id") REFERENCES "sitemap_pages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_website_id_fkey" FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "elementor_templates" ADD CONSTRAINT "elementor_templates_website_id_fkey" FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "elementor_templates" ADD CONSTRAINT "elementor_templates_page_id_fkey" FOREIGN KEY ("page_id") REFERENCES "sitemap_pages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_jobs" ADD CONSTRAINT "ai_jobs_website_id_fkey" FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_jobs" ADD CONSTRAINT "ai_jobs_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "seo_audits" ADD CONSTRAINT "seo_audits_website_id_fkey" FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "performance_reports" ADD CONSTRAINT "performance_reports_website_id_fkey" FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "security_scans" ADD CONSTRAINT "security_scans_website_id_fkey" FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "backups" ADD CONSTRAINT "backups_website_id_fkey" FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "uptime_checks" ADD CONSTRAINT "uptime_checks_website_id_fkey" FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "website_plugins" ADD CONSTRAINT "website_plugins_website_id_fkey" FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "plans"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_website_id_fkey" FOREIGN KEY ("website_id") REFERENCES "websites"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
