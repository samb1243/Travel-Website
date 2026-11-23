-- CreateEnum
CREATE TYPE "PackingCategory" AS ENUM ('DOCUMENTS', 'CLOTHES', 'TOILETRIES', 'HEALTH', 'ELECTRONICS', 'GEAR', 'OTHER');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "packingList" JSONB;

-- CreateTable
CREATE TABLE "PackingItem" (
    "id" TEXT NOT NULL,
    "tripId" TEXT NOT NULL,
    "ownerId" TEXT,
    "bringerId" TEXT,
    "name" TEXT NOT NULL,
    "category" "PackingCategory" NOT NULL DEFAULT 'OTHER',
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "packed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PackingItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PackingItem_tripId_ownerId_idx" ON "PackingItem"("tripId", "ownerId");

-- AddForeignKey
ALTER TABLE "PackingItem" ADD CONSTRAINT "PackingItem_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "Trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PackingItem" ADD CONSTRAINT "PackingItem_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PackingItem" ADD CONSTRAINT "PackingItem_bringerId_fkey" FOREIGN KEY ("bringerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
