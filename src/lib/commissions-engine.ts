import prisma from '@/lib/prisma';
import { executePostgresQuery } from '@/lib/postgres';
import { getSQLServerConnection, getZeusSQLServerConnection, isSQLServerMode } from '@/lib/sqlserver';

export interface CommissionFilterParams {
    sellerId?: number | null;
    sellerCode?: string | null;
    classificationId?: number | null;
    dateFrom?: string | null;
    dateTo?: string | null;
    invoiceNumber?: string | null;
    ticket?: string | null;
    provider?: string | null;
    airline?: string | null;
    route?: string | null;
    zeusConcept?: string | null;
    korexProductId?: number | null;
    portfolioStatus?: string | null;
    liquidationStatus?: string | null;
    liquidationPeriod?: string | null;
}

export interface CommissionSourceConfig {
    sourceOrigin: 'ZEUS' | 'KOREX';
    portfolioPolicy: 'ONLY_PAID' | 'ALLOW_PENDING';
}

export async function getCommissionSourceConfig(): Promise<CommissionSourceConfig> {
    let sourceOrigin: 'ZEUS' | 'KOREX' = 'ZEUS';
    let portfolioPolicy: 'ONLY_PAID' | 'ALLOW_PENDING' = 'ONLY_PAID';

    try {
        if (isSQLServerMode()) {
            const pool = await getSQLServerConnection();
            try {
                const res = await pool.request().query(`
                    SELECT code, value FROM dbo.[SystemParameter]
                    WHERE code IN ('ComisionesFuenteOrigen', 'ComisionesPoliticaCartera')
                `);
                for (const r of res.recordset || []) {
                    if (r.code === 'ComisionesFuenteOrigen' && String(r.value).toUpperCase().trim() === 'KOREX') {
                        sourceOrigin = 'KOREX';
                    }
                    if (r.code === 'ComisionesPoliticaCartera' && String(r.value).toUpperCase().trim() === 'ALLOW_PENDING') {
                        portfolioPolicy = 'ALLOW_PENDING';
                    }
                }
            } finally {
                await pool.close();
            }
        } else {
            const rows = await executePostgresQuery(`
                SELECT "code", "value" FROM public."SystemParameter"
                WHERE "code" IN ('ComisionesFuenteOrigen', 'ComisionesPoliticaCartera')
            `);
            for (const r of rows || []) {
                if (r.code === 'ComisionesFuenteOrigen' && String(r.value).toUpperCase().trim() === 'KOREX') {
                    sourceOrigin = 'KOREX';
                }
                if (r.code === 'ComisionesPoliticaCartera' && String(r.value).toUpperCase().trim() === 'ALLOW_PENDING') {
                    portfolioPolicy = 'ALLOW_PENDING';
                }
            }
        }
    } catch (e) {
        console.warn('[COMMISSIONS] Error leyendo SystemParameter, usando valores base:', e);
    }

    return { sourceOrigin, portfolioPolicy };
}

interface NormalizedSaleLine {
    operationKey: string;
    sourceSystem: 'ZEUS' | 'KOREX';
    sourceInvoiceId: string;
    sourceLineId: string;
    invoiceNumber: string;
    invoiceDate: Date;
    ticketOrService: string;
    passengerName: string | null;
    providerName: string | null;
    airlineCode: string | null;
    airlineNation: string | null;
    originCity: string | null;
    destinationCity: string | null;
    originCountry: string | null;
    routeDescription: string | null;
    fareClass: string | null;
    serviceCategory: 'TIQUETE' | 'QEE' | 'PROVEEDOR' | 'TARIFA_ADMIN';
    serviceTypeName: string | null;
    zeusConceptCode: string | null;
    korexProductId: number | null;
    sellerCode: string | null;
    sellerName: string | null;
    fareAmount: number;
    totalInvoice: number;
    pendingBalance: number;
    portfolioStatus: 'PAGADA' | 'EN_CARTERA';
}

/**
 * Lee ventas, tiquetes, QEE, tarifa administrativa y estado de cartera desde Zeus ERP (solo lectura WITH (NOLOCK)).
 * Nunca modifica ni altera objetos ni registros de Zeus ERP.
 */
