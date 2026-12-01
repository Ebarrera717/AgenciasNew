import { NextRequest, NextResponse } from 'next/server';
import { requireActingUserId, MissingActingUserError } from '@/lib/acting-user';
import { executePostgresQuery } from '@/lib/postgres';
import { getSQLServerConnection, isSQLServerMode } from '@/lib/sqlserver';
import { getUserPermissionsContext } from '@/lib/commissions-db';
import mssql from 'mssql';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const liquidationId = Number(id);
        const body = await req.json();
        const userId = await requireActingUserId(req, body);
        const { reason } = body;

        const { perms, isSuper } = await getUserPermissionsContext(userId);
        if (!isSuper && perms?.actions?.['commissions.reverse'] === false) {
            return NextResponse.json({ message: 'No tiene autorización especial para reversar liquidaciones.' }, { status: 403 });
        }

        if (!liquidationId || !reason || String(reason).trim().length < 5) {
            return NextResponse.json({ message: 'Motivo de reversión obligatorio (mínimo 5 caracteres).' }, { status: 400 });
        }

        if (isSQLServerMode()) {
            const pool = await getSQLServerConnection();
            try {
                const res = await pool.request()
                    .input('p_user_id', mssql.Int, userId)
                    .input('p_authorized_by', mssql.Int, userId)
                    .input('p_liquidation_id', mssql.Int, liquidationId)
                    .input('p_reason', mssql.NVarChar(mssql.MAX), String(reason).trim())
                    .output('p_reversal_id', mssql.Int)
                    .output('p_reversal_number', mssql.NVarChar(100))
                    .execute('dbo.spComisionReversar');

                return NextResponse.json({
                    reversalId: res.output.p_reversal_id,
                    reversalNumber: res.output.p_reversal_number,
                    message: 'Liquidación reversada exitosamente.'
                });
            } finally {
                await pool.close();
            }
        } else {
            const rows = await executePostgresQuery(
                `CALL public.spComisionReversar($1, $2, $3, $4, $5, $6)`,
                [userId, userId, liquidationId, String(reason).trim(), null, null]
            );
            return NextResponse.json({
                reversalId: rows?.[0]?.p_reversal_id,
                reversalNumber: rows?.[0]?.p_reversal_number,
                message: 'Liquidación reversada exitosamente.'
            });
        }
    } catch (error: any) {
        if (error instanceof MissingActingUserError) return NextResponse.json({ message: error.message }, { status: 401 });
        return NextResponse.json({ message: error.message || 'Error reversando liquidación' }, { status: 400 });
    }
}
