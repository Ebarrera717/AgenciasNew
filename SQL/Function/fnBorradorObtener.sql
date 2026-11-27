DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN 
        SELECT oid::regprocedure AS proc_name 
        FROM pg_proc 
        WHERE proname ILIKE 'fnBorradorObtener'
    LOOP
        EXECUTE 'DROP FUNCTION ' || r.proc_name || '';
    END LOOP;
END $$;

CREATE OR REPLACE FUNCTION public.fnBorradorObtener(
    p_user_id INT,
    p_module TEXT,
    p_context_key TEXT
)
RETURNS TABLE (
    id INT,
    "userId" INT,
    module VARCHAR(50),
    "contextKey" VARCHAR(100),
    payload JSONB,
    version INT,
    "baseUpdatedAt" TIMESTAMP,
    "createdAt" TIMESTAMP,
    "updatedAt" TIMESTAMP
)
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        d.id,
        d."userId",
        d.module,
        d."contextKey",
        d.payload,
        d.version,
        d."baseUpdatedAt",
        d."createdAt",
        d."updatedAt"
    FROM public."DraftWork" d
    WHERE d."userId" = p_user_id
      AND d.module = LOWER(TRIM(COALESCE(p_module, '')))
      AND d."contextKey" = TRIM(COALESCE(p_context_key, 'new'));
END;
$$;
