IF OBJECT_ID('dbo.spComisionLiquidar', 'P') IS NOT NULL DROP PROCEDURE dbo.spComisionLiquidar;
GO

CREATE PROCEDURE dbo.spComisionLiquidar
    @p_user_id INT,
    @p_source_system NVARCHAR(20),
    @p_seller_id INT = NULL,
    @p_seller_code NVARCHAR(50) = NULL,
    @p_seller_name NVARCHAR(200) = 'VENDEDOR',
    @p_period_type NVARCHAR(30) = 'MENSUAL',
    @p_period_start DATETIME,
    @p_period_end DATETIME,
    @p_period_label NVARCHAR(150),
    @p_operation_ids_csv NVARCHAR(MAX),
    @p_is_zero BIT = 0,
    @p_zero_reason NVARCHAR(MAX) = NULL,
    @p_observations NVARCHAR(MAX) = NULL,
    @p_parent_liquidation_id INT = NULL,
    @p_liquidation_id INT = NULL OUTPUT,
    @p_liquidation_number NVARCHAR(100) = NULL OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    IF @p_user_id IS NULL OR @p_user_id <= 0
    BEGIN
        RAISERROR('AUDITORÍA ESTRICTA: Se requiere un usuario autenticado válido para liquidar comisiones.', 16, 1);
        RETURN;
    END;

    IF @p_is_zero = 1 AND (@p_zero_reason IS NULL OR LEN(LTRIM(RTRIM(@p_zero_reason))) < 5)
    BEGIN
        RAISERROR('VALIDACIÓN: La liquidación en cero requiere un motivo obligatorio (mínimo 5 caracteres).', 16, 1);
        RETURN;
    END;

    DECLARE @op_ids TABLE (id INT);
    INSERT INTO @op_ids (id)
    SELECT DISTINCT TRY_CAST(LTRIM(RTRIM(value)) AS INT)
    FROM STRING_SPLIT(@p_operation_ids_csv, ',')
    WHERE TRY_CAST(LTRIM(RTRIM(value)) AS INT) IS NOT NULL;

    IF NOT EXISTS (SELECT 1 FROM @op_ids)
    BEGIN
        RAISERROR('VALIDACIÓN: Debe seleccionar al menos una operación para liquidar.', 16, 1);
        RETURN;
    END;

    DECLARE @global_policy NVARCHAR(30) = 'ONLY_PAID';
    SELECT TOP 1 @global_policy = ISNULL(value, 'ONLY_PAID') FROM dbo.[SystemParameter] WHERE code = 'ComisionesPoliticaCartera';

    BEGIN TRANSACTION;

    IF EXISTS (
        SELECT 1 FROM dbo.[CommissionOperation] op
        INNER JOIN @op_ids ids ON op.id = ids.id
        WHERE op.liquidationStatus IN ('LIQUIDADA_VALOR', 'LIQUIDADA_CERO')
    )
    BEGIN
        ROLLBACK TRANSACTION;
        RAISERROR('BLOQUEO DE DUPLICIDAD: Una o más operaciones seleccionadas ya fueron liquidadas. Debe reversar la liquidación original antes de volver a liquidar.', 16, 1);
        RETURN;
    END;

    IF @p_is_zero = 0 AND EXISTS (
        SELECT 1 FROM dbo.[CommissionOperation] op
        INNER JOIN @op_ids ids ON op.id = ids.id
        LEFT JOIN dbo.[CommissionRule] cr ON cr.id = op.appliedRuleId
        WHERE ISNULL(cr.liquidationPolicy, @global_policy) = 'ONLY_PAID'
          AND op.portfolioStatus <> 'PAGADA'
    )
    BEGIN
        ROLLBACK TRANSACTION;
        RAISERROR('POLÍTICA DE CARTERA: Existen facturas En Cartera cuya regla vigente exige pago total antes de liquidar.', 16, 1);
        RETURN;
    END;

    DECLARE @total_fare FLOAT = 0, @total_comm FLOAT = 0, @seq INT = 1;
    SELECT
        @total_fare = ISNULL(SUM(ISNULL(op.fareAmount, 0)), 0),
        @total_comm = CASE WHEN @p_is_zero = 1 THEN 0 ELSE ISNULL(SUM(ISNULL(op.commissionAmount, 0)), 0) END
    FROM dbo.[CommissionOperation] op
    INNER JOIN @op_ids ids ON op.id = ids.id;

    SELECT @seq = ISNULL(MAX(id), 0) + 1 FROM dbo.[CommissionLiquidation];
    SET @p_liquidation_number = 'LIQ-' + FORMAT(GETDATE(), 'yyyyMMdd') + '-' + RIGHT('00000' + CAST(@seq AS VARCHAR(10)), 5);

    INSERT INTO dbo.[CommissionLiquidation] (
        liquidationNumber, sourceSystem, sellerId, sellerCode, sellerName,
        periodType, periodStart, periodEnd, periodLabel,
        status, isZeroLiquidation, zeroReason, observations,
        totalFare, totalCommission, totalPaid, pendingPayment, paymentStatus,
        parentLiquidationId, createdBy, createdAt, updatedAt
    ) VALUES (
        @p_liquidation_number, ISNULL(@p_source_system, 'ZEUS'), @p_seller_id, @p_seller_code, ISNULL(@p_seller_name, 'VENDEDOR'),
        ISNULL(@p_period_type, 'MENSUAL'), @p_period_start, @p_period_end, @p_period_label,
        'ACTIVA', @p_is_zero, @p_zero_reason, @p_observations,
        @total_fare, @total_comm, 0, @total_comm,
        CASE WHEN @p_is_zero = 1 OR @total_comm <= 0 THEN 'NO_APLICA' ELSE 'PENDIENTE' END,
        @p_parent_liquidation_id, @p_user_id, GETDATE(), GETDATE()
    );

    SET @p_liquidation_id = SCOPE_IDENTITY();

    INSERT INTO dbo.[CommissionLiquidationDetail] (
        liquidationId, operationId, invoiceNumber, ticketOrService, sellerCode,
        providerName, serviceCategory, fareAmount, appliedRuleId, appliedPercent, commissionAmount, createdAt
    )
    SELECT
        @p_liquidation_id, op.id, op.invoiceNumber, op.ticketOrService, op.sellerCode,
        op.providerName, op.serviceCategory, ISNULL(op.fareAmount, 0), op.appliedRuleId,
        CASE WHEN @p_is_zero = 1 THEN 0 ELSE ISNULL(op.appliedPercent, 0) END,
        CASE WHEN @p_is_zero = 1 THEN 0 ELSE ISNULL(op.commissionAmount, 0) END,
        GETDATE()
    FROM dbo.[CommissionOperation] op
    INNER JOIN @op_ids ids ON op.id = ids.id;

    UPDATE op
    SET liquidationStatus = CASE WHEN @p_is_zero = 1 THEN 'LIQUIDADA_CERO' ELSE 'LIQUIDADA_VALOR' END,
        liquidationPeriod = @p_period_label,
        paymentStatus = CASE WHEN @p_is_zero = 1 OR ISNULL(op.commissionAmount, 0) <= 0 THEN 'NO_APLICA' ELSE 'PENDIENTE' END,
        updatedAt = GETDATE()
    FROM dbo.[CommissionOperation] op
    INNER JOIN @op_ids ids ON op.id = ids.id;

    INSERT INTO dbo.[CommissionAuditLog] (userId, operation, entityType, entityId, newValues, reason, createdAt)
    VALUES (
        @p_user_id,
        CASE WHEN @p_is_zero = 1 THEN 'LIQUIDACION_CERO' ELSE 'LIQUIDACION_VALOR' END,
        'CommissionLiquidation',
        @p_liquidation_number,
        CONCAT('{"liquidationId":', @p_liquidation_id, ',"totalCommission":', @total_comm, '}'),
        @p_zero_reason,
        GETDATE()
    );

    COMMIT TRANSACTION;
    SELECT @p_liquidation_id AS liquidationId, @p_liquidation_number AS liquidationNumber, @total_comm AS totalCommission;
END;
GO
