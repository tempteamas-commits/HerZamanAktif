-- AlterTable
ALTER TABLE "Reward" ADD COLUMN     "imageKey" TEXT;

-- CreateTable
CREATE TABLE "ProviderActivityTombstone" (
    "id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerActivityId" TEXT NOT NULL,
    "deletedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProviderActivityTombstone_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ProviderActivityTombstone_provider_providerActivityId_key" ON "ProviderActivityTombstone"("provider", "providerActivityId");
