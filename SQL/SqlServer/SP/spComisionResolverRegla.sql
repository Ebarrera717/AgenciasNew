-- SECCIÓN 3: PROCEDIMIENTOS ALMACENADOS DE INTEGRACIÓN ERP (ZEUS / STANDALONE)
-- ============================================================================
-- PROCEDIMIENTOS T-SQL: MÓDULO DE COMISIONES POR VENDEDORES
-- ============================================================================

IF OBJECT_ID('dbo.spComisionResolverRegla', 'P') IS NOT NULL DROP PROCEDURE dbo.spComisionResolverRegla;
GO

CREATE PROCEDURE dbo.spComisionResolverRegla
    @p_sale_date DATETIME,
    @p_seller_id INT = NULL,
    @p_classification_id INT = NULL,
    @p_airline_code NVARCHAR(50) = NULL,
    @p_airline_nationality NVARCHAR(30) = NULL,
    @p_zeus_concept_code NVARCHAR(50) = NULL,
    @p_korex_product_id INT = NULL,
    @p_service_category NVARCHAR(30) = NULL,
    @p_origin_country NVARCHAR(100) = NULL,
    @p_origin_city NVARCHAR(100) = NULL,
    @p_destination_city NVARCHAR(100) = NULL,
    @p_route_pattern NVARCHAR(200) = NULL,
    @p_fare_class NVARCHAR(50) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @rule_id INT, @rule_name NVARCHAR(200), @priority_level INT, @commission_percent FLOAT, @liquidation_policy NVARCHAR(30);

    SELECT TOP 1
        @rule_id = cr.id,
        @rule_name = cr.name,
        @priority_level = cr.priorityLevel,
        @commission_percent = cr.commissionPercent,
        @liquidation_policy = cr.liquidationPolicy
    FROM dbo.[CommissionRule] cr
    WHERE cr.isActive = 1
      AND cr.validFrom <= @p_sale_date
      AND (cr.validTo IS NULL OR cr.validTo >= @p_sale_date)
      AND (
          (cr.priorityLevel = 1 AND cr.sellerId = @p_seller_id)
          OR (cr.priorityLevel = 2 AND cr.sellerId = @p_seller_id)
          OR (cr.priorityLevel = 3 AND cr.classificationId = @p_classification_id)
          OR (cr.priorityLevel = 4 AND cr.classificationId = @p_classification_id)
          OR (cr.priorityLevel = 5 AND cr.sellerId IS NULL AND cr.classificationId IS NULL)
      )
      AND (
          cr.airlineCode IS NULL OR LTRIM(RTRIM(cr.airlineCode)) = ''
          OR (
              UPPER(LTRIM(RTRIM(cr.airlineCode))) = 'TODAS'
              AND (
                  (@p_airline_code IS NOT NULL AND LTRIM(RTRIM(@p_airline_code)) <> '')
                  OR UPPER(LTRIM(RTRIM(ISNULL(@p_service_category, '')))) = 'TIQUETE'
              )
          )
          OR ',' + UPPER(REPLACE(cr.airlineCode, ' ', '')) + ',' LIKE '%,' + UPPER(LTRIM(RTRIM(ISNULL(@p_airline_code, '')))) + ',%'
      )
      AND (cr.airlineNationality IS NULL OR LTRIM(RTRIM(cr.airlineNationality)) = '' OR UPPER(LTRIM(RTRIM(cr.airlineNationality))) = 'TODAS' OR UPPER(LTRIM(RTRIM(cr.airlineNationality))) = UPPER(LTRIM(RTRIM(ISNULL(@p_airline_nationality, '')))))
      AND (
          cr.zeusConceptCode IS NULL OR LTRIM(RTRIM(cr.zeusConceptCode)) = ''
          OR ',' + UPPER(REPLACE(cr.zeusConceptCode, ' ', '')) + ',' LIKE '%,' + UPPER(LTRIM(RTRIM(ISNULL(@p_zeus_concept_code, '')))) + ',%'
          OR (
              UPPER(LTRIM(RTRIM(ISNULL(@p_zeus_concept_code, '')))) = 'TAO'
              AND (
                  ',' + UPPER(REPLACE(cr.zeusConceptCode, ' ', '')) + ',' LIKE '%,TAD,%'
                  OR (UPPER(LTRIM(RTRIM(ISNULL(@p_airline_nationality, '')))) = 'NACIONAL' AND ',' + UPPER(REPLACE(cr.zeusConceptCode, ' ', '')) + ',' LIKE '%,CAN,%')
                  OR (UPPER(LTRIM(RTRIM(ISNULL(@p_airline_nationality, '')))) = 'INTERNACIONAL' AND ',' + UPPER(REPLACE(cr.zeusConceptCode, ' ', '')) + ',' LIKE '%,CAI,%')
              )
          )
      )
      AND (cr.korexProductId IS NULL OR cr.korexProductId = @p_korex_product_id)
      AND (cr.serviceCategory IS NULL OR LTRIM(RTRIM(cr.serviceCategory)) = '' OR UPPER(LTRIM(RTRIM(cr.serviceCategory))) = 'TODAS' OR UPPER(LTRIM(RTRIM(cr.serviceCategory))) = UPPER(LTRIM(RTRIM(ISNULL(@p_service_category, '')))))
      AND (cr.originCountry IS NULL OR LTRIM(RTRIM(cr.originCountry)) = '' OR UPPER(LTRIM(RTRIM(cr.originCountry))) = UPPER(LTRIM(RTRIM(ISNULL(@p_origin_country, '')))))
      AND (cr.originCity IS NULL OR LTRIM(RTRIM(cr.originCity)) = '' OR UPPER(LTRIM(RTRIM(cr.originCity))) = UPPER(LTRIM(RTRIM(ISNULL(@p_origin_city, '')))))
      AND (cr.destinationCity IS NULL OR LTRIM(RTRIM(cr.destinationCity)) = '' OR UPPER(LTRIM(RTRIM(cr.destinationCity))) = UPPER(LTRIM(RTRIM(ISNULL(@p_destination_city, '')))))
      AND (cr.routePattern IS NULL OR LTRIM(RTRIM(cr.routePattern)) = '' OR UPPER(LTRIM(RTRIM(cr.routePattern))) = UPPER(LTRIM(RTRIM(ISNULL(@p_route_pattern, '')))))
      AND (cr.fareClass IS NULL OR LTRIM(RTRIM(cr.fareClass)) = '' OR UPPER(LTRIM(RTRIM(cr.fareClass))) = 'TODAS' OR UPPER(LTRIM(RTRIM(cr.fareClass))) = UPPER(LTRIM(RTRIM(ISNULL(@p_fare_class, '')))))
    ORDER BY
        cr.priorityLevel ASC,
        (
            (CASE WHEN cr.airlineCode IS NOT NULL AND LTRIM(RTRIM(cr.airlineCode)) <> '' THEN (CASE WHEN UPPER(LTRIM(RTRIM(cr.airlineCode))) = 'TODAS' THEN 1 ELSE 2 END) ELSE 0 END) +
            (CASE WHEN cr.routePattern IS NOT NULL AND LTRIM(RTRIM(cr.routePattern)) <> '' THEN 1 ELSE 0 END) +
            (CASE WHEN cr.originCity IS NOT NULL AND LTRIM(RTRIM(cr.originCity)) <> '' THEN 1 ELSE 0 END) +
            (CASE WHEN cr.destinationCity IS NOT NULL AND LTRIM(RTRIM(cr.destinationCity)) <> '' THEN 1 ELSE 0 END) +
            (CASE WHEN cr.fareClass IS NOT NULL AND LTRIM(RTRIM(cr.fareClass)) <> '' AND UPPER(LTRIM(RTRIM(cr.fareClass))) <> 'TODAS' THEN 1 ELSE 0 END) +
            (CASE WHEN cr.zeusConceptCode IS NOT NULL AND LTRIM(RTRIM(cr.zeusConceptCode)) <> '' THEN 1 ELSE 0 END) +
            (CASE WHEN cr.korexProductId IS NOT NULL THEN 1 ELSE 0 END) +
            (CASE WHEN cr.serviceCategory IS NOT NULL AND LTRIM(RTRIM(cr.serviceCategory)) <> '' AND UPPER(LTRIM(RTRIM(cr.serviceCategory))) <> 'TODAS' THEN 1 ELSE 0 END)
        ) DESC,
        cr.id DESC;

    IF @rule_id IS NOT NULL
    BEGIN
        IF @priority_level = 5 AND @p_origin_country IS NOT NULL AND LTRIM(RTRIM(@p_origin_country)) <> '' AND UPPER(LTRIM(RTRIM(@p_origin_country))) <> 'COLOMBIA'
            SET @commission_percent = 0;

        SELECT @rule_id AS rule_id, @rule_name AS rule_name, @priority_level AS priority_level, @commission_percent AS commission_percent, @liquidation_policy AS liquidation_policy;
        RETURN;
    END;

    SELECT NULL AS rule_id, NULL AS rule_name, NULL AS priority_level, CAST(0 AS FLOAT) AS commission_percent, 'ONLY_PAID' AS liquidation_policy;
END;
GO
