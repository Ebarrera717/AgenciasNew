import { NextRequest, NextResponse } from 'next/server';
import { requireActingUserId, MissingActingUserError } from '@/lib/acting-user';
import { executePostgresQuery } from '@/lib/postgres';
import { getSQLServerConnection, isSQLServerMode } from '@/lib/sqlserver';
import { getUserPermissionsContext } from '@/lib/commissions-db';
import mssql from 'mssql';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const userId = await requireActingUserId(req, body);
        const { liquidationDetailId, newPercent, newAmount, reason } = body;

        const { perms, isSuper } = await getUserPermissionsContext(userId);
        if (!isSuper && perms?.actions?.['commissions.modify'] === false) {
            return NextResponse.json({ message: 'No tiene permiso para modificar liquidaciones.' }, { status: 403 });
        }

        if (!liquidationDetailId || !reason || String(reason).trim().length < 5) {
            return NextResponse.json({ message: 'Detalle y motivo obligatorio (>= 5 caracteres) son requeridos.' }, { status: 400 });
        }

        if (isSQLServerMode()) {
            const pool = await getSQLServerConnection();
            try {
                await pool.request()
                    .input('p_user_id', mssql.Int, userId)
                    .input('p_liquidation_detail_id', mssql.Int, Number(liquidationDetailId))
                    .input('p_new_percent', mssql.Float, Number(newPercent))
                    .input('p_new_amount', mssql.Float, Number(newAmount))
                    .input('p_reason', mssql.NVarChar(mssql.MAX), String(reason).trim())
                    .execute('dbo.spComisionAjustar');
            } finally {
                await pool.close();
            }
        } else {
            await executePostgresQuery(
                `CALL public.spComisionAjustar($1, $2, $3, $4, $5)`,
                [userId, Number(liquidationDetailId), Number(newPercent), Number(newAmount), String(reason).trim()]
            );
        }

        return NextResponse.json({ message: 'Ajuste aplicado y auditado exitosamente.' });
    } catch (error: any) {
        if (error instanceof MissingActingUserError) return NextResponse.json({ message: error.message }, { status: 401 });
        return NextResponse.json({ message: error.message || 'Error ajustando liquidación' }, { status: 400 });
    }
}
