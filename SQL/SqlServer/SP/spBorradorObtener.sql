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
