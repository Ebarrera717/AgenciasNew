import { NextRequest, NextResponse } from 'next/server';
import { getStoredLicenseStatus, applyLicenseKey } from '@/lib/license';
import { resolveLicenseTarget, LicenseDestinationError } from '../../../../../scripts/license-store';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
    try {
        const target = resolveLicenseTarget();
        const status = await getStoredLicenseStatus(target);
        const response = NextResponse.json({ ...status, destination: target.destination }, { headers: { 'Cache-Control': 'no-store' } });

        if (status.isLicensed && !status.isExpired && status.expirationDate) {
            response.cookies.set('korex_lic_exp', status.expirationDate, {
                path: '/',
                httpOnly: true,
                sameSite: 'lax'
            });
        } else {
            response.cookies.set('korex_lic_exp', 'EXPIRED', {
                path: '/',
                httpOnly: true,
                sameSite: 'lax'
            });
        }

        return response;
    } catch (error: any) {
        if (error instanceof LicenseDestinationError) {
            return NextResponse.json({ message: error.message }, { status: 503 });
        }
        console.error('Error in GET /api/config/license:', error);
        return NextResponse.json({ message: 'Error consultando estado de licencia' }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const { licenseKey, clientName, nit, destinationId } = await req.json();

        if (typeof destinationId !== 'string' || !destinationId) {
            return NextResponse.json({ message: 'Consulte el destino antes de activar la licencia.' }, { status: 409 });
        }
        if (!licenseKey) {
            return NextResponse.json({ message: 'La clave de licencia es requerida' }, { status: 400 });
        }

        const { extractStrictActingUserId } = await import('@/lib/acting-user');
        const actingUserId = extractStrictActingUserId(req);

        const payload = await applyLicenseKey(licenseKey, actingUserId, clientName, nit, destinationId);

        const response = NextResponse.json({
            message: 'Licencia actualizada con éxito',
            license: payload
        });

        // Actualizar Cookie de Expiración en el Navegador inmediatamente
        response.cookies.set('korex_lic_exp', payload.expirationDate, {
            path: '/',
            httpOnly: true,
            sameSite: 'lax'
        });

        return response;
    } catch (error: any) {
        if (error instanceof LicenseDestinationError) {
            return NextResponse.json({ message: error.message }, { status: 409 });
        }
        console.error('Error in POST /api/config/license:', error);
        return NextResponse.json(
            { message: error.message || 'Error al aplicar la clave de licencia' },
            { status: 400 }
        );
    }
}
