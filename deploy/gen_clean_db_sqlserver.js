require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mssql = require('mssql');
const { execSync } = require('child_process');

const rootDir = path.join(__dirname, '..');

function getSqlServerConfig(databaseName) {
    const dbUrl = process.env.DATABASE_URL || '';
    let user = process.env.SQLSERVER_USER || 'zeusagencias';
    let password = process.env.SQLSERVER_PASSWORD || 'zzeusagencias';
    let server = process.env.SQLSERVER_HOST || 'ZEUSAGENCIAS10';
    let port = parseInt(process.env.SQLSERVER_PORT || '1433', 10);

    if (dbUrl.startsWith('sqlserver://')) {
        const hostMatch = dbUrl.match(/sqlserver:\/\/([^:;]+)/i);
        const portMatch = dbUrl.match(/sqlserver:\/\/[^:;]+:(\d+)/i);
        const userMatch = dbUrl.match(/user=([^;]+)/i);
        const passMatch = dbUrl.match(/password=([^;]+)/i);
        if (hostMatch) server = hostMatch[1];
        if (portMatch) port = parseInt(portMatch[1], 10);
        if (userMatch) user = userMatch[1];
        if (passMatch) password = passMatch[1];
    }

    return {
        user,
        password,
        server,
        port,
        database: databaseName,
        requestTimeout: 120000,
        connectionTimeout: 30000,
        options: {
            encrypt: false,
            trustServerCertificate: true,
            enableArithAbort: true
        }
    };
}

