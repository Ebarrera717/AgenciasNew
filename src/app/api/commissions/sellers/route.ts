import { NextRequest, NextResponse } from 'next/server';
import { requireActingUserId, MissingActingUserError } from '@/lib/acting-user';
import { listSellersWithClassification, updateSellerClassification } from '@/lib/commissions-db';
import { reevaluatePendingOperations } from '@/lib/commissions-engine';

export const dynamic = 'force-dynamic';

export async function GET() {
    try {
        return NextResponse.json(await listSellersWithClassification());
    } catch (error: any) {
        return NextResponse.json({ message: error.message || 'Error consultando vendedores' }, { status: 500 });
    }
}

export async function PATCH(req: NextRequest) {
    try {
        const body = await req.json();
        const userId = await requireActingUserId(req, body);
        if (!body.id) {
            return NextResponse.json({ message: 'ID de vendedor requerido.' }, { status: 400 });
        }
        const updated = await updateSellerClassification(userId, body);
        try {
            await reevaluatePendingOperations({ sellerId: Number(body.id) });
        } catch (reevalErr: any) {
            console.warn('[COMMISSIONS_SELLER_REEVAL] Advertencia re-evaluando pendientes:', reevalErr?.message || reevalErr);
        }
        return NextResponse.json(updated);
    } catch (error: any) {
        if (error instanceof MissingActingUserError) return NextResponse.json({ message: error.message }, { status: 401 });
        return NextResponse.json({ message: error.message || 'Error actualizando vendedor' }, { status: 500 });
    }
}
