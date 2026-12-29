import { paginateArray } from '@/lib/pagination'
import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { isSQLServerMode, getSQLServerConnection } from '@/lib/sqlserver'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
    try {
        if (isSQLServerMode()) {
            let pool;
            try {
                pool = await getSQLServerConnection();
                const res = await pool.request().execute('dbo.spProductListar');
                await pool.close();
                const products = (res.recordset || []).map((p: any) => {
                    let parsedTaxIds = p.taxIds;
                    if (typeof parsedTaxIds === 'string') {
                        try { parsedTaxIds = JSON.parse(parsedTaxIds); } catch (e) { parsedTaxIds = []; }
                    }
                    let parsedMandatory = p.mandatoryFields;
                    if (typeof parsedMandatory === 'string') {
                        try { parsedMandatory = JSON.parse(parsedMandatory); } catch (e) { parsedMandatory = []; }
                    }
                    return {
                        ...p,
                        taxIds: Array.isArray(parsedTaxIds) ? parsedTaxIds : [],
                        mandatoryFields: Array.isArray(parsedMandatory) ? parsedMandatory : [],
                        requiresProvider: p.requiresProvider === undefined || p.requiresProvider === null ? true : (p.requiresProvider === true || p.requiresProvider === 1),
                        accountingTreatment: p.accountingTreatment || null,
                        incomeAccount: p.incomeAccount || null,
                        costAccount: p.costAccount || null,
                        thirdPartyAccount: p.thirdPartyAccount || null,
                        costCenter: p.costCenter || null
                    };
                });
                return NextResponse.json(paginateArray(req, products, (p: any) => [p.code, p.type, p.description, p.billingConcept, p.serviceType]));
            } catch (err: any) {
                if (pool) await pool.close();
                throw err;
            }
        }
        const results = await prisma.product.findMany({
            orderBy: { id: 'desc' }
        });
        return NextResponse.json(paginateArray(req, results, p => [p.code, p.type, p.description, p.billingConcept, p.serviceType]))
    } catch (error) {
        return NextResponse.json({ message: 'Error retrieving products' }, { status: 500 })
    }
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json()
        const { code, type, description, basePrice, cost, billingConcept, serviceType, flightItinerary, classItinerary, airlineItinerary, ticketTypeId, mandatoryFields, taxIds, requiresProvider, accountingTreatment, incomeAccount, costAccount, thirdPartyAccount, costCenter, isActive } = body
        const { extractStrictActingUserId } = await import('@/lib/acting-user');
        const actingUserId = extractStrictActingUserId(req);const isAct = isActive !== undefined ? isActive : (body.inactive !== undefined ? !body.inactive : true);

        const parsedTaxIds = taxIds ? (Array.isArray(taxIds) ? taxIds : JSON.parse(taxIds)) : [];
        const reqProvider = requiresProvider !== undefined ? (requiresProvider === true || requiresProvider === 1 || requiresProvider === "true") : true;
        const normAccTreatment = ['OWN', 'INTERMEDIARY', 'MIXED'].includes(String(accountingTreatment || '').trim().toUpperCase()) ? String(accountingTreatment).trim().toUpperCase() : null;
        const normIncomeAcc = incomeAccount ? String(incomeAccount).trim().slice(0, 30) : null;
        const normCostAcc = costAccount ? String(costAccount).trim().slice(0, 30) : null;
        const normThirdPartyAcc = thirdPartyAccount ? String(thirdPartyAccount).trim().slice(0, 30) : null;
        const normCostCenter = typeof costCenter === 'string' && costCenter.trim() ? costCenter.trim().slice(0, 30) : null;

        if (isSQLServerMode()) {
            let pool;
            try {
                pool = await getSQLServerConnection();
                const taxIdsStr = JSON.stringify(parsedTaxIds);
                const res = await pool.request()
                    .input('code', code || null)
                    .input('type', type || '')
                    .input('description', description || '')
                    .input('basePrice', parseFloat(basePrice?.toString() || '0'))
                    .input('cost', parseFloat(cost?.toString() || '0'))
                    .input('billingConcept', billingConcept || null)
                    .input('serviceType', serviceType || null)
                    .input('taxIds', taxIdsStr)
                    .input('requiresProvider', reqProvider ? 1 : 0)
                    .input('accountingTreatment', normAccTreatment)
                    .input('incomeAccount', normIncomeAcc)
                    .input('costAccount', normCostAcc)
                    .input('thirdPartyAccount', normThirdPartyAcc)
                    .input('costCenter', normCostCenter)
                    .input('isActive', isAct ? 1 : 0)
                    .query(`
                        INSERT INTO dbo.[Product] ([code], [type], [description], [basePrice], [cost], [billingConcept], [serviceType], [taxIds], [requiresProvider], [accountingTreatment], [incomeAccount], [costAccount], [thirdPartyAccount], [costCenter], [isActive])
                        OUTPUT INSERTED.id
                        VALUES (@code, @type, @description, @basePrice, @cost, @billingConcept, @serviceType, @taxIds, @requiresProvider, @accountingTreatment, @incomeAccount, @costAccount, @thirdPartyAccount, @costCenter, @isActive)
                    `);
                await pool.close();
                const product = {
                    id: res.recordset[0]?.id,
                    code: code || null,
                    type,
                    description,
                    basePrice: parseFloat(basePrice?.toString() || '0'),
                    cost: parseFloat(cost?.toString() || '0'),
                    billingConcept: billingConcept || null,
                    serviceType: serviceType || null,
                    taxIds: parsedTaxIds,
                    requiresProvider: reqProvider,
                    accountingTreatment: normAccTreatment,
                    incomeAccount: normIncomeAcc,
                    costAccount: normCostAcc,
                    thirdPartyAccount: normThirdPartyAcc,
                    costCenter: normCostCenter,
                    isActive: isAct
                };
                return NextResponse.json({ message: 'Producto creado', product });
            } catch (err: any) {
                if (pool) await pool.close();
                throw err;
            }
        }

        const product = await prisma.product.create({
            data: {
                code: code || null,
                type,
                description,
                basePrice: parseFloat(basePrice?.toString() || '0'),
                cost: parseFloat(cost?.toString() || '0'),
                billingConcept: billingConcept || null,
                serviceType: serviceType || null,
                flightItinerary: flightItinerary || null,
                classItinerary: classItinerary || null,
                airlineItinerary: airlineItinerary || null,
                ticketTypeId: ticketTypeId ? parseInt(ticketTypeId) : null,
                taxIds: parsedTaxIds,
                requiresProvider: reqProvider,
                accountingTreatment: normAccTreatment,
                incomeAccount: normIncomeAcc,
                costAccount: normCostAcc,
                thirdPartyAccount: normThirdPartyAcc,
                    costCenter: normCostCenter,
                isActive: isAct
            } as any
        });

        import('@/lib/logger').then(({ logSystemEvent }) => {
            logSystemEvent({ userId: actingUserId, action: 'CREATE', module: 'PRODUCT', description: `Producto ${product.description} creado.`, metadata: product });
        });

        return NextResponse.json({ message: 'Producto creado', product })
    } catch (error: any) {
        console.error('Error creating product:', error);
        return NextResponse.json({ message: 'Error creating product: ' + error.message }, { status: 500 })
    }
}

