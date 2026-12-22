-- KOREX: comprobantes de venta. Sin cambios en bases externas.
CREATE TABLE IF NOT EXISTS public."AccountingSetup" (
  id integer PRIMARY KEY CHECK (id=1), settings text NOT NULL, revision integer NOT NULL DEFAULT 1
);
INSERT INTO public."AccountingSetup"(id,settings) VALUES(1,'{"mode":"off"}') ON CONFLICT(id) DO NOTHING;
CREATE TABLE IF NOT EXISTS public."InvoicePosting" (
  "invoiceId" integer NOT NULL, kind varchar(12) NOT NULL DEFAULT 'SALE',
  phase varchar(20) NOT NULL DEFAULT 'PENDING', revision integer NOT NULL DEFAULT 1,
  settings text NOT NULL, corrections text, payload text, receipt text,
  "remoteKey" varchar(64) UNIQUE, note text, "updatedAt" timestamp NOT NULL DEFAULT (now() AT TIME ZONE 'UTC'),
  PRIMARY KEY ("invoiceId",kind)
);
CREATE TABLE IF NOT EXISTS public."PostingEvent" (
  id bigserial PRIMARY KEY, "invoiceId" integer, kind varchar(12), "userId" integer,
  phase varchar(20) NOT NULL, detail text, "createdAt" timestamp NOT NULL DEFAULT (now() AT TIME ZONE 'UTC')
);
CREATE OR REPLACE FUNCTION public."queueInvoicePosting"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NOT COALESCE(NEW."isExcelImport",false) THEN
    INSERT INTO public."InvoicePosting" ("invoiceId",settings)
    SELECT NEW.id,settings FROM public."AccountingSetup"
    WHERE id=1 AND settings::jsonb->>'mode' IN ('review','auto');
  END IF;
  RETURN NEW;
END $$;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname='queueInvoicePosting' AND tgrelid='public."Invoices"'::regclass) THEN
    CREATE TRIGGER "queueInvoicePosting" AFTER INSERT ON public."Invoices"
    FOR EACH ROW EXECUTE FUNCTION public."queueInvoicePosting"();
  END IF;
END $$;
