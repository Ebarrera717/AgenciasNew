DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN 
        SELECT oid::regprocedure AS proc_name 
        FROM pg_proc 
        WHERE proname ILIKE 'spCotizacionEliminar'
    LOOP
        EXECUTE 'DROP PROCEDURE ' || r.proc_name || '';
    END LOOP;
END $$;

CREATE OR REPLACE PROCEDURE public.spCotizacionEliminar(
    p_quotation_id INT,
    p_acting_user_id INT,
    INOUT p_mensaje_resultado TEXT
)
LANGUAGE plpgsql
AS $$
BEGIN
    -- Validar que se suministre el usuario responsable
    IF p_acting_user_id IS NULL OR p_acting_user_id <= 0 OR NOT EXISTS (SELECT 1 FROM public."User" WHERE id = p_acting_user_id) THEN
        p_mensaje_resultado := 'ERROR: No se pudo identificar el usuario que ejecuta la eliminación. Por favor inicie sesión nuevamente.';
        RETURN;
    END IF;

    -- REGLA 1 KOREX: CONSERVACIÓN PERMANENTE DE COTIZACIONES
    -- Una cotización que haya sido generada y guardada en Korex nunca podrá eliminarse físicamente.
    p_mensaje_resultado := 'ERROR: Operación no permitida. Las cotizaciones generadas y guardadas en Korex nunca pueden eliminarse físicamente de la base de datos. Utilice la función de Anulación.';
    RETURN;
END;
$$;

CREATE OR REPLACE PROCEDURE public."spCotizacionEliminar"(
    p_quotation_id INT,
    p_acting_user_id INT,
    INOUT p_mensaje_resultado TEXT
)
LANGUAGE plpgsql
AS $$
BEGIN
    CALL public.spCotizacionEliminar(p_quotation_id, p_acting_user_id, p_mensaje_resultado);
END;
$$;
