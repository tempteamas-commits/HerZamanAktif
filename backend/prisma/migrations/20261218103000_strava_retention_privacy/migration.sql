ALTER TABLE "SportConnection"
  ALTER COLUMN "providerAthleteId" DROP NOT NULL,
  ADD COLUMN "providerAthleteKey" TEXT;

ALTER TABLE "Activity"
  ALTER COLUMN "providerActivityId" DROP NOT NULL,
  ALTER COLUMN "movingTimeSeconds" DROP NOT NULL,
  ALTER COLUMN "startedAt" DROP NOT NULL,
  ALTER COLUMN "endedAt" DROP NOT NULL,
  ALTER COLUMN "activityDay" DROP NOT NULL,
  ADD COLUMN "providerActivityKey" TEXT,
  ADD COLUMN "sourcePurgedAt" TIMESTAMP(3);

ALTER TABLE "ProviderActivityTombstone"
  ALTER COLUMN "providerActivityId" DROP NOT NULL,
  ADD COLUMN "providerActivityKey" TEXT;

CREATE UNIQUE INDEX "SportConnection_providerAthleteKey_key" ON "SportConnection"("providerAthleteKey");
CREATE UNIQUE INDEX "Activity_providerActivityKey_key" ON "Activity"("providerActivityKey");
CREATE UNIQUE INDEX "ProviderActivityTombstone_providerActivityKey_key" ON "ProviderActivityTombstone"("providerActivityKey");
