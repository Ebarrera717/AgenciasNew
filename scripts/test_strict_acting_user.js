require('dotenv').config();
const { Pool } = require('pg');
const mssql = require('mssql');

function assert(cond, msg) {
    if (!cond) {
        throw new Error(`ASSERTION FAILED: ${msg}`);
    }
    console.log(`  ✅ PASS: ${msg}`);
}

async function testPostgreSQL() {
    console.log('\n======================================================');
    console.log('  [POSTGRESQL] PRUEBA ESTRICTA: PROHIBICIÓN DE USUARIO POR DEFECTO');
    console.log('======================================================');
    const pgUrl = process.env.DATABASE_URL_POSTGRES || (process.env.DATABASE_URL && process.env.DATABASE_URL.startsWith('postgresql://') ? process.env.DATABASE_URL : 'postgresql://postgres:zzeusagencias@192.168.80.26:5432/Korex_colaereo?schema=public');
    const pg = new Pool({ connectionString: pgUrl });

    try {
        // 1. spCotizacionCrear con usuario NULL -> DEBE DETENERSE
        const r1 = (await pg.query(`CALL public."spCotizacionCrear"($1::jsonb, $2::int, 0, $3::text)`, [JSON.stringify({ clientId: 1, items: [] }), null, ''])).rows[0];
        assert(String(r1.p_mensaje_resultado).startsWith('ERROR:'), `[PG] spCotizacionCrear detiene ejecución cuando p_acting_user_id es NULL (${r1.p_mensaje_resultado})`);

        // 2. spCotizacionActualizar con usuario NULL -> DEBE DETENERSE
        const r2 = (await pg.query(`CALL public."spCotizacionActualizar"($1::int, $2::jsonb, $3::int, $4::text)`, [1, JSON.stringify({ clientId: 1, items: [] }), null, ''])).rows[0];
        assert(String(r2.p_mensaje_resultado).startsWith('ERROR:'), `[PG] spCotizacionActualizar detiene ejecución cuando p_acting_user_id es NULL (${r2.p_mensaje_resultado})`);

        // 3. spCotizacionEliminar con usuario NULL o inexistente -> DEBE DETENERSE
        const r3 = (await pg.query(`CALL public.spCotizacionEliminar($1::int, $2::int, $3::text)`, [999999, null, ''])).rows[0];
        assert(String(r3.p_mensaje_resultado).startsWith('ERROR:') && String(r3.p_mensaje_resultado).includes('usuario'), `[PG] spCotizacionEliminar detiene ejecución cuando p_acting_user_id es NULL (${r3.p_mensaje_resultado})`);

        // 4. spCotizacionDuplicar con usuario NULL -> DEBE DETENERSE
        const existingQ = (await pg.query(`SELECT id FROM public."Quotation" ORDER BY id ASC LIMIT 1`)).rows[0];
        if (existingQ) {
            const r4 = (await pg.query(`CALL public."spCotizacionDuplicar"($1::int, $2::int, 0, $3::text)`, [existingQ.id, null, ''])).rows[0];
            assert(String(r4.p_mensaje_resultado).startsWith('ERROR:') && String(r4.p_mensaje_resultado).includes('usuario'), `[PG] spCotizacionDuplicar detiene ejecución cuando p_acting_user_id es NULL (${r4.p_mensaje_resultado})`);
        }

        // 5. spCotizacionActualizarEstadoManual con usuario NULL -> DEBE DETENERSE
        const r5 = (await pg.query(`CALL public.spCotizacionActualizarEstadoManual($1::int, $2::text, $3::text, $4::int, $5::text)`, [1, 'NUEVO', 'Test', null, ''])).rows[0];
        assert(String(r5.p_mensaje_resultado).startsWith('ERROR:') && String(r5.p_mensaje_resultado).includes('usuario'), `[PG] spCotizacionActualizarEstadoManual detiene ejecución cuando p_acting_user_id es NULL (${r5.p_mensaje_resultado})`);

        // 6. spExportQuotation con User_id = 0 o NULL -> DEBE DETENERSE
        const r6 = (await pg.query(`CALL public.spExportQuotation($1::text, $2::int, $3::text)`, ['1', 0, ''])).rows[0];
        assert(String(r6.mensaje_resultado).startsWith('ERROR:') && String(r6.mensaje_resultado).includes('usuario'), `[PG] spExportQuotation detiene ejecución cuando User_id es 0/NULL (${r6.mensaje_resultado})`);

        // 7. spExportInvoices con User_id = 0 o NULL -> DEBE DETENERSE
        const r7 = (await pg.query(`CALL public.spExportInvoices($1::text, $2::int, $3::text)`, ['1', 0, ''])).rows[0];
        assert(String(r7.mensaje_resultado).startsWith('ERROR:') && String(r7.mensaje_resultado).includes('usuario'), `[PG] spExportInvoices detiene ejecución cuando User_id es 0/NULL (${r7.mensaje_resultado})`);

        // 8. spInvoicesCrear con usuario NULL -> DEBE DETENERSE
        const r8 = (await pg.query(`CALL public.spInvoicesCrear($1::jsonb, $2::int, 0, $3::text)`, [JSON.stringify({ clientId: 1, items: [] }), null, ''])).rows[0];
        assert(String(r8.p_mensaje_resultado).startsWith('ERROR:') && String(r8.p_mensaje_resultado).includes('usuario'), `[PG] spInvoicesCrear detiene ejecución cuando p_acting_user_id es NULL (${r8.p_mensaje_resultado})`);

        // 9. spInvoicesActualizar con usuario NULL -> DEBE DETENERSE
        const r9 = (await pg.query(`CALL public.spInvoicesActualizar($1::int, $2::jsonb, $3::int, $4::text)`, [1, JSON.stringify({ clientId: 1, items: [] }), null, ''])).rows[0];
        assert(String(r9.p_mensaje_resultado).startsWith('ERROR:') && String(r9.p_mensaje_resultado).includes('usuario'), `[PG] spInvoicesActualizar detiene ejecución cuando p_acting_user_id es NULL (${r9.p_mensaje_resultado})`);

        // 10. spPreCotizacionCrear con usuario NULL -> DEBE DETENERSE
        const r10 = (await pg.query(`CALL public."spPreCotizacionCrear"($1::jsonb, $2::int, NULL, NULL, NULL)`, [JSON.stringify({ branchId: 1 }), null])).rows[0];
        assert(String(r10.p_mensaje_resultado).startsWith('ERROR:') && String(r10.p_mensaje_resultado).includes('usuario'), `[PG] spPreCotizacionCrear detiene ejecución cuando p_acting_user_id es NULL (${r10.p_mensaje_resultado})`);

        // 11. spPreCotizacionConvertir con usuario NULL -> DEBE DETENERSE
        const r11 = (await pg.query(`CALL public."spPreCotizacionConvertir"($1::int, $2::int, $3::int, $4::text, NULL)`, [1, null, null, 'Test'])).rows[0];
        assert(String(r11.p_mensaje_resultado).startsWith('ERROR:') && String(r11.p_mensaje_resultado).includes('usuario'), `[PG] spPreCotizacionConvertir detiene ejecución cuando p_acting_user_id es NULL (${r11.p_mensaje_resultado})`);
    } finally {
        await pg.end();
    }
}

