-- 2.40.1. spCotizacionAnular
IF OBJECT_ID('dbo.spCotizacionAnular', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spCotizacionAnular;
GO

CREATE PROCEDURE dbo.spCotizacionAnular
    @p_quotation_id INT,
    @p_motivo NVARCHAR(MAX),
    @p_acting_user_id INT = NULL,
    @p_mensaje_resultado NVARCHAR(MAX) = NULL OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    BEGIN TRY
        IF @p_acting_user_id IS NULL OR @p_acting_user_id <= 0 OR NOT EXISTS (SELECT 1 FROM dbo.[User] WHERE id = @p_acting_user_id)
        BEGIN
            SET @p_mensaje_resultado = N'ERROR: No se pudo identificar el usuario que ejecuta la anulación. Por favor inicie sesión nuevamente.';
            SELECT @p_mensaje_resultado AS p_mensaje_resultado;
            RETURN;
        END;

        IF @p_motivo IS NULL OR LTRIM(RTRIM(@p_motivo)) = ''
        BEGIN
            SET @p_mensaje_resultado = N'ERROR: Debe proporcionar obligatoriamente un motivo de anulación.';
            SELECT @p_mensaje_resultado AS p_mensaje_resultado;
            RETURN;
        END;

        IF LEN(LTRIM(RTRIM(@p_motivo))) < 5
        BEGIN
            SET @p_mensaje_resultado = N'ERROR: El motivo de anulación debe contener al menos 5 caracteres descriptivos.';
            SELECT @p_mensaje_resultado AS p_mensaje_resultado;
            RETURN;
        END;

        IF NOT EXISTS (SELECT 1 FROM dbo.[Quotation] WHERE id = @p_quotation_id)
        BEGIN
            SET @p_mensaje_resultado = CONCAT(N'ERROR: Cotización no encontrada con ID ', @p_quotation_id);
            SELECT @p_mensaje_resultado AS p_mensaje_resultado;
            RETURN;
        END;

        DECLARE @currentState NVARCHAR(50), @internalNumber NVARCHAR(100), @zeusInvoice NVARCHAR(100);
        SELECT @currentState = [state], @internalNumber = internalNumber, @zeusInvoice = zeusInvoiceNumber
        FROM dbo.[Quotation]
        WHERE id = @p_quotation_id;

        IF UPPER(LTRIM(RTRIM(ISNULL(@currentState, '')))) = 'ANULADA'
        BEGIN
            SET @p_mensaje_resultado = CONCAT(N'ERROR: La cotización ', @internalNumber, N' ya se encuentra en estado Anulada.');
            SELECT @p_mensaje_resultado AS p_mensaje_resultado;
            RETURN;
        END;

        IF @zeusInvoice IS NOT NULL AND LTRIM(RTRIM(@zeusInvoice)) <> ''
        BEGIN
            SET @p_mensaje_resultado = CONCAT(N'ERROR: No se puede anular la cotización ', @internalNumber, N' porque tiene factura emitida en Zeus ERP (', @zeusInvoice, N'). Debe tramitar la anulación de la factura primero.');
            SELECT @p_mensaje_resultado AS p_mensaje_resultado;
            RETURN;
        END;

        IF UPPER(LTRIM(RTRIM(ISNULL(@currentState, '')))) IN ('FACTURADO', 'FACTURADA')
        BEGIN
            SET @p_mensaje_resultado = CONCAT(N'ERROR: No se puede anular la cotización ', @internalNumber, N' porque se encuentra en estado Facturado. Debe tramitar primero la anulación de la factura correspondiente.');
            SELECT @p_mensaje_resultado AS p_mensaje_resultado;
            RETURN;
        END;

        BEGIN TRANSACTION;

        UPDATE dbo.[Quotation]
        SET [state] = N'Anulada',
            [stateDescription] = LTRIM(RTRIM(@p_motivo)),
            [stateUpdatedAt] = GETDATE()
        WHERE id = @p_quotation_id;

        INSERT INTO dbo.[QuotationStateHistory] (quotationId, [state], previousState, reason, [description], createdAt, userId)
        VALUES (@p_quotation_id, N'Anulada', ISNULL(@currentState, N'Nuevo'), LTRIM(RTRIM(@p_motivo)), CONCAT(N'ANULACIÓN: ', LTRIM(RTRIM(@p_motivo))), GETDATE(), @p_acting_user_id);

        COMMIT TRANSACTION;

        SET @p_mensaje_resultado = CONCAT(N'SUCCESS: Cotización ', @internalNumber, N' anulada correctamente.');
        SELECT @p_mensaje_resultado AS p_mensaje_resultado;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        SET @p_mensaje_resultado = CONCAT(N'ERROR: ', ERROR_MESSAGE());
        SELECT @p_mensaje_resultado AS p_mensaje_resultado;
    END CATCH;
END;
GO
