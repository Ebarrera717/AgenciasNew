import { NextRequest, NextResponse } from 'next/server';
import { requireActingUserId, MissingActingUserError } from '@/lib/acting-user';
import { listRulesAndHistory, upsertCommissionRule } from '@/lib/commissions-db';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const includeInactive = searchParams.get('includeInactive') === 'true';
        return NextResponse.json(await listRulesAndHistory(includeInactive));
    } catch (error: any) {
        return NextResponse.json({ message: error.message || 'Error consultando reglas' }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const userId = await requireActingUserId(req, body);
        if (!body.name || !body.validFrom) {
            return NextResponse.json({ message: 'Nombre y fecha inicial de vigencia son obligatorios.' }, { status: 400 });
        }
        const { rule, status } = await upsertCommissionRule(userId, body);
        return NextResponse.json(rule, { status });
    } catch (error: any) {
        if (error instanceof MissingActingUserError) return NextResponse.json({ message: error.message }, { status: 401 });
        return NextResponse.json({ message: error.message || 'Error guardando regla de comisión' }, { status: 500 });
    }
}