export async function PUT(req: NextRequest) {
    try {
        const body = await req.json()
        const { id, code, type, description, basePrice, cost, billingConcept, serviceType, flightItinerary, classItinerary, airlineItinerary, ticketTypeId, mandatoryFields, taxIds, requiresProvider, accountingTreatment, incomeAccount, costAccount, thirdPartyAccount, costCenter, isActive } = body
        const { extractStrictActingUserId } = await import('@/lib/acting-user');
        const actingUserId = extractStrictActingUserId(req);const isAct = isActive !== undefined ? isActive : (body.inactive !== undefined ? !body.inactive : true);

        const parsedTaxIds = taxIds ? (Array.isArray(taxIds) ? taxIds : JSON.parse(taxIds)) : [];
        const reqProvider = requiresProvider !== undefined ? (requiresProvider === true || requiresProvider === 1 || requiresProvider === "true") : true;
        const normAccTreatment = ['OWN', 'INTERMEDIARY', 'MIXED'].includes(String(accountingTreatment || '').trim().toUpperCase()) ? String(accountingTreatment).trim().toUpperCase() : null;
        const normIncomeAcc = incomeAccount ? String(incomeAccount).trim().slice(0, 30) : null;
        const normCostAcc = costAccount ? String(costAccount).trim().slice(0, 30) : null;
        const normThirdPartyAcc = thirdPartyAccount ? String(thirdPartyAccount).trim().slice(0, 30) : null;
        const normCostCenter = typeof costCenter === 'string' && costCenter.trim() ? costCenter.trim().slice(0, 30) : null;

        if (isSQLServerMode()) {
            let pool;
            try {
                pool = await getSQLServerConnection();
                const taxIdsStr = JSON.stringify(parsedTaxIds);
                await pool.request()
                    .input('id', parseInt(id))
                    .input('code', code || null)
                    .input('type', type || '')
                    .input('description', description || '')
                    .input('basePrice', parseFloat(basePrice?.toString() || '0'))
                    .input('cost', parseFloat(cost?.toString() || '0'))
                    .input('billingConcept', billingConcept || null)
                    .input('serviceType', serviceType || null)
                    .input('taxIds', taxIdsStr)
                    .input('requiresProvider', reqProvider ? 1 : 0)
                    .input('accountingTreatment', normAccTreatment)
                    .input('incomeAccount', normIncomeAcc)
                    .input('costAccount', normCostAcc)
                    .input('thirdPartyAccount', normThirdPartyAcc)
                    .input('costCenter', normCostCenter)
                    .input('isActive', isAct ? 1 : 0)
                    .query(`
                        UPDATE dbo.[Product]
                        SET [code] = @code, [type] = @type, [description] = @description, [basePrice] = @basePrice, [cost] = @cost, [billingConcept] = @billingConcept, [serviceType] = @serviceType, [taxIds] = @taxIds, [requiresProvider] = @requiresProvider, [accountingTreatment] = @accountingTreatment, [incomeAccount] = @incomeAccount, [costAccount] = @costAccount, [thirdPartyAccount] = @thirdPartyAccount, [costCenter] = @costCenter, [isActive] = @isActive
                        WHERE [id] = @id
                    `);
                await pool.close();
                const product = {
                    id: parseInt(id),
                    code: code || null,
                    type,
                    description,
                    basePrice: parseFloat(basePrice?.toString() || '0'),
                    cost: parseFloat(cost?.toString() || '0'),
                    billingConcept: billingConcept || null,
                    serviceType: serviceType || null,
                    taxIds: parsedTaxIds,
                    requiresProvider: reqProvider,
                    accountingTreatment: normAccTreatment,
                    incomeAccount: normIncomeAcc,
                    costAccount: normCostAcc,
                    thirdPartyAccount: normThirdPartyAcc,
                    costCenter: normCostCenter,
                    isActive: isAct
                };
                return NextResponse.json({ message: 'Producto actualizado', product });
            } catch (err: any) {
                if (pool) await pool.close();
                throw err;
            }
        }

        const product = await prisma.product.update({
            where: { id: parseInt(id) },
            data: {
                code: code || null,
                type,
                description,
                basePrice: parseFloat(basePrice?.toString() || '0'),
                cost: parseFloat(cost?.toString() || '0'),
                billingConcept: billingConcept || null,
                serviceType: serviceType || null,
                flightItinerary: flightItinerary || null,
                classItinerary: classItinerary || null,
                airlineItinerary: airlineItinerary || null,
                ticketTypeId: ticketTypeId ? parseInt(ticketTypeId) : null,
                taxIds: parsedTaxIds,
                requiresProvider: reqProvider,
                accountingTreatment: normAccTreatment,
                incomeAccount: normIncomeAcc,
                costAccount: normCostAcc,
                thirdPartyAccount: normThirdPartyAcc,
                    costCenter: normCostCenter,
                isActive: isAct
            } as any
        });

        import('@/lib/logger').then(({ logSystemEvent }) => {
            logSystemEvent({ userId: actingUserId, action: 'UPDATE', module: 'PRODUCT', description: `Producto ${product.description} actualizado.`, metadata: product });
        });

        return NextResponse.json({ message: 'Producto actualizado', product })
    } catch (error: any) {
        console.error('Error updating product:', error);
        return NextResponse.json({ message: 'Error updating product: ' + error.message }, { status: 500 })
    }
}

