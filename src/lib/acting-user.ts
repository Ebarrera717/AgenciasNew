import prisma from '@/lib/prisma'
import { isSQLServerMode, getSQLServerConnection } from '@/lib/sqlserver'

function getCookie(req: Request, name: string): string | undefined {
    const raw = req.headers.get('cookie') || ''
    for (const part of raw.split(';')) {
        const idx = part.indexOf('=')
        if (idx > -1 && part.slice(0, idx).trim() === name) {
            try { return decodeURIComponent(part.slice(idx + 1).trim()) } catch { return part.slice(idx + 1).trim() }
        }
    }
    return undefined
}

export class MissingActingUserError extends Error {
    statusCode: number
    constructor(message: string = 'ERROR: No se pudo identificar el usuario en sesión. Por favor cierre sesión e inicie sesión nuevamente para continuar.') {
        super(message)
        this.name = 'MissingActingUserError'
        this.statusCode = 401
    }
}

/**
 * Extrae y valida estrictamente el ID del usuario que ejecuta la operación (actingUserId).
 * REGLA ESTRICTA DE AUDITORÍA Y TRAZABILIDAD:
 * - NUNCA asigna un usuario por defecto (ni ID 1, ni 0, ni el primer usuario de la tabla User).
 * - Si no es posible identificar un usuario válido y existente en la base de datos activa,
 *   detiene inmediatamente el proceso lanzando MissingActingUserError.
 */
export async function requireActingUserId(req: Request, body?: any): Promise<number> {
    const headerVal = req.headers.get('X-User-Id')
    const cookieIdVal = getCookie(req, 'korex_user_id')
    const bodyIdVal = body?.userId ?? body?.actingUserId
    const emailVal =
        req.headers.get('X-User-Email') ||
        getCookie(req, 'korex_user_email') ||
        body?.userEmail ||
        null

    const candidates = [headerVal, cookieIdVal, bodyIdVal]
    let candidateId: number | null = null

    for (const raw of candidates) {
        if (raw !== undefined && raw !== null && String(raw).trim() !== '') {
            const parsed = parseInt(String(raw).trim(), 10)
            if (!isNaN(parsed) && parsed > 0) {
                candidateId = parsed
                break
            }
        }
    }

    const cleanEmail = emailVal && String(emailVal).trim() !== '' ? String(emailVal).trim().toLowerCase() : null

    if (!candidateId && !cleanEmail) {
        throw new MissingActingUserError()
    }

    if (isSQLServerMode()) {
        const pool = await getSQLServerConnection()
        try {
            if (candidateId) {
                const res = await pool.request()
                    .input('id', candidateId)
                    .query('SELECT TOP 1 [id] FROM dbo.[User] WHERE [id] = @id')
                if (res.recordset?.[0]?.id) {
                    return Number(res.recordset[0].id)
                }
            }
            if (cleanEmail) {
                const res = await pool.request()
                    .input('email', cleanEmail)
                    .query('SELECT TOP 1 [id] FROM dbo.[User] WHERE LOWER(LTRIM(RTRIM([email]))) = @email')
                if (res.recordset?.[0]?.id) {
                    return Number(res.recordset[0].id)
                }
            }
        } finally {
            await pool.close()
        }
    } else {
        if (candidateId) {
            const user = await prisma.user.findUnique({
                where: { id: candidateId },
                select: { id: true }
            })
            if (user?.id) {
                return user.id
            }
        }
        if (cleanEmail) {
            const user = await prisma.user.findFirst({
                where: { email: { equals: cleanEmail, mode: 'insensitive' } },
                select: { id: true }
            })
            if (user?.id) {
                return user.id
            }
        }
    }

    throw new MissingActingUserError(
        'ERROR: El usuario en sesión no es válido o no existe en el sistema. Por favor inicie sesión nuevamente.'
    )
}

/**
 * Extrae el ID del usuario de los encabezados/cookies/body de forma síncrona (sin consultar BD),
 * pero validando que sea un entero > 0 explícito, sin hacer fallback jamás a 1 ni a 0.
 * Si no se provee un ID válido, lanza MissingActingUserError.
 */
export function extractStrictActingUserId(req: Request, body?: any): number {
    const headerVal = req.headers.get('X-User-Id')
    const cookieIdVal = getCookie(req, 'korex_user_id')
    const bodyIdVal = body?.userId ?? body?.actingUserId

    for (const raw of [headerVal, cookieIdVal, bodyIdVal]) {
        if (raw !== undefined && raw !== null && String(raw).trim() !== '') {
            const parsed = parseInt(String(raw).trim(), 10)
            if (!isNaN(parsed) && parsed > 0) {
                return parsed
            }
        }
    }

    throw new MissingActingUserError()
}
