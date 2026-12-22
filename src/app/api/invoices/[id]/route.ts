import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { isSQLServerMode } from '@/lib/sqlserver'
import mssql from 'mssql'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
    try {
        const { id: paramId } = await context.params
        const cleanParam = (paramId || '').trim()
        if (!cleanParam) return NextResponse.json({ message: 'ID de factura no provisto' }, { status: 400 })

        const numericId = parseInt(cleanParam)
        const validNumericId = !isNaN(numericId) ? numericId : null

        if (isSQLServerMode()) {
            const { getSQLServerConnection } = await import('@/lib/sqlserver');
            let pool;
            try {
                pool = await getSQLServerConnection();
                const req = pool.request();
                req.input('p_id', mssql.Int, validNumericId);
                req.input('p_search', mssql.NVarChar(250), cleanParam);
                const result = await req.execute('dbo.spInvoicesObtener');
                await pool.close();

                const sets: any[] = (result.recordsets as any) || [];
                const invoiceRow = sets[0]?.[0];
                if (!invoiceRow) {
                    return NextResponse.json({ message: 'Factura no encontrada' }, { status: 404 });
                }

                const productsRaw: any[] = sets[1] || [];
                const taxesRaw: any[] = sets[2] || [];
                const paxesRaw: any[] = sets[3] || [];
                const varsRaw: any[] = sets[4] || [];
                const pymtsRaw: any[] = sets[5] || [];
                const itinsRaw: any[] = sets[6] || [];
                const combosRaw: any[] = sets[7] || [];

                const products = productsRaw.map((p: any) => {
                    const pIdStr = String(p.id);
                    return {
                        ...p,
                        ticketCode: p.ticketCode || null,
                        itemDescription: p.itemDescription || p.descripcion || p.productDescription || p.servicios || '',
                        appliedTaxes: taxesRaw.filter((t: any) => String(t.invoiceProductId) === pIdStr).map((t: any) => ({
                            ...t,
                            id: t.chargeAndTaxId || t.id,
                            chargeAndTaxId: t.chargeAndTaxId || t.id,
                            name: t.taxName || t.name,
                            code: t.taxCode || t.code,
                            explicitAmount: t.explicitAmount != null ? t.explicitAmount : (t.amount ?? 0),
                            amount: t.explicitAmount != null ? t.explicitAmount : (t.amount ?? 0)
                        })),
                        passengers: paxesRaw.filter((px: any) => String(px.invoiceProductId) === pIdStr),
                        variables: varsRaw.filter((v: any) => String(v.invoiceProductId) === pIdStr).map((v: any) => ({
                            ...v,
                            masterVariableId: v.masterVariableId,
                            code: v.variableCode || v.code,
                            name: v.variableName || v.name,
                            value: v.value
                        })),
                        payments: pymtsRaw.filter((pm: any) => String(pm.invoiceProductId) === pIdStr),
                        itinerariesItineraryList: itinsRaw.filter((it: any) => String(it.invoiceProductId) === pIdStr),
                        product: { id: p.productId, description: p.productDescription || p.productName || p.descripcion || p.servicios, name: p.productName || p.productDescription || p.descripcion, code: p.productCode },
                        provider: { id: p.providerId, name: p.providerName, code: p.providerCode },
                        prestadora: { id: p.prestadoraId, name: p.prestadoraName, code: p.prestadoraCode }
                    };
                });

                const invoice = {
                    ...invoiceRow,
                    products,
                    combos: combosRaw.map((c: any) => ({
                        id: c.comboId || c.id,
                        comboId: c.comboId || c.id,
                        name: c.comboName,
                        combo: { id: c.comboId || c.id, name: c.comboName }
                    }))
                };

                return NextResponse.json(invoice);
            } catch (err: any) {
                if (pool) await pool.close();
                throw err;
            }
        }

        let invoice: any = null;
        if (validNumericId !== null) {
            invoice = await prisma.invoices.findUnique({
                where: { id: validNumericId }
            });
        }

        if (!invoice) {
            invoice = await prisma.invoices.findFirst({
                where: {
                    OR: [
                        { internalNumber: cleanParam },
                        { zeusInvoiceNumber: cleanParam },
                        { consecutivo: cleanParam }
                    ]
                }
            });
        }

        if (!invoice) {
            return NextResponse.json({ message: 'Factura no encontrada' }, { status: 404 })
        }

        const targetId = invoice.id;
        const productsRaw = await prisma.invoicesProduct.findMany({ where: { invoiceId: targetId } });
        
        const products = [];
        for (const p of productsRaw) {
            const appliedTaxes = await prisma.invoicesProductTax.findMany({ where: { invoiceProductId: p.id } });
            const passengers = await prisma.invoicesProductPasenger.findMany({ where: { invoiceProductId: p.id } });
            const variables = await prisma.invoicesProductVariable.findMany({ where: { invoiceProductId: p.id } });
            const payments = await prisma.invoicesProductPayment.findMany({ where: { invoiceProductId: p.id } });
            const itinerariesItineraryList = await prisma.invoicesProductItinerary.findMany({ where: { invoiceProductId: p.id }, orderBy: { id: 'asc' } });
            
            let productDetails = null;
            if (p.productId) {
                productDetails = await prisma.product.findUnique({ where: { id: p.productId } });
            }
            
            products.push({
                ...p,
                ticketCode: (p as any).ticketCode || null,
                itemDescription: (p as any).itemDescription || (p as any).descripcion || (p as any).productDescription || '',
                appliedTaxes,
                passengers,
                variables,
                payments,
                itinerariesItineraryList,
                product: productDetails
            });
        }
        invoice.products = products;

        const combosRaw = await prisma.invoicesProductCombo.findMany({ where: { invoiceId: targetId } });
        const combos = [];
        for (const c of combosRaw) {
             let comboDetails = null;
             if (c.comboId) {
                 comboDetails = await prisma.combo.findUnique({ where: { id: c.comboId } });
             }
             combos.push({
                 ...c,
                 combo: comboDetails
             });
        }
        invoice.combos = combos;

        return NextResponse.json(invoice)
    } catch (error: any) {
        console.error('Error fetching invoice:', error)
        return NextResponse.json({ message: 'Error interno del servidor', error: error.message }, { status: 500 })
    }
}

