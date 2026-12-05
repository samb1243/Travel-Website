-- AlterTable
ALTER TABLE "User" ADD COLUMN     "activityEmails" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "ActivityDigest" (
    "tripId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "sentUpTo" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ActivityDigest_pkey" PRIMARY KEY ("tripId","userId")
);

-- AddForeignKey
ALTER TABLE "ActivityDigest" ADD CONSTRAINT "ActivityDigest_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "Trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActivityDigest" ADD CONSTRAINT "ActivityDigest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
