DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN 
        SELECT oid::regprocedure AS proc_name 
        FROM pg_proc 
        WHERE proname ILIKE 'spCotizacionAnular'
    LOOP
        EXECUTE 'DROP PROCEDURE ' || r.proc_name || '';
    END LOOP;
END $$;

CREATE OR REPLACE PROCEDURE public.spCotizacionAnular(
    p_quotation_id INT,
    p_motivo TEXT,
    p_acting_user_id INT,
    INOUT p_mensaje_resultado TEXT
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_internal_number TEXT;
    v_current_state TEXT;
    v_zeus_invoice TEXT;
    v_has_active_invoice BOOLEAN;
BEGIN
    -- 1. Validar usuario responsable
    IF p_acting_user_id IS NULL OR p_acting_user_id <= 0 OR NOT EXISTS (SELECT 1 FROM public."User" WHERE id = p_acting_user_id) THEN
        p_mensaje_resultado := 'ERROR: No se pudo identificar el usuario que ejecuta la anulación. Por favor inicie sesión nuevamente.';
        RETURN;
    END IF;

    -- 2. Validar motivo de anulación obligatorio
    IF p_motivo IS NULL OR TRIM(p_motivo) = '' THEN
        p_mensaje_resultado := 'ERROR: Debe proporcionar obligatoriamente un motivo de anulación.';
        RETURN;
    END IF;

    IF LENGTH(TRIM(p_motivo)) < 5 THEN
        p_mensaje_resultado := 'ERROR: El motivo de anulación debe contener al menos 5 caracteres descriptivos.';
        RETURN;
    END IF;

    -- 3. Validar existencia de la cotización
    SELECT "internalNumber", "state", "zeusInvoiceNumber"
    INTO v_internal_number, v_current_state, v_zeus_invoice
    FROM public."Quotation"
    WHERE id = p_quotation_id;

    IF NOT FOUND THEN
        p_mensaje_resultado := 'ERROR: Cotización no encontrada con ID ' || p_quotation_id;
        RETURN;
    END IF;

    -- 4. Validar si ya está anulada
    IF UPPER(TRIM(COALESCE(v_current_state, ''))) = 'ANULADA' THEN
        p_mensaje_resultado := 'ERROR: La cotización ' || v_internal_number || ' ya se encuentra en estado Anulada.';
        RETURN;
    END IF;

    -- 5. Validar si tiene factura activa en Zeus ERP
    IF v_zeus_invoice IS NOT NULL AND TRIM(v_zeus_invoice) <> '' THEN
        p_mensaje_resultado := 'ERROR: No se puede anular la cotización ' || v_internal_number || ' porque tiene factura emitida en Zeus ERP (' || v_zeus_invoice || '). Debe tramitar la anulación de la factura primero.';
        RETURN;
    END IF;

    -- 6. Validar si se encuentra en estado Facturado
    IF UPPER(TRIM(COALESCE(v_current_state, ''))) IN ('FACTURADO', 'FACTURADA') THEN
        p_mensaje_resultado := 'ERROR: No se puede anular la cotización ' || v_internal_number || ' porque se encuentra en estado Facturado. Debe tramitar primero la anulación de la factura correspondiente.';
        RETURN;
    END IF;

    -- 7. Actualizar la cotización a estado 'Anulada'
    UPDATE public."Quotation" SET
        "state" = 'Anulada',
        "stateDescription" = TRIM(p_motivo),
        "stateUpdatedAt" = CURRENT_TIMESTAMP
    WHERE id = p_quotation_id;

    -- 8. Registrar trazabilidad histórica en QuotationStateHistory
    INSERT INTO public."QuotationStateHistory" (
        "quotationId",
        "state",
        "previousState",
        "reason",
        "description",
        "createdAt",
        "userId"
    ) VALUES (
        p_quotation_id,
        'Anulada',
        COALESCE(v_current_state, 'Nuevo'),
        TRIM(p_motivo),
        'ANULACIÓN: ' || TRIM(p_motivo),
        CURRENT_TIMESTAMP,
        p_acting_user_id
    );

    -- 9. Registrar evento en auditoría del sistema
    CALL public."spLogRegistrar"(
        p_acting_user_id,
        'QUOTATION',
        'ANULAR',
        'Cotización ' || v_internal_number || ' (ID ' || p_quotation_id || ') anulada. Motivo: ' || TRIM(p_motivo),
        jsonb_build_object(
            'quotationId', p_quotation_id,
            'internalNumber', v_internal_number,
            'previousState', v_current_state,
            'newState', 'Anulada',
            'reason', TRIM(p_motivo)
        ),
        p_quotation_id
    );

    p_mensaje_resultado := 'SUCCESS: Cotización ' || v_internal_number || ' anulada correctamente.';

EXCEPTION
    WHEN OTHERS THEN
        p_mensaje_resultado := 'ERROR: ' || SQLERRM;
END;
$$;

CREATE OR REPLACE PROCEDURE public."spCotizacionAnular"(
    p_quotation_id INT,
    p_motivo TEXT,
    p_acting_user_id INT,
    INOUT p_mensaje_resultado TEXT
)
LANGUAGE plpgsql
AS $$
BEGIN
    CALL public.spCotizacionAnular(p_quotation_id, p_motivo, p_acting_user_id, p_mensaje_resultado);
END;
$$;
