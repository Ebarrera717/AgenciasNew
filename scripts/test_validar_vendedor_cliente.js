require('dotenv').config();
const { Pool } = require('pg');
const mssql = require('mssql');

const PARAM_CODE = 'ValidarVendedorAsociadoClienteCotizaciones';

function assert(cond, msg) {
    if (!cond) {
        throw new Error(`ASSERTION FAILED: ${msg}`);
    }
    console.log(`  ✅ PASS: ${msg}`);
}

async function testPostgreSQL() {
    console.log('\n======================================================');
    console.log('  PRUEBAS MULTIBASE: POSTGRESQL');
    console.log('======================================================');
    const pgUrl = process.env.DATABASE_URL_POSTGRES || (process.env.DATABASE_URL && process.env.DATABASE_URL.startsWith('postgresql://') ? process.env.DATABASE_URL : 'postgresql://postgres:zzeusagencias@192.168.80.26:5432/Korex_colaereo?schema=public');
    const pool = new Pool({ connectionString: pgUrl });
    const createdIds = [];
    let origParamVal = '0';

    try {
        // 1. Verificar existencia del parámetro
        const pRes = await pool.query(`SELECT value FROM public."SystemParameter" WHERE code = $1`, [PARAM_CODE]);
        assert(pRes.rows.length === 1, `Parámetro ${PARAM_CODE} existe en PostgreSQL`);
        origParamVal = pRes.rows[0].value;

        // Buscar datos reales de prueba: 1 cliente con vendedor, 1 cliente sin vendedor, 2 vendedores, 1 sucursal, 1 usuario
        const sellersRes = await pool.query(`SELECT id, code, name FROM public."Seller" ORDER BY id ASC LIMIT 2`);
        assert(sellersRes.rows.length >= 2, 'Existen al menos 2 vendedores en PostgreSQL para pruebas');
        const sellerA = sellersRes.rows[0];
        const sellerB = sellersRes.rows[1];

        let clientWithSeller = (await pool.query(`SELECT id, "sellerId" FROM public."Client" WHERE "sellerId" IS NOT NULL LIMIT 1`)).rows[0];
        let clientWithoutSeller = (await pool.query(`SELECT id, "sellerId" FROM public."Client" WHERE "sellerId" IS NULL LIMIT 1`)).rows[0];

        const tempClientIds = [];
        if (!clientWithSeller) {
            const ins = await pool.query(
                `INSERT INTO public."Client" (name, document, "sellerId", "isActive") VALUES ('TEST CLIENT WITH SELLER', 'TEST-CWS-9991', $1, true) RETURNING id, "sellerId"`,
                [sellerA.id]
            );
            clientWithSeller = ins.rows[0];
            tempClientIds.push(clientWithSeller.id);
        }
        if (!clientWithoutSeller) {
            const ins = await pool.query(
                `INSERT INTO public."Client" (name, document, "sellerId", "isActive") VALUES ('TEST CLIENT NO SELLER', 'TEST-CNS-9992', NULL, true) RETURNING id, "sellerId"`,
                []
            );
            clientWithoutSeller = ins.rows[0];
            tempClientIds.push(clientWithoutSeller.id);
        }

        const otherSellerId = clientWithSeller.sellerId === sellerA.id ? sellerB.id : sellerA.id;
        const branchId = (await pool.query(`SELECT id FROM public."Branch" ORDER BY id ASC LIMIT 1`)).rows[0]?.id || 1;
        const userId = (await pool.query(`SELECT id FROM public."User" ORDER BY id ASC LIMIT 1`)).rows[0]?.id || 1;

        // Asegurar PERMITIR_COTIZACION_SIN_PRODUCTOS = '1' temporalmente para pruebas limpias de cabecera
        const origSinProd = (await pool.query(`SELECT value FROM public."SystemParameter" WHERE code = 'PERMITIR_COTIZACION_SIN_PRODUCTOS'`)).rows[0]?.value ?? '1';
        await pool.query(`UPDATE public."SystemParameter" SET value = '1' WHERE code = 'PERMITIR_COTIZACION_SIN_PRODUCTOS'`);

        try {
            // ACTIVAR PARÁMETRO = '1'
            await pool.query(`UPDATE public."SystemParameter" SET value = '1' WHERE code = $1`, [PARAM_CODE]);

            const callCreate = async (payload) => {
                const r = await pool.query(
                    `CALL public."spCotizacionCrear"($1::JSONB, $2::INT, $3::INT, $4::TEXT)`,
                    [JSON.stringify(payload), userId, 0, '']
                );
                return r.rows[0];
            };
            const callUpdate = async (id, payload) => {
                const r = await pool.query(
                    `CALL public."spCotizacionActualizar"($1::INT, $2::JSONB, $3::INT, $4::TEXT)`,
                    [id, JSON.stringify(payload), userId, '']
                );
                return r.rows[0];
            };

            // T1: Cliente CON vendedor + vendedor correcto
            const t1 = await callCreate({ clientId: clientWithSeller.id, sellerId: clientWithSeller.sellerId, branchId, currency: 'COP', exchangeRate: 1, items: [] });
            assert(t1.p_quotation_id > 0 && !String(t1.p_mensaje_resultado).startsWith('ERROR'), `[PG][Param=1] Crear cotización con vendedor asociado del cliente (ID=${t1.p_quotation_id})`);
            createdIds.push(t1.p_quotation_id);
            const q1 = (await pool.query(`SELECT "sellerId" FROM public."Quotation" WHERE id = $1`, [t1.p_quotation_id])).rows[0];
            assert(q1.sellerId === clientWithSeller.sellerId, `[PG][Param=1] Vendedor guardado coincide con cliente (${q1.sellerId})`);

            // T2: Cliente CON vendedor + vendedor DIFERENTE (rechazo directo)
            const t2 = await callCreate({ clientId: clientWithSeller.id, sellerId: otherSellerId, branchId, currency: 'COP', exchangeRate: 1, items: [] });
            assert(String(t2.p_mensaje_resultado).startsWith('ERROR'), `[PG][Param=1] Rechaza crear con vendedor diferente al del cliente`);

            // T3: Cliente CON vendedor + vendedor NULL (rechazo directo)
            const t3 = await callCreate({ clientId: clientWithSeller.id, sellerId: null, branchId, currency: 'COP', exchangeRate: 1, items: [] });
            assert(String(t3.p_mensaje_resultado).startsWith('ERROR'), `[PG][Param=1] Rechaza crear con vendedor nulo cuando cliente tiene vendedor`);

            // T4: Cliente SIN vendedor + vendedor NULL (permitido)
            const t4 = await callCreate({ clientId: clientWithoutSeller.id, sellerId: null, branchId, currency: 'COP', exchangeRate: 1, items: [] });
            assert(t4.p_quotation_id > 0 && !String(t4.p_mensaje_resultado).startsWith('ERROR'), `[PG][Param=1] Crear cotización para cliente sin vendedor con sellerId=null (ID=${t4.p_quotation_id})`);
            createdIds.push(t4.p_quotation_id);
            const q4 = (await pool.query(`SELECT "sellerId" FROM public."Quotation" WHERE id = $1`, [t4.p_quotation_id])).rows[0];
            assert(q4.sellerId === null, `[PG][Param=1] Vendedor guardado es NULL para cliente sin vendedor`);

            // T5: Cliente SIN vendedor + vendedor manual (rechazo directo)
            const t5 = await callCreate({ clientId: clientWithoutSeller.id, sellerId: sellerA.id, branchId, currency: 'COP', exchangeRate: 1, items: [] });
            assert(String(t5.p_mensaje_resultado).startsWith('ERROR'), `[PG][Param=1] Rechaza asignar vendedor manual a cliente sin vendedor`);

            // T6: Actualizar intentando alterar vendedor
            const t6 = await callUpdate(t1.p_quotation_id, { clientId: clientWithSeller.id, sellerId: otherSellerId, branchId, currency: 'COP', exchangeRate: 1, items: [] });
            assert(String(t6.p_mensaje_resultado).startsWith('ERROR'), `[PG][Param=1] PUT rechaza alterar vendedor manualmente`);

            // T7: Cambiar de cliente CON vendedor a cliente SIN vendedor (limpia sellerId)
            const t7 = await callUpdate(t1.p_quotation_id, { clientId: clientWithoutSeller.id, sellerId: null, branchId, currency: 'COP', exchangeRate: 1, totalAmount: 0, chargesAndTaxes: 0, commissionPercentage: 0, items: [] });
            assert(!String(t7.p_mensaje_resultado).startsWith('ERROR'), `[PG][Param=1] PUT permite cambiar a cliente sin vendedor con sellerId=null (msg=${t7.p_mensaje_resultado})`);
            const q7 = (await pool.query(`SELECT "sellerId" FROM public."Quotation" WHERE id = $1`, [t1.p_quotation_id])).rows[0];
            assert(q7.sellerId === null, `[PG][Param=1] Al cambiar a cliente sin vendedor, sellerId queda NULL`);

            // T8: Cambiar de cliente SIN vendedor a cliente CON vendedor
            const t8 = await callUpdate(t1.p_quotation_id, { clientId: clientWithSeller.id, sellerId: clientWithSeller.sellerId, branchId, currency: 'COP', exchangeRate: 1, totalAmount: 0, chargesAndTaxes: 0, commissionPercentage: 0, items: [] });
            assert(!String(t8.p_mensaje_resultado).startsWith('ERROR'), `[PG][Param=1] PUT permite cambiar a cliente con vendedor asignando su vendedor (msg=${t8.p_mensaje_resultado})`);
            const q8 = (await pool.query(`SELECT "sellerId" FROM public."Quotation" WHERE id = $1`, [t1.p_quotation_id])).rows[0];
            assert(q8.sellerId === clientWithSeller.sellerId, `[PG][Param=1] Al cambiar a cliente con vendedor, sellerId se actualiza (${q8.sellerId})`);

            // T9: Duplicar cotización mantiene vendedor asociado del cliente
            const dupRes = await pool.query(`CALL public."spCotizacionDuplicar"($1::INT, $2::INT, $3::INT, $4::TEXT)`, [t1.p_quotation_id, userId, 0, '']);
            const dupId = dupRes.rows[0].p_new_quotation_id;
            assert(dupId > 0, `[PG][Param=1] Duplicar cotización exitoso (ID=${dupId})`);
            createdIds.push(dupId);
            const qDup = (await pool.query(`SELECT "sellerId" FROM public."Quotation" WHERE id = $1`, [dupId])).rows[0];
            assert(qDup.sellerId === clientWithSeller.sellerId, `[PG][Param=1] Cotización duplicada conserva vendedor asociado del cliente`);

            // DESACTIVAR PARÁMETRO = '0'
            await pool.query(`UPDATE public."SystemParameter" SET value = '0' WHERE code = $1`, [PARAM_CODE]);

            // T10: Con parámetro en 0, permite vendedor diferente
            const t10 = await callCreate({ clientId: clientWithSeller.id, sellerId: otherSellerId, branchId, currency: 'COP', exchangeRate: 1, items: [] });
            assert(t10.p_quotation_id > 0 && !String(t10.p_mensaje_resultado).startsWith('ERROR'), `[PG][Param=0] Permite seleccionar otro vendedor cuando parámetro está en 0 (ID=${t10.p_quotation_id})`);
            createdIds.push(t10.p_quotation_id);

            // T11: Con parámetro en 0, permite asignar vendedor a cliente sin vendedor
            const t11 = await callCreate({ clientId: clientWithoutSeller.id, sellerId: sellerA.id, branchId, currency: 'COP', exchangeRate: 1, items: [] });
            assert(t11.p_quotation_id > 0 && !String(t11.p_mensaje_resultado).startsWith('ERROR'), `[PG][Param=0] Permite asignar vendedor manual a cliente sin vendedor cuando parámetro está en 0 (ID=${t11.p_quotation_id})`);
            createdIds.push(t11.p_quotation_id);
        } finally {
            await pool.query(`UPDATE public."SystemParameter" SET value = $1 WHERE code = $2`, [origParamVal, PARAM_CODE]);
            await pool.query(`UPDATE public."SystemParameter" SET value = $1 WHERE code = 'PERMITIR_COTIZACION_SIN_PRODUCTOS'`, [origSinProd]);
            for (const qId of createdIds) {
                await pool.query(`DELETE FROM public."Quotation" WHERE id = $1`, [qId]).catch(() => {});
            }
            for (const cId of tempClientIds) {
                await pool.query(`DELETE FROM public."Client" WHERE id = $1`, [cId]).catch(() => {});
            }
        }
    } finally {
        await pool.end();
    }
}

