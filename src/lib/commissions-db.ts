import prisma from '@/lib/prisma';
import { getSQLServerConnection, isSQLServerMode } from '@/lib/sqlserver';
import { isSuperAdminRole } from '@/lib/permissions';
import mssql from 'mssql';

export async function getUserPermissionsContext(userId: number) {
    if (isSQLServerMode()) {
        const pool = await getSQLServerConnection();
        try {
            const res = await pool.request()
                .input('uid', mssql.Int, userId)
                .query(`
                    SELECT u.id, u.name, u.email, r.name AS roleName, r.permissions AS rolePermissions
                    FROM dbo.[User] u
                    LEFT JOIN dbo.[Role] r ON r.id = u.roleId
                    WHERE u.id = @uid
                `);
            const row = res.recordset?.[0];
            let perms: any = {};
            try {
                perms = row?.rolePermissions ? (typeof row.rolePermissions === 'string' ? JSON.parse(row.rolePermissions) : row.rolePermissions) : {};
            } catch { perms = {}; }
            const isSuper = isSuperAdminRole(row?.roleName);
            return {
                user: row,
                perms,
                isSuper,
                canViewAll: isSuper || perms?.actions?.['commissions.viewAllSellers'] !== false
            };
        } finally {
            await pool.close();
        }
    }

    const userWithRole = await prisma.user.findUnique({ where: { id: userId }, include: { role: true } });
    const perms = (userWithRole?.role?.permissions as any) || {};
    const isSuper = isSuperAdminRole(userWithRole?.role?.name);
    return {
        user: userWithRole,
        perms,
        isSuper,
        canViewAll: isSuper || perms?.actions?.['commissions.viewAllSellers'] !== false
    };
}

export async function insertCommissionAuditLog(data: {
    userId: number;
    operation: string;
    entityType: string;
    entityId?: string | null;
    previousValues?: any;
    newValues?: any;
    reason?: string | null;
}) {
    if (isSQLServerMode()) {
        const pool = await getSQLServerConnection();
        try {
            await pool.request()
                .input('userId', mssql.Int, data.userId)
                .input('operation', mssql.NVarChar(80), data.operation)
                .input('entityType', mssql.NVarChar(80), data.entityType)
                .input('entityId', mssql.NVarChar(100), data.entityId || null)
                .input('previousValues', mssql.NVarChar(mssql.MAX), data.previousValues ? JSON.stringify(data.previousValues) : null)
                .input('newValues', mssql.NVarChar(mssql.MAX), data.newValues ? JSON.stringify(data.newValues) : null)
                .input('reason', mssql.NVarChar(mssql.MAX), data.reason || null)
                .query(`
                    INSERT INTO dbo.[CommissionAuditLog] (userId, operation, entityType, entityId, previousValues, newValues, reason, createdAt)
                    VALUES (@userId, @operation, @entityType, @entityId, @previousValues, @newValues, @reason, GETDATE())
                `);
        } finally {
            await pool.close();
        }
        return;
    }

    await prisma.commissionAuditLog.create({
        data: {
            userId: data.userId,
            operation: data.operation,
            entityType: data.entityType,
            entityId: data.entityId || null,
            previousValues: data.previousValues ?? undefined,
            newValues: data.newValues ?? undefined,
            reason: data.reason || null
        }
    });
}

export async function listClassifications() {
    if (isSQLServerMode()) {
        const pool = await getSQLServerConnection();
        try {
            const res = await pool.request().query(`SELECT * FROM dbo.[SellerClassification] ORDER BY name ASC`);
            return res.recordset || [];
        } finally {
            await pool.close();
        }
    }
    return prisma.sellerClassification.findMany({
        orderBy: { name: 'asc' },
        include: { _count: { select: { sellers: true, rules: true } } }
    });
}