export async function DELETE(req: NextRequest) {
    try {
        const url = new URL(req.url)
        const id = url.searchParams.get('id')
        if (!id) return NextResponse.json({ message: 'Missing ID' }, { status: 400 })
        const { extractStrictActingUserId } = await import('@/lib/acting-user');
        const actingUserId = extractStrictActingUserId(req);if (isSQLServerMode()) {
            let pool;
            try {
                pool = await getSQLServerConnection();
                await pool.request()
                    .input('id', parseInt(id))
                    .query('DELETE FROM dbo.[Product] WHERE [id] = @id');
                await pool.close();
                return NextResponse.json({ message: 'Producto eliminado' });
            } catch (err: any) {
                if (pool) await pool.close();
                throw err;
            }
        }

        await prisma.product.delete({
            where: { id: parseInt(id) }
        });

        import('@/lib/logger').then(({ logSystemEvent }) => {
            logSystemEvent({ userId: actingUserId, action: 'DELETE', module: 'PRODUCT', description: `Producto con ID ${id} eliminado.` });
        });

        return NextResponse.json({ message: 'Producto eliminado' })
    } catch (error: any) {
        console.error('Error deleting product:', error);
        return NextResponse.json({ message: 'Error deleting product: ' + error.message }, { status: 500 })
    }
}
