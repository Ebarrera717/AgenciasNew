-- ============================================================================
-- KOREX / AGENCIASNEW - LIMPIADOR DE MOVIMIENTOS PARA PASO A PRODUCCION
-- Motor: Microsoft SQL Server (Ejecutar directamente en SSMS / sqlcmd)
-- NOTA: Vacia unicamente movimientos operativos (Cotizaciones, Facturas,
--       Pre-Cotizaciones, Reservas GDS, Comisiones operativas y Logs).
--       NO modifica Maestros, Parametros, Usuarios, Roles ni Configuraciones.
-- ============================================================================

SET NOCOUNT ON;
SET XACT_ABORT ON;

BEGIN TRY
    BEGIN TRANSACTION;

    DECLARE @tables TABLE (id INT IDENTITY(1,1), tableName NVARCHAR(128));

    -- Orden respetando dependencias de llaves foraneas
    INSERT INTO @tables (tableName) VALUES
    ('QuotationProductTax'), ('QuotationProductVariable'), ('QuotationProductPassenger'),
    ('QuotationProductPayment'), ('QuotationCombo'), ('QuotationInvoice'),
    ('QuotationStateHistory'), ('QuotationPrintCustomization'), ('QuotationManualService'),
    ('QuotationProduct'), ('Quotation'),
    ('PreQuotationStateHistory'), ('PreQuotation'),
    ('InvoicesProductTax'), ('InvoicesProductVariable'), ('InvoicesProductPasenger'),
    ('InvoicesProductPayment'), ('InvoicesProductCombo'), ('InvoicesProductItinerary'),
    ('InvoicesProduct'), ('Invoices'), ('Invoice'),
    ('BookingProductGDS'), ('BookingProductItineraryGDS'), ('BookingProductPassangerGDS'),
    ('BookingProductTaxGDS'), ('BookingProductVariableGDS'), ('BookingProductFEEGDS'),
    ('BookingProductPaymentGDS'), ('BookingsGDSInvoiceAuto'), ('BookingGDSInvoiceAutoLog'),
    ('BranchGDSInvoiceAuto'), ('BookingsGDS_log'), ('BookingGDS'),
    ('CommissionPayment'), ('CommissionAuditLog'), ('CommissionEmailLog'),
    ('CommissionOperation'), ('CommissionLiquidation'),
    ('SystemLog'), ('TraceabilityLog'), ('ExecutionPreset'), ('ExecutionProcedure'),
    ('Attachment'), ('EquivalenciasInterfaces_Log');

    DECLARE @tbl NVARCHAR(128);
    DECLARE @sqlCmd NVARCHAR(MAX);
    DECLARE @cleanedCount INT = 0;

    IF OBJECT_ID(N'dbo.Quotation', N'U') IS NOT NULL
        EXEC sp_executesql N'DISABLE TRIGGER ALL ON dbo.[Quotation];';

    DECLARE curTbl CURSOR LOCAL FAST_FORWARD FOR
        SELECT tableName FROM @tables ORDER BY id ASC;

    OPEN curTbl;
    FETCH NEXT FROM curTbl INTO @tbl;
    WHILE @@FETCH_STATUS = 0
    BEGIN
        IF OBJECT_ID(N'dbo.' + @tbl, N'U') IS NOT NULL
        BEGIN
            SET @sqlCmd = N'DELETE FROM dbo.[' + @tbl + N'];';
            EXEC sp_executesql @sqlCmd;

            IF OBJECTPROPERTY(OBJECT_ID(N'dbo.' + @tbl), 'TableHasIdentity') = 1
            BEGIN
                BEGIN TRY
                    SET @sqlCmd = N'DBCC CHECKIDENT (''dbo.[' + @tbl + N']'', RESEED, 0) WITH NO_INFOMSGS;';
                    EXEC sp_executesql @sqlCmd;
                END TRY
                BEGIN CATCH
                END CATCH;
            END;

            SET @cleanedCount = @cleanedCount + 1;
        END;
        FETCH NEXT FROM curTbl INTO @tbl;
    END;
    CLOSE curTbl;
    DEALLOCATE curTbl;

    IF OBJECT_ID(N'dbo.Quotation', N'U') IS NOT NULL
        EXEC sp_executesql N'ENABLE TRIGGER ALL ON dbo.[Quotation];';

    IF OBJECT_ID(N'dbo.TransactionConsecutive', N'U') IS NOT NULL
    BEGIN
        UPDATE dbo.[TransactionConsecutive]
        SET [currentNumber] = COALESCE([initialNumber], 1);
    END;

    COMMIT TRANSACTION;
    PRINT N'SUCCESS: ' + CAST(@cleanedCount AS NVARCHAR(10)) + N' tablas de movimientos limpiadas y consecutivos reiniciados en SQL Server.';
END TRY
BEGIN CATCH
    IF OBJECT_ID(N'dbo.Quotation', N'U') IS NOT NULL
    BEGIN
        BEGIN TRY EXEC sp_executesql N'ENABLE TRIGGER ALL ON dbo.[Quotation];'; END TRY BEGIN CATCH END CATCH;
    END;
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    DECLARE @ErrMsg NVARCHAR(4000) = ERROR_MESSAGE();
    RAISERROR(N'ERROR limpiando movimientos: %s', 16, 1, @ErrMsg);
END CATCH;
GO