export async function upsertClassification(userId: number, body: any) {
    const code = String(body.code).trim().toUpperCase();
    const name = String(body.name).trim();
    const description = body.description ? String(body.description).trim() : null;
    const isActive = body.isActive !== undefined ? Boolean(body.isActive) : true;

    if (isSQLServerMode()) {
        const pool = await getSQLServerConnection();
        try {
            if (body.id) {
                const res = await pool.request()
                    .input('id', mssql.Int, Number(body.id))
                    .input('code', mssql.NVarChar(50), code)
                    .input('name', mssql.NVarChar(150), name)
                    .input('description', mssql.NVarChar(mssql.MAX), description)
                    .input('isActive', mssql.Bit, isActive)
                    .query(`
                        UPDATE dbo.[SellerClassification]
                        SET code = @code, name = @name, description = @description, isActive = @isActive, updatedAt = GETDATE()
                        OUTPUT INSERTED.*
                        WHERE id = @id
                    `);
                const updated = res.recordset[0];
                await insertCommissionAuditLog({ userId, operation: 'ACTUALIZAR_CLASIFICACION', entityType: 'SellerClassification', entityId: String(updated.id), newValues: updated });
                return updated;
            }
            const res = await pool.request()
                .input('code', mssql.NVarChar(50), code)
                .input('name', mssql.NVarChar(150), name)
                .input('description', mssql.NVarChar(mssql.MAX), description)
                .input('isActive', mssql.Bit, isActive)
                .input('createdBy', mssql.Int, userId)
                .query(`
                    INSERT INTO dbo.[SellerClassification] (code, name, description, isActive, createdBy, createdAt, updatedAt)
                    OUTPUT INSERTED.*
                    VALUES (@code, @name, @description, @isActive, @createdBy, GETDATE(), GETDATE())
                `);
            const created = res.recordset[0];
            await insertCommissionAuditLog({ userId, operation: 'CREAR_CLASIFICACION', entityType: 'SellerClassification', entityId: String(created.id), newValues: created });
            return created;
        } finally {
            await pool.close();
        }
    }

    if (body.id) {
        const updated = await prisma.sellerClassification.update({
            where: { id: Number(body.id) },
            data: { code, name, description, isActive }
        });
        await insertCommissionAuditLog({ userId, operation: 'ACTUALIZAR_CLASIFICACION', entityType: 'SellerClassification', entityId: String(updated.id), newValues: updated });
        return updated;
    }

    const created = await prisma.sellerClassification.create({
        data: { code, name, description, isActive, createdBy: userId }
    });
    await insertCommissionAuditLog({ userId, operation: 'CREAR_CLASIFICACION', entityType: 'SellerClassification', entityId: String(created.id), newValues: created });
    return created;
}

export async function listSellersWithClassification() {
    if (isSQLServerMode()) {
        const pool = await getSQLServerConnection();
        try {
            const res = await pool.request().query(`
                SELECT s.*, c.code AS classCode, c.name AS className
                FROM dbo.[Seller] s
                LEFT JOIN dbo.[SellerClassification] c ON c.id = s.classificationId
                ORDER BY s.name ASC
            `);
            return (res.recordset || []).map((r: any) => ({
                ...r,
                classification: r.classificationId ? { id: r.classificationId, code: r.classCode, name: r.className } : null
            }));
        } finally {
            await pool.close();
        }
    }
    return prisma.seller.findMany({ include: { classification: true }, orderBy: { name: 'asc' } });
}

export async function updateSellerClassification(userId: number, body: { id: number; classificationId?: any; email?: any; isActive?: any }) {
    if (isSQLServerMode()) {
        const pool = await getSQLServerConnection();
        try {
            const prevRes = await pool.request().input('id', mssql.Int, Number(body.id)).query(`SELECT * FROM dbo.[Seller] WHERE id = @id`);
            const prev = prevRes.recordset[0];
            const clsId = body.classificationId !== undefined ? (body.classificationId ? Number(body.classificationId) : null) : prev?.classificationId;
            const email = body.email !== undefined ? (body.email ? String(body.email).trim() : null) : prev?.email;
            const isActive = body.isActive !== undefined ? Boolean(body.isActive) : Boolean(prev?.isActive ?? true);

            const res = await pool.request()
                .input('id', mssql.Int, Number(body.id))
                .input('clsId', mssql.Int, clsId)
                .input('email', mssql.NVarChar(255), email)
                .input('isActive', mssql.Bit, isActive)
                .query(`
                    UPDATE dbo.[Seller]
                    SET classificationId = @clsId, email = @email, isActive = @isActive
                    OUTPUT INSERTED.*
                    WHERE id = @id
                `);
            const updated = res.recordset[0];
            await insertCommissionAuditLog({ userId, operation: 'ACTUALIZAR_VENDEDOR_COMISION', entityType: 'Seller', entityId: String(updated.id), previousValues: prev, newValues: updated });
            return updated;
        } finally {
            await pool.close();
        }
    }

    const prev = await prisma.seller.findUnique({ where: { id: Number(body.id) } });
    const updated = await prisma.seller.update({
        where: { id: Number(body.id) },
        data: {
            classificationId: body.classificationId !== undefined ? (body.classificationId ? Number(body.classificationId) : null) : prev?.classificationId,
            email: body.email !== undefined ? (body.email ? String(body.email).trim() : null) : prev?.email,
            isActive: body.isActive !== undefined ? Boolean(body.isActive) : prev?.isActive
        },
        include: { classification: true }
    });
    await insertCommissionAuditLog({ userId, operation: 'ACTUALIZAR_VENDEDOR_COMISION', entityType: 'Seller', entityId: String(updated.id), previousValues: prev, newValues: updated });
    return updated;
}