export async function PUT(request: NextRequest, context: { params: Promise<{ id: string }> }) {
    const startTime = Date.now()
    const { generateTraceCode, recordTraceEvent } = await import('@/lib/traceability')
    const { requireActingUserId, MissingActingUserError } = await import('@/lib/acting-user')
    const traceCode = generateTraceCode()
    let actingUserId: number | null = null
    let id = 0

    try {
        const { id: paramId } = await context.params
        id = parseInt(paramId)
        if (isNaN(id)) return NextResponse.json({ message: 'ID inválido' }, { status: 400 })

        const body = await request.json()
        try {
            actingUserId = await requireActingUserId(request, body)
        } catch (err: any) {
            if (err instanceof MissingActingUserError) {
                return NextResponse.json({ message: err.message }, { status: err.statusCode })
            }
            throw err
        }
        const { protectedInvoice } = await import('@/lib/accounting/service')
        if (await protectedInvoice([id], true)) {
            return NextResponse.json({message:'La factura está vinculada a un envío contable. Verifique su estado antes de editar.'},{status:409})
        }


        await recordTraceEvent({
            code: traceCode,
            userId: actingUserId,
            module: 'Facturación',
            screen: 'Edición de Factura',
            action: 'ACTUALIZAR_FACTURA',
            process: 'Actualización de Factura',
            eventType: 'INICIO_PROCESO',
            stepName: 'Recepción y Validación de Cambios',
            endpoint: `/api/invoices/${id}`,
            inputData: body,
            affectedId: id,
            status: 'IN_PROGRESS'
        });

        let message = '';
        if (isSQLServerMode()) {
            const { executeSQLServerProcedure } = await import('@/lib/sqlserver');

            await recordTraceEvent({
                code: traceCode,
                userId: actingUserId,
                module: 'Facturación',
                screen: 'Edición de Factura',
                action: 'ACTUALIZAR_FACTURA',
                process: 'Ejecución SP T-SQL',
                eventType: 'SP_INICIO',
                stepName: 'Invocación spInvoicesActualizar (SQL Server)',
                spName: 'spInvoicesActualizar',
                affectedId: id,
                status: 'IN_PROGRESS'
            });

            const results = await executeSQLServerProcedure('spInvoicesActualizar', {
                p_id: id,
                p_data: JSON.stringify(body),
                p_acting_user_id: actingUserId
            });
            const row = Array.isArray(results) ? results[0] : {};
            message = row?.p_mensaje_resultado || '';
        } else {
            await recordTraceEvent({
                code: traceCode,
                userId: actingUserId,
                module: 'Facturación',
                screen: 'Edición de Factura',
                action: 'ACTUALIZAR_FACTURA',
                process: 'Ejecución SP PostgreSQL',
                eventType: 'SP_INICIO',
                stepName: 'Invocación spInvoicesActualizar (PostgreSQL)',
                spName: 'spInvoicesActualizar',
                affectedId: id,
                status: 'IN_PROGRESS'
            });

            const results: any[] = await prisma.$queryRawUnsafe(
                `CALL public.spInvoicesActualizar($1::INT, $2::JSONB, $3::INT, $4::TEXT)`,
                id,
                JSON.stringify(body),
                actingUserId,
                '' // p_mensaje_resultado
            );

            message = results[0]?.p_mensaje_resultado || '';
        }

        if (message.startsWith('ERROR')) {
            await recordTraceEvent({
                code: traceCode,
                userId: actingUserId,
                module: 'Facturación',
                screen: 'Edición de Factura',
                action: 'ACTUALIZAR_FACTURA',
                process: 'Error en SP',
                eventType: 'ERROR',
                stepName: 'Actualización Fallida',
                endpoint: `/api/invoices/${id}`,
                durationMs: Date.now() - startTime,
                status: 'ERROR',
                affectedId: id,
                functionalMessage: message
            });
            throw new Error(message);
        }

        await recordTraceEvent({
            code: traceCode,
            userId: actingUserId,
            module: 'Facturación',
            screen: 'Edición de Factura',
            action: 'ACTUALIZAR_FACTURA',
            process: 'Fin de Actualización',
            eventType: 'FIN_PROCESO',
            stepName: 'Factura Actualizada Exitosamente',
            endpoint: `/api/invoices/${id}`,
            durationMs: Date.now() - startTime,
            status: 'SUCCESS',
            outputData: { id, message },
            affectedId: id,
            functionalMessage: message || `Factura #${id} actualizada exitosamente`
        });

        import('@/lib/logger').then(({ logSystemEvent }) => {
            logSystemEvent({
                userId: actingUserId,
                action: 'UPDATE',
                module: 'INVOICE',
                description: `Factura ${id} actualizada (SP). ${message}`,
                metadata: { id }
            });
        });

        // Intentar auto-exportar a Zeus ERP si el parámetro EnviarFacturacionAutoSQLserver está activo ('1')
        let autoExportResult = null;
        try {
            const { autoExportInvoiceToZeusERP } = await import('@/lib/zeus-auto-export');
            autoExportResult = await autoExportInvoiceToZeusERP(id, actingUserId);
        } catch (expErr: any) {
            console.warn('[AUTO_EXPORT] Auto-export to Zeus ERP warning on invoice update:', expErr?.message);
            autoExportResult = { exported: true, success: false, message: expErr?.message };
        }

        let finalMessage = message || 'Factura actualizada';
        if (autoExportResult && autoExportResult.exported) {
            if (autoExportResult.success) {
                finalMessage += ` | Auto-exportada a Zeus ERP: ${autoExportResult.message || 'Éxito'}`;
            } else {
                finalMessage += ` | ⚠️ Observación en Zeus ERP: ${autoExportResult.message || 'No se pudo completar el envío automático'}`;
            }
        }

        return NextResponse.json({ message: finalMessage, invoice: { id }, autoExportResult })
    } catch (error: any) {
        console.error('Error updating invoice (PUT):', error)
        await recordTraceEvent({
            code: traceCode,
            userId: actingUserId,
            module: 'Facturación',
            screen: 'Edición de Factura',
            action: 'ACTUALIZAR_FACTURA',
            process: 'Excepción Capturada',
            eventType: 'EXCEPCION',
            stepName: 'Fallo No Controlado',
            endpoint: `/api/invoices/${id}`,
            durationMs: Date.now() - startTime,
            status: 'ERROR',
            techMessage: error.message,
            stackTrace: error.stack
        });
        return NextResponse.json({ message: 'Error al actualizar la factura: ' + (error.message || 'Error desconocido') }, { status: 500 })
    }
}

export async function DELETE() {
    return NextResponse.json(
        { message: 'Las facturas no se pueden eliminar del sistema. Solo pueden ser anuladas.' },
        { status: 400 }
    )
}

