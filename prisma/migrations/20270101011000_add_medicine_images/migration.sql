-- AlterTable
ALTER TABLE "medicines" ADD COLUMN     "images" TEXT[] DEFAULT ARRAY[]::TEXT[];
