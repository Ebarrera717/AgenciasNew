-- ============================================================================
-- Motor Transversal de Generación Automática de Productos (SQL Server)
-- Incremental y no destructivo. Compatible con bases existentes.
-- ============================================================================

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'AutoProductRule' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    CREATE TABLE dbo.[AutoProductRule] (
        [id] INT IDENTITY(1,1) PRIMARY KEY,
        [code] NVARCHAR(60) NOT NULL UNIQUE,
        [name] NVARCHAR(160) NOT NULL,
        [scope] NVARCHAR(20) NOT NULL CONSTRAINT DF_AutoProductRule_scope DEFAULT N'GENERAL',
        [clientId] INT NULL,
        [baseProductId] INT NOT NULL,
        [isExempt] BIT NOT NULL CONSTRAINT DF_AutoProductRule_isExempt DEFAULT 0,
        [serviceType] NVARCHAR(100) NULL,
        [paymentMethod] NVARCHAR(100) NULL,
        [airlineCode] NVARCHAR(40) NULL,
        [nationality] INT NULL,
        [tourCode] NVARCHAR(80) NULL,
        [branchId] INT NULL,
        [implantId] INT NULL,
        [itineraryType] NVARCHAR(20) NULL,
        [isReviewed] BIT NULL,
        [isEmd] BIT NULL,
        [isExemptTax] BIT NULL,
        [currency] NVARCHAR(20) NULL,
        [validFrom] DATETIME2 NULL,
        [validTo] DATETIME2 NULL,
        [priority] INT NOT NULL CONSTRAINT DF_AutoProductRule_priority DEFAULT 100,
        [isActive] BIT NOT NULL CONSTRAINT DF_AutoProductRule_isActive DEFAULT 1,
        [notes] NVARCHAR(MAX) NULL,
        [createdBy] INT NULL,
        [updatedBy] INT NULL,
        [createdAt] DATETIME2 NOT NULL CONSTRAINT DF_AutoProductRule_createdAt DEFAULT GETDATE(),
        [updatedAt] DATETIME2 NOT NULL CONSTRAINT DF_AutoProductRule_updatedAt DEFAULT GETDATE()
    );
END;

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'AutoProductRuleItem' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    CREATE TABLE dbo.[AutoProductRuleItem] (
        [id] INT IDENTITY(1,1) PRIMARY KEY,
        [ruleId] INT NOT NULL CONSTRAINT FK_AutoProductRuleItem_Rule FOREIGN KEY REFERENCES dbo.[AutoProductRule]([id]) ON DELETE CASCADE,
        [generatedProductId] INT NOT NULL,
        [calculationType] NVARCHAR(20) NOT NULL CONSTRAINT DF_AutoProductRuleItem_calcType DEFAULT N'FIXED',
        [fixedValue] FLOAT NOT NULL CONSTRAINT DF_AutoProductRuleItem_fixedValue DEFAULT 0,
        [percentage] FLOAT NOT NULL CONSTRAINT DF_AutoProductRuleItem_percentage DEFAULT 0,
        [calculationBase] NVARCHAR(20) NOT NULL CONSTRAINT DF_AutoProductRuleItem_calcBase DEFAULT N'FARE',
        [currency] NVARCHAR(20) NULL,
        [quantity] INT NOT NULL CONSTRAINT DF_AutoProductRuleItem_qty DEFAULT 1,
        [conditionsJson] NVARCHAR(MAX) NULL,
        [isActive] BIT NOT NULL CONSTRAINT DF_AutoProductRuleItem_isActive DEFAULT 1,
        [createdAt] DATETIME2 NOT NULL CONSTRAINT DF_AutoProductRuleItem_createdAt DEFAULT GETDATE(),
        [updatedAt] DATETIME2 NOT NULL CONSTRAINT DF_AutoProductRuleItem_updatedAt DEFAULT GETDATE()
    );
