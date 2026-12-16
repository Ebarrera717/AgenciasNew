-- ============================================================================
-- Función: fnComisionResolverRegla
-- Resuelve la regla de comisión aplicable según jerarquía de 5 niveles y vigencia
-- ============================================================================
DO $$
DECLARE r RECORD;
BEGIN
    FOR r IN SELECT oid::regprocedure AS sig FROM pg_proc WHERE proname = 'fncomisionresolverregla' AND pronamespace = 'public'::regnamespace
    LOOP
        EXECUTE 'DROP FUNCTION IF EXISTS ' || r.sig || ' CASCADE';
    END LOOP;
END $$;

CREATE OR REPLACE FUNCTION public.fnComisionResolverRegla(
    p_sale_date TIMESTAMP,
    p_seller_id INTEGER DEFAULT NULL,
    p_classification_id INTEGER DEFAULT NULL,
    p_airline_code VARCHAR DEFAULT NULL,
    p_airline_nationality VARCHAR DEFAULT NULL,
    p_zeus_concept_code VARCHAR DEFAULT NULL,
    p_korex_product_id INTEGER DEFAULT NULL,
    p_service_category VARCHAR DEFAULT NULL,
    p_origin_country VARCHAR DEFAULT NULL,
    p_origin_city VARCHAR DEFAULT NULL,
    p_destination_city VARCHAR DEFAULT NULL,
    p_route_pattern VARCHAR DEFAULT NULL,
    p_fare_class VARCHAR DEFAULT NULL
)
RETURNS TABLE (
    rule_id INTEGER,
    rule_name VARCHAR,
    priority_level INTEGER,
    commission_percent DOUBLE PRECISION,
    liquidation_policy VARCHAR
) AS $$
DECLARE
    v_rule RECORD;
