import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { isSQLServerMode, executeSQLServerProcedure } from '@/lib/sqlserver'
import { requireActingUserId, MissingActingUserError } from '@/lib/acting-user'

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
    try {
        const { id: paramId } = await context.params
        const id = parseInt(paramId, 10)
        if (isNaN(id)) {
            return NextResponse.json({ message: 'ID de cotización inválido' }, { status: 400 })
        }

        const body = await req.json().catch(() => ({}))
        const actingUserId = await requireActingUserId(req, body)

        const motivo = (body?.motivo || body?.reason || body?.description || '').trim()
        if (!motivo) {
            return NextResponse.json({ message: 'El motivo de anulación es obligatorio.' }, { status: 400 })
        }
        if (motivo.length < 5) {
            return NextResponse.json({ message: 'El motivo de anulación debe contener al menos 5 caracteres.' }, { status: 400 })
        }

        let message = ''
        if (isSQLServerMode()) {
            const results = await executeSQLServerProcedure('spCotizacionAnular', {
                p_quotation_id: id,
                p_motivo: motivo,
                p_acting_user_id: actingUserId
            })
            message = Array.isArray(results) ? results[0]?.p_mensaje_resultado || '' : ''
        } else {
            const results: any[] = await prisma.$queryRawUnsafe(
                `CALL public.spCotizacionAnular($1::INT, $2::TEXT, $3::INT, $4::TEXT)`,
                id,
                motivo,
                actingUserId,
                ''
            )
            message = results[0]?.p_mensaje_resultado || ''
        }

        if (message.startsWith('ERROR')) {
            return NextResponse.json({ message }, { status: 400 })
        }

        return NextResponse.json({
            success: true,
            message: message || 'Cotización anulada con éxito'
        })
    } catch (error: any) {
        if (error instanceof MissingActingUserError) {
            return NextResponse.json({ message: error.message }, { status: error.statusCode })
        }
        console.error('Error al anular cotización:', error)
        return NextResponse.json({ message: 'Error interno al anular la cotización: ' + (error.message || 'Error desconocido') }, { status: 500 })
    }
}
