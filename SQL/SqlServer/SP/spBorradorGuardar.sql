-- ============================================================================

-- ============================================================================
-- SPs DE GESTIÓN DE BORRADORES Y RECUPERACIÓN DE SESIÓN (SQL SERVER)
-- ============================================================================

-- 2.43. spBorradorGuardar
IF OBJECT_ID('dbo.spBorradorGuardar', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spBorradorGuardar;
GO

CREATE PROCEDURE dbo.spBorradorGuardar
    @p_user_id INT,
    @p_module NVARCHAR(50),
    @p_context_key NVARCHAR(100),
    @p_payload NVARCHAR(MAX),
    @p_base_updated_at DATETIME = NULL,
    @p_mensaje_resultado NVARCHAR(MAX) = NULL OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        IF @p_user_id IS NULL OR @p_user_id <= 0 OR NOT EXISTS (SELECT 1 FROM dbo.[User] WHERE id = @p_user_id)
        BEGIN
            SET @p_mensaje_resultado = N'ERROR: No se pudo identificar el usuario para guardar el borrador.';
            SELECT @p_mensaje_resultado AS p_mensaje_resultado;
            RETURN;
        END;

        DECLARE @cleanModule NVARCHAR(50) = LOWER(LTRIM(RTRIM(ISNULL(@p_module, ''))));
        DECLARE @cleanKey NVARCHAR(100) = LTRIM(RTRIM(ISNULL(@p_context_key, 'new')));

        IF @cleanModule = ''
        BEGIN
            SET @p_mensaje_resultado = N'ERROR: El módulo es obligatorio para guardar el borrador.';
            SELECT @p_mensaje_resultado AS p_mensaje_resultado;
            RETURN;
        END;

        IF @p_payload IS NULL
        BEGIN
            SET @p_mensaje_resultado = N'ERROR: El contenido del borrador es inválido o nulo.';
            SELECT @p_mensaje_resultado AS p_mensaje_resultado;
            RETURN;
        END;

        IF EXISTS (SELECT 1 FROM dbo.[DraftWork] WHERE userId = @p_user_id AND module = @cleanModule AND contextKey = @cleanKey)
        BEGIN
            UPDATE dbo.[DraftWork]
            SET payload = @p_payload,
                version = version + 1,
                baseUpdatedAt = ISNULL(@p_base_updated_at, baseUpdatedAt),
                updatedAt = GETDATE()
            WHERE userId = @p_user_id AND module = @cleanModule AND contextKey = @cleanKey;
        END
        ELSE
        BEGIN
            INSERT INTO dbo.[DraftWork] (userId, module, contextKey, payload, version, baseUpdatedAt, createdAt, updatedAt)
            VALUES (@p_user_id, @cleanModule, @cleanKey, @p_payload, 1, @p_base_updated_at, GETDATE(), GETDATE());
        END;

        SET @p_mensaje_resultado = N'SUCCESS: Borrador guardado correctamente.';
        SELECT @p_mensaje_resultado AS p_mensaje_resultado;
    END TRY
    BEGIN CATCH
        SET @p_mensaje_resultado = CONCAT(N'ERROR: ', ERROR_MESSAGE());
        SELECT @p_mensaje_resultado AS p_mensaje_resultado;
    END CATCH;
END;
GO