export async function listRulesAndHistory(includeInactive: boolean) {
    if (isSQLServerMode()) {
        const pool = await getSQLServerConnection();
        try {
            const rulesRes = await pool.request().query(`
                SELECT cr.*, sc.code AS classCode, sc.name AS className
                FROM dbo.[CommissionRule] cr
                LEFT JOIN dbo.[SellerClassification] sc ON sc.id = cr.classificationId
                ${includeInactive ? '' : 'WHERE cr.isActive = 1'}
                ORDER BY cr.priorityLevel ASC, cr.id DESC
            `);
            const histRes = await pool.request().query(`SELECT TOP 100 * FROM dbo.[CommissionRuleHistory] ORDER BY createdAt DESC`);
            const rules = (rulesRes.recordset || []).map((r: any) => ({
                ...r,
                classification: r.classificationId ? { id: r.classificationId, code: r.classCode, name: r.className } : null
            }));
            return { rules, history: histRes.recordset || [] };
        } finally {
            await pool.close();
        }
    }
    const [rules, history] = await Promise.all([
        prisma.commissionRule.findMany({
            where: includeInactive ? undefined : { isActive: true },
            include: { classification: true },
            orderBy: [{ priorityLevel: 'asc' }, { id: 'desc' }]
        }),
        prisma.commissionRuleHistory.findMany({ orderBy: { createdAt: 'desc' }, take: 100 })
    ]);
    return { rules, history };
}

