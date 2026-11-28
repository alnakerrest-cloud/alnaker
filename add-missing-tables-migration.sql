-- Migration: Add missing OrderStore and CustomerAddress tables
-- This migration adds tables that the application expects but were not created
-- as part of the initial legacy→test database migration.
--
-- IMPORTANT: The column sets below must match what lib/orders-store.ts and
-- lib/customer-hub-store.ts actually query/insert. The previous version of this
-- migration created incompatible columns (name/slug/deliveryFee on OrderStore;
-- customerPhone/landmark/detailsAr on CustomerAddress) which caused
-- `relation ... column does not exist` failures at checkout and address save.

-- ============================================================
-- OrderStore table
-- Authoritative order persistence store (used by lib/orders-store.ts).
-- Each row = one order; the full order record is stored as JSON in `data`.
-- ============================================================
CREATE TABLE IF NOT EXISTS "OrderStore" (
    "id" TEXT NOT NULL,
    "orderNumber" TEXT UNIQUE,
    "verificationToken" TEXT,
    "data" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrderStore_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "OrderStore_orderNumber_idx" ON "OrderStore" ("orderNumber");
CREATE INDEX IF NOT EXISTS "OrderStore_createdAt_idx" ON "OrderStore" ("createdAt" DESC);

-- ============================================================
-- CustomerAddress table
-- Stores customer delivery addresses (used by lib/customer-hub-store.ts).
-- ============================================================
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
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CustomerAddress_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "CustomerAddress_customerId_idx" ON "CustomerAddress" ("customerId");

-- ============================================================
-- Verification
-- ============================================================
-- SELECT table_name FROM information_schema.tables 
-- WHERE table_schema = 'public' AND table_name IN ('OrderStore', 'CustomerAddress');
-- SELECT COUNT(*) FROM "OrderStore";
-- SELECT COUNT(*) FROM "CustomerAddress";
