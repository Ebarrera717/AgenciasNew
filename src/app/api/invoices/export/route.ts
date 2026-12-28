import { NextRequest, NextResponse } from 'next/server'
import { executePostgresQuery } from '@/lib/postgres'
import { isSQLServerMode, getSQLServerConnection, executeSQLServerProcedure, getZeusERPDatabaseName } from '@/lib/sqlserver'
import { registerLog } from '@/lib/logger'
import { generateTraceCode, recordTraceEvent } from '@/lib/traceability'

function formatZeusConsecutive(rawMsg: string): string {
    if (!rawMsg) return '';
    const clean = rawMsg.split('--- DYNAMIC EXECUTION TRACE ---')[0].trim();
    // Pattern like 55-66-00000025 or 55-3300000102-61494
    const match = clean.match(/([A-Z0-9]{2})-([A-Z0-9]{2})-?([0-9]{8})/i);
    if (match) {
        return `${match[1]}-${match[2]}-${match[3]}`;
    }
    return '';
}

export async function POST(req: NextRequest) {
    const traceCode = generateTraceCode();
    try {
        const body = await req.json()
        const { ids } = body
        const { requireActingUserId, MissingActingUserError } = await import('@/lib/acting-user')
        let userId: number
        try {
            userId = await requireActingUserId(req, body)
        } catch (err: any) {
            if (err instanceof MissingActingUserError) {
                return NextResponse.json({ success: false, message: err.message, traceCode }, { status: err.statusCode })
            }
            throw err
        }

        const idArray: number[] = (Array.isArray(ids) ? ids : ids.toString().split(',')).map((id: any) => parseInt(String(id).trim(), 10)).filter((n: number) => !isNaN(n));

        if (idArray.length === 0) {
            return NextResponse.json({ message: 'No valid invoice IDs provided' }, { status: 400 });
        }

        // Regla estricta de destino único: si SISTEMA_CONTABLE es KOREX_CONTABILIDAD,
        // impedir cualquier exportación hacia Zeus ERP.
        try {
            let activeSystem = '';
            if (isSQLServerMode()) {
                const sysPool = await getSQLServerConnection();
                const sysRes = await sysPool.request().query(`SELECT TOP 1 [value] FROM dbo.[SystemParameter] WHERE UPPER([code]) = N'SISTEMA_CONTABLE'`);
                await sysPool.close();
                activeSystem = String(sysRes.recordset?.[0]?.value || '').trim().toUpperCase();
            } else {
                const sysRows = await executePostgresQuery(`SELECT value FROM public."SystemParameter" WHERE UPPER(code) = 'SISTEMA_CONTABLE' LIMIT 1`);
                activeSystem = String(sysRows?.[0]?.value || '').trim().toUpperCase();
            }
            if (activeSystem === 'KOREX_CONTABILIDAD') {
                return NextResponse.json(
                    {
                        success: false,
                        message: 'El sistema está configurado para KOREX Contabilidad (SISTEMA_CONTABLE = KOREX_CONTABILIDAD). La exportación a Zeus ERP está deshabilitada; contabilice las facturas desde el módulo Contabilidad.',
                        traceCode,
                    },
                    { status: 409 },
                );
            }
        } catch (sysErr: any) {
            console.warn('[EXPORT_API] No se pudo verificar SISTEMA_CONTABLE:', sysErr?.message);
        }

        const { protectedInvoice } = await import('@/lib/accounting/service')
        if (await protectedInvoice(idArray)) {
            return NextResponse.json({ message: 'El lote incluye facturas asignadas a KOREX Contabilidad. Retírelas antes de exportar.' }, { status: 409 })
        }
        // Consultar estado previo de las facturas en la base de datos activa
        const invoiceNumberMap: Record<number, string> = {};
        const alreadyExportedIds: number[] = [];

        try {
            if (isSQLServerMode()) {
                const pool = await getSQLServerConnection();
                const res = await pool.request().query(`SELECT id, internalNumber, serie, consecutivo, [state], zeusInvoiceNumber FROM dbo.[Invoices] WHERE id IN (${idArray.join(',')})`);
                await pool.close();
                for (const r of res.recordset) {
                    const num = r.internalNumber || (r.consecutivo ? (r.serie ? `${r.serie}-${r.consecutivo}` : `FAC-${r.consecutivo}`) : `FAC-${r.id}`);
                    invoiceNumberMap[r.id] = num;
                    const st = (r.state || '').toUpperCase();
                    if (st === 'EXPORTED' || st === 'EXPORTADA' || (r.zeusInvoiceNumber && String(r.zeusInvoiceNumber).trim() !== '')) {
                        alreadyExportedIds.push(r.id);
                    }
                }
            } else {
                const res = await executePostgresQuery(
                    `SELECT id, "internalNumber", serie, consecutivo, state, "zeusInvoiceNumber" FROM public."Invoices" WHERE id IN (${idArray.join(',')})`
                );
                for (const r of res) {
                    const num = r.internalNumber || (r.consecutivo ? (r.serie ? `${r.serie}-${r.consecutivo}` : `FAC-${r.consecutivo}`) : `FAC-${r.id}`);
                    invoiceNumberMap[r.id] = num;
                    const st = (r.state || '').toUpperCase();
                    if (st === 'EXPORTED' || st === 'EXPORTADA' || (r.zeusInvoiceNumber && String(r.zeusInvoiceNumber).trim() !== '')) {
                        alreadyExportedIds.push(r.id);
                    }
                }
            }
        } catch (e: any) {
            console.warn('[EXPORT_API] No se pudieron consultar números de factura:', e.message);
        }

        // Si todas las facturas enviadas ya fueron exportadas, detener fail fast
        if (alreadyExportedIds.length > 0 && alreadyExportedIds.length === idArray.length) {
            const numList = alreadyExportedIds.map(id => invoiceNumberMap[id] || `ID #${id}`).join(', ');
            return NextResponse.json({
                success: false,
                message: `⚠️ La(s) factura(s) seleccionada(s) (${numList}) ya fue(ron) exportada(s) a Zeus ERP previamente y no pueden re-exportarse.`,
                alreadyExported: true,
                traceCode
            }, { status: 400 });
        }

        // Filtrar únicamente los IDs pendientes
        const pendingIds = idArray.filter((id: number) => !alreadyExportedIds.includes(id));
        const idsStr = pendingIds.join(',');

        // 1. Obtener XML (dual motor support)
        let xmlStr = '';
        if (isSQLServerMode()) {
            const sqlResult = await executeSQLServerProcedure('spExportInvoices', { 
                Envoices_id: idsStr, 
                User_id: Number(userId) 
            });
            xmlStr = Array.isArray(sqlResult) && sqlResult.length > 0 
                ? (sqlResult[0]?.mensaje_resultado || sqlResult[0]?.xml || '') 
                : '';
        } else {
            const result = await executePostgresQuery(
                `CALL spExportInvoices($1, $2, $3)`,
                [idsStr, Number(userId), '']
            );
            const row = result && result.length > 0 ? result[0] : null;
            xmlStr = (row?.mensaje_resultado || row?.p_mensaje_resultado || (row && typeof row === 'object' ? Object.values(row)[0] : '')) as string;
        }

        if (!xmlStr || typeof xmlStr !== 'string') {
            await recordTraceEvent({
                code: traceCode,
                userId: userId ? Number(userId) : null,
                origin: 'EXPORTACION',
                module: 'Facturación',
                screen: 'Exportación Zeus ERP',
                action: 'EXPORTAR_FACTURAS',
                process: 'Generación XML',
                eventType: 'ERROR',
                stepName: 'Error al generar XML',
                endpoint: '/api/invoices/export',
                status: 'ERROR',
                techMessage: 'spExportInvoices no devolvió una cadena XML válida',
                functionalMessage: 'No se pudo generar la estructura XML de facturación'
            });
            await registerLog(userId, 'INVOICE', 'EXPORT_ERROR', 'No se generó XML para facturas', { ids: idsStr });
            return NextResponse.json({ message: 'Error en generación de XML de facturación', traceCode }, { status: 500 })
        }

        // 1.5 Aplicar Parametrización Dinámica de Descripción de Ítems y Observaciones para Zeus ERP
        try {
            const { getZeusTextConfigs } = await import('@/lib/zeus-text-service');
            const { applyZeusTextFormattingToXml } = await import('@/lib/zeus-text-formatter');
            const { itemDescriptionConfig, observationsConfig } = await getZeusTextConfigs();
            xmlStr = applyZeusTextFormattingToXml(xmlStr, itemDescriptionConfig, observationsConfig);
        } catch (fmtErr: any) {
            console.warn('[EXPORT_API] Advertencia al aplicar parametrización de textos Zeus:', fmtErr.message);
        }

        // 2. Integración Directa con SQL Server (spFacturacionesCrear -> Zeus ERP)
        let sqlServerMsg = 'Enviado exitosamente a SQL Server';
        let success = true;
        let spResult: any[] = [];

        try {
            const targetDb = await getZeusERPDatabaseName();
            console.log(`[EXPORT_API] Iniciando carga en SQL Server (BD: ${targetDb}) para ID: ${idsStr}`);
            
            const sqlResult = await executeSQLServerProcedure('spFacturacionesCrear', {
                xml: xmlStr
            }, targetDb);

            if (Array.isArray(sqlResult)) {
                spResult = sqlResult;
            } else if (sqlResult && typeof sqlResult === 'object') {
                spResult = [sqlResult];
            }

            const checkItemSuccess = (item: any): boolean => {
                if (!item) return false;
                if (item.success === 1 || item.success === true || item.success === '1') return true;
                if (item.Estado === 0 || item.Estado === '0' || item.estado === 0 || item.estado === '0') return true;
                const msg = String(item.message || item.Respuesta || item.respuesta || '').trim();
                if (/^[A-Z0-9]{2}-[A-Z0-9]{2}-?[0-9]{8}/i.test(msg)) return true;
                return false;
            };

            const getItemMessage = (item: any): string => {
                if (!item) return '';
                return item.message || item.Respuesta || item.respuesta || (typeof item === 'string' ? item : '');
            };

            if (spResult.length > 0) {
                const hasFailure = spResult.some((item: any) => !checkItemSuccess(item));
                const formattedMsgs = spResult.map((item: any, idx: number) => {
                    const invId = Number(item.invoiceId || item.Factura || item.id_factura || item.id || (idArray[idx] || (idArray.length === 1 ? idArray[0] : 0)));
                    const invNum = invoiceNumberMap[invId] || (invId ? `FAC-${invId}` : (idArray[idx] ? `FAC-${idArray[idx]}` : idsStr));
                    const isOk = checkItemSuccess(item);
                    const rawMsg = getItemMessage(item);

                    const zeusConsec = formatZeusConsecutive(rawMsg);
                    const zeusStr = zeusConsec ? ` (Zeus ERP N° ${zeusConsec})` : '';
                    if (isOk) {
                        return `✅ Factura ${invNum}${zeusStr}: Exportada e inyectada correctamente a Zeus ERP.`;
                    } else {
                        const cleanMsg = rawMsg.replace(/^[?❌\s]+Factura\s+\d+:\s*/i, '').split('--- DYNAMIC EXECUTION TRACE ---')[0].trim();
                        return `❌ Factura ${invNum}: ${cleanMsg || 'Error no especificado en Zeus ERP'}`;
                    }
                });

                if (hasFailure) {
                    success = false;
                    sqlServerMsg = formattedMsgs.join('\n');
                } else {
                    success = true;
                    sqlServerMsg = formattedMsgs.join('\n');
                }
            } else {
                const exportedNums = idArray.map((id: number) => invoiceNumberMap[id] || `FAC-${id}`);
                sqlServerMsg = `✅ Facturas N° ${exportedNums.join(', ')} exportadas exitosamente a Zeus ERP.`;
            }

            // Registrar traza detallada
            await recordTraceEvent({
                code: traceCode,
                userId: userId ? Number(userId) : null,
                origin: 'EXPORTACION',
                module: 'Facturación',
                screen: 'Exportación Zeus ERP',
                action: 'EXPORTAR_FACTURAS',
                process: 'Ejecución spFacturacionesCrear',
                eventType: success ? 'FIN_PROCESO' : 'ERROR',
                stepName: success ? 'Factura exportada exitosamente' : 'Error en Stored Procedure Zeus ERP',
                spName: 'spFacturacionesCrear',
                endpoint: '/api/invoices/export',
                status: success ? 'SUCCESS' : 'ERROR',
                techMessage: sqlServerMsg,
                functionalMessage: success ? 'Factura exportada correctamente' : `Fallo al exportar factura: ${sqlServerMsg}`,
                inputData: { ids: idsStr, xmlLength: xmlStr.length },
                outputData: spResult
            });

            // Registrar log detallado por cada factura
            for (const item of spResult) {
                const invId = item.invoiceId || (idArray.length === 1 ? idArray[0] : 0);
                const itemSuccess = checkItemSuccess(item);
                const itemMsg = getItemMessage(item);
                await registerLog(
                    userId ? Number(userId) : null,
                    'INVOICE_EXPORT_DETAIL',
                    itemSuccess ? 'EXPORT_SUCCESS' : 'EXPORT_FAILED',
                    `Factura ID ${invId}: ${itemMsg}`,
                    item
                );
            }

            // Actualizar Estado en la Base de Datos Activa
            if (spResult.length > 0) {
                console.log(`[EXPORT_API] Actualizando estados de facturas para: ${idsStr}`);
                if (isSQLServerMode()) {
                    const pool = await getSQLServerConnection();
                    try {
                        for (const item of spResult) {
                            const invId = Number(item.invoiceId || item.Factura || item.id_factura || item.id || (idArray.length === 1 ? idArray[0] : 0));
                            const isOk = checkItemSuccess(item);
                            if (isOk && invId > 0) {
                                const rawMsg = getItemMessage(item);
                                const match = rawMsg.match(/([A-Z0-9]{2})-([A-Z0-9]{2})-?([0-9]{8})/i) || rawMsg.match(/([0-9]{8,10})/i);
                                const fuente = match && match[2] ? match[1] : '55';
                                const serie = match && match[2] ? match[2] : '66';
                                const consecutivo = match ? (match[3] || match[1]) : null;
                                const zeusNum = (serie && consecutivo) ? (consecutivo.startsWith(serie) ? consecutivo : `${serie}${consecutivo}`) : consecutivo;
                                await pool.request().query(
                                    `UPDATE dbo.[Invoices] SET [state] = 'EXPORTED'${consecutivo ? `, consecutivo = '${consecutivo}', serie = '${serie}', fuente = '${fuente}', zeusInvoiceNumber = '${zeusNum}'` : ''} WHERE id = ${invId}`
                                );
                            }
                        }
                    } finally {
                        await pool.close();
                    }
                } else {
                    try {
                        await executePostgresQuery(
                            `CALL public."spFacturaActualizarEstado"($1::JSONB)`,
                            [JSON.stringify(spResult)]
                        );
                    } catch (spPgError) {
                        console.error('[EXPORT_API] Error al actualizar estado en Postgres:', spPgError);
                    }
                }
            }

            await registerLog(userId, 'INVOICE', success ? 'EXPORT_SUCCESS' : 'EXPORT_SP_ERROR', 
                `ID ${idsStr}: ${sqlServerMsg}`, { spResult, xml: xmlStr });

        } catch (sqlError: any) {
            console.error('[EXPORT_API] Error SQL Server:', sqlError.message);
            success = false;
            sqlServerMsg = sqlError.message || 'Error de conexión o ejecución en SQL Server';
            
            await recordTraceEvent({
                code: traceCode,
                userId: userId ? Number(userId) : null,
                origin: 'EXPORTACION',
                module: 'Facturación',
                screen: 'Exportación Zeus ERP',
                action: 'EXPORTAR_FACTURAS',
                process: 'Conexión / Ejecución SQL Server',
                eventType: 'ERROR',
                stepName: 'Fallo de Ejecución en SQL Server',
                spName: 'spFacturacionesCrear',
                endpoint: '/api/invoices/export',
                status: 'ERROR',
                techMessage: sqlError.message || 'Error no especificado en SQL Server',
                functionalMessage: 'Error de comunicación o procesamiento en SQL Server',
                stackTrace: sqlError.stack
            });

            await registerLog(userId, 'INVOICE', 'EXPORT_SQL_ERROR', `ID ${idsStr}: ${sqlServerMsg}`, { error: sqlError.message, xml: xmlStr });
        }

        return NextResponse.json({ 
            success: success,
            message: sqlServerMsg || (success ? 'Exportación completada exitosamente' : 'Error en la exportación'),
            spResult: spResult,
            xml: xmlStr,
            traceCode
        });

    } catch (error: any) {
        console.error('Fatal Error calling export process:', error)
        return NextResponse.json({ message: 'Error fatal en servidor', details: error.message, traceCode }, { status: 500 })
    }
}
