import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { isSQLServerMode, getSQLServerConnection } from '@/lib/sqlserver'
import { paginateArray } from '@/lib/pagination'

export const dynamic = 'force-dynamic'

const DEFAULT_CHARGE_TYPES = [
    { code: 'TAX', name: 'Impuesto Tributario (Ej. IVA)', operation: 'ADD', isSystem: true },
    { code: 'CHARGE', name: 'Servicio / Cargo Extra', operation: 'ADD', isSystem: true },
    { code: 'COMMISSION', name: 'Comisión de Agencia', operation: 'ADD', isSystem: true },
    { code: 'RETENTION', name: 'Retención', operation: 'SUBTRACT', isSystem: true },
    { code: 'DISCOUNT', name: 'Descuento', operation: 'SUBTRACT', isSystem: true },
]

function normalizeOperation(op: unknown): 'ADD' | 'SUBTRACT' {
    return String(op || '').trim().toUpperCase() === 'SUBTRACT' ? 'SUBTRACT' : 'ADD'
}

function normalizeCode(code: unknown): string {
    return String(code || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 30)
}

async function ensureChargeTypeSQLServer(pool: any) {
    await pool.request().query(`
        IF OBJECT_ID('dbo.ChargeType', 'U') IS NULL
        BEGIN
            CREATE TABLE dbo.[ChargeType] (
                [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
                [code] NVARCHAR(30) NOT NULL CONSTRAINT UQ_ChargeType_Code UNIQUE,
                [name] NVARCHAR(100) NOT NULL,
                [operation] NVARCHAR(15) NOT NULL CONSTRAINT DF_ChargeType_Operation DEFAULT ('ADD'),
                [isSystem] BIT NOT NULL CONSTRAINT DF_ChargeType_IsSystem DEFAULT (0),
                [isActive] BIT NOT NULL CONSTRAINT DF_ChargeType_IsActive DEFAULT (1)
            );
        END;
    `)
    for (const def of DEFAULT_CHARGE_TYPES) {
        await pool.request()
            .input('code', def.code)
            .input('name', def.name)
            .input('operation', def.operation)
            .query(`
                IF NOT EXISTS (SELECT 1 FROM dbo.[ChargeType] WHERE UPPER([code]) = UPPER(@code))
                    INSERT INTO dbo.[ChargeType] ([code], [name], [operation], [isSystem], [isActive])
                    VALUES (@code, @name, @operation, 1, 1);
            `)
    }
}

