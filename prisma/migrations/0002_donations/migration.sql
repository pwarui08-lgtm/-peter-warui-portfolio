CREATE TYPE "DonationStatus" AS ENUM ('PENDING', 'SUCCESS', 'FAILED', 'ABANDONED');

CREATE TABLE "Donation" (
  "id" TEXT NOT NULL,
  "fullName" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "amountMinor" INTEGER NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'KES',
  "reference" TEXT NOT NULL,
  "paystackTransactionId" TEXT,
  "channel" TEXT,
  "status" "DonationStatus" NOT NULL DEFAULT 'PENDING',
  "anonymous" BOOLEAN NOT NULL DEFAULT false,
  "message" TEXT,
  "transactionDate" TIMESTAMP(3),
  "verifiedAt" TIMESTAMP(3),
  "paystackStatus" TEXT,
  "gatewayResponse" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Donation_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Donation_amountMinor_check" CHECK ("amountMinor" >= 5000 AND "amountMinor" <= 100000000)
);

CREATE UNIQUE INDEX "Donation_reference_key" ON "Donation"("reference");
CREATE UNIQUE INDEX "Donation_paystackTransactionId_key" ON "Donation"("paystackTransactionId");
CREATE INDEX "Donation_status_createdAt_idx" ON "Donation"("status", "createdAt");
CREATE INDEX "Donation_email_idx" ON "Donation"("email");
CREATE INDEX "Donation_createdAt_idx" ON "Donation"("createdAt");
