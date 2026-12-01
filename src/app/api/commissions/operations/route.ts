import { NextRequest, NextResponse } from 'next/server';
import { requireActingUserId, MissingActingUserError } from '@/lib/acting-user';
import { getCommissionSourceConfig, syncAndEvaluateOperations } from '@/lib/commissions-engine';
import { findMatchedSellerForUser, getUserPermissionsContext, listCommissionOperations } from '@/lib/commissions-db';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
    try {
        const userId = await requireActingUserId(req);
        const { searchParams } = new URL(req.url);
        const doSync = searchParams.get('sync') === 'true';
        const dateFrom = searchParams.get('dateFrom');
        const dateTo = searchParams.get('dateTo');

        let syncInfo: any = null;
        if (doSync) {
            try {
                syncInfo = await syncAndEvaluateOperations(dateFrom, dateTo);
            } catch (syncErr: any) {
                console.warn('[COMMISSIONS_SYNC] Advertencia sincronizando fuente:', syncErr?.message || syncErr);
                syncInfo = { error: syncErr?.message || 'Error sincronizando origen' };
            }
        }

        const config = await getCommissionSourceConfig();
        const { user, canViewAll } = await getUserPermissionsContext(userId);

        let effectiveSellerId: number | null = searchParams.get('sellerId') ? Number(searchParams.get('sellerId')) : null;
        if (!canViewAll) {
            const matchedSeller = await findMatchedSellerForUser(user);
            effectiveSellerId = matchedSeller ? matchedSeller.id : -1;
        }

        const operations = await listCommissionOperations({
            sellerId: effectiveSellerId,
            classificationId: searchParams.get('classificationId'),
            dateFrom,
            dateTo,
            invoiceNumber: searchParams.get('invoiceNumber'),
            ticket: searchParams.get('ticket'),
            provider: searchParams.get('provider'),
            airline: searchParams.get('airline'),
            route: searchParams.get('route'),
            zeusConcept: searchParams.get('zeusConcept'),
            korexProductId: searchParams.get('korexProductId'),
            portfolioStatus: searchParams.get('portfolioStatus'),
            liquidationStatus: searchParams.get('liquidationStatus'),
            liquidationPeriod: searchParams.get('liquidationPeriod')
        });

        const paidInvoices = operations.filter((o: any) => o.portfolioStatus === 'PAGADA');
        const portfolioInvoices = operations.filter((o: any) => o.portfolioStatus !== 'PAGADA');

        const totalsByCategory = {
            TIQUETE: { count: 0, fare: 0, commission: 0 },
            QEE: { count: 0, fare: 0, commission: 0 },
            PROVEEDOR: { count: 0, fare: 0, commission: 0 },
            TARIFA_ADMIN: { count: 0, fare: 0, commission: 0 }
        };

        for (const op of operations) {
            const cat = (op.serviceCategory as keyof typeof totalsByCategory) || 'PROVEEDOR';
            if (totalsByCategory[cat]) {
                totalsByCategory[cat].count += 1;
                totalsByCategory[cat].fare += Number(op.fareAmount || 0);
                totalsByCategory[cat].commission += Number(op.commissionAmount || 0);
            }
        }

        return NextResponse.json({
            config,
            syncInfo,
            canViewAll,
            operations,
            paidInvoices,
            portfolioInvoices,
            totalsByCategory
        });
    } catch (error: any) {
        if (error instanceof MissingActingUserError) return NextResponse.json({ message: error.message }, { status: 401 });
        return NextResponse.json({ message: error.message || 'Error consultando operaciones de comisiones' }, { status: 500 });
    }
}
