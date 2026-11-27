ALTER TABLE "Offer"
  ADD COLUMN IF NOT EXISTS "allowedOrderTypes" "OrderType"[] DEFAULT ARRAY['DELIVERY','TAKEAWAY','DINE_IN']::"OrderType"[];

UPDATE "Offer" SET "allowedOrderTypes" = ARRAY['DELIVERY','TAKEAWAY','DINE_IN']::"OrderType"[]
WHERE "allowedOrderTypes" IS NULL OR array_length("allowedOrderTypes",1) IS NULL;
