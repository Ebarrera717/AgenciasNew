import { NextRequest, NextResponse } from 'next/server';
import { requireActingUserId, MissingActingUserError } from '@/lib/acting-user';
import { executePostgresQuery } from '@/lib/postgres';
import { getSQLServerConnection, isSQLServerMode } from '@/lib/sqlserver';
import { getUserPermissionsContext, listPaymentsData } from '@/lib/commissions-db';
import mssql from 'mssql';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
    try {
        const userId = await requireActingUserId(req);
        const { isCommissionsModuleActive, canAccessCommissions } = await getUserPermissionsContext(userId);
        if (!isCommissionsModuleActive) {
            return NextResponse.json({ message: 'El módulo de Comisiones se encuentra desactivado en la configuración general del sistema.' }, { status: 403 });
        }
        if (!canAccessCommissions) {
            return NextResponse.json({ message: 'Su usuario no tiene habilitado el acceso al módulo de Comisiones.' }, { status: 403 });
        }
        const { searchParams } = new URL(req.url);
        const sellerId = searchParams.get('sellerId') ? Number(searchParams.get('sellerId')) : null;
        const paymentStatus = searchParams.get('paymentStatus');
        return NextResponse.json(await listPaymentsData({ sellerId, paymentStatus }));
    } catch (error: any) {
        if (error instanceof MissingActingUserError) return NextResponse.json({ message: error.message }, { status: 401 });
        return NextResponse.json({ message: error.message || 'Error consultando pagos de comisiones' }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const userId = await requireActingUserId(req, body);
        const { liquidationId, paymentDate, amount, paymentMethod, reference, notes, isAdjustment } = body;

        const { perms, isSuper, isCommissionsModuleActive, canAccessCommissions } = await getUserPermissionsContext(userId);
        if (!isCommissionsModuleActive) {
            return NextResponse.json({ message: 'El módulo de Comisiones se encuentra desactivado en la configuración general del sistema.' }, { status: 403 });
        }
        if (!canAccessCommissions) {
            return NextResponse.json({ message: 'Su usuario no tiene habilitado el acceso al módulo de Comisiones.' }, { status: 403 });
        }
        if (!isSuper && perms?.actions?.['commissions.pay'] === false) {
            return NextResponse.json({ message: 'No tiene permiso para registrar pagos a vendedores.' }, { status: 403 });
        }

        if (!liquidationId || !amount || Number(amount) <= 0) {
            return NextResponse.json({ message: 'Liquidación y monto mayor a cero son obligatorios.' }, { status: 400 });
        }

        const pDate = paymentDate ? new Date(paymentDate) : new Date();

        if (isSQLServerMode()) {
            const pool = await getSQLServerConnection();
            try {
                const res = await pool.request()
                    .input('p_user_id', mssql.Int, userId)
                    .input('p_liquidation_id', mssql.Int, Number(liquidationId))
                    .input('p_payment_date', mssql.DateTime, pDate)
                    .input('p_amount', mssql.Float, Number(amount))
                    .input('p_payment_method', mssql.NVarChar(100), paymentMethod || 'TRANSFERENCIA')
                    .input('p_reference', mssql.NVarChar(150), reference || null)
                    .input('p_notes', mssql.NVarChar(mssql.MAX), notes || null)
                    .input('p_is_adjustment', mssql.Bit, Boolean(isAdjustment))
                    .output('p_payment_id', mssql.Int)
                    .output('p_payment_number', mssql.NVarChar(100))
                    .execute('dbo.spComisionPagoRegistrar');

                return NextResponse.json({
                    paymentId: res.output.p_payment_id,
                    paymentNumber: res.output.p_payment_number,
                    message: 'Pago registrado exitosamente.'
                }, { status: 201 });
            } finally {
                await pool.close();
            }
        } else {
            const rows = await executePostgresQuery(
                `CALL public.spComisionPagoRegistrar($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
                [
                    userId,
                    Number(liquidationId),
                    pDate,
                    Number(amount),
                    paymentMethod || 'TRANSFERENCIA',
                    reference || null,
                    notes || null,
                    Boolean(isAdjustment),
                    null,
                    null
                ]
            );
            return NextResponse.json({
                paymentId: rows?.[0]?.p_payment_id,
                paymentNumber: rows?.[0]?.p_payment_number,
                message: 'Pago registrado exitosamente.'
            }, { status: 201 });
        }
    } catch (error: any) {
        if (error instanceof MissingActingUserError) return NextResponse.json({ message: error.message }, { status: 401 });
        return NextResponse.json({ message: error.message || 'Error registrando pago' }, { status: 400 });
    }
}
