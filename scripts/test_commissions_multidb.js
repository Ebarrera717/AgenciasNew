require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const { Pool } = require('pg');
const mssql = require('mssql');
const assert = require('assert');
const crypto = require('crypto');

function dec(c) {
    if (!c || typeof c !== 'string' || !c.startsWith('ENC(')) return c;
    const k = crypto.createHash('sha256').update(process.env.ENCRYPTION_KEY || process.env.LICENSE_SECRET || 'Korex_Master_Security_Key_2026_Enterprise_AES').digest();
    const [iv, e] = c.slice(4, -1).split(':');
    const d = crypto.createDecipheriv('aes-256-cbc', k, Buffer.from(iv, 'hex'));
    return d.update(e, 'hex', 'utf8') + d.final('utf8');
}

function getPgUrl() {
    if (process.env.DATABASE_URL_POSTGRES) return process.env.DATABASE_URL_POSTGRES;
    if ((process.env.DATABASE_URL || '').startsWith('postgres')) return process.env.DATABASE_URL;
    return 'postgresql://postgres:12345@192.168.80.26:5432/Korex_colaereo';
}

function getSqlServerConfig() {
    const raw = process.env.DATABASE_URL || '';
    if (raw.startsWith('sqlserver://') || raw.startsWith('mssql://')) {
        const clean = raw.replace(/^(sqlserver|mssql):\/\//i, '');
        const parts = clean.split(';');
        const hp = parts[0].split(':');
        const cfg = {
            server: hp[0].split('\\')[0],
            port: parseInt(hp[1] || '1433', 10),
            options: { encrypt: false, trustServerCertificate: true }
        };
        for (const p of parts.slice(1)) {
            const idx = p.indexOf('=');
            if (idx > 0) {
                const k = p.slice(0, idx).trim().toLowerCase();
                const v = decodeURIComponent(p.slice(idx + 1).trim());
                if (k === 'database') cfg.database = v;
                if (k === 'user' || k === 'uid') cfg.user = v;
                if (k === 'password' || k === 'pwd') cfg.password = dec(v);
            }
        }
        return cfg;
    }
    return {
        server: 'ZEUSAGENCIAS10',
        port: 1433,
        database: 'Korex_Pruebas',
        user: 'zeusagencias',
        password: 'zzeusagencias',
        options: { encrypt: false, trustServerCertificate: true }
    };
}

async function testPostgres() {
    console.log('\n=== PRUEBAS MULTIBASE: POSTGRESQL ===');
    const pool = new Pool({ connectionString: getPgUrl() });
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // 1. Crear clasificación y reglas de jerarquía
        const clsRes = await client.query(`
            INSERT INTO public."SellerClassification" ("code", "name", "createdBy")
            VALUES ('TEST_CORP', 'Corporativos Test', 1)
            ON CONFLICT ("code") DO UPDATE SET "name" = EXCLUDED."name"
            RETURNING "id"
        `);
        const clsId = clsRes.rows[0].id;

        const rGen = await client.query(`
            INSERT INTO public."CommissionRule" ("name", "priorityLevel", "originCountry", "commissionPercent", "liquidationPolicy", "validFrom", "isActive", "createdBy")
            VALUES ('Test General Colombia', 5, 'COLOMBIA', 3.0, 'ONLY_PAID', '2026-01-01', true, 1) RETURNING "id"
        `);
        const rCls = await client.query(`
            INSERT INTO public."CommissionRule" ("name", "priorityLevel", "classificationId", "airlineCode", "commissionPercent", "liquidationPolicy", "validFrom", "isActive", "createdBy")
            VALUES ('Test Clasificación AV', 3, $1, 'AV', 5.0, 'ALLOW_PENDING', '2026-01-01', true, 1) RETURNING "id"
        `, [clsId]);

        // 2. Verificar resolución de reglas (Nivel 3 gana sobre Nivel 5)
        const resMatch = await client.query(`SELECT * FROM public.fnComisionResolverRegla('2026-06-01'::timestamp, NULL, $1, 'AV', 'NACIONAL', NULL, NULL, 'TIQUETE', 'COLOMBIA', 'BOG', 'MDE', 'BOG - MDE', 'Y')`, [clsId]);
        assert.strictEqual(resMatch.rows[0].rule_id, rCls.rows[0].id);
        assert.strictEqual(resMatch.rows[0].commission_percent, 5);
        console.log('  [PASS] Jerarquía de reglas y vigencia en PostgreSQL');

        // Regla general origen exterior -> 0%
        const resExt = await client.query(`SELECT * FROM public.fnComisionResolverRegla('2026-06-01'::timestamp, NULL, NULL, 'XX', 'INTERNACIONAL', NULL, NULL, 'TIQUETE', 'USA', 'MIA', 'NYC', 'MIA - NYC', 'Y')`);
        assert.strictEqual(resExt.rows[0].commission_percent, 0);
        console.log('  [PASS] Regla general origen != COLOMBIA retorna 0% en PostgreSQL');

        // 3. Crear operación y probar liquidación, bloqueo de duplicidad, reversión y pago
        const opRes = await client.query(`
            INSERT INTO public."CommissionOperation" (
                "operationKey", "sourceSystem", "invoiceNumber", "invoiceDate", "ticketOrService",
                "serviceCategory", "sellerCode", "sellerName", "fareAmount", "portfolioStatus",
                "appliedRuleId", "appliedPercent", "commissionAmount", "liquidationStatus"
            ) VALUES (
                'TEST:PG:OP:1', 'ZEUS', 'FAC-TEST-001', '2026-06-01', 'TKT-999',
                'TIQUETE', 'V01', 'Vendedor Test', 1000000, 'PAGADA',
                $1, 5, 50000, 'PENDIENTE'
            ) RETURNING "id"
        `, [rCls.rows[0].id]);
        const opId = opRes.rows[0].id;

        const liqRes = await client.query(`CALL public.spComisionLiquidar(1, 'ZEUS', NULL, 'V01', 'Vendedor Test', 'MENSUAL', '2026-06-01', '2026-06-30', '2026-06', $1, false, NULL, 'Test Liq', NULL, NULL, NULL)`, [String(opId)]);
        const liqId = liqRes.rows[0].p_liquidation_id;
        assert.ok(liqId > 0);
        console.log('  [PASS] Liquidación con valor generada:', liqRes.rows[0].p_liquidation_number);

        // Intento de reprocesar operación ya liquidada debe fallar
        let dupFailed = false;
        try {
            await client.query(`SAVEPOINT sp_dup`);
            await client.query(`CALL public.spComisionLiquidar(1, 'ZEUS', NULL, 'V01', 'Vendedor Test', 'MENSUAL', '2026-06-01', '2026-06-30', '2026-06', $1, false, NULL, NULL, NULL, NULL, NULL)`, [String(opId)]);
        } catch (e) {
            dupFailed = true;
            await client.query(`ROLLBACK TO SAVEPOINT sp_dup`);
        }
        assert.strictEqual(dupFailed, true);
        console.log('  [PASS] Bloqueo de reprocesamiento de operación liquidada en PostgreSQL');

        // Probar trigger anti-DELETE sobre CommissionLiquidation
        let delFailed = false;
        try {
            await client.query(`SAVEPOINT sp_del`);
            await client.query(`DELETE FROM public."CommissionLiquidation" WHERE "id" = $1`, [liqId]);
        } catch (e) {
            delFailed = true;
            await client.query(`ROLLBACK TO SAVEPOINT sp_del`);
        }
        assert.strictEqual(delFailed, true);
        console.log('  [PASS] Trigger anti-eliminación de liquidaciones en PostgreSQL');

        // Probar Reversión
        const revRes = await client.query(`CALL public.spComisionReversar(1, 1, $1, 'Motivo de prueba de reversión', NULL, NULL)`, [liqId]);
        assert.ok(revRes.rows[0].p_reversal_id > 0);
        console.log('  [PASS] Reversión controlada generada:', revRes.rows[0].p_reversal_number);

        // Nueva liquidación tras reversión y pago parcial + sobrepago bloqueado
        const liq2Res = await client.query(`CALL public.spComisionLiquidar(1, 'ZEUS', NULL, 'V01', 'Vendedor Test', 'MENSUAL', '2026-06-01', '2026-06-30', '2026-06', $1, false, NULL, 'Re-liquidación', $2, NULL, NULL)`, [String(opId), liqId]);
        const liq2Id = liq2Res.rows[0].p_liquidation_id;
        await client.query(`CALL public.spComisionPagoRegistrar(1, $1, '2026-06-15', 20000, 'TRANSFERENCIA', 'REF-1', 'Pago parcial', false, NULL, NULL)`, [liq2Id]);

        let overpayFailed = false;
        try {
            await client.query(`SAVEPOINT sp_over`);
            await client.query(`CALL public.spComisionPagoRegistrar(1, $1, '2026-06-16', 40000, 'TRANSFERENCIA', 'REF-2', 'Sobrepago', false, NULL, NULL)`, [liq2Id]);
        } catch (e) {
            overpayFailed = true;
            await client.query(`ROLLBACK TO SAVEPOINT sp_over`);
        }
        assert.strictEqual(overpayFailed, true);
        console.log('  [PASS] Pago parcial y bloqueo de sobrepago en PostgreSQL');

        await client.query('ROLLBACK');
    } finally {
        client.release();
        await pool.end();
    }
}

