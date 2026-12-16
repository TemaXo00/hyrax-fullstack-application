-- CreateEnum
CREATE TYPE "NotificationTypes" AS ENUM ('SYSTEM', 'FEEDBACK', 'PAYMENT', 'REWARD');

-- CreateEnum
CREATE TYPE "PaymentOfferTypes" AS ENUM ('COIN_PACK', 'LOOT_BOX', 'COIN_PURCHASE');

-- AlterTable
ALTER TABLE "feedback" ADD COLUMN     "assigned_admin_id" TEXT,
ADD COLUMN     "contact" VARCHAR(150);

-- CreateTable
CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "type" "NotificationTypes" NOT NULL DEFAULT 'SYSTEM',
    "title" VARCHAR(150) NOT NULL,
    "message" TEXT NOT NULL,
    "link" VARCHAR(255),
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_offers" (
    "id" TEXT NOT NULL,
    "type" "PaymentOfferTypes" NOT NULL,
    "name" VARCHAR(70) NOT NULL,
    "description" TEXT,
    "image_id" TEXT,
    "price_cents" INTEGER,
    "price_coins" INTEGER,
    "reward_coins" INTEGER NOT NULL DEFAULT 0,
    "reward_item_id" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payment_offers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_purchases" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "offer_id" TEXT,
    "offer_name" VARCHAR(70) NOT NULL,
    "offer_type" "PaymentOfferTypes" NOT NULL,
    "spent_cents" INTEGER,
    "spent_coins" INTEGER,
    "reward_coins" INTEGER NOT NULL DEFAULT 0,
    "reward_item_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payment_purchases_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "notifications_user_id_is_read_idx" ON "notifications"("user_id", "is_read");

-- CreateIndex
CREATE INDEX "notifications_created_at_idx" ON "notifications"("created_at");

-- CreateIndex
CREATE INDEX "payment_offers_image_id_idx" ON "payment_offers"("image_id");

-- CreateIndex
CREATE INDEX "payment_offers_type_idx" ON "payment_offers"("type");

-- CreateIndex
CREATE INDEX "payment_offers_is_active_sort_order_idx" ON "payment_offers"("is_active", "sort_order");

-- CreateIndex
CREATE INDEX "payment_offers_reward_item_id_idx" ON "payment_offers"("reward_item_id");

-- CreateIndex
CREATE INDEX "payment_purchases_user_id_idx" ON "payment_purchases"("user_id");

-- CreateIndex
CREATE INDEX "payment_purchases_offer_id_idx" ON "payment_purchases"("offer_id");

-- CreateIndex
CREATE INDEX "payment_purchases_created_at_idx" ON "payment_purchases"("created_at");

-- CreateIndex
CREATE INDEX "feedback_assigned_admin_id_idx" ON "feedback"("assigned_admin_id");

-- AddForeignKey
ALTER TABLE "feedback" ADD CONSTRAINT "feedback_assigned_admin_id_fkey" FOREIGN KEY ("assigned_admin_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_offers" ADD CONSTRAINT "payment_offers_image_id_fkey" FOREIGN KEY ("image_id") REFERENCES "files"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_offers" ADD CONSTRAINT "payment_offers_reward_item_id_fkey" FOREIGN KEY ("reward_item_id") REFERENCES "cosmetics"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_purchases" ADD CONSTRAINT "payment_purchases_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_purchases" ADD CONSTRAINT "payment_purchases_offer_id_fkey" FOREIGN KEY ("offer_id") REFERENCES "payment_offers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_purchases" ADD CONSTRAINT "payment_purchases_reward_item_id_fkey" FOREIGN KEY ("reward_item_id") REFERENCES "cosmetics"("id") ON DELETE SET NULL ON UPDATE CASCADE;
