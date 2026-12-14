CREATE TYPE "FileProviders" AS ENUM ('LOCAL', 'CLOUDINARY');

CREATE TABLE "files" (
    "id" TEXT NOT NULL,
    "storage_key" VARCHAR(512) NOT NULL,
    "url" TEXT,
    "provider" "FileProviders" NOT NULL DEFAULT 'LOCAL',
    "mime_type" VARCHAR(150) NOT NULL,
    "size" INTEGER NOT NULL,
    "original_name" VARCHAR(255),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "files_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "files_storage_key_key" ON "files"("storage_key");
CREATE INDEX "files_provider_idx" ON "files"("provider");
CREATE INDEX "files_mime_type_idx" ON "files"("mime_type");

ALTER TABLE "food" DROP COLUMN "image_url", ADD COLUMN "image_id" TEXT;
ALTER TABLE "cosmetics" DROP COLUMN "image_url", ADD COLUMN "image_id" TEXT;
ALTER TABLE "upgrades" DROP COLUMN "image_url", ADD COLUMN "image_id" TEXT;
ALTER TABLE "achievments" DROP COLUMN "image_url", ADD COLUMN "image_id" TEXT;

CREATE INDEX "food_image_id_idx" ON "food"("image_id");
CREATE INDEX "cosmetics_image_id_idx" ON "cosmetics"("image_id");
CREATE INDEX "upgrades_image_id_idx" ON "upgrades"("image_id");
CREATE INDEX "achievments_image_id_idx" ON "achievments"("image_id");

ALTER TABLE "food" ADD CONSTRAINT "food_image_id_fkey" FOREIGN KEY ("image_id") REFERENCES "files"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "cosmetics" ADD CONSTRAINT "cosmetics_image_id_fkey" FOREIGN KEY ("image_id") REFERENCES "files"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "upgrades" ADD CONSTRAINT "upgrades_image_id_fkey" FOREIGN KEY ("image_id") REFERENCES "files"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "achievments" ADD CONSTRAINT "achievments_image_id_fkey" FOREIGN KEY ("image_id") REFERENCES "files"("id") ON DELETE SET NULL ON UPDATE CASCADE;
