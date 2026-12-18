import prisma from '@/lib/prisma';
import { getSQLServerConnection, getZeusSQLServerConnection, isSQLServerMode } from '@/lib/sqlserver';
import { isSuperAdminRole } from '@/lib/permissions';
import { getCommissionSourceConfig } from '@/lib/commissions-engine';
import mssql from 'mssql';

export async function getUserPermissionsContext(userId: number) {
    if (isSQLServerMode()) {
        const pool = await getSQLServerConnection();
        try {
            const [res, menuRes] = await Promise.all([
                pool.request()
                    .input('uid', mssql.Int, userId)
                    .query(`
                        SELECT u.id, u.name, u.email, ISNULL(u.canAccessCommissions, 0) AS canAccessCommissions,
                               r.name AS roleName, r.permissions AS rolePermissions
                        FROM dbo.[User] u
                        LEFT JOIN dbo.[Role] r ON r.id = u.roleId
                        WHERE u.id = @uid
                    `),
                pool.request().query(`
                    SELECT TOP 1 ISNULL([activo], 0) AS activo
                    FROM dbo.[Menu]
                    WHERE UPPER(LTRIM(RTRIM([code]))) = 'COMISIONES'
                `)
            ]);
            const row = res.recordset?.[0];
            const menuRow = menuRes.recordset?.[0];
            let perms: any = {};
            try {
                perms = row?.rolePermissions ? (typeof row.rolePermissions === 'string' ? JSON.parse(row.rolePermissions) : row.rolePermissions) : {};
            } catch { perms = {}; }
            const isSuper = isSuperAdminRole(row?.roleName);
            const isCommissionsModuleActive = menuRow ? (menuRow.activo === true || menuRow.activo === 1) : true;
            const canAccessCommissions = Boolean(row?.canAccessCommissions);
            return {
                user: row,
                perms,
                isSuper,
                isCommissionsModuleActive,
                canAccessCommissions,
                canViewAll: isSuper || perms?.actions?.['commissions.viewAllSellers'] !== false,
                canEditPercent: isSuper || perms?.actions?.['commissions.editPercent'] === true
            };
        } finally {
            await pool.close();
        }
    }

    const [userWithRole, menuItem] = await Promise.all([
        prisma.user.findUnique({ where: { id: userId }, include: { role: true } }),
        prisma.menu.findFirst({ where: { code: 'COMISIONES' } })
    ]);
    const perms = (userWithRole?.role?.permissions as any) || {};
    const isSuper = isSuperAdminRole(userWithRole?.role?.name);
    const isCommissionsModuleActive = menuItem ? Boolean(menuItem.activo) : true;
    const canAccessCommissions = Boolean((userWithRole as any)?.canAccessCommissions);
    return {
        user: userWithRole,
        perms,
        isSuper,
        isCommissionsModuleActive,
        canAccessCommissions,
        canViewAll: isSuper || perms?.actions?.['commissions.viewAllSellers'] !== false,
        canEditPercent: isSuper || perms?.actions?.['commissions.editPercent'] === true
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

export async function syncZeusSellersToLocal(): Promise<Set<string> | null> {
    try {
        const cfg = await getCommissionSourceConfig();
        if (cfg.sourceOrigin !== 'ZEUS') return null;

        const zeusPool = await getZeusSQLServerConnection();
        let zeusSellers: any[] = [];
        try {
            const zRes = await zeusPool.request().query(`
                SELECT
                    LTRIM(RTRIM(IDVENDE)) AS code,
                    LTRIM(RTRIM(ISNULL(NOMBVENDE, IDVENDE))) AS name,
                    LTRIM(RTRIM(ISNULL(EMAIL, ''))) AS email,
                    ISNULL(Deshabilitado, 0) AS disabled
                FROM dbo.MAEVENDE WITH (NOLOCK)
                WHERE IDVENDE IS NOT NULL AND LTRIM(RTRIM(IDVENDE)) <> ''
                  AND ISNULL(Deshabilitado, 0) = 0
            `);
            zeusSellers = zRes.recordset || [];
        } finally {
            await zeusPool.close();
        }

        const zeusCodes = new Set<string>();
        if (zeusSellers.length === 0) return zeusCodes;

        if (isSQLServerMode()) {
            const pool = await getSQLServerConnection();
            try {
                for (const zs of zeusSellers) {
                    const code = String(zs.code).trim();
                    const name = String(zs.name || code).trim();
                    const email = zs.email ? String(zs.email).trim() : null;
                    zeusCodes.add(code.toUpperCase());

                    await pool.request()
                        .input('code', mssql.NVarChar(100), code)
                        .input('name', mssql.NVarChar(255), name)
                        .input('email', mssql.NVarChar(255), email)
                        .query(`
                            IF EXISTS (SELECT 1 FROM dbo.[Seller] WHERE UPPER(LTRIM(RTRIM(code))) = UPPER(@code))
                                UPDATE dbo.[Seller]
                                SET name = @name,
                                    email = CASE WHEN (email IS NULL OR LTRIM(RTRIM(email)) = '') AND @email IS NOT NULL AND @email <> '' THEN @email ELSE email END
                                WHERE UPPER(LTRIM(RTRIM(code))) = UPPER(@code);
                            ELSE
                                INSERT INTO dbo.[Seller] (code, name, email, isActive)
                                VALUES (@code, @name, @email, 1);
                        `);
                }
            } finally {
                await pool.close();
            }
        } else {
            for (const zs of zeusSellers) {
                const code = String(zs.code).trim();
                const name = String(zs.name || code).trim();
                const email = zs.email ? String(zs.email).trim() : null;
                zeusCodes.add(code.toUpperCase());

                const existing = await prisma.seller.findFirst({ where: { code } });
                if (existing) {
                    await prisma.seller.update({
                        where: { id: existing.id },
                        data: {
                            name,
                            email: (!existing.email && email) ? email : existing.email
                        }
                    });
                } else {
                    await prisma.seller.create({
                        data: { code, name, email, isActive: true }
                    });
                }
            }
        }

        return zeusCodes;
    } catch (e: any) {
        console.warn('[COMMISSIONS_SELLERS] Advertencia consultando vendedores de Zeus ERP:', e?.message || e);
        return null;
    }
}

export async function listSellersWithClassification() {
    const zeusCodes = await syncZeusSellersToLocal();

    let list: any[] = [];
    if (isSQLServerMode()) {
        const pool = await getSQLServerConnection();
        try {
            const res = await pool.request().query(`
                SELECT s.*, c.code AS classCode, c.name AS className
                FROM dbo.[Seller] s
                LEFT JOIN dbo.[SellerClassification] c ON c.id = s.classificationId
                ORDER BY s.name ASC
            `);
            list = (res.recordset || []).map((r: any) => ({
                ...r,
                classification: r.classificationId ? { id: r.classificationId, code: r.classCode, name: r.className } : null
            }));
        } finally {
            await pool.close();
        }
    } else {
        list = await prisma.seller.findMany({ include: { classification: true }, orderBy: { name: 'asc' } });
    }

    // Si la fuente es ZEUS y se obtuvieron los vendedores de Zeus, mostrar los vendedores pertenecientes a Zeus
    if (zeusCodes && zeusCodes.size > 0) {
        return list.filter(s => s.code && zeusCodes.has(String(s.code).trim().toUpperCase()));
    }
    return list;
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
            if (filters.sellerId) {
                const ids = String(filters.sellerId).split(',').map(s => Number(s.trim())).filter(n => Number.isFinite(n) && n > 0);
                if (ids.length === 1) {
                    clauses.push('sellerId = @sellerId');
                    req.input('sellerId', mssql.Int, ids[0]);
                } else if (ids.length > 1) {
                    const pNames = ids.map((id, idx) => { const p = `sid${idx}`; req.input(p, mssql.Int, id); return `@${p}`; });
                    clauses.push(`sellerId IN (${pNames.join(',')})`);
                }
            }
            if (filters.classificationId) {
                const ids = String(filters.classificationId).split(',').map(s => Number(s.trim())).filter(n => Number.isFinite(n) && n > 0);
                if (ids.length === 1) {
                    clauses.push('classificationId = @classificationId');
                    req.input('classificationId', mssql.Int, ids[0]);
                } else if (ids.length > 1) {
                    const pNames = ids.map((id, idx) => { const p = `cid${idx}`; req.input(p, mssql.Int, id); return `@${p}`; });
                    clauses.push(`classificationId IN (${pNames.join(',')})`);
                }
            }
            if (filters.dateFrom) { clauses.push('invoiceDate >= @dateFrom'); req.input('dateFrom', mssql.DateTime, new Date(filters.dateFrom)); }
            if (filters.dateTo) { clauses.push('invoiceDate <= @dateTo'); req.input('dateTo', mssql.DateTime, new Date(`${filters.dateTo.slice(0, 10)}T23:59:59`)); }
            if (filters.invoiceNumber) {
                const rawInv = String(filters.invoiceNumber).trim();
                const strippedInv = rawInv.replace(/^(?:[A-Za-z]+\s*)?(?:\d+\s*-\s*)?/, '').trim();
                if (strippedInv && strippedInv !== rawInv) {
                    clauses.push('(invoiceNumber LIKE @invoiceNumber OR invoiceNumber LIKE @invoiceNumberStripped)');
                    req.input('invoiceNumber', mssql.NVarChar(120), `%${rawInv}%`);
                    req.input('invoiceNumberStripped', mssql.NVarChar(120), `%${strippedInv}%`);
                } else {
                    clauses.push('invoiceNumber LIKE @invoiceNumber');
                    req.input('invoiceNumber', mssql.NVarChar(120), `%${rawInv}%`);
                }
            }
            if (filters.ticket) { clauses.push('ticketOrService LIKE @ticket'); req.input('ticket', mssql.NVarChar(255), `%${filters.ticket}%`); }
            if (filters.provider) { clauses.push('providerName LIKE @provider'); req.input('provider', mssql.NVarChar(255), `%${filters.provider}%`); }
            if (filters.airline) {
                const codes = String(filters.airline).split(',').map(s => s.trim()).filter(Boolean);
                if (codes.length === 1) {
                    clauses.push('airlineCode LIKE @airline');
                    req.input('airline', mssql.NVarChar(60), `%${codes[0]}%`);
                } else if (codes.length > 1) {
                    const pNames = codes.map((c, idx) => { const p = `air${idx}`; req.input(p, mssql.NVarChar(60), c.toUpperCase()); return `@${p}`; });
                    clauses.push(`UPPER(LTRIM(RTRIM(ISNULL(airlineCode, '')))) IN (${pNames.join(',')})`);
                }
            }
            if (filters.route) { clauses.push('routeDescription LIKE @route'); req.input('route', mssql.NVarChar(255), `%${filters.route}%`); }
            if (filters.zeusConcept) {
                const codes = String(filters.zeusConcept).split(',').map(s => s.trim()).filter(Boolean);
                if (codes.length === 1) {
                    clauses.push('zeusConceptCode LIKE @zeusConcept');
                    req.input('zeusConcept', mssql.NVarChar(60), `%${codes[0]}%`);
                } else if (codes.length > 1) {
                    const paramNames = codes.map((c, idx) => {
                        const pName = `zc${idx}`;
                        req.input(pName, mssql.NVarChar(60), c);
                        return `@${pName}`;
                    });
                    clauses.push(`UPPER(LTRIM(RTRIM(ISNULL(zeusConceptCode, '')))) IN (${paramNames.join(',')})`);
                }
            }
            if (filters.korexProductId) { clauses.push('korexProductId = @korexProductId'); req.input('korexProductId', mssql.Int, Number(filters.korexProductId)); }
            if (filters.portfolioStatus) { clauses.push('portfolioStatus = @portfolioStatus'); req.input('portfolioStatus', mssql.NVarChar(30), filters.portfolioStatus); }
            if (filters.liquidationStatus) { clauses.push('liquidationStatus = @liquidationStatus'); req.input('liquidationStatus', mssql.NVarChar(30), filters.liquidationStatus); }
            if (filters.liquidationPeriod) { clauses.push('liquidationPeriod LIKE @liquidationPeriod'); req.input('liquidationPeriod', mssql.NVarChar(120), `%${filters.liquidationPeriod}%`); }

            const res = await req.query(`SELECT TOP 5000 * FROM dbo.[CommissionOperation] WHERE ${clauses.join(' AND ')} ORDER BY invoiceDate DESC, invoiceNumber DESC, id ASC`);
            return res.recordset || [];
        } finally {
            await pool.close();
        }
    }

    const where: any = {};
    if (filters.sellerId) {
        const ids = String(filters.sellerId).split(',').map(s => Number(s.trim())).filter(n => Number.isFinite(n) && n > 0);
        if (ids.length === 1) where.sellerId = ids[0];
        else if (ids.length > 1) where.sellerId = { in: ids };
    }
    if (filters.classificationId) {
        const ids = String(filters.classificationId).split(',').map(s => Number(s.trim())).filter(n => Number.isFinite(n) && n > 0);
        if (ids.length === 1) where.classificationId = ids[0];
        else if (ids.length > 1) where.classificationId = { in: ids };
    }
    if (filters.dateFrom || filters.dateTo) {
        where.invoiceDate = {};
        if (filters.dateFrom) where.invoiceDate.gte = new Date(filters.dateFrom);
        if (filters.dateTo) where.invoiceDate.lte = new Date(`${filters.dateTo.slice(0, 10)}T23:59:59`);
    }
    if (filters.invoiceNumber) {
        const rawInv = String(filters.invoiceNumber).trim();
        const strippedInv = rawInv.replace(/^(?:[A-Za-z]+\s*)?(?:\d+\s*-\s*)?/, '').trim();
        if (strippedInv && strippedInv !== rawInv) {
            where.OR = [
                { invoiceNumber: { contains: rawInv, mode: 'insensitive' } },
                { invoiceNumber: { contains: strippedInv, mode: 'insensitive' } }
            ];
        } else {
            where.invoiceNumber = { contains: rawInv, mode: 'insensitive' };
        }
    }
    if (filters.ticket) where.ticketOrService = { contains: filters.ticket, mode: 'insensitive' };
    if (filters.provider) where.providerName = { contains: filters.provider, mode: 'insensitive' };
    if (filters.airline) {
        const codes = String(filters.airline).split(',').map(s => s.trim()).filter(Boolean);
        if (codes.length === 1) where.airlineCode = { contains: codes[0], mode: 'insensitive' };
        else if (codes.length > 1) where.airlineCode = { in: codes };
    }
    if (filters.route) where.routeDescription = { contains: filters.route, mode: 'insensitive' };
    if (filters.zeusConcept) {
        const codes = String(filters.zeusConcept).split(',').map(s => s.trim()).filter(Boolean);
        if (codes.length === 1) {
            where.zeusConceptCode = { contains: codes[0], mode: 'insensitive' };
        } else if (codes.length > 1) {
            where.zeusConceptCode = { in: codes };
        }
    }
    if (filters.korexProductId) where.korexProductId = Number(filters.korexProductId);
    if (filters.portfolioStatus) where.portfolioStatus = filters.portfolioStatus;
    if (filters.liquidationStatus) where.liquidationStatus = filters.liquidationStatus;
    if (filters.liquidationPeriod) where.liquidationPeriod = { contains: filters.liquidationPeriod, mode: 'insensitive' };

    return prisma.commissionOperation.findMany({ where, orderBy: [{ invoiceDate: 'desc' }, { invoiceNumber: 'desc' }, { id: 'asc' }], take: 5000 });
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

export async function getCommissionDynamicCatalogs() {
    const cfg = await getCommissionSourceConfig();
    let airlines: { code: string; name: string }[] = [];
    let concepts: { code: string; name: string }[] = [];

    if (cfg.sourceOrigin === 'ZEUS') {
        try {
            const zeusPool = await getZeusSQLServerConnection();
            try {
                const [cfRes, airRes, gaRes] = await Promise.all([
                    zeusPool.request().query(`
                        SELECT LTRIM(RTRIM(cd_codigo)) AS code, LTRIM(RTRIM(ds_nombre)) AS name
                        FROM dbo.ConceptoFacturacion WITH (NOLOCK)
                        WHERE ISNULL(bl_inactivo, 0) = 0 AND cd_codigo IS NOT NULL AND LTRIM(RTRIM(cd_codigo)) <> ''
                        ORDER BY cd_codigo
                    `),
                    zeusPool.request().query(`
                        SELECT DISTINCT
                            COALESCE(NULLIF(LTRIM(RTRIM(e.cd_proveedor)), ''), LTRIM(RTRIM(e.cd_codigo))) AS code,
                            LTRIM(RTRIM(ISNULL(e.cd_codigo, ''))) AS entityCode,
                            LTRIM(RTRIM(ISNULL(e.cd_siglas, ''))) AS sigla,
                            LTRIM(RTRIM(
                                CASE WHEN e.cd_siglas IS NOT NULL AND LTRIM(RTRIM(e.cd_siglas)) <> ''
                                    THEN LTRIM(RTRIM(e.cd_siglas)) + ' - ' + ISNULL(NULLIF(LTRIM(RTRIM(e.ds_Alias)), ''), ISNULL(p.RAZONCIAL, e.cd_codigo))
                                    ELSE ISNULL(NULLIF(LTRIM(RTRIM(e.ds_Alias)), ''), ISNULL(p.RAZONCIAL, e.cd_codigo))
                                END
                            )) AS name
                        FROM dbo.Entidades e WITH (NOLOCK)
                        LEFT JOIN dbo.PROVEEDORES p WITH (NOLOCK) ON LTRIM(RTRIM(p.IDPROVE)) = LTRIM(RTRIM(e.cd_proveedor))
                        WHERE ISNULL(e.bl_inactivo, 0) = 0
                          AND (p.IDPROVE IS NULL OR ISNULL(p.Deshabilitado, 0) = 0)
                          AND COALESCE(NULLIF(LTRIM(RTRIM(e.cd_proveedor)), ''), NULLIF(LTRIM(RTRIM(e.cd_codigo)), '')) IS NOT NULL
                        ORDER BY name
                    `),
                    zeusPool.request().query(`
                        IF OBJECT_ID('dbo.GrupoAerolinea', 'U') IS NOT NULL
                            SELECT LTRIM(RTRIM(cd_codigo)) AS code, LTRIM(RTRIM(ds_nombre)) AS name
                            FROM dbo.GrupoAerolinea WITH (NOLOCK)
                            WHERE cd_codigo IS NOT NULL AND LTRIM(RTRIM(cd_codigo)) <> ''
                            ORDER BY ds_nombre
                    `).catch(() => ({ recordset: [] as any[] }))
                ]);
                concepts = cfRes.recordset || [];
                if (!concepts.some((c: any) => String(c.code || '').trim().toUpperCase() === 'TAO')) {
                    concepts.push({ code: 'TAO', name: 'TARIFA ADMINISTRATIVA OBLIGATORIA (fac_TAO)' });
                }
                const entRows = airRes.recordset || [];
                const sourceAirRows = entRows.length > 0 ? entRows : (gaRes.recordset || []);
                const mergedMap = new Map<string, { code: string; name: string; searchExtra?: string }>();
                for (const row of sourceAirRows) {
                    const c = String(row.code || '').trim();
                    const ec = String(row.entityCode || '').trim();
                    const sg = String(row.sigla || '').trim();
                    const nm = String(row.name || c).trim();
                    if (c) {
                        const existing = mergedMap.get(c.toUpperCase());
                        const extraTokens = [c, ec, sg, nm].filter(Boolean).join(' ');
                        if (!existing) {
                            mergedMap.set(c.toUpperCase(), { code: c, name: nm, searchExtra: extraTokens });
                        } else {
                            existing.searchExtra = `${existing.searchExtra || ''} ${extraTokens}`;
                        }
                    }
                }
                airlines = Array.from(mergedMap.values()).sort((a, b) => a.name.localeCompare(b.name));
            } finally {
                await zeusPool.close();
            }
        } catch (e: any) {
            console.warn('[COMMISSIONS_CATALOGS] Advertencia leyendo catálogos de Zeus ERP:', e?.message || e);
        }
    }

    // Si fuente es KOREX o si en Zeus no había aerolíneas en Fac_Servicios aún, complementar con Korex Provider tipo Aerolínea
    if (cfg.sourceOrigin === 'KOREX' || airlines.length === 0) {
        if (isSQLServerMode()) {
            const pool = await getSQLServerConnection();
            try {
                const provRes = await pool.request().query(`
                    SELECT LTRIM(RTRIM(ISNULL(p.code, CAST(p.id AS NVARCHAR(20))))) AS code, LTRIM(RTRIM(p.name)) AS name
                    FROM dbo.[Provider] p
                    LEFT JOIN dbo.[ProviderType] pt ON pt.id = p.providerTypeId
                    WHERE ISNULL(p.isActive, 1) = 1
                      AND (pt.code IS NULL OR UPPER(pt.code) LIKE '%AER%' OR UPPER(ISNULL(pt.name, '')) LIKE '%AERO%')
                    ORDER BY p.name
                `);
                if (airlines.length === 0) airlines = provRes.recordset || [];
                if (cfg.sourceOrigin === 'KOREX') {
                    const prodRes = await pool.request().query(`
                        SELECT DISTINCT LTRIM(RTRIM(ISNULL(code, CAST(id AS NVARCHAR(20))))) AS code, LTRIM(RTRIM(description)) AS name
                        FROM dbo.[Product]
                        ORDER BY name
                    `);
                    concepts = prodRes.recordset || [];
                }
            } finally {
                await pool.close();
            }
        } else {
            const provs = await prisma.provider.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } });
            if (airlines.length === 0) {
                airlines = provs.map(p => ({ code: p.code || String(p.id), name: p.name }));
            }
            if (cfg.sourceOrigin === 'KOREX') {
                const prods = await prisma.product.findMany({ orderBy: { description: 'asc' } });
                concepts = prods.map(p => ({ code: p.code || String(p.id), name: p.description }));
            }
        }
    }

    return { sourceOrigin: cfg.sourceOrigin, airlines, concepts };
}


