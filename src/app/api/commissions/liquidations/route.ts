import { NextRequest, NextResponse } from 'next/server';
import { requireActingUserId, MissingActingUserError } from '@/lib/acting-user';
import { executePostgresQuery } from '@/lib/postgres';
import { getSQLServerConnection, isSQLServerMode } from '@/lib/sqlserver';
import { findMatchedSellerForUser, getUserPermissionsContext, listCommissionLiquidations } from '@/lib/commissions-db';
import mssql from 'mssql';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
    try {
        const userId = await requireActingUserId(req);
        const { searchParams } = new URL(req.url);
        const status = searchParams.get('status');
        const paymentStatus = searchParams.get('paymentStatus');

        const { user, canViewAll, isCommissionsModuleActive, canAccessCommissions } = await getUserPermissionsContext(userId);
        if (!isCommissionsModuleActive) {
            return NextResponse.json({ message: 'El módulo de Comisiones se encuentra desactivado en la configuración general del sistema.' }, { status: 403 });
        }
        if (!canAccessCommissions) {
            return NextResponse.json({ message: 'Su usuario no tiene habilitado el acceso al módulo de Comisiones.' }, { status: 403 });
        }
        let effectiveSellerId: number | null = searchParams.get('sellerId') ? Number(searchParams.get('sellerId')) : null;
        if (!canViewAll) {
            const matchedSeller = await findMatchedSellerForUser(user);
            effectiveSellerId = matchedSeller ? matchedSeller.id : -1;
        }

        const liquidations = await listCommissionLiquidations({ status, paymentStatus, sellerId: effectiveSellerId });
        return NextResponse.json(liquidations);
    } catch (error: any) {
        if (error instanceof MissingActingUserError) return NextResponse.json({ message: error.message }, { status: 401 });
        return NextResponse.json({ message: error.message || 'Error consultando liquidaciones' }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const userId = await requireActingUserId(req, body);
        const {
            sourceSystem, sellerId, sellerCode, sellerName,
            periodType, periodStart, periodEnd, periodLabel,
            operationIds, isZero, zeroReason, observations, parentLiquidationId
        } = body;

        const { perms, isSuper, isCommissionsModuleActive, canAccessCommissions } = await getUserPermissionsContext(userId);

        if (!isCommissionsModuleActive) {
            return NextResponse.json({ message: 'El módulo de Comisiones se encuentra desactivado en la configuración general del sistema.' }, { status: 403 });
        }
        if (!canAccessCommissions) {
            return NextResponse.json({ message: 'Su usuario no tiene habilitado el acceso al módulo de Comisiones.' }, { status: 403 });
        }

        if (!isSuper && perms?.actions?.['commissions.liquidate'] === false) {
            return NextResponse.json({ message: 'No tiene permiso para liquidar comisiones.' }, { status: 403 });
        }

        if (isZero && !isSuper && perms?.actions?.['commissions.liquidateZero'] === false) {
            return NextResponse.json({ message: 'Solo administradores o usuarios autorizados pueden liquidar en cero.' }, { status: 403 });
        }

        if (isZero && (!zeroReason || String(zeroReason).trim().length < 5)) {
            return NextResponse.json({ message: 'La liquidación en cero exige un motivo obligatorio (mínimo 5 caracteres).' }, { status: 400 });
        }

        if (!Array.isArray(operationIds) || operationIds.length === 0) {
            return NextResponse.json({ message: 'Debe seleccionar al menos una operación.' }, { status: 400 });
        }

        const csvIds = operationIds.map((id: any) => Number(id)).filter((n: number) => !isNaN(n) && n > 0).join(',');
        const pStart = periodStart ? new Date(periodStart) : new Date();
        const pEnd = periodEnd ? new Date(periodEnd) : new Date();

        if (isSQLServerMode()) {
            const pool = await getSQLServerConnection();
            try {
                const request = pool.request()
                    .input('p_user_id', mssql.Int, userId)
                    .input('p_source_system', mssql.NVarChar(20), sourceSystem || 'ZEUS')
                    .input('p_seller_id', mssql.Int, sellerId ? Number(sellerId) : null)
                    .input('p_seller_code', mssql.NVarChar(50), sellerCode || null)
                    .input('p_seller_name', mssql.NVarChar(200), sellerName || 'VENDEDOR')
                    .input('p_period_type', mssql.NVarChar(30), periodType || 'MENSUAL')
                    .input('p_period_start', mssql.DateTime, pStart)
                    .input('p_period_end', mssql.DateTime, pEnd)
                    .input('p_period_label', mssql.NVarChar(150), periodLabel || 'Período Actual')
                    .input('p_operation_ids_csv', mssql.NVarChar(mssql.MAX), csvIds)
                    .input('p_is_zero', mssql.Bit, Boolean(isZero))
                    .input('p_zero_reason', mssql.NVarChar(mssql.MAX), zeroReason || null)
                    .input('p_observations', mssql.NVarChar(mssql.MAX), observations || null)
                    .input('p_parent_liquidation_id', mssql.Int, parentLiquidationId ? Number(parentLiquidationId) : null)
                    .output('p_liquidation_id', mssql.Int)
                    .output('p_liquidation_number', mssql.NVarChar(100));

                const res = await request.execute('dbo.spComisionLiquidar');
                return NextResponse.json({
                    liquidationId: res.output.p_liquidation_id,
                    liquidationNumber: res.output.p_liquidation_number,
                    message: 'Liquidación generada exitosamente.'
                }, { status: 201 });
            } finally {
                await pool.close();
            }
        } else {
            const rows = await executePostgresQuery(
                `CALL public.spComisionLiquidar($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)`,
                [
                    userId,
                    sourceSystem || 'ZEUS',
                    sellerId ? Number(sellerId) : null,
                    sellerCode || null,
                    sellerName || 'VENDEDOR',
                    periodType || 'MENSUAL',
                    pStart,
                    pEnd,
                    periodLabel || 'Período Actual',
                    csvIds,
                    Boolean(isZero),
                    zeroReason || null,
                    observations || null,
                    parentLiquidationId ? Number(parentLiquidationId) : null,
                    null,
                    null
                ]
            );
            return NextResponse.json({
                liquidationId: rows?.[0]?.p_liquidation_id,
                liquidationNumber: rows?.[0]?.p_liquidation_number,
                message: 'Liquidación generada exitosamente.'
            }, { status: 201 });
        }
    } catch (error: any) {
        if (error instanceof MissingActingUserError) return NextResponse.json({ message: error.message }, { status: 401 });
        return NextResponse.json({ message: error.message || 'Error generando liquidación' }, { status: 400 });
    }
}
