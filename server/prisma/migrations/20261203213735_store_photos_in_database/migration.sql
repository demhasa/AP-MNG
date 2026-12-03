-- Photos are now stored in the database. Old rows only pointed to files on disk.
DELETE FROM "apartment_images";

-- AlterTable
ALTER TABLE "apartment_images" DROP COLUMN "file_name",
ADD COLUMN     "data" BYTEA NOT NULL,
ADD COLUMN     "mime_type" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "maintenance_requests" DROP COLUMN "photo_file_name",
ADD COLUMN     "photo_data" BYTEA,
ADD COLUMN     "photo_mime_type" TEXT;

