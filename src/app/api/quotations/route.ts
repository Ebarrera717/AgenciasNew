import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { isSQLServerMode } from '@/lib/sqlserver'
import { requireActingUserId, MissingActingUserError } from '@/lib/acting-user'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
    try {
        const body = await req.json()
        const actingUserId = await requireActingUserId(req, body)
        const cookieEmail = req.cookies.get('korex_user_email')?.value
        if (!body.userEmail && cookieEmail) {
            body.userEmail = cookieEmail
        }
        body.userId = actingUserId

        let dbQuotationId: number | null = null;
        let message: string = '';

        if (isSQLServerMode()) {
            console.log('[QUOTATION_POST] Modo SQL Server activo. Ejecutando spCotizacionCrear nativo...');
            const { executeSQLServerProcedure } = await import('@/lib/sqlserver');
            const results = await executeSQLServerProcedure('spCotizacionCrear', {
                p_data: JSON.stringify(body),
                p_acting_user_id: actingUserId
            });
            const row = Array.isArray(results) ? results[0] : {};
            dbQuotationId = row?.p_quotation_id || null;
            message = row?.p_mensaje_resultado || '';
        } else {
            const results: any[] = await prisma.$queryRawUnsafe(
                `CALL public."spCotizacionCrear"($1::JSONB, $2::INT, $3::INT, $4::TEXT)`,
                JSON.stringify(body),
                actingUserId,
                0, // p_quotation_id
                '' // p_mensaje_resultado
            );

            dbQuotationId = results[0]?.p_quotation_id;
            message = results[0]?.p_mensaje_resultado || '';
        }

        if (!dbQuotationId || message.startsWith('ERROR')) {
            if (message.startsWith('ERROR')) {
                return NextResponse.json({ message }, { status: 400 })
            }
            throw new Error(message || 'Error creating quotation');
        }

        const normCostCenter = typeof body.costCenter === 'string' && body.costCenter.trim() ? body.costCenter.trim().slice(0, 30) : null;
        if (normCostCenter) {
            try {
                if (isSQLServerMode()) {
                    const { getSQLServerConnection } = await import('@/lib/sqlserver');
                    const pool = await getSQLServerConnection();
                    await pool.request()
                        .input('id', Number(dbQuotationId))
                        .input('costCenter', normCostCenter)
                        .query(`UPDATE dbo.[Quotation] SET [costCenter] = @costCenter WHERE [id] = @id`);
                    await pool.close();
                } else {
                    await prisma.$executeRawUnsafe(
                        `UPDATE public."Quotation" SET "costCenter" = $1 WHERE id = $2`,
                        normCostCenter,
                        Number(dbQuotationId)
                    );
                }
            } catch (ccErr: any) {
                console.warn('[QUOTATION_POST] Could not save costCenter:', ccErr?.message || ccErr);
            }
        }

        const quotation = { id: dbQuotationId };

        import('@/lib/logger').then(({ logSystemEvent }) => {
            logSystemEvent({
                userId: actingUserId,
                action: 'CREATE',
                module: 'QUOTATION',
                description: `Cotización ${dbQuotationId} creada (SP). ${message}`,
                metadata: { id: dbQuotationId }
            });
        });

        // Intentar auto-exportar a Zeus ERP si el parámetro EnviarCotizacionesAutoSQLserver está activo ('1')
        let autoExportResult = null;
        if (dbQuotationId) {
            try {
                const { autoExportQuotationToZeusERP } = await import('@/lib/zeus-auto-export');
                autoExportResult = await autoExportQuotationToZeusERP(dbQuotationId, actingUserId);
            } catch (expErr: any) {
                console.warn('[AUTO_EXPORT] Auto-export to Zeus ERP warning:', expErr?.message);
            }
        }

        const finalMessage = message && message !== '' ? message : 'SUCCESS: Cotización creada correctamente con ID ' + dbQuotationId;
        return NextResponse.json({ message: finalMessage, quotation })
    } catch (error: any) {
        if (error instanceof MissingActingUserError) {
            return NextResponse.json({ message: error.message }, { status: error.statusCode })
        }
        console.error('Error saving quotation (POST):', error)
        return NextResponse.json({ message: 'Error al guardar la cotización: ' + (error.message || 'Error desconocido') }, { status: 500 })
    }
}
