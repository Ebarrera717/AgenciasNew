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
        const { user, canViewAll, canEditPercent, isCommissionsModuleActive, canAccessCommissions } = await getUserPermissionsContext(userId);

        if (!isCommissionsModuleActive) {
            return NextResponse.json({ message: 'El módulo de Comisiones se encuentra desactivado en la configuración general del sistema.' }, { status: 403 });
        }
        if (!canAccessCommissions) {
            return NextResponse.json({ message: 'Su usuario no tiene habilitado el acceso al módulo de Comisiones.' }, { status: 403 });
        }

        let effectiveSellerId: string | null = searchParams.get('sellerId') || null;
        if (!canViewAll) {
            const matchedSeller = await findMatchedSellerForUser(user);
            effectiveSellerId = matchedSeller ? String(matchedSeller.id) : '-1';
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

        const paidInvoices = operations
            .filter((o: any) => o.portfolioStatus === 'PAGADA')
            .sort((a: any, b: any) => {
                const cmp = String(a.invoiceNumber || '').localeCompare(String(b.invoiceNumber || ''), undefined, { numeric: true, sensitivity: 'base' });
                if (cmp !== 0) return cmp;
                return Number(a.id || 0) - Number(b.id || 0);
            });
        const portfolioInvoices = operations.filter((o: any) => o.portfolioStatus !== 'PAGADA');

        const dynamicMap = new Map<string, { groupKey: string; label: string; count: number; fare: number; commission: number }>();

        for (const op of operations) {
            let groupKey = 'OTROS';
            let label = 'Otros Servicios';
            const opTxt = `${op.serviceTypeName || ''} ${op.routeDescription || ''} ${op.ticketOrService || ''}`.toUpperCase();
            const isFee = op.serviceCategory === 'FEE' || opTxt.includes('FEE');
            if (op.serviceCategory === 'TIQUETE' && !isFee) {
                groupKey = 'TIQUETES';
                label = 'Tiquetes';
            } else {
                const concept = (op.zeusConceptCode || '').trim();
                const svcName = isFee
                    ? (op.serviceTypeName && op.serviceTypeName.toUpperCase().includes('FEE') ? op.serviceTypeName : 'FEE POR SERVICIOS')
                    : (op.serviceTypeName || op.serviceCategory || 'Servicios').trim();
                groupKey = `${concept}|${svcName}`.toUpperCase();
                label = concept && !svcName.toUpperCase().startsWith(concept.toUpperCase())
                    ? `${concept} / ${svcName}`
                    : svcName;
            }

            const prev = dynamicMap.get(groupKey) || { groupKey, label, count: 0, fare: 0, commission: 0 };
            prev.count += 1;
            prev.fare += Number(op.fareAmount || 0);
            prev.commission += Number(op.commissionAmount || 0);
            dynamicMap.set(groupKey, prev);
        }

        const dynamicTotals = Array.from(dynamicMap.values()).sort((a, b) => b.commission - a.commission || b.fare - a.fare);

        return NextResponse.json({
            config,
            syncInfo,
            canViewAll,
            canEditPercent,
            operations,
            paidInvoices,
            portfolioInvoices,
            dynamicTotals
        });
    } catch (error: any) {
        if (error instanceof MissingActingUserError) return NextResponse.json({ message: error.message }, { status: 401 });
        return NextResponse.json({ message: error.message || 'Error consultando operaciones de comisiones' }, { status: 500 });
    }
}
