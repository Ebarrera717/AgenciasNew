IF OBJECT_ID('dbo.spCotizacionObtener', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spCotizacionObtener;
GO

CREATE PROCEDURE dbo.spCotizacionObtener
    @p_id INT = NULL,
    @p_search NVARCHAR(250) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @targetId INT = @p_id;

    -- Si @p_id es provisto pero no coincide con la clave primaria id, intentar buscar por referencia
    IF @targetId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[Quotation] WHERE [id] = @targetId)
    BEGIN
        DECLARE @p_id_str NVARCHAR(100) = CAST(@p_id AS NVARCHAR(100));
        SELECT TOP 1 @targetId = [id]
        FROM dbo.[Quotation]
        WHERE [internalNumber] = @p_id_str
           OR [reservationCode] = @p_id_str;
    END

    -- Si aún no tenemos un targetId válido y se pasó @p_search, resolver por la cadena de búsqueda
    IF @targetId IS NULL AND @p_search IS NOT NULL AND TRIM(@p_search) <> ''
    BEGIN
        DECLARE @cleanSearch NVARCHAR(250) = TRIM(@p_search);
        SELECT TOP 1 @targetId = [id]
        FROM dbo.[Quotation]
        WHERE [internalNumber] = @cleanSearch
           OR [reservationCode] = @cleanSearch;

        -- Fallback si el parámetro de búsqueda era puramente entero
        IF @targetId IS NULL AND ISNUMERIC(@cleanSearch) = 1
        BEGIN
            SELECT TOP 1 @targetId = [id]
            FROM dbo.[Quotation]
            WHERE [id] = CAST(@cleanSearch AS INT);
        END
    END

    -- Fallback de resguardo
    IF @targetId IS NULL
    BEGIN
        SET @targetId = ISNULL(@p_id, 0);
    END

    SELECT 
        q.[id],
        q.[internalNumber],
        q.[date],
        q.[clientId],
        q.[currency],
        q.[exchangeRate],
        q.[branchId],
        q.[implantId],
        q.[sellerId],
        q.[ticketPrinterId],
        q.[commissionPercentage],
        q.[chargesAndTaxes],
        q.[totalAmount],
        q.[destination],
        q.[startDate],
        q.[endDate],
        q.[passengerFirstName],
        q.[passengerLastName],
        q.[passenger],
        q.[paxAdults],
        q.[paxChildren],
        q.[reservationCode],
        q.[copyFieldsToProducts],
        q.[manualDescription],
        q.[observations],
        ISNULL(q.[state], N'Nuevo') AS [state],
        q.[stateDescription],
        q.[stateUpdatedAt],
        (
            SELECT c.[id], c.[name], c.[document]
            FROM dbo.[Client] c
            WHERE c.[id] = q.[clientId]
            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
        ) AS [clientJson],
        (
            SELECT s.[id], s.[name], s.[code]
            FROM dbo.[Seller] s
            WHERE s.[id] = q.[sellerId]
            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
        ) AS [sellerJson],
        (
            SELECT b.[id], b.[name], b.[code]
            FROM dbo.[Branch] b
            WHERE b.[id] = q.[branchId]
            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
        ) AS [branchJson],
        (
            SELECT imp.[id], imp.[name], imp.[code], imp.[branchId]
            FROM dbo.[Implant] imp
            WHERE imp.[id] = q.[implantId]
            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
        ) AS [implantJson],
        (
            SELECT tp.[id], tp.[name], tp.[code]
            FROM dbo.[TicketPrinter] tp
            WHERE tp.[id] = q.[ticketPrinterId]
            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
        ) AS [ticketPrinterJson],
        (
            SELECT 
                qp.[id],
                qp.[productId],
                qp.[providerId],
                qp.[prestadoraId],
                qp.[quantity],
                qp.[price],
                qp.[cost],
                qp.[checkInDate],
                qp.[checkOutDate],
                qp.[nights],
                qp.[paxAdults],
                qp.[paxChildren],
                qp.[serviceType],
                qp.[destination],
                qp.[reservationCode],
                qp.[sellerCommission],
                qp.[ticketPrinterCommission],
                qp.[comboId],
                qp.[mainTaxId],
                qp.[inNationality],
                qp.[service],
                qp.[servicios],
                qp.[descripcion],
                qp.[passengerFirstName],
                qp.[passengerLastName],
                qp.[passenger],
                qp.[providerDueDate],
                qp.[providerInvoice],
                (
                    SELECT p.[id], p.[description], p.[code]
                    FROM dbo.[Product] p
                    WHERE p.[id] = qp.[productId]
                    FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
                ) AS [productJson],
                (
                    SELECT prov.[id], prov.[name], prov.[code]
                    FROM dbo.[Provider] prov
                    WHERE prov.[id] = qp.[providerId]
                    FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
                ) AS [providerJson],
                (
                    SELECT prest.[id], prest.[name], prest.[code]
                    FROM dbo.[Prestadora] prest
                    WHERE prest.[id] = qp.[prestadoraId]
                    FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
                ) AS [prestadoraJson],
                (
                    SELECT qpax.[id], qpax.[firstName], qpax.[lastName], qpax.[name], qpax.[document]
                    FROM dbo.[QuotationProductPassenger] qpax
                    WHERE qpax.[quotationProductId] = qp.[id]
                    FOR JSON PATH
                ) AS [passengersJson],
                (
                    SELECT qvar.[id], qvar.[masterVariableId], qvar.[value]
                    FROM dbo.[QuotationProductVariable] qvar
                    WHERE qvar.[quotationProductId] = qp.[id]
                    FOR JSON PATH
                ) AS [variablesJson],
                (
                    SELECT qpt.[id], qpt.[chargeAndTaxId], qpt.[explicitAmount] AS [amount], qpt.[explicitAmount], ct.[code] AS [taxCode], ct.[name] AS [taxName]
                    FROM dbo.[QuotationProductTax] qpt
                    LEFT JOIN dbo.[ChargeAndTax] ct ON qpt.[chargeAndTaxId] = ct.[id]
                    WHERE qpt.[quotationProductId] = qp.[id]
                    FOR JSON PATH
                ) AS [appliedTaxesJson],
                (
                    SELECT qpmt.[id], qpmt.[amount], qpmt.[paymentMethod], qpmt.[date], qpmt.[reference], qpmt.[creditCardId], qpmt.[cardNumber], qpmt.[authorizationCode], qpmt.[voucher], qpmt.[expirationDate]
                    FROM dbo.[QuotationProductPayment] qpmt
                    WHERE qpmt.[quotationProductId] = qp.[id]
                    FOR JSON PATH
                ) AS [paymentsJson]
            FROM dbo.[QuotationProduct] qp
            WHERE qp.[quotationId] = q.[id]
            FOR JSON PATH
        ) AS [productsJson],
        (
            SELECT qc.[comboId] AS [id], qc.[comboId], cmb.[name]
            FROM dbo.[QuotationCombo] qc
            LEFT JOIN dbo.[Combo] cmb ON qc.[comboId] = cmb.[id]
            WHERE qc.[quotationId] = q.[id]
            FOR JSON PATH
        ) AS [combosJson],
        (
            SELECT ms.[id], ms.[serviceName] AS [name], ms.[serviceName], ms.[salePrice] AS [amount], ms.[salePrice], ms.[cost], ms.[utility], ms.[providerName]
            FROM dbo.[QuotationManualService] ms
            WHERE ms.[quotationId] = q.[id]
            FOR JSON PATH
        ) AS [manualServicesJson],
        COALESCE(
            (
                SELECT sh.[id], sh.[quotationId], sh.[state], sh.[description], sh.[userId], COALESCE(u.[name], 'Sistema') AS [userName], sh.[createdAt], sh.[metadata]
                FROM dbo.[QuotationStateHistory] sh
                LEFT JOIN dbo.[User] u ON sh.[userId] = u.[id]
                WHERE sh.[quotationId] = q.[id]
                ORDER BY sh.[createdAt] DESC, sh.[id] DESC
                FOR JSON PATH
            ),
            (
                SELECT 
                    q.[id] AS [id],
                    q.[id] AS [quotationId],
                    COALESCE(q.[state], 'NUEVO') AS [state],
                    COALESCE(q.[stateDescription], 'Creación de cotización') AS [description],
                    q.[userId],
                    COALESCE(u2.[name], 'Sistema') AS [userName],
                    COALESCE(q.[stateUpdatedAt], q.[date], GETDATE()) AS [createdAt],
                    NULL AS [metadata]
                FROM dbo.[Quotation] q2
                LEFT JOIN dbo.[User] u2 ON q2.[userId] = u2.[id]
                WHERE q2.[id] = q.[id]
                FOR JSON PATH
            )
        ) AS [stateHistoryJson]
    FROM dbo.[Quotation] q
    WHERE q.[id] = @targetId;
END;
GO