export async function upsertCommissionRule(userId: number, body: any) {
    const payload = {
        name: String(body.name).trim(),
        priorityLevel: Number(body.priorityLevel || 5),
        sellerId: body.sellerId ? Number(body.sellerId) : null,
        classificationId: body.classificationId ? Number(body.classificationId) : null,
        airlineCode: body.airlineCode ? String(body.airlineCode).trim().toUpperCase() : null,
        airlineNationality: body.airlineNationality ? String(body.airlineNationality).trim().toUpperCase() : null,
        zeusConceptCode: body.zeusConceptCode ? String(body.zeusConceptCode).trim().toUpperCase() : null,
        korexProductId: body.korexProductId ? Number(body.korexProductId) : null,
        serviceCategory: body.serviceCategory ? String(body.serviceCategory).trim().toUpperCase() : null,
        originCountry: body.originCountry ? String(body.originCountry).trim().toUpperCase() : null,
        originCity: body.originCity ? String(body.originCity).trim().toUpperCase() : null,
        destinationCity: body.destinationCity ? String(body.destinationCity).trim().toUpperCase() : null,
        routePattern: body.routePattern ? String(body.routePattern).trim().toUpperCase() : null,
        fareClass: body.fareClass ? String(body.fareClass).trim().toUpperCase() : null,
        commissionPercent: Number(body.commissionPercent || 0),
        liquidationPolicy: body.liquidationPolicy === 'ANY_PORTFOLIO' ? 'ANY_PORTFOLIO' : 'ONLY_PAID',
        validFrom: new Date(body.validFrom),
        validTo: body.validTo ? new Date(body.validTo) : null,
        isActive: body.isActive !== undefined ? Boolean(body.isActive) : true
    };

    if (isSQLServerMode()) {
        const pool = await getSQLServerConnection();
        try {
            const req = pool.request()
                .input('name', mssql.NVarChar(200), payload.name)
                .input('priorityLevel', mssql.Int, payload.priorityLevel)
                .input('sellerId', mssql.Int, payload.sellerId)
                .input('classificationId', mssql.Int, payload.classificationId)
                .input('airlineCode', mssql.NVarChar(50), payload.airlineCode)
                .input('airlineNationality', mssql.NVarChar(30), payload.airlineNationality)
                .input('zeusConceptCode', mssql.NVarChar(50), payload.zeusConceptCode)
                .input('korexProductId', mssql.Int, payload.korexProductId)
                .input('serviceCategory', mssql.NVarChar(30), payload.serviceCategory)
                .input('originCountry', mssql.NVarChar(100), payload.originCountry)
                .input('originCity', mssql.NVarChar(100), payload.originCity)
                .input('destinationCity', mssql.NVarChar(100), payload.destinationCity)
                .input('routePattern', mssql.NVarChar(200), payload.routePattern)
                .input('fareClass', mssql.NVarChar(50), payload.fareClass)
                .input('commissionPercent', mssql.Float, payload.commissionPercent)
                .input('liquidationPolicy', mssql.NVarChar(30), payload.liquidationPolicy)
                .input('validFrom', mssql.DateTime, payload.validFrom)
                .input('validTo', mssql.DateTime, payload.validTo)
                .input('isActive', mssql.Bit, payload.isActive)
                .input('userId', mssql.Int, userId);

            if (body.id) {
                req.input('id', mssql.Int, Number(body.id));
                const prevRes = await pool.request().input('id', mssql.Int, Number(body.id)).query(`SELECT * FROM dbo.[CommissionRule] WHERE id = @id`);
                const prev = prevRes.recordset[0];
                const res = await req.query(`
                    UPDATE dbo.[CommissionRule]
                    SET name=@name, priorityLevel=@priorityLevel, sellerId=@sellerId, classificationId=@classificationId,
                        airlineCode=@airlineCode, airlineNationality=@airlineNationality, zeusConceptCode=@zeusConceptCode,
                        korexProductId=@korexProductId, serviceCategory=@serviceCategory, originCountry=@originCountry,
                        originCity=@originCity, destinationCity=@destinationCity, routePattern=@routePattern, fareClass=@fareClass,
                        commissionPercent=@commissionPercent, liquidationPolicy=@liquidationPolicy, validFrom=@validFrom,
                        validTo=@validTo, isActive=@isActive, updatedBy=@userId, updatedAt=GETDATE()
                    OUTPUT INSERTED.*
                    WHERE id=@id
                `);
                const updated = res.recordset[0];
                await pool.request()
                    .input('ruleId', mssql.Int, updated.id)
                    .input('prev', mssql.NVarChar(mssql.MAX), JSON.stringify(prev || {}))
                    .input('newD', mssql.NVarChar(mssql.MAX), JSON.stringify(updated))
                    .input('reason', mssql.NVarChar(mssql.MAX), body.reason || 'Actualización de regla')
                    .input('uid', mssql.Int, userId)
                    .query(`INSERT INTO dbo.[CommissionRuleHistory] (ruleId, action, previousData, newData, reason, userId, createdAt) VALUES (@ruleId, 'ACTUALIZACION', @prev, @newD, @reason, @uid, GETDATE())`);
                await insertCommissionAuditLog({ userId, operation: 'ACTUALIZAR_REGLA_COMISION', entityType: 'CommissionRule', entityId: String(updated.id), previousValues: prev, newValues: updated, reason: body.reason });
                return { rule: updated, status: 200 };
            }

            const res = await req.query(`
                INSERT INTO dbo.[CommissionRule] (
                    name, priorityLevel, sellerId, classificationId, airlineCode, airlineNationality,
                    zeusConceptCode, korexProductId, serviceCategory, originCountry, originCity, destinationCity,
                    routePattern, fareClass, commissionPercent, liquidationPolicy, validFrom, validTo, isActive, createdBy, createdAt, updatedAt
                )
                OUTPUT INSERTED.*
                VALUES (
                    @name, @priorityLevel, @sellerId, @classificationId, @airlineCode, @airlineNationality,
                    @zeusConceptCode, @korexProductId, @serviceCategory, @originCountry, @originCity, @destinationCity,
                    @routePattern, @fareClass, @commissionPercent, @liquidationPolicy, @validFrom, @validTo, @isActive, @userId, GETDATE(), GETDATE()
                )
            `);
            const created = res.recordset[0];
            await pool.request()
                .input('ruleId', mssql.Int, created.id)
                .input('newD', mssql.NVarChar(mssql.MAX), JSON.stringify(created))
                .input('reason', mssql.NVarChar(mssql.MAX), body.reason || 'Creación de regla')
                .input('uid', mssql.Int, userId)
                .query(`INSERT INTO dbo.[CommissionRuleHistory] (ruleId, action, newData, reason, userId, createdAt) VALUES (@ruleId, 'CREACION', @newD, @reason, @uid, GETDATE())`);
            await insertCommissionAuditLog({ userId, operation: 'CREAR_REGLA_COMISION', entityType: 'CommissionRule', entityId: String(created.id), newValues: created, reason: body.reason });
            return { rule: created, status: 201 };
        } finally {
            await pool.close();
        }
    }

    if (body.id) {
        const prev = await prisma.commissionRule.findUnique({ where: { id: Number(body.id) } });
        const updated = await prisma.commissionRule.update({ where: { id: Number(body.id) }, data: { ...payload, updatedBy: userId } });
        await prisma.commissionRuleHistory.create({ data: { ruleId: updated.id, action: 'ACTUALIZACION', previousData: prev as any, newData: updated as any, reason: body.reason || 'Actualización de regla', userId } });
        await insertCommissionAuditLog({ userId, operation: 'ACTUALIZAR_REGLA_COMISION', entityType: 'CommissionRule', entityId: String(updated.id), previousValues: prev, newValues: updated, reason: body.reason });
        return { rule: updated, status: 200 };
    }

    const created = await prisma.commissionRule.create({ data: { ...payload, createdBy: userId } });
    await prisma.commissionRuleHistory.create({ data: { ruleId: created.id, action: 'CREACION', newData: created as any, reason: body.reason || 'Creación de regla', userId } });
    await insertCommissionAuditLog({ userId, operation: 'CREAR_REGLA_COMISION', entityType: 'CommissionRule', entityId: String(created.id), newValues: created, reason: body.reason });
    return { rule: created, status: 201 };
}

