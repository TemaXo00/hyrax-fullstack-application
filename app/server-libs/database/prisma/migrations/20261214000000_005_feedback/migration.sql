CREATE TYPE "FeedbackCategories" AS ENUM ('BUG', 'IDEA', 'OTHER');

CREATE TYPE "FeedbackStatuses" AS ENUM ('NEW', 'IN_PROGRESS', 'RESOLVED', 'REJECTED');

CREATE TABLE "feedback" (
    "id" TEXT NOT NULL,
    "user_id" TEXT,
    "category" "FeedbackCategories" NOT NULL DEFAULT 'OTHER',
    "message" TEXT NOT NULL,
    "status" "FeedbackStatuses" NOT NULL DEFAULT 'NEW',
    "admin_comment" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "feedback_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "feedback_user_id_idx" ON "feedback"("user_id");
CREATE INDEX "feedback_status_idx" ON "feedback"("status");
CREATE INDEX "feedback_category_idx" ON "feedback"("category");
CREATE INDEX "feedback_created_at_idx" ON "feedback"("created_at");

ALTER TABLE "feedback" ADD CONSTRAINT "feedback_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
