import { NextRequest, NextResponse } from 'next/server';
import { requireActingUserId, MissingActingUserError } from '@/lib/acting-user';
import { listClassifications, upsertClassification } from '@/lib/commissions-db';

export const dynamic = 'force-dynamic';

export async function GET() {
    try {
        return NextResponse.json(await listClassifications());
    } catch (error: any) {
        return NextResponse.json({ message: error.message || 'Error consultando clasificaciones' }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const userId = await requireActingUserId(req, body);
        if (!body.code || !body.name) {
            return NextResponse.json({ message: 'Código y nombre son obligatorios.' }, { status: 400 });
        }
        const res = await upsertClassification(userId, body);
        return NextResponse.json(res, { status: body.id ? 200 : 201 });
    } catch (error: any) {
        if (error instanceof MissingActingUserError) return NextResponse.json({ message: error.message }, { status: 401 });
        return NextResponse.json({ message: error.message || 'Error guardando clasificación' }, { status: 500 });
    }
}