async function testSQLServer() {
    console.log('\n======================================================');
    console.log('  PRUEBAS MULTIBASE: SQL SERVER (Korex_Pruebas)');
    console.log('======================================================');
    const config = {
        server: process.env.SQLSERVER_HOST || process.env.SQLSERVER_SERVER || 'ZEUSAGENCIAS10',
        port: parseInt(process.env.SQLSERVER_PORT || '1433', 10),
        database: process.env.SQLSERVER_DATABASE || 'Korex_Pruebas',
        user: process.env.SQLSERVER_USER || 'zeusagencias',
        password: process.env.SQLSERVER_PASSWORD || 'zzeusagencias',
        options: { encrypt: false, trustServerCertificate: true }
    };
    const pool = await mssql.connect(config);
    const createdIds = [];
    const tempClientIds = [];
    let origParamVal = '0';

    try {
        // Sembrar idempotentemente si aún no se ejecutó 02_Seeds.sql en Korex_Pruebas
        await pool.request().query(`
            IF NOT EXISTS (SELECT 1 FROM dbo.[SystemParameter] WHERE [code] = N'${PARAM_CODE}')
                INSERT INTO dbo.[SystemParameter] ([code], [name], [value])
                VALUES (N'${PARAM_CODE}', N'Controla que el vendedor utilizado en las cotizaciones corresponda exclusivamente al vendedor asociado al cliente seleccionado, impidiendo su modificación manual.', N'0');
        `);

        const pRes = await pool.request().query(`SELECT [value] FROM dbo.[SystemParameter] WHERE [code] = N'${PARAM_CODE}'`);
        assert(pRes.recordset.length === 1, `Parámetro ${PARAM_CODE} existe en SQL Server`);
        origParamVal = pRes.recordset[0].value;

        const sellersRes = await pool.request().query(`SELECT TOP 2 id, code, name FROM dbo.[Seller] ORDER BY id ASC`);
        assert(sellersRes.recordset.length >= 2, 'Existen al menos 2 vendedores en SQL Server para pruebas');
        const sellerA = sellersRes.recordset[0];
        const sellerB = sellersRes.recordset[1];

        let clientWithSeller = (await pool.request().query(`SELECT TOP 1 id, sellerId FROM dbo.[Client] WHERE sellerId IS NOT NULL`)).recordset[0];
        let clientWithoutSeller = (await pool.request().query(`SELECT TOP 1 id, sellerId FROM dbo.[Client] WHERE sellerId IS NULL`)).recordset[0];

        if (!clientWithSeller) {
            const ins = await pool.request()
                .input('sId', mssql.Int, sellerA.id)
                .query(`INSERT INTO dbo.[Client] (name, document, sellerId, isActive) OUTPUT INSERTED.id, INSERTED.sellerId VALUES (N'TEST CLIENT WITH SELLER', N'TEST-CWS-9991', @sId, 1)`);
            clientWithSeller = ins.recordset[0];
            tempClientIds.push(clientWithSeller.id);
        }
        if (!clientWithoutSeller) {
            const ins = await pool.request()
                .query(`INSERT INTO dbo.[Client] (name, document, sellerId, isActive) OUTPUT INSERTED.id, INSERTED.sellerId VALUES (N'TEST CLIENT NO SELLER', N'TEST-CNS-9992', NULL, 1)`);
            clientWithoutSeller = ins.recordset[0];
            tempClientIds.push(clientWithoutSeller.id);
        }

        const otherSellerId = clientWithSeller.sellerId === sellerA.id ? sellerB.id : sellerA.id;
        const branchId = (await pool.request().query(`SELECT TOP 1 id FROM dbo.[Branch] ORDER BY id ASC`)).recordset[0]?.id || 1;
        const userId = (await pool.request().query(`SELECT TOP 1 id FROM dbo.[User] ORDER BY id ASC`)).recordset[0]?.id || 1;

        try {
            // ACTIVAR PARÁMETRO = '1'
            await pool.request().query(`UPDATE dbo.[SystemParameter] SET [value] = N'1' WHERE [code] = N'${PARAM_CODE}'`);

            const callCreate = async (payload) => {
                const r = await pool.request()
                    .input('p_data', mssql.NVarChar(mssql.MAX), JSON.stringify(payload))
                    .input('p_acting_user_id', mssql.Int, userId)
                    .execute('dbo.spCotizacionCrear');
                return r.recordset?.[0] || {};
            };
            const callUpdate = async (id, payload) => {
                const r = await pool.request()
                    .input('p_id', mssql.Int, id)
                    .input('p_data', mssql.NVarChar(mssql.MAX), JSON.stringify(payload))
                    .input('p_acting_user_id', mssql.Int, userId)
                    .execute('dbo.spCotizacionActualizar');
                return r.recordset?.[0] || {};
            };

            // T1: Cliente CON vendedor + vendedor correcto
            const t1 = await callCreate({ clientId: clientWithSeller.id, sellerId: clientWithSeller.sellerId, branchId, currency: 'COP', exchangeRate: 1, items: [] });
            assert(t1.p_quotation_id > 0 && !String(t1.p_mensaje_resultado).startsWith('ERROR'), `[MSSQL][Param=1] Crear cotización con vendedor asociado del cliente (ID=${t1.p_quotation_id})`);
            createdIds.push(t1.p_quotation_id);
            const q1 = (await pool.request().input('id', mssql.Int, t1.p_quotation_id).query(`SELECT sellerId FROM dbo.[Quotation] WHERE id = @id`)).recordset[0];
            assert(q1.sellerId === clientWithSeller.sellerId, `[MSSQL][Param=1] Vendedor guardado coincide con cliente (${q1.sellerId})`);

            // T2: Cliente CON vendedor + vendedor DIFERENTE
            const t2 = await callCreate({ clientId: clientWithSeller.id, sellerId: otherSellerId, branchId, currency: 'COP', exchangeRate: 1, items: [] });
            assert(String(t2.p_mensaje_resultado).startsWith('ERROR'), `[MSSQL][Param=1] Rechaza crear con vendedor diferente al del cliente`);

            // T3: Cliente CON vendedor + vendedor NULL
            const t3 = await callCreate({ clientId: clientWithSeller.id, sellerId: null, branchId, currency: 'COP', exchangeRate: 1, items: [] });
            assert(String(t3.p_mensaje_resultado).startsWith('ERROR'), `[MSSQL][Param=1] Rechaza crear con vendedor nulo cuando cliente tiene vendedor`);

            // T4: Cliente SIN vendedor + vendedor NULL
            const t4 = await callCreate({ clientId: clientWithoutSeller.id, sellerId: null, branchId, currency: 'COP', exchangeRate: 1, items: [] });
            assert(t4.p_quotation_id > 0 && !String(t4.p_mensaje_resultado).startsWith('ERROR'), `[MSSQL][Param=1] Crear cotización para cliente sin vendedor con sellerId=null (ID=${t4.p_quotation_id})`);
            createdIds.push(t4.p_quotation_id);
            const q4 = (await pool.request().input('id', mssql.Int, t4.p_quotation_id).query(`SELECT sellerId FROM dbo.[Quotation] WHERE id = @id`)).recordset[0];
            assert(q4.sellerId === null, `[MSSQL][Param=1] Vendedor guardado es NULL para cliente sin vendedor`);

            // T5: Cliente SIN vendedor + vendedor manual
            const t5 = await callCreate({ clientId: clientWithoutSeller.id, sellerId: sellerA.id, branchId, currency: 'COP', exchangeRate: 1, items: [] });
            assert(String(t5.p_mensaje_resultado).startsWith('ERROR'), `[MSSQL][Param=1] Rechaza asignar vendedor manual a cliente sin vendedor`);

            // T6: PUT intentando alterar vendedor
            const t6 = await callUpdate(t1.p_quotation_id, { clientId: clientWithSeller.id, sellerId: otherSellerId, branchId, currency: 'COP', exchangeRate: 1, items: [] });
            assert(String(t6.p_mensaje_resultado).startsWith('ERROR'), `[MSSQL][Param=1] PUT rechaza alterar vendedor manualmente`);

            // T7: Cambiar de cliente CON vendedor a cliente SIN vendedor
            const t7 = await callUpdate(t1.p_quotation_id, { clientId: clientWithoutSeller.id, sellerId: null, branchId, currency: 'COP', exchangeRate: 1, items: [] });
            assert(!String(t7.p_mensaje_resultado).startsWith('ERROR'), `[MSSQL][Param=1] PUT permite cambiar a cliente sin vendedor con sellerId=null`);
            const q7 = (await pool.request().input('id', mssql.Int, t1.p_quotation_id).query(`SELECT sellerId FROM dbo.[Quotation] WHERE id = @id`)).recordset[0];
            assert(q7.sellerId === null, `[MSSQL][Param=1] Al cambiar a cliente sin vendedor, sellerId queda NULL`);

            // T8: Cambiar de cliente SIN vendedor a cliente CON vendedor
            const t8 = await callUpdate(t1.p_quotation_id, { clientId: clientWithSeller.id, sellerId: clientWithSeller.sellerId, branchId, currency: 'COP', exchangeRate: 1, items: [] });
            assert(!String(t8.p_mensaje_resultado).startsWith('ERROR'), `[MSSQL][Param=1] PUT permite cambiar a cliente con vendedor asignando su vendedor`);
            const q8 = (await pool.request().input('id', mssql.Int, t1.p_quotation_id).query(`SELECT sellerId FROM dbo.[Quotation] WHERE id = @id`)).recordset[0];
            assert(q8.sellerId === clientWithSeller.sellerId, `[MSSQL][Param=1] Al cambiar a cliente con vendedor, sellerId se actualiza (${q8.sellerId})`);

            // T9: Duplicar cotización mantiene vendedor asociado del cliente
            const dupRes = await pool.request()
                .input('p_quotation_id', mssql.Int, t1.p_quotation_id)
                .input('p_acting_user_id', mssql.Int, userId)
                .execute('dbo.spCotizacionDuplicar');
            const dupId = dupRes.recordset?.[0]?.p_new_quotation_id;
            assert(dupId > 0, `[MSSQL][Param=1] Duplicar cotización exitoso (ID=${dupId})`);
            createdIds.push(dupId);
            const qDup = (await pool.request().input('id', mssql.Int, dupId).query(`SELECT sellerId FROM dbo.[Quotation] WHERE id = @id`)).recordset[0];
            assert(qDup.sellerId === clientWithSeller.sellerId, `[MSSQL][Param=1] Cotización duplicada conserva vendedor asociado del cliente`);

            // DESACTIVAR PARÁMETRO = '0'
            await pool.request().query(`UPDATE dbo.[SystemParameter] SET [value] = N'0' WHERE [code] = N'${PARAM_CODE}'`);

            // T10: Con parámetro en 0, permite vendedor diferente
            const t10 = await callCreate({ clientId: clientWithSeller.id, sellerId: otherSellerId, branchId, currency: 'COP', exchangeRate: 1, items: [] });
            assert(t10.p_quotation_id > 0 && !String(t10.p_mensaje_resultado).startsWith('ERROR'), `[MSSQL][Param=0] Permite seleccionar otro vendedor cuando parámetro está en 0 (ID=${t10.p_quotation_id})`);
            createdIds.push(t10.p_quotation_id);

            // T11: Con parámetro en 0, permite asignar vendedor manual a cliente sin vendedor
            const t11 = await callCreate({ clientId: clientWithoutSeller.id, sellerId: sellerA.id, branchId, currency: 'COP', exchangeRate: 1, items: [] });
            assert(t11.p_quotation_id > 0 && !String(t11.p_mensaje_resultado).startsWith('ERROR'), `[MSSQL][Param=0] Permite asignar vendedor manual a cliente sin vendedor cuando parámetro está en 0 (ID=${t11.p_quotation_id})`);
            createdIds.push(t11.p_quotation_id);
        } finally {
            await pool.request().input('v', mssql.NVarChar, origParamVal).query(`UPDATE dbo.[SystemParameter] SET [value] = @v WHERE [code] = N'${PARAM_CODE}'`);
            for (const qId of createdIds) {
                await pool.request().input('id', mssql.Int, qId).query(`DELETE FROM dbo.[QuotationStateHistory] WHERE quotationId = @id; DELETE FROM dbo.[Quotation] WHERE id = @id;`).catch(() => {});
            }
            for (const cId of tempClientIds) {
                await pool.request().input('id', mssql.Int, cId).query(`DELETE FROM dbo.[Client] WHERE id = @id;`).catch(() => {});
            }
        }
    } finally {
        await pool.close();
    }
}

(async () => {
    try {
        await testPostgreSQL();
        await testSQLServer();
        console.log('\n======================================================');
        console.log('  ✅ TODAS LAS PRUEBAS MULTIBASE PASARON (PG + MSSQL)');
        console.log('======================================================\n');
        process.exit(0);
    } catch (err) {
        console.error('\n❌ ERROR EN PRUEBAS:', err.message);
        process.exit(1);
    }
})();
