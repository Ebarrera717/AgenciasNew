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
