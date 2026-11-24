/**
 * Ejecución real End-to-End de los actualizadores de distribución (Skill: updater-parity-and-dryrun-guardian, Regla 4).
 * - PostgreSQL: RELEASE_KOREX/SQL/Actualizador.SQL (copia idéntica SHA-256 de SQL/PostgreSQL/Actualizador.sql)
 * - SQL Server: RELEASE_KOREX/SQL/ActualizadorSERVER.SQL (copia idéntica de SQL/SqlServer/ActualizadorSERVER.sql), lotes GO
 * Post-check: parámetro ValidarVendedorAsociadoClienteCotizaciones + SPs de cotización contienen la validación.
 * Se ejecuta DOS veces cada actualizador para comprobar idempotencia. EXIT CODE 1 ante cualquier error.
 */
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const { Client } = require('pg');
const mssql = require('mssql');

const ROOT = path.join(__dirname, '..');
const PARAM = 'ValidarVendedorAsociadoClienteCotizaciones';
const pick = (...c) => c.map(p => path.join(ROOT, p)).find(p => fs.existsSync(p));

const PG_FILE = pick('RELEASE_KOREX/SQL/Actualizador.SQL', 'SQL/PostgreSQL/Actualizador.sql');
const MS_FILE = pick('RELEASE_KOREX/SQL/ActualizadorSERVER.SQL', 'SQL/SqlServer/ActualizadorSERVER.sql');

let failures = 0;
const ok = (m) => console.log(`  ✅ ${m}`);
const fail = (m) => { failures++; console.log(`  ❌ ${m}`); };

async function runPg() {
    console.log(`\n=== POSTGRESQL :: ${path.relative(ROOT, PG_FILE)} ===`);
    const url = process.env.DATABASE_URL_POSTGRES || (process.env.DATABASE_URL && process.env.DATABASE_URL.startsWith('postgresql://') ? process.env.DATABASE_URL : 'postgresql://postgres:zzeusagencias@192.168.80.26:5432/Korex_colaereo?schema=public');
    const sql = fs.readFileSync(PG_FILE, 'utf8').replace(/^\uFEFF/, '');
    const client = new Client({ connectionString: url });
    await client.connect();
    try {
        for (const pass of [1, 2]) {
            const t = Date.now();
            try {
                await client.query(sql);
                ok(`Pasada ${pass}: Actualizador PostgreSQL ejecutado completo con 0 errores (${Date.now() - t} ms)`);
            } catch (e) {
                fail(`Pasada ${pass}: ERROR PostgreSQL -> ${e.message} ${e.position ? '(pos ' + e.position + ')' : ''}`);
                return;
            }
        }
        const p = await client.query(`SELECT value FROM public."SystemParameter" WHERE code = $1`, [PARAM]);
        p.rows.length === 1 ? ok(`Parámetro ${PARAM} presente (valor actual='${p.rows[0].value}', no sobrescrito)`) : fail(`Parámetro ${PARAM} ausente`);
        for (const sp of ['spCotizacionCrear', 'spCotizacionActualizar', 'spCotizacionDuplicar', 'spImportQuotation']) {
            const r = await client.query(`SELECT pg_get_functiondef(p.oid) AS def FROM pg_proc p WHERE p.proname = $1`, [sp]);
            if (r.rows.length !== 1) fail(`${sp}: ${r.rows.length} firmas encontradas (esperado 1)`);
            else if (!r.rows[0].def.includes(PARAM)) fail(`${sp}: compilado SIN la validación del parámetro`);
            else ok(`${sp}: compilado, firma única y con validación del parámetro`);
        }
    } finally { await client.end(); }
}

async function runMs() {
    console.log(`\n=== SQL SERVER :: ${path.relative(ROOT, MS_FILE)} ===`);
    const cfg = {
        server: process.env.SQLSERVER_HOST || process.env.SQLSERVER_SERVER || 'ZEUSAGENCIAS10',
        port: parseInt(process.env.SQLSERVER_PORT || '1433', 10),
        database: process.env.SQLSERVER_DATABASE || 'Korex_Pruebas',
        user: process.env.SQLSERVER_USER || 'zeusagencias',
        password: process.env.SQLSERVER_PASSWORD || 'zzeusagencias',
        options: { encrypt: false, trustServerCertificate: true },
        requestTimeout: 300000
    };
    const batches = fs.readFileSync(MS_FILE, 'utf8').replace(/^\uFEFF/, '')
        .split(/^\s*GO\s*$/im).map(b => b.trim()).filter(Boolean);
    const pool = await mssql.connect(cfg);
    try {
        for (const pass of [1, 2]) {
            let errs = 0;
            for (let i = 0; i < batches.length; i++) {
                try { await pool.request().batch(batches[i]); }
                catch (e) { errs++; fail(`Pasada ${pass} lote #${i + 1}/${batches.length}: ${e.message}`); }
            }
            if (!errs) ok(`Pasada ${pass}: ${batches.length}/${batches.length} lotes GO ejecutados con 0 errores en [${cfg.database}]`);
        }
        const p = await pool.request().query(`SELECT [value] FROM dbo.[SystemParameter] WHERE [code] = N'${PARAM}'`);
        p.recordset.length === 1 ? ok(`Parámetro ${PARAM} presente (valor actual='${p.recordset[0].value}', no sobrescrito)`) : fail(`Parámetro ${PARAM} ausente en SQL Server`);
        for (const sp of ['spCotizacionCrear', 'spCotizacionActualizar', 'spCotizacionDuplicar']) {
            const r = await pool.request().query(`SELECT OBJECT_DEFINITION(OBJECT_ID('dbo.${sp}')) AS def`);
            const def = r.recordset[0]?.def;
            if (!def) fail(`${sp}: no existe en SQL Server`);
            else if (!def.includes(PARAM)) fail(`${sp}: compilado SIN la validación del parámetro`);
            else ok(`${sp}: compilado y con validación del parámetro`);
        }
    } finally { await pool.close(); }
}

(async () => {
    try { await runPg(); } catch (e) { fail(`PostgreSQL conexión/ejecución: ${e.message}`); }
    try { await runMs(); } catch (e) { fail(`SQL Server conexión/ejecución: ${e.message}`); }
    console.log(`\nRESULTADO: ${failures === 0 ? 'EJECUCIÓN E2E 100% OK' : failures + ' ERROR(ES)'}`);
    process.exit(failures === 0 ? 0 : 1);
})();
