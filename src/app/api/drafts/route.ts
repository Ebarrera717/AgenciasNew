import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { isSQLServerMode, executeSQLServerProcedure, getSQLServerConnection } from '@/lib/sqlserver'
import { requireActingUserId, MissingActingUserError } from '@/lib/acting-user'
import sql from 'mssql'

// GET /api/drafts?module=quotation&contextKey=new
export async function GET(req: NextRequest) {
    try {
        const actingUserId = await requireActingUserId(req)
        const { searchParams } = new URL(req.url)
        const moduleParam = (searchParams.get('module') || 'quotation').toLowerCase().trim()
        const contextKey = (searchParams.get('contextKey') || 'new').trim()

        if (isSQLServerMode()) {
            const pool = await getSQLServerConnection()
            const result = await pool.request()
                .input('p_user_id', sql.Int, actingUserId)
                .input('p_module', sql.NVarChar(50), moduleParam)
                .input('p_context_key', sql.NVarChar(100), contextKey)
                .execute('spBorradorObtener')

            const draft = result.recordset?.[0] || null
            if (draft && typeof draft.payload === 'string') {
                try { draft.payload = JSON.parse(draft.payload) } catch {}
            }
            return NextResponse.json({ draft })
        } else {
            const results: any[] = await prisma.$queryRawUnsafe(
                `SELECT * FROM public.fnBorradorObtener($1::INT, $2::TEXT, $3::TEXT)`,
                actingUserId,
                moduleParam,
                contextKey
            )
            const draft = results?.[0] || null
            return NextResponse.json({ draft })
        }
    } catch (error: any) {
        if (error instanceof MissingActingUserError) {
            return NextResponse.json({ message: error.message }, { status: error.statusCode })
        }
        console.error('Error al obtener borrador:', error)
        return NextResponse.json({ message: 'Error al obtener borrador' }, { status: 500 })
    }
}

// POST /api/drafts
export async function POST(req: NextRequest) {
    try {
        const body = await req.json().catch(() => ({}))
        const actingUserId = await requireActingUserId(req, body)

        const moduleParam = (body?.module || 'quotation').toLowerCase().trim()
        const contextKey = String(body?.contextKey || 'new').trim()
        const payload = body?.payload
        const baseUpdatedAt = body?.baseUpdatedAt ? new Date(body.baseUpdatedAt) : null

        if (!payload) {
            return NextResponse.json({ message: 'El payload del borrador es requerido' }, { status: 400 })
        }

        let message = ''
        if (isSQLServerMode()) {
            const payloadStr = typeof payload === 'string' ? payload : JSON.stringify(payload)
            const results = await executeSQLServerProcedure('spBorradorGuardar', {
                p_user_id: actingUserId,
                p_module: moduleParam,
                p_context_key: contextKey,
                p_payload: payloadStr,
                p_base_updated_at: baseUpdatedAt
            })
            message = Array.isArray(results) ? results[0]?.p_mensaje_resultado || '' : ''
        } else {
            const results: any[] = await prisma.$queryRawUnsafe(
                `CALL public.spBorradorGuardar($1::INT, $2::TEXT, $3::TEXT, $4::JSONB, $5::TIMESTAMP, $6::TEXT)`,
                actingUserId,
                moduleParam,
                contextKey,
                JSON.stringify(payload),
                baseUpdatedAt,
                ''
            )
            message = results[0]?.p_mensaje_resultado || ''
        }

        if (message.startsWith('ERROR')) {
            return NextResponse.json({ message }, { status: 400 })
        }

        return NextResponse.json({ success: true, message: message || 'Borrador guardado exitosamente' })
    } catch (error: any) {
        if (error instanceof MissingActingUserError) {
            return NextResponse.json({ message: error.message }, { status: error.statusCode })
        }
        console.error('Error al guardar borrador:', error)
        return NextResponse.json({ message: 'Error al guardar borrador: ' + (error.message || 'Error desconocido') }, { status: 500 })
    }
}

// DELETE /api/drafts?module=quotation&contextKey=new
export async function DELETE(req: NextRequest) {
    try {
        const actingUserId = await requireActingUserId(req)
        const { searchParams } = new URL(req.url)
        const moduleParam = (searchParams.get('module') || 'quotation').toLowerCase().trim()
        const contextKey = (searchParams.get('contextKey') || 'new').trim()

        let message = ''
        if (isSQLServerMode()) {
            const results = await executeSQLServerProcedure('spBorradorDescartar', {
                p_user_id: actingUserId,
                p_module: moduleParam,
                p_context_key: contextKey
            })
            message = Array.isArray(results) ? results[0]?.p_mensaje_resultado || '' : ''
        } else {
            const results: any[] = await prisma.$queryRawUnsafe(
                `CALL public.spBorradorDescartar($1::INT, $2::TEXT, $3::TEXT, $4::TEXT)`,
                actingUserId,
                moduleParam,
                contextKey,
                ''
            )
            message = results[0]?.p_mensaje_resultado || ''
        }

        return NextResponse.json({ success: true, message: message || 'Borrador descartado con éxito' })
    } catch (error: any) {
        if (error instanceof MissingActingUserError) {
            return NextResponse.json({ message: error.message }, { status: error.statusCode })
        }
        console.error('Error al descartar borrador:', error)
        return NextResponse.json({ message: 'Error al descartar borrador' }, { status: 500 })
    }
}
