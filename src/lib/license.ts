import crypto from 'crypto';
import { resolveLicenseTarget, withLicenseSession, LicenseDestinationError } from '../../scripts/license-store';

export { resolveLicenseTarget, LicenseDestinationError };

const SECRET_KEY = process.env.LICENSE_SECRET || 'Korex_Master_License_Secret_Key_2026_Secure';

export interface LicensePayload {
    client: string;
    nit: string;
    expirationDate: string; // YYYY-MM-DD
    issuedDate: string;
}

export interface LicenseVerificationResult {
    isValid: boolean;
    payload?: LicensePayload;
    error?: string;
}

export interface LicenseStatus {
    isLicensed: boolean;
    isExpired: boolean;
    expirationDate: string | null;
    daysRemaining: number | null;
    clientName: string | null;
    nit: string | null;
    status: 'ACTIVE' | 'WARNING' | 'EXPIRED' | 'UNLICENSED';
}

/**
 * Valida un token de licencia HMAC SHA256
 */
export function verifyLicenseKey(licenseKey: string): LicenseVerificationResult {
    if (!licenseKey || typeof licenseKey !== 'string') {
        return { isValid: false, error: 'Clave de licencia vacía o con formato inválido' };
    }

    const parts = licenseKey.trim().split('.');
    if (parts.length !== 3 || parts[0] !== 'KOR1') {
        return { isValid: false, error: 'Formato de clave de licencia desconocido' };
    }

    const [, payloadBase64, signature] = parts;

    try {
        const expectedSignature = crypto.createHmac('sha256', SECRET_KEY).update(payloadBase64).digest('hex');

        // Comparación segura
        if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature))) {
            return { isValid: false, error: 'La firma de la clave de licencia es inválida o fue alterada' };
        }

        const decodedJson = Buffer.from(payloadBase64, 'base64url').toString('utf8');
        const rawPayload = JSON.parse(decodedJson);

        if (!rawPayload.c || !rawPayload.n || !rawPayload.e) {
            return { isValid: false, error: 'Contenido de la clave incompleto' };
        }

        return {
            isValid: true,
            payload: {
                client: rawPayload.c,
                nit: rawPayload.n,
                expirationDate: rawPayload.e,
                issuedDate: rawPayload.i || '',
            },
        };
    } catch (err: any) {
        return { isValid: false, error: 'Error al decodificar la licencia: ' + err.message };
    }
}

/**
 * Obtiene el estado actual de la licencia guardada en la Base de Datos
 */
export async function getStoredLicenseStatus(target = resolveLicenseTarget()): Promise<LicenseStatus> {
    const values = await withLicenseSession(target, (session) => session.read());
    const configuredClient = values.AGENCY_NAME?.trim() || null;
    const configuredNit = values.AGENCY_NIT?.trim() || null;
    const paramKeyValue = values.LICENSE_KEY?.trim() || null;

    if (!paramKeyValue) {
        return {
            isLicensed: false,
            isExpired: true,
            expirationDate: null,
            daysRemaining: null,
            clientName: configuredClient,
            nit: configuredNit,
            status: 'UNLICENSED',
        };
    }

    const verification = verifyLicenseKey(paramKeyValue);
    if (!verification.isValid || !verification.payload) {
        return {
            isLicensed: false,
            isExpired: true,
            expirationDate: null,
            daysRemaining: null,
            clientName: configuredClient,
            nit: configuredNit,
            status: 'UNLICENSED',
        };
    }

    const { client, nit, expirationDate } = verification.payload;
    const targetExpDate = new Date(`${expirationDate}T23:59:59.999Z`);
    const now = new Date();

    const diffTime = targetExpDate.getTime() - now.getTime();
    const daysRemaining = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    const isExpired = now.getTime() > targetExpDate.getTime();

    let status: 'ACTIVE' | 'WARNING' | 'EXPIRED' | 'UNLICENSED' = 'ACTIVE';
    if (isExpired) {
        status = 'EXPIRED';
    } else if (daysRemaining <= 15) {
        status = 'WARNING';
    }

    return {
        isLicensed: true,
        isExpired,
        expirationDate,
        daysRemaining,
        clientName: configuredClient || client,
        nit: configuredNit || nit,
        status,
    };
}

/**
 * Registra o actualiza la clave de licencia en la Base de Datos
 */
export async function applyLicenseKey(
    licenseKey: string,
    actingUserId?: number,
    clientNameInput?: string,
    nitInput?: string,
    expectedTargetId?: string,
) {
    const verification = verifyLicenseKey(licenseKey);
    if (!verification.isValid || !verification.payload) {
        throw new Error(verification.error || 'Clave de licencia inválida');
    }

    const { client, nit, expirationDate } = verification.payload;

    // Registrar / Actualizar Nombre y NIT de la Agencia con la información verificada de la clave de licencia
    const finalClient = (clientNameInput && clientNameInput.trim()) || client.trim();
    const finalNit = (nitInput && nitInput.trim()) || nit.trim();

    const target = resolveLicenseTarget();
    if (expectedTargetId !== undefined && expectedTargetId !== target.destination.id) {
        throw new LicenseDestinationError('El destino cambió. Recargue la pantalla antes de activar.');
    }
    await withLicenseSession(target, (session) =>
        session.write(
            {
                LICENSE_KEY: licenseKey.trim(),
                LICENSE_EXPIRATION_DATE: expirationDate,
                AGENCY_NAME: finalClient,
                AGENCY_NIT: finalNit,
            },
            actingUserId,
        ),
    );
    console.info(
        '[LICENSE] Activación verificada',
        target.destination.provider,
        target.destination.database,
        actingUserId,
    );
    return verification.payload;
}