async function ensureChargeTypePostgres() {
    await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS public."ChargeType" (
            id SERIAL PRIMARY KEY,
            code VARCHAR(30) NOT NULL UNIQUE,
            name VARCHAR(100) NOT NULL,
            operation VARCHAR(15) NOT NULL DEFAULT 'ADD',
            "isSystem" BOOLEAN NOT NULL DEFAULT false,
            "isActive" BOOLEAN NOT NULL DEFAULT true
        );
    `)
    for (const def of DEFAULT_CHARGE_TYPES) {
        await prisma.$executeRawUnsafe(
            `INSERT INTO public."ChargeType" (code, name, operation, "isSystem", "isActive")
             VALUES ($1, $2, $3, true, true)
             ON CONFLICT (code) DO NOTHING`,
            def.code, def.name, def.operation
        )
    }
}

export async function GET(req: NextRequest) {
    try {
        if (isSQLServerMode()) {
            let pool
            try {
                pool = await getSQLServerConnection()
                await ensureChargeTypeSQLServer(pool)
                const res = await pool.request().query(`
                    SELECT [id], [code], [name], [operation], [isSystem], [isActive],
                           CASE WHEN [isActive] = 1 THEN 0 ELSE 1 END AS [inactive]
                    FROM dbo.[ChargeType]
                    ORDER BY [isSystem] DESC, [name] ASC
                `)
                await pool.close()
                const rows = (res.recordset || []).map((r: any) => ({
                    ...r,
                    operation: normalizeOperation(r.operation),
                    isSystem: Boolean(r.isSystem),
                    isActive: r.isActive === true || r.isActive === 1,
                }))
                return NextResponse.json(paginateArray(req, rows, (t: any) => [t?.code, t?.name, t?.operation]))
            } catch (err: any) {
                if (pool) await pool.close()
                throw err
            }
        }

        await ensureChargeTypePostgres()
        const rows = await prisma.$queryRawUnsafe<any[]>(`
            SELECT id, code, name, operation, "isSystem", "isActive",
                   (NOT COALESCE("isActive", true)) AS inactive
            FROM public."ChargeType"
            ORDER BY "isSystem" DESC, name ASC
        `)
        const normalized = (rows || []).map((r: any) => ({
            ...r,
            operation: normalizeOperation(r.operation),
            isSystem: Boolean(r.isSystem),
            isActive: r.isActive !== false,
        }))
        return NextResponse.json(paginateArray(req, normalized, (t: any) => [t?.code, t?.name, t?.operation]))
    } catch (error: any) {
        console.error('Error fetching charge types:', error)
        return NextResponse.json({ message: 'Error al obtener tipos de cargo: ' + (error?.message || error) }, { status: 500 })
    }
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json()
        const code = normalizeCode(body.code)
        const name = String(body.name || '').trim().slice(0, 100)
        const operation = normalizeOperation(body.operation)
        const isActive = body.isActive !== undefined ? Boolean(body.isActive) : (body.inactive !== undefined ? !body.inactive : true)

        if (!code || !name) {
            return NextResponse.json({ message: 'El código y el nombre del tipo de cargo son obligatorios.' }, { status: 400 })
        }

        if (isSQLServerMode()) {
            let pool
            try {
                pool = await getSQLServerConnection()
                await ensureChargeTypeSQLServer(pool)
                const dup = await pool.request().input('code', code).query(`SELECT TOP 1 [id] FROM dbo.[ChargeType] WHERE UPPER([code]) = UPPER(@code)`)
                if (dup.recordset?.length) {
                    await pool.close()
                    return NextResponse.json({ message: `Ya existe un tipo de cargo con el código '${code}'.` }, { status: 400 })
                }
                const res = await pool.request()
                    .input('code', code)
                    .input('name', name)
                    .input('operation', operation)
                    .input('isActive', isActive ? 1 : 0)
                    .query(`
                        INSERT INTO dbo.[ChargeType] ([code], [name], [operation], [isSystem], [isActive])
                        OUTPUT INSERTED.[id], INSERTED.[code], INSERTED.[name], INSERTED.[operation], INSERTED.[isSystem], INSERTED.[isActive]
                        VALUES (@code, @name, @operation, 0, @isActive)
                    `)
                await pool.close()
                return NextResponse.json(res.recordset[0])
            } catch (err: any) {
                if (pool) await pool.close()
                throw err
            }
        }

        await ensureChargeTypePostgres()
        const dup = await prisma.$queryRawUnsafe<any[]>(`SELECT id FROM public."ChargeType" WHERE UPPER(code) = UPPER($1) LIMIT 1`, code)
        if (dup?.length) {
            return NextResponse.json({ message: `Ya existe un tipo de cargo con el código '${code}'.` }, { status: 400 })
        }
        const inserted = await prisma.$queryRawUnsafe<any[]>(
            `INSERT INTO public."ChargeType" (code, name, operation, "isSystem", "isActive")
             VALUES ($1, $2, $3, false, $4)
             RETURNING id, code, name, operation, "isSystem", "isActive"`,
            code, name, operation, isActive
        )
        return NextResponse.json(inserted[0])
    } catch (error: any) {
        console.error('Error creating charge type:', error)
        return NextResponse.json({ message: 'Error al crear tipo de cargo: ' + (error?.message || error) }, { status: 400 })
    }
}

export async function PUT(req: NextRequest) {
    try {
        const body = await req.json()
        const id = parseInt(String(body.id || ''), 10)
        if (!id || Number.isNaN(id)) {
            return NextResponse.json({ message: 'ID de tipo de cargo inválido.' }, { status: 400 })
        }
        const name = String(body.name || '').trim().slice(0, 100)
        const operation = normalizeOperation(body.operation)
        const isActive = body.isActive !== undefined ? Boolean(body.isActive) : (body.inactive !== undefined ? !body.inactive : true)
        if (!name) {
            return NextResponse.json({ message: 'El nombre del tipo de cargo es obligatorio.' }, { status: 400 })
        }

        if (isSQLServerMode()) {
            let pool
            try {
                pool = await getSQLServerConnection()
                await ensureChargeTypeSQLServer(pool)
                const existing = await pool.request().input('id', id).query(`SELECT TOP 1 [id], [code], [isSystem] FROM dbo.[ChargeType] WHERE [id] = @id`)
                if (!existing.recordset?.length) {
                    await pool.close()
                    return NextResponse.json({ message: 'Tipo de cargo no encontrado.' }, { status: 404 })
                }
                const row = existing.recordset[0]
                const newCode = row.isSystem ? row.code : (normalizeCode(body.code) || row.code)
                if (newCode.toUpperCase() !== String(row.code).toUpperCase()) {
                    const dup = await pool.request().input('code', newCode).input('id', id).query(`SELECT TOP 1 [id] FROM dbo.[ChargeType] WHERE UPPER([code]) = UPPER(@code) AND [id] <> @id`)
                    if (dup.recordset?.length) {
                        await pool.close()
                        return NextResponse.json({ message: `Ya existe otro tipo de cargo con el código '${newCode}'.` }, { status: 400 })
                    }
                }
                const res = await pool.request()
                    .input('id', id)
                    .input('code', newCode)
                    .input('name', name)
                    .input('operation', operation)
                    .input('isActive', isActive ? 1 : 0)
                    .query(`
                        UPDATE dbo.[ChargeType]
                        SET [code] = @code, [name] = @name, [operation] = @operation, [isActive] = @isActive
                        OUTPUT INSERTED.[id], INSERTED.[code], INSERTED.[name], INSERTED.[operation], INSERTED.[isSystem], INSERTED.[isActive]
                        WHERE [id] = @id
                    `)
                await pool.close()
                return NextResponse.json(res.recordset[0])
            } catch (err: any) {
                if (pool) await pool.close()
                throw err
            }
        }

        await ensureChargeTypePostgres()
        const existing = await prisma.$queryRawUnsafe<any[]>(`SELECT id, code, "isSystem" FROM public."ChargeType" WHERE id = $1 LIMIT 1`, id)
        if (!existing?.length) {
            return NextResponse.json({ message: 'Tipo de cargo no encontrado.' }, { status: 404 })
        }
        const row = existing[0]
        const newCode = row.isSystem ? row.code : (normalizeCode(body.code) || row.code)
        if (newCode.toUpperCase() !== String(row.code).toUpperCase()) {
            const dup = await prisma.$queryRawUnsafe<any[]>(`SELECT id FROM public."ChargeType" WHERE UPPER(code) = UPPER($1) AND id <> $2 LIMIT 1`, newCode, id)
            if (dup?.length) {
                return NextResponse.json({ message: `Ya existe otro tipo de cargo con el código '${newCode}'.` }, { status: 400 })
            }
        }
        const updated = await prisma.$queryRawUnsafe<any[]>(
            `UPDATE public."ChargeType"
             SET code = $1, name = $2, operation = $3, "isActive" = $4
             WHERE id = $5
             RETURNING id, code, name, operation, "isSystem", "isActive"`,
            newCode, name, operation, isActive, id
        )
        return NextResponse.json(updated[0])
    } catch (error: any) {
        console.error('Error updating charge type:', error)
        return NextResponse.json({ message: 'Error al actualizar tipo de cargo: ' + (error?.message || error) }, { status: 400 })
    }
}

export async function DELETE(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url)
        const id = parseInt(searchParams.get('id') || '', 10)
        if (!id || Number.isNaN(id)) {
            return NextResponse.json({ message: 'ID inválido.' }, { status: 400 })
        }

        if (isSQLServerMode()) {
            let pool
            try {
                pool = await getSQLServerConnection()
                await ensureChargeTypeSQLServer(pool)
                const existing = await pool.request().input('id', id).query(`SELECT TOP 1 [id], [code], [name], [isSystem] FROM dbo.[ChargeType] WHERE [id] = @id`)
                if (!existing.recordset?.length) {
                    await pool.close()
                    return NextResponse.json({ message: 'Tipo de cargo no encontrado.' }, { status: 404 })
                }
                const row = existing.recordset[0]
                if (row.isSystem) {
                    await pool.close()
                    return NextResponse.json({ message: `El tipo de cargo base "${row.name}" no se puede eliminar. Puedes editarlo o marcarlo como INACTIVO.` }, { status: 400 })
                }
                const used = await pool.request().input('code', row.code).query(`SELECT TOP 1 [id] FROM dbo.[ChargeAndTax] WHERE UPPER([type]) = UPPER(@code)`)
                if (used.recordset?.length) {
                    await pool.close()
                    return NextResponse.json({ message: `No es posible eliminar el tipo de cargo "${row.name}" porque está asignado a cargos o impuestos existentes. Puedes marcarlo como INACTIVO.` }, { status: 400 })
                }
                await pool.request().input('id', id).query(`DELETE FROM dbo.[ChargeType] WHERE [id] = @id`)
                await pool.close()
                return NextResponse.json({ message: 'Tipo de cargo eliminado.' })
            } catch (err: any) {
                if (pool) await pool.close()
                throw err
            }
        }

        await ensureChargeTypePostgres()
        const existing = await prisma.$queryRawUnsafe<any[]>(`SELECT id, code, name, "isSystem" FROM public."ChargeType" WHERE id = $1 LIMIT 1`, id)
        if (!existing?.length) {
            return NextResponse.json({ message: 'Tipo de cargo no encontrado.' }, { status: 404 })
        }
        const row = existing[0]
        if (row.isSystem) {
            return NextResponse.json({ message: `El tipo de cargo base "${row.name}" no se puede eliminar. Puedes editarlo o marcarlo como INACTIVO.` }, { status: 400 })
        }
        const used = await prisma.$queryRawUnsafe<any[]>(`SELECT id FROM public."ChargeAndTax" WHERE UPPER(type) = UPPER($1) LIMIT 1`, row.code)
        if (used?.length) {
            return NextResponse.json({ message: `No es posible eliminar el tipo de cargo "${row.name}" porque está asignado a cargos o impuestos existentes. Puedes marcarlo como INACTIVO.` }, { status: 400 })
        }
        await prisma.$executeRawUnsafe(`DELETE FROM public."ChargeType" WHERE id = $1`, id)
        return NextResponse.json({ message: 'Tipo de cargo eliminado.' })
    } catch (error: any) {
        console.error('Error deleting charge type:', error)
        return NextResponse.json({ message: 'Error al eliminar tipo de cargo: ' + (error?.message || error) }, { status: 400 })
    }
}
