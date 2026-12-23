-- ============================================================================
-- AGENCIASNEW - PROCEDIMIENTOS ALMACENADOS Y FUNCIONES EN SQL SERVER (T-SQL)
-- Archivo: SQL/SqlServer/03_Functions_And_SPs.sql
-- Motor: Microsoft SQL Server 2016+ (T-SQL)
-- ============================================================================

SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

-- Safeguards de Columnas para Tablas de Zeus ERP y Korex
IF OBJECT_ID('dbo.Quotation', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Quotation') AND name = 'observations') ALTER TABLE dbo.[Quotation] ADD [observations] NVARCHAR(MAX) NULL;
END;
GO
IF OBJECT_ID('dbo.Invoices', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Invoices') AND name = 'observations') ALTER TABLE dbo.[Invoices] ADD [observations] NVARCHAR(MAX) NULL;
END;
GO
IF OBJECT_ID('dbo.ImpRet', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.ImpRet') AND name = 'in_tipo') ALTER TABLE dbo.ImpRet ADD in_tipo CHAR(1) NULL DEFAULT 'I';
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.ImpRet') AND name = 'bl_contabilizarCxPProvee') ALTER TABLE dbo.ImpRet ADD bl_contabilizarCxPProvee BIT NULL DEFAULT 0;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.ImpRet') AND name = 'bl_contabilizar_proveedor') ALTER TABLE dbo.ImpRet ADD bl_contabilizar_proveedor BIT NULL DEFAULT 0;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.ImpRet') AND name = 'cd_cuenta') ALTER TABLE dbo.ImpRet ADD cd_cuenta VARCHAR(20) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.ImpRet') AND name = 'bl_inactivo') ALTER TABLE dbo.ImpRet ADD bl_inactivo BIT NULL DEFAULT 0;
END;
GO
IF OBJECT_ID('dbo.CotizacionServicios_PaxAdicional', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.CotizacionServicios_PaxAdicional') AND name = 'in_edad') ALTER TABLE dbo.CotizacionServicios_PaxAdicional ADD in_edad INT NULL DEFAULT 0;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.CotizacionServicios_PaxAdicional') AND name = 'cd_tiquete') ALTER TABLE dbo.CotizacionServicios_PaxAdicional ADD cd_tiquete VARCHAR(50) NULL;
END;
GO
IF OBJECT_ID('dbo.FacturaServicios_PaxAdicional', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.FacturaServicios_PaxAdicional') AND name = 'in_edad') ALTER TABLE dbo.FacturaServicios_PaxAdicional ADD in_edad INT NULL DEFAULT 0;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.FacturaServicios_PaxAdicional') AND name = 'cd_tiquete') ALTER TABLE dbo.FacturaServicios_PaxAdicional ADD cd_tiquete VARCHAR(50) NULL;
END;
GO
IF OBJECT_ID('dbo.CotizacionServicios', 'U') IS NOT NULL AND NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.CotizacionServicios') AND name = 'in_EdadPax')
    ALTER TABLE dbo.CotizacionServicios ADD in_EdadPax INT NULL DEFAULT 0;
GO
IF OBJECT_ID('dbo.Fac_Servicios', 'U') IS NOT NULL AND NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Fac_Servicios') AND name = 'in_EdadPax')
    ALTER TABLE dbo.Fac_Servicios ADD in_EdadPax INT NULL DEFAULT 0;
GO
IF OBJECT_ID('dbo.TiposServicios', 'U') IS NOT NULL AND NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.TiposServicios') AND name = 'cd_cuenta') ALTER TABLE dbo.TiposServicios ADD cd_cuenta VARCHAR(20) NULL;
GO
IF OBJECT_ID('dbo.Facturas', 'U') IS NOT NULL AND NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Facturas') AND name = 'cd_vendedor') ALTER TABLE dbo.Facturas ADD cd_vendedor VARCHAR(25) NULL;
GO
IF OBJECT_ID('dbo.Facturas', 'U') IS NOT NULL AND NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Facturas') AND name = 'id_tiqueteador') ALTER TABLE dbo.Facturas ADD id_tiqueteador INT NULL;
GO
IF OBJECT_ID('dbo.ConceptoFacturacion', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.ConceptoFacturacion') AND name = 'id_TiposConceptoFacturacion') ALTER TABLE dbo.ConceptoFacturacion ADD id_TiposConceptoFacturacion INT NULL DEFAULT 2;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.ConceptoFacturacion') AND name = 'cd_cuenta') ALTER TABLE dbo.ConceptoFacturacion ADD cd_cuenta VARCHAR(20) NULL;
END;
GO
IF OBJECT_ID('dbo.PROVEEDORES', 'U') IS NOT NULL AND NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.PROVEEDORES') AND name = 'bl_inactivo') ALTER TABLE dbo.PROVEEDORES ADD bl_inactivo BIT NULL DEFAULT 0;
GO
IF OBJECT_ID('dbo.MAEVENDE', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.MAEVENDE') AND name = 'IDVENDE') ALTER TABLE dbo.MAEVENDE ADD IDVENDE VARCHAR(20) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.MAEVENDE') AND name = 'Deshabilitado') ALTER TABLE dbo.MAEVENDE ADD Deshabilitado BIT NULL DEFAULT 0;
END;
GO
IF OBJECT_ID('dbo.CLIENTES', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.CLIENTES') AND name = 'bl_inactivo') ALTER TABLE dbo.CLIENTES ADD bl_inactivo BIT NULL DEFAULT 0;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.CLIENTES') AND name = 'IDVENDE') ALTER TABLE dbo.CLIENTES ADD IDVENDE VARCHAR(20) NULL;
END;
GO
IF OBJECT_ID('dbo.Tiqueteadores', 'U') IS NOT NULL AND NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Tiqueteadores') AND name = 'bl_inactivo') ALTER TABLE dbo.Tiqueteadores ADD bl_inactivo BIT NULL DEFAULT 0;
GO
IF OBJECT_ID('dbo.TipoVenta', 'U') IS NOT NULL AND NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.TipoVenta') AND name = 'bl_inactivo') ALTER TABLE dbo.TipoVenta ADD bl_inactivo BIT NULL DEFAULT 0;
GO
IF OBJECT_ID('dbo.CargosDesc', 'U') IS NOT NULL AND NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.CargosDesc') AND name = 'cd_cuenta') ALTER TABLE dbo.CargosDesc ADD cd_cuenta VARCHAR(20) NULL;
GO
IF OBJECT_ID('dbo.VariableDefinicionMaestro', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.VariableDefinicionMaestro') AND name = 'IDEN') ALTER TABLE dbo.VariableDefinicionMaestro ADD IDEN INT NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.VariableDefinicionMaestro') AND name = 'Codigo') ALTER TABLE dbo.VariableDefinicionMaestro ADD Codigo VARCHAR(50) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.VariableDefinicionMaestro') AND name = 'Nombre') ALTER TABLE dbo.VariableDefinicionMaestro ADD Nombre VARCHAR(250) NULL;
END;
GO
IF OBJECT_ID('dbo.VariableDefinicion', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.VariableDefinicion') AND name = 'IDEN') ALTER TABLE dbo.VariableDefinicion ADD IDEN INT NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.VariableDefinicion') AND name = 'Codigo') ALTER TABLE dbo.VariableDefinicion ADD Codigo VARCHAR(50) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.VariableDefinicion') AND name = 'Nombre') ALTER TABLE dbo.VariableDefinicion ADD Nombre VARCHAR(250) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.VariableDefinicion') AND name = 'Descripcion') ALTER TABLE dbo.VariableDefinicion ADD Descripcion VARCHAR(500) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.VariableDefinicion') AND name = 'Presentacion') ALTER TABLE dbo.VariableDefinicion ADD Presentacion VARCHAR(250) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.VariableDefinicion') AND name = 'TipoDato') ALTER TABLE dbo.VariableDefinicion ADD TipoDato VARCHAR(50) NULL;
END;
GO

-- Safeguards para tablas maestras
IF OBJECT_ID('dbo.Branch', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Branch') AND name = 'createdAt') ALTER TABLE dbo.[Branch] ADD [createdAt] DATETIME2 NULL DEFAULT GETDATE();
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Branch') AND name = 'updatedAt') ALTER TABLE dbo.[Branch] ADD [updatedAt] DATETIME2 NULL;
END;
GO
IF OBJECT_ID('dbo.Implant', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Implant') AND name = 'createdAt') ALTER TABLE dbo.[Implant] ADD [createdAt] DATETIME2 NULL DEFAULT GETDATE();
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Implant') AND name = 'updatedAt') ALTER TABLE dbo.[Implant] ADD [updatedAt] DATETIME2 NULL;
END;
GO
IF OBJECT_ID('dbo.Seller', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Seller') AND name = 'createdAt') ALTER TABLE dbo.[Seller] ADD [createdAt] DATETIME2 NULL DEFAULT GETDATE();
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Seller') AND name = 'updatedAt') ALTER TABLE dbo.[Seller] ADD [updatedAt] DATETIME2 NULL;
END;
GO
IF OBJECT_ID('dbo.TicketPrinter', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.TicketPrinter') AND name = 'createdAt') ALTER TABLE dbo.[TicketPrinter] ADD [createdAt] DATETIME2 NULL DEFAULT GETDATE();
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.TicketPrinter') AND name = 'updatedAt') ALTER TABLE dbo.[TicketPrinter] ADD [updatedAt] DATETIME2 NULL;
END;
GO
IF OBJECT_ID('dbo.ChargeAndTax', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.ChargeAndTax') AND name = 'inNationality') ALTER TABLE dbo.[ChargeAndTax] ADD [inNationality] INT NULL DEFAULT 1;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.ChargeAndTax') AND name = 'createdAt') ALTER TABLE dbo.[ChargeAndTax] ADD [createdAt] DATETIME2 NULL DEFAULT GETDATE();
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.ChargeAndTax') AND name = 'updatedAt') ALTER TABLE dbo.[ChargeAndTax] ADD [updatedAt] DATETIME2 NULL;
END;
GO
IF OBJECT_ID('dbo.Client', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Client') AND name = 'createdAt') ALTER TABLE dbo.[Client] ADD [createdAt] DATETIME2 NULL DEFAULT GETDATE();
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Client') AND name = 'updatedAt') ALTER TABLE dbo.[Client] ADD [updatedAt] DATETIME2 NULL;
END;
GO
IF OBJECT_ID('dbo.Provider', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Provider') AND name = 'createdAt') ALTER TABLE dbo.[Provider] ADD [createdAt] DATETIME2 NULL DEFAULT GETDATE();
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Provider') AND name = 'updatedAt') ALTER TABLE dbo.[Provider] ADD [updatedAt] DATETIME2 NULL;
END;
GO
IF OBJECT_ID('dbo.ProviderType', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.ProviderType') AND name = 'createdAt') ALTER TABLE dbo.[ProviderType] ADD [createdAt] DATETIME2 NULL DEFAULT GETDATE();
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.ProviderType') AND name = 'updatedAt') ALTER TABLE dbo.[ProviderType] ADD [updatedAt] DATETIME2 NULL;
END;
GO
IF OBJECT_ID('dbo.Product', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Product') AND name = 'createdAt') ALTER TABLE dbo.[Product] ADD [createdAt] DATETIME2 NULL DEFAULT GETDATE();
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Product') AND name = 'updatedAt') ALTER TABLE dbo.[Product] ADD [updatedAt] DATETIME2 NULL;
END;
GO
IF OBJECT_ID('dbo.Prestadora', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Prestadora') AND name = 'createdAt') ALTER TABLE dbo.[Prestadora] ADD [createdAt] DATETIME2 NULL DEFAULT GETDATE();
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Prestadora') AND name = 'updatedAt') ALTER TABLE dbo.[Prestadora] ADD [updatedAt] DATETIME2 NULL;
END;
GO
IF OBJECT_ID('dbo.MasterVariable', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.MasterVariable') AND name = 'createdAt') ALTER TABLE dbo.[MasterVariable] ADD [createdAt] DATETIME2 NULL DEFAULT GETDATE();
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.MasterVariable') AND name = 'updatedAt') ALTER TABLE dbo.[MasterVariable] ADD [updatedAt] DATETIME2 NULL;
END;
GO
IF OBJECT_ID('dbo.SystemParameter', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.SystemParameter') AND name = 'createdAt') ALTER TABLE dbo.[SystemParameter] ADD [createdAt] DATETIME2 NULL DEFAULT GETDATE();
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.SystemParameter') AND name = 'updatedAt') ALTER TABLE dbo.[SystemParameter] ADD [updatedAt] DATETIME2 NULL;
END;
GO

-- Salvaguardas de DraftWork, QuotationStateHistory y Protección de Cotizaciones
IF OBJECT_ID('dbo.DraftWork', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.[DraftWork] (
        id INT IDENTITY(1,1) PRIMARY KEY,
        userId INT NOT NULL,
        module NVARCHAR(50) NOT NULL,
        contextKey NVARCHAR(100) NOT NULL,
        payload NVARCHAR(MAX) NOT NULL,
        version INT DEFAULT 1 NOT NULL,
        baseUpdatedAt DATETIME NULL,
        createdAt DATETIME DEFAULT GETDATE() NOT NULL,
        updatedAt DATETIME DEFAULT GETDATE() NOT NULL,
        CONSTRAINT UQ_DraftWork_user_module_key UNIQUE (userId, module, contextKey)
    );
    CREATE INDEX IX_DraftWork_userId ON dbo.[DraftWork] (userId);
END;
GO

IF OBJECT_ID('dbo.QuotationStateHistory', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.QuotationStateHistory') AND name = 'previousState')
        ALTER TABLE dbo.[QuotationStateHistory] ADD previousState NVARCHAR(25) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.QuotationStateHistory') AND name = 'reason')
        ALTER TABLE dbo.[QuotationStateHistory] ADD reason NVARCHAR(MAX) NULL;
END;
GO

IF OBJECT_ID('dbo.QuotationState', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT 1 FROM dbo.[QuotationState] WHERE UPPER(LTRIM(RTRIM(code))) = 'ANULADA' OR UPPER(LTRIM(RTRIM(name))) = 'ANULADA')
    BEGIN
        INSERT INTO dbo.[QuotationState] (code, name, createdAt)
        VALUES (N'Anulada', N'Anulada', GETDATE());
    END;
END;
GO

IF OBJECT_ID('dbo.Quotation', 'U') IS NOT NULL
BEGIN
    IF EXISTS (SELECT 1 FROM sys.triggers WHERE name = 'trg_prevent_quotation_delete')
        DROP TRIGGER trg_prevent_quotation_delete;
    EXEC('
    CREATE TRIGGER trg_prevent_quotation_delete
    ON dbo.[Quotation]
    INSTEAD OF DELETE
    AS
    BEGIN
        SET NOCOUNT ON;
        IF SESSION_CONTEXT(N''korex_allow_quotation_delete'') = N''true''
        BEGIN
            DELETE q
            FROM dbo.[Quotation] q
            INNER JOIN deleted d ON q.id = d.id;
            RETURN;
        END;

        RAISERROR (''OPERACIÓN PROHIBIDA: Las cotizaciones generadas y guardadas en Korex nunca pueden eliminarse físicamente de la base de datos. Utilice la función de Anulación.'', 16, 1);
        ROLLBACK TRANSACTION;
    END;
    ');
END;
GO

-- ============================================================================
-- MÓDULO DE COMISIONES POR VENDEDORES (SQL SERVER)
-- ============================================================================
IF OBJECT_ID('dbo.SellerClassification', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.[SellerClassification] (
        id INT IDENTITY(1,1) PRIMARY KEY,
        code NVARCHAR(50) NOT NULL UNIQUE,
        name NVARCHAR(150) NOT NULL,
        description NVARCHAR(MAX) NULL,
        isActive BIT DEFAULT 1 NOT NULL,
        createdBy INT NULL,
        createdAt DATETIME DEFAULT GETDATE() NOT NULL,
        updatedAt DATETIME DEFAULT GETDATE() NOT NULL
    );
END;
GO

IF OBJECT_ID('dbo.Seller', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Seller') AND name = 'classificationId')
        ALTER TABLE dbo.[Seller] ADD [classificationId] INT NULL;
END;
GO

IF OBJECT_ID('dbo.CommissionRule', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.[CommissionRule] (
        id INT IDENTITY(1,1) PRIMARY KEY,
        name NVARCHAR(200) NOT NULL,
        priorityLevel INT DEFAULT 5 NOT NULL,
        sellerId INT NULL,
        classificationId INT NULL,
        airlineCode NVARCHAR(50) NULL,
        airlineNationality NVARCHAR(30) NULL,
        zeusConceptCode NVARCHAR(50) NULL,
        korexProductId INT NULL,
        serviceCategory NVARCHAR(30) NULL,
        originCountry NVARCHAR(100) NULL,
        originCity NVARCHAR(100) NULL,
        destinationCity NVARCHAR(100) NULL,
        routePattern NVARCHAR(200) NULL,
        fareClass NVARCHAR(50) NULL,
        commissionPercent FLOAT DEFAULT 0 NOT NULL,
        liquidationPolicy NVARCHAR(30) DEFAULT 'ONLY_PAID' NOT NULL,
        validFrom DATETIME NOT NULL,
        validTo DATETIME NULL,
        isActive BIT DEFAULT 1 NOT NULL,
        createdBy INT NOT NULL,
        updatedBy INT NULL,
        createdAt DATETIME DEFAULT GETDATE() NOT NULL,
        updatedAt DATETIME DEFAULT GETDATE() NOT NULL
    );
    CREATE INDEX idx_commission_rule_priority ON dbo.[CommissionRule] (priorityLevel, isActive);
    CREATE INDEX idx_commission_rule_seller ON dbo.[CommissionRule] (sellerId);
    CREATE INDEX idx_commission_rule_class ON dbo.[CommissionRule] (classificationId);
    CREATE INDEX idx_commission_rule_dates ON dbo.[CommissionRule] (validFrom, validTo);
END;
GO

IF OBJECT_ID('dbo.CommissionRuleHistory', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.[CommissionRuleHistory] (
        id INT IDENTITY(1,1) PRIMARY KEY,
        ruleId INT NOT NULL,
        action NVARCHAR(30) NOT NULL,
        previousData NVARCHAR(MAX) NULL,
        newData NVARCHAR(MAX) NULL,
        reason NVARCHAR(MAX) NULL,
        userId INT NOT NULL,
        createdAt DATETIME DEFAULT GETDATE() NOT NULL
    );
    CREATE INDEX idx_commission_rule_hist_rule ON dbo.[CommissionRuleHistory] (ruleId);
END;
GO

IF OBJECT_ID('dbo.CommissionOperation', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.[CommissionOperation] (
        id INT IDENTITY(1,1) PRIMARY KEY,
        operationKey NVARCHAR(255) NOT NULL UNIQUE,
        sourceSystem NVARCHAR(20) NOT NULL,
        sourceInvoiceId NVARCHAR(100) NULL,
        sourceLineId NVARCHAR(100) NULL,
        invoiceNumber NVARCHAR(100) NOT NULL,
        invoiceDate DATETIME NOT NULL,
        ticketOrService NVARCHAR(255) NOT NULL,
        passengerName NVARCHAR(255) NULL,
        providerName NVARCHAR(255) NULL,
        airlineCode NVARCHAR(50) NULL,
        airlineNation NVARCHAR(30) NULL,
        originCity NVARCHAR(100) NULL,
        destinationCity NVARCHAR(100) NULL,
        originCountry NVARCHAR(100) NULL,
        routeDescription NVARCHAR(255) NULL,
        fareClass NVARCHAR(50) NULL,
        serviceCategory NVARCHAR(30) NOT NULL,
        serviceTypeName NVARCHAR(150) NULL,
        zeusConceptCode NVARCHAR(50) NULL,
        korexProductId INT NULL,
        sellerId INT NULL,
        sellerCode NVARCHAR(50) NULL,
        sellerName NVARCHAR(200) NULL,
        classificationId INT NULL,
        fareAmount FLOAT DEFAULT 0 NOT NULL,
        totalInvoice FLOAT DEFAULT 0 NOT NULL,
        pendingBalance FLOAT DEFAULT 0 NOT NULL,
        portfolioStatus NVARCHAR(30) DEFAULT 'EN_CARTERA' NOT NULL,
        appliedRuleId INT NULL,
        appliedPercent FLOAT DEFAULT 0 NOT NULL,
        commissionAmount FLOAT DEFAULT 0 NOT NULL,
        liquidationStatus NVARCHAR(30) DEFAULT 'PENDIENTE' NOT NULL,
        liquidationPeriod NVARCHAR(100) NULL,
        paymentStatus NVARCHAR(30) DEFAULT 'NO_APLICA' NOT NULL,
        calculatedAt DATETIME DEFAULT GETDATE() NOT NULL,
        createdAt DATETIME DEFAULT GETDATE() NOT NULL,
        updatedAt DATETIME DEFAULT GETDATE() NOT NULL
    );
    CREATE INDEX idx_comm_op_invoice ON dbo.[CommissionOperation] (invoiceNumber);
    CREATE INDEX idx_comm_op_seller ON dbo.[CommissionOperation] (sellerCode, sellerId);
    CREATE INDEX idx_comm_op_status ON dbo.[CommissionOperation] (portfolioStatus, liquidationStatus);
    CREATE INDEX idx_comm_op_category ON dbo.[CommissionOperation] (serviceCategory);
    CREATE INDEX idx_comm_op_date ON dbo.[CommissionOperation] (invoiceDate);
END;
GO

IF OBJECT_ID('dbo.CommissionOperation', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.CommissionOperation') AND name = 'serviceTypeName')
        ALTER TABLE dbo.[CommissionOperation] ADD [serviceTypeName] NVARCHAR(150) NULL;
END;
GO

IF OBJECT_ID('dbo.User', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.User') AND name = 'canAccessCommissions')
        ALTER TABLE dbo.[User] ADD [canAccessCommissions] BIT NULL CONSTRAINT DF_User_CanAccessCommissions DEFAULT 0;
END;
GO

IF OBJECT_ID('dbo.CommissionLiquidation', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.[CommissionLiquidation] (
        id INT IDENTITY(1,1) PRIMARY KEY,
        liquidationNumber NVARCHAR(100) NOT NULL UNIQUE,
        sourceSystem NVARCHAR(20) DEFAULT 'ZEUS' NOT NULL,
        sellerId INT NULL,
        sellerCode NVARCHAR(50) NULL,
        sellerName NVARCHAR(200) NOT NULL,
        periodType NVARCHAR(30) NOT NULL,
        periodStart DATETIME NOT NULL,
        periodEnd DATETIME NOT NULL,
        periodLabel NVARCHAR(150) NOT NULL,
        status NVARCHAR(30) DEFAULT 'ACTIVA' NOT NULL,
        isZeroLiquidation BIT DEFAULT 0 NOT NULL,
        zeroReason NVARCHAR(MAX) NULL,
        observations NVARCHAR(MAX) NULL,
        totalFare FLOAT DEFAULT 0 NOT NULL,
        totalCommission FLOAT DEFAULT 0 NOT NULL,
        totalPaid FLOAT DEFAULT 0 NOT NULL,
        pendingPayment FLOAT DEFAULT 0 NOT NULL,
        paymentStatus NVARCHAR(30) DEFAULT 'PENDIENTE' NOT NULL,
        parentLiquidationId INT NULL,
        reversalId INT NULL,
        createdBy INT NOT NULL,
        createdAt DATETIME DEFAULT GETDATE() NOT NULL,
        updatedAt DATETIME DEFAULT GETDATE() NOT NULL
    );
    CREATE INDEX idx_comm_liq_seller ON dbo.[CommissionLiquidation] (sellerId, sellerCode);
    CREATE INDEX idx_comm_liq_status ON dbo.[CommissionLiquidation] (status, paymentStatus);
    CREATE INDEX idx_comm_liq_period ON dbo.[CommissionLiquidation] (periodStart, periodEnd);
END;
GO

IF OBJECT_ID('dbo.CommissionLiquidationDetail', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.[CommissionLiquidationDetail] (
        id INT IDENTITY(1,1) PRIMARY KEY,
        liquidationId INT NOT NULL REFERENCES dbo.[CommissionLiquidation](id),
        operationId INT NOT NULL REFERENCES dbo.[CommissionOperation](id),
        invoiceNumber NVARCHAR(100) NOT NULL,
        ticketOrService NVARCHAR(255) NOT NULL,
        sellerCode NVARCHAR(50) NULL,
        providerName NVARCHAR(255) NULL,
        serviceCategory NVARCHAR(30) NOT NULL,
        fareAmount FLOAT DEFAULT 0 NOT NULL,
        appliedRuleId INT NULL,
        appliedPercent FLOAT DEFAULT 0 NOT NULL,
        commissionAmount FLOAT DEFAULT 0 NOT NULL,
        originalPercent FLOAT NULL,
        originalAmount FLOAT NULL,
        adjustmentReason NVARCHAR(MAX) NULL,
        adjustedBy INT NULL,
        adjustedAt DATETIME NULL,
        createdAt DATETIME DEFAULT GETDATE() NOT NULL
    );
    CREATE INDEX idx_comm_liq_det_liq ON dbo.[CommissionLiquidationDetail] (liquidationId);
    CREATE INDEX idx_comm_liq_det_op ON dbo.[CommissionLiquidationDetail] (operationId);
END;
GO

IF OBJECT_ID('dbo.CommissionLiquidationAdjustment', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.[CommissionLiquidationAdjustment] (
        id INT IDENTITY(1,1) PRIMARY KEY,
        liquidationId INT NOT NULL,
        liquidationDetailId INT NULL,
        previousPercent FLOAT NOT NULL,
        newPercent FLOAT NOT NULL,
        previousAmount FLOAT NOT NULL,
        newAmount FLOAT NOT NULL,
        reason NVARCHAR(MAX) NOT NULL,
        userId INT NOT NULL,
        createdAt DATETIME DEFAULT GETDATE() NOT NULL
    );
    CREATE INDEX idx_comm_adj_liq ON dbo.[CommissionLiquidationAdjustment] (liquidationId);
END;
GO

IF OBJECT_ID('dbo.CommissionReversal', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.[CommissionReversal] (
        id INT IDENTITY(1,1) PRIMARY KEY,
        reversalNumber NVARCHAR(100) NOT NULL UNIQUE,
        liquidationId INT NOT NULL REFERENCES dbo.[CommissionLiquidation](id),
        reason NVARCHAR(MAX) NOT NULL,
        authorizedBy INT NOT NULL,
        createdBy INT NOT NULL,
        createdAt DATETIME DEFAULT GETDATE() NOT NULL
    );
    CREATE INDEX idx_comm_rev_liq ON dbo.[CommissionReversal] (liquidationId);
END;
GO

IF OBJECT_ID('dbo.CommissionPayment', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.[CommissionPayment] (
        id INT IDENTITY(1,1) PRIMARY KEY,
        paymentNumber NVARCHAR(100) NOT NULL UNIQUE,
        liquidationId INT NOT NULL REFERENCES dbo.[CommissionLiquidation](id),
        sellerId INT NULL,
        sellerCode NVARCHAR(50) NULL,
        paymentDate DATETIME NOT NULL,
        amount FLOAT NOT NULL,
        paymentMethod NVARCHAR(100) NOT NULL,
        reference NVARCHAR(150) NULL,
        notes NVARCHAR(MAX) NULL,
        isAdjustment BIT DEFAULT 0 NOT NULL,
        createdBy INT NOT NULL,
        createdAt DATETIME DEFAULT GETDATE() NOT NULL
    );
    CREATE INDEX idx_comm_pay_liq ON dbo.[CommissionPayment] (liquidationId);
    CREATE INDEX idx_comm_pay_seller ON dbo.[CommissionPayment] (sellerId, sellerCode);
END;
GO

IF OBJECT_ID('dbo.CommissionEmailLog', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.[CommissionEmailLog] (
        id INT IDENTITY(1,1) PRIMARY KEY,
        liquidationId INT NULL,
        sellerId INT NULL,
        sellerCode NVARCHAR(50) NULL,
        recipientEmail NVARCHAR(255) NOT NULL,
        periodLabel NVARCHAR(150) NULL,
        attachmentType NVARCHAR(20) NOT NULL,
        attachmentName NVARCHAR(255) NOT NULL,
        status NVARCHAR(30) NOT NULL,
        errorMessage NVARCHAR(MAX) NULL,
        sentBy INT NOT NULL,
        sentAt DATETIME DEFAULT GETDATE() NOT NULL
    );
    CREATE INDEX idx_comm_email_liq ON dbo.[CommissionEmailLog] (liquidationId);
END;
GO

IF OBJECT_ID('dbo.CommissionAuditLog', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.[CommissionAuditLog] (
        id INT IDENTITY(1,1) PRIMARY KEY,
        userId INT NOT NULL,
        operation NVARCHAR(80) NOT NULL,
        entityType NVARCHAR(80) NOT NULL,
        entityId NVARCHAR(100) NULL,
        previousValues NVARCHAR(MAX) NULL,
        newValues NVARCHAR(MAX) NULL,
        reason NVARCHAR(MAX) NULL,
        createdAt DATETIME DEFAULT GETDATE() NOT NULL
    );
    CREATE INDEX idx_comm_audit_entity ON dbo.[CommissionAuditLog] (entityType, entityId);
    CREATE INDEX idx_comm_audit_user ON dbo.[CommissionAuditLog] (userId);
END;
GO

IF OBJECT_ID('dbo.SystemParameter', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT 1 FROM dbo.[SystemParameter] WHERE code = 'ComisionesFuenteOrigen')
        INSERT INTO dbo.[SystemParameter] (code, name, value) VALUES ('ComisionesFuenteOrigen', 'Fuente de Origen Comisiones (ZEUS/KOREX)', 'ZEUS');
    IF NOT EXISTS (SELECT 1 FROM dbo.[SystemParameter] WHERE code = 'ComisionesPoliticaCartera')
        INSERT INTO dbo.[SystemParameter] (code, name, value) VALUES ('ComisionesPoliticaCartera', 'Política de Cartera Comisiones (ONLY_PAID/ALLOW_PENDING)', 'ONLY_PAID');
END;
GO

IF OBJECT_ID('dbo.Menu', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT 1 FROM dbo.[Menu] WHERE code = 'COMISIONES')
        INSERT INTO dbo.[Menu] (code, name, parent, action, activo) VALUES ('COMISIONES', 'Comisiones', NULL, '/dashboard/commissions', 1);
END;
GO

IF OBJECT_ID('dbo.CommissionLiquidation', 'U') IS NOT NULL
BEGIN
    IF EXISTS (SELECT 1 FROM sys.triggers WHERE name = 'trg_prevent_comm_liq_delete') DROP TRIGGER trg_prevent_comm_liq_delete;
    EXEC('CREATE TRIGGER trg_prevent_comm_liq_delete ON dbo.[CommissionLiquidation] INSTEAD OF DELETE AS BEGIN SET NOCOUNT ON; RAISERROR (''OPERACIÓN PROHIBIDA: No se pueden eliminar liquidaciones históricas.'', 16, 1); ROLLBACK TRANSACTION; END;');
END;
GO

IF OBJECT_ID('dbo.CommissionLiquidationDetail', 'U') IS NOT NULL
BEGIN
    IF EXISTS (SELECT 1 FROM sys.triggers WHERE name = 'trg_prevent_comm_liq_det_delete') DROP TRIGGER trg_prevent_comm_liq_det_delete;
    EXEC('CREATE TRIGGER trg_prevent_comm_liq_det_delete ON dbo.[CommissionLiquidationDetail] INSTEAD OF DELETE AS BEGIN SET NOCOUNT ON; RAISERROR (''OPERACIÓN PROHIBIDA: No se pueden eliminar detalles de liquidaciones históricas.'', 16, 1); ROLLBACK TRANSACTION; END;');
END;
GO

IF OBJECT_ID('dbo.CommissionReversal', 'U') IS NOT NULL
BEGIN
    IF EXISTS (SELECT 1 FROM sys.triggers WHERE name = 'trg_prevent_comm_rev_delete') DROP TRIGGER trg_prevent_comm_rev_delete;
    EXEC('CREATE TRIGGER trg_prevent_comm_rev_delete ON dbo.[CommissionReversal] INSTEAD OF DELETE AS BEGIN SET NOCOUNT ON; RAISERROR (''OPERACIÓN PROHIBIDA: No se pueden eliminar reversiones históricas.'', 16, 1); ROLLBACK TRANSACTION; END;');
END;
GO

IF OBJECT_ID('dbo.CommissionPayment', 'U') IS NOT NULL
BEGIN
    IF EXISTS (SELECT 1 FROM sys.triggers WHERE name = 'trg_prevent_comm_pay_delete') DROP TRIGGER trg_prevent_comm_pay_delete;
    EXEC('CREATE TRIGGER trg_prevent_comm_pay_delete ON dbo.[CommissionPayment] INSTEAD OF DELETE AS BEGIN SET NOCOUNT ON; RAISERROR (''OPERACIÓN PROHIBIDA: No se pueden eliminar pagos históricos.'', 16, 1); ROLLBACK TRANSACTION; END;');
END;
GO

-- Safeguards para dbo.TransactionConsecutive
IF OBJECT_ID('dbo.TransactionConsecutive', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.TransactionConsecutive') AND name = 'padding') ALTER TABLE dbo.[TransactionConsecutive] ADD [padding] INT NULL DEFAULT 4;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.TransactionConsecutive') AND name = 'updatedAt') ALTER TABLE dbo.[TransactionConsecutive] ADD [updatedAt] DATETIME2 NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.TransactionConsecutive') AND name = 'createdAt') ALTER TABLE dbo.[TransactionConsecutive] ADD [createdAt] DATETIME2 NULL DEFAULT GETDATE();
END;
GO

-- Safeguards para dbo.Invoices y detalles
IF OBJECT_ID('dbo.Invoices', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Invoices') AND name = 'fuente') ALTER TABLE dbo.Invoices ADD fuente VARCHAR(20) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Invoices') AND name = 'serie') ALTER TABLE dbo.Invoices ADD serie VARCHAR(20) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Invoices') AND name = 'consecutivo') ALTER TABLE dbo.Invoices ADD consecutivo VARCHAR(50) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Invoices') AND name = 'isExcelImport') ALTER TABLE dbo.Invoices ADD isExcelImport BIT NULL DEFAULT 0;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Invoices') AND name = 'zeusInvoiceNumber') ALTER TABLE dbo.Invoices ADD zeusInvoiceNumber VARCHAR(100) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Invoices') AND name = 'state') ALTER TABLE dbo.Invoices ADD state VARCHAR(50) NULL DEFAULT 'NUEVO';
END;
GO
IF OBJECT_ID('dbo.InvoicesProductPayment', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProductPayment') AND name = 'creditCardId') ALTER TABLE dbo.InvoicesProductPayment ADD creditCardId INT NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProductPayment') AND name = 'authorizationCode') ALTER TABLE dbo.InvoicesProductPayment ADD authorizationCode VARCHAR(100) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProductPayment') AND name = 'voucher') ALTER TABLE dbo.InvoicesProductPayment ADD voucher VARCHAR(100) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProductPayment') AND name = 'cardNumber') ALTER TABLE dbo.InvoicesProductPayment ADD cardNumber VARCHAR(50) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProductPayment') AND name = 'expirationDate') ALTER TABLE dbo.InvoicesProductPayment ADD expirationDate VARCHAR(50) NULL;
END;
GO
IF OBJECT_ID('dbo.InvoicesProduct', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProduct') AND name = 'ticketCode') ALTER TABLE dbo.InvoicesProduct ADD ticketCode VARCHAR(100) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProduct') AND name = 'mainTaxId') ALTER TABLE dbo.InvoicesProduct ADD mainTaxId INT NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProduct') AND name = 'inNationality') ALTER TABLE dbo.InvoicesProduct ADD inNationality INT NULL DEFAULT 1;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProduct') AND name = 'servicios') ALTER TABLE dbo.InvoicesProduct ADD servicios VARCHAR(MAX) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProduct') AND name = 'descripcion') ALTER TABLE dbo.InvoicesProduct ADD descripcion VARCHAR(MAX) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProduct') AND name = 'itinerary') ALTER TABLE dbo.InvoicesProduct ADD itinerary VARCHAR(MAX) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProduct') AND name = 'class') ALTER TABLE dbo.InvoicesProduct ADD class VARCHAR(50) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProduct') AND name = 'airline') ALTER TABLE dbo.InvoicesProduct ADD airline VARCHAR(100) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProduct') AND name = 'ticketTypeId') ALTER TABLE dbo.InvoicesProduct ADD ticketTypeId INT NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProduct') AND name = 'providerDueDate') ALTER TABLE dbo.InvoicesProduct ADD providerDueDate DATETIME2 NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProduct') AND name = 'providerInvoice') ALTER TABLE dbo.InvoicesProduct ADD providerInvoice VARCHAR(100) NULL;
END;
GO
IF OBJECT_ID('dbo.InvoicesProductTax', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProductTax') AND name = 'rate') ALTER TABLE dbo.InvoicesProductTax ADD rate FLOAT NULL DEFAULT 0;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProductTax') AND name = 'explicitAmount') ALTER TABLE dbo.InvoicesProductTax ADD explicitAmount FLOAT NULL DEFAULT 0;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProductTax') AND name = 'valueSnapshot') ALTER TABLE dbo.InvoicesProductTax ADD valueSnapshot FLOAT NULL DEFAULT 0;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProductTax') AND name = 'valueTypeSnapshot') ALTER TABLE dbo.InvoicesProductTax ADD valueTypeSnapshot VARCHAR(50) NULL DEFAULT 'PERCENTAGE';
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProductTax') AND name = 'isMain') ALTER TABLE dbo.InvoicesProductTax ADD isMain BIT NULL DEFAULT 0;
    IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProductTax') AND name = 'valueSnapshot' AND is_nullable = 0) EXEC(N'ALTER TABLE dbo.InvoicesProductTax ALTER COLUMN valueSnapshot FLOAT NULL;');
    IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProductTax') AND name = 'valueTypeSnapshot' AND is_nullable = 0) EXEC(N'ALTER TABLE dbo.InvoicesProductTax ALTER COLUMN valueTypeSnapshot VARCHAR(50) NULL;');
END;
GO
IF OBJECT_ID('dbo.QuotationProductTax', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.QuotationProductTax') AND name = 'rate') ALTER TABLE dbo.QuotationProductTax ADD rate FLOAT NULL DEFAULT 0;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.QuotationProductTax') AND name = 'valueSnapshot') ALTER TABLE dbo.QuotationProductTax ADD valueSnapshot FLOAT NULL DEFAULT 0;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.QuotationProductTax') AND name = 'valueTypeSnapshot') ALTER TABLE dbo.QuotationProductTax ADD valueTypeSnapshot VARCHAR(50) NULL DEFAULT 'PERCENTAGE';
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.QuotationProductTax') AND name = 'isMain') ALTER TABLE dbo.QuotationProductTax ADD isMain BIT NULL DEFAULT 0;
    IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.QuotationProductTax') AND name = 'valueSnapshot' AND is_nullable = 0) EXEC(N'ALTER TABLE dbo.QuotationProductTax ALTER COLUMN valueSnapshot FLOAT NULL;');
    IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.QuotationProductTax') AND name = 'valueTypeSnapshot' AND is_nullable = 0) EXEC(N'ALTER TABLE dbo.QuotationProductTax ALTER COLUMN valueTypeSnapshot VARCHAR(50) NULL;');
END;
GO
IF OBJECT_ID('dbo.InvoicesProductVariable', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProductVariable') AND name = 'masterVariableId') ALTER TABLE dbo.InvoicesProductVariable ADD masterVariableId INT NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProductVariable') AND name = 'value') ALTER TABLE dbo.InvoicesProductVariable ADD value VARCHAR(MAX) NULL;
END;
GO
IF OBJECT_ID('dbo.InvoicesProductPasenger', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProductPasenger') AND name = 'name') ALTER TABLE dbo.InvoicesProductPasenger ADD name VARCHAR(250) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProductPasenger') AND name = 'document') ALTER TABLE dbo.InvoicesProductPasenger ADD document VARCHAR(50) NULL;
END;
GO
IF OBJECT_ID('dbo.TicketType', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.TicketType') AND name = 'createdAt') ALTER TABLE dbo.[TicketType] ADD [createdAt] DATETIME2 NULL DEFAULT GETDATE();
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.TicketType') AND name = 'updatedAt') ALTER TABLE dbo.[TicketType] ADD [updatedAt] DATETIME2 NULL;
END;
GO
IF OBJECT_ID('dbo.InvoicesProductItinerary', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProductItinerary') AND name = 'orden') ALTER TABLE dbo.InvoicesProductItinerary ADD orden INT NULL DEFAULT 1;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProductItinerary') AND name = 'origin') ALTER TABLE dbo.InvoicesProductItinerary ADD origin VARCHAR(10) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProductItinerary') AND name = 'destination') ALTER TABLE dbo.InvoicesProductItinerary ADD destination VARCHAR(10) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProductItinerary') AND name = 'class') ALTER TABLE dbo.InvoicesProductItinerary ADD class VARCHAR(50) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProductItinerary') AND name = 'checkInDate') ALTER TABLE dbo.InvoicesProductItinerary ADD checkInDate DATETIME2 NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProductItinerary') AND name = 'checkOutDate') ALTER TABLE dbo.InvoicesProductItinerary ADD checkOutDate DATETIME2 NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProductItinerary') AND name = 'terminal') ALTER TABLE dbo.InvoicesProductItinerary ADD terminal VARCHAR(50) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProductItinerary') AND name = 'prestadoraCode') ALTER TABLE dbo.InvoicesProductItinerary ADD prestadoraCode VARCHAR(50) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProductItinerary') AND name = 'farebasis') ALTER TABLE dbo.InvoicesProductItinerary ADD farebasis VARCHAR(50) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProductItinerary') AND name = 'Numflight') ALTER TABLE dbo.InvoicesProductItinerary ADD Numflight VARCHAR(50) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProductItinerary') AND name = 'Typeflight') ALTER TABLE dbo.InvoicesProductItinerary ADD Typeflight VARCHAR(50) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProductItinerary') AND name = 'amount') ALTER TABLE dbo.InvoicesProductItinerary ADD amount FLOAT NULL DEFAULT 0;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProductItinerary') AND name = 'co2') ALTER TABLE dbo.InvoicesProductItinerary ADD co2 FLOAT NULL DEFAULT 0;
END;
GO
IF OBJECT_ID('dbo.InvoicesProductCombo', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProductCombo') AND name = 'comboId') ALTER TABLE dbo.InvoicesProductCombo ADD comboId INT NULL;
END;
GO

-- Safeguards para dbo.Cotizacion
IF OBJECT_ID('dbo.Cotizacion', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'id_sucursal') ALTER TABLE dbo.Cotizacion ADD id_sucursal INT NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'id_implante') ALTER TABLE dbo.Cotizacion ADD id_implante INT NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'cd_consecutivo') ALTER TABLE dbo.Cotizacion ADD cd_consecutivo VARCHAR(25) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'id_usuario') ALTER TABLE dbo.Cotizacion ADD id_usuario INT NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'dt_fechacont') ALTER TABLE dbo.Cotizacion ADD dt_fechacont SMALLDATETIME NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'dt_fecha') ALTER TABLE dbo.Cotizacion ADD dt_fecha SMALLDATETIME NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'id_usuarioAct') ALTER TABLE dbo.Cotizacion ADD id_usuarioAct INT NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'dt_fechaAct') ALTER TABLE dbo.Cotizacion ADD dt_fechaAct SMALLDATETIME NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'cd_usuarioAct') ALTER TABLE dbo.Cotizacion ADD cd_usuarioAct VARCHAR(25) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'dt_vence') ALTER TABLE dbo.Cotizacion ADD dt_vence SMALLDATETIME NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'cd_tercero_codigo') ALTER TABLE dbo.Cotizacion ADD cd_tercero_codigo VARCHAR(25) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'ds_tercero_nombre') ALTER TABLE dbo.Cotizacion ADD ds_tercero_nombre VARCHAR(250) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'cd_cliente_codigo') ALTER TABLE dbo.Cotizacion ADD cd_cliente_codigo VARCHAR(25) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'ds_cliente_nombre') ALTER TABLE dbo.Cotizacion ADD ds_cliente_nombre VARCHAR(250) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'ds_cliente_dir') ALTER TABLE dbo.Cotizacion ADD ds_cliente_dir VARCHAR(250) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'ds_cliente_ciudad') ALTER TABLE dbo.Cotizacion ADD ds_cliente_ciudad VARCHAR(40) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'ds_cliente_tel') ALTER TABLE dbo.Cotizacion ADD ds_cliente_tel VARCHAR(25) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'ds_cliente_dirdesp') ALTER TABLE dbo.Cotizacion ADD ds_cliente_dirdesp VARCHAR(250) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'ds_cliente_email') ALTER TABLE dbo.Cotizacion ADD ds_cliente_email VARCHAR(60) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'ds_cliente_contacto') ALTER TABLE dbo.Cotizacion ADD ds_cliente_contacto VARCHAR(40) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'ds_cliente_contacto_email') ALTER TABLE dbo.Cotizacion ADD ds_cliente_contacto_email VARCHAR(60) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'id_monedas_IATA') ALTER TABLE dbo.Cotizacion ADD id_monedas_IATA INT NULL DEFAULT 1;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'am_tcambio') ALTER TABLE dbo.Cotizacion ADD am_tcambio FLOAT NULL DEFAULT 1;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'cd_vendedor') ALTER TABLE dbo.Cotizacion ADD cd_vendedor VARCHAR(25) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'cd_tiqueteador') ALTER TABLE dbo.Cotizacion ADD cd_tiqueteador VARCHAR(25) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'id_tiqueteador') ALTER TABLE dbo.Cotizacion ADD id_tiqueteador INT NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'id_tiqueteador_Facturador') ALTER TABLE dbo.Cotizacion ADD id_tiqueteador_Facturador INT NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'am_tcambiousd') ALTER TABLE dbo.Cotizacion ADD am_tcambiousd FLOAT NULL DEFAULT 1;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'id_tipoventa') ALTER TABLE dbo.Cotizacion ADD id_tipoventa INT NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'cd_tipoventa') ALTER TABLE dbo.Cotizacion ADD cd_tipoventa VARCHAR(25) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'ds_observacion') ALTER TABLE dbo.Cotizacion ADD ds_observacion VARCHAR(8000) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'ds_Campo_libre1') ALTER TABLE dbo.Cotizacion ADD ds_Campo_libre1 VARCHAR(500) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'ds_Campo_libre2') ALTER TABLE dbo.Cotizacion ADD ds_Campo_libre2 VARCHAR(500) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'in_estado') ALTER TABLE dbo.Cotizacion ADD in_estado INT NULL DEFAULT 1;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'bl_ManejaOpciones') ALTER TABLE dbo.Cotizacion ADD bl_ManejaOpciones BIT NULL DEFAULT 0;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'in_NumeroOpciones') ALTER TABLE dbo.Cotizacion ADD in_NumeroOpciones INT NULL DEFAULT 0;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'bl_CerrarCotizacion') ALTER TABLE dbo.Cotizacion ADD bl_CerrarCotizacion BIT NULL DEFAULT 0;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'in_OpcionSeleccionada') ALTER TABLE dbo.Cotizacion ADD in_OpcionSeleccionada INT NULL DEFAULT 0;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'bl_grupos') ALTER TABLE dbo.Cotizacion ADD bl_grupos BIT NULL DEFAULT 0;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'gk_sabre') ALTER TABLE dbo.Cotizacion ADD gk_sabre VARCHAR(25) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'id_Especialista') ALTER TABLE dbo.Cotizacion ADD id_Especialista INT NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'id_TipoFormaPagoProveedor') ALTER TABLE dbo.Cotizacion ADD id_TipoFormaPagoProveedor INT NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'id_MedioReservacion') ALTER TABLE dbo.Cotizacion ADD id_MedioReservacion INT NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'bl_comisiona') ALTER TABLE dbo.Cotizacion ADD bl_comisiona BIT NULL DEFAULT 0;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'ds_alertasolicitud') ALTER TABLE dbo.Cotizacion ADD ds_alertasolicitud VARCHAR(8000) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'ds_FormaDePago') ALTER TABLE dbo.Cotizacion ADD ds_FormaDePago VARCHAR(250) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'bl_entregadoCliente') ALTER TABLE dbo.Cotizacion ADD bl_entregadoCliente BIT NULL DEFAULT 0;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'dt_entregadoCliente') ALTER TABLE dbo.Cotizacion ADD dt_entregadoCliente SMALLDATETIME NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'id_sys_entidades') ALTER TABLE dbo.Cotizacion ADD id_sys_entidades INT NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'id_MonedaPagoDestino') ALTER TABLE dbo.Cotizacion ADD id_MonedaPagoDestino INT NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'id_FormaPagoDestino') ALTER TABLE dbo.Cotizacion ADD id_FormaPagoDestino INT NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'ds_DocumentoPagoDestino') ALTER TABLE dbo.Cotizacion ADD ds_DocumentoPagoDestino VARCHAR(50) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'BL_fechaPagoDestino') ALTER TABLE dbo.Cotizacion ADD BL_fechaPagoDestino BIT NULL DEFAULT 0;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'dt_CheckInPagoDestino') ALTER TABLE dbo.Cotizacion ADD dt_CheckInPagoDestino SMALLDATETIME NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'dt_CheckOutPagoDestino') ALTER TABLE dbo.Cotizacion ADD dt_CheckOutPagoDestino SMALLDATETIME NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'ds_hotelTieneTiquete') ALTER TABLE dbo.Cotizacion ADD ds_hotelTieneTiquete VARCHAR(2) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'ds_GDS') ALTER TABLE dbo.Cotizacion ADD ds_GDS VARCHAR(2) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'id_evento') ALTER TABLE dbo.Cotizacion ADD id_evento INT NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'cd_Etapa') ALTER TABLE dbo.Cotizacion ADD cd_Etapa VARCHAR(25) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'id_Etapa') ALTER TABLE dbo.Cotizacion ADD id_Etapa INT NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'bl_bloqueada') ALTER TABLE dbo.Cotizacion ADD bl_bloqueada BIT NULL DEFAULT 0;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Cotizacion') AND name = 'cd_usuario_Bloqueo') ALTER TABLE dbo.Cotizacion ADD cd_usuario_Bloqueo VARCHAR(25) NULL;
END;
GO

-- Safeguards para dbo.CotizacionServicios
IF OBJECT_ID('dbo.CotizacionServicios', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.CotizacionServicios') AND name = 'ds_descrip') ALTER TABLE dbo.CotizacionServicios ADD ds_descrip VARCHAR(4000) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.CotizacionServicios') AND name = 'ds_servicio') ALTER TABLE dbo.CotizacionServicios ADD ds_servicio VARCHAR(250) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.CotizacionServicios') AND name = 'ds_tiposervnm') ALTER TABLE dbo.CotizacionServicios ADD ds_tiposervnm VARCHAR(50) NULL;
END;
GO

-- Safeguards para dbo.PreQuotation y dbo.PreQuotationStateHistory
IF OBJECT_ID('dbo.PreQuotation', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.[PreQuotation] (
        [id] INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_PreQuotation PRIMARY KEY,
        [consecutivo] INT NOT NULL CONSTRAINT UQ_PreQuotation_Consecutivo UNIQUE,
        [clientNameText] NVARCHAR(255) NULL,
        [clientId] INT NULL,
        [headerDescription] NVARCHAR(MAX) NULL,
        [providerId] INT NULL,
        [ticketPrinterId] INT NULL,
        [sellerId] INT NULL,
        [branchId] INT NULL,
        [preQuotationType] NVARCHAR(100) NULL CONSTRAINT DF_PreQuotation_Type DEFAULT N'General',
        [quotationNotice] NVARCHAR(MAX) NULL,
        [noticeResponse] NVARCHAR(MAX) NULL,
        [startDate] DATETIME2 NULL,
        [endDate] DATETIME2 NULL,
        [customFields] NVARCHAR(MAX) NULL CONSTRAINT DF_PreQuotation_CustomFields DEFAULT N'{}',
        [state] NVARCHAR(50) NULL CONSTRAINT DF_PreQuotation_State DEFAULT N'POR COTIZAR',
        [convertedQuotationId] INT NULL,
        [convertedAt] DATETIME2 NULL,
        [convertedUserId] INT NULL,
        [userId] INT NULL,
        [createdAt] DATETIME2 NULL CONSTRAINT DF_PreQuotation_CreatedAt DEFAULT GETDATE(),
        [updatedAt] DATETIME2 NULL CONSTRAINT DF_PreQuotation_UpdatedAt DEFAULT GETDATE()
    );
END;
GO

IF OBJECT_ID('dbo.PreQuotationStateHistory', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.[PreQuotationStateHistory] (
        [id] INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_PreQuotationStateHistory PRIMARY KEY,
        [preQuotationId] INT NOT NULL CONSTRAINT FK_PreQuotationStateHistory_PreQuotation REFERENCES dbo.[PreQuotation]([id]) ON DELETE CASCADE,
        [state] NVARCHAR(50) NOT NULL,
        [description] NVARCHAR(MAX) NULL,
        [userId] INT NULL,
        [createdAt] DATETIME2 NULL CONSTRAINT DF_PreQuotationStateHistory_CreatedAt DEFAULT GETDATE()
    );
END;
GO

-- Safeguards para dbo.QuotationProductTax y dbo.QuotationProductPayment
IF OBJECT_ID('dbo.QuotationProductTax', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.QuotationProductTax') AND name = 'rate') ALTER TABLE dbo.QuotationProductTax ADD rate FLOAT NULL DEFAULT 0;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.QuotationProductTax') AND name = 'explicitAmount') ALTER TABLE dbo.QuotationProductTax ADD explicitAmount FLOAT NULL DEFAULT 0;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.QuotationProductTax') AND name = 'valueSnapshot') ALTER TABLE dbo.QuotationProductTax ADD valueSnapshot FLOAT NULL DEFAULT 0;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.QuotationProductTax') AND name = 'valueTypeSnapshot') ALTER TABLE dbo.QuotationProductTax ADD valueTypeSnapshot VARCHAR(50) NULL DEFAULT 'PERCENTAGE';
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.QuotationProductTax') AND name = 'isMain') ALTER TABLE dbo.QuotationProductTax ADD isMain BIT NULL DEFAULT 0;
END;
GO

IF OBJECT_ID('dbo.QuotationProductPayment', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.QuotationProductPayment') AND name = 'creditCardId') ALTER TABLE dbo.QuotationProductPayment ADD creditCardId INT NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.QuotationProductPayment') AND name = 'authorizationCode') ALTER TABLE dbo.QuotationProductPayment ADD authorizationCode VARCHAR(100) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.QuotationProductPayment') AND name = 'voucher') ALTER TABLE dbo.QuotationProductPayment ADD voucher VARCHAR(100) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.QuotationProductPayment') AND name = 'cardNumber') ALTER TABLE dbo.QuotationProductPayment ADD cardNumber VARCHAR(50) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.QuotationProductPayment') AND name = 'expirationDate') ALTER TABLE dbo.QuotationProductPayment ADD expirationDate VARCHAR(50) NULL;
END;
GO

-- Safeguards para dbo.Quotation y detalles
IF OBJECT_ID('dbo.Quotation', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Quotation') AND name = 'updatedAt') ALTER TABLE dbo.Quotation ADD updatedAt DATETIME2 NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Quotation') AND name = 'copyFieldsToProducts') ALTER TABLE dbo.Quotation ADD copyFieldsToProducts BIT NULL DEFAULT 0;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Quotation') AND name = 'costoTotal') ALTER TABLE dbo.Quotation ADD costoTotal FLOAT NULL DEFAULT 0;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Quotation') AND name = 'valorBase') ALTER TABLE dbo.Quotation ADD valorBase FLOAT NULL DEFAULT 0;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Quotation') AND name = 'utilidad') ALTER TABLE dbo.Quotation ADD utilidad FLOAT NULL DEFAULT 0;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Quotation') AND name = 'comisionTotalPercentage') ALTER TABLE dbo.Quotation ADD comisionTotalPercentage FLOAT NULL DEFAULT 0;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Quotation') AND name = 'comisionFreelancePercentage') ALTER TABLE dbo.Quotation ADD comisionFreelancePercentage FLOAT NULL DEFAULT 0;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Quotation') AND name = 'comisionFreelanceValue') ALTER TABLE dbo.Quotation ADD comisionFreelanceValue FLOAT NULL DEFAULT 0;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Quotation') AND name = 'comisionPropiaPercentage') ALTER TABLE dbo.Quotation ADD comisionPropiaPercentage FLOAT NULL DEFAULT 0;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Quotation') AND name = 'comisionPropiaValue') ALTER TABLE dbo.Quotation ADD comisionPropiaValue FLOAT NULL DEFAULT 0;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Quotation') AND name = 'comisionUtilidadPercentage') ALTER TABLE dbo.Quotation ADD comisionUtilidadPercentage FLOAT NULL DEFAULT 0;
END;
GO
IF OBJECT_ID('dbo.QuotationProduct', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.QuotationProduct') AND name = 'service') ALTER TABLE dbo.QuotationProduct ADD service NVARCHAR(MAX) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.QuotationProduct') AND name = 'servicios') ALTER TABLE dbo.QuotationProduct ADD servicios NVARCHAR(MAX) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.QuotationProduct') AND name = 'descripcion') ALTER TABLE dbo.QuotationProduct ADD descripcion NVARCHAR(MAX) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.QuotationProduct') AND name = 'description') ALTER TABLE dbo.QuotationProduct ADD description NVARCHAR(MAX) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.QuotationProduct') AND name = 'providerDueDate') ALTER TABLE dbo.QuotationProduct ADD providerDueDate DATETIME2 NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.QuotationProduct') AND name = 'providerInvoice') ALTER TABLE dbo.QuotationProduct ADD providerInvoice NVARCHAR(100) NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.QuotationProduct') AND name = 'inNationality') ALTER TABLE dbo.QuotationProduct ADD inNationality INT NULL DEFAULT 1;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.QuotationProduct') AND name = 'mainTaxId') ALTER TABLE dbo.QuotationProduct ADD mainTaxId INT NULL;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.QuotationProduct') AND name = 'sellerCommission') ALTER TABLE dbo.QuotationProduct ADD sellerCommission FLOAT NULL DEFAULT 0;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.QuotationProduct') AND name = 'ticketPrinterCommission') ALTER TABLE dbo.QuotationProduct ADD ticketPrinterCommission FLOAT NULL DEFAULT 0;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.QuotationProduct') AND name = 'comboId') ALTER TABLE dbo.QuotationProduct ADD comboId INT NULL;
END;
GO
IF OBJECT_ID('dbo.QuotationManualService', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.[QuotationManualService] (
        [id] INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_QuotationManualService PRIMARY KEY,
        [quotationId] INT NOT NULL CONSTRAINT FK_QuotationManualService_Quotation REFERENCES dbo.[Quotation]([id]) ON DELETE CASCADE,
        [providerName] NVARCHAR(255) NULL,
        [serviceName] NVARCHAR(255) NULL,
        [cost] FLOAT NULL CONSTRAINT DF_QuotationManualService_Cost DEFAULT 0,
        [salePrice] FLOAT NULL CONSTRAINT DF_QuotationManualService_SalePrice DEFAULT 0,
        [utility] FLOAT NULL CONSTRAINT DF_QuotationManualService_Utility DEFAULT 0,
        [createdAt] DATETIME2 NULL CONSTRAINT DF_QuotationManualService_CreatedAt DEFAULT GETDATE()
    );
END;
GO
IF OBJECT_ID('dbo.QuotationCombo', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.[QuotationCombo] (
        [id] INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_QuotationCombo PRIMARY KEY,
        [quotationId] INT NOT NULL CONSTRAINT FK_QuotationCombo_Quotation REFERENCES dbo.[Quotation]([id]) ON DELETE CASCADE,
        [comboId] INT NOT NULL
    );
END;
GO

-- ============================================================================
-- SECCIÓN 1: FUNCIONES ESCALARES Y DE TABLA (T-SQL)
-- ============================================================================

-- 1.1. fnQuitarEspeciales
IF OBJECT_ID('dbo.fnQuitarEspeciales', 'FN') IS NOT NULL
    DROP FUNCTION dbo.fnQuitarEspeciales;
GO

CREATE FUNCTION dbo.fnQuitarEspeciales
(
    @p_texto NVARCHAR(MAX)
)
RETURNS NVARCHAR(MAX)
AS
BEGIN
    IF @p_texto IS NULL RETURN NULL;
    DECLARE @res NVARCHAR(MAX) = @p_texto;
    SET @res = REPLACE(@res, N'á', N'a');
    SET @res = REPLACE(@res, N'é', N'e');
    SET @res = REPLACE(@res, N'í', N'i');
    SET @res = REPLACE(@res, N'ó', N'o');
    SET @res = REPLACE(@res, N'ú', N'u');
    SET @res = REPLACE(@res, N'Á', N'A');
    SET @res = REPLACE(@res, N'É', N'E');
    SET @res = REPLACE(@res, N'Í', N'I');
    SET @res = REPLACE(@res, N'Ó', N'O');
    SET @res = REPLACE(@res, N'Ú', N'U');
    SET @res = REPLACE(@res, N'ñ', N'n');
    SET @res = REPLACE(@res, N'Ñ', N'N');
    RETURN @res;
END;
GO

-- 1.2. fnObtenerSiguienteConsecutivo
IF OBJECT_ID('dbo.fnObtenerSiguienteConsecutivo', 'FN') IS NOT NULL
    DROP FUNCTION dbo.fnObtenerSiguienteConsecutivo;
GO

CREATE FUNCTION dbo.fnObtenerSiguienteConsecutivo
(
    @p_tipo NVARCHAR(50)
)
RETURNS NVARCHAR(50)
AS
BEGIN
    DECLARE @siguiente INT = 1;
    IF UPPER(@p_tipo) = N'COTIZACION'
    BEGIN
        SELECT @siguiente = ISNULL(MAX(id), 0) + 1 FROM dbo.[Quotation];
        RETURN N'COT-' + RIGHT('000000' + CAST(@siguiente AS NVARCHAR(10)), 6);
    END;
    IF UPPER(@p_tipo) = N'FACTURA'
    BEGIN
        SELECT @siguiente = ISNULL(MAX(id), 0) + 1 FROM dbo.[Invoices];
        RETURN N'FAC-' + RIGHT('000000' + CAST(@siguiente AS NVARCHAR(10)), 6);
    END;
    RETURN CAST(@siguiente AS NVARCHAR(50));
END;
GO

-- 1.3. fnInterfaceExtractParamValue
IF OBJECT_ID('dbo.fnInterfaceExtractParamValue', 'FN') IS NOT NULL
    DROP FUNCTION dbo.fnInterfaceExtractParamValue;
GO

CREATE FUNCTION dbo.fnInterfaceExtractParamValue
(
    @p_paramsXml NVARCHAR(MAX),
    @p_paramCode NVARCHAR(100)
)
RETURNS NVARCHAR(MAX)
AS
BEGIN
    IF @p_paramsXml IS NULL OR @p_paramCode IS NULL RETURN NULL;
    RETURN NULL;
END;
GO

-- ============================================================================
-- SECCIÓN 2: PROCEDIMIENTOS ALMACENADOS DE MAESTROS Y CATALOGOS (T-SQL)
-- ============================================================================

-- 2.0. spObtenerSiguienteConsecutivo
IF OBJECT_ID('dbo.spObtenerSiguienteConsecutivo', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spObtenerSiguienteConsecutivo;
GO

CREATE PROCEDURE dbo.spObtenerSiguienteConsecutivo
    @p_transaction_type NVARCHAR(50),
    @p_branch_id INT = NULL,
    @p_implant_id INT = NULL,
    @p_formatted_consecutive NVARCHAR(100) = NULL OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    
    DECLARE @v_norm_type NVARCHAR(50) = UPPER(LTRIM(RTRIM(ISNULL(@p_transaction_type, 'INVOICE'))));
    DECLARE @v_id INT = NULL;
    DECLARE @v_next_val INT = NULL;
    DECLARE @v_prefix NVARCHAR(20) = '';
    DECLARE @v_padding INT = 0;
    DECLARE @v_num_str NVARCHAR(50);
    
    -- 1. Buscar en TransactionConsecutive si la tabla existe
    IF OBJECT_ID('dbo.TransactionConsecutive', 'U') IS NOT NULL
    BEGIN
        SELECT TOP 1 
            @v_id = id,
            @v_next_val = ISNULL(currentNumber, ISNULL(initialNumber, 1)),
            @v_prefix = ISNULL(LTRIM(RTRIM(prefix)), ''),
            @v_padding = ISNULL(padding, 0)
        FROM dbo.[TransactionConsecutive] WITH (UPDLOCK, ROWLOCK)
        WHERE isActive = 1
          AND (
              UPPER(transactionType) = @v_norm_type
              OR (@v_norm_type IN ('INVOICE', 'FACTURA', 'FACTURACION', 'FACTURACION ELECTRONICA') AND UPPER(transactionType) IN ('INVOICE', 'FACTURA', 'FACTURACION', 'FACTURACION ELECTRONICA'))
              OR (@v_norm_type IN ('QUOTATION', 'COTIZACION') AND UPPER(transactionType) IN ('QUOTATION', 'COTIZACION'))
              OR (@v_norm_type IN ('PREQUOTATION', 'PRECOTIZACION') AND UPPER(transactionType) IN ('PREQUOTATION', 'PRECOTIZACION'))
              OR (@v_norm_type IN ('CREDIT_NOTE', 'NOTA_CREDITO') AND UPPER(transactionType) IN ('CREDIT_NOTE', 'NOTA_CREDITO'))
          )
          AND (@p_branch_id IS NULL OR branchId IS NULL OR branchId = @p_branch_id)
          AND (@p_implant_id IS NULL OR implantId IS NULL OR implantId = @p_implant_id)
        ORDER BY 
            CASE WHEN @p_implant_id IS NOT NULL AND implantId = @p_implant_id THEN 1 WHEN implantId IS NOT NULL THEN 3 ELSE 2 END,
            CASE WHEN @p_branch_id IS NOT NULL AND branchId = @p_branch_id THEN 1 WHEN branchId IS NOT NULL THEN 3 ELSE 2 END,
            id ASC;
    END;
        
    IF @v_id IS NOT NULL
    BEGIN
        UPDATE dbo.[TransactionConsecutive]
        SET currentNumber = currentNumber + 1,
            updatedAt = GETDATE()
        WHERE id = @v_id;
    END
    ELSE
    BEGIN
        SET @v_prefix = CASE 
            WHEN @v_norm_type IN ('QUOTATION', 'COTIZACION') THEN 'COT'
            WHEN @v_norm_type IN ('INVOICE', 'FACTURA', 'FACTURACION') THEN 'FAC'
            WHEN @v_norm_type IN ('CREDIT_NOTE', 'NOTA_CREDITO') THEN 'NC'
            ELSE 'DOC'
        END;
        
        IF @v_norm_type IN ('QUOTATION', 'COTIZACION')
        BEGIN
            IF OBJECT_ID('dbo.Quotation', 'U') IS NOT NULL
                SELECT @v_next_val = ISNULL(MAX(id), 0) + 1 FROM dbo.[Quotation];
            ELSE
                SET @v_next_val = 1;
        END
        ELSE
        BEGIN
            IF OBJECT_ID('dbo.Invoices', 'U') IS NOT NULL
                SELECT @v_next_val = ISNULL(MAX(id), 0) + 1 FROM dbo.[Invoices];
            ELSE
                SET @v_next_val = 1;
        END;
    END;
    
    SET @v_num_str = CAST(ISNULL(@v_next_val, 1) AS NVARCHAR(50));
    IF @v_padding > 0 AND LEN(@v_num_str) < @v_padding
        SET @v_num_str = RIGHT(REPLICATE('0', @v_padding) + @v_num_str, @v_padding);
        
    IF @v_prefix <> ''
    BEGIN
        IF RIGHT(@v_prefix, 1) IN ('-', '/')
            SET @p_formatted_consecutive = @v_prefix + @v_num_str;
        ELSE
            SET @p_formatted_consecutive = @v_prefix + '-' + @v_num_str;
    END
    ELSE
        SET @p_formatted_consecutive = @v_num_str;
END;
GO

-- 2.1. spMonedaListar
IF OBJECT_ID('dbo.spMonedaListar', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spMonedaListar;
GO

CREATE PROCEDURE dbo.spMonedaListar
    @p_id INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SELECT
        c.[id],
        c.[code],
        c.[name],
        c.[exchangeRate],
        c.[decimals],
        ISNULL(c.[isActive], 1) AS [isActive]
    FROM dbo.[Currency] c
    WHERE (@p_id IS NULL OR c.[id] = @p_id)
    ORDER BY c.[code] ASC;
END;
GO

-- 2.2. spMonedaCrear
IF OBJECT_ID('dbo.spMonedaCrear', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spMonedaCrear;
GO

CREATE PROCEDURE dbo.spMonedaCrear
    @p_code NVARCHAR(10),
    @p_name NVARCHAR(100),
    @p_exchange_rate FLOAT = 1.0,
    @p_decimals INT = 2,
    @p_acting_user_id INT = NULL,
    @p_currency_id INT OUTPUT,
    @p_mensaje_resultado NVARCHAR(255) OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        IF EXISTS (SELECT 1 FROM dbo.[Currency] WHERE [code] = @p_code)
        BEGIN
            SET @p_currency_id = 0;
            SET @p_mensaje_resultado = N'ERROR: El código de moneda ya está registrado';
            RETURN;
        END;

        INSERT INTO dbo.[Currency] ([code], [name], [exchangeRate], [decimals], [isActive])
        VALUES (@p_code, @p_name, ISNULL(@p_exchange_rate, 1.0), ISNULL(@p_decimals, 2), 1);

        SET @p_currency_id = SCOPE_IDENTITY();
        SET @p_mensaje_resultado = CONCAT(N'SUCCESS: Moneda creada con ID ', @p_currency_id);
    END TRY
    BEGIN CATCH
        SET @p_currency_id = 0;
        SET @p_mensaje_resultado = CONCAT(N'ERROR: ', ERROR_MESSAGE());
    END CATCH;
END;
GO

-- 2.3. spClienteListar
IF OBJECT_ID('dbo.spClienteListar', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spClienteListar;
GO

CREATE PROCEDURE dbo.spClienteListar
    @p_cliente NVARCHAR(150) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SELECT
        c.[id],
        c.[name],
        c.[document],
        c.[contactInfo],
        c.[address],
        c.[sellerId],
        s.[name] AS [sellerName],
        ISNULL(c.[isActive], 1) AS [isActive],
        ISNULL(c.[creditDays], 0) AS [creditDays],
        c.[accountingAccount]
    FROM dbo.[Client] c
    LEFT JOIN dbo.[Seller] s ON c.[sellerId] = s.[id]
    WHERE (@p_cliente IS NULL OR LTRIM(RTRIM(@p_cliente)) = '' OR c.[name] LIKE '%' + TRIM(@p_cliente) + '%' OR c.[document] LIKE '%' + TRIM(@p_cliente) + '%')
    ORDER BY c.[name] ASC;
END;
GO

-- 2.4. spBranchListar
IF OBJECT_ID('dbo.spBranchListar', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spBranchListar;
GO

CREATE PROCEDURE dbo.spBranchListar
    @p_id INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SELECT b.[id], b.[code], b.[name], b.[costCenter], ISNULL(b.[isActive], 1) AS [isActive]
    FROM dbo.[Branch] b
    WHERE (@p_id IS NULL OR b.[id] = @p_id)
    ORDER BY b.[name] ASC;
END;
GO

-- 2.5. spImplantListar
IF OBJECT_ID('dbo.spImplantListar', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spImplantListar;
GO

CREATE PROCEDURE dbo.spImplantListar
    @p_branchId INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SELECT i.[id], i.[code], i.[name], i.[branchId], b.[name] AS [branchName], ISNULL(i.[isActive], 1) AS [isActive]
    FROM dbo.[Implant] i
    LEFT JOIN dbo.[Branch] b ON i.[branchId] = b.[id]
    WHERE (@p_branchId IS NULL OR i.[branchId] = @p_branchId)
    ORDER BY i.[name] ASC;
END;
GO

-- 2.6. spSellerListar
IF OBJECT_ID('dbo.spSellerListar', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spSellerListar;
GO

CREATE PROCEDURE dbo.spSellerListar
    @p_id INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SELECT s.[id], s.[code], s.[name], s.[email], ISNULL(s.[isActive], 1) AS [isActive]
    FROM dbo.[Seller] s
    WHERE (@p_id IS NULL OR s.[id] = @p_id)
    ORDER BY s.[name] ASC;
END;
GO

-- 2.7. spProviderTypeListar
IF OBJECT_ID('dbo.spProviderTypeListar', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spProviderTypeListar;
GO

CREATE PROCEDURE dbo.spProviderTypeListar
AS
BEGIN
    SET NOCOUNT ON;
    SELECT pt.[id], pt.[code], pt.[name], pt.[isAirline], ISNULL(pt.[active], 1) AS [active]
    FROM dbo.[ProviderType] pt
    ORDER BY pt.[name] ASC;
END;
GO

-- 2.8. spProviderListar
IF OBJECT_ID('dbo.spProviderListar', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spProviderListar;
GO

CREATE PROCEDURE dbo.spProviderListar
    @p_providerTypeId INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SELECT p.[id], p.[code], p.[name], p.[contactInfo], p.[providerTypeId], pt.[name] AS [providerTypeName], ISNULL(pt.[isAirline], 0) AS [isAirline], p.[airlineCode], p.[sigla], p.[accountingAccount], ISNULL(p.[isActive], 1) AS [isActive]
    FROM dbo.[Provider] p
    LEFT JOIN dbo.[ProviderType] pt ON p.[providerTypeId] = pt.[id]
    WHERE (@p_providerTypeId IS NULL OR p.[providerTypeId] = @p_providerTypeId)
    ORDER BY p.[name] ASC;
END;
GO

-- 2.9. spPrestadoraListar
IF OBJECT_ID('dbo.spPrestadoraListar', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spPrestadoraListar;
GO

CREATE PROCEDURE dbo.spPrestadoraListar
    @p_providerId INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SELECT pr.[id], pr.[code], pr.[name], pr.[location], pr.[category], pr.[providerId], p.[name] AS [providerName], ISNULL(pr.[isActive], 1) AS [isActive]
    FROM dbo.[Prestadora] pr
    LEFT JOIN dbo.[Provider] p ON pr.[providerId] = p.[id]
    WHERE (@p_providerId IS NULL OR pr.[providerId] = @p_providerId)
    ORDER BY pr.[name] ASC;
END;
GO

-- 2.10. spTicketTypeListar
IF OBJECT_ID('dbo.spTicketTypeListar', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spTicketTypeListar;
GO

CREATE PROCEDURE dbo.spTicketTypeListar
AS
BEGIN
    SET NOCOUNT ON;
    SELECT tt.[id], tt.[code], tt.[name], tt.[description], ISNULL(tt.[isActive], 1) AS [isActive]
    FROM dbo.[TicketType] tt
    ORDER BY tt.[name] ASC;
END;
GO

-- 2.11. spTicketPrinterListar
IF OBJECT_ID('dbo.spTicketPrinterListar', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spTicketPrinterListar;
GO

CREATE PROCEDURE dbo.spTicketPrinterListar
AS
BEGIN
    SET NOCOUNT ON;
    SELECT tp.[id], tp.[code], tp.[name], tp.[email], ISNULL(tp.[isActive], 1) AS [isActive]
    FROM dbo.[TicketPrinter] tp
    ORDER BY tp.[name] ASC;
END;
GO

-- 2.12. spProductListar
IF OBJECT_ID('dbo.spProductListar', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spProductListar;
GO

CREATE PROCEDURE dbo.spProductListar
    @p_type NVARCHAR(50) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SELECT 
        pr.[id], 
        pr.[code], 
        pr.[type], 
        pr.[description], 
        pr.[basePrice], 
        pr.[cost], 
        pr.[billingConcept], 
        pr.[serviceType], 
        pr.[airlineItinerary], 
        pr.[classItinerary], 
        pr.[flightItinerary], 
        pr.[ticketTypeId], 
        pr.[mandatoryFields], 
        pr.[taxIds], 
        ISNULL(pr.[requiresProvider], 1) AS [requiresProvider],
        pr.[accountingTreatment],
        pr.[incomeAccount],
        pr.[costAccount],
        pr.[thirdPartyAccount],
        pr.[accountingClassificationId],
        ISNULL(pr.[isActive], 1) AS [isActive]
    FROM dbo.[Product] pr
    WHERE (@p_type IS NULL OR pr.[type] = @p_type)
    ORDER BY pr.[description] ASC;
END;
GO

-- 2.13. spChargeAndTaxListar
IF OBJECT_ID('dbo.spChargeAndTaxListar', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spChargeAndTaxListar;
GO

CREATE PROCEDURE dbo.spChargeAndTaxListar
AS
BEGIN
    SET NOCOUNT ON;
    SELECT ct.[id], ct.[code], ct.[name], ct.[type], ct.[valueType], ct.[value], ISNULL(ct.[isActive], 1) AS [isActive]
    FROM dbo.[ChargeAndTax] ct
    ORDER BY ct.[orden] ASC, ct.[name] ASC;
END;
GO

-- 2.14. spRoleListar
IF OBJECT_ID('dbo.spRoleListar', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spRoleListar;
GO

CREATE PROCEDURE dbo.spRoleListar
AS
BEGIN
    SET NOCOUNT ON;
    SELECT r.[id], r.[name], r.[description], r.[permissions], ISNULL(r.[isActive], 1) AS [isActive]
    FROM dbo.[Role] r
    ORDER BY r.[name] ASC;
END;
GO

-- 2.15. spUserListar
IF OBJECT_ID('dbo.spUserListar', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spUserListar;
GO

CREATE PROCEDURE dbo.spUserListar
    @p_roleId INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SELECT u.[id], u.[name], u.[email], u.[roleId], r.[name] AS [roleName], u.[branchId], b.[name] AS [branchName], ISNULL(u.[isActive], 1) AS [isActive]
    FROM dbo.[User] u
    LEFT JOIN dbo.[Role] r ON u.[roleId] = r.[id]
    LEFT JOIN dbo.[Branch] b ON u.[branchId] = b.[id]
    WHERE (@p_roleId IS NULL OR u.[roleId] = @p_roleId)
    ORDER BY u.[name] ASC;
END;
GO

-- 2.18. spParameterListar
IF OBJECT_ID('dbo.spParameterListar', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spParameterListar;
GO

CREATE PROCEDURE dbo.spParameterListar
AS
BEGIN
    SET NOCOUNT ON;
    SELECT sp.[id], sp.[code], sp.[name], sp.[value]
    FROM dbo.[SystemParameter] sp
    ORDER BY sp.[code] ASC;
END;
GO

-- 2.19. spMenuListar
IF OBJECT_ID('dbo.spMenuListar', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spMenuListar;
GO

CREATE PROCEDURE dbo.spMenuListar
AS
BEGIN
    SET NOCOUNT ON;
    SELECT m.[id], m.[code], m.[name], m.[parent], m.[action], ISNULL(m.[activo], 1) AS [activo]
    FROM dbo.[Menu] m
    ORDER BY m.[id] ASC;
END;
GO

-- 2.20. spMasterListar
IF OBJECT_ID('dbo.spMasterListar', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spMasterListar;
GO

CREATE PROCEDURE dbo.spMasterListar
AS
BEGIN
    SET NOCOUNT ON;
    SELECT ma.[id], ma.[code], ma.[name], ISNULL(ma.[inactivo], 0) AS [inactivo]
    FROM dbo.[Master] ma
    ORDER BY ma.[name] ASC;
END;
GO

-- 2.21. spTraceabilityLog
IF OBJECT_ID('dbo.spTraceabilityLog', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spTraceabilityLog;
GO

CREATE PROCEDURE dbo.spTraceabilityLog
    @p_code NVARCHAR(50),
    @p_user_id INT = NULL,
    @p_origin NVARCHAR(50) = 'WEB',
    @p_module NVARCHAR(100) = 'GENERAL',
    @p_screen NVARCHAR(100) = NULL,
    @p_action NVARCHAR(100) = 'EJECUCION',
    @p_process NVARCHAR(100) = NULL,
    @p_event_type NVARCHAR(50) = 'INFO',
    @p_step_name NVARCHAR(255) = 'PASO',
    @p_sp_name NVARCHAR(255) = NULL,
    @p_endpoint NVARCHAR(500) = NULL,
    @p_duration_ms FLOAT = 0,
    @p_status NVARCHAR(50) = 'SUCCESS',
    @p_input_data NVARCHAR(MAX) = NULL,
    @p_output_data NVARCHAR(MAX) = NULL,
    @p_tech_message NVARCHAR(MAX) = NULL,
    @p_functional_message NVARCHAR(MAX) = NULL,
    @p_stack_trace NVARCHAR(MAX) = NULL,
    @p_affected_id NVARCHAR(255) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @v_session_id INT;
    DECLARE @v_mode NVARCHAR(50) = 'OFF';
    DECLARE @v_origin NVARCHAR(50) = ISNULL(NULLIF(TRIM(@p_origin), ''), 'WEB');

    SELECT TOP 1 @v_mode = UPPER([value]) FROM dbo.[SystemParameter] WHERE UPPER([code]) = 'TRACEABILITY_MODE';
    SET @v_mode = ISNULL(@v_mode, 'OFF');

    IF @v_mode = 'OFF' AND UPPER(ISNULL(@p_event_type, '')) NOT IN ('ERROR', 'EXCEPCION')
    BEGIN
        RETURN;
    END;

    SELECT TOP 1 @v_session_id = id FROM dbo.[TraceabilitySession] WHERE code = @p_code;

    IF @v_session_id IS NULL
    BEGIN
        INSERT INTO dbo.[TraceabilitySession] (
            [code], [userId], [origin], [module], [screen], [action], [process], [status], [errorMessage]
        ) VALUES (
            @p_code, @p_user_id, @v_origin, ISNULL(@p_module, 'GENERAL'), @p_screen, ISNULL(@p_action, 'EJECUCION'), @p_process,
            CASE 
                WHEN UPPER(ISNULL(@p_event_type, '')) IN ('ERROR', 'EXCEPCION') OR UPPER(ISNULL(@p_status, '')) = 'ERROR' THEN 'ERROR'
                WHEN UPPER(ISNULL(@p_status, '')) = 'SUCCESS' OR UPPER(ISNULL(@p_event_type, '')) IN ('FIN_PROCESO', 'API_RESPONSE', 'SP_FIN') THEN 'SUCCESS'
                ELSE ISNULL(@p_status, 'IN_PROGRESS')
            END,
            CASE WHEN UPPER(ISNULL(@p_event_type, '')) IN ('ERROR', 'EXCEPCION') THEN ISNULL(@p_functional_message, @p_tech_message) ELSE NULL END
        );
        SET @v_session_id = SCOPE_IDENTITY();
    END
    ELSE
    BEGIN
        UPDATE dbo.[TraceabilitySession] SET
            [updatedAt] = GETDATE(),
            [origin] = ISNULL(@v_origin, [origin]),
            [totalDurationMs] = ISNULL([totalDurationMs], 0) + ISNULL(@p_duration_ms, 0),
            [status] = CASE 
                WHEN UPPER(ISNULL(@p_event_type, '')) IN ('ERROR', 'EXCEPCION') OR UPPER(ISNULL(@p_status, '')) = 'ERROR' THEN 'ERROR'
                WHEN UPPER(ISNULL(@p_status, '')) = 'SUCCESS' OR UPPER(ISNULL(@p_event_type, '')) IN ('FIN_PROCESO', 'API_RESPONSE', 'SP_FIN') THEN 'SUCCESS'
                ELSE [status]
            END,
            [errorMessage] = CASE WHEN UPPER(ISNULL(@p_event_type, '')) IN ('ERROR', 'EXCEPCION') THEN ISNULL(@p_functional_message, ISNULL(@p_tech_message, [errorMessage])) ELSE [errorMessage] END
        WHERE id = @v_session_id;
    END;

    INSERT INTO dbo.[TraceabilityLog] (
        [sessionId], [code], [userId], [origin], [eventType], [stepName], [spName], [endpoint],
        [durationMs], [status], [inputData], [outputData], [techMessage], [functionalMessage],
        [stackTrace], [affectedId]
    ) VALUES (
        @v_session_id, @p_code, @p_user_id, @v_origin, ISNULL(@p_event_type, 'INFO'), ISNULL(@p_step_name, 'PASO'),
        @p_sp_name, @p_endpoint, ISNULL(@p_duration_ms, 0), ISNULL(@p_status, 'SUCCESS'),
        @p_input_data, @p_output_data, @p_tech_message, @p_functional_message,
        @p_stack_trace, @p_affected_id
    );
END;
GO

-- 2.22. spTraceabilityList
IF OBJECT_ID('dbo.spTraceabilityList', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spTraceabilityList;
GO

CREATE PROCEDURE dbo.spTraceabilityList
    @p_code NVARCHAR(50) = NULL,
    @p_user_id INT = NULL,
    @p_module NVARCHAR(100) = NULL,
    @p_status NVARCHAR(50) = NULL,
    @p_start_date DATETIME2 = NULL,
    @p_end_date DATETIME2 = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SELECT TOP 100
        s.id,
        s.code,
        s.userId,
        ISNULL(s.origin, 'WEB') AS origin,
        ISNULL(u.name, 'Sistema / Anonimo') AS userName,
        s.module,
        s.screen,
        s.action,
        s.process,
        s.status,
        ISNULL(s.totalDurationMs, 0) AS totalDurationMs,
        s.errorMessage,
        (SELECT COUNT(*) FROM dbo.[TraceabilityLog] l WHERE l.sessionId = s.id) AS eventCount,
        s.createdAt,
        s.updatedAt
    FROM dbo.[TraceabilitySession] s
    LEFT JOIN dbo.[User] u ON s.userId = u.id
    WHERE (@p_code IS NULL OR TRIM(@p_code) = '' OR s.code LIKE '%' + TRIM(@p_code) + '%')
      AND (@p_user_id IS NULL OR @p_user_id = 0 OR s.userId = @p_user_id)
      AND (@p_module IS NULL OR TRIM(@p_module) = '' OR s.module LIKE '%' + TRIM(@p_module) + '%')
      AND (@p_status IS NULL OR TRIM(@p_status) = '' OR s.status = TRIM(@p_status))
      AND (@p_start_date IS NULL OR s.createdAt >= @p_start_date)
      AND (@p_end_date IS NULL OR s.createdAt <= @p_end_date)
    ORDER BY s.createdAt DESC;
END;
GO

-- 2.23. spTraceabilityGetDetails
IF OBJECT_ID('dbo.spTraceabilityGetDetails', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spTraceabilityGetDetails;
GO

CREATE PROCEDURE dbo.spTraceabilityGetDetails
    @p_code NVARCHAR(50)
AS
BEGIN
    SET NOCOUNT ON;
    SELECT 
        l.id AS log_id,
        l.code AS session_code,
        l.userId,
        ISNULL(l.origin, 'WEB') AS origin,
        ISNULL(u.name, 'Sistema / Anonimo') AS userName,
        l.eventType,
        l.stepName,
        l.spName,
        l.endpoint,
        ISNULL(l.durationMs, 0) AS durationMs,
        l.status,
        l.inputData,
        l.outputData,
        l.techMessage,
        l.functionalMessage,
        l.stackTrace,
        l.affectedId,
        l.createdAt
    FROM dbo.[TraceabilityLog] l
    LEFT JOIN dbo.[User] u ON l.userId = u.id
    WHERE l.code = @p_code OR l.sessionId IN (SELECT id FROM dbo.[TraceabilitySession] WHERE code = @p_code)
    ORDER BY l.id ASC;
END;
GO

-- 2.24. spTraceabilityClean
IF OBJECT_ID('dbo.spTraceabilityClean', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spTraceabilityClean;
GO

CREATE PROCEDURE dbo.spTraceabilityClean
    @p_days INT = 30
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @cutoff DATETIME2 = DATEADD(day, -@p_days, GETDATE());
    DECLARE @deleted_logs INT = 0;
    DECLARE @deleted_sessions INT = 0;

    DELETE FROM dbo.[TraceabilityLog] WHERE createdAt < @cutoff;
    SET @deleted_logs = @@ROWCOUNT;

    DELETE FROM dbo.[TraceabilitySession] WHERE createdAt < @cutoff;
    SET @deleted_sessions = @@ROWCOUNT;

    SELECT CONCAT('SUCCESS: ', CAST(@deleted_sessions AS NVARCHAR(20)), ' sesiones y ', CAST(@deleted_logs AS NVARCHAR(20)), ' eventos de trazabilidad depurados anteriores a ', CAST(@p_days AS NVARCHAR(20)), ' días.') AS p_mensaje_resultado;
END;
GO

-- 2.25. spInvoicesObtener
IF OBJECT_ID('dbo.spInvoicesObtener', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spInvoicesObtener;
GO

CREATE PROCEDURE dbo.spInvoicesObtener
    @p_id INT = NULL,
    @p_search NVARCHAR(250) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @targetId INT = @p_id;

    -- Si @p_id es provisto pero no coincide con la clave primaria id, intentar buscar por referencia
    IF @targetId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[Invoices] WHERE [id] = @targetId)
    BEGIN
        DECLARE @p_id_str NVARCHAR(100) = CAST(@p_id AS NVARCHAR(100));
        SELECT TOP 1 @targetId = [id]
        FROM dbo.[Invoices]
        WHERE [internalNumber] = @p_id_str
           OR [zeusInvoiceNumber] = @p_id_str
           OR [consecutivo] = @p_id_str
           OR ([serie] IS NOT NULL AND [consecutivo] IS NOT NULL AND ([serie] + '-' + [consecutivo] = @p_id_str OR [serie] + [consecutivo] = @p_id_str));
    END

    -- Si aún no tenemos un targetId válido y se pasó @p_search, resolver por la cadena de búsqueda
    IF @targetId IS NULL AND @p_search IS NOT NULL AND TRIM(@p_search) <> ''
    BEGIN
        DECLARE @cleanSearch NVARCHAR(250) = TRIM(@p_search);
        SELECT TOP 1 @targetId = [id]
        FROM dbo.[Invoices]
        WHERE [internalNumber] = @cleanSearch
           OR [zeusInvoiceNumber] = @cleanSearch
           OR [consecutivo] = @cleanSearch
           OR ([serie] IS NOT NULL AND [consecutivo] IS NOT NULL AND ([serie] + '-' + [consecutivo] = @cleanSearch OR [serie] + [consecutivo] = @cleanSearch));

        -- Fallback si el parámetro de búsqueda era puramente entero
        IF @targetId IS NULL AND ISNUMERIC(@cleanSearch) = 1
        BEGIN
            SELECT TOP 1 @targetId = [id]
            FROM dbo.[Invoices]
            WHERE [id] = CAST(@cleanSearch AS INT);
        END
    END

    -- Fallback de resguardo
    IF @targetId IS NULL
    BEGIN
        SET @targetId = ISNULL(@p_id, 0);
    END

    -- Recordset 0: Cabecera Invoices
    SELECT 
        i.[id],
        i.[internalNumber],
        i.[date],
        i.[dueDate],
        i.[clientId],
        c.[name] AS [clientName],
        c.[document] AS [clientDocument],
        i.[currency],
        i.[exchangeRate],
        i.[branchId],
        b.[name] AS [branchName],
        i.[implantId],
        imp.[name] AS [implantName],
        i.[sellerId],
        s.[name] AS [sellerName],
        i.[ticketPrinterId],
        tp.[name] AS [ticketPrinterName],
        i.[baseCommissionable],
        i.[commissionPercentage],
        i.[chargesAndTaxes],
        i.[totalAmount],
        i.[userId],
        u.[name] AS [userName],
        ISNULL(i.[state], N'NUEVO') AS [state],
        i.[fuente],
        i.[serie],
        i.[consecutivo],
        ISNULL(i.[isExcelImport], 0) AS [isExcelImport],
        i.[zeusInvoiceNumber]
    FROM dbo.[Invoices] i
    LEFT JOIN dbo.[Client] c ON i.[clientId] = c.[id]
    LEFT JOIN dbo.[Branch] b ON i.[branchId] = b.[id]
    LEFT JOIN dbo.[Implant] imp ON i.[implantId] = imp.[id]
    LEFT JOIN dbo.[Seller] s ON i.[sellerId] = s.[id]
    LEFT JOIN dbo.[TicketPrinter] tp ON i.[ticketPrinterId] = tp.[id]
    LEFT JOIN dbo.[User] u ON i.[userId] = u.[id]
    WHERE i.[id] = @targetId;

    -- Recordset 1: InvoicesProduct
    SELECT 
        ip.[id],
        ip.[invoiceId],
        ip.[productId],
        p.[description] AS [productName],
        p.[description] AS [productDescription],
        p.[code] AS [productCode],
        ip.[ticketCode],
        ip.[quantity],
        ip.[price],
        ip.[cost],
        ip.[providerId],
        prov.[name] AS [providerName],
        prov.[code] AS [providerCode],
        ip.[prestadoraId],
        prest.[name] AS [prestadoraName],
        prest.[code] AS [prestadoraCode],
        ip.[checkInDate],
        ip.[checkOutDate],
        ip.[nights],
        ip.[paxAdults],
        ip.[paxChildren],
        ip.[serviceType],
        ip.[destination],
        ip.[reservationCode],
        ip.[sellerCommission],
        ip.[ticketPrinterCommission],
        ip.[comboId],
        ip.[mainTaxId],
        ip.[inNationality],
        ip.[servicios],
        ip.[descripcion],
        ip.[itinerary],
        ip.[class],
        ip.[airline],
        ip.[ticketTypeId],
        ip.[providerDueDate],
        ip.[providerInvoice]
    FROM dbo.[InvoicesProduct] ip
    LEFT JOIN dbo.[Product] p ON ip.[productId] = p.[id]
    LEFT JOIN dbo.[Provider] prov ON ip.[providerId] = prov.[id]
    LEFT JOIN dbo.[Prestadora] prest ON ip.[prestadoraId] = prest.[id]
    WHERE ip.[invoiceId] = @targetId
    ORDER BY ip.[id] ASC;

    -- Recordset 2: InvoicesProductTax
    SELECT 
        ipt.[id],
        ipt.[invoiceProductId],
        ipt.[chargeAndTaxId],
        ct.[code] AS [taxCode],
        ct.[name] AS [taxName],
        ct.[type] AS [taxType],
        ISNULL(ipt.[valueTypeSnapshot], ct.[valueType]) AS [taxValueType],
        ISNULL(ipt.[valueSnapshot], ct.[value]) AS [valueSnapshot],
        ISNULL(ipt.[valueTypeSnapshot], ct.[valueType]) AS [valueTypeSnapshot],
        ISNULL(ipt.[isMain], 0) AS [isMain],
        ISNULL(ipt.[explicitAmount], 0) AS [explicitAmount],
        ISNULL(ipt.[explicitAmount], 0) AS [amount],
        ISNULL(ipt.[rate], 0) AS [rate]
    FROM dbo.[InvoicesProductTax] ipt
    JOIN dbo.[InvoicesProduct] ip ON ipt.[invoiceProductId] = ip.[id]
    LEFT JOIN dbo.[ChargeAndTax] ct ON ipt.[chargeAndTaxId] = ct.[id]
    WHERE ip.[invoiceId] = @targetId
    ORDER BY ipt.[id] ASC;

    -- Recordset 3: InvoicesProductPasenger
    SELECT 
        ipp.[id],
        ipp.[invoiceProductId],
        ipp.[name],
        ipp.[firstName],
        ipp.[lastName],
        ipp.[document]
    FROM dbo.[InvoicesProductPasenger] ipp
    JOIN dbo.[InvoicesProduct] ip ON ipp.[invoiceProductId] = ip.[id]
    WHERE ip.[invoiceId] = @targetId
    ORDER BY ipp.[id] ASC;

    -- Recordset 4: InvoicesProductVariable
    SELECT 
        ipv.[id],
        ipv.[invoiceProductId],
        ipv.[masterVariableId],
        mv.[code] AS [variableCode],
        mv.[name] AS [variableName],
        ipv.[value]
    FROM dbo.[InvoicesProductVariable] ipv
    JOIN dbo.[InvoicesProduct] ip ON ipv.[invoiceProductId] = ip.[id]
    LEFT JOIN dbo.[MasterVariable] mv ON ipv.[masterVariableId] = mv.[id]
    WHERE ip.[invoiceId] = @targetId
    ORDER BY ipv.[id] ASC;

    -- Recordset 5: InvoicesProductPayment
    SELECT 
        ippay.[id],
        ippay.[invoiceProductId],
        ippay.[amount],
        ippay.[paymentMethod],
        ippay.[date],
        ippay.[reference],
        ippay.[creditCardId],
        ippay.[authorizationCode],
        ippay.[voucher],
        ippay.[cardNumber],
        ippay.[expirationDate]
    FROM dbo.[InvoicesProductPayment] ippay
    JOIN dbo.[InvoicesProduct] ip ON ippay.[invoiceProductId] = ip.[id]
    WHERE ip.[invoiceId] = @targetId
    ORDER BY ippay.[id] ASC;

    -- Recordset 6: InvoicesProductItinerary
    SELECT 
        ipi.[id],
        ipi.[invoiceProductId],
        ipi.[orden],
        ipi.[origin],
        ipi.[destination],
        ipi.[class],
        ipi.[checkInDate],
        ipi.[checkOutDate],
        ipi.[terminal],
        ipi.[prestadoraCode],
        ipi.[farebasis],
        ipi.[Numflight],
        ipi.[Typeflight],
        ipi.[amount],
        ipi.[co2]
    FROM dbo.[InvoicesProductItinerary] ipi
    JOIN dbo.[InvoicesProduct] ip ON ipi.[invoiceProductId] = ip.[id]
    WHERE ip.[invoiceId] = @targetId
    ORDER BY ipi.[orden] ASC, ipi.[id] ASC;

    -- Recordset 7: InvoicesProductCombo
    SELECT 
        ipc.[id],
        ipc.[invoiceId],
        ipc.[comboId],
        cmb.[name] AS [comboName]
    FROM dbo.[InvoicesProductCombo] ipc
    LEFT JOIN dbo.[Combo] cmb ON ipc.[comboId] = cmb.[id]
    WHERE ipc.[invoiceId] = @targetId
    ORDER BY ipc.[id] ASC;
END;
GO

-- 2.26. spInvoicesCrear
IF OBJECT_ID('dbo.spInvoicesCrear', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spInvoicesCrear;
GO

CREATE PROCEDURE dbo.spInvoicesCrear
    @p_data NVARCHAR(MAX),
    @p_acting_user_id INT = NULL,
    @p_invoice_id INT = NULL OUTPUT,
    @p_mensaje_resultado NVARCHAR(MAX) = NULL OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    BEGIN TRY
        IF NOT EXISTS (SELECT 1 FROM dbo.[Invoices])
        BEGIN
            DBCC CHECKIDENT ('dbo.[Invoices]', RESEED, 0);
        END

        DECLARE @clientId INT = JSON_VALUE(@p_data, '$.clientId');
        DECLARE @currency NVARCHAR(10) = ISNULL(JSON_VALUE(@p_data, '$.currency'), 'COP');
        DECLARE @exchangeRate FLOAT = ISNULL(CAST(JSON_VALUE(@p_data, '$.exchangeRate') AS FLOAT), 1);
        DECLARE @branchId INT = JSON_VALUE(@p_data, '$.branchId');
        DECLARE @implantId INT = JSON_VALUE(@p_data, '$.implantId');
        DECLARE @sellerId INT = JSON_VALUE(@p_data, '$.sellerId');
        DECLARE @ticketPrinterId INT = JSON_VALUE(@p_data, '$.ticketPrinterId');
        DECLARE @totalAmount FLOAT = ISNULL(CAST(JSON_VALUE(@p_data, '$.totalAmount') AS FLOAT), 0);
        DECLARE @baseCommissionable FLOAT = ISNULL(CAST(JSON_VALUE(@p_data, '$.baseCommissionable') AS FLOAT), 0);
        DECLARE @chargesAndTaxes FLOAT = ISNULL(CAST(JSON_VALUE(@p_data, '$.chargesAndTaxes') AS FLOAT), 0);
        DECLARE @commissionPercentage FLOAT = ISNULL(CAST(JSON_VALUE(@p_data, '$.commissionPercentage') AS FLOAT), 0);
        DECLARE @fuente NVARCHAR(20) = ISNULL(JSON_VALUE(@p_data, '$.fuente'), 'FAC');
        DECLARE @serie NVARCHAR(20) = JSON_VALUE(@p_data, '$.serie');
        DECLARE @consecutivo NVARCHAR(50) = JSON_VALUE(@p_data, '$.consecutivo');
        DECLARE @date DATETIME2 = TRY_CAST(JSON_VALUE(@p_data, '$.date') AS DATETIME2);
        DECLARE @dueDate DATETIME2 = TRY_CAST(JSON_VALUE(@p_data, '$.dueDate') AS DATETIME2);

        IF @date IS NULL SET @date = GETDATE();
        IF @dueDate IS NULL SET @dueDate = @date;

        DECLARE @actingUserId INT = COALESCE(@p_acting_user_id, TRY_CAST(JSON_VALUE(@p_data, '$.userId') AS INT));
        IF @actingUserId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[User] WHERE id = @actingUserId)
            SET @actingUserId = NULL;

        IF @actingUserId IS NULL
        BEGIN
            SET @p_invoice_id = 0;
            SET @p_mensaje_resultado = N'ERROR: No se pudo identificar el usuario que ejecuta la creación de la factura. Por favor inicie sesión nuevamente.';
            SELECT @p_invoice_id AS p_invoice_id, @p_mensaje_resultado AS p_mensaje_resultado;
            RETURN;
        END;

        IF @clientId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[Client] WHERE id = @clientId)
            SET @clientId = NULL;
        IF @branchId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[Branch] WHERE id = @branchId)
            SET @branchId = NULL;
        IF @sellerId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[Seller] WHERE id = @sellerId)
            SET @sellerId = NULL;
        IF @implantId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[Implant] WHERE id = @implantId)
            SET @implantId = NULL;
        IF @ticketPrinterId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[TicketPrinter] WHERE id = @ticketPrinterId)
            SET @ticketPrinterId = NULL;

        BEGIN TRANSACTION;

        IF @consecutivo IS NULL OR LTRIM(RTRIM(@consecutivo)) = ''
        BEGIN
            EXEC dbo.spObtenerSiguienteConsecutivo N'INVOICE', @branchId, @implantId, @consecutivo OUTPUT;
        END

        DECLARE @internalNumber NVARCHAR(100) = CASE 
            WHEN @serie IS NOT NULL AND LTRIM(RTRIM(@serie)) <> '' THEN CONCAT(@serie, '-', @consecutivo)
            ELSE @consecutivo
        END;

        INSERT INTO dbo.[Invoices] (
            [internalNumber], [date], [dueDate], [clientId], [currency], [exchangeRate],
            [branchId], [implantId], [sellerId], [ticketPrinterId],
            [baseCommissionable], [commissionPercentage], [chargesAndTaxes],
            [totalAmount], [userId], [state], [fuente], [serie], [consecutivo], [isExcelImport]
        ) VALUES (
            @internalNumber, @date, @dueDate, @clientId, @currency, @exchangeRate,
            @branchId, @implantId, @sellerId, @ticketPrinterId,
            @baseCommissionable, @commissionPercentage, @chargesAndTaxes,
            @totalAmount, @actingUserId, N'NUEVO', @fuente, @serie, @consecutivo, 0
        );

        SET @p_invoice_id = SCOPE_IDENTITY();

        -- Inserción de Combos
        IF JSON_QUERY(@p_data, '$.combos') IS NOT NULL
        BEGIN
            INSERT INTO dbo.[InvoicesProductCombo] ([invoiceId], [comboId])
            SELECT @p_invoice_id, CAST(JSON_VALUE(value, '$.comboId') AS INT)
            FROM OPENJSON(@p_data, '$.combos')
            WHERE JSON_VALUE(value, '$.comboId') IS NOT NULL;
        END;

        -- Inserción de Items (InvoicesProduct)
        IF JSON_QUERY(@p_data, '$.items') IS NOT NULL
        BEGIN
            DECLARE item_cursor CURSOR LOCAL FAST_FORWARD FOR
            SELECT [key], [value]
            FROM OPENJSON(@p_data, '$.items');

            OPEN item_cursor;
            DECLARE @itemKey NVARCHAR(50), @itemJson NVARCHAR(MAX);

            FETCH NEXT FROM item_cursor INTO @itemKey, @itemJson;
            WHILE @@FETCH_STATUS = 0
            BEGIN
                DECLARE @prodId INT = TRY_CAST(JSON_VALUE(@itemJson, '$.productId') AS INT);
                DECLARE @provId INT = TRY_CAST(JSON_VALUE(@itemJson, '$.providerId') AS INT);
                DECLARE @prestId INT = TRY_CAST(JSON_VALUE(@itemJson, '$.prestadoraId') AS INT);
                DECLARE @ticketCode NVARCHAR(100) = JSON_VALUE(@itemJson, '$.ticketCode');
                DECLARE @qty INT = ISNULL(TRY_CAST(JSON_VALUE(@itemJson, '$.quantity') AS INT), 1);
                DECLARE @price FLOAT = ISNULL(TRY_CAST(JSON_VALUE(@itemJson, '$.price') AS FLOAT), 0);
                DECLARE @cost FLOAT = ISNULL(TRY_CAST(JSON_VALUE(@itemJson, '$.cost') AS FLOAT), 0);
                DECLARE @checkIn DATETIME2 = TRY_CAST(JSON_VALUE(@itemJson, '$.checkIn') AS DATETIME2);
                DECLARE @checkOut DATETIME2 = TRY_CAST(JSON_VALUE(@itemJson, '$.checkOut') AS DATETIME2);
                DECLARE @nights INT = TRY_CAST(JSON_VALUE(@itemJson, '$.nights') AS INT);
                DECLARE @paxAdults INT = ISNULL(TRY_CAST(JSON_VALUE(@itemJson, '$.paxAdults') AS INT), 1);
                DECLARE @paxChildren INT = ISNULL(TRY_CAST(JSON_VALUE(@itemJson, '$.paxChildren') AS INT), 0);
                DECLARE @srvType NVARCHAR(100) = JSON_VALUE(@itemJson, '$.serviceType');
                DECLARE @dest NVARCHAR(250) = JSON_VALUE(@itemJson, '$.destination');
                DECLARE @resCode NVARCHAR(100) = JSON_VALUE(@itemJson, '$.reservationCode');
                DECLARE @sComm FLOAT = ISNULL(TRY_CAST(JSON_VALUE(@itemJson, '$.sellerCommission') AS FLOAT), 0);
                DECLARE @tpComm FLOAT = ISNULL(TRY_CAST(JSON_VALUE(@itemJson, '$.ticketPrinterCommission') AS FLOAT), 0);
                DECLARE @comboId INT = TRY_CAST(JSON_VALUE(@itemJson, '$.comboId') AS INT);
                DECLARE @mainTaxId INT = TRY_CAST(JSON_VALUE(@itemJson, '$.mainTaxId') AS INT);
                DECLARE @inNat INT = ISNULL(TRY_CAST(JSON_VALUE(@itemJson, '$.inNationality') AS INT), 1);
                DECLARE @servicios NVARCHAR(MAX) = JSON_VALUE(@itemJson, '$.servicios');
                DECLARE @descripcion NVARCHAR(MAX) = ISNULL(JSON_VALUE(@itemJson, '$.descripcion'), JSON_VALUE(@itemJson, '$.itemDescription'));
                DECLARE @itin NVARCHAR(MAX) = JSON_VALUE(@itemJson, '$.itinerary');
                DECLARE @class NVARCHAR(50) = JSON_VALUE(@itemJson, '$.class');
                DECLARE @airline NVARCHAR(100) = JSON_VALUE(@itemJson, '$.airline');
                DECLARE @ticketTypeId INT = TRY_CAST(JSON_VALUE(@itemJson, '$.ticketTypeId') AS INT);
                DECLARE @provDueDate DATETIME2 = TRY_CAST(JSON_VALUE(@itemJson, '$.providerDueDate') AS DATETIME2);
                DECLARE @provInvoice NVARCHAR(100) = JSON_VALUE(@itemJson, '$.providerInvoice');
                DECLARE @isAutoGen BIT = CASE WHEN LOWER(ISNULL(JSON_VALUE(@itemJson, '$.isAutoGenerated'), 'false')) IN ('true', '1') THEN 1 ELSE 0 END;
                DECLARE @autoRuleId INT = TRY_CAST(JSON_VALUE(@itemJson, '$.autoRuleId') AS INT);
                DECLARE @sourceLineKey NVARCHAR(120) = JSON_VALUE(@itemJson, '$.sourceProductLineKey');

                IF @prodId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[Product] WHERE id = @prodId) SET @prodId = NULL;
                IF @provId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[Provider] WHERE id = @provId) SET @provId = NULL;
                IF @prestId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[Prestadora] WHERE id = @prestId) SET @prestId = NULL;
                IF @ticketTypeId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[TicketType] WHERE id = @ticketTypeId) SET @ticketTypeId = NULL;

                INSERT INTO dbo.[InvoicesProduct] (
                    [invoiceId], [productId], [ticketCode], [quantity], [price], [cost],
                    [providerId], [prestadoraId], [checkInDate], [checkOutDate], [nights],
                    [paxAdults], [paxChildren], [serviceType], [destination], [reservationCode],
                    [sellerCommission], [ticketPrinterCommission], [comboId], [mainTaxId], [inNationality],
                    [servicios], [descripcion], [itinerary], [class], [airline], [ticketTypeId],
                    [providerDueDate], [providerInvoice], [isAutoGenerated], [autoRuleId], [sourceProductLineKey]
                ) VALUES (
                    @p_invoice_id, @prodId, @ticketCode, @qty, @price, @cost,
                    @provId, @prestId, @checkIn, @checkOut, @nights,
                    @paxAdults, @paxChildren, @srvType, @dest, @resCode,
                    @sComm, @tpComm, @comboId, @mainTaxId, @inNat,
                    @servicios, @descripcion, @itin, @class, @airline, @ticketTypeId,
                    @provDueDate, @provInvoice, @isAutoGen, @autoRuleId, @sourceLineKey
                );

                DECLARE @newIpId INT = SCOPE_IDENTITY();

                -- Impuestos del Item
                IF JSON_QUERY(@itemJson, '$.appliedTaxes') IS NOT NULL
                BEGIN
                    INSERT INTO dbo.[InvoicesProductTax] ([invoiceProductId], [chargeAndTaxId], [explicitAmount], [rate], [valueSnapshot], [valueTypeSnapshot], [isMain])
                    SELECT 
                        @newIpId,
                        TRY_CAST(ISNULL(JSON_VALUE(tax.value, '$.chargeAndTaxId'), JSON_VALUE(tax.value, '$.id')) AS INT),
                        ISNULL(TRY_CAST(ISNULL(JSON_VALUE(tax.value, '$.explicitAmount'), JSON_VALUE(tax.value, '$.amount')) AS FLOAT), 0),
                        ISNULL(TRY_CAST(JSON_VALUE(tax.value, '$.rate') AS FLOAT), 0),
                        ISNULL(TRY_CAST(JSON_VALUE(tax.value, '$.valueSnapshot') AS FLOAT), 0),
                        ISNULL(JSON_VALUE(tax.value, '$.valueTypeSnapshot'), 'PERCENTAGE'),
                        CASE WHEN TRY_CAST(ISNULL(JSON_VALUE(tax.value, '$.chargeAndTaxId'), JSON_VALUE(tax.value, '$.id')) AS INT) = @mainTaxId OR JSON_VALUE(tax.value, '$.isMain') = 'true' THEN 1 ELSE 0 END
                    FROM OPENJSON(@itemJson, '$.appliedTaxes') AS tax
                    WHERE ISNULL(JSON_VALUE(tax.value, '$.chargeAndTaxId'), JSON_VALUE(tax.value, '$.id')) IS NOT NULL;
                END;

                -- Pasajeros del Item
                IF JSON_QUERY(@itemJson, '$.passengers') IS NOT NULL
                BEGIN
                    INSERT INTO dbo.[InvoicesProductPasenger] ([invoiceProductId], [name], [firstName], [lastName], [document])
                    SELECT 
                        @newIpId,
                        LTRIM(RTRIM(COALESCE(
                            NULLIF(CONCAT(ISNULL(JSON_VALUE(pax.value, '$.firstName'), N''), N' ', ISNULL(JSON_VALUE(pax.value, '$.lastName'), N'')), N' '),
                            JSON_VALUE(pax.value, '$.name'),
                            N''
                        ))),
                        COALESCE(
                            NULLIF(LTRIM(RTRIM(JSON_VALUE(pax.value, '$.firstName'))), N''),
                            CASE 
                                WHEN CHARINDEX(' ', LTRIM(RTRIM(JSON_VALUE(pax.value, '$.name')))) = 0 THEN LTRIM(RTRIM(JSON_VALUE(pax.value, '$.name')))
                                ELSE SUBSTRING(LTRIM(RTRIM(JSON_VALUE(pax.value, '$.name'))), 1, CHARINDEX(' ', LTRIM(RTRIM(JSON_VALUE(pax.value, '$.name')))) - 1)
                            END
                        ),
                        COALESCE(
                            NULLIF(LTRIM(RTRIM(JSON_VALUE(pax.value, '$.lastName'))), N''),
                            CASE 
                                WHEN CHARINDEX(' ', LTRIM(RTRIM(JSON_VALUE(pax.value, '$.name')))) = 0 THEN N''
                                ELSE SUBSTRING(LTRIM(RTRIM(JSON_VALUE(pax.value, '$.name'))), CHARINDEX(' ', LTRIM(RTRIM(JSON_VALUE(pax.value, '$.name')))) + 1, LEN(JSON_VALUE(pax.value, '$.name')))
                            END
                        ),
                        JSON_VALUE(pax.value, '$.document')
                    FROM OPENJSON(@itemJson, '$.passengers') AS pax
                    WHERE (JSON_VALUE(pax.value, '$.name') IS NOT NULL AND TRIM(JSON_VALUE(pax.value, '$.name')) <> '')
                       OR (JSON_VALUE(pax.value, '$.firstName') IS NOT NULL AND TRIM(JSON_VALUE(pax.value, '$.firstName')) <> '')
                       OR (JSON_VALUE(pax.value, '$.lastName') IS NOT NULL AND TRIM(JSON_VALUE(pax.value, '$.lastName')) <> '');
                END;

                -- Variables del Item
                IF JSON_QUERY(@itemJson, '$.variables') IS NOT NULL
                BEGIN
                    INSERT INTO dbo.[InvoicesProductVariable] ([invoiceProductId], [masterVariableId], [value])
                    SELECT 
                        @newIpId,
                        TRY_CAST(JSON_VALUE(vr.value, '$.masterVariableId') AS INT),
                        JSON_VALUE(vr.value, '$.value')
                    FROM OPENJSON(@itemJson, '$.variables') AS vr
                    WHERE JSON_VALUE(vr.value, '$.masterVariableId') IS NOT NULL;
                END;

                -- Pagos del Item
                IF JSON_QUERY(@itemJson, '$.payments') IS NOT NULL
                BEGIN
                    INSERT INTO dbo.[InvoicesProductPayment] (
                        [invoiceProductId], [amount], [paymentMethod], [date], [reference],
                        [creditCardId], [authorizationCode], [voucher], [cardNumber], [expirationDate]
                    )
                    SELECT 
                        @newIpId,
                        ISNULL(TRY_CAST(JSON_VALUE(pay.value, '$.amount') AS FLOAT), 0),
                        JSON_VALUE(pay.value, '$.paymentMethod'),
                        TRY_CAST(JSON_VALUE(pay.value, '$.date') AS DATETIME2),
                        JSON_VALUE(pay.value, '$.reference'),
                        TRY_CAST(JSON_VALUE(pay.value, '$.creditCardId') AS INT),
                        JSON_VALUE(pay.value, '$.authorizationCode'),
                        JSON_VALUE(pay.value, '$.voucher'),
                        JSON_VALUE(pay.value, '$.cardNumber'),
                        JSON_VALUE(pay.value, '$.expirationDate')
                    FROM OPENJSON(@itemJson, '$.payments') AS pay;
                END;

                -- Itinerarios del Item
                IF JSON_QUERY(@itemJson, '$.itinerariesItineraryList') IS NOT NULL
                BEGIN
                    INSERT INTO dbo.[InvoicesProductItinerary] (
                        [invoiceProductId], [orden], [origin], [destination], [class],
                        [checkInDate], [checkOutDate], [terminal], [prestadoraCode], [farebasis],
                        [Numflight], [Typeflight], [amount], [co2]
                    )
                    SELECT 
                        @newIpId,
                        ISNULL(TRY_CAST(JSON_VALUE(itin.value, '$.orden') AS INT), 1),
                        JSON_VALUE(itin.value, '$.origin'),
                        JSON_VALUE(itin.value, '$.destination'),
                        JSON_VALUE(itin.value, '$.class'),
                        TRY_CAST(JSON_VALUE(itin.value, '$.checkInDate') AS DATETIME2),
                        TRY_CAST(JSON_VALUE(itin.value, '$.checkOutDate') AS DATETIME2),
                        JSON_VALUE(itin.value, '$.terminal'),
                        JSON_VALUE(itin.value, '$.prestadoraCode'),
                        JSON_VALUE(itin.value, '$.farebasis'),
                        JSON_VALUE(itin.value, '$.Numflight'),
                        JSON_VALUE(itin.value, '$.Typeflight'),
                        TRY_CAST(JSON_VALUE(itin.value, '$.amount') AS FLOAT),
                        TRY_CAST(JSON_VALUE(itin.value, '$.co2') AS FLOAT)
                    FROM OPENJSON(@itemJson, '$.itinerariesItineraryList') AS itin;
                END;

                FETCH NEXT FROM item_cursor INTO @itemKey, @itemJson;
            END;

            CLOSE item_cursor;
            DEALLOCATE item_cursor;
        END;

        COMMIT TRANSACTION;

        SET @p_mensaje_resultado = CONCAT(N'SUCCESS: Factura creada exitosamente con ID ', @p_invoice_id, N' y consecutivo ', @internalNumber);
        SELECT @p_invoice_id AS p_invoice_id, @p_mensaje_resultado AS p_mensaje_resultado;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        SET @p_invoice_id = 0;
        SET @p_mensaje_resultado = CONCAT(N'ERROR: ', ERROR_MESSAGE());
        SELECT @p_invoice_id AS p_invoice_id, @p_mensaje_resultado AS p_mensaje_resultado;
    END CATCH;
END;
GO

-- 2.27. spInvoicesActualizar
IF OBJECT_ID('dbo.spInvoicesActualizar', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spInvoicesActualizar;
GO

CREATE PROCEDURE dbo.spInvoicesActualizar
    @p_id INT,
    @p_data NVARCHAR(MAX),
    @p_acting_user_id INT = NULL,
    @p_mensaje_resultado NVARCHAR(MAX) = NULL OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    BEGIN TRY
        IF NOT EXISTS (SELECT 1 FROM dbo.[Invoices] WHERE id = @p_id)
        BEGIN
            SET @p_mensaje_resultado = CONCAT(N'ERROR: La factura con ID ', @p_id, N' no existe.');
            SELECT @p_mensaje_resultado AS p_mensaje_resultado;
            RETURN;
        END;

        DECLARE @clientId INT = JSON_VALUE(@p_data, '$.clientId');
        DECLARE @currency NVARCHAR(10) = ISNULL(JSON_VALUE(@p_data, '$.currency'), 'COP');
        DECLARE @exchangeRate FLOAT = ISNULL(CAST(JSON_VALUE(@p_data, '$.exchangeRate') AS FLOAT), 1);
        DECLARE @branchId INT = JSON_VALUE(@p_data, '$.branchId');
        DECLARE @implantId INT = JSON_VALUE(@p_data, '$.implantId');
        DECLARE @sellerId INT = JSON_VALUE(@p_data, '$.sellerId');
        DECLARE @ticketPrinterId INT = JSON_VALUE(@p_data, '$.ticketPrinterId');
        DECLARE @totalAmount FLOAT = ISNULL(CAST(JSON_VALUE(@p_data, '$.totalAmount') AS FLOAT), 0);
        DECLARE @baseCommissionable FLOAT = ISNULL(CAST(JSON_VALUE(@p_data, '$.baseCommissionable') AS FLOAT), 0);
        DECLARE @chargesAndTaxes FLOAT = ISNULL(CAST(JSON_VALUE(@p_data, '$.chargesAndTaxes') AS FLOAT), 0);
        DECLARE @commissionPercentage FLOAT = ISNULL(CAST(JSON_VALUE(@p_data, '$.commissionPercentage') AS FLOAT), 0);
        DECLARE @fuente NVARCHAR(20) = JSON_VALUE(@p_data, '$.fuente');
        DECLARE @serie NVARCHAR(20) = JSON_VALUE(@p_data, '$.serie');
        DECLARE @consecutivo NVARCHAR(50) = JSON_VALUE(@p_data, '$.consecutivo');
        DECLARE @date DATETIME2 = TRY_CAST(JSON_VALUE(@p_data, '$.date') AS DATETIME2);
        DECLARE @dueDate DATETIME2 = TRY_CAST(JSON_VALUE(@p_data, '$.dueDate') AS DATETIME2);
        DECLARE @state NVARCHAR(50) = ISNULL(JSON_VALUE(@p_data, '$.state'), N'NUEVO');

        IF @date IS NULL SET @date = GETDATE();
        IF @dueDate IS NULL SET @dueDate = @date;

        DECLARE @actingUserId INT = COALESCE(@p_acting_user_id, TRY_CAST(JSON_VALUE(@p_data, '$.userId') AS INT));
        IF @actingUserId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[User] WHERE id = @actingUserId)
            SET @actingUserId = NULL;

        IF @actingUserId IS NULL
        BEGIN
            SET @p_mensaje_resultado = N'ERROR: No se pudo identificar el usuario que ejecuta la actualización de la factura. Por favor inicie sesión nuevamente.';
            SELECT @p_mensaje_resultado AS p_mensaje_resultado;
            RETURN;
        END;

        IF @clientId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[Client] WHERE id = @clientId)
            SET @clientId = NULL;
        IF @branchId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[Branch] WHERE id = @branchId)
            SET @branchId = NULL;
        IF @sellerId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[Seller] WHERE id = @sellerId)
            SET @sellerId = NULL;
        IF @implantId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[Implant] WHERE id = @implantId)
            SET @implantId = NULL;
        IF @ticketPrinterId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[TicketPrinter] WHERE id = @ticketPrinterId)
            SET @ticketPrinterId = NULL;

        BEGIN TRANSACTION;

        UPDATE dbo.[Invoices]
        SET [clientId] = ISNULL(@clientId, [clientId]),
            [currency] = ISNULL(@currency, [currency]),
            [exchangeRate] = ISNULL(@exchangeRate, [exchangeRate]),
            [branchId] = @branchId,
            [implantId] = @implantId,
            [sellerId] = @sellerId,
            [ticketPrinterId] = @ticketPrinterId,
            [totalAmount] = @totalAmount,
            [baseCommissionable] = @baseCommissionable,
            [chargesAndTaxes] = @chargesAndTaxes,
            [commissionPercentage] = @commissionPercentage,
            [fuente] = ISNULL(@fuente, [fuente]),
            [serie] = ISNULL(@serie, [serie]),
            [consecutivo] = ISNULL(@consecutivo, [consecutivo]),
            [date] = @date,
            [dueDate] = @dueDate,
            [state] = @state
        WHERE id = @p_id;

        -- Limpieza de detalles anteriores
        DELETE FROM dbo.[InvoicesProductTax] WHERE invoiceProductId IN (SELECT id FROM dbo.[InvoicesProduct] WHERE invoiceId = @p_id);
        DELETE FROM dbo.[InvoicesProductPasenger] WHERE invoiceProductId IN (SELECT id FROM dbo.[InvoicesProduct] WHERE invoiceId = @p_id);
        DELETE FROM dbo.[InvoicesProductVariable] WHERE invoiceProductId IN (SELECT id FROM dbo.[InvoicesProduct] WHERE invoiceId = @p_id);
        DELETE FROM dbo.[InvoicesProductPayment] WHERE invoiceProductId IN (SELECT id FROM dbo.[InvoicesProduct] WHERE invoiceId = @p_id);
        DELETE FROM dbo.[InvoicesProductItinerary] WHERE invoiceProductId IN (SELECT id FROM dbo.[InvoicesProduct] WHERE invoiceId = @p_id);
        DELETE FROM dbo.[InvoicesProductCombo] WHERE invoiceId = @p_id;
        DELETE FROM dbo.[InvoicesProduct] WHERE invoiceId = @p_id;

        -- Inserción de Combos
        IF JSON_QUERY(@p_data, '$.combos') IS NOT NULL
        BEGIN
            INSERT INTO dbo.[InvoicesProductCombo] ([invoiceId], [comboId])
            SELECT @p_id, CAST(JSON_VALUE(value, '$.comboId') AS INT)
            FROM OPENJSON(@p_data, '$.combos')
            WHERE JSON_VALUE(value, '$.comboId') IS NOT NULL;
        END;

        -- Inserción de Items (InvoicesProduct)
        IF JSON_QUERY(@p_data, '$.items') IS NOT NULL
        BEGIN
            DECLARE item_cursor CURSOR LOCAL FAST_FORWARD FOR
            SELECT [key], [value]
            FROM OPENJSON(@p_data, '$.items');

            OPEN item_cursor;
            DECLARE @itemKey NVARCHAR(50), @itemJson NVARCHAR(MAX);

            FETCH NEXT FROM item_cursor INTO @itemKey, @itemJson;
            WHILE @@FETCH_STATUS = 0
            BEGIN
                DECLARE @prodId INT = TRY_CAST(JSON_VALUE(@itemJson, '$.productId') AS INT);
                DECLARE @provId INT = TRY_CAST(JSON_VALUE(@itemJson, '$.providerId') AS INT);
                DECLARE @prestId INT = TRY_CAST(JSON_VALUE(@itemJson, '$.prestadoraId') AS INT);
                DECLARE @ticketCode NVARCHAR(100) = JSON_VALUE(@itemJson, '$.ticketCode');
                DECLARE @qty INT = ISNULL(TRY_CAST(JSON_VALUE(@itemJson, '$.quantity') AS INT), 1);
                DECLARE @price FLOAT = ISNULL(TRY_CAST(JSON_VALUE(@itemJson, '$.price') AS FLOAT), 0);
                DECLARE @cost FLOAT = ISNULL(TRY_CAST(JSON_VALUE(@itemJson, '$.cost') AS FLOAT), 0);
                DECLARE @checkIn DATETIME2 = TRY_CAST(JSON_VALUE(@itemJson, '$.checkIn') AS DATETIME2);
                DECLARE @checkOut DATETIME2 = TRY_CAST(JSON_VALUE(@itemJson, '$.checkOut') AS DATETIME2);
                DECLARE @nights INT = TRY_CAST(JSON_VALUE(@itemJson, '$.nights') AS INT);
                DECLARE @paxAdults INT = ISNULL(TRY_CAST(JSON_VALUE(@itemJson, '$.paxAdults') AS INT), 1);
                DECLARE @paxChildren INT = ISNULL(TRY_CAST(JSON_VALUE(@itemJson, '$.paxChildren') AS INT), 0);
                DECLARE @srvType NVARCHAR(100) = JSON_VALUE(@itemJson, '$.serviceType');
                DECLARE @dest NVARCHAR(250) = JSON_VALUE(@itemJson, '$.destination');
                DECLARE @resCode NVARCHAR(100) = JSON_VALUE(@itemJson, '$.reservationCode');
                DECLARE @sComm FLOAT = ISNULL(TRY_CAST(JSON_VALUE(@itemJson, '$.sellerCommission') AS FLOAT), 0);
                DECLARE @tpComm FLOAT = ISNULL(TRY_CAST(JSON_VALUE(@itemJson, '$.ticketPrinterCommission') AS FLOAT), 0);
                DECLARE @comboId INT = TRY_CAST(JSON_VALUE(@itemJson, '$.comboId') AS INT);
                DECLARE @mainTaxId INT = TRY_CAST(JSON_VALUE(@itemJson, '$.mainTaxId') AS INT);
                DECLARE @inNat INT = ISNULL(TRY_CAST(JSON_VALUE(@itemJson, '$.inNationality') AS INT), 1);
                DECLARE @servicios NVARCHAR(MAX) = JSON_VALUE(@itemJson, '$.servicios');
                DECLARE @descripcion NVARCHAR(MAX) = ISNULL(JSON_VALUE(@itemJson, '$.descripcion'), JSON_VALUE(@itemJson, '$.itemDescription'));
                DECLARE @itin NVARCHAR(MAX) = JSON_VALUE(@itemJson, '$.itinerary');
                DECLARE @class NVARCHAR(50) = JSON_VALUE(@itemJson, '$.class');
                DECLARE @airline NVARCHAR(100) = JSON_VALUE(@itemJson, '$.airline');
                DECLARE @ticketTypeId INT = TRY_CAST(JSON_VALUE(@itemJson, '$.ticketTypeId') AS INT);
                DECLARE @provDueDate DATETIME2 = TRY_CAST(JSON_VALUE(@itemJson, '$.providerDueDate') AS DATETIME2);
                DECLARE @provInvoice NVARCHAR(100) = JSON_VALUE(@itemJson, '$.providerInvoice');

                IF @prodId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[Product] WHERE id = @prodId) SET @prodId = NULL;
                IF @provId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[Provider] WHERE id = @provId) SET @provId = NULL;
                IF @prestId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[Prestadora] WHERE id = @prestId) SET @prestId = NULL;
                IF @ticketTypeId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[TicketType] WHERE id = @ticketTypeId) SET @ticketTypeId = NULL;

                INSERT INTO dbo.[InvoicesProduct] (
                    [invoiceId], [productId], [ticketCode], [quantity], [price], [cost],
                    [providerId], [prestadoraId], [checkInDate], [checkOutDate], [nights],
                    [paxAdults], [paxChildren], [serviceType], [destination], [reservationCode],
                    [sellerCommission], [ticketPrinterCommission], [comboId], [mainTaxId], [inNationality],
                    [servicios], [descripcion], [itinerary], [class], [airline], [ticketTypeId],
                    [providerDueDate], [providerInvoice]
                ) VALUES (
                    @p_id, @prodId, @ticketCode, @qty, @price, @cost,
                    @provId, @prestId, @checkIn, @checkOut, @nights,
                    @paxAdults, @paxChildren, @srvType, @dest, @resCode,
                    @sComm, @tpComm, @comboId, @mainTaxId, @inNat,
                    @servicios, @descripcion, @itin, @class, @airline, @ticketTypeId,
                    @provDueDate, @provInvoice
                );

                DECLARE @newIpId INT = SCOPE_IDENTITY();

                -- Impuestos del Item
                IF JSON_QUERY(@itemJson, '$.appliedTaxes') IS NOT NULL
                BEGIN
                    INSERT INTO dbo.[InvoicesProductTax] ([invoiceProductId], [chargeAndTaxId], [explicitAmount], [rate], [valueSnapshot], [valueTypeSnapshot], [isMain])
                    SELECT 
                        @newIpId,
                        TRY_CAST(ISNULL(JSON_VALUE(tax.value, '$.chargeAndTaxId'), JSON_VALUE(tax.value, '$.id')) AS INT),
                        ISNULL(TRY_CAST(ISNULL(JSON_VALUE(tax.value, '$.explicitAmount'), JSON_VALUE(tax.value, '$.amount')) AS FLOAT), 0),
                        ISNULL(TRY_CAST(JSON_VALUE(tax.value, '$.rate') AS FLOAT), 0),
                        ISNULL(TRY_CAST(JSON_VALUE(tax.value, '$.valueSnapshot') AS FLOAT), 0),
                        ISNULL(JSON_VALUE(tax.value, '$.valueTypeSnapshot'), 'PERCENTAGE'),
                        CASE WHEN TRY_CAST(ISNULL(JSON_VALUE(tax.value, '$.chargeAndTaxId'), JSON_VALUE(tax.value, '$.id')) AS INT) = @mainTaxId OR JSON_VALUE(tax.value, '$.isMain') = 'true' THEN 1 ELSE 0 END
                    FROM OPENJSON(@itemJson, '$.appliedTaxes') AS tax
                    WHERE ISNULL(JSON_VALUE(tax.value, '$.chargeAndTaxId'), JSON_VALUE(tax.value, '$.id')) IS NOT NULL;
                END;

                -- Pasajeros del Item
                IF JSON_QUERY(@itemJson, '$.passengers') IS NOT NULL
                BEGIN
                    INSERT INTO dbo.[InvoicesProductPasenger] ([invoiceProductId], [name], [firstName], [lastName], [document])
                    SELECT 
                        @newIpId,
                        LTRIM(RTRIM(COALESCE(
                            NULLIF(CONCAT(ISNULL(JSON_VALUE(pax.value, '$.firstName'), N''), N' ', ISNULL(JSON_VALUE(pax.value, '$.lastName'), N'')), N' '),
                            JSON_VALUE(pax.value, '$.name'),
                            N''
                        ))),
                        COALESCE(
                            NULLIF(LTRIM(RTRIM(JSON_VALUE(pax.value, '$.firstName'))), N''),
                            CASE 
                                WHEN CHARINDEX(' ', LTRIM(RTRIM(JSON_VALUE(pax.value, '$.name')))) = 0 THEN LTRIM(RTRIM(JSON_VALUE(pax.value, '$.name')))
                                ELSE SUBSTRING(LTRIM(RTRIM(JSON_VALUE(pax.value, '$.name'))), 1, CHARINDEX(' ', LTRIM(RTRIM(JSON_VALUE(pax.value, '$.name')))) - 1)
                            END
                        ),
                        COALESCE(
                            NULLIF(LTRIM(RTRIM(JSON_VALUE(pax.value, '$.lastName'))), N''),
                            CASE 
                                WHEN CHARINDEX(' ', LTRIM(RTRIM(JSON_VALUE(pax.value, '$.name')))) = 0 THEN N''
                                ELSE SUBSTRING(LTRIM(RTRIM(JSON_VALUE(pax.value, '$.name'))), CHARINDEX(' ', LTRIM(RTRIM(JSON_VALUE(pax.value, '$.name')))) + 1, LEN(JSON_VALUE(pax.value, '$.name')))
                            END
                        ),
                        JSON_VALUE(pax.value, '$.document')
                    FROM OPENJSON(@itemJson, '$.passengers') AS pax
                    WHERE (JSON_VALUE(pax.value, '$.name') IS NOT NULL AND TRIM(JSON_VALUE(pax.value, '$.name')) <> '')
                       OR (JSON_VALUE(pax.value, '$.firstName') IS NOT NULL AND TRIM(JSON_VALUE(pax.value, '$.firstName')) <> '')
                       OR (JSON_VALUE(pax.value, '$.lastName') IS NOT NULL AND TRIM(JSON_VALUE(pax.value, '$.lastName')) <> '');
                END;

                -- Variables del Item
                IF JSON_QUERY(@itemJson, '$.variables') IS NOT NULL
                BEGIN
                    INSERT INTO dbo.[InvoicesProductVariable] ([invoiceProductId], [masterVariableId], [value])
                    SELECT 
                        @newIpId,
                        TRY_CAST(JSON_VALUE(vr.value, '$.masterVariableId') AS INT),
                        JSON_VALUE(vr.value, '$.value')
                    FROM OPENJSON(@itemJson, '$.variables') AS vr
                    WHERE JSON_VALUE(vr.value, '$.masterVariableId') IS NOT NULL;
                END;

                -- Pagos del Item
                IF JSON_QUERY(@itemJson, '$.payments') IS NOT NULL
                BEGIN
                    INSERT INTO dbo.[InvoicesProductPayment] (
                        [invoiceProductId], [amount], [paymentMethod], [date], [reference],
                        [creditCardId], [authorizationCode], [voucher], [cardNumber], [expirationDate]
                    )
                    SELECT 
                        @newIpId,
                        ISNULL(TRY_CAST(JSON_VALUE(pay.value, '$.amount') AS FLOAT), 0),
                        JSON_VALUE(pay.value, '$.paymentMethod'),
                        TRY_CAST(JSON_VALUE(pay.value, '$.date') AS DATETIME2),
                        JSON_VALUE(pay.value, '$.reference'),
                        TRY_CAST(JSON_VALUE(pay.value, '$.creditCardId') AS INT),
                        JSON_VALUE(pay.value, '$.authorizationCode'),
                        JSON_VALUE(pay.value, '$.voucher'),
                        JSON_VALUE(pay.value, '$.cardNumber'),
                        JSON_VALUE(pay.value, '$.expirationDate')
                    FROM OPENJSON(@itemJson, '$.payments') AS pay;
                END;

                -- Itinerarios del Item
                IF JSON_QUERY(@itemJson, '$.itinerariesItineraryList') IS NOT NULL
                BEGIN
                    INSERT INTO dbo.[InvoicesProductItinerary] (
                        [invoiceProductId], [orden], [origin], [destination], [class],
                        [checkInDate], [checkOutDate], [terminal], [prestadoraCode], [farebasis],
                        [Numflight], [Typeflight], [amount], [co2]
                    )
                    SELECT 
                        @newIpId,
                        ISNULL(TRY_CAST(JSON_VALUE(itin.value, '$.orden') AS INT), 1),
                        JSON_VALUE(itin.value, '$.origin'),
                        JSON_VALUE(itin.value, '$.destination'),
                        JSON_VALUE(itin.value, '$.class'),
                        TRY_CAST(JSON_VALUE(itin.value, '$.checkInDate') AS DATETIME2),
                        TRY_CAST(JSON_VALUE(itin.value, '$.checkOutDate') AS DATETIME2),
                        JSON_VALUE(itin.value, '$.terminal'),
                        JSON_VALUE(itin.value, '$.prestadoraCode'),
                        JSON_VALUE(itin.value, '$.farebasis'),
                        JSON_VALUE(itin.value, '$.Numflight'),
                        JSON_VALUE(itin.value, '$.Typeflight'),
                        TRY_CAST(JSON_VALUE(itin.value, '$.amount') AS FLOAT),
                        TRY_CAST(JSON_VALUE(itin.value, '$.co2') AS FLOAT)
                    FROM OPENJSON(@itemJson, '$.itinerariesItineraryList') AS itin;
                END;

                FETCH NEXT FROM item_cursor INTO @itemKey, @itemJson;
            END;

            CLOSE item_cursor;
            DEALLOCATE item_cursor;
        END;

        COMMIT TRANSACTION;

        SET @p_mensaje_resultado = CONCAT(N'SUCCESS: Factura actualizada exitosamente (ID ', @p_id, N')');
        SELECT @p_mensaje_resultado AS p_mensaje_resultado;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        SET @p_mensaje_resultado = CONCAT(N'ERROR: ', ERROR_MESSAGE());
        SELECT @p_mensaje_resultado AS p_mensaje_resultado;
    END CATCH;
END;
GO

-- 2.28. spInvoicesEliminar
IF OBJECT_ID('dbo.spInvoicesEliminar', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spInvoicesEliminar;
GO

CREATE PROCEDURE dbo.spInvoicesEliminar
    @p_id INT,
    @p_acting_user_id INT = NULL,
    @p_mensaje_resultado NVARCHAR(MAX) = NULL OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        IF NOT EXISTS (SELECT 1 FROM dbo.[Invoices] WHERE id = @p_id)
        BEGIN
            SET @p_mensaje_resultado = CONCAT(N'ERROR: La factura con ID ', @p_id, N' no existe.');
            SELECT @p_mensaje_resultado AS p_mensaje_resultado;
            RETURN;
        END;

        UPDATE dbo.[Invoices]
        SET [state] = N'ANULADO'
        WHERE id = @p_id;

        SET @p_mensaje_resultado = CONCAT(N'SUCCESS: Factura anulada exitosamente (ID ', @p_id, N')');
        SELECT @p_mensaje_resultado AS p_mensaje_resultado;
    END TRY
    BEGIN CATCH
        SET @p_mensaje_resultado = CONCAT(N'ERROR: ', ERROR_MESSAGE());
        SELECT @p_mensaje_resultado AS p_mensaje_resultado;
    END CATCH;
END;
GO

-- 2.29. spInvoicesListar
IF OBJECT_ID('dbo.spInvoicesListar', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spInvoicesListar;
GO

CREATE PROCEDURE dbo.spInvoicesListar
AS
BEGIN
    SET NOCOUNT ON;
    SELECT 
        i.[id],
        i.[internalNumber],
        i.[date],
        i.[dueDate],
        i.[clientId],
        c.[name] AS [clientName],
        COALESCE(
            NULLIF(
                (
                    SELECT SUM(ipt.[explicitAmount])
                    FROM dbo.[InvoicesProductTax] ipt
                    JOIN dbo.[InvoicesProduct] ip ON ipt.[invoiceProductId] = ip.[id]
                    WHERE ip.[invoiceId] = i.[id]
                ), 0
            ),
            NULLIF(
                (
                    SELECT SUM(ip.[price] * ip.[quantity])
                    FROM dbo.[InvoicesProduct] ip
                    WHERE ip.[invoiceId] = i.[id]
                ), 0
            ),
            i.[totalAmount],
            0
        ) AS [totalAmount],
        ISNULL(i.[state], 'NUEVO') AS [state],
        ISNULL(i.[isExcelImport], 0) AS [isExcelImport],
        i.[zeusInvoiceNumber],
        i.[fuente],
        i.[serie],
        i.[consecutivo],
        (
            SELECT TOP 1 ipp.[name]
            FROM dbo.[InvoicesProduct] ip
            JOIN dbo.[InvoicesProductPasenger] ipp ON ipp.[invoiceProductId] = ip.[id]
            WHERE ip.[invoiceId] = i.[id] AND ipp.[name] IS NOT NULL AND ipp.[name] <> ''
        ) AS [paxName],
        (
            SELECT TOP 1 ISNULL(prest.[name], prov.[name])
            FROM dbo.[InvoicesProduct] ip
            LEFT JOIN dbo.[Prestadora] prest ON ip.[prestadoraId] = prest.[id]
            LEFT JOIN dbo.[Provider] prov ON ip.[providerId] = prov.[id]
            WHERE ip.[invoiceId] = i.[id] AND (prest.[name] IS NOT NULL OR prov.[name] IS NOT NULL)
        ) AS [providerName],
        (
            SELECT MIN(ip.[checkInDate])
            FROM dbo.[InvoicesProduct] ip
            WHERE ip.[invoiceId] = i.[id]
        ) AS [checkInDate],
        (
            SELECT MAX(ip.[checkOutDate])
            FROM dbo.[InvoicesProduct] ip
            WHERE ip.[invoiceId] = i.[id]
        ) AS [checkOutDate]
    FROM dbo.[Invoices] i
    LEFT JOIN dbo.[Client] c ON i.[clientId] = c.[id]
    ORDER BY i.[date] DESC, i.[id] DESC;
END;
GO

-- 2.30. spPreCotizacionListar
IF OBJECT_ID('dbo.spPreCotizacionListar', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spPreCotizacionListar;
GO

CREATE PROCEDURE dbo.spPreCotizacionListar
    @p_search NVARCHAR(250) = NULL,
    @p_state NVARCHAR(50) = NULL,
    @p_branch_id INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SELECT 
        pq.[id],
        pq.[consecutivo],
        pq.[branchId],
        b.[name] AS [branchName],
        pq.[clientId],
        c.[name] AS [clientName],
        pq.[clientNameText],
        pq.[sellerId],
        s.[name] AS [sellerName],
        pq.[ticketPrinterId],
        tp.[name] AS [ticketPrinterName],
        pq.[providerId],
        prov.[name] AS [providerName],
        pq.[headerDescription],
        pq.[quotationNotice],
        pq.[noticeResponse],
        pq.[preQuotationType],
        pq.[startDate],
        pq.[endDate],
        pq.[state],
        pq.[customFields],
        pq.[convertedQuotationId],
        pq.[convertedUserId],
        cu.[name] AS [convertedUserName],
        pq.[convertedAt],
        pq.[createdAt],
        pq.[updatedAt],
        pq.[userId],
        u.[name] AS [userName]
    FROM dbo.[PreQuotation] pq
    LEFT JOIN dbo.[Branch] b ON pq.[branchId] = b.[id]
    LEFT JOIN dbo.[Client] c ON pq.[clientId] = c.[id]
    LEFT JOIN dbo.[Seller] s ON pq.[sellerId] = s.[id]
    LEFT JOIN dbo.[TicketPrinter] tp ON pq.[ticketPrinterId] = tp.[id]
    LEFT JOIN dbo.[Provider] prov ON pq.[providerId] = prov.[id]
    LEFT JOIN dbo.[User] u ON pq.[userId] = u.[id]
    LEFT JOIN dbo.[User] cu ON pq.[convertedUserId] = cu.[id]
    WHERE 
        (@p_search IS NULL OR LTRIM(RTRIM(@p_search)) = '' OR 
         CAST(pq.[consecutivo] AS NVARCHAR(50)) LIKE '%' + @p_search + '%' OR
         pq.[clientNameText] LIKE '%' + @p_search + '%' OR
         c.[name] LIKE '%' + @p_search + '%' OR
         pq.[headerDescription] LIKE '%' + @p_search + '%' OR
         pq.[quotationNotice] LIKE '%' + @p_search + '%')
        AND (@p_state IS NULL OR LTRIM(RTRIM(@p_state)) = '' OR pq.[state] = @p_state)
        AND (@p_branch_id IS NULL OR @p_branch_id = 0 OR pq.[branchId] = @p_branch_id)
    ORDER BY pq.[id] DESC;
END;
GO

-- 2.31. spPreCotizacionCrear
IF OBJECT_ID('dbo.spPreCotizacionCrear', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spPreCotizacionCrear;
GO

CREATE PROCEDURE dbo.spPreCotizacionCrear
    @p_data NVARCHAR(MAX),
    @p_acting_user_id INT = NULL,
    @p_pre_quotation_id INT = NULL OUTPUT,
    @p_consecutivo INT = NULL OUTPUT,
    @p_mensaje_resultado NVARCHAR(MAX) = NULL OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    BEGIN TRY
        IF NOT EXISTS (SELECT 1 FROM dbo.[PreQuotation])
        BEGIN
            DBCC CHECKIDENT ('dbo.[PreQuotation]', RESEED, 0);
        END;

        DECLARE @branchId INT = TRY_CAST(JSON_VALUE(@p_data, '$.branchId') AS INT);
        DECLARE @clientId INT = TRY_CAST(JSON_VALUE(@p_data, '$.clientId') AS INT);
        DECLARE @clientNameText NVARCHAR(250) = JSON_VALUE(@p_data, '$.clientNameText');
        DECLARE @sellerId INT = TRY_CAST(JSON_VALUE(@p_data, '$.sellerId') AS INT);
        DECLARE @ticketPrinterId INT = TRY_CAST(JSON_VALUE(@p_data, '$.ticketPrinterId') AS INT);
        DECLARE @providerId INT = TRY_CAST(JSON_VALUE(@p_data, '$.providerId') AS INT);
        DECLARE @headerDescription NVARCHAR(MAX) = JSON_VALUE(@p_data, '$.headerDescription');
        DECLARE @quotationNotice NVARCHAR(MAX) = JSON_VALUE(@p_data, '$.quotationNotice');
        DECLARE @preQuotationType NVARCHAR(100) = JSON_VALUE(@p_data, '$.preQuotationType');
        DECLARE @startDate DATETIME2 = TRY_CAST(JSON_VALUE(@p_data, '$.startDate') AS DATETIME2);
        DECLARE @endDate DATETIME2 = TRY_CAST(JSON_VALUE(@p_data, '$.endDate') AS DATETIME2);
        DECLARE @customFields NVARCHAR(MAX) = JSON_QUERY(@p_data, '$.customFields');

        DECLARE @actingUserId INT = COALESCE(@p_acting_user_id, TRY_CAST(JSON_VALUE(@p_data, '$.userId') AS INT));
        IF @actingUserId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[User] WHERE id = @actingUserId)
            SET @actingUserId = NULL;

        IF @actingUserId IS NULL
        BEGIN
            SET @p_pre_quotation_id = 0;
            SET @p_consecutivo = 0;
            SET @p_mensaje_resultado = N'ERROR: No se pudo identificar el usuario que crea la pre-cotización. Por favor inicie sesión nuevamente.';
            SELECT 0 AS p_pre_quotation_id, 0 AS p_consecutivo, @p_mensaje_resultado AS p_mensaje_resultado;
            RETURN;
        END;

        IF @clientId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[Client] WHERE id = @clientId)
            SET @clientId = NULL;
        IF @branchId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[Branch] WHERE id = @branchId)
            SET @branchId = NULL;
        IF @sellerId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[Seller] WHERE id = @sellerId)
            SET @sellerId = NULL;
        IF @ticketPrinterId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[TicketPrinter] WHERE id = @ticketPrinterId)
            SET @ticketPrinterId = NULL;
        IF @providerId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[Provider] WHERE id = @providerId)
            SET @providerId = NULL;

        BEGIN TRANSACTION;

        DECLARE @nextConsecutivo INT = (SELECT ISNULL(MAX(consecutivo), 0) + 1 FROM dbo.[PreQuotation] WITH (UPDLOCK, HOLDLOCK));

        INSERT INTO dbo.[PreQuotation] (
            consecutivo, branchId, clientId, clientNameText, sellerId, ticketPrinterId, providerId,
            headerDescription, quotationNotice, preQuotationType, startDate, endDate,
            [state], customFields, createdAt, updatedAt, userId
        ) VALUES (
            @nextConsecutivo, @branchId, @clientId, @clientNameText, @sellerId, @ticketPrinterId, @providerId,
            @headerDescription, @quotationNotice, @preQuotationType, @startDate, @endDate,
            N'PENDIENTE', @customFields, GETDATE(), GETDATE(), @actingUserId
        );

        SET @p_pre_quotation_id = SCOPE_IDENTITY();
        SET @p_consecutivo = @nextConsecutivo;

        INSERT INTO dbo.[PreQuotationStateHistory] (preQuotationId, [state], [description], createdAt, userId)
        VALUES (@p_pre_quotation_id, N'PENDIENTE', N'Creación de pre-cotización', GETDATE(), @actingUserId);

        COMMIT TRANSACTION;

        SET @p_mensaje_resultado = CONCAT(N'SUCCESS: Pre-Cotización #', @p_consecutivo, N' creada correctamente');
        SELECT @p_pre_quotation_id AS p_pre_quotation_id, @p_consecutivo AS p_consecutivo, @p_mensaje_resultado AS p_mensaje_resultado;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        SET @p_pre_quotation_id = 0;
        SET @p_consecutivo = 0;
        SET @p_mensaje_resultado = CONCAT(N'ERROR: ', ERROR_MESSAGE());
        SELECT 0 AS p_pre_quotation_id, 0 AS p_consecutivo, @p_mensaje_resultado AS p_mensaje_resultado;
    END CATCH;
END;
GO

-- 2.32. spPreCotizacionConvertir
IF OBJECT_ID('dbo.spPreCotizacionConvertir', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spPreCotizacionConvertir;
GO

CREATE PROCEDURE dbo.spPreCotizacionConvertir
    @p_pre_quotation_id INT,
    @p_quotation_id INT = NULL,
    @p_acting_user_id INT = NULL,
    @p_notice_response NVARCHAR(MAX) = NULL,
    @p_mensaje_resultado NVARCHAR(MAX) = NULL OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    BEGIN TRY
        IF NOT EXISTS (SELECT 1 FROM dbo.[PreQuotation] WHERE id = @p_pre_quotation_id)
        BEGIN
            SET @p_mensaje_resultado = CONCAT(N'ERROR: Pre-Cotización con ID ', @p_pre_quotation_id, N' no existe');
            SELECT @p_mensaje_resultado AS p_mensaje_resultado;
            RETURN;
        END;

        DECLARE @actingUserId INT = @p_acting_user_id;
        IF @actingUserId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[User] WHERE id = @actingUserId)
            SET @actingUserId = NULL;

        IF @actingUserId IS NULL
        BEGIN
            SET @p_mensaje_resultado = N'ERROR: No se pudo identificar el usuario que ejecuta la operación en la pre-cotización. Por favor inicie sesión nuevamente.';
            SELECT @p_mensaje_resultado AS p_mensaje_resultado;
            RETURN;
        END;

        BEGIN TRANSACTION;

        IF @p_quotation_id IS NOT NULL AND @p_quotation_id > 0
        BEGIN
            UPDATE dbo.[PreQuotation]
            SET [state] = N'CONVERTIDA',
                convertedQuotationId = @p_quotation_id,
                convertedUserId = @actingUserId,
                convertedAt = GETDATE(),
                noticeResponse = ISNULL(@p_notice_response, noticeResponse),
                updatedAt = GETDATE()
            WHERE id = @p_pre_quotation_id;

            INSERT INTO dbo.[PreQuotationStateHistory] (preQuotationId, [state], [description], createdAt, userId)
            VALUES (@p_pre_quotation_id, N'CONVERTIDA', CONCAT(N'Convertida a Cotización #', @p_quotation_id), GETDATE(), @actingUserId);

            SET @p_mensaje_resultado = CONCAT(N'SUCCESS: Pre-Cotización convertida exitosamente a Cotización #', @p_quotation_id);
        END
        ELSE
        BEGIN
            UPDATE dbo.[PreQuotation]
            SET noticeResponse = ISNULL(@p_notice_response, noticeResponse),
                updatedAt = GETDATE()
            WHERE id = @p_pre_quotation_id;

            IF @p_notice_response IS NOT NULL AND TRIM(@p_notice_response) <> ''
            BEGIN
                INSERT INTO dbo.[PreQuotationStateHistory] (preQuotationId, [state], [description], createdAt, userId)
                VALUES (@p_pre_quotation_id, N'RESPUESTA_DUDA', CONCAT(N'Respuesta/Duda: ', @p_notice_response), GETDATE(), @actingUserId);
            END;

            SET @p_mensaje_resultado = N'SUCCESS: Respuesta / Duda registrada en la Pre-Cotización correctamente.';
        END;

        COMMIT TRANSACTION;
        SELECT @p_mensaje_resultado AS p_mensaje_resultado;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        SET @p_mensaje_resultado = CONCAT(N'ERROR: ', ERROR_MESSAGE());
        SELECT @p_mensaje_resultado AS p_mensaje_resultado;
    END CATCH;
END;
GO

-- 2.33. spPreCotizacionEliminar
IF OBJECT_ID('dbo.spPreCotizacionEliminar', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spPreCotizacionEliminar;
GO

CREATE PROCEDURE dbo.spPreCotizacionEliminar
    @p_id INT,
    @p_mensaje_resultado NVARCHAR(MAX) = NULL OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    BEGIN TRY
        IF NOT EXISTS (SELECT 1 FROM dbo.[PreQuotation] WHERE id = @p_id)
        BEGIN
            SET @p_mensaje_resultado = CONCAT(N'ERROR: Pre-Cotización no encontrada con ID ', @p_id);
            SELECT @p_mensaje_resultado AS p_mensaje_resultado;
            RETURN;
        END;

        BEGIN TRANSACTION;
        DELETE FROM dbo.[PreQuotationStateHistory] WHERE preQuotationId = @p_id;
        DELETE FROM dbo.[PreQuotation] WHERE id = @p_id;
        COMMIT TRANSACTION;

        SET @p_mensaje_resultado = CONCAT(N'SUCCESS: Pre-Cotización #', @p_id, N' eliminada correctamente');
        SELECT @p_mensaje_resultado AS p_mensaje_resultado;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        SET @p_mensaje_resultado = CONCAT(N'ERROR: ', ERROR_MESSAGE());
        SELECT @p_mensaje_resultado AS p_mensaje_resultado;
    END CATCH;
END;
GO

-- 2.34. spCotizacionListar
IF OBJECT_ID('dbo.spCotizacionListar', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spCotizacionListar;
GO

CREATE PROCEDURE dbo.spCotizacionListar
    @p_referencia NVARCHAR(100) = NULL,
    @p_fecha_desde DATE = NULL,
    @p_fecha_hasta DATE = NULL,
    @p_cliente NVARCHAR(250) = NULL,
    @p_elaborado_por NVARCHAR(250) = NULL,
    @p_monto_total FLOAT = NULL,
    @p_estado NVARCHAR(50) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SELECT 
        q.[id],
        q.[internalNumber],
        q.[date],
        q.[clientId],
        c.[name] AS [clientName],
        c.[document] AS [clientDocument],
        q.[currency],
        q.[exchangeRate],
        ISNULL(NULLIF(q.[totalAmount], 0), 0) AS [totalAmount],
        ISNULL(q.[state], N'NUEVO') AS [state],
        q.[stateDescription],
        q.[stateUpdatedAt],
        q.[userId],
        u.[name] AS [userName],
        q.[passenger],
        q.[passengerFirstName],
        q.[passengerLastName],
        q.[zeusInvoiceNumber],
        q.[zeusInvoiceDate],
        (
            SELECT c.[id], c.[name], c.[document]
            FROM dbo.[Client] c
            WHERE c.[id] = q.[clientId]
            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
        ) AS [clientJson],
        (
            SELECT u.[id], u.[name]
            FROM dbo.[User] u
            WHERE u.[id] = q.[userId]
            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
        ) AS [userJson],
        (
            SELECT 
                qp.[id],
                qp.[productId],
                qp.[providerId],
                qp.[prestadoraId],
                qp.[quantity],
                qp.[price],
                qp.[checkInDate],
                qp.[checkOutDate],
                qp.[inNationality],
                qp.[mainTaxId],
                qp.[passenger],
                qp.[passengerFirstName],
                qp.[passengerLastName],
                (
                    SELECT p.[id], p.[description]
                    FROM dbo.[Product] p
                    WHERE p.[id] = qp.[productId]
                    FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
                ) AS [productJson],
                (
                    SELECT prov.[id], prov.[name]
                    FROM dbo.[Provider] prov
                    WHERE prov.[id] = qp.[providerId]
                    FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
                ) AS [providerJson],
                (
                    SELECT prest.[id], prest.[name]
                    FROM dbo.[Prestadora] prest
                    WHERE prest.[id] = qp.[prestadoraId]
                    FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
                ) AS [prestadoraJson],
                (
                    SELECT qpax.[id], qpax.[name], qpax.[firstName], qpax.[lastName], qpax.[document]
                    FROM dbo.[QuotationProductPassenger] qpax
                    WHERE qpax.[quotationProductId] = qp.[id]
                    FOR JSON PATH
                ) AS [passengersJson],
                (
                    SELECT qvar.[id], qvar.[masterVariableId], qvar.[value]
                    FROM dbo.[QuotationProductVariable] qvar
                    WHERE qvar.[quotationProductId] = qp.[id]
                    FOR JSON PATH
                ) AS [variablesJson],
                (
                    SELECT qpt.[chargeAndTaxId], qpt.[explicitAmount], qpt.[isMain]
                    FROM dbo.[QuotationProductTax] qpt
                    WHERE qpt.[quotationProductId] = qp.[id]
                    FOR JSON PATH
                ) AS [appliedTaxesJson]
            FROM dbo.[QuotationProduct] qp
            WHERE qp.[quotationId] = q.[id]
            FOR JSON PATH
        ) AS [productsJson]
    FROM dbo.[Quotation] q
    LEFT JOIN dbo.[Client] c ON q.[clientId] = c.[id]
    LEFT JOIN dbo.[User] u ON q.[userId] = u.[id]
    WHERE 
        (@p_referencia IS NULL OR CAST(q.[id] AS NVARCHAR(50)) LIKE '%' + @p_referencia + '%' OR q.[internalNumber] LIKE '%' + @p_referencia + '%')
        AND (@p_fecha_desde IS NULL OR CAST(q.[date] AS DATE) >= @p_fecha_desde)
        AND (@p_fecha_hasta IS NULL OR CAST(q.[date] AS DATE) <= @p_fecha_hasta)
        AND (@p_cliente IS NULL OR LTRIM(RTRIM(@p_cliente)) = '' OR c.[name] LIKE '%' + @p_cliente + '%')
        AND (@p_elaborado_por IS NULL OR LTRIM(RTRIM(@p_elaborado_por)) = '' OR u.[name] LIKE '%' + @p_elaborado_por + '%')
        AND (@p_monto_total IS NULL OR q.[totalAmount] = @p_monto_total)
        AND (@p_estado IS NULL OR LTRIM(RTRIM(@p_estado)) = '' OR q.[state] LIKE '%' + @p_estado + '%')
    ORDER BY q.[date] DESC;
END;
GO

-- 2.35. spCotizacionHistorial
IF OBJECT_ID('dbo.spCotizacionHistorial', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spCotizacionHistorial;
GO

CREATE PROCEDURE dbo.spCotizacionHistorial
    @p_referencia NVARCHAR(100) = NULL,
    @p_fecha_desde DATE = NULL,
    @p_fecha_hasta DATE = NULL,
    @p_cliente NVARCHAR(250) = NULL,
    @p_elaborado_por NVARCHAR(250) = NULL,
    @p_monto_total FLOAT = NULL,
    @p_estado NVARCHAR(50) = NULL,
    @p_reserva NVARCHAR(100) = NULL,
    @p_pasajero NVARCHAR(250) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    -- Auto-reparación de cotizaciones cuyo userId quedó en NULL o en el fallback 1 cuando el Tiqueteador corresponde a otro Usuario creador registrado
    UPDATE q_fix
    SET q_fix.[userId] = u2.[id]
    FROM dbo.[Quotation] q_fix
    JOIN dbo.[TicketPrinter] tp ON tp.[id] = q_fix.[ticketPrinterId]
    CROSS APPLY (
        SELECT TOP 1 u.[id]
        FROM dbo.[User] u
        WHERE u.[ticketPrinterId] = tp.[id]
           OR (NULLIF(LTRIM(RTRIM(tp.[email])), '') IS NOT NULL AND LOWER(LTRIM(RTRIM(u.[email]))) = LOWER(LTRIM(RTRIM(tp.[email]))))
           OR (NULLIF(LTRIM(RTRIM(tp.[name])), '') IS NOT NULL AND UPPER(LTRIM(RTRIM(u.[name]))) = UPPER(LTRIM(RTRIM(tp.[name]))))
        ORDER BY u.[id] ASC
    ) u2
    WHERE (q_fix.[userId] IS NULL OR q_fix.[userId] = 1)
      AND u2.[id] <> 1
      AND ISNULL(q_fix.[userId], 0) <> u2.[id];

    UPDATE qsh_fix
    SET qsh_fix.[userId] = q_src.[userId]
    FROM dbo.[QuotationStateHistory] qsh_fix
    JOIN dbo.[Quotation] q_src ON qsh_fix.[quotationId] = q_src.[id]
    WHERE qsh_fix.[state] = N'NUEVO'
      AND (qsh_fix.[userId] IS NULL OR qsh_fix.[userId] = 1)
      AND q_src.[userId] IS NOT NULL
      AND q_src.[userId] <> 1;

    SELECT 
        q.[id],
        q.[internalNumber],
        q.[date],
        c.[name] AS [clientName],
        COALESCE(
            (
                SELECT TOP 1 u_init.[name]
                FROM dbo.[QuotationStateHistory] qsh_init
                JOIN dbo.[User] u_init ON u_init.[id] = qsh_init.[userId]
                WHERE qsh_init.[quotationId] = q.[id]
                  AND qsh_init.[state] = N'NUEVO'
                  AND qsh_init.[userId] IS NOT NULL
                  AND (qsh_init.[userId] <> 1 OR q.[userId] = 1)
                ORDER BY qsh_init.[id] ASC
            ),
            u.[name],
            N'Sistema'
        ) AS [userName],
        q.[totalAmount],
        q.[currency],
        ISNULL(q.[state], N'NUEVO') AS [state],
        q.[stateDescription],
        q.[destination],
        q.[startDate],
        q.[endDate],
        q.[passenger],
        q.[reservationCode],
        q.[zeusInvoiceNumber],
        q.[zeusInvoiceDate],
        (
            SELECT TOP 1 qs.[color]
            FROM dbo.[QuotationState] qs
            WHERE UPPER(LTRIM(RTRIM(qs.[code]))) = UPPER(LTRIM(RTRIM(ISNULL(q.[state], 'NUEVO'))))
               OR UPPER(LTRIM(RTRIM(qs.[name]))) = UPPER(LTRIM(RTRIM(ISNULL(q.[state], 'NUEVO'))))
        ) AS [stateColor]
    FROM dbo.[Quotation] q
    LEFT JOIN dbo.[Client] c ON q.[clientId] = c.[id]
    LEFT JOIN dbo.[User] u ON q.[userId] = u.[id]
    WHERE 
        (@p_referencia IS NULL OR CAST(q.[id] AS NVARCHAR(50)) LIKE '%' + @p_referencia + '%' OR q.[internalNumber] LIKE '%' + @p_referencia + '%')
        AND (@p_fecha_desde IS NULL OR CAST(q.[date] AS DATE) >= @p_fecha_desde)
        AND (@p_fecha_hasta IS NULL OR CAST(q.[date] AS DATE) <= @p_fecha_hasta)
        AND (@p_cliente IS NULL OR LTRIM(RTRIM(@p_cliente)) = '' OR c.[name] LIKE '%' + @p_cliente + '%')
        AND (@p_elaborado_por IS NULL OR LTRIM(RTRIM(@p_elaborado_por)) = '' OR u.[name] LIKE '%' + @p_elaborado_por + '%')
        AND (@p_monto_total IS NULL OR q.[totalAmount] = @p_monto_total)
        AND (@p_estado IS NULL OR LTRIM(RTRIM(@p_estado)) = '' OR q.[state] LIKE '%' + @p_estado + '%')
        AND (@p_reserva IS NULL OR LTRIM(RTRIM(@p_reserva)) = '' OR q.[reservationCode] LIKE '%' + @p_reserva + '%')
        AND (@p_pasajero IS NULL OR LTRIM(RTRIM(@p_pasajero)) = '' OR q.[passenger] LIKE '%' + @p_pasajero + '%')
    ORDER BY q.[date] DESC;
END;
GO

-- 2.36. spCotizacionObtener
IF OBJECT_ID('dbo.spCotizacionObtener', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spCotizacionObtener;
GO

CREATE PROCEDURE dbo.spCotizacionObtener
    @p_id INT = NULL,
    @p_search NVARCHAR(250) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @targetId INT = @p_id;

    -- Si @p_id es provisto pero no coincide con la clave primaria id, intentar buscar por referencia
    IF @targetId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[Quotation] WHERE [id] = @targetId)
    BEGIN
        DECLARE @p_id_str NVARCHAR(100) = CAST(@p_id AS NVARCHAR(100));
        SELECT TOP 1 @targetId = [id]
        FROM dbo.[Quotation]
        WHERE [internalNumber] = @p_id_str
           OR [reservationCode] = @p_id_str;
    END

    -- Si aún no tenemos un targetId válido y se pasó @p_search, resolver por la cadena de búsqueda
    IF @targetId IS NULL AND @p_search IS NOT NULL AND TRIM(@p_search) <> ''
    BEGIN
        DECLARE @cleanSearch NVARCHAR(250) = TRIM(@p_search);
        SELECT TOP 1 @targetId = [id]
        FROM dbo.[Quotation]
        WHERE [internalNumber] = @cleanSearch
           OR [reservationCode] = @cleanSearch;

        -- Fallback si el parámetro de búsqueda era puramente entero
        IF @targetId IS NULL AND ISNUMERIC(@cleanSearch) = 1
        BEGIN
            SELECT TOP 1 @targetId = [id]
            FROM dbo.[Quotation]
            WHERE [id] = CAST(@cleanSearch AS INT);
        END
    END

    -- Fallback de resguardo
    IF @targetId IS NULL
    BEGIN
        SET @targetId = ISNULL(@p_id, 0);
    END

    SELECT 
        q.[id],
        q.[internalNumber],
        q.[date],
        q.[clientId],
        q.[currency],
        q.[exchangeRate],
        q.[branchId],
        q.[implantId],
        q.[sellerId],
        q.[ticketPrinterId],
        q.[commissionPercentage],
        q.[chargesAndTaxes],
        q.[totalAmount],
        q.[destination],
        q.[startDate],
        q.[endDate],
        q.[passenger],
        q.[passengerFirstName],
        q.[passengerLastName],
        q.[paxAdults],
        q.[paxChildren],
        q.[reservationCode],
        q.[copyFieldsToProducts],
        q.[manualDescription],
        q.[observations],
        q.[zeusInvoiceNumber],
        q.[zeusInvoiceDate],
        ISNULL(q.[state], N'Nuevo') AS [state],
        q.[stateDescription],
        q.[stateUpdatedAt],
        (
            SELECT c.[id], c.[name], c.[document]
            FROM dbo.[Client] c
            WHERE c.[id] = q.[clientId]
            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
        ) AS [clientJson],
        (
            SELECT s.[id], s.[name], s.[code]
            FROM dbo.[Seller] s
            WHERE s.[id] = q.[sellerId]
            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
        ) AS [sellerJson],
        (
            SELECT b.[id], b.[name], b.[code]
            FROM dbo.[Branch] b
            WHERE b.[id] = q.[branchId]
            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
        ) AS [branchJson],
        (
            SELECT imp.[id], imp.[name], imp.[code]
            FROM dbo.[Implant] imp
            WHERE imp.[id] = q.[implantId]
            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
        ) AS [implantJson],
        (
            SELECT tp.[id], tp.[name], tp.[code]
            FROM dbo.[TicketPrinter] tp
            WHERE tp.[id] = q.[ticketPrinterId]
            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
        ) AS [ticketPrinterJson],
        (
            SELECT 
                qp.[id],
                qp.[productId],
                qp.[providerId],
                qp.[prestadoraId],
                qp.[quantity],
                qp.[price],
                qp.[cost],
                qp.[checkInDate],
                qp.[checkOutDate],
                qp.[nights],
                qp.[paxAdults],
                qp.[paxChildren],
                qp.[serviceType],
                qp.[destination],
                qp.[reservationCode],
                qp.[sellerCommission],
                qp.[ticketPrinterCommission],
                qp.[comboId],
                qp.[mainTaxId],
                qp.[inNationality],
                qp.[service],
                qp.[servicios],
                qp.[descripcion],
                qp.[passenger],
                qp.[passengerFirstName],
                qp.[passengerLastName],
                qp.[providerDueDate],
                qp.[providerInvoice],
                (
                    SELECT p.[id], p.[description], p.[code]
                    FROM dbo.[Product] p
                    WHERE p.[id] = qp.[productId]
                    FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
                ) AS [productJson],
                (
                    SELECT prov.[id], prov.[name], prov.[code]
                    FROM dbo.[Provider] prov
                    WHERE prov.[id] = qp.[providerId]
                    FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
                ) AS [providerJson],
                (
                    SELECT prest.[id], prest.[name], prest.[code]
                    FROM dbo.[Prestadora] prest
                    WHERE prest.[id] = qp.[prestadoraId]
                    FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
                ) AS [prestadoraJson],
                (
                    SELECT qpax.[id], qpax.[name], qpax.[firstName], qpax.[lastName], qpax.[document]
                    FROM dbo.[QuotationProductPassenger] qpax
                    WHERE qpax.[quotationProductId] = qp.[id]
                    FOR JSON PATH
                ) AS [passengersJson],
                (
                    SELECT qvar.[id], qvar.[masterVariableId], qvar.[value]
                    FROM dbo.[QuotationProductVariable] qvar
                    WHERE qvar.[quotationProductId] = qp.[id]
                    FOR JSON PATH
                ) AS [variablesJson],
                (
                    SELECT qpt.[id], qpt.[chargeAndTaxId], qpt.[explicitAmount] AS [amount], qpt.[explicitAmount], ct.[code] AS [taxCode], ct.[name] AS [taxName]
                    FROM dbo.[QuotationProductTax] qpt
                    LEFT JOIN dbo.[ChargeAndTax] ct ON qpt.[chargeAndTaxId] = ct.[id]
                    WHERE qpt.[quotationProductId] = qp.[id]
                    FOR JSON PATH
                ) AS [appliedTaxesJson],
                (
                    SELECT qpmt.[id], qpmt.[amount], qpmt.[paymentMethod], qpmt.[date], qpmt.[reference], qpmt.[creditCardId], qpmt.[cardNumber], qpmt.[authorizationCode], qpmt.[voucher], qpmt.[expirationDate]
                    FROM dbo.[QuotationProductPayment] qpmt
                    WHERE qpmt.[quotationProductId] = qp.[id]
                    FOR JSON PATH
                ) AS [paymentsJson]
            FROM dbo.[QuotationProduct] qp
            WHERE qp.[quotationId] = q.[id]
            FOR JSON PATH
        ) AS [productsJson],
        (
            SELECT qc.[comboId] AS [id], qc.[comboId], cmb.[name]
            FROM dbo.[QuotationCombo] qc
            LEFT JOIN dbo.[Combo] cmb ON qc.[comboId] = cmb.[id]
            WHERE qc.[quotationId] = q.[id]
            FOR JSON PATH
        ) AS [combosJson],
        (
            SELECT ms.[id], ms.[serviceName] AS [name], ms.[serviceName], ms.[salePrice] AS [amount], ms.[salePrice], ms.[cost], ms.[utility], ms.[providerName]
            FROM dbo.[QuotationManualService] ms
            WHERE ms.[quotationId] = q.[id]
            FOR JSON PATH
        ) AS [manualServicesJson],
        (
            SELECT sh.[id], sh.[quotationId], sh.[state], sh.[description], sh.[userId], u.[name] AS [userName], sh.[createdAt]
            FROM dbo.[QuotationStateHistory] sh
            LEFT JOIN dbo.[User] u ON sh.[userId] = u.[id]
            WHERE sh.[quotationId] = q.[id]
            ORDER BY sh.[id] ASC
            FOR JSON PATH
        ) AS [stateHistoryJson]
    FROM dbo.[Quotation] q
    WHERE q.[id] = @targetId;
END;
GO

-- 2.37. spCotizacionCrear
IF OBJECT_ID('dbo.spCotizacionCrear', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spCotizacionCrear;
GO

CREATE PROCEDURE dbo.spCotizacionCrear
    @p_data NVARCHAR(MAX),
    @p_acting_user_id INT = NULL,
    @p_quotation_id INT = NULL OUTPUT,
    @p_mensaje_resultado NVARCHAR(MAX) = NULL OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    BEGIN TRY
        IF NOT EXISTS (SELECT 1 FROM dbo.[Quotation])
        BEGIN
            DBCC CHECKIDENT ('dbo.[Quotation]', RESEED, 0);
        END;

        DECLARE @clientId INT = TRY_CAST(JSON_VALUE(@p_data, '$.clientId') AS INT);
        DECLARE @currency NVARCHAR(10) = ISNULL(JSON_VALUE(@p_data, '$.currency'), 'COP');
        DECLARE @exchangeRate FLOAT = ISNULL(TRY_CAST(JSON_VALUE(@p_data, '$.exchangeRate') AS FLOAT), 1);
        DECLARE @branchId INT = TRY_CAST(JSON_VALUE(@p_data, '$.branchId') AS INT);
        DECLARE @implantId INT = TRY_CAST(JSON_VALUE(@p_data, '$.implantId') AS INT);
        DECLARE @sellerId INT = TRY_CAST(JSON_VALUE(@p_data, '$.sellerId') AS INT);
        DECLARE @ticketPrinterId INT = TRY_CAST(JSON_VALUE(@p_data, '$.ticketPrinterId') AS INT);
        DECLARE @totalAmount FLOAT = ISNULL(TRY_CAST(JSON_VALUE(@p_data, '$.totalAmount') AS FLOAT), 0);
        DECLARE @baseCommissionable FLOAT = ISNULL(TRY_CAST(JSON_VALUE(@p_data, '$.baseCommissionable') AS FLOAT), 0);
        DECLARE @chargesAndTaxes FLOAT = ISNULL(TRY_CAST(JSON_VALUE(@p_data, '$.chargesAndTaxes') AS FLOAT), 0);
        DECLARE @commissionPercentage FLOAT = ISNULL(TRY_CAST(JSON_VALUE(@p_data, '$.commissionPercentage') AS FLOAT), 0);
        DECLARE @destination NVARCHAR(250) = JSON_VALUE(@p_data, '$.destination');
        DECLARE @startDate DATETIME2 = TRY_CAST(JSON_VALUE(@p_data, '$.startDate') AS DATETIME2);
        DECLARE @endDate DATETIME2 = TRY_CAST(JSON_VALUE(@p_data, '$.endDate') AS DATETIME2);
        DECLARE @passenger NVARCHAR(250) = JSON_VALUE(@p_data, '$.passenger');
        DECLARE @passengerFirstName NVARCHAR(150) = JSON_VALUE(@p_data, '$.passengerFirstName');
        DECLARE @passengerLastName NVARCHAR(150) = JSON_VALUE(@p_data, '$.passengerLastName');

        IF @passengerFirstName IS NULL AND @passengerLastName IS NULL AND NULLIF(LTRIM(RTRIM(@passenger)), '') IS NOT NULL
        BEGIN
            IF CHARINDEX(' ', LTRIM(RTRIM(@passenger))) = 0
                SET @passengerFirstName = LTRIM(RTRIM(@passenger));
            ELSE
            BEGIN
                SET @passengerFirstName = SUBSTRING(LTRIM(RTRIM(@passenger)), 1, CHARINDEX(' ', LTRIM(RTRIM(@passenger))) - 1);
                SET @passengerLastName = SUBSTRING(LTRIM(RTRIM(@passenger)), CHARINDEX(' ', LTRIM(RTRIM(@passenger))) + 1, LEN(@passenger));
            END
        END;
        IF @passenger IS NULL AND (@passengerFirstName IS NOT NULL OR @passengerLastName IS NOT NULL)
            SET @passenger = LTRIM(RTRIM(CONCAT(ISNULL(@passengerFirstName, N''), N' ', ISNULL(@passengerLastName, N''))));
        DECLARE @paxAdults INT = TRY_CAST(JSON_VALUE(@p_data, '$.paxAdults') AS INT);
        DECLARE @paxChildren INT = TRY_CAST(JSON_VALUE(@p_data, '$.paxChildren') AS INT);
        DECLARE @reservationCode NVARCHAR(100) = JSON_VALUE(@p_data, '$.reservationCode');
        DECLARE @manualDescription NVARCHAR(MAX) = JSON_VALUE(@p_data, '$.manualDescription');
        DECLARE @observations NVARCHAR(MAX) = JSON_VALUE(@p_data, '$.observations');

        DECLARE @actingUserId INT = TRY_CAST(JSON_VALUE(@p_data, '$.userId') AS INT);
        IF @actingUserId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[User] WHERE id = @actingUserId)
            SET @actingUserId = NULL;

        IF @actingUserId IS NULL AND NULLIF(LTRIM(RTRIM(JSON_VALUE(@p_data, '$.userEmail'))), '') IS NOT NULL
        BEGIN
            SELECT TOP 1 @actingUserId = [id]
            FROM dbo.[User]
            WHERE LOWER(LTRIM(RTRIM([email]))) = LOWER(LTRIM(RTRIM(JSON_VALUE(@p_data, '$.userEmail'))))
            ORDER BY [id] ASC;
        END;

        IF @actingUserId IS NULL AND @p_acting_user_id IS NOT NULL AND @p_acting_user_id > 0
        BEGIN
            SELECT TOP 1 @actingUserId = [id] FROM dbo.[User] WHERE id = @p_acting_user_id;
        END;

        IF @actingUserId IS NULL
        BEGIN
            SET @p_quotation_id = 0;
            SET @p_mensaje_resultado = N'ERROR: No se pudo identificar el usuario que ejecuta la operación. Por favor inicie sesión nuevamente.';
            SELECT @p_quotation_id AS p_quotation_id, @p_mensaje_resultado AS p_mensaje_resultado;
            RETURN;
        END;

        IF @clientId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[Client] WHERE id = @clientId)
            SET @clientId = NULL;
        IF @branchId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[Branch] WHERE id = @branchId)
            SET @branchId = NULL;
        IF @sellerId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[Seller] WHERE id = @sellerId)
            SET @sellerId = NULL;
        IF @implantId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[Implant] WHERE id = @implantId)
            SET @implantId = NULL;
        IF @ticketPrinterId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[TicketPrinter] WHERE id = @ticketPrinterId)
            SET @ticketPrinterId = NULL;

        -- Validación del parámetro ValidarVendedorAsociadoClienteCotizaciones
        DECLARE @validarVendedorCliente NVARCHAR(50) = N'0';
        SELECT TOP 1 @validarVendedorCliente = ISNULL(LTRIM(RTRIM([value])), N'0')
        FROM dbo.[SystemParameter]
        WHERE [code] = N'ValidarVendedorAsociadoClienteCotizaciones';

        IF UPPER(@validarVendedorCliente) IN (N'1', N'TRUE', N'T', N'SI')
        BEGIN
            IF @clientId IS NULL
            BEGIN
                SET @p_quotation_id = 0;
                SET @p_mensaje_resultado = N'ERROR: El campo Cliente es obligatorio.';
                SELECT @p_quotation_id AS p_quotation_id, @p_mensaje_resultado AS p_mensaje_resultado;
                RETURN;
            END;

            DECLARE @rawSellerId NVARCHAR(100) = NULLIF(LTRIM(RTRIM(JSON_VALUE(@p_data, '$.sellerId'))), N'');
            DECLARE @rawSellerCode NVARCHAR(100) = NULLIF(LTRIM(RTRIM(JSON_VALUE(@p_data, '$.sellerCode'))), N'');
            DECLARE @resolvedPayloadSellerId INT = @sellerId;
            IF @resolvedPayloadSellerId IS NULL AND @rawSellerCode IS NOT NULL
            BEGIN
                SELECT TOP 1 @resolvedPayloadSellerId = [id]
                FROM dbo.[Seller]
                WHERE UPPER([code]) = UPPER(@rawSellerCode);
            END;

            DECLARE @clientSellerId INT = NULL;
            SELECT @clientSellerId = [sellerId] FROM dbo.[Client] WHERE [id] = @clientId;

            IF @clientSellerId IS NOT NULL
            BEGIN
                IF (@rawSellerId IS NULL AND @rawSellerCode IS NULL)
                   OR @resolvedPayloadSellerId IS NULL
                   OR @resolvedPayloadSellerId <> @clientSellerId
                BEGIN
                    SET @p_quotation_id = 0;
                    SET @p_mensaje_resultado = N'ERROR: El parámetro ValidarVendedorAsociadoClienteCotizaciones está activo. El vendedor de la cotización debe corresponder exclusivamente al vendedor asociado al cliente seleccionado.';
                    SELECT @p_quotation_id AS p_quotation_id, @p_mensaje_resultado AS p_mensaje_resultado;
                    RETURN;
                END;
                SET @sellerId = @clientSellerId;
            END
            ELSE
            BEGIN
                IF @rawSellerId IS NOT NULL OR @rawSellerCode IS NOT NULL
                BEGIN
                    SET @p_quotation_id = 0;
                    SET @p_mensaje_resultado = N'ERROR: El parámetro ValidarVendedorAsociadoClienteCotizaciones está activo. El cliente seleccionado no tiene un vendedor asociado, por lo que no se permite asignar un vendedor manualmente.';
                    SELECT @p_quotation_id AS p_quotation_id, @p_mensaje_resultado AS p_mensaje_resultado;
                    RETURN;
                END;
                SET @sellerId = NULL;
            END;
        END;

        DECLARE @internalNum NVARCHAR(100) = NULL;

        -- Validación de variables adicionales obligatorias del cliente para cotizaciones
        IF @clientId IS NOT NULL
        BEGIN
            DECLARE @clientMandatoryVarsJson NVARCHAR(MAX) = (SELECT mandatoryVariables FROM dbo.[Client] WHERE id = @clientId);
            IF @clientMandatoryVarsJson IS NOT NULL AND ISJSON(@clientMandatoryVarsJson) = 1
            BEGIN
                DECLARE @reqVarList TABLE (varId INT);
                IF JSON_QUERY(@clientMandatoryVarsJson, '$.quotation') IS NOT NULL
                BEGIN
                    INSERT INTO @reqVarList (varId)
                    SELECT TRY_CAST([value] AS INT) FROM OPENJSON(@clientMandatoryVarsJson, '$.quotation') WHERE TRY_CAST([value] AS INT) IS NOT NULL;
                END
                ELSE IF JSON_QUERY(@clientMandatoryVarsJson, '$.quotations') IS NOT NULL
                BEGIN
                    INSERT INTO @reqVarList (varId)
                    SELECT TRY_CAST([value] AS INT) FROM OPENJSON(@clientMandatoryVarsJson, '$.quotations') WHERE TRY_CAST([value] AS INT) IS NOT NULL;
                END
                ELSE IF JSON_VALUE(@clientMandatoryVarsJson, '$[0]') IS NOT NULL
                BEGIN
                    INSERT INTO @reqVarList (varId)
                    SELECT TRY_CAST([value] AS INT) FROM OPENJSON(@clientMandatoryVarsJson) WHERE TRY_CAST([value] AS INT) IS NOT NULL;
                END;

                IF EXISTS (SELECT 1 FROM @reqVarList)
                BEGIN
                    DECLARE @reqVarId INT;
                    DECLARE req_var_cur CURSOR LOCAL FAST_FORWARD FOR
                    SELECT varId FROM @reqVarList;

                    OPEN req_var_cur;
                    FETCH NEXT FROM req_var_cur INTO @reqVarId;

                    WHILE @@FETCH_STATUS = 0
                    BEGIN
                        DECLARE @reqVarName NVARCHAR(250) = (SELECT [name] FROM dbo.[MasterVariable] WHERE id = @reqVarId);
                        SET @reqVarName = ISNULL(@reqVarName, CONCAT(N'Variable #', @reqVarId));

                        IF EXISTS (
                            SELECT 1
                            FROM OPENJSON(@p_data, '$.items') AS itm
                            OUTER APPLY (
                                SELECT COUNT(1) AS cnt
                                FROM OPENJSON(itm.[value], '$.variables') AS v
                                WHERE TRY_CAST(JSON_VALUE(v.[value], '$.masterVariableId') AS INT) = @reqVarId
                                  AND NULLIF(LTRIM(RTRIM(JSON_VALUE(v.[value], '$.value'))), '') IS NOT NULL
                            ) vars
                            WHERE ISNULL(vars.cnt, 0) = 0
                        )
                        BEGIN
                            DECLARE @missingProdDesc NVARCHAR(250) = (
                                SELECT TOP 1 ISNULL(p.[description], CONCAT(N'Producto #', ISNULL(TRY_CAST(JSON_VALUE(itm.[value], '$.productId') AS NVARCHAR(50)), '1')))
                                FROM OPENJSON(@p_data, '$.items') AS itm
                                LEFT JOIN dbo.[Product] p ON p.id = TRY_CAST(JSON_VALUE(itm.[value], '$.productId') AS INT)
                                OUTER APPLY (
                                    SELECT COUNT(1) AS cnt
                                    FROM OPENJSON(itm.[value], '$.variables') AS v
                                    WHERE TRY_CAST(JSON_VALUE(v.[value], '$.masterVariableId') AS INT) = @reqVarId
                                      AND NULLIF(LTRIM(RTRIM(JSON_VALUE(v.[value], '$.value'))), '') IS NOT NULL
                                ) vars
                                WHERE ISNULL(vars.cnt, 0) = 0
                            );

                            SET @p_mensaje_resultado = CONCAT(N'ERROR: El cliente requiere completar la variable adicional "', @reqVarName, N'" en el producto "', ISNULL(@missingProdDesc, N'Producto'), N'".');
                            CLOSE req_var_cur;
                            DEALLOCATE req_var_cur;
                            RETURN;
                        END;

                        FETCH NEXT FROM req_var_cur INTO @reqVarId;
                    END;

                    CLOSE req_var_cur;
                    DEALLOCATE req_var_cur;
                END;
            END;
        END;

        BEGIN TRANSACTION;

        EXEC dbo.spObtenerSiguienteConsecutivo N'QUOTATION', @branchId, @implantId, @internalNum OUTPUT;

        INSERT INTO dbo.[Quotation] (
            internalNumber, [date], clientId, currency, exchangeRate, branchId, implantId, sellerId, ticketPrinterId,
            baseCommissionable, chargesAndTaxes, totalAmount, commissionPercentage, userId, state, stateDescription, stateUpdatedAt,
            destination, startDate, endDate, passenger, passengerFirstName, passengerLastName, paxAdults, paxChildren, reservationCode, manualDescription, observations
        ) VALUES (
            ISNULL(@internalNum, N'TEMP'), GETDATE(), @clientId, @currency, @exchangeRate, @branchId, @implantId, @sellerId, @ticketPrinterId,
            @baseCommissionable, @chargesAndTaxes, @totalAmount, @commissionPercentage, @actingUserId, N'NUEVO', N'Creación de cotización', GETDATE(),
            @destination, @startDate, @endDate, @passenger, @passengerFirstName, @passengerLastName, @paxAdults, @paxChildren, @reservationCode, @manualDescription, @observations
        );

        SET @p_quotation_id = SCOPE_IDENTITY();

        IF @internalNum IS NULL OR @internalNum = N'TEMP'
        BEGIN
            UPDATE dbo.[Quotation]
            SET internalNumber = CAST(@p_quotation_id AS NVARCHAR(50))
            WHERE id = @p_quotation_id;
        END;

        INSERT INTO dbo.[QuotationStateHistory] (quotationId, state, [description], createdAt, userId)
        VALUES (@p_quotation_id, N'NUEVO', N'Creación de cotización', GETDATE(), @actingUserId);

        IF JSON_QUERY(@p_data, '$.items') IS NOT NULL
        BEGIN
            DECLARE @item_val NVARCHAR(MAX);
            DECLARE item_cur CURSOR LOCAL FAST_FORWARD FOR
            SELECT [value] FROM OPENJSON(@p_data, '$.items');

            OPEN item_cur;
            FETCH NEXT FROM item_cur INTO @item_val;

            WHILE @@FETCH_STATUS = 0
            BEGIN
                DECLARE @productId INT = TRY_CAST(JSON_VALUE(@item_val, '$.productId') AS INT);
                DECLARE @quantity INT = ISNULL(TRY_CAST(JSON_VALUE(@item_val, '$.quantity') AS INT), 1);
                DECLARE @price FLOAT = ISNULL(TRY_CAST(JSON_VALUE(@item_val, '$.price') AS FLOAT), 0);
                DECLARE @cost FLOAT = ISNULL(TRY_CAST(JSON_VALUE(@item_val, '$.cost') AS FLOAT), 0);
                DECLARE @providerId INT = TRY_CAST(JSON_VALUE(@item_val, '$.providerId') AS INT);
                DECLARE @prestadoraId INT = TRY_CAST(JSON_VALUE(@item_val, '$.prestadoraId') AS INT);
                DECLARE @checkInDate DATETIME2 = TRY_CAST(JSON_VALUE(@item_val, '$.checkIn') AS DATETIME2);
                DECLARE @checkOutDate DATETIME2 = TRY_CAST(JSON_VALUE(@item_val, '$.checkOut') AS DATETIME2);
                DECLARE @nights INT = TRY_CAST(JSON_VALUE(@item_val, '$.nights') AS INT);
                DECLARE @paxAdultsItem INT = TRY_CAST(JSON_VALUE(@item_val, '$.paxAdults') AS INT);
                DECLARE @paxChildrenItem INT = TRY_CAST(JSON_VALUE(@item_val, '$.paxChildren') AS INT);
                DECLARE @serviceType NVARCHAR(250) = JSON_VALUE(@item_val, '$.serviceType');
                DECLARE @destinationItem NVARCHAR(250) = JSON_VALUE(@item_val, '$.destination');
                DECLARE @reservationCodeItem NVARCHAR(100) = JSON_VALUE(@item_val, '$.reservationCode');
                DECLARE @sellerCommission FLOAT = TRY_CAST(JSON_VALUE(@item_val, '$.sellerCommission') AS FLOAT);
                DECLARE @ticketPrinterCommission FLOAT = TRY_CAST(JSON_VALUE(@item_val, '$.ticketPrinterCommission') AS FLOAT);
                DECLARE @comboId INT = TRY_CAST(JSON_VALUE(@item_val, '$.comboId') AS INT);
                DECLARE @mainTaxId INT = TRY_CAST(JSON_VALUE(@item_val, '$.mainTaxId') AS INT);
                DECLARE @inNationality INT = ISNULL(TRY_CAST(JSON_VALUE(@item_val, '$.inNationality') AS INT), 1);
                DECLARE @service NVARCHAR(MAX) = JSON_VALUE(@item_val, '$.service');
                DECLARE @servicios NVARCHAR(MAX) = JSON_VALUE(@item_val, '$.servicios');
                DECLARE @descripcion NVARCHAR(MAX) = JSON_VALUE(@item_val, '$.descripcion');
                DECLARE @passengerItem NVARCHAR(250) = JSON_VALUE(@item_val, '$.passenger');
                DECLARE @passengerFirstNameItem NVARCHAR(150) = JSON_VALUE(@item_val, '$.passengerFirstName');
                DECLARE @passengerLastNameItem NVARCHAR(150) = JSON_VALUE(@item_val, '$.passengerLastName');

                IF @passengerFirstNameItem IS NULL AND @passengerLastNameItem IS NULL AND NULLIF(LTRIM(RTRIM(@passengerItem)), '') IS NOT NULL
                BEGIN
                    IF CHARINDEX(' ', LTRIM(RTRIM(@passengerItem))) = 0
                        SET @passengerFirstNameItem = LTRIM(RTRIM(@passengerItem));
                    ELSE
                    BEGIN
                        SET @passengerFirstNameItem = SUBSTRING(LTRIM(RTRIM(@passengerItem)), 1, CHARINDEX(' ', LTRIM(RTRIM(@passengerItem))) - 1);
                        SET @passengerLastNameItem = SUBSTRING(LTRIM(RTRIM(@passengerItem)), CHARINDEX(' ', LTRIM(RTRIM(@passengerItem))) + 1, LEN(@passengerItem));
                    END
                END;
                IF @passengerItem IS NULL AND (@passengerFirstNameItem IS NOT NULL OR @passengerLastNameItem IS NOT NULL)
                    SET @passengerItem = LTRIM(RTRIM(CONCAT(ISNULL(@passengerFirstNameItem, N''), N' ', ISNULL(@passengerLastNameItem, N''))));
                DECLARE @providerDueDate DATETIME2 = TRY_CAST(JSON_VALUE(@item_val, '$.providerDueDate') AS DATETIME2);
                DECLARE @providerInvoice NVARCHAR(100) = JSON_VALUE(@item_val, '$.providerInvoice');

                IF @providerId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[Provider] WHERE id = @providerId) SET @providerId = NULL;
                IF @prestadoraId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[Prestadora] WHERE id = @prestadoraId) SET @prestadoraId = NULL;

                DECLARE @qp_id INT;
                INSERT INTO dbo.[QuotationProduct] (
                    quotationId, productId, quantity, price, cost, providerId, prestadoraId,
                    checkInDate, checkOutDate, nights, paxAdults, paxChildren, serviceType, destination,
                    reservationCode, sellerCommission, ticketPrinterCommission, comboId, mainTaxId, inNationality,
                    service, servicios, descripcion, description, passenger, passengerFirstName, passengerLastName, providerDueDate, providerInvoice
                ) VALUES (
                    @p_quotation_id, @productId, @quantity, @price, @cost, @providerId, @prestadoraId,
                    @checkInDate, @checkOutDate, @nights, @paxAdultsItem, @paxChildrenItem, @serviceType, @destinationItem,
                    @reservationCodeItem, @sellerCommission, @ticketPrinterCommission, @comboId, @mainTaxId, @inNationality,
                    @service, @servicios, @descripcion, @descripcion, @passengerItem, @passengerFirstNameItem, @passengerLastNameItem, @providerDueDate, @providerInvoice
                );
                SET @qp_id = SCOPE_IDENTITY();

                -- Insert Applied Taxes (QuotationProductTax)
                IF JSON_QUERY(@item_val, '$.appliedTaxes') IS NOT NULL
                BEGIN
                    INSERT INTO dbo.[QuotationProductTax] (quotationProductId, chargeAndTaxId, explicitAmount, valueSnapshot, valueTypeSnapshot, isMain)
                    SELECT
                        @qp_id,
                        TRY_CAST(JSON_VALUE(tax.value, '$.chargeAndTaxId') AS INT),
                        ISNULL(TRY_CAST(JSON_VALUE(tax.value, '$.explicitAmount') AS FLOAT), ISNULL(TRY_CAST(JSON_VALUE(tax.value, '$.amount') AS FLOAT), 0)),
                        ISNULL(TRY_CAST(JSON_VALUE(tax.value, '$.valueSnapshot') AS FLOAT), 0),
                        ISNULL(JSON_VALUE(tax.value, '$.valueTypeSnapshot'), 'FIXED'),
                        CASE WHEN TRY_CAST(JSON_VALUE(tax.value, '$.chargeAndTaxId') AS INT) = @mainTaxId OR JSON_VALUE(tax.value, '$.isMain') = 'true' THEN 1 ELSE 0 END
                    FROM OPENJSON(@item_val, '$.appliedTaxes') AS tax
                    WHERE TRY_CAST(JSON_VALUE(tax.value, '$.chargeAndTaxId') AS INT) IS NOT NULL;
                END;

                -- Insert Passengers (QuotationProductPassenger)
                IF JSON_QUERY(@item_val, '$.passengers') IS NOT NULL
                BEGIN
                    INSERT INTO dbo.[QuotationProductPassenger] (quotationProductId, name, firstName, lastName, document)
                    SELECT
                        @qp_id,
                        LTRIM(RTRIM(COALESCE(
                            NULLIF(CONCAT(ISNULL(JSON_VALUE(pax.value, '$.firstName'), N''), N' ', ISNULL(JSON_VALUE(pax.value, '$.lastName'), N'')), N' '),
                            JSON_VALUE(pax.value, '$.name'),
                            N''
                        ))),
                        COALESCE(
                            NULLIF(LTRIM(RTRIM(JSON_VALUE(pax.value, '$.firstName'))), N''),
                            CASE 
                                WHEN CHARINDEX(' ', LTRIM(RTRIM(JSON_VALUE(pax.value, '$.name')))) = 0 THEN LTRIM(RTRIM(JSON_VALUE(pax.value, '$.name')))
                                ELSE SUBSTRING(LTRIM(RTRIM(JSON_VALUE(pax.value, '$.name'))), 1, CHARINDEX(' ', LTRIM(RTRIM(JSON_VALUE(pax.value, '$.name')))) - 1)
                            END
                        ),
                        COALESCE(
                            NULLIF(LTRIM(RTRIM(JSON_VALUE(pax.value, '$.lastName'))), N''),
                            CASE 
                                WHEN CHARINDEX(' ', LTRIM(RTRIM(JSON_VALUE(pax.value, '$.name')))) = 0 THEN N''
                                ELSE SUBSTRING(LTRIM(RTRIM(JSON_VALUE(pax.value, '$.name'))), CHARINDEX(' ', LTRIM(RTRIM(JSON_VALUE(pax.value, '$.name')))) + 1, LEN(JSON_VALUE(pax.value, '$.name')))
                            END
                        ),
                        JSON_VALUE(pax.value, '$.document')
                    FROM OPENJSON(@item_val, '$.passengers') AS pax
                    WHERE (JSON_VALUE(pax.value, '$.name') IS NOT NULL AND TRIM(JSON_VALUE(pax.value, '$.name')) <> '')
                       OR (JSON_VALUE(pax.value, '$.firstName') IS NOT NULL AND TRIM(JSON_VALUE(pax.value, '$.firstName')) <> '')
                       OR (JSON_VALUE(pax.value, '$.lastName') IS NOT NULL AND TRIM(JSON_VALUE(pax.value, '$.lastName')) <> '');
                END;

                -- Insert Variables (QuotationProductVariable)
                IF JSON_QUERY(@item_val, '$.variables') IS NOT NULL
                BEGIN
                    INSERT INTO dbo.[QuotationProductVariable] (quotationProductId, masterVariableId, value)
                    SELECT
                        @qp_id,
                        TRY_CAST(JSON_VALUE(v.value, '$.masterVariableId') AS INT),
                        JSON_VALUE(v.value, '$.value')
                    FROM OPENJSON(@item_val, '$.variables') AS v
                    WHERE TRY_CAST(JSON_VALUE(v.value, '$.masterVariableId') AS INT) IS NOT NULL;
                END;

                -- Insert Payments (QuotationProductPayment)
                IF JSON_QUERY(@item_val, '$.payments') IS NOT NULL
                BEGIN
                    INSERT INTO dbo.[QuotationProductPayment] (
                        quotationProductId, amount, paymentMethod, date, reference, creditCardId, cardNumber, authorizationCode, voucher, expirationDate
                    )
                    SELECT
                        @qp_id,
                        ISNULL(TRY_CAST(JSON_VALUE(pmt.value, '$.amount') AS FLOAT), 0),
                        JSON_VALUE(pmt.value, '$.paymentMethod'),
                        TRY_CAST(JSON_VALUE(pmt.value, '$.date') AS DATETIME2),
                        JSON_VALUE(pmt.value, '$.reference'),
                        TRY_CAST(JSON_VALUE(pmt.value, '$.creditCardId') AS INT),
                        JSON_VALUE(pmt.value, '$.cardNumber'),
                        JSON_VALUE(pmt.value, '$.authorizationCode'),
                        JSON_VALUE(pmt.value, '$.voucher'),
                        JSON_VALUE(pmt.value, '$.expirationDate')
                    FROM OPENJSON(@item_val, '$.payments') AS pmt;
                END;

                FETCH NEXT FROM item_cur INTO @item_val;
            END;

            CLOSE item_cur;
            DEALLOCATE item_cur;
        END;

        -- Recalculate totalAmount and internal financial summary (valorBase without duplicating mainTaxId)
        DECLARE @calcTotal FLOAT = (
            SELECT SUM(ISNULL(qpt.explicitAmount, 0))
            FROM dbo.[QuotationProductTax] qpt
            JOIN dbo.[QuotationProduct] qp ON qpt.quotationProductId = qp.id
            WHERE qp.quotationId = @p_quotation_id
        );
        IF @calcTotal IS NULL OR @calcTotal = 0
        BEGIN
            SET @calcTotal = (
                SELECT SUM(ISNULL(qp.price, 0) * ISNULL(qp.quantity, 1))
                FROM dbo.[QuotationProduct] qp
                WHERE qp.quotationId = @p_quotation_id
            );
        END;

        DECLARE @costoTotalCalc FLOAT = 0;
        DECLARE @valorBaseCalc FLOAT = 0;
        SELECT
            @costoTotalCalc = ISNULL(SUM(ISNULL(qp.cost, 0)), 0),
            @valorBaseCalc = ISNULL(SUM(ISNULL(qp.price, 0) * ISNULL(qp.quantity, 1) + ISNULL(add_base.extraBase, 0)), 0)
        FROM dbo.[QuotationProduct] qp
        OUTER APPLY (
            SELECT SUM(ISNULL(qpt2.explicitAmount, 0)) AS extraBase
            FROM dbo.[QuotationProductTax] qpt2
            JOIN dbo.[ChargeAndTax] ct2 ON ct2.id = qpt2.chargeAndTaxId
            LEFT JOIN dbo.[ChargeAndTax] target_ct ON target_ct.id = ct2.targetTaxId
            WHERE qpt2.quotationProductId = qp.id
              AND ISNULL(qpt2.isMain, 0) = 0
              AND qpt2.chargeAndTaxId <> ISNULL(qp.mainTaxId, -1)
              AND ct2.targetTaxId IS NOT NULL
              AND (
                  target_ct.[type] = 'PRINCIPAL' OR ISNULL(target_ct.isEditable, 1) = 0 OR target_ct.code = 'TAR' OR target_ct.[name] LIKE '%TARIFA%' OR target_ct.id = qp.mainTaxId
              )
        ) add_base
        WHERE qp.quotationId = @p_quotation_id;

        DECLARE @utilidadCalc FLOAT = @valorBaseCalc - @costoTotalCalc;
        DECLARE @comisionUtilidadPct FLOAT = CASE WHEN @valorBaseCalc > 0 THEN ROUND((@utilidadCalc / @valorBaseCalc) * 100.0, 2) ELSE 0 END;
        DECLARE @comisionTotalPct FLOAT = ISNULL(TRY_CAST(JSON_VALUE(@p_data, '$.comisionTotalPercentage') AS FLOAT), @commissionPercentage);
        DECLARE @comisionFreelancePct FLOAT = ISNULL(TRY_CAST(JSON_VALUE(@p_data, '$.comisionFreelancePercentage') AS FLOAT), 0);
        DECLARE @mostrarTotalizacion BIT = CASE WHEN EXISTS (SELECT 1 FROM dbo.[SystemParameter] WHERE code = 'MOSTRAR_TOTALIZACION_COTIZACION' AND [value] = 'true') THEN 1 ELSE 0 END;
        DECLARE @comisionPropiaPct FLOAT = CASE WHEN @mostrarTotalizacion = 1 THEN (@comisionUtilidadPct - @comisionFreelancePct) ELSE (@comisionTotalPct - @comisionFreelancePct) END;

        UPDATE dbo.[Quotation]
        SET totalAmount = CASE WHEN @calcTotal IS NOT NULL AND @calcTotal > 0 THEN @calcTotal WHEN @totalAmount > 0 THEN @totalAmount ELSE totalAmount END,
            baseCommissionable = CASE WHEN @calcTotal IS NOT NULL AND @calcTotal > 0 THEN ISNULL(NULLIF(@baseCommissionable, 0), @calcTotal) ELSE baseCommissionable END,
            chargesAndTaxes = CASE WHEN @calcTotal IS NOT NULL AND @calcTotal > 0 THEN ISNULL(NULLIF(@chargesAndTaxes, 0), @calcTotal) ELSE chargesAndTaxes END,
            costoTotal = @costoTotalCalc,
            valorBase = @valorBaseCalc,
            utilidad = @utilidadCalc,
            comisionTotalPercentage = @comisionTotalPct,
            comisionFreelancePercentage = @comisionFreelancePct,
            comisionPropiaPercentage = @comisionPropiaPct,
            commissionPercentage = @comisionPropiaPct,
            comisionUtilidadPercentage = @comisionUtilidadPct,
            comisionFreelanceValue = (@comisionFreelancePct / 100.0) * @valorBaseCalc,
            comisionPropiaValue = (@comisionPropiaPct / 100.0) * @valorBaseCalc
        WHERE id = @p_quotation_id;

        COMMIT TRANSACTION;

        SET @p_mensaje_resultado = CONCAT(N'SUCCESS: Cotización creada correctamente con ID ', @p_quotation_id);
        SELECT @p_quotation_id AS p_quotation_id, @p_mensaje_resultado AS p_mensaje_resultado;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        SET @p_mensaje_resultado = CONCAT(N'ERROR: ', ERROR_MESSAGE());
        SELECT 0 AS p_quotation_id, @p_mensaje_resultado AS p_mensaje_resultado;
    END CATCH;
END;
GO

-- 2.38. spCotizacionActualizar
IF OBJECT_ID('dbo.spCotizacionActualizar', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spCotizacionActualizar;
GO

CREATE PROCEDURE dbo.spCotizacionActualizar
    @p_id INT,
    @p_data NVARCHAR(MAX),
    @p_acting_user_id INT = NULL,
    @p_mensaje_resultado NVARCHAR(MAX) = NULL OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    BEGIN TRY
        IF NOT EXISTS (SELECT 1 FROM dbo.[Quotation] WHERE id = @p_id)
        BEGIN
            SET @p_mensaje_resultado = CONCAT(N'ERROR: Cotización ', @p_id, N' no existe.');
            SELECT @p_mensaje_resultado AS p_mensaje_resultado;
            RETURN;
        END;

        DECLARE @clientId INT = TRY_CAST(JSON_VALUE(@p_data, '$.clientId') AS INT);
        DECLARE @currency NVARCHAR(10) = ISNULL(JSON_VALUE(@p_data, '$.currency'), 'COP');
        DECLARE @exchangeRate FLOAT = ISNULL(TRY_CAST(JSON_VALUE(@p_data, '$.exchangeRate') AS FLOAT), 1);
        DECLARE @branchId INT = TRY_CAST(JSON_VALUE(@p_data, '$.branchId') AS INT);
        DECLARE @implantId INT = TRY_CAST(JSON_VALUE(@p_data, '$.implantId') AS INT);
        DECLARE @sellerId INT = TRY_CAST(JSON_VALUE(@p_data, '$.sellerId') AS INT);
        DECLARE @ticketPrinterId INT = TRY_CAST(JSON_VALUE(@p_data, '$.ticketPrinterId') AS INT);
        DECLARE @totalAmount FLOAT = ISNULL(TRY_CAST(JSON_VALUE(@p_data, '$.totalAmount') AS FLOAT), 0);
        DECLARE @baseCommissionable FLOAT = ISNULL(TRY_CAST(JSON_VALUE(@p_data, '$.baseCommissionable') AS FLOAT), 0);
        DECLARE @chargesAndTaxes FLOAT = ISNULL(TRY_CAST(JSON_VALUE(@p_data, '$.chargesAndTaxes') AS FLOAT), 0);
        DECLARE @commissionPercentage FLOAT = ISNULL(TRY_CAST(JSON_VALUE(@p_data, '$.commissionPercentage') AS FLOAT), 0);
        DECLARE @state NVARCHAR(50) = ISNULL(JSON_VALUE(@p_data, '$.state'), N'NUEVO');
        DECLARE @stateDescription NVARCHAR(MAX) = JSON_VALUE(@p_data, '$.stateDescription');
        DECLARE @destination NVARCHAR(250) = JSON_VALUE(@p_data, '$.destination');
        DECLARE @startDate DATETIME2 = TRY_CAST(JSON_VALUE(@p_data, '$.startDate') AS DATETIME2);
        DECLARE @endDate DATETIME2 = TRY_CAST(JSON_VALUE(@p_data, '$.endDate') AS DATETIME2);
        DECLARE @passenger NVARCHAR(250) = JSON_VALUE(@p_data, '$.passenger');
        DECLARE @passengerFirstName NVARCHAR(150) = JSON_VALUE(@p_data, '$.passengerFirstName');
        DECLARE @passengerLastName NVARCHAR(150) = JSON_VALUE(@p_data, '$.passengerLastName');

        IF @passengerFirstName IS NULL AND @passengerLastName IS NULL AND NULLIF(LTRIM(RTRIM(@passenger)), '') IS NOT NULL
        BEGIN
            IF CHARINDEX(' ', LTRIM(RTRIM(@passenger))) = 0
                SET @passengerFirstName = LTRIM(RTRIM(@passenger));
            ELSE
            BEGIN
                SET @passengerFirstName = SUBSTRING(LTRIM(RTRIM(@passenger)), 1, CHARINDEX(' ', LTRIM(RTRIM(@passenger))) - 1);
                SET @passengerLastName = SUBSTRING(LTRIM(RTRIM(@passenger)), CHARINDEX(' ', LTRIM(RTRIM(@passenger))) + 1, LEN(@passenger));
            END
        END;
        IF @passenger IS NULL AND (@passengerFirstName IS NOT NULL OR @passengerLastName IS NOT NULL)
            SET @passenger = LTRIM(RTRIM(CONCAT(ISNULL(@passengerFirstName, N''), N' ', ISNULL(@passengerLastName, N''))));
        DECLARE @paxAdults INT = TRY_CAST(JSON_VALUE(@p_data, '$.paxAdults') AS INT);
        DECLARE @paxChildren INT = TRY_CAST(JSON_VALUE(@p_data, '$.paxChildren') AS INT);
        DECLARE @reservationCode NVARCHAR(100) = JSON_VALUE(@p_data, '$.reservationCode');
        DECLARE @manualDescription NVARCHAR(MAX) = JSON_VALUE(@p_data, '$.manualDescription');
        DECLARE @observations NVARCHAR(MAX) = JSON_VALUE(@p_data, '$.observations');

        DECLARE @actingUserId INT = COALESCE(@p_acting_user_id, TRY_CAST(JSON_VALUE(@p_data, '$.userId') AS INT));
        IF @actingUserId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[User] WHERE id = @actingUserId)
            SET @actingUserId = NULL;

        IF @actingUserId IS NULL AND NULLIF(LTRIM(RTRIM(JSON_VALUE(@p_data, '$.userEmail'))), '') IS NOT NULL
        BEGIN
            SELECT TOP 1 @actingUserId = [id]
            FROM dbo.[User]
            WHERE LOWER(LTRIM(RTRIM([email]))) = LOWER(LTRIM(RTRIM(JSON_VALUE(@p_data, '$.userEmail'))))
            ORDER BY [id] ASC;
        END;

        IF @actingUserId IS NULL
        BEGIN
            SET @p_mensaje_resultado = N'ERROR: No se pudo identificar el usuario que ejecuta la operación. Por favor inicie sesión nuevamente.';
            SELECT @p_mensaje_resultado AS p_mensaje_resultado;
            RETURN;
        END;

        IF @clientId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[Client] WHERE id = @clientId)
            SET @clientId = NULL;
        IF @branchId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[Branch] WHERE id = @branchId)
            SET @branchId = NULL;
        IF @sellerId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[Seller] WHERE id = @sellerId)
            SET @sellerId = NULL;
        IF @implantId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[Implant] WHERE id = @implantId)
            SET @implantId = NULL;
        IF @ticketPrinterId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[TicketPrinter] WHERE id = @ticketPrinterId)
            SET @ticketPrinterId = NULL;

        -- Validación del parámetro ValidarVendedorAsociadoClienteCotizaciones
        DECLARE @validarVendedorCliente NVARCHAR(50) = N'0';
        SELECT TOP 1 @validarVendedorCliente = ISNULL(LTRIM(RTRIM([value])), N'0')
        FROM dbo.[SystemParameter]
        WHERE [code] = N'ValidarVendedorAsociadoClienteCotizaciones';

        IF UPPER(@validarVendedorCliente) IN (N'1', N'TRUE', N'T', N'SI')
        BEGIN
            IF @clientId IS NULL
            BEGIN
                SET @p_mensaje_resultado = N'ERROR: El campo Cliente es obligatorio.';
                SELECT @p_mensaje_resultado AS p_mensaje_resultado;
                RETURN;
            END;

            DECLARE @rawSellerId NVARCHAR(100) = NULLIF(LTRIM(RTRIM(JSON_VALUE(@p_data, '$.sellerId'))), N'');
            DECLARE @rawSellerCode NVARCHAR(100) = NULLIF(LTRIM(RTRIM(JSON_VALUE(@p_data, '$.sellerCode'))), N'');
            DECLARE @resolvedPayloadSellerId INT = @sellerId;
            IF @resolvedPayloadSellerId IS NULL AND @rawSellerCode IS NOT NULL
            BEGIN
                SELECT TOP 1 @resolvedPayloadSellerId = [id]
                FROM dbo.[Seller]
                WHERE UPPER([code]) = UPPER(@rawSellerCode);
            END;

            DECLARE @clientSellerId INT = NULL;
            SELECT @clientSellerId = [sellerId] FROM dbo.[Client] WHERE [id] = @clientId;

            IF @clientSellerId IS NOT NULL
            BEGIN
                IF (@rawSellerId IS NULL AND @rawSellerCode IS NULL)
                   OR @resolvedPayloadSellerId IS NULL
                   OR @resolvedPayloadSellerId <> @clientSellerId
                BEGIN
                    SET @p_mensaje_resultado = N'ERROR: El parámetro ValidarVendedorAsociadoClienteCotizaciones está activo. El vendedor de la cotización debe corresponder exclusivamente al vendedor asociado al cliente seleccionado.';
                    SELECT @p_mensaje_resultado AS p_mensaje_resultado;
                    RETURN;
                END;
                SET @sellerId = @clientSellerId;
            END
            ELSE
            BEGIN
                IF @rawSellerId IS NOT NULL OR @rawSellerCode IS NOT NULL
                BEGIN
                    SET @p_mensaje_resultado = N'ERROR: El parámetro ValidarVendedorAsociadoClienteCotizaciones está activo. El cliente seleccionado no tiene un vendedor asociado, por lo que no se permite asignar un vendedor manualmente.';
                    SELECT @p_mensaje_resultado AS p_mensaje_resultado;
                    RETURN;
                END;
                SET @sellerId = NULL;
            END;
        END;

        -- Validación de variables adicionales obligatorias del cliente para cotizaciones
        IF @clientId IS NOT NULL
        BEGIN
            DECLARE @clientMandatoryVarsJson NVARCHAR(MAX) = (SELECT mandatoryVariables FROM dbo.[Client] WHERE id = @clientId);
            IF @clientMandatoryVarsJson IS NOT NULL AND ISJSON(@clientMandatoryVarsJson) = 1
            BEGIN
                DECLARE @reqVarList TABLE (varId INT);
                IF JSON_QUERY(@clientMandatoryVarsJson, '$.quotation') IS NOT NULL
                BEGIN
                    INSERT INTO @reqVarList (varId)
                    SELECT TRY_CAST([value] AS INT) FROM OPENJSON(@clientMandatoryVarsJson, '$.quotation') WHERE TRY_CAST([value] AS INT) IS NOT NULL;
                END
                ELSE IF JSON_QUERY(@clientMandatoryVarsJson, '$.quotations') IS NOT NULL
                BEGIN
                    INSERT INTO @reqVarList (varId)
                    SELECT TRY_CAST([value] AS INT) FROM OPENJSON(@clientMandatoryVarsJson, '$.quotations') WHERE TRY_CAST([value] AS INT) IS NOT NULL;
                END
                ELSE IF JSON_VALUE(@clientMandatoryVarsJson, '$[0]') IS NOT NULL
                BEGIN
                    INSERT INTO @reqVarList (varId)
                    SELECT TRY_CAST([value] AS INT) FROM OPENJSON(@clientMandatoryVarsJson) WHERE TRY_CAST([value] AS INT) IS NOT NULL;
                END;

                IF EXISTS (SELECT 1 FROM @reqVarList)
                BEGIN
                    DECLARE @reqVarId INT;
                    DECLARE req_var_cur CURSOR LOCAL FAST_FORWARD FOR
                    SELECT varId FROM @reqVarList;

                    OPEN req_var_cur;
                    FETCH NEXT FROM req_var_cur INTO @reqVarId;

                    WHILE @@FETCH_STATUS = 0
                    BEGIN
                        DECLARE @reqVarName NVARCHAR(250) = (SELECT [name] FROM dbo.[MasterVariable] WHERE id = @reqVarId);
                        SET @reqVarName = ISNULL(@reqVarName, CONCAT(N'Variable #', @reqVarId));

                        IF EXISTS (
                            SELECT 1
                            FROM OPENJSON(@p_data, '$.items') AS itm
                            OUTER APPLY (
                                SELECT COUNT(1) AS cnt
                                FROM OPENJSON(itm.[value], '$.variables') AS v
                                WHERE TRY_CAST(JSON_VALUE(v.[value], '$.masterVariableId') AS INT) = @reqVarId
                                  AND NULLIF(LTRIM(RTRIM(JSON_VALUE(v.[value], '$.value'))), '') IS NOT NULL
                            ) vars
                            WHERE ISNULL(vars.cnt, 0) = 0
                        )
                        BEGIN
                            DECLARE @missingProdDesc NVARCHAR(250) = (
                                SELECT TOP 1 ISNULL(p.[description], CONCAT(N'Producto #', ISNULL(TRY_CAST(JSON_VALUE(itm.[value], '$.productId') AS NVARCHAR(50)), '1')))
                                FROM OPENJSON(@p_data, '$.items') AS itm
                                LEFT JOIN dbo.[Product] p ON p.id = TRY_CAST(JSON_VALUE(itm.[value], '$.productId') AS INT)
                                OUTER APPLY (
                                    SELECT COUNT(1) AS cnt
                                    FROM OPENJSON(itm.[value], '$.variables') AS v
                                    WHERE TRY_CAST(JSON_VALUE(v.[value], '$.masterVariableId') AS INT) = @reqVarId
                                      AND NULLIF(LTRIM(RTRIM(JSON_VALUE(v.[value], '$.value'))), '') IS NOT NULL
                                ) vars
                                WHERE ISNULL(vars.cnt, 0) = 0
                            );

                            SET @p_mensaje_resultado = CONCAT(N'ERROR: El cliente requiere completar la variable adicional "', @reqVarName, N'" en el producto "', ISNULL(@missingProdDesc, N'Producto'), N'".');
                            CLOSE req_var_cur;
                            DEALLOCATE req_var_cur;
                            SELECT @p_mensaje_resultado AS p_mensaje_resultado;
                            RETURN;
                        END;

                        FETCH NEXT FROM req_var_cur INTO @reqVarId;
                    END;

                    CLOSE req_var_cur;
                    DEALLOCATE req_var_cur;
                END;
            END;
        END;

        BEGIN TRANSACTION;

        UPDATE dbo.[Quotation]
        SET
            clientId = @clientId,
            currency = @currency,
            exchangeRate = @exchangeRate,
            branchId = ISNULL(@branchId, branchId),
            implantId = @implantId,
            sellerId = @sellerId,
            ticketPrinterId = @ticketPrinterId,
            userId = CASE
                WHEN userId IS NULL OR userId = 1 THEN COALESCE(
                    (
                        SELECT TOP 1 u.id
                        FROM dbo.[TicketPrinter] tp
                        INNER JOIN dbo.[User] u ON (
                            u.ticketPrinterId = tp.id
                            OR (NULLIF(LTRIM(RTRIM(tp.email)), '') IS NOT NULL AND LOWER(LTRIM(RTRIM(u.email))) = LOWER(LTRIM(RTRIM(tp.email))))
                            OR (NULLIF(LTRIM(RTRIM(tp.name)), '') IS NOT NULL AND UPPER(LTRIM(RTRIM(u.name))) = UPPER(LTRIM(RTRIM(tp.name))))
                        )
                        WHERE tp.id = ISNULL(@ticketPrinterId, dbo.[Quotation].ticketPrinterId)
                        ORDER BY CASE WHEN u.ticketPrinterId = tp.id THEN 0 ELSE 1 END, u.id ASC
                    ),
                    userId
                )
                ELSE userId
            END,
            totalAmount = @totalAmount,
            baseCommissionable = @baseCommissionable,
            chargesAndTaxes = @chargesAndTaxes,
            commissionPercentage = @commissionPercentage,
            state = @state,
            stateDescription = ISNULL(@stateDescription, stateDescription),
            stateUpdatedAt = GETDATE(),
            destination = @destination,
            startDate = @startDate,
            endDate = @endDate,
            passenger = @passenger,
            passengerFirstName = @passengerFirstName,
            passengerLastName = @passengerLastName,
            paxAdults = @paxAdults,
            paxChildren = @paxChildren,
            reservationCode = @reservationCode,
            manualDescription = @manualDescription,
            observations = @observations
        WHERE id = @p_id;

        IF JSON_QUERY(@p_data, '$.items') IS NOT NULL
        BEGIN
            DELETE FROM dbo.[QuotationProductTax] WHERE quotationProductId IN (SELECT id FROM dbo.[QuotationProduct] WHERE quotationId = @p_id);
            DELETE FROM dbo.[QuotationProductPassenger] WHERE quotationProductId IN (SELECT id FROM dbo.[QuotationProduct] WHERE quotationId = @p_id);
            DELETE FROM dbo.[QuotationProductVariable] WHERE quotationProductId IN (SELECT id FROM dbo.[QuotationProduct] WHERE quotationId = @p_id);
            DELETE FROM dbo.[QuotationProductPayment] WHERE quotationProductId IN (SELECT id FROM dbo.[QuotationProduct] WHERE quotationId = @p_id);
            DELETE FROM dbo.[QuotationProduct] WHERE quotationId = @p_id;

            DECLARE @item_val_upd NVARCHAR(MAX);
            DECLARE item_cur_upd CURSOR LOCAL FAST_FORWARD FOR
            SELECT [value] FROM OPENJSON(@p_data, '$.items');

            OPEN item_cur_upd;
            FETCH NEXT FROM item_cur_upd INTO @item_val_upd;

            WHILE @@FETCH_STATUS = 0
            BEGIN
                DECLARE @productIdUpd INT = TRY_CAST(JSON_VALUE(@item_val_upd, '$.productId') AS INT);
                DECLARE @quantityUpd INT = ISNULL(TRY_CAST(JSON_VALUE(@item_val_upd, '$.quantity') AS INT), 1);
                DECLARE @priceUpd FLOAT = ISNULL(TRY_CAST(JSON_VALUE(@item_val_upd, '$.price') AS FLOAT), 0);
                DECLARE @costUpd FLOAT = ISNULL(TRY_CAST(JSON_VALUE(@item_val_upd, '$.cost') AS FLOAT), 0);
                DECLARE @providerIdUpd INT = TRY_CAST(JSON_VALUE(@item_val_upd, '$.providerId') AS INT);
                DECLARE @prestadoraIdUpd INT = TRY_CAST(JSON_VALUE(@item_val_upd, '$.prestadoraId') AS INT);
                DECLARE @checkInDateUpd DATETIME2 = TRY_CAST(JSON_VALUE(@item_val_upd, '$.checkIn') AS DATETIME2);
                DECLARE @checkOutDateUpd DATETIME2 = TRY_CAST(JSON_VALUE(@item_val_upd, '$.checkOut') AS DATETIME2);
                DECLARE @nightsUpd INT = TRY_CAST(JSON_VALUE(@item_val_upd, '$.nights') AS INT);
                DECLARE @paxAdultsItemUpd INT = TRY_CAST(JSON_VALUE(@item_val_upd, '$.paxAdults') AS INT);
                DECLARE @paxChildrenItemUpd INT = TRY_CAST(JSON_VALUE(@item_val_upd, '$.paxChildren') AS INT);
                DECLARE @serviceTypeUpd NVARCHAR(250) = JSON_VALUE(@item_val_upd, '$.serviceType');
                DECLARE @destinationItemUpd NVARCHAR(250) = JSON_VALUE(@item_val_upd, '$.destination');
                DECLARE @reservationCodeItemUpd NVARCHAR(100) = JSON_VALUE(@item_val_upd, '$.reservationCode');
                DECLARE @sellerCommissionUpd FLOAT = TRY_CAST(JSON_VALUE(@item_val_upd, '$.sellerCommission') AS FLOAT);
                DECLARE @ticketPrinterCommissionUpd FLOAT = TRY_CAST(JSON_VALUE(@item_val_upd, '$.ticketPrinterCommission') AS FLOAT);
                DECLARE @comboIdUpd INT = TRY_CAST(JSON_VALUE(@item_val_upd, '$.comboId') AS INT);
                DECLARE @mainTaxIdUpd INT = TRY_CAST(JSON_VALUE(@item_val_upd, '$.mainTaxId') AS INT);
                DECLARE @inNationalityUpd INT = ISNULL(TRY_CAST(JSON_VALUE(@item_val_upd, '$.inNationality') AS INT), 1);
                DECLARE @serviceUpd NVARCHAR(MAX) = JSON_VALUE(@item_val_upd, '$.service');
                DECLARE @serviciosUpd NVARCHAR(MAX) = JSON_VALUE(@item_val_upd, '$.servicios');
                DECLARE @descripcionUpd NVARCHAR(MAX) = JSON_VALUE(@item_val_upd, '$.descripcion');
                DECLARE @passengerItemUpd NVARCHAR(250) = JSON_VALUE(@item_val_upd, '$.passenger');
                DECLARE @passengerFirstNameItemUpd NVARCHAR(150) = JSON_VALUE(@item_val_upd, '$.passengerFirstName');
                DECLARE @passengerLastNameItemUpd NVARCHAR(150) = JSON_VALUE(@item_val_upd, '$.passengerLastName');

                IF @passengerFirstNameItemUpd IS NULL AND @passengerLastNameItemUpd IS NULL AND NULLIF(LTRIM(RTRIM(@passengerItemUpd)), '') IS NOT NULL
                BEGIN
                    IF CHARINDEX(' ', LTRIM(RTRIM(@passengerItemUpd))) = 0
                        SET @passengerFirstNameItemUpd = LTRIM(RTRIM(@passengerItemUpd));
                    ELSE
                    BEGIN
                        SET @passengerFirstNameItemUpd = SUBSTRING(LTRIM(RTRIM(@passengerItemUpd)), 1, CHARINDEX(' ', LTRIM(RTRIM(@passengerItemUpd))) - 1);
                        SET @passengerLastNameItemUpd = SUBSTRING(LTRIM(RTRIM(@passengerItemUpd)), CHARINDEX(' ', LTRIM(RTRIM(@passengerItemUpd))) + 1, LEN(@passengerItemUpd));
                    END
                END;
                IF @passengerItemUpd IS NULL AND (@passengerFirstNameItemUpd IS NOT NULL OR @passengerLastNameItemUpd IS NOT NULL)
                    SET @passengerItemUpd = LTRIM(RTRIM(CONCAT(ISNULL(@passengerFirstNameItemUpd, N''), N' ', ISNULL(@passengerLastNameItemUpd, N''))));
                DECLARE @providerDueDateUpd DATETIME2 = TRY_CAST(JSON_VALUE(@item_val_upd, '$.providerDueDate') AS DATETIME2);
                DECLARE @providerInvoiceUpd NVARCHAR(100) = JSON_VALUE(@item_val_upd, '$.providerInvoice');

                IF @providerIdUpd IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[Provider] WHERE id = @providerIdUpd) SET @providerIdUpd = NULL;
                IF @prestadoraIdUpd IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[Prestadora] WHERE id = @prestadoraIdUpd) SET @prestadoraIdUpd = NULL;

                DECLARE @qp_id_upd INT;
                INSERT INTO dbo.[QuotationProduct] (
                    quotationId, productId, quantity, price, cost, providerId, prestadoraId,
                    checkInDate, checkOutDate, nights, paxAdults, paxChildren, serviceType, destination,
                    reservationCode, sellerCommission, ticketPrinterCommission, comboId, mainTaxId, inNationality,
                    service, servicios, descripcion, description, passenger, passengerFirstName, passengerLastName, providerDueDate, providerInvoice
                ) VALUES (
                    @p_id, @productIdUpd, @quantityUpd, @priceUpd, @costUpd, @providerIdUpd, @prestadoraIdUpd,
                    @checkInDateUpd, @checkOutDateUpd, @nightsUpd, @paxAdultsItemUpd, @paxChildrenItemUpd, @serviceTypeUpd, @destinationItemUpd,
                    @reservationCodeItemUpd, @sellerCommissionUpd, @ticketPrinterCommissionUpd, @comboIdUpd, @mainTaxIdUpd, @inNationalityUpd,
                    @serviceUpd, @serviciosUpd, @descripcionUpd, @descripcionUpd, @passengerItemUpd, @passengerFirstNameItemUpd, @passengerLastNameItemUpd, @providerDueDateUpd, @providerInvoiceUpd
                );
                SET @qp_id_upd = SCOPE_IDENTITY();

                -- Insert Applied Taxes (QuotationProductTax)
                IF JSON_QUERY(@item_val_upd, '$.appliedTaxes') IS NOT NULL
                BEGIN
                    INSERT INTO dbo.[QuotationProductTax] (quotationProductId, chargeAndTaxId, explicitAmount, valueSnapshot, valueTypeSnapshot, isMain)
                    SELECT
                        @qp_id_upd,
                        TRY_CAST(JSON_VALUE(tax.value, '$.chargeAndTaxId') AS INT),
                        ISNULL(TRY_CAST(JSON_VALUE(tax.value, '$.explicitAmount') AS FLOAT), ISNULL(TRY_CAST(JSON_VALUE(tax.value, '$.amount') AS FLOAT), 0)),
                        ISNULL(TRY_CAST(JSON_VALUE(tax.value, '$.valueSnapshot') AS FLOAT), 0),
                        ISNULL(JSON_VALUE(tax.value, '$.valueTypeSnapshot'), 'FIXED'),
                        CASE WHEN TRY_CAST(JSON_VALUE(tax.value, '$.chargeAndTaxId') AS INT) = @mainTaxIdUpd OR JSON_VALUE(tax.value, '$.isMain') = 'true' THEN 1 ELSE 0 END
                    FROM OPENJSON(@item_val_upd, '$.appliedTaxes') AS tax
                    WHERE TRY_CAST(JSON_VALUE(tax.value, '$.chargeAndTaxId') AS INT) IS NOT NULL;
                END;

                -- Insert Passengers (QuotationProductPassenger)
                IF JSON_QUERY(@item_val_upd, '$.passengers') IS NOT NULL
                BEGIN
                    INSERT INTO dbo.[QuotationProductPassenger] (quotationProductId, name, firstName, lastName, document)
                    SELECT
                        @qp_id_upd,
                        LTRIM(RTRIM(COALESCE(
                            NULLIF(CONCAT(ISNULL(JSON_VALUE(pax.value, '$.firstName'), N''), N' ', ISNULL(JSON_VALUE(pax.value, '$.lastName'), N'')), N' '),
                            JSON_VALUE(pax.value, '$.name'),
                            N''
                        ))),
                        COALESCE(
                            NULLIF(LTRIM(RTRIM(JSON_VALUE(pax.value, '$.firstName'))), N''),
                            CASE 
                                WHEN CHARINDEX(' ', LTRIM(RTRIM(JSON_VALUE(pax.value, '$.name')))) = 0 THEN LTRIM(RTRIM(JSON_VALUE(pax.value, '$.name')))
                                ELSE SUBSTRING(LTRIM(RTRIM(JSON_VALUE(pax.value, '$.name'))), 1, CHARINDEX(' ', LTRIM(RTRIM(JSON_VALUE(pax.value, '$.name')))) - 1)
                            END
                        ),
                        COALESCE(
                            NULLIF(LTRIM(RTRIM(JSON_VALUE(pax.value, '$.lastName'))), N''),
                            CASE 
                                WHEN CHARINDEX(' ', LTRIM(RTRIM(JSON_VALUE(pax.value, '$.name')))) = 0 THEN N''
                                ELSE SUBSTRING(LTRIM(RTRIM(JSON_VALUE(pax.value, '$.name'))), CHARINDEX(' ', LTRIM(RTRIM(JSON_VALUE(pax.value, '$.name')))) + 1, LEN(JSON_VALUE(pax.value, '$.name')))
                            END
                        ),
                        JSON_VALUE(pax.value, '$.document')
                    FROM OPENJSON(@item_val_upd, '$.passengers') AS pax
                    WHERE (JSON_VALUE(pax.value, '$.name') IS NOT NULL AND TRIM(JSON_VALUE(pax.value, '$.name')) <> '')
                       OR (JSON_VALUE(pax.value, '$.firstName') IS NOT NULL AND TRIM(JSON_VALUE(pax.value, '$.firstName')) <> '')
                       OR (JSON_VALUE(pax.value, '$.lastName') IS NOT NULL AND TRIM(JSON_VALUE(pax.value, '$.lastName')) <> '');
                END;

                -- Insert Variables (QuotationProductVariable)
                IF JSON_QUERY(@item_val_upd, '$.variables') IS NOT NULL
                BEGIN
                    INSERT INTO dbo.[QuotationProductVariable] (quotationProductId, masterVariableId, value)
                    SELECT
                        @qp_id_upd,
                        TRY_CAST(JSON_VALUE(v.value, '$.masterVariableId') AS INT),
                        JSON_VALUE(v.value, '$.value')
                    FROM OPENJSON(@item_val_upd, '$.variables') AS v
                    WHERE TRY_CAST(JSON_VALUE(v.value, '$.masterVariableId') AS INT) IS NOT NULL;
                END;

                -- Insert Payments (QuotationProductPayment)
                IF JSON_QUERY(@item_val_upd, '$.payments') IS NOT NULL
                BEGIN
                    INSERT INTO dbo.[QuotationProductPayment] (
                        quotationProductId, amount, paymentMethod, date, reference, creditCardId, cardNumber, authorizationCode, voucher, expirationDate
                    )
                    SELECT
                        @qp_id_upd,
                        ISNULL(TRY_CAST(JSON_VALUE(pmt.value, '$.amount') AS FLOAT), 0),
                        JSON_VALUE(pmt.value, '$.paymentMethod'),
                        TRY_CAST(JSON_VALUE(pmt.value, '$.date') AS DATETIME2),
                        JSON_VALUE(pmt.value, '$.reference'),
                        TRY_CAST(JSON_VALUE(pmt.value, '$.creditCardId') AS INT),
                        JSON_VALUE(pmt.value, '$.cardNumber'),
                        JSON_VALUE(pmt.value, '$.authorizationCode'),
                        JSON_VALUE(pmt.value, '$.voucher'),
                        JSON_VALUE(pmt.value, '$.expirationDate')
                    FROM OPENJSON(@item_val_upd, '$.payments') AS pmt;
                END;

                FETCH NEXT FROM item_cur_upd INTO @item_val_upd;
            END;

            CLOSE item_cur_upd;
            DEALLOCATE item_cur_upd;
        END;

        -- Recalculate totalAmount and internal financial summary (valorBase without duplicating mainTaxId)
        DECLARE @calcTotalUpd FLOAT = (
            SELECT SUM(ISNULL(qpt.explicitAmount, 0))
            FROM dbo.[QuotationProductTax] qpt
            JOIN dbo.[QuotationProduct] qp ON qpt.quotationProductId = qp.id
            WHERE qp.quotationId = @p_id
        );
        IF @calcTotalUpd IS NULL OR @calcTotalUpd = 0
        BEGIN
            SET @calcTotalUpd = (
                SELECT SUM(ISNULL(qp.price, 0) * ISNULL(qp.quantity, 1))
                FROM dbo.[QuotationProduct] qp
                WHERE qp.quotationId = @p_id
            );
        END;

        DECLARE @costoTotalUpd FLOAT = 0;
        DECLARE @valorBaseUpd FLOAT = 0;
        SELECT
            @costoTotalUpd = ISNULL(SUM(ISNULL(qp.cost, 0)), 0),
            @valorBaseUpd = ISNULL(SUM(ISNULL(qp.price, 0) * ISNULL(qp.quantity, 1) + ISNULL(add_base.extraBase, 0)), 0)
        FROM dbo.[QuotationProduct] qp
        OUTER APPLY (
            SELECT SUM(ISNULL(qpt2.explicitAmount, 0)) AS extraBase
            FROM dbo.[QuotationProductTax] qpt2
            JOIN dbo.[ChargeAndTax] ct2 ON ct2.id = qpt2.chargeAndTaxId
            LEFT JOIN dbo.[ChargeAndTax] target_ct ON target_ct.id = ct2.targetTaxId
            WHERE qpt2.quotationProductId = qp.id
              AND ISNULL(qpt2.isMain, 0) = 0
              AND qpt2.chargeAndTaxId <> ISNULL(qp.mainTaxId, -1)
              AND ct2.targetTaxId IS NOT NULL
              AND (
                  target_ct.[type] = 'PRINCIPAL' OR ISNULL(target_ct.isEditable, 1) = 0 OR target_ct.code = 'TAR' OR target_ct.[name] LIKE '%TARIFA%' OR target_ct.id = qp.mainTaxId
              )
        ) add_base
        WHERE qp.quotationId = @p_id;

        DECLARE @utilidadUpd FLOAT = @valorBaseUpd - @costoTotalUpd;
        DECLARE @comisionUtilidadPctUpd FLOAT = CASE WHEN @valorBaseUpd > 0 THEN ROUND((@utilidadUpd / @valorBaseUpd) * 100.0, 2) ELSE 0 END;
        DECLARE @comisionTotalPctUpd FLOAT = ISNULL(TRY_CAST(JSON_VALUE(@p_data, '$.comisionTotalPercentage') AS FLOAT), @commissionPercentage);
        DECLARE @comisionFreelancePctUpd FLOAT = ISNULL(TRY_CAST(JSON_VALUE(@p_data, '$.comisionFreelancePercentage') AS FLOAT), 0);
        DECLARE @mostrarTotalizacionUpd BIT = CASE WHEN EXISTS (SELECT 1 FROM dbo.[SystemParameter] WHERE code = 'MOSTRAR_TOTALIZACION_COTIZACION' AND [value] = 'true') THEN 1 ELSE 0 END;
        DECLARE @comisionPropiaPctUpd FLOAT = CASE WHEN @mostrarTotalizacionUpd = 1 THEN (@comisionUtilidadPctUpd - @comisionFreelancePctUpd) ELSE (@comisionTotalPctUpd - @comisionFreelancePctUpd) END;

        UPDATE dbo.[Quotation]
        SET totalAmount = CASE WHEN @calcTotalUpd IS NOT NULL AND @calcTotalUpd > 0 THEN @calcTotalUpd WHEN @totalAmount > 0 THEN @totalAmount ELSE totalAmount END,
            baseCommissionable = CASE WHEN @calcTotalUpd IS NOT NULL AND @calcTotalUpd > 0 THEN ISNULL(NULLIF(@baseCommissionable, 0), @calcTotalUpd) ELSE baseCommissionable END,
            chargesAndTaxes = CASE WHEN @calcTotalUpd IS NOT NULL AND @calcTotalUpd > 0 THEN ISNULL(NULLIF(@chargesAndTaxes, 0), @calcTotalUpd) ELSE chargesAndTaxes END,
            costoTotal = @costoTotalUpd,
            valorBase = @valorBaseUpd,
            utilidad = @utilidadUpd,
            comisionTotalPercentage = @comisionTotalPctUpd,
            comisionFreelancePercentage = @comisionFreelancePctUpd,
            comisionPropiaPercentage = @comisionPropiaPctUpd,
            commissionPercentage = @comisionPropiaPctUpd,
            comisionUtilidadPercentage = @comisionUtilidadPctUpd,
            comisionFreelanceValue = (@comisionFreelancePctUpd / 100.0) * @valorBaseUpd,
            comisionPropiaValue = (@comisionPropiaPctUpd / 100.0) * @valorBaseUpd
        WHERE id = @p_id;

        COMMIT TRANSACTION;

        SET @p_mensaje_resultado = CONCAT(N'SUCCESS: Cotización ', @p_id, N' actualizada correctamente.');
        SELECT @p_id AS p_id, @p_mensaje_resultado AS p_mensaje_resultado;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        SET @p_mensaje_resultado = CONCAT(N'ERROR: ', ERROR_MESSAGE());
        SELECT 0 AS p_id, @p_mensaje_resultado AS p_mensaje_resultado;
    END CATCH;
END;
GO

-- 2.39. spCotizacionDuplicar
IF OBJECT_ID('dbo.spCotizacionDuplicar', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spCotizacionDuplicar;
GO

CREATE PROCEDURE dbo.spCotizacionDuplicar
    @p_quotation_id INT,
    @p_acting_user_id INT = NULL,
    @p_new_quotation_id INT = NULL OUTPUT,
    @p_mensaje_resultado NVARCHAR(MAX) = NULL OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    BEGIN TRY
        IF NOT EXISTS (SELECT 1 FROM dbo.[Quotation] WHERE id = @p_quotation_id)
        BEGIN
            SET @p_new_quotation_id = 0;
            SET @p_mensaje_resultado = CONCAT(N'ERROR: Cotización origen no encontrada (ID ', @p_quotation_id, N').');
            SELECT 0 AS p_new_quotation_id, @p_mensaje_resultado AS p_mensaje_resultado, NULL AS internalNumber;
            RETURN;
        END;

        DECLARE @userId INT = @p_acting_user_id;
        IF @userId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.[User] WHERE id = @userId)
            SET @userId = NULL;

        IF @userId IS NULL
        BEGIN
            SET @p_new_quotation_id = 0;
            SET @p_mensaje_resultado = N'ERROR: No se pudo identificar el usuario que ejecuta la duplicación. Por favor inicie sesión nuevamente.';
            SELECT 0 AS p_new_quotation_id, @p_mensaje_resultado AS p_mensaje_resultado, NULL AS internalNumber;
            RETURN;
        END;

        DECLARE @branchId INT, @implantId INT, @origClientId INT, @origSellerId INT;
        SELECT @branchId = branchId, @implantId = implantId, @origClientId = clientId, @origSellerId = sellerId
        FROM dbo.[Quotation] WHERE id = @p_quotation_id;

        DECLARE @dupSellerId INT = @origSellerId;
        DECLARE @validarVendedorCliente NVARCHAR(50) = N'0';
        SELECT TOP 1 @validarVendedorCliente = ISNULL(LTRIM(RTRIM([value])), N'0')
        FROM dbo.[SystemParameter]
        WHERE [code] = N'ValidarVendedorAsociadoClienteCotizaciones';

        IF UPPER(@validarVendedorCliente) IN (N'1', N'TRUE', N'T', N'SI')
        BEGIN
            SELECT @dupSellerId = [sellerId] FROM dbo.[Client] WHERE [id] = @origClientId;
        END;

        DECLARE @internalNumber NVARCHAR(100) = NULL;
        EXEC dbo.spObtenerSiguienteConsecutivo N'QUOTATION', @branchId, @implantId, @internalNumber OUTPUT;

        BEGIN TRANSACTION;

        INSERT INTO dbo.[Quotation] (
            internalNumber, [date], clientId, currency, exchangeRate,
            branchId, implantId, sellerId, ticketPrinterId,
            baseCommissionable, commissionPercentage, chargesAndTaxes,
            totalAmount, userId, state, stateDescription, stateUpdatedAt,
            costoTotal, valorBase, utilidad, comisionTotalPercentage,
            comisionFreelancePercentage, comisionFreelanceValue,
            comisionPropiaPercentage, comisionPropiaValue, comisionUtilidadPercentage,
            destination, startDate, endDate, passenger, passengerFirstName, passengerLastName, paxAdults, paxChildren,
            reservationCode, copyFieldsToProducts, manualDescription, observations
        )
        SELECT
            ISNULL(@internalNumber, N'TEMP'), GETDATE(), clientId, currency, exchangeRate,
            branchId, implantId, @dupSellerId, ticketPrinterId,
            baseCommissionable, commissionPercentage, chargesAndTaxes,
            totalAmount, @userId, N'NUEVO', CONCAT(N'Copia de cotización #', CAST(@p_quotation_id AS NVARCHAR(20))), GETDATE(),
            costoTotal, valorBase, utilidad, comisionTotalPercentage,
            comisionFreelancePercentage, comisionFreelanceValue,
            comisionPropiaPercentage, comisionPropiaValue, comisionUtilidadPercentage,
            destination, startDate, endDate, passenger, passengerFirstName, passengerLastName, paxAdults, paxChildren,
            reservationCode, copyFieldsToProducts, manualDescription, observations
        FROM dbo.[Quotation]
        WHERE id = @p_quotation_id;

        SET @p_new_quotation_id = SCOPE_IDENTITY();

        IF @internalNumber IS NULL OR @internalNumber = N'TEMP'
        BEGIN
            SET @internalNumber = CAST(@p_new_quotation_id AS NVARCHAR(50));
            UPDATE dbo.[Quotation]
            SET internalNumber = @internalNumber
            WHERE id = @p_new_quotation_id;
        END;

        INSERT INTO dbo.[QuotationStateHistory] (quotationId, state, [description], createdAt, userId)
        VALUES (@p_new_quotation_id, N'NUEVO', CONCAT(N'Copia de cotización #', CAST(@p_quotation_id AS NVARCHAR(20))), GETDATE(), @userId);

        -- Duplicar combos
        IF OBJECT_ID('dbo.QuotationCombo', 'U') IS NOT NULL
        BEGIN
            INSERT INTO dbo.[QuotationCombo] (quotationId, comboId)
            SELECT @p_new_quotation_id, comboId
            FROM dbo.[QuotationCombo]
            WHERE quotationId = @p_quotation_id;
        END;

        -- Duplicar servicios manuales
        IF OBJECT_ID('dbo.QuotationManualService', 'U') IS NOT NULL
        BEGIN
            INSERT INTO dbo.[QuotationManualService] (quotationId, providerName, serviceName, cost, salePrice, utility, createdAt)
            SELECT @p_new_quotation_id, providerName, serviceName, cost, salePrice, utility, GETDATE()
            FROM dbo.[QuotationManualService]
            WHERE quotationId = @p_quotation_id;
        END;

        -- Duplicar productos
        DECLARE @origQpId INT, @newQpId INT;
        DECLARE qp_cursor CURSOR LOCAL FAST_FORWARD FOR
        SELECT id FROM dbo.[QuotationProduct] WHERE quotationId = @p_quotation_id;

        OPEN qp_cursor;
        FETCH NEXT FROM qp_cursor INTO @origQpId;

        WHILE @@FETCH_STATUS = 0
        BEGIN
            INSERT INTO dbo.[QuotationProduct] (
                quotationId, productId, quantity, price, cost, providerId, prestadoraId,
                checkInDate, checkOutDate, nights, paxAdults, paxChildren,
                serviceType, destination, reservationCode, sellerCommission,
                ticketPrinterCommission, comboId, mainTaxId, inNationality,
                service, servicios, descripcion, description, passenger, passengerFirstName, passengerLastName,
                providerDueDate, providerInvoice
            )
            SELECT
                @p_new_quotation_id, productId, quantity, price, cost, providerId, prestadoraId,
                checkInDate, checkOutDate, nights, paxAdults, paxChildren,
                serviceType, destination, reservationCode, sellerCommission,
                ticketPrinterCommission, comboId, mainTaxId, inNationality,
                service, servicios, descripcion, description, passenger, passengerFirstName, passengerLastName,
                providerDueDate, providerInvoice
            FROM dbo.[QuotationProduct]
            WHERE id = @origQpId;

            SET @newQpId = SCOPE_IDENTITY();

            -- Duplicar pasajeros
            INSERT INTO dbo.[QuotationProductPassenger] (quotationProductId, [name], firstName, lastName, document)
            SELECT @newQpId, [name], firstName, lastName, document
            FROM dbo.[QuotationProductPassenger]
            WHERE quotationProductId = @origQpId;

            -- Duplicar impuestos
            INSERT INTO dbo.[QuotationProductTax] (quotationProductId, chargeAndTaxId, explicitAmount, valueSnapshot, valueTypeSnapshot, isMain)
            SELECT @newQpId, chargeAndTaxId, explicitAmount, valueSnapshot, valueTypeSnapshot, isMain
            FROM dbo.[QuotationProductTax]
            WHERE quotationProductId = @origQpId;

            -- Duplicar variables
            INSERT INTO dbo.[QuotationProductVariable] (quotationProductId, masterVariableId, [value])
            SELECT @newQpId, masterVariableId, [value]
            FROM dbo.[QuotationProductVariable]
            WHERE quotationProductId = @origQpId;

            -- Duplicar pagos
            INSERT INTO dbo.[QuotationProductPayment] (quotationProductId, amount, paymentMethod, reference, [date], creditCardId, cardNumber, authorizationCode, voucher, expirationDate)
            SELECT @newQpId, amount, paymentMethod, reference, [date], creditCardId, cardNumber, authorizationCode, voucher, expirationDate
            FROM dbo.[QuotationProductPayment]
            WHERE quotationProductId = @origQpId;

            FETCH NEXT FROM qp_cursor INTO @origQpId;
        END;

        CLOSE qp_cursor;
        DEALLOCATE qp_cursor;

        COMMIT TRANSACTION;

        SET @p_mensaje_resultado = CONCAT(N'SUCCESS: Cotización duplicada correctamente con ID ', @p_new_quotation_id);
        SELECT @p_new_quotation_id AS p_new_quotation_id, @p_mensaje_resultado AS p_mensaje_resultado, @internalNumber AS internalNumber;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        SET @p_new_quotation_id = 0;
        SET @p_mensaje_resultado = CONCAT(N'ERROR: ', ERROR_MESSAGE());
        SELECT 0 AS p_new_quotation_id, @p_mensaje_resultado AS p_mensaje_resultado, NULL AS internalNumber;
    END CATCH;
END;
GO

-- 2.40. spCotizacionEliminar
IF OBJECT_ID('dbo.spCotizacionEliminar', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spCotizacionEliminar;
GO

CREATE PROCEDURE dbo.spCotizacionEliminar
    @p_id INT,
    @p_acting_user_id INT = NULL,
    @p_mensaje_resultado NVARCHAR(MAX) = NULL OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    IF @p_acting_user_id IS NULL OR @p_acting_user_id <= 0 OR NOT EXISTS (SELECT 1 FROM dbo.[User] WHERE id = @p_acting_user_id)
    BEGIN
        SET @p_mensaje_resultado = N'ERROR: No se pudo identificar el usuario que ejecuta la eliminación. Por favor inicie sesión nuevamente.';
        SELECT @p_mensaje_resultado AS p_mensaje_resultado;
        RETURN;
    END;

    -- REGLA 1 KOREX: CONSERVACIÓN PERMANENTE DE COTIZACIONES
    -- Una cotización generada y guardada nunca podrá eliminarse físicamente de la base de datos.
    SET @p_mensaje_resultado = N'ERROR: Operación no permitida. Las cotizaciones generadas y guardadas en Korex nunca pueden eliminarse físicamente de la base de datos. Utilice la función de Anulación.';
    SELECT @p_mensaje_resultado AS p_mensaje_resultado;
    RETURN;
END;
GO

-- 2.40.1. spCotizacionAnular
IF OBJECT_ID('dbo.spCotizacionAnular', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spCotizacionAnular;
GO

CREATE PROCEDURE dbo.spCotizacionAnular
    @p_quotation_id INT,
    @p_motivo NVARCHAR(MAX),
    @p_acting_user_id INT = NULL,
    @p_mensaje_resultado NVARCHAR(MAX) = NULL OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    BEGIN TRY
        IF @p_acting_user_id IS NULL OR @p_acting_user_id <= 0 OR NOT EXISTS (SELECT 1 FROM dbo.[User] WHERE id = @p_acting_user_id)
        BEGIN
            SET @p_mensaje_resultado = N'ERROR: No se pudo identificar el usuario que ejecuta la anulación. Por favor inicie sesión nuevamente.';
            SELECT @p_mensaje_resultado AS p_mensaje_resultado;
            RETURN;
        END;

        IF @p_motivo IS NULL OR LTRIM(RTRIM(@p_motivo)) = ''
        BEGIN
            SET @p_mensaje_resultado = N'ERROR: Debe proporcionar obligatoriamente un motivo de anulación.';
            SELECT @p_mensaje_resultado AS p_mensaje_resultado;
            RETURN;
        END;

        IF LEN(LTRIM(RTRIM(@p_motivo))) < 5
        BEGIN
            SET @p_mensaje_resultado = N'ERROR: El motivo de anulación debe contener al menos 5 caracteres descriptivos.';
            SELECT @p_mensaje_resultado AS p_mensaje_resultado;
            RETURN;
        END;

        IF NOT EXISTS (SELECT 1 FROM dbo.[Quotation] WHERE id = @p_quotation_id)
        BEGIN
            SET @p_mensaje_resultado = CONCAT(N'ERROR: Cotización no encontrada con ID ', @p_quotation_id);
            SELECT @p_mensaje_resultado AS p_mensaje_resultado;
            RETURN;
        END;

        DECLARE @currentState NVARCHAR(50), @internalNumber NVARCHAR(100), @zeusInvoice NVARCHAR(100);
        SELECT @currentState = [state], @internalNumber = internalNumber, @zeusInvoice = zeusInvoiceNumber
        FROM dbo.[Quotation]
        WHERE id = @p_quotation_id;

        IF UPPER(LTRIM(RTRIM(ISNULL(@currentState, '')))) = 'ANULADA'
        BEGIN
            SET @p_mensaje_resultado = CONCAT(N'ERROR: La cotización ', @internalNumber, N' ya se encuentra en estado Anulada.');
            SELECT @p_mensaje_resultado AS p_mensaje_resultado;
            RETURN;
        END;

        IF @zeusInvoice IS NOT NULL AND LTRIM(RTRIM(@zeusInvoice)) <> ''
        BEGIN
            SET @p_mensaje_resultado = CONCAT(N'ERROR: No se puede anular la cotización ', @internalNumber, N' porque tiene factura emitida en Zeus ERP (', @zeusInvoice, N'). Debe tramitar la anulación de la factura primero.');
            SELECT @p_mensaje_resultado AS p_mensaje_resultado;
            RETURN;
        END;

        IF UPPER(LTRIM(RTRIM(ISNULL(@currentState, '')))) IN ('FACTURADO', 'FACTURADA')
        BEGIN
            SET @p_mensaje_resultado = CONCAT(N'ERROR: No se puede anular la cotización ', @internalNumber, N' porque se encuentra en estado Facturado. Debe tramitar primero la anulación de la factura correspondiente.');
            SELECT @p_mensaje_resultado AS p_mensaje_resultado;
            RETURN;
        END;

        BEGIN TRANSACTION;

        UPDATE dbo.[Quotation]
        SET [state] = N'Anulada',
            [stateDescription] = LTRIM(RTRIM(@p_motivo)),
            [stateUpdatedAt] = GETDATE()
        WHERE id = @p_quotation_id;

        INSERT INTO dbo.[QuotationStateHistory] (quotationId, [state], previousState, reason, [description], createdAt, userId)
        VALUES (@p_quotation_id, N'Anulada', ISNULL(@currentState, N'Nuevo'), LTRIM(RTRIM(@p_motivo)), CONCAT(N'ANULACIÓN: ', LTRIM(RTRIM(@p_motivo))), GETDATE(), @p_acting_user_id);

        COMMIT TRANSACTION;

        SET @p_mensaje_resultado = CONCAT(N'SUCCESS: Cotización ', @internalNumber, N' anulada correctamente.');
        SELECT @p_mensaje_resultado AS p_mensaje_resultado;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        SET @p_mensaje_resultado = CONCAT(N'ERROR: ', ERROR_MESSAGE());
        SELECT @p_mensaje_resultado AS p_mensaje_resultado;
    END CATCH;
END;
GO

-- 2.41. spCotizacionActualizarEstadoManual
IF OBJECT_ID('dbo.spCotizacionActualizarEstadoManual', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spCotizacionActualizarEstadoManual;
GO

CREATE PROCEDURE dbo.spCotizacionActualizarEstadoManual
    @p_id INT,
    @p_state NVARCHAR(50),
    @p_description NVARCHAR(MAX) = NULL,
    @p_acting_user_id INT = NULL,
    @p_mensaje_resultado NVARCHAR(MAX) = NULL OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        IF @p_acting_user_id IS NULL OR @p_acting_user_id <= 0 OR NOT EXISTS (SELECT 1 FROM dbo.[User] WHERE id = @p_acting_user_id)
        BEGIN
            SET @p_mensaje_resultado = N'ERROR: No se pudo identificar el usuario que ejecuta el cambio de estado. Por favor inicie sesión nuevamente.';
            SELECT @p_mensaje_resultado AS p_mensaje_resultado;
            RETURN;
        END;

        IF NOT EXISTS (SELECT 1 FROM dbo.[Quotation] WHERE id = @p_id)
        BEGIN
            SET @p_mensaje_resultado = CONCAT(N'ERROR: Cotización ', @p_id, N' no existe.');
            SELECT @p_mensaje_resultado AS p_mensaje_resultado;
            RETURN;
        END;

        DECLARE @currentState NVARCHAR(50) = (SELECT [state] FROM dbo.[Quotation] WHERE id = @p_id);

        UPDATE dbo.[Quotation]
        SET [state] = @p_state,
            [stateDescription] = ISNULL(@p_description, [stateDescription]),
            [stateUpdatedAt] = GETDATE()
        WHERE id = @p_id;

        INSERT INTO dbo.[QuotationStateHistory] (quotationId, [state], previousState, reason, [description], createdAt, userId)
        VALUES (@p_id, @p_state, ISNULL(@currentState, N'Nuevo'), @p_description, ISNULL(@p_description, CONCAT(N'Cambio de estado a ', @p_state)), GETDATE(), @p_acting_user_id);

        SET @p_mensaje_resultado = CONCAT(N'SUCCESS: Estado de cotización #', @p_id, N' actualizado a ', @p_state);
        SELECT @p_mensaje_resultado AS p_mensaje_resultado;
    END TRY
    BEGIN CATCH
        SET @p_mensaje_resultado = CONCAT(N'ERROR: ', ERROR_MESSAGE());
        SELECT @p_mensaje_resultado AS p_mensaje_resultado;
    END CATCH;
END;
GO

-- 2.42. spCotizacionActualizarEstado
IF OBJECT_ID('dbo.spCotizacionActualizarEstado', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spCotizacionActualizarEstado;
GO

CREATE PROCEDURE dbo.spCotizacionActualizarEstado
    @p_response NVARCHAR(MAX)
AS
BEGIN
    SET NOCOUNT ON;
    IF ISJSON(@p_response) = 1
    BEGIN
        DECLARE @estadosStr NVARCHAR(MAX);
        DECLARE resp_cur CURSOR LOCAL FAST_FORWARD FOR
        SELECT JSON_VALUE(value, '$.Estados') FROM OPENJSON(@p_response);

        OPEN resp_cur;
        FETCH NEXT FROM resp_cur INTO @estadosStr;

        WHILE @@FETCH_STATUS = 0
        BEGIN
            IF @estadosStr IS NOT NULL AND @estadosStr <> ''
            BEGIN
                DECLARE @item NVARCHAR(255);
                DECLARE item_cur CURSOR LOCAL FAST_FORWARD FOR
                SELECT value FROM STRING_SPLIT(@estadosStr, '|');

                OPEN item_cur;
                FETCH NEXT FROM item_cur INTO @item;

                WHILE @@FETCH_STATUS = 0
                BEGIN
                    IF CHARINDEX(':', @item) > 0
                    BEGIN
                        DECLARE @idStr NVARCHAR(50) = SUBSTRING(@item, 1, CHARINDEX(':', @item) - 1);
                        DECLARE @estado NVARCHAR(50) = SUBSTRING(@item, CHARINDEX(':', @item) + 1, LEN(@item));
                        DECLARE @quotId INT = TRY_CAST(@idStr AS INT);
                        IF @quotId IS NOT NULL
                        BEGIN
                            UPDATE dbo.[Quotation]
                            SET [state] = @estado,
                                [stateUpdatedAt] = GETDATE()
                            WHERE id = @quotId;
                        END;
                    END;
                    FETCH NEXT FROM item_cur INTO @item;
                END;

                CLOSE item_cur;
                DEALLOCATE item_cur;
            END;

            FETCH NEXT FROM resp_cur INTO @estadosStr;
        END;

        CLOSE resp_cur;
        DEALLOCATE resp_cur;
    END;
END;
GO

-- ============================================================================

-- ============================================================================
-- SPs DE GESTIÓN DE BORRADORES Y RECUPERACIÓN DE SESIÓN (SQL SERVER)
-- ============================================================================

-- 2.43. spBorradorGuardar
IF OBJECT_ID('dbo.spBorradorGuardar', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spBorradorGuardar;
GO

CREATE PROCEDURE dbo.spBorradorGuardar
    @p_user_id INT,
    @p_module NVARCHAR(50),
    @p_context_key NVARCHAR(100),
    @p_payload NVARCHAR(MAX),
    @p_base_updated_at DATETIME = NULL,
    @p_mensaje_resultado NVARCHAR(MAX) = NULL OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        IF @p_user_id IS NULL OR @p_user_id <= 0 OR NOT EXISTS (SELECT 1 FROM dbo.[User] WHERE id = @p_user_id)
        BEGIN
            SET @p_mensaje_resultado = N'ERROR: No se pudo identificar el usuario para guardar el borrador.';
            SELECT @p_mensaje_resultado AS p_mensaje_resultado;
            RETURN;
        END;

        DECLARE @cleanModule NVARCHAR(50) = LOWER(LTRIM(RTRIM(ISNULL(@p_module, ''))));
        DECLARE @cleanKey NVARCHAR(100) = LTRIM(RTRIM(ISNULL(@p_context_key, 'new')));

        IF @cleanModule = ''
        BEGIN
            SET @p_mensaje_resultado = N'ERROR: El módulo es obligatorio para guardar el borrador.';
            SELECT @p_mensaje_resultado AS p_mensaje_resultado;
            RETURN;
        END;

        IF @p_payload IS NULL
        BEGIN
            SET @p_mensaje_resultado = N'ERROR: El contenido del borrador es inválido o nulo.';
            SELECT @p_mensaje_resultado AS p_mensaje_resultado;
            RETURN;
        END;

        IF EXISTS (SELECT 1 FROM dbo.[DraftWork] WHERE userId = @p_user_id AND module = @cleanModule AND contextKey = @cleanKey)
        BEGIN
            UPDATE dbo.[DraftWork]
            SET payload = @p_payload,
                version = version + 1,
                baseUpdatedAt = ISNULL(@p_base_updated_at, baseUpdatedAt),
                updatedAt = GETDATE()
            WHERE userId = @p_user_id AND module = @cleanModule AND contextKey = @cleanKey;
        END
        ELSE
        BEGIN
            INSERT INTO dbo.[DraftWork] (userId, module, contextKey, payload, version, baseUpdatedAt, createdAt, updatedAt)
            VALUES (@p_user_id, @cleanModule, @cleanKey, @p_payload, 1, @p_base_updated_at, GETDATE(), GETDATE());
        END;

        SET @p_mensaje_resultado = N'SUCCESS: Borrador guardado correctamente.';
        SELECT @p_mensaje_resultado AS p_mensaje_resultado;
    END TRY
    BEGIN CATCH
        SET @p_mensaje_resultado = CONCAT(N'ERROR: ', ERROR_MESSAGE());
        SELECT @p_mensaje_resultado AS p_mensaje_resultado;
    END CATCH;
END;
GO

-- 2.44. spBorradorDescartar
IF OBJECT_ID('dbo.spBorradorDescartar', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spBorradorDescartar;
GO

CREATE PROCEDURE dbo.spBorradorDescartar
    @p_user_id INT,
    @p_module NVARCHAR(50),
    @p_context_key NVARCHAR(100),
    @p_mensaje_resultado NVARCHAR(MAX) = NULL OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        IF @p_user_id IS NULL OR @p_user_id <= 0
        BEGIN
            SET @p_mensaje_resultado = N'ERROR: Usuario inválido.';
            SELECT @p_mensaje_resultado AS p_mensaje_resultado;
            RETURN;
        END;

        DECLARE @cleanModule NVARCHAR(50) = LOWER(LTRIM(RTRIM(ISNULL(@p_module, ''))));
        DECLARE @cleanKey NVARCHAR(100) = LTRIM(RTRIM(ISNULL(@p_context_key, 'new')));

        DELETE FROM dbo.[DraftWork]
        WHERE userId = @p_user_id AND module = @cleanModule AND contextKey = @cleanKey;

        SET @p_mensaje_resultado = N'SUCCESS: Borrador descartado correctamente.';
        SELECT @p_mensaje_resultado AS p_mensaje_resultado;
    END TRY
    BEGIN CATCH
        SET @p_mensaje_resultado = CONCAT(N'ERROR: ', ERROR_MESSAGE());
        SELECT @p_mensaje_resultado AS p_mensaje_resultado;
    END CATCH;
END;
GO

-- 2.45. spBorradorObtener
IF OBJECT_ID('dbo.spBorradorObtener', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spBorradorObtener;
GO

CREATE PROCEDURE dbo.spBorradorObtener
    @p_user_id INT,
    @p_module NVARCHAR(50),
    @p_context_key NVARCHAR(100)
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @cleanModule NVARCHAR(50) = LOWER(LTRIM(RTRIM(ISNULL(@p_module, ''))));
    DECLARE @cleanKey NVARCHAR(100) = LTRIM(RTRIM(ISNULL(@p_context_key, 'new')));

    SELECT id, userId, module, contextKey, payload, version, baseUpdatedAt, createdAt, updatedAt
    FROM dbo.[DraftWork]
    WHERE userId = @p_user_id AND module = @cleanModule AND contextKey = @cleanKey;
END;
GO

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

IF OBJECT_ID('dbo.spComisionLiquidar', 'P') IS NOT NULL DROP PROCEDURE dbo.spComisionLiquidar;
GO
CREATE PROCEDURE dbo.spComisionLiquidar
    @p_user_id INT,
    @p_source_system NVARCHAR(20),
    @p_seller_id INT = NULL,
    @p_seller_code NVARCHAR(50) = NULL,
    @p_seller_name NVARCHAR(200) = 'VENDEDOR',
    @p_period_type NVARCHAR(30) = 'MENSUAL',
    @p_period_start DATETIME,
    @p_period_end DATETIME,
    @p_period_label NVARCHAR(150),
    @p_operation_ids_csv NVARCHAR(MAX),
    @p_is_zero BIT = 0,
    @p_zero_reason NVARCHAR(MAX) = NULL,
    @p_observations NVARCHAR(MAX) = NULL,
    @p_parent_liquidation_id INT = NULL,
    @p_liquidation_id INT = NULL OUTPUT,
    @p_liquidation_number NVARCHAR(100) = NULL OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    IF @p_user_id IS NULL OR @p_user_id <= 0
    BEGIN
        RAISERROR('AUDITORÍA ESTRICTA: Se requiere un usuario autenticado válido para liquidar comisiones.', 16, 1);
        RETURN;
    END;

    IF @p_is_zero = 1 AND (@p_zero_reason IS NULL OR LEN(LTRIM(RTRIM(@p_zero_reason))) < 5)
    BEGIN
        RAISERROR('VALIDACIÓN: La liquidación en cero requiere un motivo obligatorio (mínimo 5 caracteres).', 16, 1);
        RETURN;
    END;

    DECLARE @op_ids TABLE (id INT);
    INSERT INTO @op_ids (id)
    SELECT DISTINCT TRY_CAST(LTRIM(RTRIM(value)) AS INT)
    FROM STRING_SPLIT(@p_operation_ids_csv, ',')
    WHERE TRY_CAST(LTRIM(RTRIM(value)) AS INT) IS NOT NULL;

    IF NOT EXISTS (SELECT 1 FROM @op_ids)
    BEGIN
        RAISERROR('VALIDACIÓN: Debe seleccionar al menos una operación para liquidar.', 16, 1);
        RETURN;
    END;

    DECLARE @global_policy NVARCHAR(30) = 'ONLY_PAID';
    SELECT TOP 1 @global_policy = ISNULL(value, 'ONLY_PAID') FROM dbo.[SystemParameter] WHERE code = 'ComisionesPoliticaCartera';

    BEGIN TRANSACTION;

    IF EXISTS (
        SELECT 1 FROM dbo.[CommissionOperation] op
        INNER JOIN @op_ids ids ON op.id = ids.id
        WHERE op.liquidationStatus IN ('LIQUIDADA_VALOR', 'LIQUIDADA_CERO')
    )
    BEGIN
        ROLLBACK TRANSACTION;
        RAISERROR('BLOQUEO DE DUPLICIDAD: Una o más operaciones seleccionadas ya fueron liquidadas. Debe reversar la liquidación original antes de volver a liquidar.', 16, 1);
        RETURN;
    END;

    IF @p_is_zero = 0 AND EXISTS (
        SELECT 1 FROM dbo.[CommissionOperation] op
        INNER JOIN @op_ids ids ON op.id = ids.id
        LEFT JOIN dbo.[CommissionRule] cr ON cr.id = op.appliedRuleId
        WHERE ISNULL(cr.liquidationPolicy, @global_policy) = 'ONLY_PAID'
          AND op.portfolioStatus <> 'PAGADA'
    )
    BEGIN
        ROLLBACK TRANSACTION;
        RAISERROR('POLÍTICA DE CARTERA: Existen facturas En Cartera cuya regla vigente exige pago total antes de liquidar.', 16, 1);
        RETURN;
    END;

    DECLARE @total_fare FLOAT = 0, @total_comm FLOAT = 0, @seq INT = 1;
    SELECT
        @total_fare = ISNULL(SUM(ISNULL(op.fareAmount, 0)), 0),
        @total_comm = CASE WHEN @p_is_zero = 1 THEN 0 ELSE ISNULL(SUM(ISNULL(op.commissionAmount, 0)), 0) END
    FROM dbo.[CommissionOperation] op
    INNER JOIN @op_ids ids ON op.id = ids.id;

    SELECT @seq = ISNULL(MAX(id), 0) + 1 FROM dbo.[CommissionLiquidation];
    SET @p_liquidation_number = 'LIQ-' + FORMAT(GETDATE(), 'yyyyMMdd') + '-' + RIGHT('00000' + CAST(@seq AS VARCHAR(10)), 5);

    INSERT INTO dbo.[CommissionLiquidation] (
        liquidationNumber, sourceSystem, sellerId, sellerCode, sellerName,
        periodType, periodStart, periodEnd, periodLabel,
        status, isZeroLiquidation, zeroReason, observations,
        totalFare, totalCommission, totalPaid, pendingPayment, paymentStatus,
        parentLiquidationId, createdBy, createdAt, updatedAt
    ) VALUES (
        @p_liquidation_number, ISNULL(@p_source_system, 'ZEUS'), @p_seller_id, @p_seller_code, ISNULL(@p_seller_name, 'VENDEDOR'),
        ISNULL(@p_period_type, 'MENSUAL'), @p_period_start, @p_period_end, @p_period_label,
        'ACTIVA', @p_is_zero, @p_zero_reason, @p_observations,
        @total_fare, @total_comm, 0, @total_comm,
        CASE WHEN @p_is_zero = 1 OR @total_comm <= 0 THEN 'NO_APLICA' ELSE 'PENDIENTE' END,
        @p_parent_liquidation_id, @p_user_id, GETDATE(), GETDATE()
    );

    SET @p_liquidation_id = SCOPE_IDENTITY();

    INSERT INTO dbo.[CommissionLiquidationDetail] (
        liquidationId, operationId, invoiceNumber, ticketOrService, sellerCode,
        providerName, serviceCategory, fareAmount, appliedRuleId, appliedPercent, commissionAmount, createdAt
    )
    SELECT
        @p_liquidation_id, op.id, op.invoiceNumber, op.ticketOrService, op.sellerCode,
        op.providerName, op.serviceCategory, ISNULL(op.fareAmount, 0), op.appliedRuleId,
        CASE WHEN @p_is_zero = 1 THEN 0 ELSE ISNULL(op.appliedPercent, 0) END,
        CASE WHEN @p_is_zero = 1 THEN 0 ELSE ISNULL(op.commissionAmount, 0) END,
        GETDATE()
    FROM dbo.[CommissionOperation] op
    INNER JOIN @op_ids ids ON op.id = ids.id;

    UPDATE op
    SET liquidationStatus = CASE WHEN @p_is_zero = 1 THEN 'LIQUIDADA_CERO' ELSE 'LIQUIDADA_VALOR' END,
        liquidationPeriod = @p_period_label,
        paymentStatus = CASE WHEN @p_is_zero = 1 OR ISNULL(op.commissionAmount, 0) <= 0 THEN 'NO_APLICA' ELSE 'PENDIENTE' END,
        updatedAt = GETDATE()
    FROM dbo.[CommissionOperation] op
    INNER JOIN @op_ids ids ON op.id = ids.id;

    INSERT INTO dbo.[CommissionAuditLog] (userId, operation, entityType, entityId, newValues, reason, createdAt)
    VALUES (
        @p_user_id,
        CASE WHEN @p_is_zero = 1 THEN 'LIQUIDACION_CERO' ELSE 'LIQUIDACION_VALOR' END,
        'CommissionLiquidation',
        @p_liquidation_number,
        CONCAT('{"liquidationId":', @p_liquidation_id, ',"totalCommission":', @total_comm, '}'),
        @p_zero_reason,
        GETDATE()
    );

    COMMIT TRANSACTION;
    SELECT @p_liquidation_id AS liquidationId, @p_liquidation_number AS liquidationNumber, @total_comm AS totalCommission;
END;
GO

IF OBJECT_ID('dbo.spComisionReversar', 'P') IS NOT NULL DROP PROCEDURE dbo.spComisionReversar;
GO
CREATE PROCEDURE dbo.spComisionReversar
    @p_user_id INT,
    @p_authorized_by INT,
    @p_liquidation_id INT,
    @p_reason NVARCHAR(MAX),
    @p_reversal_id INT = NULL OUTPUT,
    @p_reversal_number NVARCHAR(100) = NULL OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    IF @p_user_id IS NULL OR @p_user_id <= 0 OR @p_authorized_by IS NULL OR @p_authorized_by <= 0
    BEGIN
        RAISERROR('AUDITORÍA ESTRICTA: Se requiere usuario ejecutor y autorizador válidos.', 16, 1);
        RETURN;
    END;

    IF @p_reason IS NULL OR LEN(LTRIM(RTRIM(@p_reason))) < 5
    BEGIN
        RAISERROR('VALIDACIÓN: El motivo de reversión es obligatorio (mínimo 5 caracteres).', 16, 1);
        RETURN;
    END;

    BEGIN TRANSACTION;
    DECLARE @status NVARCHAR(30), @liqNum NVARCHAR(100), @totalPaid FLOAT;
    SELECT @status = status, @liqNum = liquidationNumber, @totalPaid = ISNULL(totalPaid, 0)
    FROM dbo.[CommissionLiquidation] WITH (UPDLOCK)
    WHERE id = @p_liquidation_id;

    IF @liqNum IS NULL
    BEGIN
        ROLLBACK TRANSACTION;
        RAISERROR('ERROR: Liquidación no encontrada.', 16, 1);
        RETURN;
    END;

    IF @status <> 'ACTIVA'
    BEGIN
        ROLLBACK TRANSACTION;
        RAISERROR('ERROR: La liquidación no está ACTIVA.', 16, 1);
        RETURN;
    END;

    IF @totalPaid > 0
    BEGIN
        ROLLBACK TRANSACTION;
        RAISERROR('BLOQUEO: La liquidación tiene pagos registrados y no puede reversarse.', 16, 1);
        RETURN;
    END;

    DECLARE @seq INT = 1;
    SELECT @seq = ISNULL(MAX(id), 0) + 1 FROM dbo.[CommissionReversal];
    SET @p_reversal_number = 'REV-' + FORMAT(GETDATE(), 'yyyyMMdd') + '-' + RIGHT('00000' + CAST(@seq AS VARCHAR(10)), 5);

    INSERT INTO dbo.[CommissionReversal] (reversalNumber, liquidationId, reason, authorizedBy, createdBy, createdAt)
    VALUES (@p_reversal_number, @p_liquidation_id, @p_reason, @p_authorized_by, @p_user_id, GETDATE());
    SET @p_reversal_id = SCOPE_IDENTITY();

    UPDATE dbo.[CommissionLiquidation]
    SET status = 'REVERSADA', reversalId = @p_reversal_id, updatedAt = GETDATE()
    WHERE id = @p_liquidation_id;

    UPDATE op
    SET liquidationStatus = 'REVERSADA', paymentStatus = 'NO_APLICA', updatedAt = GETDATE()
    FROM dbo.[CommissionOperation] op
    INNER JOIN dbo.[CommissionLiquidationDetail] det ON det.operationId = op.id
    WHERE det.liquidationId = @p_liquidation_id;

    INSERT INTO dbo.[CommissionAuditLog] (userId, operation, entityType, entityId, newValues, reason, createdAt)
    VALUES (@p_user_id, 'REVERSION_LIQUIDACION', 'CommissionLiquidation', @liqNum, CONCAT('{"reversalNumber":"', @p_reversal_number, '"}'), @p_reason, GETDATE());

    COMMIT TRANSACTION;
    SELECT @p_reversal_id AS reversalId, @p_reversal_number AS reversalNumber;
END;
GO

IF OBJECT_ID('dbo.spComisionPagoRegistrar', 'P') IS NOT NULL DROP PROCEDURE dbo.spComisionPagoRegistrar;
GO
CREATE PROCEDURE dbo.spComisionPagoRegistrar
    @p_user_id INT,
    @p_liquidation_id INT,
    @p_payment_date DATETIME = NULL,
    @p_amount FLOAT,
    @p_payment_method NVARCHAR(100) = 'TRANSFERENCIA',
    @p_reference NVARCHAR(150) = NULL,
    @p_notes NVARCHAR(MAX) = NULL,
    @p_is_adjustment BIT = 0,
    @p_payment_id INT = NULL OUTPUT,
    @p_payment_number NVARCHAR(100) = NULL OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    IF @p_user_id IS NULL OR @p_user_id <= 0
    BEGIN
        RAISERROR('AUDITORÍA ESTRICTA: Se requiere un usuario autenticado válido.', 16, 1);
        RETURN;
    END;

    IF @p_amount IS NULL OR @p_amount <= 0
    BEGIN
        RAISERROR('VALIDACIÓN: El valor del pago debe ser mayor a cero.', 16, 1);
        RETURN;
    END;

    BEGIN TRANSACTION;
    DECLARE @status NVARCHAR(30), @isZero BIT, @sellerId INT, @sellerCode NVARCHAR(50), @totalComm FLOAT, @totalPaid FLOAT, @pending FLOAT;
    SELECT @status = status, @isZero = isZeroLiquidation, @sellerId = sellerId, @sellerCode = sellerCode,
           @totalComm = ISNULL(totalCommission, 0), @totalPaid = ISNULL(totalPaid, 0), @pending = ISNULL(pendingPayment, 0)
    FROM dbo.[CommissionLiquidation] WITH (UPDLOCK)
    WHERE id = @p_liquidation_id;

    IF @status IS NULL BEGIN ROLLBACK TRANSACTION; RAISERROR('ERROR: Liquidación no encontrada.', 16, 1); RETURN; END;
    IF @status <> 'ACTIVA' BEGIN ROLLBACK TRANSACTION; RAISERROR('ERROR: La liquidación no está ACTIVA.', 16, 1); RETURN; END;
    IF @isZero = 1 BEGIN ROLLBACK TRANSACTION; RAISERROR('ERROR: Una liquidación en cero no admite pagos.', 16, 1); RETURN; END;
    IF @p_is_adjustment = 0 AND @p_amount > (@pending + 0.01)
    BEGIN
        ROLLBACK TRANSACTION;
        RAISERROR('SOBREPAGO BLOQUEADO: El valor del pago supera el saldo pendiente.', 16, 1);
        RETURN;
    END;

    DECLARE @seq INT = 1;
    SELECT @seq = ISNULL(MAX(id), 0) + 1 FROM dbo.[CommissionPayment];
    SET @p_payment_number = 'PAY-' + FORMAT(GETDATE(), 'yyyyMMdd') + '-' + RIGHT('00000' + CAST(@seq AS VARCHAR(10)), 5);

    INSERT INTO dbo.[CommissionPayment] (
        paymentNumber, liquidationId, sellerId, sellerCode, paymentDate,
        amount, paymentMethod, reference, notes, isAdjustment, createdBy, createdAt
    ) VALUES (
        @p_payment_number, @p_liquidation_id, @sellerId, @sellerCode, ISNULL(@p_payment_date, GETDATE()),
        @p_amount, ISNULL(@p_payment_method, 'TRANSFERENCIA'), @p_reference, @p_notes, @p_is_adjustment, @p_user_id, GETDATE()
    );
    SET @p_payment_id = SCOPE_IDENTITY();

    DECLARE @newPaid FLOAT = @totalPaid + @p_amount;
    DECLARE @newPending FLOAT = CASE WHEN (@totalComm - @newPaid) < 0 THEN 0 ELSE (@totalComm - @newPaid) END;
    DECLARE @newStatus NVARCHAR(30) = CASE WHEN @newPending <= 0.01 THEN 'PAGADA' ELSE 'PAGO_PARCIAL' END;

    UPDATE dbo.[CommissionLiquidation]
    SET totalPaid = @newPaid, pendingPayment = @newPending, paymentStatus = @newStatus, updatedAt = GETDATE()
    WHERE id = @p_liquidation_id;

    UPDATE op
    SET paymentStatus = @newStatus, updatedAt = GETDATE()
    FROM dbo.[CommissionOperation] op
    INNER JOIN dbo.[CommissionLiquidationDetail] det ON det.operationId = op.id
    WHERE det.liquidationId = @p_liquidation_id;

    INSERT INTO dbo.[CommissionAuditLog] (userId, operation, entityType, entityId, newValues, reason, createdAt)
    VALUES (@p_user_id, 'PAGO_COMISION', 'CommissionPayment', @p_payment_number, CONCAT('{"amount":', @p_amount, ',"newPending":', @newPending, '}'), @p_notes, GETDATE());

    COMMIT TRANSACTION;
    SELECT @p_payment_id AS paymentId, @p_payment_number AS paymentNumber, @newPending AS pendingPayment, @newStatus AS paymentStatus;
END;
GO

IF OBJECT_ID('dbo.spComisionAjustar', 'P') IS NOT NULL DROP PROCEDURE dbo.spComisionAjustar;
GO
CREATE PROCEDURE dbo.spComisionAjustar
    @p_user_id INT,
    @p_liquidation_detail_id INT,
    @p_new_percent FLOAT,
    @p_new_amount FLOAT,
    @p_reason NVARCHAR(MAX)
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    IF @p_user_id IS NULL OR @p_user_id <= 0 BEGIN RAISERROR('AUDITORÍA ESTRICTA: Usuario inválido.', 16, 1); RETURN; END;
    IF @p_reason IS NULL OR LEN(LTRIM(RTRIM(@p_reason))) < 5 BEGIN RAISERROR('VALIDACIÓN: Motivo obligatorio.', 16, 1); RETURN; END;

    BEGIN TRANSACTION;
    DECLARE @liqId INT, @opId INT, @oldPct FLOAT, @oldAmt FLOAT, @status NVARCHAR(30), @paid FLOAT;
    SELECT @liqId = liquidationId, @opId = operationId, @oldPct = appliedPercent, @oldAmt = commissionAmount
    FROM dbo.[CommissionLiquidationDetail] WITH (UPDLOCK)
    WHERE id = @p_liquidation_detail_id;

    IF @liqId IS NULL BEGIN ROLLBACK TRANSACTION; RAISERROR('ERROR: Detalle no encontrado.', 16, 1); RETURN; END;

    SELECT @status = status, @paid = ISNULL(totalPaid, 0) FROM dbo.[CommissionLiquidation] WITH (UPDLOCK) WHERE id = @liqId;
    IF @status <> 'ACTIVA' OR @paid > 0
    BEGIN
        ROLLBACK TRANSACTION;
        RAISERROR('BLOQUEO: La liquidación no admite ajustes directos porque está reversada o tiene pagos.', 16, 1);
        RETURN;
    END;

    INSERT INTO dbo.[CommissionLiquidationAdjustment] (liquidationId, liquidationDetailId, previousPercent, newPercent, previousAmount, newAmount, reason, userId, createdAt)
    VALUES (@liqId, @p_liquidation_detail_id, @oldPct, @p_new_percent, @oldAmt, @p_new_amount, @p_reason, @p_user_id, GETDATE());

    UPDATE dbo.[CommissionLiquidationDetail]
    SET originalPercent = ISNULL(originalPercent, appliedPercent),
        originalAmount = ISNULL(originalAmount, commissionAmount),
        appliedPercent = @p_new_percent,
        commissionAmount = @p_new_amount,
        adjustmentReason = @p_reason,
        adjustedBy = @p_user_id,
        adjustedAt = GETDATE()
    WHERE id = @p_liquidation_detail_id;

    UPDATE dbo.[CommissionOperation]
    SET appliedPercent = @p_new_percent, commissionAmount = @p_new_amount, updatedAt = GETDATE()
    WHERE id = @opId;

    DECLARE @newTotal FLOAT;
    SELECT @newTotal = ISNULL(SUM(commissionAmount), 0) FROM dbo.[CommissionLiquidationDetail] WHERE liquidationId = @liqId;

    UPDATE dbo.[CommissionLiquidation]
    SET totalCommission = @newTotal,
        pendingPayment = CASE WHEN (@newTotal - ISNULL(totalPaid, 0)) < 0 THEN 0 ELSE (@newTotal - ISNULL(totalPaid, 0)) END,
        isZeroLiquidation = CASE WHEN @newTotal <= 0 THEN 1 ELSE 0 END,
        updatedAt = GETDATE()
    WHERE id = @liqId;

    INSERT INTO dbo.[CommissionAuditLog] (userId, operation, entityType, entityId, newValues, reason, createdAt)
    VALUES (@p_user_id, 'AJUSTE_LIQUIDACION', 'CommissionLiquidationDetail', CAST(@p_liquidation_detail_id AS NVARCHAR(50)), CONCAT('{"newAmount":', @p_new_amount, '}'), @p_reason, GETDATE());

    COMMIT TRANSACTION;
END;
GO




-- ==========================================
-- Procedimiento Standalone: ContabilidadFacturas.sql
-- ==========================================

-- KOREX: comprobantes de venta. Sin cambios en bases externas.
IF OBJECT_ID('dbo.AccountingSetup','U') IS NULL
 CREATE TABLE dbo.AccountingSetup (id int PRIMARY KEY CHECK (id=1), settings nvarchar(max) NOT NULL, revision int NOT NULL DEFAULT 1);
IF NOT EXISTS (SELECT 1 FROM dbo.AccountingSetup WHERE id=1)
 INSERT INTO dbo.AccountingSetup(id,settings) VALUES(1,N'{"mode":"off"}');
IF OBJECT_ID('dbo.InvoicePosting','U') IS NULL
 CREATE TABLE dbo.InvoicePosting (
   invoiceId int NOT NULL, kind varchar(12) NOT NULL DEFAULT 'SALE',
   phase varchar(20) NOT NULL DEFAULT 'PENDING', revision int NOT NULL DEFAULT 1,
   settings nvarchar(max) NOT NULL, corrections nvarchar(max), payload nvarchar(max), receipt nvarchar(max),
   remoteKey varchar(64), note nvarchar(max), updatedAt datetime2 NOT NULL DEFAULT SYSUTCDATETIME(),
   PRIMARY KEY (invoiceId,kind)
 );
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID('dbo.InvoicePosting') AND name='UX_PostingReceipt')
 CREATE UNIQUE INDEX UX_PostingReceipt ON dbo.InvoicePosting(remoteKey) WHERE remoteKey IS NOT NULL;
IF OBJECT_ID('dbo.PostingEvent','U') IS NULL
 CREATE TABLE dbo.PostingEvent (
   id bigint IDENTITY PRIMARY KEY, invoiceId int, kind varchar(12), userId int,
   phase varchar(20) NOT NULL, detail nvarchar(max), createdAt datetime2 NOT NULL DEFAULT SYSUTCDATETIME()
 );
GO
CREATE OR ALTER TRIGGER dbo.queueInvoicePosting ON dbo.Invoices AFTER INSERT AS
BEGIN
 SET NOCOUNT ON;
 INSERT INTO dbo.InvoicePosting(invoiceId,settings)
 SELECT i.id,c.settings FROM inserted i CROSS JOIN dbo.AccountingSetup c
 WHERE c.id=1 AND ISNULL(i.isExcelImport,0)=0 AND JSON_VALUE(c.settings,'$.mode') IN ('review','auto');
END;
GO

GO


-- ==========================================
-- Procedimiento Standalone: ReservasFacturacion.sql
-- ==========================================

-- Reservas GDS para facturación
IF OBJECT_ID(N'dbo.BookingGDS', N'U') IS NULL
BEGIN
CREATE TABLE dbo.[BookingGDS] (
    [id] INT IDENTITY PRIMARY KEY,
    [code] NVARCHAR(25) NOT NULL UNIQUE,
    [type] NVARCHAR(25) NOT NULL,
    [blanch] NVARCHAR(25) NOT NULL,
    [implant] NVARCHAR(25) NULL,
    [external] BIT NOT NULL DEFAULT 0,
    [gds] INT NULL,
    [date] DATETIME2 NULL DEFAULT SYSUTCDATETIME(),
    [currency] NVARCHAR(MAX) NOT NULL,
    [exchangeRate] FLOAT NOT NULL,
    [tiquetPrinter] NVARCHAR(25) NOT NULL,
    [seller] NVARCHAR(25) NOT NULL,
    [client] NVARCHAR(25) NOT NULL,
    [booking] NVARCHAR(MAX) NULL,
    [typetransaction] NVARCHAR(25) NULL,
    [iata] NVARCHAR(25) NULL,
    [description] NVARCHAR(MAX) NULL,
    [observation] NVARCHAR(MAX) NULL,
    [state] NVARCHAR(25) NULL
);
END;
GO
IF OBJECT_ID(N'dbo.BookingProductGDS', N'U') IS NULL
BEGIN
CREATE TABLE dbo.[BookingProductGDS] (
    [id] INT IDENTITY PRIMARY KEY,
    [bookingId] INT NOT NULL,
    [code] NVARCHAR(25) NOT NULL,
    [type] NVARCHAR(25) NULL,
    [service] NVARCHAR(MAX) NULL,
    [description] NVARCHAR(MAX) NULL,
    [prestadoracode] NVARCHAR(25) NULL,
    [prestadorainitials] NVARCHAR(25) NULL,
    [prestadoradist] NVARCHAR(25) NULL,
    [provider] NVARCHAR(25) NULL,
    [quantity] INT NOT NULL,
    [price] FLOAT NOT NULL,
    [cost] FLOAT NULL DEFAULT 0,
    [checkInDate] DATETIME2 NULL,
    [checkOutDate] DATETIME2 NULL,
    [nights] INT NULL,
    [paxAdults] INT NULL,
    [paxChildren] INT NULL,
    [serviceType] NVARCHAR(MAX) NULL,
    [billingConcept] NVARCHAR(MAX) NULL,
    [destination] NVARCHAR(MAX) NULL,
    [reservationCode] NVARCHAR(MAX) NULL,
    [sellerCom] FLOAT NULL,
    [ticketPrinterCom] FLOAT NULL,
    [inNationality] INT NULL DEFAULT 1,
    [state] NVARCHAR(25) NULL DEFAULT 'NUEVO',
    [conjunction] INT NULL DEFAULT 0,
    [revised] NVARCHAR(25) NULL,
    [typeproduct] NVARCHAR(25) NULL,
    [consecutive] NVARCHAR(25) NULL,
    [penalty] NVARCHAR(25) NULL,
    [invoiceId] INT NULL,
    FOREIGN KEY ([bookingId]) REFERENCES dbo.[BookingGDS](id)
);
CREATE INDEX IX_BookingProductGDS_parent ON dbo.[BookingProductGDS] ([bookingId]);
END;
GO
IF OBJECT_ID(N'dbo.BookingProductFEEGDS', N'U') IS NULL
BEGIN
CREATE TABLE dbo.[BookingProductFEEGDS] (
    [id] INT IDENTITY PRIMARY KEY,
    [bookingProductId] INT NOT NULL,
    [code] NVARCHAR(MAX) NOT NULL,
    [name] NVARCHAR(MAX) NOT NULL,
    [type] NVARCHAR(MAX) NOT NULL,
    [description] NVARCHAR(MAX) NOT NULL,
    [billigconcept] NVARCHAR(MAX) NOT NULL,
    [servicetype] NVARCHAR(MAX) NOT NULL,
    [amount] FLOAT NOT NULL,
    [tax] FLOAT NOT NULL,
    [other] FLOAT NOT NULL,
    [total] FLOAT NOT NULL,
    FOREIGN KEY ([bookingProductId]) REFERENCES dbo.[BookingProductGDS](id)
);
CREATE INDEX IX_BookingProductFEEGDS_parent ON dbo.[BookingProductFEEGDS] ([bookingProductId]);
END;
GO
IF OBJECT_ID(N'dbo.BookingProductItineraryGDS', N'U') IS NULL
BEGIN
CREATE TABLE dbo.[BookingProductItineraryGDS] (
    [id] INT IDENTITY PRIMARY KEY,
    [bookingProductId] INT NOT NULL,
    [orden] INT NULL,
    [origin] NVARCHAR(MAX) NOT NULL,
    [destination] NVARCHAR(MAX) NOT NULL,
    [class] NVARCHAR(MAX) NOT NULL,
    [checkInDate] DATETIME2 NULL,
    [checkOutDate] DATETIME2 NULL,
    [terminal] NVARCHAR(MAX) NOT NULL,
    [prestadoraCode] NVARCHAR(MAX) NOT NULL,
    [farebasis] NVARCHAR(MAX) NOT NULL,
    [Numflight] NVARCHAR(25) NULL,
    [Typeflight] NVARCHAR(1) NULL,
    [amount] FLOAT NOT NULL,
    FOREIGN KEY ([bookingProductId]) REFERENCES dbo.[BookingProductGDS](id)
);
CREATE INDEX IX_BookingProductItineraryGDS_parent ON dbo.[BookingProductItineraryGDS] ([bookingProductId]);
END;
GO
IF OBJECT_ID(N'dbo.BookingProductPassangerGDS', N'U') IS NULL
BEGIN
CREATE TABLE dbo.[BookingProductPassangerGDS] (
    [id] INT IDENTITY PRIMARY KEY,
    [bookingProductId] INT NOT NULL,
    [code] NVARCHAR(25) NULL,
    [firstnm] NVARCHAR(30) NULL,
    [lastnm] NVARCHAR(30) NULL,
    [prefix] NVARCHAR(25) NULL,
    [identification] NVARCHAR(25) NULL,
    [phone] NVARCHAR(25) NULL,
    [email] NVARCHAR(250) NULL,
    FOREIGN KEY ([bookingProductId]) REFERENCES dbo.[BookingProductGDS](id)
);
CREATE INDEX IX_BookingProductPassangerGDS_parent ON dbo.[BookingProductPassangerGDS] ([bookingProductId]);
END;
GO
IF OBJECT_ID(N'dbo.BookingProductPaymentGDS', N'U') IS NULL
BEGIN
CREATE TABLE dbo.[BookingProductPaymentGDS] (
    [id] INT IDENTITY PRIMARY KEY,
    [bookingProductId] INT NULL,
    [bookingProductFEEId] INT NULL,
    [code] NVARCHAR(50) NOT NULL,
    [name] NVARCHAR(50) NOT NULL,
    [type] NVARCHAR(50) NOT NULL,
    [typecreditcard] NVARCHAR(25) NULL,
    [numbercreditcard] NVARCHAR(50) NULL,
    [vouchercreditcard] NVARCHAR(25) NULL,
    [expiredcreditcard] NVARCHAR(5) NULL,
    [authcreditcard] NVARCHAR(25) NULL,
    [quotas] INT NULL,
    [bank] NVARCHAR(25) NULL,
    [square] NVARCHAR(30) NULL,
    [reference] NVARCHAR(50) NULL,
    [policy] NVARCHAR(25) NULL,
    [policyannex] NVARCHAR(25) NULL,
    [amount] FLOAT NOT NULL,
    FOREIGN KEY ([bookingProductId]) REFERENCES dbo.[BookingProductGDS](id)
);
CREATE INDEX IX_BookingProductPaymentGDS_parent ON dbo.[BookingProductPaymentGDS] ([bookingProductId]);
END;
GO
IF OBJECT_ID(N'dbo.BookingProductTaxGDS', N'U') IS NULL
BEGIN
CREATE TABLE dbo.[BookingProductTaxGDS] (
    [id] INT IDENTITY PRIMARY KEY,
    [bookingProductId] INT NOT NULL,
    [code] NVARCHAR(25) NOT NULL,
    [name] NVARCHAR(50) NOT NULL,
    [type] NVARCHAR(25) NOT NULL,
    [ismain] BIT NULL DEFAULT 0,
    [percentage] FLOAT NOT NULL,
    [amount] FLOAT NOT NULL,
    FOREIGN KEY ([bookingProductId]) REFERENCES dbo.[BookingProductGDS](id)
);
CREATE INDEX IX_BookingProductTaxGDS_parent ON dbo.[BookingProductTaxGDS] ([bookingProductId]);
END;
GO
IF OBJECT_ID(N'dbo.BookingProductVariableGDS', N'U') IS NULL
BEGIN
CREATE TABLE dbo.[BookingProductVariableGDS] (
    [id] INT IDENTITY PRIMARY KEY,
    [bookingProductId] INT NOT NULL,
    [code] NVARCHAR(MAX) NULL,
    [name] NVARCHAR(MAX) NULL,
    [value] NVARCHAR(MAX) NULL,
    FOREIGN KEY ([bookingProductId]) REFERENCES dbo.[BookingProductGDS](id)
);
CREATE INDEX IX_BookingProductVariableGDS_parent ON dbo.[BookingProductVariableGDS] ([bookingProductId]);
END;
GO
IF COL_LENGTH('dbo.BookingProductGDS','invoiceId') IS NULL ALTER TABLE dbo.BookingProductGDS ADD [invoiceId] INT NULL;
GO
IF COL_LENGTH('dbo.BookingProductGDS','invoiceProductId') IS NULL ALTER TABLE dbo.BookingProductGDS ADD [invoiceProductId] INT NULL;
GO
IF COL_LENGTH('dbo.BookingProductGDS','billedBy') IS NULL ALTER TABLE dbo.BookingProductGDS ADD [billedBy] INT NULL;
GO
IF COL_LENGTH('dbo.BookingProductGDS','billingHash') IS NULL ALTER TABLE dbo.BookingProductGDS ADD [billingHash] VARCHAR(64) NULL;
GO

GO


-- ==========================================
-- Procedimiento Standalone: spExportInvoices.sql
-- ==========================================

CREATE OR ALTER PROCEDURE [dbo].[spExportInvoices]
    @Envoices_id VARCHAR(MAX),
    @User_id INT = 1
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @mensaje_resultado VARCHAR(MAX) = '';

    SET @Envoices_id = LTRIM(RTRIM(@Envoices_id));
    IF @Envoices_id IS NULL OR @Envoices_id = ''
    BEGIN
        SELECT 'ERROR: No se han proporcionado IDs de Facturacion válidos.' AS mensaje_resultado;
        RETURN;
    END;

    -- Validar Usuario
    IF NOT EXISTS (SELECT 1 FROM dbo.[User] WHERE id = @User_id)
    BEGIN
        SELECT TOP 1 @User_id = id FROM dbo.[User] WHERE isActive = 1 ORDER BY id ASC;
        IF @User_id IS NULL
        BEGIN
            SELECT TOP 1 @User_id = id FROM dbo.[User] ORDER BY id ASC;
            IF @User_id IS NULL
            BEGIN
                SELECT 'ERROR: No existen usuarios registrados en el sistema.' AS mensaje_resultado;
                RETURN;
            END;
        END;
    END;

    -- Parse IDs
    DECLARE @idsTable TABLE (id INT);
    INSERT INTO @idsTable (id)
    SELECT CAST(value AS INT)
    FROM STRING_SPLIT(@Envoices_id, ',')
    WHERE TRIM(value) <> '' AND ISNUMERIC(TRIM(value)) = 1;

    -- 0. Pre-validación: Factura ya exportada
    DECLARE @err_already_exported VARCHAR(MAX) = '';
    SELECT TOP 1 @err_already_exported = 'ERROR: La factura ' + ISNULL(e.internalNumber, 'FAC-' + CAST(e.id AS VARCHAR)) + ' ya se encuentra exportada a Zeus ERP.'
    FROM dbo.[Invoices] e
    WHERE e.id IN (SELECT id FROM @idsTable)
      AND e.state = 'EXPORTED';
    IF @err_already_exported <> ''
    BEGIN
        SELECT @err_already_exported AS mensaje_resultado;
        RETURN;
    END;

    -- 0.1. Pre-validación: Todos los ítems deben tener un proveedor válido creado en Korex
    DECLARE @err_missing_provider VARCHAR(MAX) = '';
    SELECT TOP 1 @err_missing_provider = 'ERROR: La factura ' + ISNULL(e.internalNumber, 'FAC-' + CAST(e.id AS VARCHAR)) + ' contiene un ítem (' + COALESCE(NULLIF(LTRIM(RTRIM(ep.ticketCode)), ''), NULLIF(LTRIM(RTRIM(ep.servicios)), ''), NULLIF(LTRIM(RTRIM(ep.descripcion)), ''), 'ID ' + CAST(ep.id AS VARCHAR)) + ') sin proveedor válido registrado en Korex.'
    FROM dbo.[InvoicesProduct] ep
    JOIN dbo.[Invoices] e ON ep.invoiceId = e.id
    LEFT JOIN dbo.[Product] prod_chk ON ep.productId = prod_chk.id
    LEFT JOIN dbo.[Provider] prv ON ep.providerId = prv.id
    WHERE e.id IN (SELECT id FROM @idsTable)
      AND ISNULL(prod_chk.requiresProvider, 1) = 1
      AND (
          ISNULL(ep.price, 0) > 0
          OR ISNULL(ep.cost, 0) > 0
          OR NULLIF(LTRIM(RTRIM(ep.descripcion)), '') IS NOT NULL
          OR NULLIF(LTRIM(RTRIM(ep.servicios)), '') IS NOT NULL
      )
      AND (
          prv.id IS NULL
          OR (NULLIF(LTRIM(RTRIM(prv.code)), '') IS NULL AND NULLIF(LTRIM(RTRIM(prv.airlineCode)), '') IS NULL)
      );
    IF @err_missing_provider <> ''
    BEGIN
        SELECT @err_missing_provider AS mensaje_resultado;
        RETURN;
    END;

    IF @err_already_exported IS NOT NULL AND @err_already_exported <> ''
    BEGIN
        SELECT @err_already_exported AS mensaje_resultado;
        RETURN;
    END;

    -- 0.1 Pre-validación: Cliente deshabilitado en Korex
    DECLARE @err_client VARCHAR(MAX) = '';
    SELECT TOP 1 
        @err_client = 'ERROR: El cliente "' + ISNULL(c.name, 'DESCONOCIDO') + '" (NIT/Tercero ' + ISNULL(c.document, '') + ') se encuentra deshabilitado en Korex. Debe habilitarlo en el maestro de clientes de Korex antes de exportar la factura.'
    FROM dbo.[Invoices] e
    JOIN dbo.[Client] c ON e.clientId = c.id
    WHERE e.id IN (SELECT id FROM @idsTable)
      AND c.isActive = 0;

    IF @err_client IS NOT NULL AND @err_client <> ''
    BEGIN
        SELECT @err_client AS mensaje_resultado;
        RETURN;
    END;

    -- 0.2 Pre-validación: Conceptos de Facturación y Tipos de Servicio
    DECLARE @v_err_concept VARCHAR(MAX) = '';

    SELECT TOP 1 
        @v_err_concept = 'ERROR: La factura ' + ISNULL(e.internalNumber, 'FAC-' + CAST(e.id AS VARCHAR)) + 
                         ' contiene el producto ''' + ISNULL(ep.descripcion, ISNULL(pr.description, 'SIN NOMBRE')) + 
                         ''' que no tiene asignado un Concepto de Facturación ni Clasificación de Servicio en Korex. Por favor asígnelo en el maestro de productos o en la factura antes de exportar a Zeus ERP.'
    FROM dbo.[InvoicesProduct] ep
    JOIN dbo.[Invoices] e ON ep.invoiceId = e.id
    LEFT JOIN dbo.[Product] pr ON ep.productId = pr.id
    WHERE e.id IN (SELECT id FROM @idsTable)
      AND ISNULL(NULLIF(LTRIM(RTRIM(pr.billingConcept)), ''), '') = ''
      AND ISNULL(NULLIF(LTRIM(RTRIM(ep.serviceType)), ''), ISNULL(NULLIF(LTRIM(RTRIM(pr.serviceType)), ''), '')) = '';

    IF @v_err_concept IS NOT NULL AND @v_err_concept <> ''
    BEGIN
        SELECT @v_err_concept AS mensaje_resultado;
        RETURN;
    END;

    -- Construir XML para Zeus ERP
    DECLARE @xmlResult XML;

    SET @xmlResult = (
        SELECT 
            e.id AS [id_factura],
            '55' AS [cd_fuente],
            '33' AS [cd_serie],
            '' AS [cd_consecutivo],
            1 AS [cd_usuario],
            SUBSTRING(ISNULL(b.code, 'OFP'), 1, 25) AS [cd_sucursal],
            SUBSTRING(ISNULL(imp.code, ''), 1, 25) AS [cd_implante],
            CONVERT(VARCHAR(19), ISNULL(e.date, GETDATE()), 120) AS [dt_fechacont],
            CONVERT(VARCHAR(19), ISNULL(e.date, GETDATE()), 120) AS [dt_vence],
            SUBSTRING(ISNULL(c.document, ''), 1, 15) AS [cd_tercero_codigo],
            SUBSTRING(ISNULL(c.name, ''), 1, 100) AS [ds_tercero_nombre],
            SUBSTRING(ISNULL(c.document, ''), 1, 15) AS [cd_cliente_codigo],
            SUBSTRING(ISNULL(c.name, ''), 1, 100) AS [ds_cliente_nombre],
            SUBSTRING(ISNULL(c.address, ''), 1, 150) AS [ds_cliente_dir],
            '' AS [ds_cliente_ciudad],
            '' AS [ds_cliente_tel],
            SUBSTRING(ISNULL(c.address, ''), 1, 150) AS [ds_cliente_dirdesp],
            '' AS [ds_cliente_email],
            SUBSTRING(ISNULL(c.name, ''), 1, 100) AS [ds_cliente_contacto],
            '' AS [ds_cliente_contacto_email],
            ISNULL(e.currency, 'COP') AS [cd_monedas_iata],
            SUBSTRING(ISNULL(s.code, 'OFP'), 1, 5) AS [cd_vendedor],
            SUBSTRING(ISNULL(tp.code, '01'), 1, 6) AS [cd_tiqueteador],
            CAST(ISNULL(e.exchangeRate, 1.0) AS DECIMAL(18,4)) AS [Tcambio],
            CAST(ISNULL(e.exchangeRate, 1.0) AS DECIMAL(18,4)) AS [am_tcambiousd],
            1 AS [id_tipoventa],
            ISNULL(e.observations, '') AS [ds_Observacion],
            CAST(ISNULL(e.totalAmount, 0) AS DECIMAL(18,2)) AS [TotalFactura],
            CAST(ISNULL(e.totalAmount, 0) AS DECIMAL(18,2)) AS [ValorFactura],
            -- Items
            (
                SELECT 
                    e.id AS [id_factura],
                    ep.id AS [id_item],
                    'Hotel' AS [tipo_item],
                    3 AS [in_tipoitem],
                    ep.id AS [id_referencia_origen],
                    '' AS [cd_tiquete],
                    SUBSTRING(ISNULL(ep.descripcion, ISNULL(pr.description, '')), 1, 250) AS [ds_descrip],
                    1 AS [in_nacionalidad],
                    SUBSTRING(ISNULL(LTRIM(RTRIM(ep.costCenter)), ''), 1, 16) AS [cd_cencosto],
                    '' AS [cd_auxiliar],
                    '' AS [cd_item],
                    CAST(
                        ISNULL((
                            SELECT SUM(ipt.explicitAmount)
                            FROM dbo.[InvoicesProductTax] ipt
                            LEFT JOIN dbo.[ChargeAndTax] ct ON ct.id = ipt.chargeAndTaxId
                            LEFT JOIN dbo.[ChargeAndTax] target_ct ON target_ct.id = ct.targetTaxId
                            WHERE ipt.invoiceProductId = ep.id
                              AND (
                                  ipt.isMain = 1 OR
                                  (ipt.isMain = 0 AND ct.targetTaxId IS NOT NULL AND (
                                      target_ct.type = 'PRINCIPAL' OR target_ct.isEditable = 0 OR target_ct.code = 'TAR' OR target_ct.name LIKE '%TARIFA%' OR target_ct.id = ep.mainTaxId
                                  ))
                              )
                        ), ISNULL(ep.price * ISNULL(NULLIF(ep.quantity, 0), 1), 0))
                    AS DECIMAL(18,2)) AS [am_tarifa],
                    CAST(
                        ISNULL((
                            SELECT SUM(ipt.explicitAmount)
                            FROM dbo.[InvoicesProductTax] ipt
                            JOIN dbo.[ChargeAndTax] ct ON ct.id = ipt.chargeAndTaxId
                            WHERE ipt.invoiceProductId = ep.id AND ct.code = 'IVA'
                        ), 0)
                    AS DECIMAL(18,2)) AS [am_iva],
                    CAST(0 AS DECIMAL(18,2)) AS [am_tua],
                    CAST(0 AS DECIMAL(18,2)) AS [am_comb],
                    CAST(0 AS DECIMAL(18,2)) AS [am_vat],
                    CAST(0 AS DECIMAL(18,2)) AS [am_Comision],
                    -- Titular: primer pasajero con nombres y apellidos separados
                    COALESCE(
                        NULLIF(SUBSTRING(LTRIM(RTRIM(pax1.firstName)), 1, 20), ''),
                        CASE 
                            WHEN CHARINDEX(' ', LTRIM(RTRIM(ISNULL(pax1.name, c.name)))) = 0 THEN SUBSTRING(LTRIM(RTRIM(ISNULL(pax1.name, c.name))), 1, 20)
                            WHEN LEN(LTRIM(RTRIM(ISNULL(pax1.name, c.name)))) - LEN(REPLACE(LTRIM(RTRIM(ISNULL(pax1.name, c.name))), ' ', '')) = 1 
                                THEN SUBSTRING(LTRIM(RTRIM(ISNULL(pax1.name, c.name))), 1, CHARINDEX(' ', LTRIM(RTRIM(ISNULL(pax1.name, c.name)))) - 1)
                            ELSE SUBSTRING(LTRIM(RTRIM(ISNULL(pax1.name, c.name))), 1, CHARINDEX(' ', LTRIM(RTRIM(ISNULL(pax1.name, c.name))), CHARINDEX(' ', LTRIM(RTRIM(ISNULL(pax1.name, c.name)))) + 1) - 1)
                        END
                    ) AS [ds_paxname],
                    COALESCE(
                        NULLIF(SUBSTRING(LTRIM(RTRIM(pax1.lastName)), 1, 20), ''),
                        CASE 
                            WHEN CHARINDEX(' ', LTRIM(RTRIM(ISNULL(pax1.name, c.name)))) = 0 THEN ''
                            WHEN LEN(LTRIM(RTRIM(ISNULL(pax1.name, c.name)))) - LEN(REPLACE(LTRIM(RTRIM(ISNULL(pax1.name, c.name))), ' ', '')) = 1 
                                THEN SUBSTRING(LTRIM(SUBSTRING(LTRIM(RTRIM(ISNULL(pax1.name, c.name))), CHARINDEX(' ', LTRIM(RTRIM(ISNULL(pax1.name, c.name)))) + 1, 100)), 1, 20)
                            ELSE SUBSTRING(LTRIM(SUBSTRING(LTRIM(RTRIM(ISNULL(pax1.name, c.name))), CHARINDEX(' ', LTRIM(RTRIM(ISNULL(pax1.name, c.name))), CHARINDEX(' ', LTRIM(RTRIM(ISNULL(pax1.name, c.name)))) + 1) + 1, 100)), 1, 20)
                        END
                    ) AS [ds_paxape],
                    COALESCE(NULLIF(SUBSTRING(LTRIM(RTRIM(pax1.prefix)), 1, 3), ''), 'SR') AS [ds_paxprefix],
                    ISNULL(pax1.age, 0) AS [in_edad],
                    ISNULL(LTRIM(RTRIM(ep.accommodation)), '') AS [cd_acomodacion],
                    ISNULL(LTRIM(RTRIM(ep.planType)), '') AS [cd_tipoplan],
                    ISNULL(LTRIM(RTRIM(ep.roomType)), '') AS [cd_tipohabitacion],
                    '' AS [cd_tourcode],
                    0 AS [NumTktConj],
                    'ACT' AS [cd_TipoTiquete],
                    1 AS [id_air],
                    '' AS [ds_itinerario],
                    '' AS [ds_itinerarioaerolinea],
                    'Y' AS [ds_clases],
                    '' AS [ds_Observaciones],
                    CAST(0 AS DECIMAL(18,2)) AS [am_highfare],
                    CAST(0 AS DECIMAL(18,2)) AS [am_lowfare],
                    '' AS [ds_solicita],
                    '' AS [ds_lapsoviaje],
                    '' AS [cd_tktrevisado],
                    '' AS [cd_PasaportePax],
                    SUBSTRING(ISNULL(LTRIM(RTRIM(pax1.document)), ''), 1, 20) AS [cd_pax_CC],
                    CAST(100.0 AS DECIMAL(18,2)) AS [am_PorFacParcial],
                    CASE WHEN (ISNULL(ep.paxAdults, 0) + ISNULL(ep.paxChildren, 0)) > 0 THEN (ISNULL(ep.paxAdults, 0) + ISNULL(ep.paxChildren, 0)) ELSE 1 END AS [in_cantpax],
                    '' AS [cd_FormaPagoTAO],
                    '' AS [cd_TarjetaCreditoTAO],
                    '' AS [cd_NumeroTarjetaTAO],
                    '' AS [cd_VencimientoTarjetaTAO],
                    '' AS [cd_NumeroPolizaTAO],
                    '' AS [cd_AnexoPolizaTAO],
                    '' AS [ds_AutorizacionTarjetaTAO],
                    0 AS [in_cuotasTarjetaTAO],
                    'EFE' AS [cd_FormasPago],
                    '' AS [cd_TarjetasCredito],
                    CAST(
                        ISNULL(
                            (SELECT SUM(amount) FROM dbo.[InvoicesProductPayment] WHERE invoiceProductId = ep.id),
                            ISNULL((SELECT SUM(explicitAmount) FROM dbo.[InvoicesProductTax] WHERE invoiceProductId = ep.id), ISNULL(ep.price * ISNULL(NULLIF(ep.quantity, 0), 1), 0))
                        )
                    AS DECIMAL(18,2)) AS [am_fp1],
                    '' AS [ds_cc_code],
                    '' AS [ds_cc_number],
                    '' AS [ds_cc_vence],
                    '' AS [ds_cc_autorizacion],
                    '' AS [ds_cc_voucher],
                    0 AS [in_cc_cuotas],
                    CAST(0 AS DECIMAL(18,2)) AS [am_fp2],
                    '' AS [ds_cc_code2],
                    '' AS [ds_cc_number2],
                    '' AS [ds_cc_vence2],
                    '' AS [ds_cc_autorizacion2],
                    '' AS [ds_cc_voucher2],
                    0 AS [in_cc_cuotas2],
                    ISNULL(e.currency, 'COP') AS [cd_monedas_iata],
                    CAST(ISNULL(e.exchangeRate, 1.0) AS DECIMAL(18,4)) AS [Tcambio],
                    SUBSTRING(ISNULL(b.code, 'OFP'), 1, 25) AS [cd_sucursal],
                    SUBSTRING(ISNULL(imp.code, ''), 1, 25) AS [cd_implante],
                    0 AS [bl_ahorro],
                    'ACT' AS [cd_TipoTiqueteGDS],
                    '' AS [cd_TiposDocumento],
                    '' AS [cd_entdist],
                    '' AS [cd_entvend],
                    ISNULL((
                        SELECT TOP 1 SUBSTRING(LTRIM(RTRIM(cty.code)), 1, 3)
                        FROM dbo.[Cities] cty
                        WHERE UPPER(LTRIM(RTRIM(cty.code))) = UPPER(LTRIM(RTRIM(ISNULL(ep.destination, ''))))
                           OR UPPER(LTRIM(RTRIM(cty.name))) = UPPER(LTRIM(RTRIM(ISNULL(ep.destination, ''))))
                    ), '') AS [cd_destino],
                    CONVERT(VARCHAR(19), ISNULL(e.date, GETDATE()), 120) AS [dt_fechaexped],
                    SUBSTRING(ISNULL(tp.code, '01'), 1, 6) AS [cd_tiqueteadores],
                    1 AS [id_gds],
                    1 AS [iden_gds],
                    CAST(0 AS DECIMAL(18,2)) AS [am_comisionPNR],
                    '' AS [ds_records],
                    0 AS [bl_NoCalcComision],
                    0 AS [bl_NoCalcIvaComision],
                    CAST(
                        ISNULL((
                            SELECT SUM(ipt.explicitAmount)
                            FROM dbo.[InvoicesProductTax] ipt
                            WHERE ipt.invoiceProductId = ep.id AND ipt.isMain = 1
                        ), ISNULL(ep.price * ISNULL(NULLIF(ep.quantity, 0), 1), 0))
                    AS DECIMAL(18,2)) AS [am_basecomisionable],
                    CAST(0 AS DECIMAL(18,2)) AS [am_porcomision],
                    '2' AS [cd_tiposconceptfac],
                    COALESCE(NULLIF(LTRIM(RTRIM(pr.billingConcept)), ''), NULLIF(LTRIM(RTRIM(ep.serviceType)), ''), 'FAC', '01') AS [cd_conceptofacturacion],
                    COALESCE(NULLIF(LTRIM(RTRIM(pr.serviceType)), ''), '') AS [cd_tiposservicio],
                    SUBSTRING(COALESCE(
                        NULLIF(RTRIM(LTRIM(prv.code)), ''),
                        NULLIF(RTRIM(LTRIM(prv.airlineCode)), ''),
                        ''
                    ), 1, 25) AS [cd_proveedores],
                    SUBSTRING(COALESCE(NULLIF(LTRIM(RTRIM(ep.servicios)), ''), NULLIF(LTRIM(RTRIM(ep.descripcion)), ''), NULLIF(LTRIM(RTRIM(pr.description)), ''), ''), 1, 250) AS [ds_servicio],
                    CAST(
                        (
                            ISNULL(ep.price * ISNULL(NULLIF(ep.quantity, 0), 1), 0) +
                            ISNULL((
                                SELECT SUM(ipt2.explicitAmount)
                                FROM dbo.[InvoicesProductTax] ipt2
                                JOIN dbo.[ChargeAndTax] ct2 ON ct2.id = ipt2.chargeAndTaxId
                                LEFT JOIN dbo.[ChargeAndTax] target_ct ON target_ct.id = ct2.targetTaxId
                                WHERE ipt2.invoiceProductId = ep.id
                                  AND ipt2.isMain = 0
                                  AND ct2.targetTaxId IS NOT NULL
                                  AND (
                                      target_ct.type = 'PRINCIPAL' OR target_ct.isEditable = 0 OR target_ct.code = 'TAR' OR target_ct.name LIKE '%TARIFA%' OR target_ct.id = ep.mainTaxId
                                  )
                            ), 0) +
                            CASE WHEN ISNULL(ep.price, 0) = 0 THEN
                                ISNULL((
                                    SELECT SUM(ipt3.explicitAmount)
                                    FROM dbo.[InvoicesProductTax] ipt3
                                    WHERE ipt3.invoiceProductId = ep.id AND ipt3.isMain = 1
                                ), 0)
                            ELSE 0 END
                        )
                    AS DECIMAL(18,2)) AS [am_valorprov],
                    ISNULL(e.currency, 'COP') AS [cd_monedaprov],
                    CONVERT(VARCHAR(19), ISNULL(ep.checkInDate, e.date), 120) AS [dt_llegada],
                    CONVERT(VARCHAR(19), ISNULL(ep.checkOutDate, ISNULL(ep.checkInDate, e.date)), 120) AS [dt_salida],
                    CAST(0 AS DECIMAL(18,2)) AS [am_pordescuento],
                    CAST(0 AS DECIMAL(18,2)) AS [am_basedescuento],
                    CONVERT(VARCHAR(19), ISNULL(ep.checkOutDate, ISNULL(ep.checkInDate, e.date)), 120) AS [Fecha_Salida],
                    CONVERT(VARCHAR(19), ISNULL(ep.checkInDate, e.date), 120) AS [Fecha_Llegada],
                    ISNULL(ep.providerInvoice, '') AS [cd_facturaproveedor],
                    CONVERT(VARCHAR(19), ISNULL(ep.providerDueDate, ISNULL(ep.checkInDate, e.date)), 120) AS [dt_fechavencimientoproveedor],
                    CASE 
                        WHEN ep.nights IS NOT NULL AND ep.nights >= 0 THEN ep.nights
                        WHEN ep.checkInDate IS NOT NULL AND ep.checkOutDate IS NOT NULL AND DATEDIFF(day, ep.checkInDate, ep.checkOutDate) >= 0 
                            THEN DATEDIFF(day, ep.checkInDate, ep.checkOutDate)
                        ELSE 0 
                    END AS [in_noches],
                    CASE 
                        WHEN ep.nights IS NOT NULL AND ep.nights > 0 THEN ep.nights
                        WHEN ep.checkInDate IS NOT NULL AND ep.checkOutDate IS NOT NULL AND DATEDIFF(day, ep.checkInDate, ep.checkOutDate) > 0 
                            THEN DATEDIFF(day, ep.checkInDate, ep.checkOutDate)
                        ELSE 1 
                    END AS [in_dias],
                    '1' AS [id_tipoproveedor],
                    '1' AS [cd_tipoproveedor],
                    'GENERAL' AS [ds_tipoproveedor],
                    SUBSTRING(master.dbo.fn_varbintohexstr(HASHBYTES('MD5', CAST(ep.id AS VARCHAR) + CAST(SYSDATETIME() AS VARCHAR))), 3, 8) AS [cd_consecutivo_variablesadicionales],
                    CAST(ISNULL(e.totalAmount, 0) AS DECIMAL(18,2)) AS [am_valor_total],
                    -- Sub-nodo: Pasajeros (Todos los pasajeros con nombre y apellido divididos)
                    (
                        SELECT 
                            e.id AS [id_factura],
                            ep.id AS [id_item],
                            3 AS [in_tipoitem],
                            COALESCE(
                                NULLIF(SUBSTRING(LTRIM(RTRIM(pp.firstName)), 1, 30), ''),
                                CASE 
                                    WHEN CHARINDEX(' ', LTRIM(RTRIM(ISNULL(pp.name, c.name)))) = 0 THEN SUBSTRING(LTRIM(RTRIM(ISNULL(pp.name, c.name))), 1, 30)
                                    WHEN LEN(LTRIM(RTRIM(ISNULL(pp.name, c.name)))) - LEN(REPLACE(LTRIM(RTRIM(ISNULL(pp.name, c.name))), ' ', '')) = 1 
                                        THEN SUBSTRING(LTRIM(RTRIM(ISNULL(pp.name, c.name))), 1, CHARINDEX(' ', LTRIM(RTRIM(ISNULL(pp.name, c.name)))) - 1)
                                    ELSE SUBSTRING(LTRIM(RTRIM(ISNULL(pp.name, c.name))), 1, CHARINDEX(' ', LTRIM(RTRIM(ISNULL(pp.name, c.name))), CHARINDEX(' ', LTRIM(RTRIM(ISNULL(pp.name, c.name)))) + 1) - 1)
                                END
                            ) AS [ds_paxname],
                            COALESCE(
                                NULLIF(SUBSTRING(LTRIM(RTRIM(pp.lastName)), 1, 30), ''),
                                CASE 
                                    WHEN CHARINDEX(' ', LTRIM(RTRIM(ISNULL(pp.name, c.name)))) = 0 THEN ''
                                    WHEN LEN(LTRIM(RTRIM(ISNULL(pp.name, c.name)))) - LEN(REPLACE(LTRIM(RTRIM(ISNULL(pp.name, c.name))), ' ', '')) = 1 
                                        THEN SUBSTRING(LTRIM(SUBSTRING(LTRIM(RTRIM(ISNULL(pp.name, c.name))), CHARINDEX(' ', LTRIM(RTRIM(ISNULL(pp.name, c.name)))) + 1, 100)), 1, 30)
                                    ELSE SUBSTRING(LTRIM(SUBSTRING(LTRIM(RTRIM(ISNULL(pp.name, c.name))), CHARINDEX(' ', LTRIM(RTRIM(ISNULL(pp.name, c.name))), CHARINDEX(' ', LTRIM(RTRIM(ISNULL(pp.name, c.name)))) + 1) + 1, 100)), 1, 30)
                                END
                            ) AS [ds_paxape],
                            COALESCE(NULLIF(SUBSTRING(LTRIM(RTRIM(pp.prefix)), 1, 3), ''), 'SR') AS [ds_paxprefix],
                            '' AS [ds_paxclasificacion],
                            '' AS [cd_voucherpax],
                            SUBSTRING(ISNULL(pp.document, c.document), 1, 25) AS [cd_paxidentificacion],
                            ISNULL(pp.age, 0) AS [in_edad],
                            '' AS [cd_tiquete]
                        FROM (SELECT 1 AS dummy) d
                        LEFT JOIN dbo.[InvoicesProductPasenger] pp ON pp.invoiceProductId = ep.id
                        FOR XML PATH('Pasajeros'), TYPE
                    ),
                    -- Sub-nodo: Formaspago (Preservando montos individuales)
                    (
                        SELECT 
                            e.id AS [id_factura],
                            ep.id AS [id_item],
                            3 AS [in_tipoitem],
                            ISNULL(p.code, CASE WHEN LOWER(ipp.paymentMethod) LIKE '%tarjeta%' OR LOWER(ipp.paymentMethod) LIKE '%credito%' THEN 'TC' ELSE 'EFE' END) AS [cd_codigo],
                            ISNULL(ipp.paymentMethod, 'CONTADO') AS [ds_nombre],
                            CAST(
                                ISNULL(ipp.amount, 
                                    ISNULL((SELECT SUM(explicitAmount) FROM dbo.[InvoicesProductTax] WHERE invoiceProductId = ep.id), ISNULL(ep.price * ep.quantity, 0))
                                )
                            AS DECIMAL(18,2)) AS [am_valor]
                        FROM (SELECT 1 AS dummy) d
                        LEFT JOIN dbo.[InvoicesProductPayment] ipp ON ipp.invoiceProductId = ep.id
                        LEFT JOIN dbo.[Payment] p ON LOWER(p.name) = LOWER(ipp.paymentMethod)
                        FOR XML PATH('Formaspago'), TYPE
                    ),
                    -- Sub-nodo: CargosImpuestos (Clasificando am_contado y am_credito por forma de pago)
                    (
                        SELECT 
                            e.id AS [id_factura],
                            ep.id AS [id_item],
                            3 AS [in_tipoitem],
                            ISNULL(ct.code, 'TAR') AS [cd_codigo],
                            ISNULL(ct.name, 'Tarifa') AS [ds_nombre],
                            CASE WHEN ipt.isMain = 1 OR ct.type = 'PRINCIPAL' OR ct.code = 'TAR' OR ct.name LIKE '%TARIFA%' THEN 'C' ELSE 'I' END AS [cd_tipo],
                            CAST(ISNULL(ct.value, 0) AS DECIMAL(18,4)) AS [am_porcentaje],
                            CAST(
                                (
                                    ISNULL(ipt.explicitAmount, ep.price * ep.quantity) +
                                    CASE WHEN (ipt.isMain = 1 OR ct.type = 'PRINCIPAL' OR ct.code = 'TAR' OR ct.name LIKE '%TARIFA%') THEN
                                        ISNULL((
                                            SELECT SUM(sub_t.explicitAmount)
                                            FROM dbo.[InvoicesProductTax] sub_t
                                            JOIN dbo.[ChargeAndTax] sub_ct ON sub_t.chargeAndTaxId = sub_ct.id
                                            WHERE sub_t.invoiceProductId = ipt.invoiceProductId
                                              AND sub_t.isMain = 0
                                              AND sub_ct.targetTaxId = ct.id
                                        ), 0)
                                    ELSE 0 END
                                ) AS DECIMAL(18,2)
                            ) AS [am_valor],
                            CASE 
                                WHEN NOT EXISTS (
                                    SELECT 1 FROM dbo.[InvoicesProductPayment] ipp 
                                    WHERE ipp.invoiceProductId = ep.id AND (LOWER(ipp.paymentMethod) LIKE '%tarjeta%' OR LOWER(ipp.paymentMethod) LIKE '%credito%')
                                ) THEN CAST(
                                    (
                                        ISNULL(ipt.explicitAmount, ep.price * ep.quantity) +
                                        CASE WHEN (ipt.isMain = 1 OR ct.type = 'PRINCIPAL' OR ct.code = 'TAR' OR ct.name LIKE '%TARIFA%') THEN
                                            ISNULL((
                                                SELECT SUM(sub_t.explicitAmount)
                                                FROM dbo.[InvoicesProductTax] sub_t
                                                JOIN dbo.[ChargeAndTax] sub_ct ON sub_t.chargeAndTaxId = sub_ct.id
                                                WHERE sub_t.invoiceProductId = ipt.invoiceProductId
                                                  AND sub_t.isMain = 0
                                                  AND sub_ct.targetTaxId = ct.id
                                            ), 0)
                                        ELSE 0 END
                                    ) AS DECIMAL(18,2)
                                )
                                WHEN NOT EXISTS (
                                    SELECT 1 FROM dbo.[InvoicesProductPayment] ipp 
                                    WHERE ipp.invoiceProductId = ep.id AND (LOWER(ipp.paymentMethod) NOT LIKE '%tarjeta%' AND LOWER(ipp.paymentMethod) NOT LIKE '%credito%')
                                ) THEN CAST(0 AS DECIMAL(18,2))
                                ELSE CAST(
                                    ROUND(
                                        (
                                            ISNULL(ipt.explicitAmount, ep.price * ep.quantity) +
                                            CASE WHEN (ipt.isMain = 1 OR ct.type = 'PRINCIPAL' OR ct.code = 'TAR' OR ct.name LIKE '%TARIFA%') THEN
                                                ISNULL((
                                                    SELECT SUM(sub_t.explicitAmount)
                                                    FROM dbo.[InvoicesProductTax] sub_t
                                                    JOIN dbo.[ChargeAndTax] sub_ct ON sub_t.chargeAndTaxId = sub_ct.id
                                                    WHERE sub_t.invoiceProductId = ipt.invoiceProductId
                                                      AND sub_t.isMain = 0
                                                      AND sub_ct.targetTaxId = ct.id
                                                ), 0)
                                            ELSE 0 END
                                        ) * 
                                        ISNULL((SELECT SUM(amount) FROM dbo.[InvoicesProductPayment] WHERE invoiceProductId = ep.id AND LOWER(paymentMethod) NOT LIKE '%tarjeta%' AND LOWER(paymentMethod) NOT LIKE '%credito%'), 0) / 
                                        NULLIF((SELECT SUM(amount) FROM dbo.[InvoicesProductPayment] WHERE invoiceProductId = ep.id), 0)
                                    , 2) AS DECIMAL(18,2)
                                )
                            END AS [am_contado],
                            CASE 
                                WHEN NOT EXISTS (
                                    SELECT 1 FROM dbo.[InvoicesProductPayment] ipp 
                                    WHERE ipp.invoiceProductId = ep.id AND (LOWER(ipp.paymentMethod) LIKE '%tarjeta%' OR LOWER(ipp.paymentMethod) LIKE '%credito%')
                                ) THEN CAST(0 AS DECIMAL(18,2))
                                WHEN NOT EXISTS (
                                    SELECT 1 FROM dbo.[InvoicesProductPayment] ipp 
                                    WHERE ipp.invoiceProductId = ep.id AND (LOWER(ipp.paymentMethod) NOT LIKE '%tarjeta%' AND LOWER(ipp.paymentMethod) NOT LIKE '%credito%')
                                ) THEN CAST(
                                    (
                                        ISNULL(ipt.explicitAmount, ep.price * ep.quantity) +
                                        CASE WHEN (ipt.isMain = 1 OR ct.type = 'PRINCIPAL' OR ct.code = 'TAR' OR ct.name LIKE '%TARIFA%') THEN
                                            ISNULL((
                                                SELECT SUM(sub_t.explicitAmount)
                                                FROM dbo.[InvoicesProductTax] sub_t
                                                JOIN dbo.[ChargeAndTax] sub_ct ON sub_t.chargeAndTaxId = sub_ct.id
                                                WHERE sub_t.invoiceProductId = ipt.invoiceProductId
                                                  AND sub_t.isMain = 0
                                                  AND sub_ct.targetTaxId = ct.id
                                            ), 0)
                                        ELSE 0 END
                                    ) AS DECIMAL(18,2)
                                )
                                ELSE CAST(
                                    (
                                        (
                                            ISNULL(ipt.explicitAmount, ep.price * ep.quantity) +
                                            CASE WHEN (ipt.isMain = 1 OR ct.type = 'PRINCIPAL' OR ct.code = 'TAR' OR ct.name LIKE '%TARIFA%') THEN
                                                ISNULL((
                                                    SELECT SUM(sub_t.explicitAmount)
                                                    FROM dbo.[InvoicesProductTax] sub_t
                                                    JOIN dbo.[ChargeAndTax] sub_ct ON sub_t.chargeAndTaxId = sub_ct.id
                                                    WHERE sub_t.invoiceProductId = ipt.invoiceProductId
                                                      AND sub_t.isMain = 0
                                                      AND sub_ct.targetTaxId = ct.id
                                                ), 0)
                                            ELSE 0 END
                                        ) - 
                                        ROUND(
                                            (
                                                ISNULL(ipt.explicitAmount, ep.price * ep.quantity) +
                                                CASE WHEN (ipt.isMain = 1 OR ct.type = 'PRINCIPAL' OR ct.code = 'TAR' OR ct.name LIKE '%TARIFA%') THEN
                                                    ISNULL((
                                                        SELECT SUM(sub_t.explicitAmount)
                                                        FROM dbo.[InvoicesProductTax] sub_t
                                                        JOIN dbo.[ChargeAndTax] sub_ct ON sub_t.chargeAndTaxId = sub_ct.id
                                                        WHERE sub_t.invoiceProductId = ipt.invoiceProductId
                                                          AND sub_t.isMain = 0
                                                          AND sub_ct.targetTaxId = ct.id
                                                    ), 0)
                                                ELSE 0 END
                                            ) * 
                                            ISNULL((SELECT SUM(amount) FROM dbo.[InvoicesProductPayment] WHERE invoiceProductId = ep.id AND LOWER(paymentMethod) NOT LIKE '%tarjeta%' AND LOWER(paymentMethod) NOT LIKE '%credito%'), 0) / 
                                            NULLIF((SELECT SUM(amount) FROM dbo.[InvoicesProductPayment] WHERE invoiceProductId = ep.id), 0)
                                        , 2)
                                    ) AS DECIMAL(18,2)
                                )
                            END AS [am_credito],
                            ISNULL(ct.id, 1) AS [id_carg],
                            ISNULL(ct.id, 1) AS [id_imp],
                            CASE WHEN ct.code = 'IVA' THEN 1 ELSE 0 END AS [bl_iva],
                            1 AS [in_orden]
                        FROM dbo.[InvoicesProductTax] ipt
                        JOIN dbo.[ChargeAndTax] ct ON ipt.chargeAndTaxId = ct.id
                        LEFT JOIN dbo.[ChargeAndTax] target_ct ON target_ct.id = ct.targetTaxId
                        WHERE ipt.invoiceProductId = ep.id
                          AND NOT (
                              ipt.isMain = 0 AND ct.targetTaxId IS NOT NULL AND (
                                  target_ct.type = 'PRINCIPAL' OR target_ct.isEditable = 0 OR target_ct.code = 'TAR' OR target_ct.name LIKE '%TARIFA%' OR target_ct.id = ep.mainTaxId
                              )
                          )
                        FOR XML PATH('CargosImpuestos'), TYPE
                    ),
                    -- Sub-nodo: Variables (Variables Adicionales dinámicas de InvoicesProductVariable)
                    (
                        SELECT 
                            e.id AS [id_factura],
                            ep.id AS [id_item],
                            CASE WHEN pr.type = 'Tiquete' THEN 1 ELSE 3 END AS [in_tipoitem],
                            CASE WHEN pr.type = 'Tiquete' THEN 'Tiquetes' ELSE 'FacturacionServicios' END AS [ds_maestro],
                            ISNULL(mv.name, mv.code) AS [ds_VariableAdicional],
                            ISNULL(ipv.value, '') AS [ds_valor],
                            ISNULL(mv.code, '') AS [cd_codigo]
                        FROM dbo.[InvoicesProductVariable] ipv
                        JOIN dbo.[MasterVariable] mv ON ipv.masterVariableId = mv.id
                        WHERE ipv.invoiceProductId = ep.id
                        FOR XML PATH('Variables'), TYPE
                    ),
                    -- Sub-nodo: TiposFacturacionHoteles (controlado por parámetro general EnviarTiposFacturacionHotelesZeus)
                    (
                        SELECT 
                            e.id AS [id_factura],
                            ep.id AS [id_item],
                            3 AS [in_tipoitem],
                            CASE UPPER(ISNULL(LTRIM(RTRIM(ep.hotelBillingType)), 'NCH'))
                                WHEN 'ADT' THEN 'ADT'
                                WHEN 'ADULTO' THEN 'ADT'
                                WHEN 'CHD' THEN 'CHD'
                                WHEN 'NIÑO' THEN 'CHD'
                                WHEN 'NINO' THEN 'CHD'
                                WHEN 'HAB' THEN 'HAB'
                                WHEN 'HABITACIÓN' THEN 'HAB'
                                WHEN 'HABITACION' THEN 'HAB'
                                WHEN 'CAN' THEN 'CAN'
                                WHEN 'CANTIDADES' THEN 'CAN'
                                WHEN 'CANTIDAD' THEN 'CAN'
                                ELSE 'NCH'
                            END AS [cd_tiposfacturacionhoteles],
                            CASE UPPER(ISNULL(LTRIM(RTRIM(ep.hotelBillingType)), 'NCH'))
                                WHEN 'ADT' THEN 'Adulto'
                                WHEN 'ADULTO' THEN 'Adulto'
                                WHEN 'CHD' THEN 'Niño'
                                WHEN 'NIÑO' THEN 'Niño'
                                WHEN 'NINO' THEN 'Niño'
                                WHEN 'HAB' THEN 'Habitación'
                                WHEN 'HABITACIÓN' THEN 'Habitación'
                                WHEN 'HABITACION' THEN 'Habitación'
                                WHEN 'CAN' THEN 'Cantidades'
                                WHEN 'CANTIDADES' THEN 'Cantidades'
                                WHEN 'CANTIDAD' THEN 'Cantidades'
                                ELSE 'Noches'
                            END AS [ds_tiposfacturacionhoteles],
                            nh.eff_qty AS [in_cantidad],
                            nh.unit_val AS [am_valor],
                            CASE 
                                WHEN NOT EXISTS (
                                    SELECT 1 FROM dbo.[InvoicesProductPayment] ipp 
                                    WHERE ipp.invoiceProductId = ep.id AND (LOWER(ipp.paymentMethod) LIKE '%tarjeta%' OR LOWER(ipp.paymentMethod) LIKE '%credito%')
                                ) THEN nh.unit_val
                                WHEN NOT EXISTS (
                                    SELECT 1 FROM dbo.[InvoicesProductPayment] ipp 
                                    WHERE ipp.invoiceProductId = ep.id AND (LOWER(ipp.paymentMethod) NOT LIKE '%tarjeta%' AND LOWER(ipp.paymentMethod) NOT LIKE '%credito%')
                                ) THEN CAST(0 AS DECIMAL(18,2))
                                ELSE CAST(
                                    ROUND(
                                        nh.unit_val * 
                                        ISNULL((SELECT SUM(amount) FROM dbo.[InvoicesProductPayment] WHERE invoiceProductId = ep.id AND LOWER(paymentMethod) NOT LIKE '%tarjeta%' AND LOWER(paymentMethod) NOT LIKE '%credito%'), 0) / 
                                        NULLIF((SELECT SUM(amount) FROM dbo.[InvoicesProductPayment] WHERE invoiceProductId = ep.id), 0)
                                    , 2) AS DECIMAL(18,2)
                                )
                            END AS [am_contado],
                            CASE 
                                WHEN NOT EXISTS (
                                    SELECT 1 FROM dbo.[InvoicesProductPayment] ipp 
                                    WHERE ipp.invoiceProductId = ep.id AND (LOWER(ipp.paymentMethod) LIKE '%tarjeta%' OR LOWER(ipp.paymentMethod) LIKE '%credito%')
                                ) THEN CAST(0 AS DECIMAL(18,2))
                                WHEN NOT EXISTS (
                                    SELECT 1 FROM dbo.[InvoicesProductPayment] ipp 
                                    WHERE ipp.invoiceProductId = ep.id AND (LOWER(ipp.paymentMethod) NOT LIKE '%tarjeta%' AND LOWER(ipp.paymentMethod) NOT LIKE '%credito%')
                                ) THEN nh.unit_val
                                ELSE CAST(
                                    (
                                        nh.unit_val - 
                                        ROUND(
                                            nh.unit_val * 
                                            ISNULL((SELECT SUM(amount) FROM dbo.[InvoicesProductPayment] WHERE invoiceProductId = ep.id AND LOWER(paymentMethod) NOT LIKE '%tarjeta%' AND LOWER(paymentMethod) NOT LIKE '%credito%'), 0) / 
                                            NULLIF((SELECT SUM(amount) FROM dbo.[InvoicesProductPayment] WHERE invoiceProductId = ep.id), 0)
                                        , 2)
                                    ) AS DECIMAL(18,2)
                                )
                            END AS [am_credito],
                            ISNULL(ct_main.code, 'TAR') AS [cd_cargosdesc],
                            ISNULL(ct_main.name, 'TARIFA') AS [ds_cargonm],
                            ISNULL(ct_main.id, 1) AS [id_cargosdesc]
                        FROM (SELECT 1 AS dummy) d
                        CROSS APPLY (
                            SELECT
                                CASE
                                    WHEN NULLIF(LTRIM(RTRIM(ep.hotelBillingType)), '') IS NOT NULL AND ISNULL(ep.quantity, 0) > 0 THEN ep.quantity
                                    WHEN ISNULL(ep.quantity, 0) > 1 AND ISNULL(ep.price, 0) > 0 THEN ep.quantity
                                    WHEN ep.nights IS NOT NULL AND ep.nights > 0 THEN ep.nights
                                    WHEN ep.checkInDate IS NOT NULL AND ep.checkOutDate IS NOT NULL
                                         AND DATEDIFF(day, ep.checkInDate, ep.checkOutDate) > 0
                                    THEN DATEDIFF(day, ep.checkInDate, ep.checkOutDate)
                                    WHEN NULLIF(LTRIM(RTRIM(ep.hotelBillingType)), '') IS NOT NULL THEN 1
                                    ELSE 0
                                END AS eff_qty,
                                CASE
                                    WHEN NULLIF(LTRIM(RTRIM(ep.hotelBillingType)), '') IS NOT NULL AND ISNULL(ep.quantity, 0) > 0 THEN CAST(ROUND(ep.price, 2) AS DECIMAL(18,2))
                                    WHEN ISNULL(ep.quantity, 0) > 1 AND ISNULL(ep.price, 0) > 0 THEN CAST(ROUND(ep.price, 2) AS DECIMAL(18,2))
                                    ELSE CAST(ROUND(
                                        CAST(ISNULL(ep.price, 0) * ISNULL(NULLIF(ep.quantity, 0), 1) AS DECIMAL(18,2)) /
                                        NULLIF(CAST(
                                            CASE
                                                WHEN ep.nights IS NOT NULL AND ep.nights > 0 THEN ep.nights
                                                WHEN ep.checkInDate IS NOT NULL AND ep.checkOutDate IS NOT NULL
                                                     AND DATEDIFF(day, ep.checkInDate, ep.checkOutDate) > 0
                                                THEN DATEDIFF(day, ep.checkInDate, ep.checkOutDate)
                                                ELSE 1
                                            END AS DECIMAL(18,4)), 0)
                                    , 2) AS DECIMAL(18,2))
                                END AS unit_val,
                                CAST(ISNULL(ep.price, 0) * ISNULL(NULLIF(ep.quantity, 0), 1) AS DECIMAL(18,2)) AS total_val
                        ) nh
                        LEFT JOIN dbo.[ChargeAndTax] ct_main ON ct_main.id = ep.mainTaxId
                        WHERE UPPER(ISNULL((SELECT TOP 1 LTRIM(RTRIM([value])) FROM dbo.[SystemParameter] WHERE UPPER([code]) = N'ENVIARTIPOSFACTURACIONHOTELESZEUS'), N'1')) IN (N'1', N'TRUE', N'SI', N'S')
                          AND nh.eff_qty > 0
                          AND nh.total_val > 0
                        FOR XML PATH('TiposFacturacionHoteles'), TYPE
                    )
                FROM dbo.[InvoicesProduct] ep
                LEFT JOIN dbo.[ChargeAndTax] ct_main ON ep.mainTaxId = ct_main.id
                LEFT JOIN dbo.[Product] pr ON ep.productId = pr.id
                LEFT JOIN dbo.[Provider] prv ON ep.providerId = prv.id
                LEFT JOIN dbo.[InvoicesProductPasenger] pax1 ON pax1.id = (
                    SELECT MIN(pp_min.id) FROM dbo.[InvoicesProductPasenger] pp_min WHERE pp_min.invoiceProductId = ep.id
                )
                WHERE ep.invoiceId = e.id
                  AND (
                      ISNULL(ep.price, 0) > 0 
                      OR ISNULL(ep.cost, 0) > 0 
                      OR NULLIF(LTRIM(RTRIM(ep.descripcion)), '') IS NOT NULL 
                      OR NULLIF(LTRIM(RTRIM(ep.servicios)), '') IS NOT NULL
                  )
                FOR XML PATH('Item'), TYPE
            )
        FROM dbo.[Invoices] e
        LEFT JOIN dbo.[Client] c ON e.clientId = c.id
        LEFT JOIN dbo.[Branch] b ON e.branchId = b.id
        LEFT JOIN dbo.[Implant] imp ON e.implantId = imp.id
        LEFT JOIN dbo.[Seller] s ON e.sellerId = s.id
        LEFT JOIN dbo.[User] u ON e.userId = u.id
        LEFT JOIN dbo.[TicketPrinter] tp ON e.ticketPrinterId = tp.id
        WHERE e.id IN (SELECT id FROM @idsTable)
        FOR XML PATH('Facturacion'), ROOT('Facturaciones'), TYPE
    );

    DECLARE @v_xml VARCHAR(MAX) = CAST(@xmlResult AS VARCHAR(MAX));

    IF @v_xml IS NULL OR @v_xml = ''
    BEGIN
        SET @mensaje_resultado = 'ERROR: No se pudo construir la estructura XML para las facturas.';
    END
    ELSE
    BEGIN
        SET @mensaje_resultado = @v_xml;
    END

    SELECT @mensaje_resultado AS mensaje_resultado;
END;
GO

GO


-- ==========================================
-- Procedimiento Standalone: spInvoicesListar.sql
-- ==========================================

-- 2.29. spInvoicesListar
IF OBJECT_ID('dbo.spInvoicesListar', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spInvoicesListar;
GO

CREATE PROCEDURE dbo.spInvoicesListar
AS
BEGIN
    SET NOCOUNT ON;
    SELECT 
        i.[id],
        i.[internalNumber],
        i.[date],
        i.[dueDate],
        i.[clientId],
        c.[name] AS [clientName],
        COALESCE(
            NULLIF(
                (
                    SELECT SUM(ipt.[explicitAmount])
                    FROM dbo.[InvoicesProductTax] ipt
                    JOIN dbo.[InvoicesProduct] ip ON ipt.[invoiceProductId] = ip.[id]
                    WHERE ip.[invoiceId] = i.[id]
                ), 0
            ),
            NULLIF(
                (
                    SELECT SUM(ip.[price] * ip.[quantity])
                    FROM dbo.[InvoicesProduct] ip
                    WHERE ip.[invoiceId] = i.[id]
                ), 0
            ),
            i.[totalAmount],
            0
        ) AS [totalAmount],
        ISNULL(i.[state], 'NUEVO') AS [state],
        ISNULL(i.[isExcelImport], 0) AS [isExcelImport],
        i.[zeusInvoiceNumber],
        i.[fuente],
        i.[serie],
        i.[consecutivo],
        (
            SELECT TOP 1 ipp.[firstName]
            FROM dbo.[InvoicesProduct] ip
            JOIN dbo.[InvoicesProductPasenger] ipp ON ipp.[invoiceProductId] = ip.[id]
            WHERE ip.[invoiceId] = i.[id] AND ipp.[firstName] IS NOT NULL AND ipp.[firstName] <> ''
        ) AS [paxFirstName],
        (
            SELECT TOP 1 ipp.[lastName]
            FROM dbo.[InvoicesProduct] ip
            JOIN dbo.[InvoicesProductPasenger] ipp ON ipp.[invoiceProductId] = ip.[id]
            WHERE ip.[invoiceId] = i.[id] AND ipp.[lastName] IS NOT NULL AND ipp.[lastName] <> ''
        ) AS [paxLastName],
        (
            SELECT TOP 1 ipp.[name]
            FROM dbo.[InvoicesProduct] ip
            JOIN dbo.[InvoicesProductPasenger] ipp ON ipp.[invoiceProductId] = ip.[id]
            WHERE ip.[invoiceId] = i.[id] AND ipp.[name] IS NOT NULL AND ipp.[name] <> ''
        ) AS [paxName],
        (
            SELECT TOP 1 ISNULL(prest.[name], prov.[name])
            FROM dbo.[InvoicesProduct] ip
            LEFT JOIN dbo.[Prestadora] prest ON ip.[prestadoraId] = prest.[id]
            LEFT JOIN dbo.[Provider] prov ON ip.[providerId] = prov.[id]
            WHERE ip.[invoiceId] = i.[id] AND (prest.[name] IS NOT NULL OR prov.[name] IS NOT NULL)
        ) AS [providerName],
        (
            SELECT MIN(ip.[checkInDate])
            FROM dbo.[InvoicesProduct] ip
            WHERE ip.[invoiceId] = i.[id]
        ) AS [checkInDate],
        (
            SELECT MAX(ip.[checkOutDate])
            FROM dbo.[InvoicesProduct] ip
            WHERE ip.[invoiceId] = i.[id]
        ) AS [checkOutDate]
    FROM dbo.[Invoices] i
    LEFT JOIN dbo.[Client] c ON i.[clientId] = c.[id]
    ORDER BY i.[date] DESC, i.[id] DESC;
END;
GO

GO


-- ==========================================
-- Procedimiento Standalone: spLimpiarMovimientosProduccion.sql
-- ==========================================

-- ============================================================================
-- AGENCIASNEW - LIMPIADOR DE MOVIMIENTOS EN SQL SERVER
-- Procedimiento: dbo.spLimpiarMovimientosProduccion
-- ============================================================================

IF OBJECT_ID('dbo.spLimpiarMovimientosProduccion', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spLimpiarMovimientosProduccion;
GO

CREATE PROCEDURE dbo.spLimpiarMovimientosProduccion
    @p_mensaje_resultado NVARCHAR(4000) = '' OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        DECLARE @tables TABLE (id INT IDENTITY(1,1), tableName NVARCHAR(128));
        
        -- Orden respetando dependencias de llaves foráneas
        INSERT INTO @tables (tableName) VALUES
        ('QuotationProductTax'), ('QuotationProductVariable'), ('QuotationProductPassenger'),
        ('QuotationProductPayment'), ('QuotationCombo'), ('QuotationInvoice'),
        ('QuotationStateHistory'), ('QuotationPrintCustomization'), ('QuotationManualService'),
        ('QuotationProduct'), ('Quotation'), 
        ('PreQuotationStateHistory'), ('PreQuotation'),
        ('InvoicesProductTax'), ('InvoicesProductVariable'), ('InvoicesProductPasenger'),
        ('InvoicesProductPayment'), ('InvoicesProductCombo'), ('InvoicesProductItinerary'),
        ('InvoicesProduct'), ('Invoices'), ('Invoice'),
        ('BookingProductGDS'), ('BookingProductItineraryGDS'), ('BookingProductPassangerGDS'),
        ('BookingProductTaxGDS'), ('BookingProductVariableGDS'), ('BookingProductFEEGDS'),
        ('BookingProductPaymentGDS'), ('BookingsGDSInvoiceAuto'), ('BookingGDSInvoiceAutoLog'),
        ('BranchGDSInvoiceAuto'), ('BookingsGDS_log'), ('BookingGDS'),
        ('SystemLog'), ('ExecutionPreset'), ('ExecutionProcedure'), ('Attachment'),
        ('EquivalenciasInterfaces_Log');

        DECLARE @tbl NVARCHAR(128);
        DECLARE @sqlCmd NVARCHAR(MAX);
        DECLARE curTbl CURSOR LOCAL FAST_FORWARD FOR SELECT tableName FROM @tables ORDER BY id ASC;
        OPEN curTbl;
        FETCH NEXT FROM curTbl INTO @tbl;
        WHILE @@FETCH_STATUS = 0
        BEGIN
            IF OBJECT_ID('dbo.' + @tbl, 'U') IS NOT NULL
            BEGIN
                SET @sqlCmd = N'DELETE FROM dbo.[' + @tbl + N'];';
                EXEC sp_executesql @sqlCmd;

                IF OBJECTPROPERTY(OBJECT_ID('dbo.' + @tbl), 'TableHasIdentity') = 1
                BEGIN
                    BEGIN TRY
                        SET @sqlCmd = N'DBCC CHECKIDENT (''dbo.[' + @tbl + N']'', RESEED, 0) WITH NO_INFOMSGS;';
                        EXEC sp_executesql @sqlCmd;
                    END TRY
                    BEGIN CATCH
                    END CATCH;
                END;
            END;
            FETCH NEXT FROM curTbl INTO @tbl;
        END;
        CLOSE curTbl;
        DEALLOCATE curTbl;

        IF OBJECT_ID('dbo.TransactionConsecutive', 'U') IS NOT NULL
        BEGIN
            UPDATE dbo.[TransactionConsecutive]
            SET [currentNumber] = COALESCE([initialNumber], 1);
        END;

        SET @p_mensaje_resultado = 'SUCCESS: Tablas de movimientos vaciadas e IDENTITIES/consecutivos reiniciados a 1 en SQL Server.';
    END TRY
    BEGIN CATCH
        SET @p_mensaje_resultado = 'ERROR: ' + ERROR_MESSAGE();
    END CATCH;
END
GO

GO


-- ==========================================
-- Procedimiento Standalone: spMaestroImportar.sql
-- ==========================================

-- ============================================================================
-- AGENCIASNEW - IMPORTACION MASIVA DE MAESTROS EN SQL SERVER
-- Procedimiento: dbo.spMaestroImportar
-- ============================================================================

IF OBJECT_ID('dbo.spMaestroImportar', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spMaestroImportar;
GO

CREATE PROCEDURE dbo.spMaestroImportar
    @p_tipo NVARCHAR(100),
    @p_text_data NVARCHAR(MAX),
    @p_acting_user_id INT = 1,
    @p_mensaje_resultado NVARCHAR(4000) = '' OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    
    DECLARE @v_count INT = 0;
    DECLARE @v_errors NVARCHAR(MAX) = '';
    DECLARE @c_line NVARCHAR(MAX);
    DECLARE @pos INT, @nextPos INT;
    
    -- Variables para columnas
    DECLARE @col1 NVARCHAR(500), @col2 NVARCHAR(500), @col3 NVARCHAR(500), 
            @col4 NVARCHAR(500), @col5 NVARCHAR(500), @col6 NVARCHAR(500);
    DECLARE @v_branch_id INT, @v_provider_id INT, @v_prov_type_id INT;

    -- Cursor manual sobre las líneas (\n)
    DECLARE @lines TABLE (id INT IDENTITY(1,1), lineText NVARCHAR(MAX));
    
    -- Separar líneas por LF / CRLF
    SET @p_text_data = REPLACE(@p_text_data, CHAR(13), '');
    
    INSERT INTO @lines (lineText)
    SELECT value FROM STRING_SPLIT(@p_text_data, CHAR(10))
    WHERE RTRIM(LTRIM(value)) <> '';

    DECLARE curLines CURSOR LOCAL FAST_FORWARD FOR 
    SELECT lineText FROM @lines ORDER BY id ASC;

    OPEN curLines;
    FETCH NEXT FROM curLines INTO @c_line;

    WHILE @@FETCH_STATUS = 0
    BEGIN
        BEGIN TRY
            SET @c_line = RTRIM(LTRIM(@c_line));
            IF @c_line <> ''
            BEGIN
                -- Parsear columnas delimitadas por '^'
                SET @col1 = NULL; SET @col2 = NULL; SET @col3 = NULL;
                SET @col4 = NULL; SET @col5 = NULL; SET @col6 = NULL;

                -- Extracción de hasta 6 columnas por '^'
                DECLARE @c_idx INT = 1;
                DECLARE @c_part NVARCHAR(MAX);
                DECLARE @c_remain NVARCHAR(MAX) = @c_line + '^';
                
                WHILE CHARINDEX('^', @c_remain) > 0 AND @c_idx <= 6
                BEGIN
                    SET @c_part = SUBSTRING(@c_remain, 1, CHARINDEX('^', @c_remain) - 1);
                    SET @c_remain = SUBSTRING(@c_remain, CHARINDEX('^', @c_remain) + 1, LEN(@c_remain));

                    IF @c_idx = 1 SET @col1 = RTRIM(LTRIM(@c_part));
                    ELSE IF @c_idx = 2 SET @col2 = RTRIM(LTRIM(@c_part));
                    ELSE IF @c_idx = 3 SET @col3 = RTRIM(LTRIM(@c_part));
                    ELSE IF @c_idx = 4 SET @col4 = RTRIM(LTRIM(@c_part));
                    ELSE IF @c_idx = 5 SET @col5 = RTRIM(LTRIM(@c_part));
                    ELSE IF @c_idx = 6 SET @col6 = RTRIM(LTRIM(@c_part));

                    SET @c_idx = @c_idx + 1;
                END

                -- Procesar según tipo de maestro
                IF @p_tipo = 'sucursales'
                BEGIN
                    -- col1: code, col2: name
                    IF @col1 IS NOT NULL AND @col2 IS NOT NULL
                    BEGIN
                        IF EXISTS (SELECT 1 FROM dbo.[Branch] WHERE LOWER([code]) = LOWER(@col1))
                            UPDATE dbo.[Branch] SET [name] = @col2, [updatedAt] = GETDATE() WHERE LOWER([code]) = LOWER(@col1);
                        ELSE
                            INSERT INTO dbo.[Branch] ([code], [name], [createdAt], [updatedAt]) VALUES (@col1, @col2, GETDATE(), GETDATE());
                        SET @v_count = @v_count + 1;
                    END
                END
                ELSE IF @p_tipo = 'implants'
                BEGIN
                    -- col1: code, col2: name, col3: branchCode
                    IF @col1 IS NOT NULL AND @col2 IS NOT NULL
                    BEGIN
                        SET @v_branch_id = NULL;
                        IF @col3 IS NOT NULL AND @col3 <> ''
                            SELECT TOP 1 @v_branch_id = id FROM dbo.[Branch] WHERE LOWER([code]) = LOWER(@col3);

                        IF EXISTS (SELECT 1 FROM dbo.[Implant] WHERE LOWER([code]) = LOWER(@col1))
                            UPDATE dbo.[Implant] SET [name] = @col2, [branchId] = @v_branch_id, [updatedAt] = GETDATE() WHERE LOWER([code]) = LOWER(@col1);
                        ELSE
                            INSERT INTO dbo.[Implant] ([code], [name], [branchId], [createdAt], [updatedAt]) VALUES (@col1, @col2, @v_branch_id, GETDATE(), GETDATE());
                        SET @v_count = @v_count + 1;
                    END
                END
                ELSE IF @p_tipo = 'vendedores'
                BEGIN
                    -- col1: name, col2: email, col3: code
                    IF @col1 IS NOT NULL
                    BEGIN
                        IF @col3 IS NOT NULL AND @col3 <> ''
                        BEGIN
                            IF EXISTS (SELECT 1 FROM dbo.[Seller] WHERE LOWER([code]) = LOWER(@col3))
                                UPDATE dbo.[Seller] SET [name] = @col1, [email] = NULLIF(@col2, ''), [updatedAt] = GETDATE() WHERE LOWER([code]) = LOWER(@col3);
                            ELSE
                                INSERT INTO dbo.[Seller] ([code], [name], [email], [createdAt], [updatedAt]) VALUES (@col3, @col1, NULLIF(@col2, ''), GETDATE(), GETDATE());
                        END
                        ELSE
                        BEGIN
                            INSERT INTO dbo.[Seller] ([name], [email], [createdAt], [updatedAt]) VALUES (@col1, NULLIF(@col2, ''), GETDATE(), GETDATE());
                        END
                        SET @v_count = @v_count + 1;
                    END
                END
                ELSE IF @p_tipo = 'tiqueteadores'
                BEGIN
                    -- col1: name, col2: email, col3: code
                    IF @col1 IS NOT NULL
                    BEGIN
                        IF @col3 IS NOT NULL AND @col3 <> ''
                        BEGIN
                            IF EXISTS (SELECT 1 FROM dbo.[TicketPrinter] WHERE LOWER([code]) = LOWER(@col3))
                                UPDATE dbo.[TicketPrinter] SET [name] = @col1, [email] = NULLIF(@col2, ''), [updatedAt] = GETDATE() WHERE LOWER([code]) = LOWER(@col3);
                            ELSE
                                INSERT INTO dbo.[TicketPrinter] ([code], [name], [email], [createdAt], [updatedAt]) VALUES (@col3, @col1, NULLIF(@col2, ''), GETDATE(), GETDATE());
                        END
                        ELSE
                        BEGIN
                            INSERT INTO dbo.[TicketPrinter] ([name], [email], [createdAt], [updatedAt]) VALUES (@col1, NULLIF(@col2, ''), GETDATE(), GETDATE());
                        END
                        SET @v_count = @v_count + 1;
                    END
                END
                ELSE IF @p_tipo = 'impuestos'
                BEGIN
                    -- col1: code, col2: name, col3: type, col4: valueType, col5: value, col6: inNationality
                    IF @col2 IS NOT NULL AND @col3 IS NOT NULL
                    BEGIN
                        DECLARE @v_val FLOAT = TRY_CAST(@col5 AS FLOAT);
                        DECLARE @v_inNat INT = ISNULL(TRY_CAST(@col6 AS INT), 1);

                        IF @col1 IS NOT NULL AND @col1 <> '' AND EXISTS (SELECT 1 FROM dbo.[ChargeAndTax] WHERE LOWER([code]) = LOWER(@col1))
                            UPDATE dbo.[ChargeAndTax] SET [name] = @col2, [type] = @col3, [valueType] = @col4, [value] = @v_val, [inNationality] = @v_inNat, [updatedAt] = GETDATE() WHERE LOWER([code]) = LOWER(@col1);
                        ELSE
                            INSERT INTO dbo.[ChargeAndTax] ([code], [name], [type], [valueType], [value], [isEditable], [inNationality], [createdAt], [updatedAt]) 
                            VALUES (@col1, @col2, @col3, @col4, @v_val, 1, @v_inNat, GETDATE(), GETDATE());
                        SET @v_count = @v_count + 1;
                    END
                END
                ELSE IF @p_tipo = 'clientes'
                BEGIN
                    -- col1: document, col2: name, col3: contactInfo, col4: address
                    IF @col1 IS NOT NULL AND @col2 IS NOT NULL
                    BEGIN
                        IF EXISTS (SELECT 1 FROM dbo.[Client] WHERE LOWER([document]) = LOWER(@col1))
                            UPDATE dbo.[Client] SET [name] = @col2, [contactInfo] = @col3, [address] = @col4, [updatedAt] = GETDATE() WHERE LOWER([document]) = LOWER(@col1);
                        ELSE
                            INSERT INTO dbo.[Client] ([document], [name], [contactInfo], [address], [createdAt], [updatedAt]) VALUES (@col1, @col2, @col3, @col4, GETDATE(), GETDATE());
                        SET @v_count = @v_count + 1;
                    END
                END
                ELSE IF @p_tipo = 'proveedores'
                BEGIN
                    -- col1: code, col2: name, col3: contactInfo, col4: providerTypeCode, col5: airlineCode, col6: sigla
                    IF @col2 IS NOT NULL OR @col1 IS NOT NULL
                    BEGIN
                        SET @v_prov_type_id = NULL;
                        IF @col4 IS NOT NULL AND @col4 <> ''
                            SELECT TOP 1 @v_prov_type_id = id FROM dbo.[ProviderType] WHERE LOWER([code]) = LOWER(@col4) OR LOWER([name]) = LOWER(@col4);

                        IF @col1 IS NOT NULL AND @col1 <> '' AND EXISTS (SELECT 1 FROM dbo.[Provider] WHERE LOWER([code]) = LOWER(@col1))
                            UPDATE dbo.[Provider] SET [name] = @col2, [contactInfo] = @col3, [providerTypeId] = ISNULL(@v_prov_type_id, [providerTypeId]), [airlineCode] = ISNULL(@col5, [airlineCode]), [sigla] = ISNULL(@col6, [sigla]), [updatedAt] = GETDATE() WHERE LOWER([code]) = LOWER(@col1);
                        ELSE
                            INSERT INTO dbo.[Provider] ([code], [name], [contactInfo], [providerTypeId], [airlineCode], [sigla], [createdAt], [updatedAt]) VALUES (@col1, @col2, @col3, @v_prov_type_id, @col5, @col6, GETDATE(), GETDATE());
                        SET @v_count = @v_count + 1;
                    END
                END
                ELSE IF @p_tipo = 'tipos-proveedores'
                BEGIN
                    -- col1: code, col2: name, col3: isAirline
                    IF @col1 IS NOT NULL AND @col2 IS NOT NULL
                    BEGIN
                        DECLARE @v_isAir BIT = CASE WHEN UPPER(@col3) IN ('SI', 'S', 'TRUE', '1') THEN 1 ELSE 0 END;
                        IF EXISTS (SELECT 1 FROM dbo.[ProviderType] WHERE LOWER([code]) = LOWER(@col1))
                            UPDATE dbo.[ProviderType] SET [name] = @col2, [isAirline] = @v_isAir, [updatedAt] = GETDATE() WHERE LOWER([code]) = LOWER(@col1);
                        ELSE
                            INSERT INTO dbo.[ProviderType] ([code], [name], [isAirline], [active], [createdAt], [updatedAt]) VALUES (@col1, @col2, @v_isAir, 1, GETDATE(), GETDATE());
                        SET @v_count = @v_count + 1;
                    END
                END
                ELSE IF @p_tipo = 'productos'
                BEGIN
                    -- col1: description, col2: basePrice, col3: code, col4: type, col5: billingConcept, col6: serviceType
                    IF @col1 IS NOT NULL
                    BEGIN
                        DECLARE @v_price FLOAT = TRY_CAST(@col2 AS FLOAT);
                        DECLARE @v_type NVARCHAR(50) = ISNULL(@col4, 'SERVICE');

                        IF @col3 IS NOT NULL AND @col3 <> '' AND EXISTS (SELECT 1 FROM dbo.[Product] WHERE LOWER([code]) = LOWER(@col3))
                            UPDATE dbo.[Product] SET [type] = @v_type, [description] = @col1, [basePrice] = @v_price, [billingConcept] = @col5, [serviceType] = @col6, [updatedAt] = GETDATE() WHERE LOWER([code]) = LOWER(@col3);
                        ELSE
                            INSERT INTO dbo.[Product] ([code], [type], [description], [basePrice], [billingConcept], [serviceType], [createdAt], [updatedAt]) VALUES (@col3, @v_type, @col1, @v_price, @col5, @col6, GETDATE(), GETDATE());
                        SET @v_count = @v_count + 1;
                    END
                END
                ELSE IF @p_tipo = 'prestadoras'
                BEGIN
                    -- col1: name, col2: providerCode, col3: code, col4: category, col5: location, col6: type
                    IF @col1 IS NOT NULL
                    BEGIN
                        SET @v_provider_id = NULL;
                        IF @col2 IS NOT NULL AND @col2 <> ''
                            SELECT TOP 1 @v_provider_id = id FROM dbo.[Provider] WHERE LOWER([code]) = LOWER(@col2) OR LOWER([name]) = LOWER(@col2);

                        DECLARE @v_pType NVARCHAR(50) = ISNULL(@col6, 'HOTEL');

                        IF @col3 IS NOT NULL AND @col3 <> '' AND EXISTS (SELECT 1 FROM dbo.[Prestadora] WHERE LOWER([code]) = LOWER(@col3))
                            UPDATE dbo.[Prestadora] SET [name] = @col1, [providerId] = @v_provider_id, [category] = @col4, [location] = @col5, [type] = @v_pType, [updatedAt] = GETDATE() WHERE LOWER([code]) = LOWER(@col3);
                        ELSE
                            INSERT INTO dbo.[Prestadora] ([name], [providerId], [code], [category], [location], [type], [createdAt], [updatedAt]) VALUES (@col1, @v_provider_id, @col3, @col4, @col5, @v_pType, GETDATE(), GETDATE());
                        SET @v_count = @v_count + 1;
                    END
                END
                ELSE IF @p_tipo = 'variables'
                BEGIN
                    -- col1: code, col2: name
                    IF @col1 IS NOT NULL AND @col2 IS NOT NULL
                    BEGIN
                        IF EXISTS (SELECT 1 FROM dbo.[MasterVariable] WHERE LOWER([code]) = LOWER(@col1))
                            UPDATE dbo.[MasterVariable] SET [name] = @col2, [updatedAt] = GETDATE() WHERE LOWER([code]) = LOWER(@col1);
                        ELSE
                            INSERT INTO dbo.[MasterVariable] ([code], [name], [createdAt], [updatedAt]) VALUES (@col1, @col2, GETDATE(), GETDATE());
                        SET @v_count = @v_count + 1;
                    END
                END
                ELSE IF @p_tipo = 'parametros'
                BEGIN
                    -- col1: code, col2: name, col3: value
                    IF @col1 IS NOT NULL AND @col2 IS NOT NULL
                    BEGIN
                        IF EXISTS (SELECT 1 FROM dbo.[SystemParameter] WHERE LOWER([code]) = LOWER(@col1))
                            UPDATE dbo.[SystemParameter] SET [name] = @col2, [value] = @col3, [updatedAt] = GETDATE() WHERE LOWER([code]) = LOWER(@col1);
                        ELSE
                            INSERT INTO dbo.[SystemParameter] ([code], [name], [value], [createdAt], [updatedAt]) VALUES (@col1, @col2, @col3, GETDATE(), GETDATE());
                        SET @v_count = @v_count + 1;
                    END
                END

            END
        END TRY
        BEGIN CATCH
            SET @v_errors = @v_errors + 'Error en fila [' + ISNULL(@c_line, '') + ']: ' + ERROR_MESSAGE() + '; ';
        END CATCH

        FETCH NEXT FROM curLines INTO @c_line;
    END

    CLOSE curLines;
    DEALLOCATE curLines;

    SET @p_mensaje_resultado = 'SUCCESS: Registros procesados: ' + CAST(@v_count AS NVARCHAR(20)) + '. ' + ISNULL(@v_errors, '');
END
GO

GO


-- ==========================================
-- Procedimiento Standalone: spObtenerSiguienteConsecutivo.sql
-- ==========================================

IF OBJECT_ID('dbo.spObtenerSiguienteConsecutivo', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spObtenerSiguienteConsecutivo;
GO

CREATE PROCEDURE dbo.spObtenerSiguienteConsecutivo
    @p_transaction_type NVARCHAR(50),
    @p_branch_id INT = NULL,
    @p_implant_id INT = NULL,
    @p_formatted_consecutive NVARCHAR(100) = NULL OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    
    DECLARE @v_norm_type NVARCHAR(50) = UPPER(LTRIM(RTRIM(ISNULL(@p_transaction_type, 'INVOICE'))));
    DECLARE @v_id INT = NULL;
    DECLARE @v_next_val INT = NULL;
    DECLARE @v_prefix NVARCHAR(20) = '';
    DECLARE @v_padding INT = 0;
    DECLARE @v_num_str NVARCHAR(50);
    
    -- 1. Buscar en TransactionConsecutive si la tabla existe
    IF OBJECT_ID('dbo.TransactionConsecutive', 'U') IS NOT NULL
    BEGIN
        SELECT TOP 1 
            @v_id = id,
            @v_next_val = ISNULL(currentNumber, ISNULL(initialNumber, 1)),
            @v_prefix = ISNULL(LTRIM(RTRIM(prefix)), ''),
            @v_padding = ISNULL(padding, 0)
        FROM dbo.[TransactionConsecutive] WITH (UPDLOCK, ROWLOCK)
        WHERE isActive = 1
          AND (
              UPPER(transactionType) = @v_norm_type
              OR (@v_norm_type IN ('INVOICE', 'FACTURA', 'FACTURACION', 'FACTURACION ELECTRONICA') AND UPPER(transactionType) IN ('INVOICE', 'FACTURA', 'FACTURACION', 'FACTURACION ELECTRONICA'))
              OR (@v_norm_type IN ('QUOTATION', 'COTIZACION') AND UPPER(transactionType) IN ('QUOTATION', 'COTIZACION'))
              OR (@v_norm_type IN ('PREQUOTATION', 'PRECOTIZACION') AND UPPER(transactionType) IN ('PREQUOTATION', 'PRECOTIZACION'))
              OR (@v_norm_type IN ('CREDIT_NOTE', 'NOTA_CREDITO') AND UPPER(transactionType) IN ('CREDIT_NOTE', 'NOTA_CREDITO'))
          )
          AND (@p_branch_id IS NULL OR branchId IS NULL OR branchId = @p_branch_id)
          AND (@p_implant_id IS NULL OR implantId IS NULL OR implantId = @p_implant_id)
        ORDER BY 
            CASE WHEN @p_implant_id IS NOT NULL AND implantId = @p_implant_id THEN 1 WHEN implantId IS NOT NULL THEN 3 ELSE 2 END,
            CASE WHEN @p_branch_id IS NOT NULL AND branchId = @p_branch_id THEN 1 WHEN branchId IS NOT NULL THEN 3 ELSE 2 END,
            id ASC;
    END;
        
    IF @v_id IS NOT NULL
    BEGIN
        UPDATE dbo.[TransactionConsecutive]
        SET currentNumber = currentNumber + 1,
            updatedAt = GETDATE()
        WHERE id = @v_id;
    END
    ELSE
    BEGIN
        SET @v_prefix = CASE 
            WHEN @v_norm_type IN ('QUOTATION', 'COTIZACION') THEN 'COT'
            WHEN @v_norm_type IN ('INVOICE', 'FACTURA', 'FACTURACION') THEN 'FAC'
            WHEN @v_norm_type IN ('CREDIT_NOTE', 'NOTA_CREDITO') THEN 'NC'
            ELSE 'DOC'
        END;
        
        IF @v_norm_type IN ('QUOTATION', 'COTIZACION')
        BEGIN
            IF OBJECT_ID('dbo.Quotation', 'U') IS NOT NULL
                SELECT @v_next_val = ISNULL(MAX(id), 0) + 1 FROM dbo.[Quotation];
            ELSE
                SET @v_next_val = 1;
        END
        ELSE
        BEGIN
            IF OBJECT_ID('dbo.Invoices', 'U') IS NOT NULL
                SELECT @v_next_val = ISNULL(MAX(id), 0) + 1 FROM dbo.[Invoices];
            ELSE
                SET @v_next_val = 1;
        END;
    END;
    
    SET @v_num_str = CAST(ISNULL(@v_next_val, 1) AS NVARCHAR(50));
    IF @v_padding > 0 AND LEN(@v_num_str) < @v_padding
        SET @v_num_str = RIGHT(REPLICATE('0', @v_padding) + @v_num_str, @v_padding);
        
    IF @v_prefix <> ''
    BEGIN
        IF RIGHT(@v_prefix, 1) IN ('-', '/')
            SET @p_formatted_consecutive = @v_prefix + @v_num_str;
        ELSE
            SET @p_formatted_consecutive = @v_prefix + '-' + @v_num_str;
    END
    ELSE
        SET @p_formatted_consecutive = @v_num_str;
END;
GO

GO


-- ==========================================
-- Procedimiento Standalone: spQuotationStateActualizar.sql
-- ==========================================

IF OBJECT_ID('dbo.spQuotationStateActualizar', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spQuotationStateActualizar;
GO

CREATE PROCEDURE dbo.spQuotationStateActualizar
    @p_id INT,
    @p_code NVARCHAR(50),
    @p_name NVARCHAR(100),
    @p_color NVARCHAR(50) = NULL,
    @p_isActive BIT = NULL,
    @p_acting_user_id INT = NULL,
    @p_mensaje_resultado NVARCHAR(MAX) OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        SET @p_code = UPPER(LTRIM(RTRIM(@p_code)));
        SET @p_name = LTRIM(RTRIM(@p_name));

        IF NOT EXISTS (SELECT 1 FROM dbo.[QuotationState] WHERE [id] = @p_id)
        BEGIN
            SET @p_mensaje_resultado = N'ERROR: El estado con ID ' + CAST(@p_id AS NVARCHAR(20)) + N' no existe.';
            RETURN;
        END

        IF @p_code IS NOT NULL AND @p_code <> '' AND EXISTS (SELECT 1 FROM dbo.[QuotationState] WHERE [code] = @p_code AND [id] <> @p_id)
        BEGIN
            SET @p_mensaje_resultado = N'ERROR: El código "' + @p_code + N'" ya existe.';
            RETURN;
        END

        UPDATE dbo.[QuotationState]
        SET [code] = CASE WHEN @p_code IS NOT NULL AND @p_code <> '' THEN @p_code ELSE [code] END,
            [name] = CASE WHEN @p_name IS NOT NULL AND @p_name <> '' THEN @p_name ELSE [name] END,
            [color] = ISNULL(@p_color, [color]),
            [isActive] = ISNULL(@p_isActive, [isActive])
        WHERE [id] = @p_id;

        SET @p_mensaje_resultado = N'SUCCESS: Estado de cotización actualizado correctamente.';
    END TRY
    BEGIN CATCH
        SET @p_mensaje_resultado = N'ERROR: ' + ERROR_MESSAGE();
    END CATCH
END
GO

GO


-- ==========================================
-- Procedimiento Standalone: spQuotationStateCrear.sql
-- ==========================================

IF OBJECT_ID('dbo.spQuotationStateCrear', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spQuotationStateCrear;
GO

CREATE PROCEDURE dbo.spQuotationStateCrear
    @p_code NVARCHAR(50),
    @p_name NVARCHAR(100),
    @p_color NVARCHAR(50) = 'blue',
    @p_isActive BIT = 1,
    @p_acting_user_id INT = NULL,
    @p_id INT OUTPUT,
    @p_mensaje_resultado NVARCHAR(MAX) OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        SET @p_code = UPPER(LTRIM(RTRIM(@p_code)));
        SET @p_name = LTRIM(RTRIM(@p_name));

        IF @p_code IS NULL OR @p_code = ''
        BEGIN
            SET @p_mensaje_resultado = N'ERROR: El código es obligatorio.';
            RETURN;
        END

        IF @p_name IS NULL OR @p_name = ''
        BEGIN
            SET @p_mensaje_resultado = N'ERROR: El nombre es obligatorio.';
            RETURN;
        END

        IF EXISTS (SELECT 1 FROM dbo.[QuotationState] WHERE [code] = @p_code)
        BEGIN
            SET @p_mensaje_resultado = N'ERROR: El código "' + @p_code + N'" ya existe.';
            RETURN;
        END

        INSERT INTO dbo.[QuotationState] ([code], [name], [color], [isActive])
        VALUES (@p_code, @p_name, ISNULL(@p_color, 'blue'), ISNULL(@p_isActive, 1));

        SET @p_id = SCOPE_IDENTITY();
        SET @p_mensaje_resultado = N'SUCCESS: Estado de cotización creado correctamente.';
    END TRY
    BEGIN CATCH
        SET @p_mensaje_resultado = N'ERROR: ' + ERROR_MESSAGE();
    END CATCH
END
GO

GO


-- ==========================================
-- Procedimiento Standalone: spQuotationStateEliminar.sql
-- ==========================================

IF OBJECT_ID('dbo.spQuotationStateEliminar', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spQuotationStateEliminar;
GO

CREATE PROCEDURE dbo.spQuotationStateEliminar
    @p_id INT,
    @p_acting_user_id INT = NULL,
    @p_mensaje_resultado NVARCHAR(MAX) OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        IF NOT EXISTS (SELECT 1 FROM dbo.[QuotationState] WHERE [id] = @p_id)
        BEGIN
            SET @p_mensaje_resultado = N'ERROR: El estado con ID ' + CAST(@p_id AS NVARCHAR(20)) + N' no existe.';
            RETURN;
        END

        DELETE FROM dbo.[QuotationState] WHERE [id] = @p_id;

        SET @p_mensaje_resultado = N'SUCCESS: Estado de cotización eliminado correctamente.';
    END TRY
    BEGIN CATCH
        SET @p_mensaje_resultado = N'ERROR: ' + ERROR_MESSAGE();
    END CATCH
END
GO

GO


PRINT 'Procedimientos almacenados y funciones T-SQL compiladas exitosamente.';