export async function findMatchedSellerForUser(user: any) {
    if (!user) return null;
    if (isSQLServerMode()) {
        const pool = await getSQLServerConnection();
        try {
            const res = await pool.request()
                .input('email', mssql.NVarChar(255), user.email || '')
                .input('name', mssql.NVarChar(255), user.name || '')
                .query(`SELECT TOP 1 * FROM dbo.[Seller] WHERE email = @email OR name = @name`);
            return res.recordset?.[0] || null;
        } finally {
            await pool.close();
        }
    }
    return prisma.seller.findFirst({
        where: { OR: [{ email: user.email || '' }, { name: user.name || '' }] }
    });
}

export async function listCommissionOperations(filters: any) {
    if (isSQLServerMode()) {
        const pool = await getSQLServerConnection();
        try {
            const req = pool.request();
            const clauses: string[] = ['1=1'];
            if (filters.sellerId) { clauses.push('sellerId = @sellerId'); req.input('sellerId', mssql.Int, Number(filters.sellerId)); }
            if (filters.classificationId) { clauses.push('classificationId = @classificationId'); req.input('classificationId', mssql.Int, Number(filters.classificationId)); }
            if (filters.dateFrom) { clauses.push('invoiceDate >= @dateFrom'); req.input('dateFrom', mssql.DateTime, new Date(filters.dateFrom)); }
            if (filters.dateTo) { clauses.push('invoiceDate <= @dateTo'); req.input('dateTo', mssql.DateTime, new Date(`${filters.dateTo.slice(0, 10)}T23:59:59`)); }
            if (filters.invoiceNumber) { clauses.push('invoiceNumber LIKE @invoiceNumber'); req.input('invoiceNumber', mssql.NVarChar(120), `%${filters.invoiceNumber}%`); }
            if (filters.ticket) { clauses.push('ticketOrService LIKE @ticket'); req.input('ticket', mssql.NVarChar(255), `%${filters.ticket}%`); }
            if (filters.provider) { clauses.push('providerName LIKE @provider'); req.input('provider', mssql.NVarChar(255), `%${filters.provider}%`); }
            if (filters.airline) { clauses.push('airlineCode LIKE @airline'); req.input('airline', mssql.NVarChar(60), `%${filters.airline}%`); }
            if (filters.route) { clauses.push('routeDescription LIKE @route'); req.input('route', mssql.NVarChar(255), `%${filters.route}%`); }
            if (filters.zeusConcept) { clauses.push('zeusConceptCode LIKE @zeusConcept'); req.input('zeusConcept', mssql.NVarChar(60), `%${filters.zeusConcept}%`); }
            if (filters.korexProductId) { clauses.push('korexProductId = @korexProductId'); req.input('korexProductId', mssql.Int, Number(filters.korexProductId)); }
            if (filters.portfolioStatus) { clauses.push('portfolioStatus = @portfolioStatus'); req.input('portfolioStatus', mssql.NVarChar(30), filters.portfolioStatus); }
            if (filters.liquidationStatus) { clauses.push('liquidationStatus = @liquidationStatus'); req.input('liquidationStatus', mssql.NVarChar(30), filters.liquidationStatus); }
            if (filters.liquidationPeriod) { clauses.push('liquidationPeriod LIKE @liquidationPeriod'); req.input('liquidationPeriod', mssql.NVarChar(120), `%${filters.liquidationPeriod}%`); }

            const res = await req.query(`SELECT TOP 1000 * FROM dbo.[CommissionOperation] WHERE ${clauses.join(' AND ')} ORDER BY invoiceDate DESC, id DESC`);
            return res.recordset || [];
        } finally {
            await pool.close();
        }
    }

    const where: any = {};
    if (filters.sellerId) where.sellerId = Number(filters.sellerId);
    if (filters.classificationId) where.classificationId = Number(filters.classificationId);
    if (filters.dateFrom || filters.dateTo) {
        where.invoiceDate = {};
        if (filters.dateFrom) where.invoiceDate.gte = new Date(filters.dateFrom);
        if (filters.dateTo) where.invoiceDate.lte = new Date(`${filters.dateTo.slice(0, 10)}T23:59:59`);
    }
    if (filters.invoiceNumber) where.invoiceNumber = { contains: filters.invoiceNumber, mode: 'insensitive' };
    if (filters.ticket) where.ticketOrService = { contains: filters.ticket, mode: 'insensitive' };
    if (filters.provider) where.providerName = { contains: filters.provider, mode: 'insensitive' };
    if (filters.airline) where.airlineCode = { contains: filters.airline, mode: 'insensitive' };
    if (filters.route) where.routeDescription = { contains: filters.route, mode: 'insensitive' };
    if (filters.zeusConcept) where.zeusConceptCode = { contains: filters.zeusConcept, mode: 'insensitive' };
    if (filters.korexProductId) where.korexProductId = Number(filters.korexProductId);
    if (filters.portfolioStatus) where.portfolioStatus = filters.portfolioStatus;
    if (filters.liquidationStatus) where.liquidationStatus = filters.liquidationStatus;
    if (filters.liquidationPeriod) where.liquidationPeriod = { contains: filters.liquidationPeriod, mode: 'insensitive' };

    return prisma.commissionOperation.findMany({ where, orderBy: [{ invoiceDate: 'desc' }, { id: 'desc' }], take: 1000 });
}

