DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN 
        SELECT oid::regprocedure AS proc_name 
        FROM pg_proc 
        WHERE proname ILIKE 'spBorradorGuardar'
    LOOP
        EXECUTE 'DROP PROCEDURE ' || r.proc_name || '';
    END LOOP;
END $$;

CREATE OR REPLACE PROCEDURE public.spBorradorGuardar(
    p_user_id INT,
    p_module TEXT,
    p_context_key TEXT,
    p_payload JSONB,
    p_base_updated_at TIMESTAMP,
    INOUT p_mensaje_resultado TEXT
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_clean_module TEXT;
    v_clean_key TEXT;
BEGIN
    -- Validar usuario
    IF p_user_id IS NULL OR p_user_id <= 0 OR NOT EXISTS (SELECT 1 FROM public."User" WHERE id = p_user_id) THEN
        p_mensaje_resultado := 'ERROR: No se pudo identificar el usuario para guardar el borrador.';
        RETURN;
    END IF;

    v_clean_module := LOWER(TRIM(COALESCE(p_module, '')));
    v_clean_key := TRIM(COALESCE(p_context_key, 'new'));

    IF v_clean_module = '' THEN
        p_mensaje_resultado := 'ERROR: El módulo es obligatorio para guardar el borrador.';
        RETURN;
    END IF;

    IF p_payload IS NULL THEN
        p_mensaje_resultado := 'ERROR: El contenido del borrador es inválido o nulo.';
        RETURN;
    END IF;

    -- Upsert en DraftWork
    INSERT INTO public."DraftWork" (
        "userId",
        "module",
        "contextKey",
        "payload",
        "version",
        "baseUpdatedAt",
        "createdAt",
        "updatedAt"
    ) VALUES (
        p_user_id,
        v_clean_module,
        v_clean_key,
        p_payload,
        1,
        p_base_updated_at,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    )
    ON CONFLICT ("userId", "module", "contextKey")
    DO UPDATE SET
        "payload" = EXCLUDED."payload",
        "version" = public."DraftWork"."version" + 1,
        "baseUpdatedAt" = COALESCE(EXCLUDED."baseUpdatedAt", public."DraftWork"."baseUpdatedAt"),
        "updatedAt" = CURRENT_TIMESTAMP;

    p_mensaje_resultado := 'SUCCESS: Borrador guardado correctamente.';
EXCEPTION
    WHEN OTHERS THEN
        p_mensaje_resultado := 'ERROR: ' || SQLERRM;
END;
$$;

CREATE OR REPLACE PROCEDURE public."spBorradorGuardar"(
    p_user_id INT,
    p_module TEXT,
    p_context_key TEXT,
    p_payload JSONB,
    p_base_updated_at TIMESTAMP,
    INOUT p_mensaje_resultado TEXT
)
LANGUAGE plpgsql
AS $$
BEGIN
    CALL public.spBorradorGuardar(p_user_id, p_module, p_context_key, p_payload, p_base_updated_at, p_mensaje_resultado);
END;
$$;
