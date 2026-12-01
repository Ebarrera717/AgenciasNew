-- ============================================================================
-- Procedimiento: spComisionLiquidar
-- Genera un documento independiente de liquidación (con valor o en cero)
-- ============================================================================
DO $$
DECLARE r RECORD;
BEGIN
    FOR r IN SELECT oid::regprocedure AS sig FROM pg_proc WHERE proname = 'spcomisionliquidar' AND pronamespace = 'public'::regnamespace
    LOOP
        EXECUTE 'DROP PROCEDURE IF EXISTS ' || r.sig || ' CASCADE';
    END LOOP;
END $$;

CREATE OR REPLACE PROCEDURE public.spComisionLiquidar(
    p_user_id INTEGER,
    p_source_system VARCHAR,
    p_seller_id INTEGER,
    p_seller_code VARCHAR,
    p_seller_name VARCHAR,
    p_period_type VARCHAR,
    p_period_start TIMESTAMP,
    p_period_end TIMESTAMP,
    p_period_label VARCHAR,
    p_operation_ids_csv TEXT,
    p_is_zero BOOLEAN DEFAULT FALSE,
    p_zero_reason TEXT DEFAULT NULL,
    p_observations TEXT DEFAULT NULL,
    p_parent_liquidation_id INTEGER DEFAULT NULL,
    INOUT p_liquidation_id INTEGER DEFAULT NULL,
    INOUT p_liquidation_number VARCHAR DEFAULT NULL
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_op_ids INTEGER[];
    v_op RECORD;
    v_global_policy VARCHAR := 'ONLY_PAID';
    v_rule_policy VARCHAR;
    v_total_fare DOUBLE PRECISION := 0;
    v_total_comm DOUBLE PRECISION := 0;
    v_seq INTEGER;
    v_eff_percent DOUBLE PRECISION;
    v_eff_comm DOUBLE PRECISION;
BEGIN
    IF p_user_id IS NULL OR p_user_id <= 0 THEN
        RAISE EXCEPTION 'AUDITORÍA ESTRICTA: Se requiere un usuario autenticado válido para liquidar comisiones.';
    END IF;

    IF p_is_zero = TRUE AND (p_zero_reason IS NULL OR LENGTH(TRIM(p_zero_reason)) < 5) THEN
        RAISE EXCEPTION 'VALIDACIÓN: La liquidación en cero requiere un motivo obligatorio (mínimo 5 caracteres).';
    END IF;

    SELECT string_to_array(p_operation_ids_csv, ',')::INTEGER[] INTO v_op_ids;
    IF v_op_ids IS NULL OR array_length(v_op_ids, 1) IS NULL OR array_length(v_op_ids, 1) = 0 THEN
        RAISE EXCEPTION 'VALIDACIÓN: Debe seleccionar al menos una operación para liquidar.';
    END IF;

    SELECT COALESCE("value", 'ONLY_PAID') INTO v_global_policy
    FROM public."SystemParameter"
    WHERE "code" = 'ComisionesPoliticaCartera'
    LIMIT 1;

    -- Validar operaciones antes de liquidar
    FOR v_op IN
        SELECT * FROM public."CommissionOperation"
        WHERE "id" = ANY(v_op_ids)
        FOR UPDATE
    LOOP
        IF v_op."liquidationStatus" IN ('LIQUIDADA_VALOR', 'LIQUIDADA_CERO') THEN
            RAISE EXCEPTION 'BLOQUEO DE DUPLICIDAD: La operación % (Factura %) ya fue liquidada (%). Debe reversar la liquidación original antes de volver a liquidar.', v_op."id", v_op."invoiceNumber", v_op."liquidationStatus";
        END IF;

        IF v_op."appliedRuleId" IS NOT NULL THEN
            SELECT "liquidationPolicy" INTO v_rule_policy FROM public."CommissionRule" WHERE "id" = v_op."appliedRuleId";
        ELSE
            v_rule_policy := v_global_policy;
        END IF;

        IF COALESCE(v_rule_policy, v_global_policy) = 'ONLY_PAID' AND v_op."portfolioStatus" <> 'PAGADA' AND p_is_zero = FALSE THEN
            RAISE EXCEPTION 'POLÍTICA DE CARTERA: La factura % se encuentra En Cartera y la regla vigente exige pago total antes de liquidar.', v_op."invoiceNumber";
        END IF;

        v_total_fare := v_total_fare + COALESCE(v_op."fareAmount", 0);
        IF p_is_zero = FALSE THEN
            v_total_comm := v_total_comm + COALESCE(v_op."commissionAmount", 0);
        END IF;
    END LOOP;

    SELECT COALESCE(MAX("id"), 0) + 1 INTO v_seq FROM public."CommissionLiquidation";
    p_liquidation_number := 'LIQ-' || TO_CHAR(CURRENT_TIMESTAMP, 'YYYYMMDD') || '-' || LPAD(v_seq::TEXT, 5, '0');

    INSERT INTO public."CommissionLiquidation" (
        "liquidationNumber", "sourceSystem", "sellerId", "sellerCode", "sellerName",
        "periodType", "periodStart", "periodEnd", "periodLabel",
        "status", "isZeroLiquidation", "zeroReason", "observations",
        "totalFare", "totalCommission", "totalPaid", "pendingPayment", "paymentStatus",
        "parentLiquidationId", "createdBy", "createdAt", "updatedAt"
    ) VALUES (
        p_liquidation_number, COALESCE(p_source_system, 'ZEUS'), p_seller_id, p_seller_code, COALESCE(p_seller_name, 'VENDEDOR'),
        COALESCE(p_period_type, 'MENSUAL'), p_period_start, p_period_end, p_period_label,
        'ACTIVA', p_is_zero, p_zero_reason, p_observations,
        v_total_fare, v_total_comm, 0, v_total_comm,
        CASE WHEN p_is_zero = TRUE OR v_total_comm <= 0 THEN 'NO_APLICA' ELSE 'PENDIENTE' END,
        p_parent_liquidation_id, p_user_id, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
    ) RETURNING "id" INTO p_liquidation_id;

    FOR v_op IN SELECT * FROM public."CommissionOperation" WHERE "id" = ANY(v_op_ids)
    LOOP
        v_eff_percent := CASE WHEN p_is_zero = TRUE THEN 0 ELSE COALESCE(v_op."appliedPercent", 0) END;
        v_eff_comm := CASE WHEN p_is_zero = TRUE THEN 0 ELSE COALESCE(v_op."commissionAmount", 0) END;

        INSERT INTO public."CommissionLiquidationDetail" (
            "liquidationId", "operationId", "invoiceNumber", "ticketOrService", "sellerCode",
            "providerName", "serviceCategory", "fareAmount", "appliedRuleId", "appliedPercent", "commissionAmount", "createdAt"
        ) VALUES (
            p_liquidation_id, v_op."id", v_op."invoiceNumber", v_op."ticketOrService", v_op."sellerCode",
            v_op."providerName", v_op."serviceCategory", COALESCE(v_op."fareAmount", 0), v_op."appliedRuleId", v_eff_percent, v_eff_comm, CURRENT_TIMESTAMP
        );

        UPDATE public."CommissionOperation"
        SET "liquidationStatus" = CASE WHEN p_is_zero = TRUE THEN 'LIQUIDADA_CERO' ELSE 'LIQUIDADA_VALOR' END,
            "liquidationPeriod" = p_period_label,
            "paymentStatus" = CASE WHEN p_is_zero = TRUE OR v_eff_comm <= 0 THEN 'NO_APLICA' ELSE 'PENDIENTE' END,
            "updatedAt" = CURRENT_TIMESTAMP
        WHERE "id" = v_op."id";
    END LOOP;

    INSERT INTO public."CommissionAuditLog" ("userId", "operation", "entityType", "entityId", "newValues", "reason", "createdAt")
    VALUES (
        p_user_id,
        CASE WHEN p_is_zero = TRUE THEN 'LIQUIDACION_CERO' ELSE 'LIQUIDACION_VALOR' END,
        'CommissionLiquidation',
        p_liquidation_number,
        jsonb_build_object('liquidationId', p_liquidation_id, 'totalCommission', v_total_comm, 'periodLabel', p_period_label, 'operationIds', p_operation_ids_csv),
        p_zero_reason,
        CURRENT_TIMESTAMP
    );
END;
$$;