async function fetchZeusOperations(dateFrom?: string | null, dateTo?: string | null): Promise<NormalizedSaleLine[]> {
    const zeusPool = await getZeusSQLServerConnection();
    const lines: NormalizedSaleLine[] = [];

    const fromDate = dateFrom ? new Date(`${dateFrom.slice(0, 10)}T00:00:00`) : new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
    const toDate = dateTo ? new Date(`${dateTo.slice(0, 10)}T23:59:59`) : new Date();

    try {
        // 0. Cartera canónica de clientes en Zeus ERP en una sola pasada (replica exacta y set-based de dbo.fnza_get_factura_saldo):
        //    - Filtra exclusivamente CLASECP = 'C' (excluye CxP de proveedores CLASECP = 'P' / cuentas 2815%)
        //    - Cruza por igualdad exacta NUMEFAC + IDCLIPRV + TIPOFACT (Hash Join sin ORs; seguro incluso sin índices en dbo.FACTURAS)
        //    - Toma el último período contable ANOMESFAC por cada clave (facId, CODICTA, VENCFAC, REFEFAC)
        //    - Si una factura no tiene cartera abierta en FACTURAS (p. ej. contado sin CxC), su saldo pendiente es 0 (PAGADA)
        //    - El resultado se reutiliza de forma idéntica para Fac_Servicios, QEE y fac_TAO garantizando 100% de consistencia
        const carteraRes = await zeusPool.request()
            .input('fromDate', fromDate)
            .input('toDate', toDate)
            .query(`
                DECLARE @Facs TABLE (
                    id INT PRIMARY KEY,
                    numero VARCHAR(20),
                    cd_cliente_codigo VARCHAR(30),
                    cd_TipoFact VARCHAR(10)
                );

                INSERT INTO @Facs (id, numero, cd_cliente_codigo, cd_TipoFact)
                SELECT
                    f.id,
                    LTRIM(RTRIM(f.numero)),
                    LTRIM(RTRIM(ISNULL(f.cd_cliente_codigo, ''))),
                    ISNULL(NULLIF(LTRIM(RTRIM(f.cd_TipoFact)), ''), 'FA')
                FROM dbo.fac_factura f WITH (NOLOCK)
                WHERE f.dt_fecha >= @fromDate
                  AND f.dt_fecha <= @toDate
                  AND (f.cd_fuente_anul IS NULL OR LTRIM(RTRIM(f.cd_fuente_anul)) = '')
                  AND f.numero IS NOT NULL AND LTRIM(RTRIM(f.numero)) <> '';

                ;WITH CarteraMatch AS (
                    SELECT
                        fr.id AS facId,
                        car.CODICTA,
                        car.VENCFAC,
                        car.REFEFAC,
                        car.ANOMESFAC,
                        ISNULL(car.SACTFAC, 0) AS SACTFAC,
                        ISNULL(car.MVDBFAC, 0) AS MVDBFAC,
                        ROW_NUMBER() OVER (
                            PARTITION BY fr.id, car.CODICTA, car.VENCFAC, car.REFEFAC
                            ORDER BY car.ANOMESFAC DESC
                        ) AS rn
                    FROM @Facs fr
                    INNER JOIN dbo.FACTURAS car WITH (NOLOCK)
                        ON car.NUMEFAC = fr.numero
                       AND car.IDCLIPRV = fr.cd_cliente_codigo
                       AND car.TIPOFACT = fr.cd_TipoFact
                       AND car.CLASECP = 'C'
                ),
                CarteraAgg AS (
                    SELECT
                        facId,
                        SUM(CASE WHEN rn = 1 THEN SACTFAC ELSE 0 END) AS pendingBalance,
                        SUM(CASE WHEN MVDBFAC > 0 THEN MVDBFAC ELSE 0 END) AS totalDebito
                    FROM CarteraMatch
                    GROUP BY facId
                )
                SELECT
                    fr.id AS invoiceId,
                    ISNULL(ca.pendingBalance, 0) AS pendingBalance,
                    ISNULL(ca.totalDebito, 0) AS totalInvoice
                FROM @Facs fr
                LEFT JOIN CarteraAgg ca ON ca.facId = fr.id
                OPTION (RECOMPILE);
            `);

        const carteraByInvoiceId = new Map<number, { pendingBalance: number; totalInvoice: number }>();
        const missingTotalIds: number[] = [];
        for (const c of carteraRes.recordset || []) {
            const invId = Number(c.invoiceId);
            const totalInv = Number(c.totalInvoice || 0);
            carteraByInvoiceId.set(invId, {
                pendingBalance: Math.max(0, Number(c.pendingBalance || 0)),
                totalInvoice: totalInv
            });
            if (totalInv <= 0) missingTotalIds.push(invId);
        }

        // Fallback rápido únicamente para facturas sin débito en FACTURAS (p. ej. contado/efectivo directo sin CxC)
        for (let i = 0; i < missingTotalIds.length; i += 500) {
            const idList = missingTotalIds.slice(i, i + 500).join(',');
            const fallbackRes = await zeusPool.request().query(`
                SELECT
                    invId,
                    SUM(val) AS totalInvoice
                FROM (
                    SELECT s.id_fac_factura AS invId, SUM(ISNULL(sc.am_valor, 0)) AS val
                    FROM dbo.Fac_Servicios s WITH (NOLOCK)
                    INNER JOIN dbo.Fac_ServiciosCargos sc WITH (NOLOCK) ON sc.id_Fac_Servicios = s.id
                    WHERE s.id_fac_factura IN (${idList}) AND ISNULL(s.bl_anulado, 0) = 0
                    GROUP BY s.id_fac_factura
                    UNION ALL
                    SELECT s.id_fac_factura AS invId, SUM(ISNULL(si.am_valor, 0)) AS val
                    FROM dbo.Fac_Servicios s WITH (NOLOCK)
                    INNER JOIN dbo.Fac_ServiciosCargos sc WITH (NOLOCK) ON sc.id_Fac_Servicios = s.id
                    INNER JOIN dbo.Fac_ServiciosImpuestos si WITH (NOLOCK) ON si.id_FacServiciosCargos = sc.id
                    WHERE s.id_fac_factura IN (${idList}) AND ISNULL(s.bl_anulado, 0) = 0
                    GROUP BY s.id_fac_factura
                    UNION ALL
                    SELECT t.id_fac_factura AS invId, SUM(ISNULL(tc.am_valor, 0)) AS val
                    FROM dbo.fac_TAO t WITH (NOLOCK)
                    INNER JOIN dbo.Fac_TaoCargos tc WITH (NOLOCK) ON tc.Id_Fac_Tao = t.id
                    WHERE t.id_fac_factura IN (${idList}) AND ISNULL(t.bl_anulado, 0) = 0
                    GROUP BY t.id_fac_factura
                    UNION ALL
                    SELECT t.id_fac_factura AS invId, SUM(ISNULL(ti.am_valor, 0)) AS val
                    FROM dbo.fac_TAO t WITH (NOLOCK)
                    INNER JOIN dbo.Fac_TaoCargos tc WITH (NOLOCK) ON tc.Id_Fac_Tao = t.id
                    INNER JOIN dbo.Fac_TaoImpuestos ti WITH (NOLOCK) ON ti.id_FacTaoCargos = tc.id
                    WHERE t.id_fac_factura IN (${idList}) AND ISNULL(t.bl_anulado, 0) = 0
                    GROUP BY t.id_fac_factura
                ) T
                GROUP BY invId
            `);
            for (const fRow of fallbackRes.recordset || []) {
                const entry = carteraByInvoiceId.get(Number(fRow.invId));
                if (entry) entry.totalInvoice = Number(fRow.totalInvoice || 0);
            }
        }

        // 1. Servicios y Tiquetes desde Fac_Servicios + fac_factura
        const srvRes = await zeusPool.request()
            .input('fromDate', fromDate)
            .input('toDate', toDate)
            .query(`
                SELECT
                    f.id AS invoiceId,
                    LTRIM(RTRIM(f.numero)) AS invoiceNumber,
                    f.dt_fecha AS invoiceDate,
                    LTRIM(RTRIM(ISNULL(f.cd_vendedor, ''))) AS sellerCode,
                    LTRIM(RTRIM(ISNULL(v.NOMBVENDE, ''))) AS sellerName,
                    s.id AS lineId,
                    LTRIM(RTRIM(ISNULL(s.cd_tiquete, ''))) AS ticketNumber,
                    LTRIM(RTRIM(ISNULL(s.ds_servicio, ''))) AS serviceName,
                    LTRIM(RTRIM(ISNULL(s.ds_descrip, ''))) AS serviceDesc,
                    LTRIM(RTRIM(CONCAT(ISNULL(s.ds_paxname, ''), ' ', ISNULL(s.ds_paxape, '')))) AS passengerName,
                    LTRIM(RTRIM(ISNULL(p.RAZONCIAL, ISNULL(s.cd_proveedores, ISNULL(s.cd_prov_air, ''))))) AS providerName,
                    LTRIM(RTRIM(ISNULL(s.cd_prov_air, ''))) AS airlineCode,
                    CASE WHEN ISNULL(s.in_nacionalidad, 1) = 1 THEN 'NACIONAL' ELSE 'INTERNACIONAL' END AS airlineNation,
                    LTRIM(RTRIM(ISNULL(s.ds_Origen, ''))) AS originCity,
                    LTRIM(RTRIM(ISNULL(s.ds_destino, ''))) AS destinationCity,
                    CASE WHEN ISNULL(s.in_nacionalidad, 1) = 1 THEN 'COLOMBIA' ELSE 'EXTERIOR' END AS originCountry,
                    LTRIM(RTRIM(ISNULL(s.ds_TipoTarifa, ''))) AS fareClass,
                    LTRIM(RTRIM(ISNULL(cf.cd_codigo, ''))) AS zeusConceptCode,
                    LTRIM(RTRIM(ISNULL(ts.ds_nombre, ISNULL(cf.ds_nombre, ISNULL(s.ds_tiposervnm, ''))))) AS serviceTypeName,
                    ISNULL(s.bl_tiquete, 0) AS blTiquete,
                    -- Valor de tarifa exclusivamente
                    ISNULL((
                        SELECT SUM(ISNULL(sc.am_valor, 0))
                        FROM dbo.Fac_ServiciosCargos sc WITH (NOLOCK)
                        INNER JOIN dbo.CargosDesc cd WITH (NOLOCK) ON cd.id = sc.id_cargosdesc
                        WHERE sc.id_Fac_Servicios = s.id
                          AND (cd.bl_representaTarifa = 1 OR LTRIM(RTRIM(cd.cd_codigo)) = 'TAR')
                    ), ISNULL(s.am_basecomisionable, 0)) AS fareAmount,
                    -- Valor QEE si existe en cargos del servicio
                    ISNULL((
                        SELECT SUM(ISNULL(sc.am_valor, 0))
                        FROM dbo.Fac_ServiciosCargos sc WITH (NOLOCK)
                        INNER JOIN dbo.CargosDesc cd WITH (NOLOCK) ON cd.id = sc.id_cargosdesc
                        WHERE sc.id_Fac_Servicios = s.id
                          AND (UPPER(LTRIM(RTRIM(cd.cd_codigo))) = 'QEE' OR UPPER(ISNULL(sc.ds_cargonm, '')) LIKE '%QEE%')
                    ), 0) AS qeeAmount
                FROM dbo.fac_factura f WITH (NOLOCK)
                INNER JOIN dbo.Fac_Servicios s WITH (NOLOCK) ON s.id_fac_factura = f.id
                LEFT JOIN dbo.MAEVENDE v WITH (NOLOCK) ON LTRIM(RTRIM(v.IDVENDE)) = LTRIM(RTRIM(f.cd_vendedor))
                LEFT JOIN dbo.PROVEEDORES p WITH (NOLOCK) ON LTRIM(RTRIM(p.IDPROVE)) = LTRIM(RTRIM(ISNULL(s.cd_proveedores, s.cd_prov_air)))
                LEFT JOIN dbo.ConceptoFacturacion cf WITH (NOLOCK) ON cf.id = s.id_ConceptoFacturacion
                LEFT JOIN dbo.TiposServicios ts WITH (NOLOCK) ON ts.id = s.id_TiposServicio
                WHERE f.dt_fecha >= @fromDate
                  AND f.dt_fecha <= @toDate
                  AND (f.cd_fuente_anul IS NULL OR LTRIM(RTRIM(f.cd_fuente_anul)) = '')
                  AND ISNULL(s.bl_anulado, 0) = 0
                  AND f.numero IS NOT NULL AND LTRIM(RTRIM(f.numero)) <> ''
            `);

        for (const r of srvRes.recordset || []) {
            const invNum = String(r.invoiceNumber || '').trim();
            const cartera = carteraByInvoiceId.get(Number(r.invoiceId)) || { pendingBalance: 0, totalInvoice: 0 };
            const pending = cartera.pendingBalance;
            const totalInv = cartera.totalInvoice;
            const portfolioStatus: 'PAGADA' | 'EN_CARTERA' = pending <= 0.01 ? 'PAGADA' : 'EN_CARTERA';
            const route = [r.originCity, r.destinationCity].filter(Boolean).join(' - ') || r.serviceName || null;
            const svcText = `${r.serviceName || ''} ${r.serviceTypeName || ''} ${r.serviceDesc || ''}`.toUpperCase();
            const conceptUp = (r.zeusConceptCode || '').trim().toUpperCase();
            const isFeeOrService =
                svcText.includes('FEE') ||
                svcText.includes('TARIFA ADMIN') ||
                svcText.includes('CARGO') ||
                svcText.includes('ASISTENCIA') ||
                svcText.includes('HOTEL') ||
                svcText.includes('TRASLADO') ||
                ['TAD', 'CAI', 'CAN', '001', '002', '003', '004', '005', '006', '010', '011', 'E01', 'E02', 'E04', 'E06', 'E07'].includes(conceptUp);
            const isTicket = !isFeeOrService && (r.blTiquete === true || r.blTiquete === 1 || (Boolean(r.ticketNumber && r.ticketNumber.length > 0) && !r.serviceName));
            const fare = Number(r.fareAmount || 0);
            const qee = Number(r.qeeAmount || 0);

            lines.push({
                operationKey: `ZEUS:SRV:${r.invoiceId}:${r.lineId}`,
                sourceSystem: 'ZEUS',
                sourceInvoiceId: String(r.invoiceId),
                sourceLineId: String(r.lineId),
                invoiceNumber: invNum,
                invoiceDate: new Date(r.invoiceDate),
                ticketOrService: r.ticketNumber || r.serviceName || r.serviceDesc || `SRV-${r.lineId}`,
                passengerName: r.passengerName || null,
                providerName: r.providerName || null,
                airlineCode: r.airlineCode || null,
                airlineNation: r.airlineNation || null,
                originCity: r.originCity || null,
                destinationCity: r.destinationCity || null,
                originCountry: r.originCountry || null,
                routeDescription: route,
                fareClass: r.fareClass || null,
                serviceCategory: isTicket ? 'TIQUETE' : (svcText.includes('FEE') ? 'TARIFA_ADMIN' : 'PROVEEDOR'),
                serviceTypeName: isTicket ? 'Tiquetes' : (r.serviceName && svcText.includes('FEE') ? r.serviceName : (r.serviceTypeName || r.serviceName || 'Servicios')),
                zeusConceptCode: r.zeusConceptCode || null,
                korexProductId: null,
                sellerCode: r.sellerCode || null,
                sellerName: r.sellerName || null,
                fareAmount: fare,
                totalInvoice: totalInv,
                pendingBalance: pending,
                portfolioStatus
            });

            if (qee > 0) {
                lines.push({
                    operationKey: `ZEUS:QEE_SRV:${r.invoiceId}:${r.lineId}`,
                    sourceSystem: 'ZEUS',
                    sourceInvoiceId: String(r.invoiceId),
                    sourceLineId: `QEE-${r.lineId}`,
                    invoiceNumber: invNum,
                    invoiceDate: new Date(r.invoiceDate),
                    ticketOrService: `QEE ${r.ticketNumber || r.serviceName || r.lineId}`.trim(),
                    passengerName: r.passengerName || null,
                    providerName: r.providerName || null,
                    airlineCode: r.airlineCode || null,
                    airlineNation: r.airlineNation || null,
                    originCity: r.originCity || null,
                    destinationCity: r.destinationCity || null,
                    originCountry: r.originCountry || null,
                    routeDescription: route,
                    fareClass: r.fareClass || null,
                    serviceCategory: 'QEE',
                    serviceTypeName: 'QEE',
                    zeusConceptCode: 'QEE',
                    korexProductId: null,
                    sellerCode: r.sellerCode || null,
                    sellerName: r.sellerName || null,
                    fareAmount: qee,
                    totalInvoice: totalInv,
                    pendingBalance: pending,
                    portfolioStatus
                });
            }
        }

        // 2. Tarifa Administrativa / TAO desde fac_TAO (reutiliza carteraByInvoiceId)
        const taoRes = await zeusPool.request()
            .input('fromDate', fromDate)
            .input('toDate', toDate)
            .query(`
                SELECT
                    f.id AS invoiceId,
                    LTRIM(RTRIM(f.numero)) AS invoiceNumber,
                    f.dt_fecha AS invoiceDate,
                    LTRIM(RTRIM(ISNULL(f.cd_vendedor, ''))) AS sellerCode,
                    LTRIM(RTRIM(ISNULL(v.NOMBVENDE, ''))) AS sellerName,
                    t.id AS lineId,
                    LTRIM(RTRIM(ISNULL(t.cd_tiquete, ''))) AS ticketNumber,
                    LTRIM(RTRIM(ISNULL(t.ds_descrip, ''))) AS taoDesc,
                    CASE WHEN ISNULL(t.in_nacionalidad, 1) = 1 THEN 'NACIONAL' ELSE 'INTERNACIONAL' END AS airlineNation,
                    CASE WHEN ISNULL(t.in_nacionalidad, 1) = 1 THEN 'COLOMBIA' ELSE 'EXTERIOR' END AS originCountry,
                    ISNULL((
                        SELECT SUM(ISNULL(tc.am_valor, 0))
                        FROM dbo.Fac_TaoCargos tc WITH (NOLOCK)
                        WHERE tc.Id_Fac_Tao = t.id
                    ), ISNULL(t.am_basecomisionable, 0)) AS fareAmount
                FROM dbo.fac_factura f WITH (NOLOCK)
                INNER JOIN dbo.fac_TAO t WITH (NOLOCK) ON t.id_fac_factura = f.id
                LEFT JOIN dbo.MAEVENDE v WITH (NOLOCK) ON LTRIM(RTRIM(v.IDVENDE)) = LTRIM(RTRIM(f.cd_vendedor))
                WHERE f.dt_fecha >= @fromDate
                  AND f.dt_fecha <= @toDate
                  AND (f.cd_fuente_anul IS NULL OR LTRIM(RTRIM(f.cd_fuente_anul)) = '')
                  AND ISNULL(t.bl_anulado, 0) = 0
                  AND f.numero IS NOT NULL AND LTRIM(RTRIM(f.numero)) <> ''
            `);

        for (const r of taoRes.recordset || []) {
            const cartera = carteraByInvoiceId.get(Number(r.invoiceId)) || { pendingBalance: 0, totalInvoice: 0 };
            const pending = cartera.pendingBalance;
            const totalInv = cartera.totalInvoice;
            const isQee = String(r.taoDesc || '').toUpperCase().includes('QEE');
            lines.push({
                operationKey: `ZEUS:TAO:${r.invoiceId}:${r.lineId}`,
                sourceSystem: 'ZEUS',
                sourceInvoiceId: String(r.invoiceId),
                sourceLineId: String(r.lineId),
                invoiceNumber: String(r.invoiceNumber || '').trim(),
                invoiceDate: new Date(r.invoiceDate),
                ticketOrService: r.ticketNumber || r.taoDesc || `TAO-${r.lineId}`,
                passengerName: null,
                providerName: 'TARIFA ADMINISTRATIVA',
                airlineCode: null,
                airlineNation: r.airlineNation || null,
                originCity: null,
                destinationCity: null,
                originCountry: r.originCountry || 'COLOMBIA',
                routeDescription: r.taoDesc || 'Tarifa Administrativa',
                fareClass: null,
                serviceCategory: isQee ? 'QEE' : 'TARIFA_ADMIN',
                serviceTypeName: isQee ? 'QEE' : 'Tarifa Administrativa',
                zeusConceptCode: isQee ? 'QEE' : 'TAO',
                korexProductId: null,
                sellerCode: r.sellerCode || null,
                sellerName: r.sellerName || null,
                fareAmount: Number(r.fareAmount || 0),
                totalInvoice: totalInv,
                pendingBalance: pending,
                portfolioStatus: pending <= 0.01 ? 'PAGADA' : 'EN_CARTERA'
            });
        }
    } finally {
        await zeusPool.close();
    }

    return lines;
}

