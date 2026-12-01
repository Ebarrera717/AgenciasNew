import { NextRequest, NextResponse } from 'next/server';
import { requireActingUserId, MissingActingUserError } from '@/lib/acting-user';
import { listAuditData } from '@/lib/commissions-db';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
    try {
        await requireActingUserId(req);
        return NextResponse.json(await listAuditData());
    } catch (error: any) {
        if (error instanceof MissingActingUserError) return NextResponse.json({ message: error.message }, { status: 401 });
        return NextResponse.json({ message: error.message || 'Error consultando auditoría' }, { status: 500 });
    }
}
