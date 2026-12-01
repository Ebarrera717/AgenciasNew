-- ============================================================================
-- Procedimiento: spComisionReversar
-- Reversa una liquidación activa mediante documento independiente y habilita operaciones
-- ============================================================================
DO $$
DECLARE r RECORD;
BEGIN
    FOR r IN SELECT oid::regprocedure AS sig FROM pg_proc WHERE proname = 'spcomisionreversar' AND pronamespace = 'public'::regnamespace
    LOOP
        EXECUTE 'DROP PROCEDURE IF EXISTS ' || r.sig || ' CASCADE';
    END LOOP;
END $$;

CREATE OR REPLACE PROCEDURE public.spComisionReversar(
    p_user_id INTEGER,
    p_authorized_by INTEGER,
    p_liquidation_id INTEGER,
    p_reason TEXT,
    INOUT p_reversal_id INTEGER DEFAULT NULL,
    INOUT p_reversal_number VARCHAR DEFAULT NULL
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_liq RECORD;
    v_seq INTEGER;
BEGIN
    IF p_user_id IS NULL OR p_user_id <= 0 OR p_authorized_by IS NULL OR p_authorized_by <= 0 THEN
        RAISE EXCEPTION 'AUDITORÍA ESTRICTA: Se requiere usuario ejecutor y usuario autorizador válidos para reversar.';
    END IF;

    IF p_reason IS NULL OR LENGTH(TRIM(p_reason)) < 5 THEN
        RAISE EXCEPTION 'VALIDACIÓN: El motivo de reversión es obligatorio (mínimo 5 caracteres).';
    END IF;

    SELECT * INTO v_liq FROM public."CommissionLiquidation" WHERE "id" = p_liquidation_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'ERROR: Liquidación % no encontrada.', p_liquidation_id;
    END IF;

    IF v_liq."status" <> 'ACTIVA' THEN
        RAISE EXCEPTION 'ERROR: La liquidación % ya se encuentra en estado %.', v_liq."liquidationNumber", v_liq."status";
    END IF;

    IF COALESCE(v_liq."totalPaid", 0) > 0 THEN
        RAISE EXCEPTION 'BLOQUEO: La liquidación % tiene pagos registrados ($%). No puede reversarse directamente.', v_liq."liquidationNumber", v_liq."totalPaid";
    END IF;

    SELECT COALESCE(MAX("id"), 0) + 1 INTO v_seq FROM public."CommissionReversal";
    p_reversal_number := 'REV-' || TO_CHAR(CURRENT_TIMESTAMP, 'YYYYMMDD') || '-' || LPAD(v_seq::TEXT, 5, '0');

    INSERT INTO public."CommissionReversal" ("reversalNumber", "liquidationId", "reason", "authorizedBy", "createdBy", "createdAt")
    VALUES (p_reversal_number, p_liquidation_id, p_reason, p_authorized_by, p_user_id, CURRENT_TIMESTAMP)
    RETURNING "id" INTO p_reversal_id;

    UPDATE public."CommissionLiquidation"
    SET "status" = 'REVERSADA',
        "reversalId" = p_reversal_id,
        "updatedAt" = CURRENT_TIMESTAMP
    WHERE "id" = p_liquidation_id;

    UPDATE public."CommissionOperation" op
    SET "liquidationStatus" = 'REVERSADA',
        "paymentStatus" = 'NO_APLICA',
        "updatedAt" = CURRENT_TIMESTAMP
    FROM public."CommissionLiquidationDetail" det
    WHERE det."liquidationId" = p_liquidation_id
      AND det."operationId" = op."id";

    INSERT INTO public."CommissionAuditLog" ("userId", "operation", "entityType", "entityId", "previousValues", "newValues", "reason", "createdAt")
    VALUES (
        p_user_id,
        'REVERSION_LIQUIDACION',
        'CommissionLiquidation',
        v_liq."liquidationNumber",
        jsonb_build_object('status', v_liq."status", 'totalCommission', v_liq."totalCommission"),
        jsonb_build_object('status', 'REVERSADA', 'reversalNumber', p_reversal_number, 'authorizedBy', p_authorized_by),
        p_reason,
        CURRENT_TIMESTAMP
    );
END;
$$;
