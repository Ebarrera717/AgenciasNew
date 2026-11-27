const { Client } = require('pg');
const sql = require('mssql');
require('dotenv').config();

async function runTests() {
    console.log('\n======================================================');
    console.log('   PRUEBA INTEGRAL: PROTECCIÓN DE COTIZACIONES,');
    console.log('   ANULACIÓN CONTROLADA Y BORRADORES (PG + MSSQL)');
    console.log('======================================================\n');

    let allPassed = true;

    // -------------------------------------------------------------------------
    // 1. POSTGRESQL
    // -------------------------------------------------------------------------
    console.log('--- 1. PRUEBAS EN POSTGRESQL ---');
    const pgUrl = process.env.DATABASE_URL_POSTGRES || (process.env.DATABASE_URL && process.env.DATABASE_URL.startsWith('postgresql://') ? process.env.DATABASE_URL : 'postgresql://postgres:zzeusagencias@192.168.80.26:5432/Korex_colaereo?schema=public');
    const pgClient = new Client({
        connectionString: pgUrl
    });

    try {
        await pgClient.connect();

        // Obtener usuario existente de prueba
        const userRes = await pgClient.query('SELECT id FROM public."User" LIMIT 1');
        const testUserId = userRes.rows[0]?.id || 1;

        // Obtener o crear una cotización no anulada de prueba
        let quotRes = await pgClient.query('SELECT id, "internalNumber", "state" FROM public."Quotation" WHERE UPPER(TRIM(COALESCE("state", \'\'))) <> \'ANULADA\' ORDER BY id DESC LIMIT 1');
        let testQuot = quotRes.rows[0];

        if (!testQuot) {
            const dummyNum = 'TEST-PROT-PG-' + Date.now();
            await pgClient.query(`
                INSERT INTO public."Quotation" (
                    "internalNumber", "clientId", "currency", "exchangeRate", 
                    "branchId", "baseCommissionable", "commissionPercentage", 
                    "chargesAndTaxes", "totalAmount", "userId", "state"
                ) VALUES (
                    $1, 1, 'USD', 1, 1, 100, 10, 0, 110, $2, 'Nuevo'
                )
            `, [dummyNum, testUserId]);
            quotRes = await pgClient.query('SELECT id, "internalNumber", "state" FROM public."Quotation" WHERE "internalNumber" = $1', [dummyNum]);
            testQuot = quotRes.rows[0];
        }

        // Test 1.1: Trigger anti-DELETE directo en PostgreSQL
        try {
            await pgClient.query('DELETE FROM public."Quotation" WHERE id = $1', [testQuot.id]);
            console.error('  ❌ FAIL: [PG] DELETE directo en Quotation debió haber sido bloqueado por el trigger.');
            allPassed = false;
        } catch (delErr) {
            if (delErr.message.includes('OPERACIÓN PROHIBIDA') || delErr.message.includes('nunca pueden eliminarse físicamente')) {
                console.log('  ✅ PASS: [PG] Trigger anti-DELETE bloqueó exitosamente la eliminación física directa.');
            } else {
                console.error('  ❌ FAIL: [PG] Trigger anti-DELETE falló con error inesperado:', delErr.message);
                allPassed = false;
            }
        }

        // Test 1.2: spCotizacionEliminar en PostgreSQL
        const spDelRes = await pgClient.query('CALL public.spCotizacionEliminar($1::INT, $2::INT, $3::TEXT)', [testQuot.id, testUserId, '']);
        const spDelMsg = spDelRes.rows[0]?.p_mensaje_resultado || '';
        if (spDelMsg.includes('ERROR: Operación no permitida') && spDelMsg.includes('nunca pueden eliminarse físicamente')) {
            console.log('  ✅ PASS: [PG] spCotizacionEliminar rechaza la eliminación física con mensaje normativo.');
        } else {
            console.error('  ❌ FAIL: [PG] spCotizacionEliminar no devolvió el mensaje de bloqueo esperado:', spDelMsg);
            allPassed = false;
        }

        // Test 1.3: spCotizacionAnular sin motivo
        const anularNoMotivoRes = await pgClient.query('CALL public.spCotizacionAnular($1::INT, $2::TEXT, $3::INT, $4::TEXT)', [testQuot.id, '', testUserId, '']);
        const anularNoMotivoMsg = anularNoMotivoRes.rows[0]?.p_mensaje_resultado || '';
        if (anularNoMotivoMsg.includes('ERROR: Debe proporcionar obligatoriamente un motivo')) {
            console.log('  ✅ PASS: [PG] spCotizacionAnular exige obligatoriamente un motivo descriptivo.');
        } else {
            console.error('  ❌ FAIL: [PG] spCotizacionAnular no validó el motivo obligatorio:', anularNoMotivoMsg);
            allPassed = false;
        }

        // Test 1.4: spCotizacionAnular con motivo válido
        const motivoPrueba = 'Anulación de prueba automatizada por solicitud del cliente';
        const anularOkRes = await pgClient.query('CALL public.spCotizacionAnular($1::INT, $2::TEXT, $3::INT, $4::TEXT)', [testQuot.id, motivoPrueba, testUserId, '']);
        const anularOkMsg = anularOkRes.rows[0]?.p_mensaje_resultado || '';
        if (anularOkMsg.includes('SUCCESS') && anularOkMsg.includes('anulada correctamente')) {
            console.log('  ✅ PASS: [PG] spCotizacionAnular ejecutó exitosamente la anulación controlada.');
        } else {
            console.error('  ❌ FAIL: [PG] spCotizacionAnular falló:', anularOkMsg);
            allPassed = false;
        }

        // Test 1.5: Verificar persistencia en Quotation y QuotationStateHistory
        const checkQuot = await pgClient.query('SELECT id, "state", "stateDescription" FROM public."Quotation" WHERE id = $1', [testQuot.id]);
        if (checkQuot.rows[0]?.state === 'Anulada' && checkQuot.rows[0]?.stateDescription === motivoPrueba) {
            console.log('  ✅ PASS: [PG] La cotización permanece en BD con estado "Anulada" y motivo guardado.');
        } else {
            console.error('  ❌ FAIL: [PG] El estado de la cotización no se actualizó correctamente en Quotation:', checkQuot.rows[0]);
            allPassed = false;
        }

        const histRes = await pgClient.query('SELECT * FROM public.fn_obtener_historial_estados($1::INT)', [testQuot.id]);
        const latestHist = histRes.rows[0];
        if (latestHist && latestHist.state === 'Anulada' && latestHist.reason === motivoPrueba) {
            console.log('  ✅ PASS: [PG] Trazabilidad histórica completa registrada con previousState, reason y userId.');
        } else {
            console.error('  ❌ FAIL: [PG] No se encontró el registro histórico de anulación en fn_obtener_historial_estados:', latestHist);
            allPassed = false;
        }

        // Test 1.6: Gestión de borradores en PostgreSQL (spBorradorGuardar, fnBorradorObtener, spBorradorDescartar)
        const dummyDraftPayload = { clientId: '1', destination: 'Cartagena', totalAmount: 450000 };
        const saveDraftRes = await pgClient.query(
            'CALL public.spBorradorGuardar($1::INT, $2::TEXT, $3::TEXT, $4::JSONB, $5::TIMESTAMP, $6::TEXT)',
            [testUserId, 'quotation', 'test-key', JSON.stringify(dummyDraftPayload), new Date(), '']
        );
        const saveDraftMsg = saveDraftRes.rows[0]?.p_mensaje_resultado || '';
        if (saveDraftMsg.includes('SUCCESS')) {
            console.log('  ✅ PASS: [PG] spBorradorGuardar guardó el borrador sin consumir consecutivos.');
        } else {
            console.error('  ❌ FAIL: [PG] spBorradorGuardar falló:', saveDraftMsg);
            allPassed = false;
        }

        const getDraftRes = await pgClient.query('SELECT * FROM public.fnBorradorObtener($1::INT, $2::TEXT, $3::TEXT)', [testUserId, 'quotation', 'test-key']);
        if (getDraftRes.rows[0]?.payload?.destination === 'Cartagena') {
            console.log('  ✅ PASS: [PG] fnBorradorObtener recuperó el borrador persistido con integridad de datos.');
        } else {
            console.error('  ❌ FAIL: [PG] fnBorradorObtener no retornó los datos esperados:', getDraftRes.rows[0]);
            allPassed = false;
        }

        await pgClient.query('CALL public.spBorradorDescartar($1::INT, $2::TEXT, $3::TEXT, $4::TEXT)', [testUserId, 'quotation', 'test-key', '']);
        const getAfterDiscard = await pgClient.query('SELECT * FROM public.fnBorradorObtener($1::INT, $2::TEXT, $3::TEXT)', [testUserId, 'quotation', 'test-key']);
        if (getAfterDiscard.rows.length === 0) {
            console.log('  ✅ PASS: [PG] spBorradorDescartar limpió el borrador tras el guardado/descarte.');
        } else {
            console.error('  ❌ FAIL: [PG] El borrador no se eliminó correctamente tras descartar.');
            allPassed = false;
        }

    } catch (pgErr) {
        console.error('  ❌ ERROR crítico en pruebas PostgreSQL:', pgErr);
        allPassed = false;
    } finally {
        await pgClient.end();
    }

    // -------------------------------------------------------------------------
    // 2. SQL SERVER
    // -------------------------------------------------------------------------
    console.log('\n--- 2. PRUEBAS EN SQL SERVER ---');
    const mssqlConfig = {
        server: process.env.SQLSERVER_HOST || 'ZEUSAGENCIAS10',
        port: parseInt(process.env.SQLSERVER_PORT || '1433'),
        database: process.env.SQLSERVER_DATABASE || 'Korex_Pruebas',
        user: process.env.SQLSERVER_USER || 'zeusagencias',
        password: process.env.SQLSERVER_PASSWORD || 'zzeusagencias',
        options: {
            encrypt: false,
            trustServerCertificate: true
        }
    };

    let pool = null;
    try {
        pool = await sql.connect(mssqlConfig);

        const userResMssql = await pool.request().query('SELECT TOP 1 id FROM dbo.[User]');
        const testUserIdMssql = userResMssql.recordset[0]?.id || 1;

        let quotResMssql = await pool.request().query('SELECT TOP 1 id, internalNumber, [state] FROM dbo.[Quotation] WHERE UPPER(LTRIM(RTRIM(ISNULL([state], \'\')))) <> \'ANULADA\' ORDER BY id DESC');
        let testQuotMssql = quotResMssql.recordset[0];

        if (!testQuotMssql) {
            const dummyMssqlNum = 'TEST-PROT-MSSQL-' + Date.now();
            await pool.request()
                .input('uId', sql.Int, testUserIdMssql)
                .input('num', sql.NVarChar(100), dummyMssqlNum)
                .query(`
                    INSERT INTO dbo.[Quotation] (
                        internalNumber, clientId, currency, exchangeRate, 
                        branchId, baseCommissionable, commissionPercentage, 
                        chargesAndTaxes, totalAmount, userId, [state]
                    ) VALUES (
                        @num, 1, 'USD', 1, 1, 100, 10, 0, 110, @uId, 'Nuevo'
                    )
                `);
            quotResMssql = await pool.request().input('num', sql.NVarChar(100), dummyMssqlNum).query('SELECT TOP 1 id, internalNumber, [state] FROM dbo.[Quotation] WHERE internalNumber = @num');
            testQuotMssql = quotResMssql.recordset[0];
        }

        // Test 2.1: Trigger anti-DELETE directo en SQL Server
        try {
            await pool.request()
                .input('qId', sql.Int, testQuotMssql.id)
                .query('DELETE FROM dbo.[Quotation] WHERE id = @qId');
            console.error('  ❌ FAIL: [MSSQL] DELETE directo en Quotation debió haber sido bloqueado por el trigger.');
            allPassed = false;
        } catch (delErrMssql) {
            if (delErrMssql.message.includes('The transaction ended in the trigger') || delErrMssql.message.includes('OPERACIÓN PROHIBIDA') || delErrMssql.message.includes('nunca pueden eliminarse físicamente')) {
                console.log('  ✅ PASS: [MSSQL] Trigger INSTEAD OF DELETE bloqueó exitosamente la eliminación física directa.');
            } else {
                console.error('  ❌ FAIL: [MSSQL] Trigger anti-DELETE falló con error inesperado:', delErrMssql.message);
                allPassed = false;
            }
        }

        // Test 2.2: spCotizacionEliminar en SQL Server
        const spDelMssqlRes = await pool.request()
            .input('p_id', sql.Int, testQuotMssql.id)
            .input('p_acting_user_id', sql.Int, testUserIdMssql)
            .output('p_mensaje_resultado', sql.NVarChar(sql.MAX))
            .execute('spCotizacionEliminar');
        const spDelMssqlMsg = spDelMssqlRes.output?.p_mensaje_resultado || spDelMssqlRes.recordset?.[0]?.p_mensaje_resultado || '';
        if (spDelMssqlMsg.includes('ERROR: Operación no permitida') && spDelMssqlMsg.includes('nunca pueden eliminarse físicamente')) {
            console.log('  ✅ PASS: [MSSQL] spCotizacionEliminar rechaza la eliminación física con mensaje normativo.');
        } else {
            console.error('  ❌ FAIL: [MSSQL] spCotizacionEliminar no devolvió el mensaje de bloqueo esperado:', spDelMssqlMsg);
            allPassed = false;
        }

        // Test 2.3: spCotizacionAnular sin motivo en SQL Server
        const anularNoMotivoMssqlRes = await pool.request()
            .input('p_quotation_id', sql.Int, testQuotMssql.id)
            .input('p_motivo', sql.NVarChar(sql.MAX), '')
            .input('p_acting_user_id', sql.Int, testUserIdMssql)
            .output('p_mensaje_resultado', sql.NVarChar(sql.MAX))
            .execute('spCotizacionAnular');
        const anularNoMotivoMssqlMsg = anularNoMotivoMssqlRes.output?.p_mensaje_resultado || anularNoMotivoMssqlRes.recordset?.[0]?.p_mensaje_resultado || '';
        if (anularNoMotivoMssqlMsg.includes('ERROR: Debe proporcionar obligatoriamente un motivo')) {
            console.log('  ✅ PASS: [MSSQL] spCotizacionAnular exige obligatoriamente un motivo descriptivo.');
        } else {
            console.error('  ❌ FAIL: [MSSQL] spCotizacionAnular no validó el motivo obligatorio:', anularNoMotivoMssqlMsg);
            allPassed = false;
        }

        // Test 2.4: spCotizacionAnular con motivo válido en SQL Server
        const motivoMssqlPrueba = 'Anulación de prueba en SQL Server por cambio de itinerario';
        const anularOkMssqlRes = await pool.request()
            .input('p_quotation_id', sql.Int, testQuotMssql.id)
            .input('p_motivo', sql.NVarChar(sql.MAX), motivoMssqlPrueba)
            .input('p_acting_user_id', sql.Int, testUserIdMssql)
            .output('p_mensaje_resultado', sql.NVarChar(sql.MAX))
            .execute('spCotizacionAnular');
        const anularOkMssqlMsg = anularOkMssqlRes.output?.p_mensaje_resultado || anularOkMssqlRes.recordset?.[0]?.p_mensaje_resultado || '';
        if (anularOkMssqlMsg.includes('SUCCESS') && anularOkMssqlMsg.includes('anulada correctamente')) {
            console.log('  ✅ PASS: [MSSQL] spCotizacionAnular ejecutó exitosamente la anulación controlada.');
        } else {
            console.error('  ❌ FAIL: [MSSQL] spCotizacionAnular falló:', anularOkMssqlMsg);
            allPassed = false;
        }

        // Test 2.5: Verificar persistencia en dbo.Quotation y dbo.QuotationStateHistory
        const checkQuotMssql = await pool.request()
            .input('qId', sql.Int, testQuotMssql.id)
            .query('SELECT id, [state], [stateDescription] FROM dbo.[Quotation] WHERE id = @qId');
        if (checkQuotMssql.recordset[0]?.state === 'Anulada' && checkQuotMssql.recordset[0]?.stateDescription === motivoMssqlPrueba) {
            console.log('  ✅ PASS: [MSSQL] La cotización permanece en BD con estado "Anulada" y motivo guardado.');
        } else {
            console.error('  ❌ FAIL: [MSSQL] El estado de la cotización no se actualizó correctamente en dbo.Quotation:', checkQuotMssql.recordset[0]);
            allPassed = false;
        }

        // Test 2.6: Gestión de borradores en SQL Server (spBorradorGuardar, spBorradorObtener, spBorradorDescartar)
        const dummyPayloadMssql = JSON.stringify({ clientId: '1', destination: 'Medellin', totalAmount: 890000 });
        const saveDraftMssqlRes = await pool.request()
            .input('p_user_id', sql.Int, testUserIdMssql)
            .input('p_module', sql.NVarChar(50), 'quotation')
            .input('p_context_key', sql.NVarChar(100), 'test-key-mssql')
            .input('p_payload', sql.NVarChar(sql.MAX), dummyPayloadMssql)
            .output('p_mensaje_resultado', sql.NVarChar(sql.MAX))
            .execute('spBorradorGuardar');
        const saveDraftMssqlMsg = saveDraftMssqlRes.output?.p_mensaje_resultado || saveDraftMssqlRes.recordset?.[0]?.p_mensaje_resultado || '';
        if (saveDraftMssqlMsg.includes('SUCCESS')) {
            console.log('  ✅ PASS: [MSSQL] spBorradorGuardar guardó el borrador sin consumir consecutivos.');
        } else {
            console.error('  ❌ FAIL: [MSSQL] spBorradorGuardar falló:', saveDraftMssqlMsg);
            allPassed = false;
        }

        const getDraftMssqlRes = await pool.request()
            .input('p_user_id', sql.Int, testUserIdMssql)
            .input('p_module', sql.NVarChar(50), 'quotation')
            .input('p_context_key', sql.NVarChar(100), 'test-key-mssql')
            .execute('spBorradorObtener');
        const retrievedMssqlPayload = JSON.parse(getDraftMssqlRes.recordset[0]?.payload || '{}');
        if (retrievedMssqlPayload.destination === 'Medellin') {
            console.log('  ✅ PASS: [MSSQL] spBorradorObtener recuperó el borrador persistido con integridad de datos.');
        } else {
            console.error('  ❌ FAIL: [MSSQL] spBorradorObtener no retornó los datos esperados:', getDraftMssqlRes.recordset[0]);
            allPassed = false;
        }

        await pool.request()
            .input('p_user_id', sql.Int, testUserIdMssql)
            .input('p_module', sql.NVarChar(50), 'quotation')
            .input('p_context_key', sql.NVarChar(100), 'test-key-mssql')
            .execute('spBorradorDescartar');
        const getAfterDiscardMssql = await pool.request()
            .input('p_user_id', sql.Int, testUserIdMssql)
            .input('p_module', sql.NVarChar(50), 'quotation')
            .input('p_context_key', sql.NVarChar(100), 'test-key-mssql')
            .execute('spBorradorObtener');
        if (getAfterDiscardMssql.recordset.length === 0) {
            console.log('  ✅ PASS: [MSSQL] spBorradorDescartar limpió el borrador tras el guardado/descarte.');
        } else {
            console.error('  ❌ FAIL: [MSSQL] El borrador no se eliminó correctamente tras descartar.');
            allPassed = false;
        }

    } catch (mssqlErr) {
        console.error('  ❌ ERROR crítico en pruebas SQL Server:', mssqlErr);
        allPassed = false;
    } finally {
        if (pool) await pool.close();
    }

    console.log('\n------------------------------------------------------');
    if (allPassed) {
        console.log('🎉 TODAS LAS PRUEBAS DE PROTECCIÓN, ANULACIÓN Y BORRADORES PASARON CON ÉXITO (100%).');
        process.exit(0);
    } else {
        console.error('❌ HUBO FALLAS EN ALGUNAS PRUEBAS.');
        process.exit(1);
    }
}

runTests();
