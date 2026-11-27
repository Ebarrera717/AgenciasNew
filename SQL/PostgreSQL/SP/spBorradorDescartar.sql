DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN 
        SELECT oid::regprocedure AS proc_name 
        FROM pg_proc 
        WHERE proname ILIKE 'spBorradorDescartar'
    LOOP
        EXECUTE 'DROP PROCEDURE ' || r.proc_name || '';
    END LOOP;
END $$;

CREATE OR REPLACE PROCEDURE public.spBorradorDescartar(
    p_user_id INT,
    p_module TEXT,
    p_context_key TEXT,
    INOUT p_mensaje_resultado TEXT
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_clean_module TEXT;
    v_clean_key TEXT;
BEGIN
    IF p_user_id IS NULL OR p_user_id <= 0 THEN
        p_mensaje_resultado := 'ERROR: Usuario inválido.';
        RETURN;
    END IF;

    v_clean_module := LOWER(TRIM(COALESCE(p_module, '')));
    v_clean_key := TRIM(COALESCE(p_context_key, 'new'));

    DELETE FROM public."DraftWork"
    WHERE "userId" = p_user_id
      AND "module" = v_clean_module
      AND "contextKey" = v_clean_key;

    p_mensaje_resultado := 'SUCCESS: Borrador descartado correctamente.';
EXCEPTION
    WHEN OTHERS THEN
        p_mensaje_resultado := 'ERROR: ' || SQLERRM;
END;
$$;

CREATE OR REPLACE PROCEDURE public."spBorradorDescartar"(
    p_user_id INT,
    p_module TEXT,
    p_context_key TEXT,
    INOUT p_mensaje_resultado TEXT
)
LANGUAGE plpgsql
AS $$
BEGIN
    CALL public.spBorradorDescartar(p_user_id, p_module, p_context_key, p_mensaje_resultado);
END;
$$;