BEGIN
    SELECT
        cr."id",
        cr."name",
        cr."priorityLevel",
        cr."commissionPercent",
        cr."liquidationPolicy"
    INTO v_rule
    FROM public."CommissionRule" cr
    WHERE cr."isActive" = true
      AND cr."validFrom" <= p_sale_date
      AND (cr."validTo" IS NULL OR cr."validTo" >= p_sale_date)
      AND (
          (cr."priorityLevel" = 1 AND cr."sellerId" = p_seller_id)
          OR (cr."priorityLevel" = 2 AND cr."sellerId" = p_seller_id)
          OR (cr."priorityLevel" = 3 AND cr."classificationId" = p_classification_id)
          OR (cr."priorityLevel" = 4 AND cr."classificationId" = p_classification_id)
          OR (cr."priorityLevel" = 5 AND cr."sellerId" IS NULL AND cr."classificationId" IS NULL)
      )
      AND (
          cr."airlineCode" IS NULL OR TRIM(cr."airlineCode") = ''
          OR (
              UPPER(TRIM(cr."airlineCode")) = 'TODAS'
              AND (
                  (p_airline_code IS NOT NULL AND TRIM(p_airline_code) <> '')
                  OR UPPER(TRIM(COALESCE(p_service_category, ''))) = 'TIQUETE'
              )
          )
          OR UPPER(TRIM(COALESCE(p_airline_code, ''))) = ANY(string_to_array(UPPER(REPLACE(cr."airlineCode", ' ', '')), ','))
      )
      AND (cr."airlineNationality" IS NULL OR TRIM(cr."airlineNationality") = '' OR UPPER(TRIM(cr."airlineNationality")) = 'TODAS' OR UPPER(TRIM(cr."airlineNationality")) = UPPER(TRIM(COALESCE(p_airline_nationality, ''))))
      AND (
          cr."zeusConceptCode" IS NULL OR TRIM(cr."zeusConceptCode") = ''
          OR UPPER(TRIM(COALESCE(p_zeus_concept_code, ''))) = ANY(string_to_array(UPPER(REPLACE(cr."zeusConceptCode", ' ', '')), ','))
          OR (
              UPPER(TRIM(COALESCE(p_zeus_concept_code, ''))) = 'TAO'
              AND (
                  'TAD' = ANY(string_to_array(UPPER(REPLACE(cr."zeusConceptCode", ' ', '')), ','))
                  OR (UPPER(TRIM(COALESCE(p_airline_nationality, ''))) = 'NACIONAL' AND 'CAN' = ANY(string_to_array(UPPER(REPLACE(cr."zeusConceptCode", ' ', '')), ',')))
                  OR (UPPER(TRIM(COALESCE(p_airline_nationality, ''))) = 'INTERNACIONAL' AND 'CAI' = ANY(string_to_array(UPPER(REPLACE(cr."zeusConceptCode", ' ', '')), ',')))
              )
          )
      )
      AND (cr."korexProductId" IS NULL OR cr."korexProductId" = p_korex_product_id)
      AND (cr."serviceCategory" IS NULL OR TRIM(cr."serviceCategory") = '' OR UPPER(TRIM(cr."serviceCategory")) = 'TODAS' OR UPPER(TRIM(cr."serviceCategory")) = UPPER(TRIM(COALESCE(p_service_category, ''))))
      AND (cr."originCountry" IS NULL OR TRIM(cr."originCountry") = '' OR UPPER(TRIM(cr."originCountry")) = UPPER(TRIM(COALESCE(p_origin_country, ''))))
      AND (cr."originCity" IS NULL OR TRIM(cr."originCity") = '' OR UPPER(TRIM(cr."originCity")) = UPPER(TRIM(COALESCE(p_origin_city, ''))))
      AND (cr."destinationCity" IS NULL OR TRIM(cr."destinationCity") = '' OR UPPER(TRIM(cr."destinationCity")) = UPPER(TRIM(COALESCE(p_destination_city, ''))))
      AND (cr."routePattern" IS NULL OR TRIM(cr."routePattern") = '' OR UPPER(TRIM(cr."routePattern")) = UPPER(TRIM(COALESCE(p_route_pattern, ''))))
      AND (cr."fareClass" IS NULL OR TRIM(cr."fareClass") = '' OR UPPER(TRIM(cr."fareClass")) = 'TODAS' OR UPPER(TRIM(cr."fareClass")) = UPPER(TRIM(COALESCE(p_fare_class, ''))))
    ORDER BY
        cr."priorityLevel" ASC,
        -- Desempate por mayor especificidad dentro del mismo nivel
        (
            (CASE WHEN cr."airlineCode" IS NOT NULL AND TRIM(cr."airlineCode") <> '' THEN (CASE WHEN UPPER(TRIM(cr."airlineCode")) = 'TODAS' THEN 1 ELSE 2 END) ELSE 0 END) +
            (CASE WHEN cr."routePattern" IS NOT NULL AND TRIM(cr."routePattern") <> '' THEN 1 ELSE 0 END) +
            (CASE WHEN cr."originCity" IS NOT NULL AND TRIM(cr."originCity") <> '' THEN 1 ELSE 0 END) +
            (CASE WHEN cr."destinationCity" IS NOT NULL AND TRIM(cr."destinationCity") <> '' THEN 1 ELSE 0 END) +
            (CASE WHEN cr."fareClass" IS NOT NULL AND TRIM(cr."fareClass") <> '' AND UPPER(TRIM(cr."fareClass")) <> 'TODAS' THEN 1 ELSE 0 END) +
            (CASE WHEN cr."zeusConceptCode" IS NOT NULL AND TRIM(cr."zeusConceptCode") <> '' THEN 1 ELSE 0 END) +
            (CASE WHEN cr."korexProductId" IS NOT NULL THEN 1 ELSE 0 END) +
            (CASE WHEN cr."serviceCategory" IS NOT NULL AND TRIM(cr."serviceCategory") <> '' AND UPPER(TRIM(cr."serviceCategory")) <> 'TODAS' THEN 1 ELSE 0 END)
        ) DESC,
        cr."id" DESC
    LIMIT 1;

    IF FOUND THEN
        -- Regla general de origen (Sección 4.2): si es regla general nivel 5 sin excepción explícita de origen y el origen no es Colombia -> 0%
        IF v_rule."priorityLevel" = 5 AND p_origin_country IS NOT NULL AND TRIM(p_origin_country) <> '' AND UPPER(TRIM(p_origin_country)) <> 'COLOMBIA' THEN
            RETURN QUERY SELECT v_rule."id", v_rule."name"::VARCHAR, v_rule."priorityLevel", 0::DOUBLE PRECISION, v_rule."liquidationPolicy"::VARCHAR;
            RETURN;
        END IF;

        RETURN QUERY SELECT v_rule."id", v_rule."name"::VARCHAR, v_rule."priorityLevel", v_rule."commissionPercent"::DOUBLE PRECISION, v_rule."liquidationPolicy"::VARCHAR;
        RETURN;
    END IF;

    -- Sin regla válida para la fecha de venta -> comisión 0
    RETURN QUERY SELECT NULL::INTEGER, NULL::VARCHAR, NULL::INTEGER, 0::DOUBLE PRECISION, 'ONLY_PAID'::VARCHAR;
END;
$$ LANGUAGE plpgsql;