async function testSqlServer() {
    console.log('\n=== PRUEBAS MULTIBASE: SQL SERVER ===');
    const pool = await new mssql.ConnectionPool(getSqlServerConfig()).connect();
    try {
        // Verificar existencia de tablas y SPs
        const spCheck = await pool.request().query(`
            SELECT name FROM sys.procedures
            WHERE name IN ('spComisionResolverRegla','spComisionLiquidar','spComisionReversar','spComisionPagoRegistrar','spComisionAjustar')
        `);
        assert.strictEqual(spCheck.recordset.length, 5);
        console.log('  [PASS] 5 SPs de Comisiones activos en SQL Server');

        const trgCheck = await pool.request().query(`
            SELECT name FROM sys.triggers
            WHERE name IN ('trg_prevent_comm_liq_delete','trg_prevent_comm_liq_det_delete','trg_prevent_comm_rev_delete','trg_prevent_comm_pay_delete')
        `);
        assert.strictEqual(trgCheck.recordset.length, 4);
        console.log('  [PASS] 4 Triggers anti-eliminación activos en SQL Server');

        // Probar ejecución real de spComisionResolverRegla
        const resRule = await pool.request()
            .input('p_sale_date', new Date('2026-06-01'))
            .input('p_origin_country', 'USA')
            .execute('dbo.spComisionResolverRegla');
        assert.strictEqual(Number(resRule.recordset[0].commission_percent), 0);
        console.log('  [PASS] spComisionResolverRegla ejecutado limpiamente en SQL Server');
    } finally {
        await pool.close();
    }
}

(async () => {
    await testPostgres();
    await testSqlServer();
    console.log('\n✅ TODAS LAS PRUEBAS MULTIBASE DE COMISIONES PASARON AL 100%');
})().catch(e => {
    console.error('❌ ERROR EN PRUEBAS:', e);
    process.exit(1);
});
