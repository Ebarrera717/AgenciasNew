-- ============================================================================
-- KOREX / AGENCIASNEW - LIMPIADOR DE MOVIMIENTOS PARA PASO A PRODUCCION
-- Motor: PostgreSQL (Ejecutar directamente en pgAdmin / psql)
-- NOTA: Vacia unicamente movimientos operativos (Cotizaciones, Facturas,
--       Pre-Cotizaciones, Reservas GDS, Comisiones operativas y Logs).
--       NO modifica Maestros, Parametros, Usuarios, Roles ni Configuraciones.
-- ============================================================================

DO $$
DECLARE
    v_tbl TEXT;
    v_seq TEXT;
    v_cleaned_count INT := 0;
    v_tables TEXT[] := ARRAY[
        'QuotationProductTax', 'QuotationProductVariable', 'QuotationProductPassenger',
        'QuotationProductPayment', 'QuotationCombo', 'QuotationInvoice',
        'QuotationStateHistory', 'QuotationPrintCustomization', 'QuotationManualService',
        'QuotationProduct', 'Quotation',
        'PreQuotationStateHistory', 'PreQuotation',
        'InvoicesProductTax', 'InvoicesProductVariable', 'InvoicesProductPasenger',
        'InvoicesProductPayment', 'InvoicesProductCombo', 'InvoicesProductItinerary',
        'InvoicesProduct', 'Invoices', 'Invoice',
        'BookingProductGDS', 'BookingProductItineraryGDS', 'BookingProductPassangerGDS',
        'BookingProductTaxGDS', 'BookingProductVariableGDS', 'BookingProductFEEGDS',
        'BookingProductPaymentGDS', 'BookingsGDSInvoiceAuto', 'BookingGDSInvoiceAutoLog',
        'BranchGDSInvoiceAuto', 'BookingsGDS_log', 'BookingGDS',
        'CommissionPayment', 'CommissionAuditLog', 'CommissionEmailLog',
        'CommissionOperation', 'CommissionLiquidation',
        'SystemLog', 'TraceabilityLog', 'ExecutionPreset', 'ExecutionProcedure',
        'Attachment', 'EquivalenciasInterfaces_Log'
    ];
BEGIN
    FOREACH v_tbl IN ARRAY v_tables
    LOOP
        IF EXISTS (
            SELECT 1
            FROM information_schema.tables
            WHERE table_schema = 'public' AND table_name = v_tbl
        ) THEN
            EXECUTE 'TRUNCATE TABLE public."' || v_tbl || '" RESTART IDENTITY CASCADE;';
            v_cleaned_count := v_cleaned_count + 1;
        END IF;
    END LOOP;

    -- Reiniciar consecutivos de transacciones a su valor inicial configurado
    IF EXISTS (
        SELECT 1
        FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = 'TransactionConsecutive'
    ) THEN
        UPDATE public."TransactionConsecutive"
        SET "currentNumber" = COALESCE("initialNumber", 1);
    END IF;

    RAISE NOTICE 'SUCCESS: % tablas de movimientos limpiadas y consecutivos reiniciados en PostgreSQL.', v_cleaned_count;
END $$;
