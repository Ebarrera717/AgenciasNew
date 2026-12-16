-- Reservas GDS para facturación
ALTER TABLE public."BookingProductGDS" ADD COLUMN IF NOT EXISTS "invoiceId" INT;
ALTER TABLE public."BookingProductGDS" ADD COLUMN IF NOT EXISTS "invoiceProductId" INT;
ALTER TABLE public."BookingProductGDS" ADD COLUMN IF NOT EXISTS "billedBy" INT;
ALTER TABLE public."BookingProductGDS" ADD COLUMN IF NOT EXISTS "billingHash" VARCHAR(64);
