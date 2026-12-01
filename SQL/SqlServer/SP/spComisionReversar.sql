IF OBJECT_ID('dbo.spComisionReversar', 'P') IS NOT NULL DROP PROCEDURE dbo.spComisionReversar;
GO

CREATE PROCEDURE dbo.spComisionReversar
    @p_user_id INT,
    @p_authorized_by INT,
    @p_liquidation_id INT,
    @p_reason NVARCHAR(MAX),
    @p_reversal_id INT = NULL OUTPUT,
    @p_reversal_number NVARCHAR(100) = NULL OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    IF @p_user_id IS NULL OR @p_user_id <= 0 OR @p_authorized_by IS NULL OR @p_authorized_by <= 0
    BEGIN
        RAISERROR('AUDITORÍA ESTRICTA: Se requiere usuario ejecutor y autorizador válidos.', 16, 1);
        RETURN;
    END;

    IF @p_reason IS NULL OR LEN(LTRIM(RTRIM(@p_reason))) < 5
    BEGIN
        RAISERROR('VALIDACIÓN: El motivo de reversión es obligatorio (mínimo 5 caracteres).', 16, 1);
        RETURN;
    END;

    BEGIN TRANSACTION;
    DECLARE @status NVARCHAR(30), @liqNum NVARCHAR(100), @totalPaid FLOAT;
    SELECT @status = status, @liqNum = liquidationNumber, @totalPaid = ISNULL(totalPaid, 0)
    FROM dbo.[CommissionLiquidation] WITH (UPDLOCK)
    WHERE id = @p_liquidation_id;

    IF @liqNum IS NULL
    BEGIN
        ROLLBACK TRANSACTION;
        RAISERROR('ERROR: Liquidación no encontrada.', 16, 1);
        RETURN;
    END;

    IF @status <> 'ACTIVA'
    BEGIN
        ROLLBACK TRANSACTION;
        RAISERROR('ERROR: La liquidación no está ACTIVA.', 16, 1);
        RETURN;
    END;

    IF @totalPaid > 0
    BEGIN
        ROLLBACK TRANSACTION;
        RAISERROR('BLOQUEO: La liquidación tiene pagos registrados y no puede reversarse.', 16, 1);
        RETURN;
    END;

    DECLARE @seq INT = 1;
    SELECT @seq = ISNULL(MAX(id), 0) + 1 FROM dbo.[CommissionReversal];
    SET @p_reversal_number = 'REV-' + FORMAT(GETDATE(), 'yyyyMMdd') + '-' + RIGHT('00000' + CAST(@seq AS VARCHAR(10)), 5);

    INSERT INTO dbo.[CommissionReversal] (reversalNumber, liquidationId, reason, authorizedBy, createdBy, createdAt)
    VALUES (@p_reversal_number, @p_liquidation_id, @p_reason, @p_authorized_by, @p_user_id, GETDATE());
    SET @p_reversal_id = SCOPE_IDENTITY();

    UPDATE dbo.[CommissionLiquidation]
    SET status = 'REVERSADA', reversalId = @p_reversal_id, updatedAt = GETDATE()
    WHERE id = @p_liquidation_id;

    UPDATE op
    SET liquidationStatus = 'REVERSADA', paymentStatus = 'NO_APLICA', updatedAt = GETDATE()
    FROM dbo.[CommissionOperation] op
    INNER JOIN dbo.[CommissionLiquidationDetail] det ON det.operationId = op.id
    WHERE det.liquidationId = @p_liquidation_id;

    INSERT INTO dbo.[CommissionAuditLog] (userId, operation, entityType, entityId, newValues, reason, createdAt)
    VALUES (@p_user_id, 'REVERSION_LIQUIDACION', 'CommissionLiquidation', @liqNum, CONCAT('{"reversalNumber":"', @p_reversal_number, '"}'), @p_reason, GETDATE());

    COMMIT TRANSACTION;
    SELECT @p_reversal_id AS reversalId, @p_reversal_number AS reversalNumber;
END;
GO