export async function listCommissionLiquidations(filters: { status?: string | null; paymentStatus?: string | null; sellerId?: number | null }) {
    if (isSQLServerMode()) {
        const pool = await getSQLServerConnection();
        try {
            const req = pool.request();
            const clauses: string[] = ['1=1'];
            if (filters.status) { clauses.push('status = @status'); req.input('status', mssql.NVarChar(30), filters.status); }
            if (filters.paymentStatus) { clauses.push('paymentStatus = @paymentStatus'); req.input('paymentStatus', mssql.NVarChar(30), filters.paymentStatus); }
            if (filters.sellerId) { clauses.push('sellerId = @sellerId'); req.input('sellerId', mssql.Int, filters.sellerId); }
            const liqRes = await req.query(`SELECT TOP 300 * FROM dbo.[CommissionLiquidation] WHERE ${clauses.join(' AND ')} ORDER BY createdAt DESC`);
            const liqs = liqRes.recordset || [];
            if (liqs.length === 0) return [];
            const ids = liqs.map((l: any) => l.id).join(',');
            const [detRes, payRes, revRes] = await Promise.all([
                pool.request().query(`SELECT * FROM dbo.[CommissionLiquidationDetail] WHERE liquidationId IN (${ids})`),
                pool.request().query(`SELECT * FROM dbo.[CommissionPayment] WHERE liquidationId IN (${ids})`),
                pool.request().query(`SELECT * FROM dbo.[CommissionReversal] WHERE liquidationId IN (${ids})`)
            ]);
            return liqs.map((l: any) => ({
                ...l,
                details: (detRes.recordset || []).filter((d: any) => d.liquidationId === l.id),
                payments: (payRes.recordset || []).filter((p: any) => p.liquidationId === l.id),
                reversals: (revRes.recordset || []).filter((r: any) => r.liquidationId === l.id)
            }));
        } finally {
            await pool.close();
        }
    }

    const where: any = {};
    if (filters.status) where.status = filters.status;
    if (filters.paymentStatus) where.paymentStatus = filters.paymentStatus;
    if (filters.sellerId) where.sellerId = filters.sellerId;

    return prisma.commissionLiquidation.findMany({
        where,
        include: { details: true, payments: true, reversals: true },
        orderBy: { createdAt: 'desc' },
        take: 300
    });
}

