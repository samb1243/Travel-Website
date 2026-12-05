-- AlterTable
ALTER TABLE "User" ADD COLUMN     "defaultVisibility" "Visibility" NOT NULL DEFAULT 'PRIVATE',
ADD COLUMN     "hour12" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "imperialUnits" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "showNamePublicly" BOOLEAN NOT NULL DEFAULT true;