END;

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'AutoProductRuleRange' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    CREATE TABLE dbo.[AutoProductRuleRange] (
        [id] INT IDENTITY(1,1) PRIMARY KEY,
        [ruleItemId] INT NOT NULL CONSTRAINT FK_AutoProductRuleRange_Item FOREIGN KEY REFERENCES dbo.[AutoProductRuleItem]([id]) ON DELETE CASCADE,
        [minValue] FLOAT NOT NULL CONSTRAINT DF_AutoProductRuleRange_min DEFAULT 0,
        [maxValue] FLOAT NULL,
        [valueType] NVARCHAR(20) NOT NULL CONSTRAINT DF_AutoProductRuleRange_valType DEFAULT N'FIXED',
        [value] FLOAT NOT NULL CONSTRAINT DF_AutoProductRuleRange_val DEFAULT 0,
        [label] NVARCHAR(160) NULL
    );
END;

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'AutoProductRuleHistory' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    CREATE TABLE dbo.[AutoProductRuleHistory] (
        [id] INT IDENTITY(1,1) PRIMARY KEY,
        [ruleId] INT NULL,
        [ruleCode] NVARCHAR(60) NULL,
        [action] NVARCHAR(30) NOT NULL,
        [previousData] NVARCHAR(MAX) NULL,
        [newData] NVARCHAR(MAX) NULL,
        [userId] INT NULL,
        [createdAt] DATETIME2 NOT NULL CONSTRAINT DF_AutoProductRuleHistory_createdAt DEFAULT GETDATE()
    );
END;

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'AutoProductGenerationLog' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    CREATE TABLE dbo.[AutoProductGenerationLog] (
        [id] INT IDENTITY(1,1) PRIMARY KEY,
        [invoiceId] INT NULL,
        [sourceInvoiceProductId] INT NULL,
        [generatedInvoiceProductId] INT NULL,
        [ruleId] INT NULL,
        [ruleItemId] INT NULL,
        [clientId] INT NULL,
        [baseProductId] INT NULL,
        [generatedProductId] INT NULL,
        [calculatedAmount] FLOAT NOT NULL CONSTRAINT DF_AutoProductGenerationLog_amt DEFAULT 0,
        [currency] NVARCHAR(20) NULL,
        [userId] INT NULL,
        [createdAt] DATETIME2 NOT NULL CONSTRAINT DF_AutoProductGenerationLog_createdAt DEFAULT GETDATE()
    );
END;

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProduct') AND name = 'isAutoGenerated')
    ALTER TABLE dbo.[InvoicesProduct] ADD [isAutoGenerated] BIT NULL CONSTRAINT DF_InvoicesProduct_isAutoGenerated DEFAULT 0;

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProduct') AND name = 'autoRuleId')
    ALTER TABLE dbo.[InvoicesProduct] ADD [autoRuleId] INT NULL;

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.InvoicesProduct') AND name = 'sourceProductLineKey')
    ALTER TABLE dbo.[InvoicesProduct] ADD [sourceProductLineKey] NVARCHAR(120) NULL;

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_AutoProductRule_base_scope' AND object_id = OBJECT_ID('dbo.AutoProductRule'))
    CREATE INDEX idx_AutoProductRule_base_scope ON dbo.[AutoProductRule] ([baseProductId], [scope], [isActive]);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_AutoProductRule_client' AND object_id = OBJECT_ID('dbo.AutoProductRule'))
    CREATE INDEX idx_AutoProductRule_client ON dbo.[AutoProductRule] ([clientId], [isActive]);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_AutoProductRuleItem_rule' AND object_id = OBJECT_ID('dbo.AutoProductRuleItem'))
    CREATE INDEX idx_AutoProductRuleItem_rule ON dbo.[AutoProductRuleItem] ([ruleId], [isActive]);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_AutoProductRuleRange_item' AND object_id = OBJECT_ID('dbo.AutoProductRuleRange'))
    CREATE INDEX idx_AutoProductRuleRange_item ON dbo.[AutoProductRuleRange] ([ruleItemId]);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_AutoProductRuleHistory_rule' AND object_id = OBJECT_ID('dbo.AutoProductRuleHistory'))
    CREATE INDEX idx_AutoProductRuleHistory_rule ON dbo.[AutoProductRuleHistory] ([ruleId], [createdAt] DESC);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_AutoProductGenerationLog_inv' AND object_id = OBJECT_ID('dbo.AutoProductGenerationLog'))
    CREATE INDEX idx_AutoProductGenerationLog_inv ON dbo.[AutoProductGenerationLog] ([invoiceId]);