export async function listPaymentsData(filters: { sellerId?: number | null; paymentStatus?: string | null }) {
    if (isSQLServerMode()) {
        const pool = await getSQLServerConnection();
        try {
            const liqReq = pool.request();
            const liqClauses: string[] = ["status = 'ACTIVA'", 'isZeroLiquidation = 0'];
            if (filters.sellerId) { liqClauses.push('sellerId = @sellerId'); liqReq.input('sellerId', mssql.Int, filters.sellerId); }
            if (filters.paymentStatus) { liqClauses.push('paymentStatus = @paymentStatus'); liqReq.input('paymentStatus', mssql.NVarChar(30), filters.paymentStatus); }
            const liqRes = await liqReq.query(`SELECT * FROM dbo.[CommissionLiquidation] WHERE ${liqClauses.join(' AND ')} ORDER BY createdAt DESC`);

            const payReq = pool.request();
            const payClause = filters.sellerId ? 'WHERE p.sellerId = @sellerId' : '';
            if (filters.sellerId) payReq.input('sellerId', mssql.Int, filters.sellerId);
            const payRes = await payReq.query(`
                SELECT TOP 300 p.*, l.liquidationNumber
                FROM dbo.[CommissionPayment] p
                LEFT JOIN dbo.[CommissionLiquidation] l ON l.id = p.liquidationId
                ${payClause}
                ORDER BY p.paymentDate DESC
            `);
            const payments = (payRes.recordset || []).map((p: any) => ({
                ...p,
                liquidation: p.liquidationNumber ? { id: p.liquidationId, liquidationNumber: p.liquidationNumber } : null
            }));
            return { liquidations: liqRes.recordset || [], payments };
        } finally {
            await pool.close();
        }
    }

    const liqWhere: any = { status: 'ACTIVA', isZeroLiquidation: false };
    if (filters.sellerId) liqWhere.sellerId = filters.sellerId;
    if (filters.paymentStatus) liqWhere.paymentStatus = filters.paymentStatus;
    const payWhere: any = {};
    if (filters.sellerId) payWhere.sellerId = filters.sellerId;

    const [liquidations, payments] = await Promise.all([
        prisma.commissionLiquidation.findMany({ where: liqWhere, include: { payments: true }, orderBy: { createdAt: 'desc' } }),
        prisma.commissionPayment.findMany({ where: payWhere, include: { liquidation: true }, orderBy: { paymentDate: 'desc' }, take: 300 })
    ]);
    return { liquidations, payments };
}

export async function getLiquidationForEmail(liquidationId: number) {
    if (isSQLServerMode()) {
        const pool = await getSQLServerConnection();
        try {
            const liqRes = await pool.request().input('id', mssql.Int, liquidationId).query(`SELECT * FROM dbo.[CommissionLiquidation] WHERE id = @id`);
            const liq = liqRes.recordset?.[0];
            if (!liq) return null;
            const detRes = await pool.request().input('id', mssql.Int, liquidationId).query(`SELECT * FROM dbo.[CommissionLiquidationDetail] WHERE liquidationId = @id`);
            let seller = null;
            if (liq.sellerId) {
                const sRes = await pool.request().input('sid', mssql.Int, liq.sellerId).query(`SELECT * FROM dbo.[Seller] WHERE id = @sid`);
                seller = sRes.recordset?.[0] || null;
            }
            return { liq: { ...liq, details: detRes.recordset || [] }, seller };
        } finally {
            await pool.close();
        }
    }
    const liq = await prisma.commissionLiquidation.findUnique({ where: { id: liquidationId }, include: { details: true } });
    if (!liq) return null;
    const seller = liq.sellerId ? await prisma.seller.findUnique({ where: { id: liq.sellerId } }) : null;
    return { liq, seller };
}