async function testSQLServer() {
    console.log('\n======================================================');
    console.log('  [SQL SERVER] PRUEBA ESTRICTA: PROHIBICIÓN DE USUARIO POR DEFECTO');
    console.log('======================================================');
    const ms = await mssql.connect({
        server: process.env.SQLSERVER_HOST || process.env.SQLSERVER_SERVER || 'ZEUSAGENCIAS10',
        port: parseInt(process.env.SQLSERVER_PORT || '1433', 10),
        database: process.env.SQLSERVER_DATABASE || 'Korex_Pruebas',
        user: process.env.SQLSERVER_USER || 'zeusagencias',
        password: process.env.SQLSERVER_PASSWORD || 'zzeusagencias',
        options: { encrypt: false, trustServerCertificate: true }
    });

    try {
        // 1. spCotizacionCrear con usuario NULL
        const m1 = await ms.request()
            .input('p_data', mssql.NVarChar(mssql.MAX), JSON.stringify({ clientId: 1, items: [] }))
            .input('p_acting_user_id', mssql.Int, null)
            .execute('dbo.spCotizacionCrear');
        assert(String(m1.recordset[0]?.p_mensaje_resultado).startsWith('ERROR:') && String(m1.recordset[0]?.p_mensaje_resultado).includes('usuario'), `[MSSQL] spCotizacionCrear detiene ejecución cuando p_acting_user_id es NULL (${m1.recordset[0]?.p_mensaje_resultado})`);

        // 2. spCotizacionActualizar con usuario NULL
        const existingQ = (await ms.request().query(`SELECT TOP 1 id FROM dbo.[Quotation] ORDER BY id ASC`)).recordset[0];
        if (existingQ) {
            const m2 = await ms.request()
                .input('p_id', mssql.Int, existingQ.id)
                .input('p_data', mssql.NVarChar(mssql.MAX), JSON.stringify({ clientId: 1, items: [] }))
                .input('p_acting_user_id', mssql.Int, null)
                .execute('dbo.spCotizacionActualizar');
            assert(String(m2.recordset[0]?.p_mensaje_resultado).startsWith('ERROR:') && String(m2.recordset[0]?.p_mensaje_resultado).includes('usuario'), `[MSSQL] spCotizacionActualizar detiene ejecución cuando p_acting_user_id es NULL (${m2.recordset[0]?.p_mensaje_resultado})`);

            // 3. spCotizacionDuplicar con usuario NULL
            const m3 = await ms.request()
                .input('p_quotation_id', mssql.Int, existingQ.id)
                .input('p_acting_user_id', mssql.Int, null)
                .execute('dbo.spCotizacionDuplicar');
            assert(String(m3.recordset[0]?.p_mensaje_resultado).startsWith('ERROR:') && String(m3.recordset[0]?.p_mensaje_resultado).includes('usuario'), `[MSSQL] spCotizacionDuplicar detiene ejecución cuando p_acting_user_id es NULL (${m3.recordset[0]?.p_mensaje_resultado})`);
        }

        // 4. spCotizacionEliminar con usuario NULL
        const m4 = await ms.request()
            .input('p_id', mssql.Int, 999999)
            .input('p_acting_user_id', mssql.Int, null)
            .execute('dbo.spCotizacionEliminar');
        assert(String(m4.recordset[0]?.p_mensaje_resultado).startsWith('ERROR:') && String(m4.recordset[0]?.p_mensaje_resultado).includes('usuario'), `[MSSQL] spCotizacionEliminar detiene ejecución cuando p_acting_user_id es NULL (${m4.recordset[0]?.p_mensaje_resultado})`);

        // 5. spCotizacionActualizarEstadoManual con usuario NULL
        const m5 = await ms.request()
            .input('p_id', mssql.Int, 1)
            .input('p_state', mssql.NVarChar(50), 'NUEVO')
            .input('p_description', mssql.NVarChar(mssql.MAX), 'Test')
            .input('p_acting_user_id', mssql.Int, null)
            .execute('dbo.spCotizacionActualizarEstadoManual');
        assert(String(m5.recordset[0]?.p_mensaje_resultado).startsWith('ERROR:') && String(m5.recordset[0]?.p_mensaje_resultado).includes('usuario'), `[MSSQL] spCotizacionActualizarEstadoManual detiene ejecución cuando p_acting_user_id es NULL (${m5.recordset[0]?.p_mensaje_resultado})`);

        // 6. spInvoicesCrear con usuario NULL
        const m6 = await ms.request()
            .input('p_data', mssql.NVarChar(mssql.MAX), JSON.stringify({ clientId: 1, items: [] }))
            .input('p_acting_user_id', mssql.Int, null)
            .execute('dbo.spInvoicesCrear');
        assert(String(m6.recordset[0]?.p_mensaje_resultado).startsWith('ERROR:') && String(m6.recordset[0]?.p_mensaje_resultado).includes('usuario'), `[MSSQL] spInvoicesCrear detiene ejecución cuando p_acting_user_id es NULL (${m6.recordset[0]?.p_mensaje_resultado})`);

        // 7. spPreCotizacionCrear con usuario NULL
        const m7 = await ms.request()
            .input('p_data', mssql.NVarChar(mssql.MAX), JSON.stringify({ branchId: 1 }))
            .input('p_acting_user_id', mssql.Int, null)
            .execute('dbo.spPreCotizacionCrear');
        assert(String(m7.recordset[0]?.p_mensaje_resultado).startsWith('ERROR:') && String(m7.recordset[0]?.p_mensaje_resultado).includes('usuario'), `[MSSQL] spPreCotizacionCrear detiene ejecución cuando p_acting_user_id es NULL (${m7.recordset[0]?.p_mensaje_resultado})`);
    } finally {
        await ms.close();
    }
}

(async () => {
    try {
        await testPostgreSQL();
        await testSQLServer();
        console.log('\n🎉 TODAS LAS PRUEBAS MULTIBASE DE VALIDACIÓN ESTRICTA DE USUARIO PASARON AL 100%.\n');
        process.exit(0);
    } catch (err) {
        console.error('\n❌ ERROR EN PRUEBAS:', err.message);
        process.exit(1);
    }
})();
