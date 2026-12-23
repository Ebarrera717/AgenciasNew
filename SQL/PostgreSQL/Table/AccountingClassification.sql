-- Maestro de Clasificaciones / Plantillas Contables (PostgreSQL)
CREATE TABLE IF NOT EXISTS public."AccountingClassification" (
    id SERIAL PRIMARY KEY,
    code VARCHAR(40) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    treatment VARCHAR(20) NOT NULL DEFAULT 'OWN', -- OWN / INTERMEDIARY / MIXED
    "incomeAccount" VARCHAR(30),
    "costAccount" VARCHAR(30),
    "thirdPartyAccount" VARCHAR(30),
    description VARCHAR(300),
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE public."Product"
ADD COLUMN IF NOT EXISTS "accountingClassificationId" INT;
