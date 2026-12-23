-- Maestro de Clasificaciones / Plantillas Contables (SQL Server)
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'AccountingClassification' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    CREATE TABLE dbo.[AccountingClassification] (
        [id] INT IDENTITY(1,1) PRIMARY KEY,
        [code] NVARCHAR(40) NOT NULL,
        [name] NVARCHAR(150) NOT NULL,
        [treatment] NVARCHAR(20) NOT NULL CONSTRAINT DF_AccClass_treatment DEFAULT 'OWN', -- OWN / INTERMEDIARY / MIXED
        [incomeAccount] NVARCHAR(30) NULL,
        [costAccount] NVARCHAR(30) NULL,
        [thirdPartyAccount] NVARCHAR(30) NULL,
        [description] NVARCHAR(300) NULL,
        [isDefault] BIT NOT NULL CONSTRAINT DF_AccClass_isDefault DEFAULT 0,
        [isActive] BIT NOT NULL CONSTRAINT DF_AccClass_isActive DEFAULT 1,
        [createdAt] DATETIME2 NOT NULL CONSTRAINT DF_AccClass_createdAt DEFAULT GETDATE(),
        [updatedAt] DATETIME2 NOT NULL CONSTRAINT DF_AccClass_updatedAt DEFAULT GETDATE(),
        CONSTRAINT UQ_AccountingClassification_code UNIQUE ([code])
    );
END;
GO

IF COL_LENGTH('dbo.Product', 'accountingClassificationId') IS NULL
BEGIN
    ALTER TABLE dbo.[Product] ADD [accountingClassificationId] INT NULL;
END;
GO