/**
 * Lee ventas directamente desde las tablas de Korex cuando ComisionesFuenteOrigen = 'KOREX'.
 */
async function fetchKorexOperations(dateFrom?: string | null, dateTo?: string | null): Promise<NormalizedSaleLine[]> {
    const fromDate = dateFrom ? new Date(`${dateFrom.slice(0, 10)}T00:00:00`) : new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
    const toDate = dateTo ? new Date(`${dateTo.slice(0, 10)}T23:59:59`) : new Date();

    let invoices: any[] = [];
    let products: any[] = [];
    let sellers: any[] = [];
    let providers: any[] = [];
    let catalogProducts: any[] = [];

    if (isSQLServerMode()) {
        const pool = await getSQLServerConnection();
        try {
            const invRes = await pool.request()
                .input('fromDate', fromDate)
                .input('toDate', toDate)
                .query(`SELECT * FROM dbo.[Invoices] WHERE date >= @fromDate AND date <= @toDate AND ISNULL(state, '') <> 'ANULADA' ORDER BY date DESC`);
            invoices = invRes.recordset || [];
            if (invoices.length === 0) return [];
            const ids = invoices.map((i: any) => i.id).join(',');
            const [prodRes, itinRes, selRes, provRes, catRes] = await Promise.all([
                pool.request().query(`SELECT * FROM dbo.[InvoicesProduct] WHERE invoiceId IN (${ids})`),
                pool.request().query(`SELECT ipi.* FROM dbo.[InvoicesProductItinerary] ipi INNER JOIN dbo.[InvoicesProduct] ip ON ip.id = ipi.invoiceProductId WHERE ip.invoiceId IN (${ids})`),
                pool.request().query(`SELECT * FROM dbo.[Seller]`),
                pool.request().query(`SELECT * FROM dbo.[Provider]`),
                pool.request().query(`SELECT * FROM dbo.[Product]`)
            ]);
            const itinsByProd = new Map<number, any[]>();
            for (const it of itinRes.recordset || []) {
                const arr = itinsByProd.get(it.invoiceProductId) || [];
                arr.push(it);
                itinsByProd.set(it.invoiceProductId, arr);
            }
            products = (prodRes.recordset || []).map((p: any) => ({ ...p, itineraries: itinsByProd.get(p.id) || [] }));
            sellers = selRes.recordset || [];
            providers = provRes.recordset || [];
            catalogProducts = catRes.recordset || [];
        } finally {
            await pool.close();
        }
    } else {
        invoices = await prisma.invoices.findMany({
            where: { date: { gte: fromDate, lte: toDate }, NOT: { state: 'ANULADA' } },
            orderBy: { date: 'desc' }
        });
        if (invoices.length === 0) return [];
        const invoiceIds = invoices.map((i: any) => i.id);
        [products, sellers, providers, catalogProducts] = await Promise.all([
            prisma.invoicesProduct.findMany({ where: { invoiceId: { in: invoiceIds } }, include: { itineraries: true } }),
            prisma.seller.findMany(),
            prisma.provider.findMany(),
            prisma.product.findMany()
        ]);
    }

    const sellerMap = new Map(sellers.map((s: any) => [s.id, s]));
    const providerMap = new Map(providers.map((p: any) => [p.id, p]));
    const prodCatalogMap = new Map(catalogProducts.map((p: any) => [p.id, p]));
    const invMap = new Map(invoices.map((i: any) => [i.id, i]));

    const lines: NormalizedSaleLine[] = [];

    for (const ip of products) {
        const inv = invMap.get(ip.invoiceId);
        if (!inv) continue;

        const seller = inv.sellerId ? sellerMap.get(inv.sellerId) : undefined;
        const provider = ip.providerId ? providerMap.get(ip.providerId) : undefined;
        const catProd = prodCatalogMap.get(ip.productId);
        const firstItin = ip.itineraries && ip.itineraries[0];
        const svcType = String(ip.serviceType || catProd?.serviceType || '').toUpperCase();
        const concept = String(catProd?.billingConcept || '').toUpperCase();

        let serviceCategory: 'TIQUETE' | 'QEE' | 'PROVEEDOR' | 'TARIFA_ADMIN' = 'PROVEEDOR';
        if (svcType.includes('QEE') || concept.includes('QEE')) serviceCategory = 'QEE';
        else if (svcType.includes('TAO') || svcType.includes('ADMIN') || concept.includes('TAO')) serviceCategory = 'TARIFA_ADMIN';
        else if (ip.ticketCode || svcType.includes('TIQUETE') || svcType.includes('AEREO')) serviceCategory = 'TIQUETE';

        const isPaid = String(inv.state || '').toUpperCase() === 'PAGADA';

        lines.push({
            operationKey: `KOREX:INV:${inv.id}:${ip.id}`,
            sourceSystem: 'KOREX',
            sourceInvoiceId: String(inv.id),
            sourceLineId: String(ip.id),
            invoiceNumber: inv.zeusInvoiceNumber || inv.internalNumber,
            invoiceDate: new Date(inv.date),
            ticketOrService: ip.ticketCode || ip.descripcion || catProd?.description || `PROD-${ip.productId}`,
            passengerName: null,
            providerName: provider?.name || ip.airline || null,
            airlineCode: ip.airline || null,
            airlineNation: ip.inNationality === 1 ? 'NACIONAL' : 'INTERNACIONAL',
            originCity: firstItin?.origin || null,
            destinationCity: firstItin?.destination || ip.destination || null,
            originCountry: ip.inNationality === 1 ? 'COLOMBIA' : 'EXTERIOR',
            routeDescription: ip.itinerary || (firstItin ? `${firstItin.origin || ''} - ${firstItin.destination || ''}` : ip.destination) || null,
            fareClass: ip.class || null,
            serviceCategory,
            serviceTypeName: serviceCategory === 'TIQUETE' ? 'Tiquetes' : (ip.serviceType || catProd?.serviceType || catProd?.description || serviceCategory),
            zeusConceptCode: catProd?.billingConcept || null,
            korexProductId: ip.productId,
            sellerCode: seller?.code || null,
            sellerName: seller?.name || null,
            fareAmount: Number(ip.price || 0) * Number(ip.quantity || 1),
            totalInvoice: Number(inv.totalAmount || 0),
            pendingBalance: isPaid ? 0 : Number(inv.totalAmount || 0),
            portfolioStatus: isPaid ? 'PAGADA' : 'EN_CARTERA'
        });
    }

    return lines;
}

