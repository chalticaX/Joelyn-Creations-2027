ALTER TABLE "ProductImage"
ADD COLUMN "imageId" TEXT,
ADD COLUMN "mimeType" TEXT,
ADD COLUMN "fileSize" INTEGER,
ADD COLUMN "isPrimary" BOOLEAN NOT NULL DEFAULT false;

UPDATE "ProductImage"
SET
    "imageId" = 'img_' || SUBSTRING(
        REPLACE(gen_random_uuid()::TEXT, '-', '')
        FROM 1 FOR 12
    ),
    "mimeType" = 'application/octet-stream',
    "fileSize" = 0
WHERE "imageId" IS NULL;

ALTER TABLE "ProductImage"
ALTER COLUMN "imageId" SET NOT NULL,
ALTER COLUMN "mimeType" SET NOT NULL,
ALTER COLUMN "fileSize" SET NOT NULL;

CREATE UNIQUE INDEX "ProductImage_imageId_key"
ON "ProductImage"("imageId");