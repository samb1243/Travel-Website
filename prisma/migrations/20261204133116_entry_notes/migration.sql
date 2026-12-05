-- AlterTable
ALTER TABLE "User" ADD COLUMN     "passportCountry" CHAR(2);

-- CreateTable
CREATE TABLE "CountryEntry" (
    "tripId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "countryCode" CHAR(2) NOT NULL,
    "done" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "notes" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CountryEntry_pkey" PRIMARY KEY ("tripId","userId","countryCode")
);

-- AddForeignKey
ALTER TABLE "CountryEntry" ADD CONSTRAINT "CountryEntry_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "Trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CountryEntry" ADD CONSTRAINT "CountryEntry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
