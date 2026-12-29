import {processInvoice} from '@/lib/accounting/service'
import {PostingError} from '@/lib/accounting/posting'
import {billBookings,withBookingDB,ReservationError} from '@/lib/booking-db'
import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { isSQLServerMode } from '@/lib/sqlserver'
import { generateTraceCode, recordTraceEvent } from '@/lib/traceability'
import { requireActingUserId, MissingActingUserError } from '@/lib/acting-user'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
    const startTime = Date.now()
    const traceCode = generateTraceCode()
    let actingUserId: number | null = null

    try {
        const body = await req.json()

        actingUserId = await requireActingUserId(req, body)

        await recordTraceEvent({
            code: traceCode,
            userId: actingUserId,
            module: 'Facturación',
            screen: 'Creación de Factura',
            action: 'CREAR_FACTURA',
            process: 'Guardado de Factura',
            eventType: 'INICIO_PROCESO',
            stepName: 'Recepción y Validación de Payload',
            endpoint: '/api/invoices',
            inputData: body,
            status: 'IN_PROGRESS'
        });

        let dbInvoiceId: number | null = null;
        let message: string = '';

        if (body.items?.some((i:any)=>i.bookingProductId || i.isGDS)) {
            const saved=await withBookingDB(true,db=>billBookings(db,actingUserId!,body))
            if(saved.retry) return NextResponse.json({message:saved.message,invoice:{id:saved.id}})
            dbInvoiceId=saved.id
            message=saved.message
        } else if (isSQLServerMode()) {
            console.log('[INVOICE_POST] Modo SQL Server activo. Ejecutando spInvoicesCrear nativo T-SQL...');
            const { executeSQLServerProcedure } = await import('@/lib/sqlserver');

            await recordTraceEvent({
                code: traceCode,
                userId: actingUserId,
                module: 'Facturación',
                screen: 'Creación de Factura',
                action: 'CREAR_FACTURA',
                process: 'Ejecución SP T-SQL',
                eventType: 'SP_INICIO',
                stepName: 'Invocación spInvoicesCrear (SQL Server)',
                spName: 'spInvoicesCrear',
                endpoint: '/api/invoices',
                status: 'IN_PROGRESS'
            });

            const results = await executeSQLServerProcedure('spInvoicesCrear', {
                p_data: JSON.stringify(body),
                p_acting_user_id: actingUserId
            });
            const row = Array.isArray(results) ? results[0] : {};
            dbInvoiceId = row?.p_invoice_id || null;
            message = row?.p_mensaje_resultado || '';
        } else {
            await recordTraceEvent({
                code: traceCode,
                userId: actingUserId,
                module: 'Facturación',
                screen: 'Creación de Factura',
                action: 'CREAR_FACTURA',
                process: 'Ejecución SP PostgreSQL',
                eventType: 'SP_INICIO',
                stepName: 'Invocación spInvoicesCrear (PostgreSQL)',
                spName: 'spInvoicesCrear',
                endpoint: '/api/invoices',
                status: 'IN_PROGRESS'
            });

            const results: any[] = await prisma.$queryRawUnsafe(
                `CALL public.spInvoicesCrear($1::JSONB, $2::INT, $3::INT, $4::TEXT)`,
                JSON.stringify(body),
                actingUserId,
                0, // p_invoice_id
                '' // p_mensaje_resultado
            );

            dbInvoiceId = results[0]?.p_invoice_id;
            message = results[0]?.p_mensaje_resultado || '';

        }

        if (dbInvoiceId === null || dbInvoiceId === undefined || message.startsWith('ERROR')) {
            await recordTraceEvent({
                code: traceCode,
                userId: actingUserId,
                module: 'Facturación',
                screen: 'Creación de Factura',
                action: 'CREAR_FACTURA',
                process: 'Error en SP',
                eventType: 'ERROR',
                stepName: 'Invocación SP Fallida',
                endpoint: '/api/invoices',
                durationMs: Date.now() - startTime,
                status: 'ERROR',
                functionalMessage: message || 'Error al crear la factura'
            });
            throw new Error(message || 'Error creating invoice');
        }

        const normCostCenter = typeof body.costCenter === 'string' && body.costCenter.trim() ? body.costCenter.trim().slice(0, 30) : null;
        if (normCostCenter) {
            try {
                if (isSQLServerMode()) {
                    const { getSQLServerConnection } = await import('@/lib/sqlserver');
                    const pool = await getSQLServerConnection();
                    await pool.request()
                        .input('id', Number(dbInvoiceId))
                        .input('costCenter', normCostCenter)
                        .query(`UPDATE dbo.[Invoices] SET [costCenter] = @costCenter WHERE [id] = @id`);
                    await pool.close();
                } else {
                    await prisma.$executeRawUnsafe(
                        `UPDATE public."Invoices" SET "costCenter" = $1 WHERE id = $2`,
                        normCostCenter,
                        Number(dbInvoiceId)
                    );
                }
            } catch (ccErr: any) {
                console.warn('[INVOICE_POST] Could not save costCenter:', ccErr?.message || ccErr);
            }
        }

        const invoice = { id: dbInvoiceId };

        await recordTraceEvent({
            code: traceCode,
            userId: actingUserId,
            module: 'Facturación',
            screen: 'Creación de Factura',
            action: 'CREAR_FACTURA',
            process: 'Fin de Guardado',
            eventType: 'FIN_PROCESO',
            stepName: 'Factura Creada Exitosamente',
            endpoint: '/api/invoices',
            durationMs: Date.now() - startTime,
            status: 'SUCCESS',
            outputData: { dbInvoiceId, message },
            affectedId: dbInvoiceId,
            functionalMessage: message || `Factura #${dbInvoiceId} creada exitosamente`
        });

        import('@/lib/logger').then(({ logSystemEvent }) => {
            logSystemEvent({
                userId: actingUserId,
                action: 'CREATE',
                module: 'INVOICE',
                description: `Factura ${dbInvoiceId} creada (SP). ${message}`,
                metadata: { id: dbInvoiceId }
            });
        });

        // Registrar trazabilidad de productos generados automáticamente (no bloqueante)
        if (dbInvoiceId && Array.isArray(body?.items) && body.items.some((it: any) => it?.isAutoGenerated)) {
            try {
                const { recordAutoProductGenerationLogs } = await import('@/lib/auto-products-engine');
                await recordAutoProductGenerationLogs({
                    invoiceId: Number(dbInvoiceId),
                    clientId: body.clientId ? Number(body.clientId) : null,
                    currency: body.currency || 'COP',
                    items: body.items,
                    userId: actingUserId,
                });
            } catch (logErr: any) {
                console.warn('[AUTO_PRODUCT_GEN_LOG] Warning:', logErr?.message || logErr);
            }
        }

        // Intentar auto-exportar a Zeus ERP si el parámetro EnviarFacturacionAutoSQLserver está activo ('1')
        let accounting = null
        try {
            accounting = await processInvoice(actingUserId, Number(dbInvoiceId), {}, true)
        } catch (err) {
            // The invoice has already committed. A failed delivery must not repeat the sale.
            accounting = {id:dbInvoiceId,phase:'ERROR',note:err instanceof PostingError ? err.message : 'Verifique el estado de contabilidad. La factura ya quedó guardada.'}
            console.warn('[INVOICE_POST] Contabilidad pendiente',dbInvoiceId,traceCode)
        }
        let autoExportResult = null;
        if (dbInvoiceId && !accounting) {
            try {
                const { autoExportInvoiceToZeusERP } = await import('@/lib/zeus-auto-export');
                autoExportResult = await autoExportInvoiceToZeusERP(dbInvoiceId, actingUserId);
            } catch (expErr: any) {
                console.warn('[AUTO_EXPORT] Auto-export to Zeus ERP warning for invoice creation:', expErr?.message);
                autoExportResult = { exported: true, success: false, message: expErr?.message };
            }
        }

        let finalMessage = message && message !== '' ? message : 'SUCCESS: Factura creada correctamente con ID ' + dbInvoiceId;
        if (autoExportResult && autoExportResult.exported) {
            if (autoExportResult.success) {
                finalMessage += ` | Auto-exportada a Zeus ERP: ${autoExportResult.message || 'Éxito'}`;
            } else {
                finalMessage += ` | ⚠️ Observación en Zeus ERP: ${autoExportResult.message || 'No se pudo completar el envío automático'}`;
            }
        }
        return NextResponse.json({ message: finalMessage, invoice, autoExportResult, accounting })
    } catch (error: any) {
        if (error instanceof ReservationError) return NextResponse.json({message:error.message},{status:409})
        if (error instanceof MissingActingUserError) {
            return NextResponse.json({ message: error.message }, { status: error.statusCode })
        }
        console.error('Error saving invoice (POST):', error)
        await recordTraceEvent({
            code: traceCode,
            userId: actingUserId,
            module: 'Facturación',
            screen: 'Creación de Factura',
            action: 'CREAR_FACTURA',
            process: 'Excepción Capturada',
            eventType: 'EXCEPCION',
            stepName: 'Fallo No Controlado',
            endpoint: '/api/invoices',
            durationMs: Date.now() - startTime,
            status: 'ERROR',
            techMessage: error.message,
            stackTrace: error.stack
        });
        return NextResponse.json({ message: 'Error al guardar la factura: ' + (error.message || 'Error desconocido') }, { status: 500 })
    }
}
