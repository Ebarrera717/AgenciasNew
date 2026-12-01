import { NextRequest, NextResponse } from 'next/server';
import { requireActingUserId, MissingActingUserError } from '@/lib/acting-user';
import { getCommissionSourceConfig } from '@/lib/commissions-engine';
import { insertCommissionAuditLog } from '@/lib/commissions-db';
import { isSQLServerMode, getSQLServerConnection } from '@/lib/sqlserver';
import { executePostgresQuery } from '@/lib/postgres';

export const dynamic = 'force-dynamic';

export async function GET() {
    try {
        return NextResponse.json(await getCommissionSourceConfig());
    } catch (error: any) {
        return NextResponse.json({ message: error.message || 'Error consultando configuración' }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const userId = await requireActingUserId(req, body);
        const sourceOrigin = body.sourceOrigin === 'KOREX' ? 'KOREX' : 'ZEUS';
        const portfolioPolicy = body.portfolioPolicy === 'ALLOW_PENDING' ? 'ALLOW_PENDING' : 'ONLY_PAID';

        if (isSQLServerMode()) {
            const pool = await getSQLServerConnection();
            try {
                await pool.request()
                    .input('v1', sourceOrigin)
                    .input('v2', portfolioPolicy)
                    .query(`
                        IF EXISTS (SELECT 1 FROM dbo.[SystemParameter] WHERE code = 'ComisionesFuenteOrigen')
                            UPDATE dbo.[SystemParameter] SET value = @v1 WHERE code = 'ComisionesFuenteOrigen';
                        ELSE
                            INSERT INTO dbo.[SystemParameter] (code, name, value) VALUES ('ComisionesFuenteOrigen', 'Fuente de Origen Comisiones (ZEUS/KOREX)', @v1);

                        IF EXISTS (SELECT 1 FROM dbo.[SystemParameter] WHERE code = 'ComisionesPoliticaCartera')
                            UPDATE dbo.[SystemParameter] SET value = @v2 WHERE code = 'ComisionesPoliticaCartera';
                        ELSE
                            INSERT INTO dbo.[SystemParameter] (code, name, value) VALUES ('ComisionesPoliticaCartera', 'Política de Cartera Comisiones (ONLY_PAID/ALLOW_PENDING)', @v2);
                    `);
            } finally {
                await pool.close();
            }
        } else {
            await executePostgresQuery(
                `INSERT INTO public."SystemParameter" ("code", "name", "value") VALUES ('ComisionesFuenteOrigen', 'Fuente de Origen Comisiones (ZEUS/KOREX)', $1)
                 ON CONFLICT ("code") DO UPDATE SET "value" = EXCLUDED."value"`,
                [sourceOrigin]
            );
            await executePostgresQuery(
                `INSERT INTO public."SystemParameter" ("code", "name", "value") VALUES ('ComisionesPoliticaCartera', 'Política de Cartera Comisiones (ONLY_PAID/ALLOW_PENDING)', $1)
                 ON CONFLICT ("code") DO UPDATE SET "value" = EXCLUDED."value"`,
                [portfolioPolicy]
            );
        }

        await insertCommissionAuditLog({
            userId,
            operation: 'ACTUALIZAR_CONFIGURACION_COMISIONES',
            entityType: 'SystemParameter',
            entityId: 'Comisiones',
            newValues: { sourceOrigin, portfolioPolicy }
        });

        return NextResponse.json({ sourceOrigin, portfolioPolicy });
    } catch (error: any) {
        if (error instanceof MissingActingUserError) return NextResponse.json({ message: error.message }, { status: 401 });
        return NextResponse.json({ message: error.message || 'Error guardando configuración' }, { status: 500 });
    }
}