async function generateCleanSqlServerDatabase() {
    console.log("================================================================");
    console.log("  GENERADOR DE BASE DE DATOS LIMPIA SQL SERVER - KOREX");
    console.log("================================================================");

    console.log("\n[PASO 1/4] Regenerando artefactos SQL Server desde fuentes...");
    execSync('node deploy/gen_tsql_sps_and_functions.js', { cwd: rootDir, stdio: 'inherit' });

    const sqlServerDir = path.join(rootDir, 'SQL', 'SqlServer');
    const tablesSql = fs.readFileSync(path.join(sqlServerDir, '01_Tables.sql'), 'utf8');
    const seedsSql = fs.readFileSync(path.join(sqlServerDir, '02_Seeds.sql'), 'utf8');
    const spsSql = fs.readFileSync(path.join(sqlServerDir, '03_Functions_And_SPs.sql'), 'utf8');

    const header = [
        '-- ============================================================================',
        '-- KOREX / AGENCIASNEW - BASE DE DATOS LIMPIA PARA SQL SERVER',
        '-- FECHA DE GENERACION: ' + new Date().toISOString(),
        '-- INSTRUCCIONES: Ejecutar sobre una base de datos vacia en SQL Server (SSMS / sqlcmd)',
        '-- ============================================================================',
        '',
        'SET ANSI_NULLS ON;',
        'SET QUOTED_IDENTIFIER ON;',
        'GO',
        ''
    ].join('\n');

    const safeSpsSql = spsSql
        .replace(/IF EXISTS \(SELECT 1 FROM sys\.columns WHERE object_id = OBJECT_ID\('dbo\.(InvoicesProductTax|QuotationProductTax)'\) AND name = '(valueSnapshot|valueTypeSnapshot)' AND is_nullable = 0\) ALTER TABLE dbo\.\1 ALTER COLUMN \2 (FLOAT|VARCHAR\(50\)) NULL;/g,
            "IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.$1') AND name = '$2' AND is_nullable = 0) EXEC(N'ALTER TABLE dbo.$1 ALTER COLUMN $2 $3 NULL;');")
        .replace(/^\s*ALTER TABLE dbo\.(InvoicesProductTax|QuotationProductTax) ALTER COLUMN (valueSnapshot|valueTypeSnapshot) (FLOAT|VARCHAR\(50\)) NULL;/gm,
            "    IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.$1') AND name = '$2' AND is_nullable = 0) EXEC(N'ALTER TABLE dbo.$1 ALTER COLUMN $2 $3 NULL;');");

    const combinedSql = [
        header,
        '-- ============================================================================',
        '-- SECCION 1: TABLAS Y ESTRUCTURA (01_Tables.sql)',
        '-- ============================================================================',
        tablesSql,
        '\nGO\n',
        '-- ============================================================================',
        '-- SECCION 2: SEMILLAS INICIALES Y PARAMETROS (02_Seeds.sql)',
        '-- ============================================================================',
        seedsSql,
        '\nGO\n',
        '-- ============================================================================',
        '-- SECCION 3: FUNCIONES Y PROCEDIMIENTOS ALMACENADOS (03_Functions_And_SPs.sql)',
        '-- ============================================================================',
        safeSpsSql,
        '\nGO\n'
    ].join('\n');

    const outputDirs = [
        path.join(rootDir, 'deploy', 'BaseLimpia'),
        path.join(rootDir, 'SQL', 'SqlServer'),
        path.join(rootDir, 'RELEASE_KOREX', 'SQL')
    ];

    outputDirs.forEach(dir => {
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, 'Korex_Limpia_SQLServer.sql'), combinedSql, 'utf8');
    });

    console.log("\n[PASO 2/4] Validando ejecucion real end-to-end en base temporal [Korex_BaseLimpia_SQLServer]...");
    const cleanDbName = 'Korex_BaseLimpia_SQLServer';
    const masterPool = await mssql.connect(getSqlServerConfig('master'));
    try {
        await masterPool.request().query(`
            IF DB_ID(N'${cleanDbName}') IS NOT NULL
            BEGIN
                ALTER DATABASE [${cleanDbName}] SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
                DROP DATABASE [${cleanDbName}];
            END;
            CREATE DATABASE [${cleanDbName}];
        `);
        console.log(`  [OK] Base temporal [${cleanDbName}] creada desde cero.`);
    } finally {
        await masterPool.close();
    }

    const cleanPool = await mssql.connect(getSqlServerConfig(cleanDbName));
    try {
        const batches = combinedSql
            .split(/^\s*GO\s*$/gim)
            .map(b => b.trim())
            .filter(b => b.length > 0);

        let executed = 0;
        for (let i = 0; i < batches.length; i++) {
            try {
                await cleanPool.request().batch(batches[i]);
                executed++;
            } catch (err) {
                console.error(`  [ERROR] Fallo en lote #${i + 1}: ${err.message}`);
                console.error(batches[i].slice(0, 300));
                process.exit(1);
            }
        }
        console.log(`  [OK] ${executed}/${batches.length} lotes T-SQL ejecutados con 0 errores.`);

        console.log("\n[PASO 3/4] Auditando conteos en base limpia SQL Server...");
        const counts = await cleanPool.request().query(`
            SELECT
                (SELECT COUNT(*) FROM dbo.[Menu]) AS menuCount,
                (SELECT COUNT(*) FROM dbo.[Master]) AS masterCount,
                (SELECT COUNT(*) FROM dbo.[SystemParameter]) AS paramCount,
                (SELECT COUNT(*) FROM dbo.[User]) AS userCount,
                (SELECT COUNT(*) FROM dbo.[Quotation]) AS quotationCount,
                (SELECT COUNT(*) FROM dbo.[Invoices]) AS invoiceCount
        `);
        const c = counts.recordset[0];
        console.log("  --- RESUMEN BASE LIMPIA SQL SERVER ---");
        console.log("  * Modulos de Menu Sembrados:   " + c.menuCount);
        console.log("  * Tarjetas de Maestros:        " + c.masterCount);
        console.log("  * Parametros del Sistema:      " + c.paramCount);
        console.log("  * Usuarios Iniciales:          " + c.userCount);
        console.log("  * Cotizaciones / Facturas:     " + c.quotationCount + " / " + c.invoiceCount + " (Limpia)");
    } finally {
        await cleanPool.close();
    }

    console.log("\n[PASO 4/4] Limpiando base temporal...");
    const cleanupPool = await mssql.connect(getSqlServerConfig('master'));
    try {
        await cleanupPool.request().query(`
            IF DB_ID(N'${cleanDbName}') IS NOT NULL
            BEGIN
                ALTER DATABASE [${cleanDbName}] SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
                DROP DATABASE [${cleanDbName}];
            END;
        `);
    } finally {
        await cleanupPool.close();
    }

    console.log("\n================================================================");
    console.log("  EXITO: Script 'Korex_Limpia_SQLServer.sql' generado y validado");
    console.log("================================================================\n");
}

generateCleanSqlServerDatabase().catch(err => {
    console.error("Error fatal:", err);
    process.exit(1);
});
