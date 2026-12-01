IF OBJECT_ID('dbo.spComisionAjustar', 'P') IS NOT NULL DROP PROCEDURE dbo.spComisionAjustar;
GO

CREATE PROCEDURE dbo.spComisionAjustar
    @p_user_id INT,
    @p_liquidation_detail_id INT,
    @p_new_percent FLOAT,
    @p_new_amount FLOAT,
    @p_reason NVARCHAR(MAX)
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    IF @p_user_id IS NULL OR @p_user_id <= 0 BEGIN RAISERROR('AUDITORÍA ESTRICTA: Usuario inválido.', 16, 1); RETURN; END;
    IF @p_reason IS NULL OR LEN(LTRIM(RTRIM(@p_reason))) < 5 BEGIN RAISERROR('VALIDACIÓN: Motivo obligatorio.', 16, 1); RETURN; END;

    BEGIN TRANSACTION;
    DECLARE @liqId INT, @opId INT, @oldPct FLOAT, @oldAmt FLOAT, @status NVARCHAR(30), @paid FLOAT;
    SELECT @liqId = liquidationId, @opId = operationId, @oldPct = appliedPercent, @oldAmt = commissionAmount
    FROM dbo.[CommissionLiquidationDetail] WITH (UPDLOCK)
    WHERE id = @p_liquidation_detail_id;

    IF @liqId IS NULL BEGIN ROLLBACK TRANSACTION; RAISERROR('ERROR: Detalle no encontrado.', 16, 1); RETURN; END;

    SELECT @status = status, @paid = ISNULL(totalPaid, 0) FROM dbo.[CommissionLiquidation] WITH (UPDLOCK) WHERE id = @liqId;
    IF @status <> 'ACTIVA' OR @paid > 0
    BEGIN
        ROLLBACK TRANSACTION;
        RAISERROR('BLOQUEO: La liquidación no admite ajustes directos porque está reversada o tiene pagos.', 16, 1);
        RETURN;
    END;

    INSERT INTO dbo.[CommissionLiquidationAdjustment] (liquidationId, liquidationDetailId, previousPercent, newPercent, previousAmount, newAmount, reason, userId, createdAt)
    VALUES (@liqId, @p_liquidation_detail_id, @oldPct, @p_new_percent, @oldAmt, @p_new_amount, @p_reason, @p_user_id, GETDATE());

    UPDATE dbo.[CommissionLiquidationDetail]
    SET originalPercent = ISNULL(originalPercent, appliedPercent),
        originalAmount = ISNULL(originalAmount, commissionAmount),
        appliedPercent = @p_new_percent,
        commissionAmount = @p_new_amount,
        adjustmentReason = @p_reason,
        adjustedBy = @p_user_id,
        adjustedAt = GETDATE()
    WHERE id = @p_liquidation_detail_id;

    UPDATE dbo.[CommissionOperation]
    SET appliedPercent = @p_new_percent, commissionAmount = @p_new_amount, updatedAt = GETDATE()
    WHERE id = @opId;

    DECLARE @newTotal FLOAT;
    SELECT @newTotal = ISNULL(SUM(commissionAmount), 0) FROM dbo.[CommissionLiquidationDetail] WHERE liquidationId = @liqId;

    UPDATE dbo.[CommissionLiquidation]
    SET totalCommission = @newTotal,
        pendingPayment = CASE WHEN (@newTotal - ISNULL(totalPaid, 0)) < 0 THEN 0 ELSE (@newTotal - ISNULL(totalPaid, 0)) END,
        isZeroLiquidation = CASE WHEN @newTotal <= 0 THEN 1 ELSE 0 END,
        updatedAt = GETDATE()
    WHERE id = @liqId;

    INSERT INTO dbo.[CommissionAuditLog] (userId, operation, entityType, entityId, newValues, reason, createdAt)
    VALUES (@p_user_id, 'AJUSTE_LIQUIDACION', 'CommissionLiquidationDetail', CAST(@p_liquidation_detail_id AS NVARCHAR(50)), CONCAT('{"newAmount":', @p_new_amount, '}'), @p_reason, GETDATE());

    COMMIT TRANSACTION;
END;
GO
