import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getSQLServerConnection, isSQLServerMode } from '@/lib/sqlserver';
import { requireActingUserId, MissingActingUserError } from '@/lib/acting-user';
import { getUserPermissionsContext, insertCommissionAuditLog } from '@/lib/commissions-db';
import mssql from 'mssql';

export const dynamic = 'force-dynamic';

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const body = await req.json();
        const userId = await requireActingUserId(req, body);
        const { canEditPercent } = await getUserPermissionsContext(userId);
        if (!canEditPercent) {
            return NextResponse.json(
                { message: 'No tiene permiso ("commissions.editPercent") para modificar manualmente el porcentaje de comisión.' },
                { status: 403 }
            );
        }

        const { id } = await params;
        const opId = Number(id);
        if (!Number.isFinite(opId) || opId <= 0) {
            return NextResponse.json({ message: 'ID de operación inválido.' }, { status: 400 });
        }

        const newPercent = Number(body.newPercent);
        if (!Number.isFinite(newPercent) || newPercent < 0 || newPercent > 100) {
            return NextResponse.json({ message: 'El porcentaje de comisión debe estar entre 0 y 100.' }, { status: 400 });
        }

        const reason = String(body.reason || '').trim();
        if (!reason) {
            return NextResponse.json({ message: 'Debe ingresar un motivo para el cambio manual del % de comisión.' }, { status: 400 });
        }

        let currentOp: any = null;
        if (isSQLServerMode()) {
            const pool = await getSQLServerConnection();
            try {
                const res = await pool.request().input('id', mssql.Int, opId).query(`SELECT * FROM dbo.[CommissionOperation] WHERE id = @id`);
                currentOp = res.recordset?.[0] || null;
                if (!currentOp) return NextResponse.json({ message: 'Operación no encontrada.' }, { status: 404 });
                if (currentOp.liquidationStatus !== 'PENDIENTE') {
                    return NextResponse.json({ message: 'Solo se puede cambiar el % manualmente en operaciones en estado PENDIENTE.' }, { status: 400 });
                }
                const newAmount = Math.round(Number(currentOp.fareAmount || 0) * newPercent) / 100;
                await pool.request()
                    .input('id', mssql.Int, opId)
                    .input('pct', mssql.Decimal(8, 4), newPercent)
                    .input('amt', mssql.Decimal(18, 2), newAmount)
                    .query(`
                        UPDATE dbo.[CommissionOperation]
                        SET appliedPercent = @pct,
                            commissionAmount = @amt,
                            updatedAt = GETDATE()
                        WHERE id = @id
                    `);
                currentOp._newAmount = newAmount;
            } finally {
                await pool.close();
            }
        } else {
            currentOp = await prisma.commissionOperation.findUnique({ where: { id: opId } });
            if (!currentOp) return NextResponse.json({ message: 'Operación no encontrada.' }, { status: 404 });
            if (currentOp.liquidationStatus !== 'PENDIENTE') {
                return NextResponse.json({ message: 'Solo se puede cambiar el % manualmente en operaciones en estado PENDIENTE.' }, { status: 400 });
            }
            const newAmount = Math.round(Number(currentOp.fareAmount || 0) * newPercent) / 100;
            await prisma.commissionOperation.update({
                where: { id: opId },
                data: { appliedPercent: newPercent, commissionAmount: newAmount }
            });
            currentOp._newAmount = newAmount;
        }

        await insertCommissionAuditLog({
            userId,
            operation: 'EDIT_PERCENT_MANUAL',
            entityType: 'CommissionOperation',
            entityId: String(opId),
            previousValues: {
                appliedPercent: Number(currentOp.appliedPercent || 0),
                commissionAmount: Number(currentOp.commissionAmount || 0)
            },
            newValues: {
                appliedPercent: newPercent,
                commissionAmount: currentOp._newAmount
            },
            reason
        });

        return NextResponse.json({
            message: `Porcentaje actualizado a ${newPercent}% (Valor comisión: $${Number(currentOp._newAmount).toLocaleString()}).`,
            appliedPercent: newPercent,
            commissionAmount: currentOp._newAmount
        });
    } catch (error: any) {
        if (error instanceof MissingActingUserError) return NextResponse.json({ message: error.message }, { status: 401 });
        return NextResponse.json({ message: error.message || 'Error actualizando porcentaje de comisión' }, { status: 500 });
    }
}