export async function syncAndEvaluateOperations(dateFrom?: string | null, dateTo?: string | null) {
    const config = await getCommissionSourceConfig();
    const rawLines = config.sourceOrigin === 'KOREX'
        ? await fetchKorexOperations(dateFrom, dateTo)
        : await fetchZeusOperations(dateFrom, dateTo);

    if (rawLines.length === 0) {
        return { sourceOrigin: config.sourceOrigin, portfolioPolicy: config.portfolioPolicy, synced: 0 };
    }

    const sqlMode = isSQLServerMode();
    let mssqlPool: any = null;
    let sellers: any[] = [];

    if (sqlMode) {
        mssqlPool = await getSQLServerConnection();
        const sRes = await mssqlPool.request().query(`SELECT * FROM dbo.[Seller]`);
        sellers = sRes.recordset || [];
    } else {
        sellers = await prisma.seller.findMany();
    }

    const sellerByCode = new Map(sellers.filter((s: any) => s.code).map((s: any) => [String(s.code).trim().toUpperCase(), s]));

    try {
        for (const line of rawLines) {
            const matchedSeller = line.sellerCode ? sellerByCode.get(line.sellerCode.trim().toUpperCase()) : undefined;
            const sellerId = matchedSeller?.id || null;
            const classificationId = matchedSeller?.classificationId || null;

            let existing: any = null;
            if (sqlMode) {
                const exRes = await mssqlPool.request()
                    .input('opKey', line.operationKey)
                    .query(`SELECT TOP 1 * FROM dbo.[CommissionOperation] WHERE operationKey = @opKey`);
                existing = exRes.recordset?.[0] || null;
            } else {
                existing = await prisma.commissionOperation.findUnique({ where: { operationKey: line.operationKey } });
            }

            if (existing && (existing.liquidationStatus === 'LIQUIDADA_VALOR' || existing.liquidationStatus === 'LIQUIDADA_CERO')) {
                if (
                    existing.portfolioStatus !== line.portfolioStatus ||
                    Math.abs(Number(existing.pendingBalance || 0) - line.pendingBalance) > 0.01 ||
                    Math.abs(Number(existing.totalInvoice || 0) - line.totalInvoice) > 0.01
                ) {
                    if (sqlMode) {
                        await mssqlPool.request()
                            .input('id', existing.id)
                            .input('ps', line.portfolioStatus)
                            .input('pb', line.pendingBalance)
                            .input('ti', line.totalInvoice)
                            .query(`UPDATE dbo.[CommissionOperation] SET portfolioStatus = @ps, pendingBalance = @pb, totalInvoice = @ti, updatedAt = GETDATE() WHERE id = @id`);
                    } else {
                        await prisma.commissionOperation.update({
                            where: { id: existing.id },
                            data: { portfolioStatus: line.portfolioStatus, pendingBalance: line.pendingBalance, totalInvoice: line.totalInvoice, updatedAt: new Date() }
                        });
                    }
                }
                continue;
            }

            let ruleId: number | null = null;
            let appliedPercent = 0;

            if (sqlMode) {
                const res = await mssqlPool.request()
                    .input('p_sale_date', line.invoiceDate)
                    .input('p_seller_id', sellerId)
                    .input('p_classification_id', classificationId)
                    .input('p_airline_code', line.airlineCode)
                    .input('p_airline_nationality', line.airlineNation)
                    .input('p_zeus_concept_code', line.zeusConceptCode)
                    .input('p_korex_product_id', line.korexProductId)
                    .input('p_service_category', line.serviceCategory)
                    .input('p_origin_country', line.originCountry)
                    .input('p_origin_city', line.originCity)
                    .input('p_destination_city', line.destinationCity)
                    .input('p_route_pattern', line.routeDescription)
                    .input('p_fare_class', line.fareClass)
                    .execute('dbo.spComisionResolverRegla');
                const row = res.recordset?.[0];
                if (row) {
                    ruleId = row.rule_id ?? null;
                    appliedPercent = Number(row.commission_percent || 0);
                }
            } else {
                const rows = await executePostgresQuery(
                    `SELECT * FROM public.fnComisionResolverRegla($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
                    [
                        line.invoiceDate, sellerId, classificationId, line.airlineCode, line.airlineNation,
                        line.zeusConceptCode, line.korexProductId, line.serviceCategory, line.originCountry,
                        line.originCity, line.destinationCity, line.routeDescription, line.fareClass
                    ]
                );
                const row = rows?.[0];
                if (row) {
                    ruleId = row.rule_id ?? null;
                    appliedPercent = Number(row.commission_percent || 0);
                }
            }

            const commissionAmount = Number(((line.fareAmount * appliedPercent) / 100).toFixed(2));
            const sName = matchedSeller?.name || line.sellerName;

            if (existing) {
                if (sqlMode) {
                    await mssqlPool.request()
                        .input('id', existing.id)
                        .input('sellerId', sellerId)
                        .input('sellerCode', line.sellerCode)
                        .input('sellerName', sName)
                        .input('classificationId', classificationId)
                        .input('serviceTypeName', line.serviceTypeName)
                        .input('fareAmount', line.fareAmount)
                        .input('totalInvoice', line.totalInvoice)
                        .input('pendingBalance', line.pendingBalance)
                        .input('portfolioStatus', line.portfolioStatus)
                        .input('appliedRuleId', ruleId)
                        .input('serviceCategory', line.serviceCategory)
                        .input('appliedPercent', appliedPercent)
                        .input('commissionAmount', commissionAmount)
                        .query(`
                            UPDATE dbo.[CommissionOperation]
                            SET sellerId=@sellerId, sellerCode=@sellerCode, sellerName=@sellerName, classificationId=@classificationId,
                                serviceCategory=@serviceCategory, serviceTypeName=@serviceTypeName, fareAmount=@fareAmount, totalInvoice=@totalInvoice, pendingBalance=@pendingBalance,
                                portfolioStatus=@portfolioStatus, appliedRuleId=@appliedRuleId, appliedPercent=@appliedPercent,
                                commissionAmount=@commissionAmount, calculatedAt=GETDATE(), updatedAt=GETDATE()
                            WHERE id=@id
                        `);
                } else {
                    await prisma.commissionOperation.update({
                        where: { id: existing.id },
                        data: {
                            sellerId, sellerCode: line.sellerCode, sellerName: sName, classificationId,
                            serviceCategory: line.serviceCategory, serviceTypeName: line.serviceTypeName,
                            fareAmount: line.fareAmount, totalInvoice: line.totalInvoice, pendingBalance: line.pendingBalance,
                            portfolioStatus: line.portfolioStatus, appliedRuleId: ruleId, appliedPercent,
                            commissionAmount, calculatedAt: new Date()
                        }
                    });
                }
            } else {
                if (sqlMode) {
                    await mssqlPool.request()
                        .input('operationKey', line.operationKey)
                        .input('sourceSystem', line.sourceSystem)
                        .input('sourceInvoiceId', line.sourceInvoiceId)
                        .input('sourceLineId', line.sourceLineId)
                        .input('invoiceNumber', line.invoiceNumber)
                        .input('invoiceDate', line.invoiceDate)
                        .input('ticketOrService', line.ticketOrService)
                        .input('passengerName', line.passengerName)
                        .input('providerName', line.providerName)
                        .input('airlineCode', line.airlineCode)
                        .input('airlineNation', line.airlineNation)
                        .input('originCity', line.originCity)
                        .input('destinationCity', line.destinationCity)
                        .input('originCountry', line.originCountry)
                        .input('routeDescription', line.routeDescription)
                        .input('fareClass', line.fareClass)
                        .input('serviceCategory', line.serviceCategory)
                        .input('serviceTypeName', line.serviceTypeName)
                        .input('zeusConceptCode', line.zeusConceptCode)
                        .input('korexProductId', line.korexProductId)
                        .input('sellerId', sellerId)
                        .input('sellerCode', line.sellerCode)
                        .input('sellerName', sName)
                        .input('classificationId', classificationId)
                        .input('fareAmount', line.fareAmount)
                        .input('totalInvoice', line.totalInvoice)
                        .input('pendingBalance', line.pendingBalance)
                        .input('portfolioStatus', line.portfolioStatus)
                        .input('appliedRuleId', ruleId)
                        .input('appliedPercent', appliedPercent)
                        .input('commissionAmount', commissionAmount)
                        .query(`
                            INSERT INTO dbo.[CommissionOperation] (
                                operationKey, sourceSystem, sourceInvoiceId, sourceLineId, invoiceNumber, invoiceDate,
                                ticketOrService, passengerName, providerName, airlineCode, airlineNation, originCity,
                                destinationCity, originCountry, routeDescription, fareClass, serviceCategory, serviceTypeName, zeusConceptCode,
                                korexProductId, sellerId, sellerCode, sellerName, classificationId, fareAmount, totalInvoice,
                                pendingBalance, portfolioStatus, appliedRuleId, appliedPercent, commissionAmount,
                                liquidationStatus, paymentStatus, calculatedAt, createdAt, updatedAt
                            ) VALUES (
                                @operationKey, @sourceSystem, @sourceInvoiceId, @sourceLineId, @invoiceNumber, @invoiceDate,
                                @ticketOrService, @passengerName, @providerName, @airlineCode, @airlineNation, @originCity,
                                @destinationCity, @originCountry, @routeDescription, @fareClass, @serviceCategory, @serviceTypeName, @zeusConceptCode,
                                @korexProductId, @sellerId, @sellerCode, @sellerName, @classificationId, @fareAmount, @totalInvoice,
                                @pendingBalance, @portfolioStatus, @appliedRuleId, @appliedPercent, @commissionAmount,
                                'PENDIENTE', 'NO_APLICA', GETDATE(), GETDATE(), GETDATE()
                            )
                        `);
                } else {
                    await prisma.commissionOperation.create({
                        data: {
                            operationKey: line.operationKey, sourceSystem: line.sourceSystem,
                            sourceInvoiceId: line.sourceInvoiceId, sourceLineId: line.sourceLineId,
                            invoiceNumber: line.invoiceNumber, invoiceDate: line.invoiceDate,
                            ticketOrService: line.ticketOrService, passengerName: line.passengerName,
                            providerName: line.providerName, airlineCode: line.airlineCode,
                            airlineNation: line.airlineNation, originCity: line.originCity,
                            destinationCity: line.destinationCity, originCountry: line.originCountry,
                            routeDescription: line.routeDescription, fareClass: line.fareClass,
                            serviceCategory: line.serviceCategory, serviceTypeName: line.serviceTypeName,
                            zeusConceptCode: line.zeusConceptCode,
                            korexProductId: line.korexProductId, sellerId, sellerCode: line.sellerCode,
                            sellerName: sName, classificationId, fareAmount: line.fareAmount,
                            totalInvoice: line.totalInvoice, pendingBalance: line.pendingBalance,
                            portfolioStatus: line.portfolioStatus, appliedRuleId: ruleId, appliedPercent,
                            commissionAmount, liquidationStatus: 'PENDIENTE', paymentStatus: 'NO_APLICA'
                        }
                    });
                }
            }
        }
    } finally {
        if (mssqlPool) await mssqlPool.close();
    }

    return {
        sourceOrigin: config.sourceOrigin,
        portfolioPolicy: config.portfolioPolicy,
        synced: rawLines.length
    };
}
