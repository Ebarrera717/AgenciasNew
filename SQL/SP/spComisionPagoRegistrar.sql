-- ============================================================================
-- Procedimiento: spComisionPagoRegistrar
-- Registra pagos totales o parciales independientes a vendedores
-- ============================================================================
DO $$
DECLARE r RECORD;
BEGIN
    FOR r IN SELECT oid::regprocedure AS sig FROM pg_proc WHERE proname = 'spcomisionpagoregistrar' AND pronamespace = 'public'::regnamespace
    LOOP
        EXECUTE 'DROP PROCEDURE IF EXISTS ' || r.sig || ' CASCADE';
    END LOOP;
END $$;

CREATE OR REPLACE PROCEDURE public.spComisionPagoRegistrar(
    p_user_id INTEGER,
    p_liquidation_id INTEGER,
    p_payment_date TIMESTAMP,
    p_amount DOUBLE PRECISION,
    p_payment_method VARCHAR,
    p_reference VARCHAR DEFAULT NULL,
    p_notes TEXT DEFAULT NULL,
    p_is_adjustment BOOLEAN DEFAULT FALSE,
    INOUT p_payment_id INTEGER DEFAULT NULL,
    INOUT p_payment_number VARCHAR DEFAULT NULL
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_liq RECORD;
    v_new_paid DOUBLE PRECISION;
    v_new_pending DOUBLE PRECISION;
    v_new_status VARCHAR;
    v_seq INTEGER;
BEGIN
    IF p_user_id IS NULL OR p_user_id <= 0 THEN
        RAISE EXCEPTION 'AUDITORÍA ESTRICTA: Se requiere un usuario autenticado válido para registrar pagos.';
    END IF;

    IF p_amount IS NULL OR p_amount <= 0 THEN
        RAISE EXCEPTION 'VALIDACIÓN: El valor del pago debe ser mayor a cero.';
    END IF;

    SELECT * INTO v_liq FROM public."CommissionLiquidation" WHERE "id" = p_liquidation_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'ERROR: Liquidación % no encontrada.', p_liquidation_id;
    END IF;

    IF v_liq."status" <> 'ACTIVA' THEN
        RAISE EXCEPTION 'ERROR: No se pueden registrar pagos sobre una liquidación en estado %.', v_liq."status";
    END IF;

    IF v_liq."isZeroLiquidation" = TRUE THEN
        RAISE EXCEPTION 'ERROR: Una liquidación en cero no admite pagos.';
    END IF;

    IF p_is_adjustment = FALSE AND p_amount > (COALESCE(v_liq."pendingPayment", 0) + 0.01) THEN
        RAISE EXCEPTION 'SOBREPAGO BLOQUEADO: El valor a pagar ($%) supera el saldo pendiente ($%).', p_amount, v_liq."pendingPayment";
    END IF;

    SELECT COALESCE(MAX("id"), 0) + 1 INTO v_seq FROM public."CommissionPayment";
    p_payment_number := 'PAY-' || TO_CHAR(CURRENT_TIMESTAMP, 'YYYYMMDD') || '-' || LPAD(v_seq::TEXT, 5, '0');

    INSERT INTO public."CommissionPayment" (
        "paymentNumber", "liquidationId", "sellerId", "sellerCode", "paymentDate",
        "amount", "paymentMethod", "reference", "notes", "isAdjustment", "createdBy", "createdAt"
    ) VALUES (
        p_payment_number, p_liquidation_id, v_liq."sellerId", v_liq."sellerCode", COALESCE(p_payment_date, CURRENT_TIMESTAMP),
        p_amount, COALESCE(p_payment_method, 'TRANSFERENCIA'), p_reference, p_notes, p_is_adjustment, p_user_id, CURRENT_TIMESTAMP
    ) RETURNING "id" INTO p_payment_id;

    v_new_paid := COALESCE(v_liq."totalPaid", 0) + p_amount;
    v_new_pending := GREATEST(0, COALESCE(v_liq."totalCommission", 0) - v_new_paid);
    v_new_status := CASE WHEN v_new_pending <= 0.01 THEN 'PAGADA' ELSE 'PAGO_PARCIAL' END;

    UPDATE public."CommissionLiquidation"
    SET "totalPaid" = v_new_paid,
        "pendingPayment" = v_new_pending,
        "paymentStatus" = v_new_status,
        "updatedAt" = CURRENT_TIMESTAMP
    WHERE "id" = p_liquidation_id;

    UPDATE public."CommissionOperation" op
    SET "paymentStatus" = v_new_status,
        "updatedAt" = CURRENT_TIMESTAMP
    FROM public."CommissionLiquidationDetail" det
    WHERE det."liquidationId" = p_liquidation_id
      AND det."operationId" = op."id";

    INSERT INTO public."CommissionAuditLog" ("userId", "operation", "entityType", "entityId", "previousValues", "newValues", "reason", "createdAt")
    VALUES (
        p_user_id,
        'PAGO_COMISION',
        'CommissionPayment',
        p_payment_number,
        jsonb_build_object('totalPaid', v_liq."totalPaid", 'pendingPayment', v_liq."pendingPayment"),
        jsonb_build_object('amount', p_amount, 'newPaid', v_new_paid, 'newPending', v_new_pending, 'paymentStatus', v_new_status),
        p_notes,
        CURRENT_TIMESTAMP
    );
END;
$$;
