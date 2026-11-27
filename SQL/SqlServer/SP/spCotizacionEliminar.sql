-- 2.40. spCotizacionEliminar
IF OBJECT_ID('dbo.spCotizacionEliminar', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spCotizacionEliminar;
GO

CREATE PROCEDURE dbo.spCotizacionEliminar
    @p_id INT,
    @p_acting_user_id INT = NULL,
    @p_mensaje_resultado NVARCHAR(MAX) = NULL OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    IF @p_acting_user_id IS NULL OR @p_acting_user_id <= 0 OR NOT EXISTS (SELECT 1 FROM dbo.[User] WHERE id = @p_acting_user_id)
    BEGIN
        SET @p_mensaje_resultado = N'ERROR: No se pudo identificar el usuario que ejecuta la eliminación. Por favor inicie sesión nuevamente.';
        SELECT @p_mensaje_resultado AS p_mensaje_resultado;
        RETURN;
    END;

    -- REGLA 1 KOREX: CONSERVACIÓN PERMANENTE DE COTIZACIONES
    -- Una cotización generada y guardada nunca podrá eliminarse físicamente de la base de datos.
    SET @p_mensaje_resultado = N'ERROR: Operación no permitida. Las cotizaciones generadas y guardadas en Korex nunca pueden eliminarse físicamente de la base de datos. Utilice la función de Anulación.';
    SELECT @p_mensaje_resultado AS p_mensaje_resultado;
    RETURN;
END;
GO
