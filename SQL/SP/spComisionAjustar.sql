-- ============================================================================
-- Procedimiento: spComisionAjustar
-- Permite ajustar porcentaje o valor de un detalle de liquidación activa con trazabilidad
-- ============================================================================
DO $$
DECLARE r RECORD;
BEGIN
    FOR r IN SELECT oid::regprocedure AS sig FROM pg_proc WHERE proname = 'spcomisionajustar' AND pronamespace = 'public'::regnamespace
    LOOP
        EXECUTE 'DROP PROCEDURE IF EXISTS ' || r.sig || ' CASCADE';
    END LOOP;
END $$;

CREATE OR REPLACE PROCEDURE public.spComisionAjustar(
    p_user_id INTEGER,
    p_liquidation_detail_id INTEGER,
    p_new_percent DOUBLE PRECISION,
    p_new_amount DOUBLE PRECISION,
    p_reason TEXT
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_det RECORD;
    v_liq RECORD;
    v_new_total DOUBLE PRECISION;
BEGIN
    IF p_user_id IS NULL OR p_user_id <= 0 THEN
        RAISE EXCEPTION 'AUDITORÍA ESTRICTA: Se requiere un usuario autenticado válido para ajustar liquidaciones.';
    END IF;

    IF p_reason IS NULL OR LENGTH(TRIM(p_reason)) < 5 THEN
        RAISE EXCEPTION 'VALIDACIÓN: El motivo del ajuste es obligatorio (mínimo 5 caracteres).';
    END IF;

    SELECT * INTO v_det FROM public."CommissionLiquidationDetail" WHERE "id" = p_liquidation_detail_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'ERROR: Detalle de liquidación % no encontrado.', p_liquidation_detail_id;
    END IF;

    SELECT * INTO v_liq FROM public."CommissionLiquidation" WHERE "id" = v_det."liquidationId" FOR UPDATE;
    IF v_liq."status" <> 'ACTIVA' THEN
        RAISE EXCEPTION 'BLOQUEO: No se puede modificar una liquidación en estado %.', v_liq."status";
    END IF;

    IF COALESCE(v_liq."totalPaid", 0) > 0 THEN
        RAISE EXCEPTION 'BLOQUEO: La liquidación % ya tiene pagos registrados. Utilice reversión o ajuste de pago.', v_liq."liquidationNumber";
    END IF;

    INSERT INTO public."CommissionLiquidationAdjustment" (
        "liquidationId", "liquidationDetailId", "previousPercent", "newPercent",
        "previousAmount", "newAmount", "reason", "userId", "createdAt"
    ) VALUES (
        v_det."liquidationId", v_det."id", v_det."appliedPercent", p_new_percent,
        v_det."commissionAmount", p_new_amount, p_reason, p_user_id, CURRENT_TIMESTAMP
    );

    UPDATE public."CommissionLiquidationDetail"
    SET "originalPercent" = COALESCE("originalPercent", "appliedPercent"),
        "originalAmount" = COALESCE("originalAmount", "commissionAmount"),
        "appliedPercent" = p_new_percent,
        "commissionAmount" = p_new_amount,
        "adjustmentReason" = p_reason,
        "adjustedBy" = p_user_id,
        "adjustedAt" = CURRENT_TIMESTAMP
    WHERE "id" = p_liquidation_detail_id;

    UPDATE public."CommissionOperation"
    SET "appliedPercent" = p_new_percent,
        "commissionAmount" = p_new_amount,
        "updatedAt" = CURRENT_TIMESTAMP
    WHERE "id" = v_det."operationId";

    SELECT COALESCE(SUM("commissionAmount"), 0) INTO v_new_total
    FROM public."CommissionLiquidationDetail"
    WHERE "liquidationId" = v_det."liquidationId";

    UPDATE public."CommissionLiquidation"
    SET "totalCommission" = v_new_total,
        "pendingPayment" = GREATEST(0, v_new_total - COALESCE("totalPaid", 0)),
        "isZeroLiquidation" = (v_new_total <= 0),
        "updatedAt" = CURRENT_TIMESTAMP
    WHERE "id" = v_det."liquidationId";

    INSERT INTO public."CommissionAuditLog" ("userId", "operation", "entityType", "entityId", "previousValues", "newValues", "reason", "createdAt")
    VALUES (
        p_user_id,
        'AJUSTE_LIQUIDACION',
        'CommissionLiquidationDetail',
        v_det."id"::TEXT,
        jsonb_build_object('percent', v_det."appliedPercent", 'amount', v_det."commissionAmount"),
        jsonb_build_object('percent', p_new_percent, 'amount', p_new_amount, 'newLiquidationTotal', v_new_total),
        p_reason,
        CURRENT_TIMESTAMP
    );
END;
$$;
