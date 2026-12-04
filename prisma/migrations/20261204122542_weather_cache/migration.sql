-- CreateTable
CREATE TABLE "WeatherCache" (
    "key" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "fetchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WeatherCache_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE INDEX "WeatherCache_fetchedAt_idx" ON "WeatherCache"("fetchedAt");
