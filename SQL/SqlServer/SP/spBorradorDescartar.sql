-- 2.44. spBorradorDescartar
IF OBJECT_ID('dbo.spBorradorDescartar', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spBorradorDescartar;
GO

CREATE PROCEDURE dbo.spBorradorDescartar
    @p_user_id INT,
    @p_module NVARCHAR(50),
    @p_context_key NVARCHAR(100),
    @p_mensaje_resultado NVARCHAR(MAX) = NULL OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        IF @p_user_id IS NULL OR @p_user_id <= 0
        BEGIN
            SET @p_mensaje_resultado = N'ERROR: Usuario inválido.';
            SELECT @p_mensaje_resultado AS p_mensaje_resultado;
            RETURN;
        END;

        DECLARE @cleanModule NVARCHAR(50) = LOWER(LTRIM(RTRIM(ISNULL(@p_module, ''))));
        DECLARE @cleanKey NVARCHAR(100) = LTRIM(RTRIM(ISNULL(@p_context_key, 'new')));

        DELETE FROM dbo.[DraftWork]
        WHERE userId = @p_user_id AND module = @cleanModule AND contextKey = @cleanKey;

        SET @p_mensaje_resultado = N'SUCCESS: Borrador descartado correctamente.';
        SELECT @p_mensaje_resultado AS p_mensaje_resultado;
    END TRY
    BEGIN CATCH
        SET @p_mensaje_resultado = CONCAT(N'ERROR: ', ERROR_MESSAGE());
        SELECT @p_mensaje_resultado AS p_mensaje_resultado;
    END CATCH;
END;
GO
