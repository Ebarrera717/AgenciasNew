IF OBJECT_ID('dbo.spComisionPagoRegistrar', 'P') IS NOT NULL DROP PROCEDURE dbo.spComisionPagoRegistrar;
GO

CREATE PROCEDURE dbo.spComisionPagoRegistrar
    @p_user_id INT,
    @p_liquidation_id INT,
    @p_payment_date DATETIME = NULL,
    @p_amount FLOAT,
    @p_payment_method NVARCHAR(100) = 'TRANSFERENCIA',
    @p_reference NVARCHAR(150) = NULL,
    @p_notes NVARCHAR(MAX) = NULL,
    @p_is_adjustment BIT = 0,
    @p_payment_id INT = NULL OUTPUT,
    @p_payment_number NVARCHAR(100) = NULL OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    IF @p_user_id IS NULL OR @p_user_id <= 0
    BEGIN
        RAISERROR('AUDITORÍA ESTRICTA: Se requiere un usuario autenticado válido.', 16, 1);
        RETURN;
    END;

    IF @p_amount IS NULL OR @p_amount <= 0
    BEGIN
        RAISERROR('VALIDACIÓN: El valor del pago debe ser mayor a cero.', 16, 1);
        RETURN;
    END;

    BEGIN TRANSACTION;
    DECLARE @status NVARCHAR(30), @isZero BIT, @sellerId INT, @sellerCode NVARCHAR(50), @totalComm FLOAT, @totalPaid FLOAT, @pending FLOAT;
    SELECT @status = status, @isZero = isZeroLiquidation, @sellerId = sellerId, @sellerCode = sellerCode,
           @totalComm = ISNULL(totalCommission, 0), @totalPaid = ISNULL(totalPaid, 0), @pending = ISNULL(pendingPayment, 0)
    FROM dbo.[CommissionLiquidation] WITH (UPDLOCK)
    WHERE id = @p_liquidation_id;

    IF @status IS NULL BEGIN ROLLBACK TRANSACTION; RAISERROR('ERROR: Liquidación no encontrada.', 16, 1); RETURN; END;
    IF @status <> 'ACTIVA' BEGIN ROLLBACK TRANSACTION; RAISERROR('ERROR: La liquidación no está ACTIVA.', 16, 1); RETURN; END;
    IF @isZero = 1 BEGIN ROLLBACK TRANSACTION; RAISERROR('ERROR: Una liquidación en cero no admite pagos.', 16, 1); RETURN; END;
    IF @p_is_adjustment = 0 AND @p_amount > (@pending + 0.01)
    BEGIN
        ROLLBACK TRANSACTION;
        RAISERROR('SOBREPAGO BLOQUEADO: El valor del pago supera el saldo pendiente.', 16, 1);
        RETURN;
    END;

    DECLARE @seq INT = 1;
    SELECT @seq = ISNULL(MAX(id), 0) + 1 FROM dbo.[CommissionPayment];
    SET @p_payment_number = 'PAY-' + FORMAT(GETDATE(), 'yyyyMMdd') + '-' + RIGHT('00000' + CAST(@seq AS VARCHAR(10)), 5);

    INSERT INTO dbo.[CommissionPayment] (
        paymentNumber, liquidationId, sellerId, sellerCode, paymentDate,
        amount, paymentMethod, reference, notes, isAdjustment, createdBy, createdAt
    ) VALUES (
        @p_payment_number, @p_liquidation_id, @sellerId, @sellerCode, ISNULL(@p_payment_date, GETDATE()),
        @p_amount, ISNULL(@p_payment_method, 'TRANSFERENCIA'), @p_reference, @p_notes, @p_is_adjustment, @p_user_id, GETDATE()
    );
    SET @p_payment_id = SCOPE_IDENTITY();

    DECLARE @newPaid FLOAT = @totalPaid + @p_amount;
    DECLARE @newPending FLOAT = CASE WHEN (@totalComm - @newPaid) < 0 THEN 0 ELSE (@totalComm - @newPaid) END;
    DECLARE @newStatus NVARCHAR(30) = CASE WHEN @newPending <= 0.01 THEN 'PAGADA' ELSE 'PAGO_PARCIAL' END;

    UPDATE dbo.[CommissionLiquidation]
    SET totalPaid = @newPaid, pendingPayment = @newPending, paymentStatus = @newStatus, updatedAt = GETDATE()
    WHERE id = @p_liquidation_id;

    UPDATE op
    SET paymentStatus = @newStatus, updatedAt = GETDATE()
    FROM dbo.[CommissionOperation] op
    INNER JOIN dbo.[CommissionLiquidationDetail] det ON det.operationId = op.id
    WHERE det.liquidationId = @p_liquidation_id;

    INSERT INTO dbo.[CommissionAuditLog] (userId, operation, entityType, entityId, newValues, reason, createdAt)
    VALUES (@p_user_id, 'PAGO_COMISION', 'CommissionPayment', @p_payment_number, CONCAT('{"amount":', @p_amount, ',"newPending":', @newPending, '}'), @p_notes, GETDATE());

    COMMIT TRANSACTION;
    SELECT @p_payment_id AS paymentId, @p_payment_number AS paymentNumber, @newPending AS pendingPayment, @newStatus AS paymentStatus;
END;
GO
