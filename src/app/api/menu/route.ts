import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { isSQLServerMode, getSQLServerConnection } from '@/lib/sqlserver'

export const dynamic = 'force-dynamic'

async function checkUserCanAccessCommissions(req: NextRequest): Promise<boolean> {
    try {
        const rawCookieId = req.cookies.get('korex_user_id')?.value;
        const rawHeaderId = req.headers.get('x-user-id');
        const userId = Number(rawHeaderId || rawCookieId || 0);
        if (!Number.isFinite(userId) || userId <= 0) return false;

        if (isSQLServerMode()) {
            let pool;
            try {
                pool = await getSQLServerConnection();
                const res = await pool.request()
                    .input('uid', userId)
                    .query(`SELECT ISNULL([canAccessCommissions], 0) AS canAccessCommissions FROM dbo.[User] WHERE [id] = @uid`);
                await pool.close();
                return Boolean(res.recordset?.[0]?.canAccessCommissions);
            } catch (e) {
                if (pool) await pool.close();
                return false;
            }
        }

        const user = await (prisma.user.findUnique({
            where: { id: userId },
            select: { canAccessCommissions: true } as any
        }) as any);
        return Boolean(user?.canAccessCommissions);
    } catch {
        return false;
    }
}

function filterMenuByUserPermissions(items: any[], canAccessCommissions: boolean) {
    return items.filter((item: any) => {
        const code = String(item.code || '').toUpperCase();
        const action = String(item.action || '').toLowerCase();
        if (code === 'COMISIONES' || action.includes('/dashboard/commissions')) {
            return canAccessCommissions;
        }
        return true;
    });
}

export async function GET(req: NextRequest) {
    try {
        const canAccessCommissions = await checkUserCanAccessCommissions(req);

        if (isSQLServerMode()) {
            let pool;
            try {
                pool = await getSQLServerConnection();
                const res = await pool.request().execute('dbo.spMenuListar');
                await pool.close();
                const items = (res.recordset || []).filter((r: any) => r.activo === true || r.activo === 1 || r.activo === 'true');
                return NextResponse.json(filterMenuByUserPermissions(items, canAccessCommissions));
            } catch (err: any) {
                if (pool) await pool.close();
                throw err;
            }
        }
        // Query using fnMenu() function
        const menuItems: any[] = await prisma.$queryRawUnsafe(`SELECT * FROM public.fnMenu()`)
        return NextResponse.json(filterMenuByUserPermissions(menuItems, canAccessCommissions))
    } catch (error: any) {
        console.error('Error executing fnMenu():', error)
        try {
            const canAccessCommissions = await checkUserCanAccessCommissions(req);
            // Fallback: direct table query
            const fallbackItems = await prisma.menu.findMany({
                where: { activo: true },
                orderBy: { id: 'asc' }
            })
            return NextResponse.json(filterMenuByUserPermissions(fallbackItems, canAccessCommissions))
        } catch (fallbackErr: any) {
            console.error('Error fetching menu items:', fallbackErr)
            return NextResponse.json({ message: 'Error fetching menu' }, { status: 500 })
        }
    }
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json()
        const { code, name, parent, action, activo } = body

        const menuItem = await prisma.menu.create({
            data: {
                code,
                name,
                parent: parent ? Number(parent) : null,
                action,
                activo: activo ?? true
            }
        })
        return NextResponse.json(menuItem)
    } catch (error: any) {
        console.error('Error creating menu item:', error)
        return NextResponse.json({ message: error.message || 'Error creating menu item' }, { status: 500 })
    }
}
