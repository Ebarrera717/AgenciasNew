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
