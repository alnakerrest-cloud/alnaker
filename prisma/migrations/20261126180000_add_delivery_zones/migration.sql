-- Delivery zones catalog and branch-specific configuration
CREATE TABLE "DeliveryZone" (
    "id" TEXT NOT NULL,
    "nameAr" TEXT NOT NULL,
    "nameEn" TEXT,
    "descriptionAr" TEXT,
    "descriptionEn" TEXT,
    "cityAr" TEXT,
    "cityEn" TEXT,
    "aliases" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DeliveryZone_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "BranchDeliveryZone" (
    "id" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "deliveryZoneId" TEXT NOT NULL,
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "deliveryFee" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "minimumOrderAmount" DECIMAL(10,2),
    "estimatedDeliveryMinutes" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BranchDeliveryZone_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "Order" ADD COLUMN "deliveryZoneId" TEXT;
ALTER TABLE "Order" ADD COLUMN "deliveryZoneNameAr" TEXT;
ALTER TABLE "Order" ADD COLUMN "deliveryZoneNameEn" TEXT;
ALTER TABLE "Order" ADD COLUMN "deliveryMinimumOrder" DECIMAL(10,2);
ALTER TABLE "Order" ADD COLUMN "estimatedDeliveryMinutes" INTEGER;

CREATE INDEX "DeliveryZone_isActive_sortOrder_idx" ON "DeliveryZone"("isActive", "sortOrder");
CREATE UNIQUE INDEX "BranchDeliveryZone_branchId_deliveryZoneId_key" ON "BranchDeliveryZone"("branchId", "deliveryZoneId");
CREATE INDEX "BranchDeliveryZone_branchId_isEnabled_idx" ON "BranchDeliveryZone"("branchId", "isEnabled");
CREATE INDEX "BranchDeliveryZone_deliveryZoneId_idx" ON "BranchDeliveryZone"("deliveryZoneId");
CREATE INDEX "Order_deliveryZoneId_idx" ON "Order"("deliveryZoneId");

ALTER TABLE "BranchDeliveryZone" ADD CONSTRAINT "BranchDeliveryZone_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "BranchDeliveryZone" ADD CONSTRAINT "BranchDeliveryZone_deliveryZoneId_fkey" FOREIGN KEY ("deliveryZoneId") REFERENCES "DeliveryZone"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Order" ADD CONSTRAINT "Order_deliveryZoneId_fkey" FOREIGN KEY ("deliveryZoneId") REFERENCES "DeliveryZone"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Customer saved address delivery zone selection (explicit, nullable for legacy addresses)
CREATE TABLE IF NOT EXISTS "CustomerAddress" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "label" TEXT NOT NULL DEFAULT 'المنزل',
    "city" TEXT,
    "area" TEXT,
    "street" TEXT NOT NULL,
    "building" TEXT,
    "floor" TEXT,
    "apartment" TEXT,
    "notes" TEXT,
    "deliveryZoneId" TEXT,
    "deliveryZoneNameAr" TEXT,
    "deliveryZoneNameEn" TEXT,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CustomerAddress_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "CustomerAddress" ADD COLUMN IF NOT EXISTS "deliveryZoneId" TEXT;
ALTER TABLE "CustomerAddress" ADD COLUMN IF NOT EXISTS "deliveryZoneNameAr" TEXT;
ALTER TABLE "CustomerAddress" ADD COLUMN IF NOT EXISTS "deliveryZoneNameEn" TEXT;
CREATE INDEX IF NOT EXISTS "CustomerAddress_customerId_idx" ON "CustomerAddress"("customerId");
CREATE INDEX IF NOT EXISTS "CustomerAddress_deliveryZoneId_idx" ON "CustomerAddress"("deliveryZoneId");
DO $$
BEGIN
  ALTER TABLE "CustomerAddress" ADD CONSTRAINT "CustomerAddress_deliveryZoneId_fkey" FOREIGN KEY ("deliveryZoneId") REFERENCES "DeliveryZone"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