export async function createEmailLog(data: any) {
    if (isSQLServerMode()) {
        const pool = await getSQLServerConnection();
        try {
            const res = await pool.request()
                .input('liquidationId', mssql.Int, data.liquidationId || null)
                .input('sellerId', mssql.Int, data.sellerId || null)
                .input('sellerCode', mssql.NVarChar(50), data.sellerCode || null)
                .input('recipientEmail', mssql.NVarChar(255), data.recipientEmail)
                .input('periodLabel', mssql.NVarChar(150), data.periodLabel || null)
                .input('attachmentType', mssql.NVarChar(20), data.attachmentType)
                .input('attachmentName', mssql.NVarChar(255), data.attachmentName)
                .input('status', mssql.NVarChar(30), data.status)
                .input('errorMessage', mssql.NVarChar(mssql.MAX), data.errorMessage || null)
                .input('sentBy', mssql.Int, data.sentBy)
                .query(`
                    INSERT INTO dbo.[CommissionEmailLog] (liquidationId, sellerId, sellerCode, recipientEmail, periodLabel, attachmentType, attachmentName, status, errorMessage, sentBy, sentAt)
                    OUTPUT INSERTED.*
                    VALUES (@liquidationId, @sellerId, @sellerCode, @recipientEmail, @periodLabel, @attachmentType, @attachmentName, @status, @errorMessage, @sentBy, GETDATE())
                `);
            return res.recordset[0];
        } finally {
            await pool.close();
        }
    }
    return prisma.commissionEmailLog.create({ data });
}

export async function listEmailLogs() {
    if (isSQLServerMode()) {
        const pool = await getSQLServerConnection();
        try {
            const res = await pool.request().query(`SELECT TOP 200 * FROM dbo.[CommissionEmailLog] ORDER BY sentAt DESC`);
            return res.recordset || [];
        } finally {
            await pool.close();
        }
    }
    return prisma.commissionEmailLog.findMany({ orderBy: { sentAt: 'desc' }, take: 200 });
}

export async function listAuditData() {
    if (isSQLServerMode()) {
        const pool = await getSQLServerConnection();
        try {
            const [aRes, adjRes, revRes, emRes] = await Promise.all([
                pool.request().query(`SELECT TOP 200 * FROM dbo.[CommissionAuditLog] ORDER BY createdAt DESC`),
                pool.request().query(`SELECT TOP 200 * FROM dbo.[CommissionLiquidationAdjustment] ORDER BY createdAt DESC`),
                pool.request().query(`SELECT TOP 200 r.*, l.liquidationNumber FROM dbo.[CommissionReversal] r LEFT JOIN dbo.[CommissionLiquidation] l ON l.id = r.liquidationId ORDER BY r.createdAt DESC`),
                pool.request().query(`SELECT TOP 200 * FROM dbo.[CommissionEmailLog] ORDER BY sentAt DESC`)
            ]);
            return {
                auditLogs: aRes.recordset || [],
                adjustments: adjRes.recordset || [],
                reversals: revRes.recordset || [],
                emailLogs: emRes.recordset || []
            };
        } finally {
            await pool.close();
        }
    }
    const [auditLogs, adjustments, reversals, emailLogs] = await Promise.all([
        prisma.commissionAuditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 200 }),
        prisma.commissionLiquidationAdjustment.findMany({ orderBy: { createdAt: 'desc' }, take: 200 }),
        prisma.commissionReversal.findMany({ include: { liquidation: true }, orderBy: { createdAt: 'desc' }, take: 200 }),
        prisma.commissionEmailLog.findMany({ orderBy: { sentAt: 'desc' }, take: 200 })
    ]);
    return { auditLogs, adjustments, reversals, emailLogs };
}

