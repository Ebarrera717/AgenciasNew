import { NextResponse } from 'next/server';
import { getCommissionDynamicCatalogs } from '@/lib/commissions-db';

export const dynamic = 'force-dynamic';

export async function GET() {
    try {
        return NextResponse.json(await getCommissionDynamicCatalogs());
    } catch (error: any) {
        return NextResponse.json({ message: error.message || 'Error consultando catálogos' }, { status: 500 });
    }
}
