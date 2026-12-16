CREATE TYPE "public"."participant_role" AS ENUM('INTERVIEWER', 'CANDIDATE', 'COLLABORATOR', 'OBSERVER', 'OWNER');--> statement-breakpoint
CREATE TYPE "public"."end_reason" AS ENUM('OWNER_ENDED', 'INTERVIEWER_ENDED', 'ADMIN_ENDED', 'AUTO_TIMEOUT');--> statement-breakpoint
CREATE TYPE "public"."session_status" AS ENUM('SCHEDULED', 'LIVE', 'COMPLETED', 'CANCELLED', 'EXPIRED');--> statement-breakpoint
CREATE TYPE "public"."session_type" AS ENUM('INTERVIEW', 'COLLABORATION');--> statement-breakpoint
CREATE TABLE "idempotency_key" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"key" text NOT NULL,
	"user_id" uuid NOT NULL,
	"request_hash" text NOT NULL,
	"operation" text NOT NULL,
	"status_code" integer,
	"response_body" jsonb,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "session_participants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sessionId" uuid NOT NULL,
	"userId" uuid,
	"display_name" text NOT NULL,
	"role" "participant_role" NOT NULL,
	"invitationId" uuid,
	"joined_at" timestamp,
	"left_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL,
	CONSTRAINT "unique_session_participant" UNIQUE("sessionId","userId")
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"creatorId" uuid NOT NULL,
	"orgId" uuid,
	"sessionType" "session_type" NOT NULL,
	"language" text NOT NULL,
	"questionId" uuid,
	"status" "session_status" NOT NULL,
	"scheduled_at" timestamp,
	"started_at" timestamp,
	"ended_at" timestamp,
	"endedBy" uuid,
	"endReason" "end_reason",
	"expires_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "idempotency_user_key_idx" ON "idempotency_key" USING btree ("user_id","operation","key");--> statement-breakpoint
CREATE INDEX "idempotency_expires_at_idx" ON "idempotency_key" USING btree ("expires_at");