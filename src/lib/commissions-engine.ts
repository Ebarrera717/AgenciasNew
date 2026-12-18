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
                    UNION ALL
                    SELECT tk.id_fac_factura AS invId, SUM(ISNULL(tkc.am_valor, 0)) AS val
                    FROM dbo.Tiquetes tk WITH (NOLOCK)
                    INNER JOIN dbo.TiqueteCargos tkc WITH (NOLOCK) ON tkc.id_tiquetes = tk.id
                    WHERE tk.id_fac_factura IN (${idList}) AND ISNULL(tk.bl_anulado, 0) = 0
                    GROUP BY tk.id_fac_factura
                    UNION ALL
                    SELECT tk.id_fac_factura AS invId, SUM(ISNULL(tki.am_valor, 0)) AS val
                    FROM dbo.Tiquetes tk WITH (NOLOCK)
                    INNER JOIN dbo.TiqueteCargos tkc WITH (NOLOCK) ON tkc.id_tiquetes = tk.id
                    INNER JOIN dbo.TiqueteImpuestos tki WITH (NOLOCK) ON tki.id_TiqueteCargos = tkc.id
                    WHERE tk.id_fac_factura IN (${idList}) AND ISNULL(tk.bl_anulado, 0) = 0
                    GROUP BY tk.id_fac_factura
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
                    'COLOMBIA' AS originCountry,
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
                originCountry: 'COLOMBIA',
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

        // 3. Tiquetes aéreos desde dbo.Tiquetes + dbo.TiqueteCargos (incluye tiquetes facturados por remisión o factura directa)
        const tktRes = await zeusPool.request()
            .input('fromDate', fromDate)
            .input('toDate', toDate)
            .query(`
                SELECT
                    f.id AS invoiceId,
                    LTRIM(RTRIM(f.numero)) AS invoiceNumber,
                    f.dt_fecha AS invoiceDate,
                    LTRIM(RTRIM(ISNULL(f.cd_vendedor, ''))) AS sellerCode,
                    LTRIM(RTRIM(ISNULL(v.NOMBVENDE, ''))) AS sellerName,
                    tk.id AS lineId,
                    LTRIM(RTRIM(ISNULL(tk.cd_tiquete, ''))) AS ticketNumber,
                    LTRIM(RTRIM(CONCAT(ISNULL(tk.ds_paxname, ''), ' ', ISNULL(tk.ds_paxape, '')))) AS passengerName,
                    LTRIM(RTRIM(COALESCE(NULLIF(LTRIM(RTRIM(e.ds_Alias)), ''), NULLIF(LTRIM(RTRIM(p.RAZONCIAL)), ''), LTRIM(RTRIM(e.cd_siglas)), ''))) AS providerName,
                    LTRIM(RTRIM(COALESCE(NULLIF(LTRIM(RTRIM(e.cd_proveedor)), ''), LTRIM(RTRIM(e.cd_siglas)), ''))) AS airlineCode,
                    ISNULL(tk.in_nacionalidad, 1) AS inNacionalidad,
                    CASE WHEN ISNULL(tk.in_nacionalidad, 1) = 1 THEN 'NACIONAL' ELSE 'INTERNACIONAL' END AS airlineNation,
                    LTRIM(RTRIM(ISNULL(tk.ds_itinerario, ''))) AS routeDescription,
                    LTRIM(RTRIM(ISNULL(tk.ds_clases, ''))) AS fareClass,
                    ISNULL((
                        SELECT SUM(ISNULL(tc.am_valor, 0))
                        FROM dbo.TiqueteCargos tc WITH (NOLOCK)
                        INNER JOIN dbo.CargosDesc cd WITH (NOLOCK) ON cd.id = tc.id_cargosdesc
                        WHERE tc.id_tiquetes = tk.id
                          AND (cd.bl_representaTarifa = 1 OR LTRIM(RTRIM(cd.cd_codigo)) = 'TAR')
                    ), CASE WHEN ISNULL(tk.am_basecomisionable, 0) > 0 THEN tk.am_basecomisionable ELSE ISNULL(tk.am_tarifa, 0) END) AS fareAmount,
                    ISNULL((
                        SELECT SUM(ISNULL(tc.am_valor, 0))
                        FROM dbo.TiqueteCargos tc WITH (NOLOCK)
                        INNER JOIN dbo.CargosDesc cd WITH (NOLOCK) ON cd.id = tc.id_cargosdesc
                        WHERE tc.id_tiquetes = tk.id
                          AND (UPPER(LTRIM(RTRIM(cd.cd_codigo))) = 'QEE' OR UPPER(ISNULL(tc.ds_cargonm, '')) LIKE '%QEE%')
                    ), 0) AS qeeAmount
                FROM dbo.fac_factura f WITH (NOLOCK)
                INNER JOIN dbo.Tiquetes tk WITH (NOLOCK) ON tk.id_fac_factura = f.id
                LEFT JOIN dbo.MAEVENDE v WITH (NOLOCK) ON LTRIM(RTRIM(v.IDVENDE)) = LTRIM(RTRIM(f.cd_vendedor))
                LEFT JOIN dbo.Entidades e WITH (NOLOCK) ON e.id = COALESCE(tk.id_entvend, tk.id_entdist)
                LEFT JOIN dbo.PROVEEDORES p WITH (NOLOCK) ON LTRIM(RTRIM(p.IDPROVE)) = LTRIM(RTRIM(e.cd_proveedor))
                WHERE f.dt_fecha >= @fromDate
                  AND f.dt_fecha <= @toDate
                  AND (f.cd_fuente_anul IS NULL OR LTRIM(RTRIM(f.cd_fuente_anul)) = '')
                  AND ISNULL(tk.bl_anulado, 0) = 0
                  AND f.numero IS NOT NULL AND LTRIM(RTRIM(f.numero)) <> ''
            `);

        const colombianAirports = new Set(['BOG', 'MDE', 'CLO', 'CTG', 'BAQ', 'BGA', 'PEI', 'SMR', 'CUC', 'ADZ', 'VVC', 'MTR', 'LET', 'NVA', 'IBE', 'AXM', 'EOH', 'RCH', 'UIB', 'APO', 'EYP', 'PPN', 'PSO', 'TCO', 'VLH', 'MZL', 'SJE', 'AUC', 'PCR', 'MVP', 'PUU', 'GPI', 'TME', 'VUP']);

        for (const r of tktRes.recordset || []) {
            const cartera = carteraByInvoiceId.get(Number(r.invoiceId)) || { pendingBalance: 0, totalInvoice: 0 };
            const pending = cartera.pendingBalance;
            const totalInv = cartera.totalInvoice;
            const portfolioStatus: 'PAGADA' | 'EN_CARTERA' = pending <= 0.01 ? 'PAGADA' : 'EN_CARTERA';
            const routeStr = String(r.routeDescription || '').trim();
            const routeParts = routeStr.split(/[\/\-]/).map(s => s.trim().toUpperCase()).filter(Boolean);
            const originCity = routeParts[0] || null;
            const destinationCity = routeParts.length > 1 ? routeParts[routeParts.length - 1] : null;
            const isColombiaOrigin = Number(r.inNacionalidad) === 1 || (originCity !== null && colombianAirports.has(originCity));
            const fare = Number(r.fareAmount || 0);
            const qee = Number(r.qeeAmount || 0);

            lines.push({
                operationKey: `ZEUS:TKT:${r.invoiceId}:${r.lineId}`,
                sourceSystem: 'ZEUS',
                sourceInvoiceId: String(r.invoiceId),
                sourceLineId: String(r.lineId),
                invoiceNumber: String(r.invoiceNumber || '').trim(),
                invoiceDate: new Date(r.invoiceDate),
                ticketOrService: r.ticketNumber || `TKT-${r.lineId}`,
                passengerName: r.passengerName || null,
                providerName: r.providerName || null,
                airlineCode: r.airlineCode || null,
                airlineNation: r.airlineNation || null,
                originCity,
                destinationCity,
                originCountry: isColombiaOrigin ? 'COLOMBIA' : 'EXTERIOR',
                routeDescription: routeStr || null,
                fareClass: r.fareClass || null,
                serviceCategory: 'TIQUETE',
                serviceTypeName: 'Tiquetes',
                zeusConceptCode: Number(r.inNacionalidad) === 1 ? 'TAN' : 'TAI',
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
                    operationKey: `ZEUS:QEE_TKT:${r.invoiceId}:${r.lineId}`,
                    sourceSystem: 'ZEUS',
                    sourceInvoiceId: String(r.invoiceId),
                    sourceLineId: `QEE-TKT-${r.lineId}`,
                    invoiceNumber: String(r.invoiceNumber || '').trim(),
                    invoiceDate: new Date(r.invoiceDate),
                    ticketOrService: `QEE ${r.ticketNumber || r.lineId}`.trim(),
                    passengerName: r.passengerName || null,
                    providerName: r.providerName || null,
                    airlineCode: r.airlineCode || null,
                    airlineNation: r.airlineNation || null,
                    originCity,
                    destinationCity,
                    originCountry: isColombiaOrigin ? 'COLOMBIA' : 'EXTERIOR',
                    routeDescription: routeStr || null,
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
    const manualEditedIds = new Set<number>();

    try {
        // 1. Cargar ediciones manuales y operaciones existentes en lote (evita N queries findUnique)
        const allKeys = Array.from(new Set(rawLines.map(l => l.operationKey)));
        const existingByKey = new Map<string, any>();

        if (sqlMode) {
            const manRes = await mssqlPool.request().query(`
                SELECT DISTINCT TRY_CAST(entityId AS INT) AS opId
                FROM dbo.[CommissionAuditLog]
                WHERE entityType = 'CommissionOperation' AND operation = 'EDIT_PERCENT_MANUAL' AND TRY_CAST(entityId AS INT) IS NOT NULL
            `);
            for (const mr of manRes.recordset || []) manualEditedIds.add(Number(mr.opId));

            for (let i = 0; i < allKeys.length; i += 400) {
                const batch = allKeys.slice(i, i + 400);
                const req = mssqlPool.request();
                const params = batch.map((k, idx) => {
                    const p = `k${idx}`;
                    req.input(p, k);
                    return `@${p}`;
                });
                const exRes = await req.query(`SELECT * FROM dbo.[CommissionOperation] WHERE operationKey IN (${params.join(',')})`);
                for (const row of exRes.recordset || []) existingByKey.set(row.operationKey, row);
            }
        } else {
            const manRows = await executePostgresQuery(
                `SELECT DISTINCT CAST("entityId" AS INTEGER) AS "opId" FROM public."CommissionAuditLog" WHERE "entityType" = 'CommissionOperation' AND "operation" = 'EDIT_PERCENT_MANUAL' AND "entityId" ~ '^[0-9]+$'`,
                []
            );
            for (const mr of manRows || []) manualEditedIds.add(Number(mr.opId));

            for (let i = 0; i < allKeys.length; i += 1000) {
                const batch = allKeys.slice(i, i + 1000);
                const rows = await prisma.commissionOperation.findMany({
                    where: { operationKey: { in: batch } }
                });
                for (const row of rows) existingByKey.set(row.operationKey, row);
            }
        }

        const normalizeInvKey = (num: string | null | undefined) =>
            String(num || '').trim().replace(/^(?:[A-Za-z]+\s*)?(?:\d+\s*-\s*)?/, '').trim().toUpperCase();

        const korexQuotationCommissionByInv = new Map<string, { value: number; percent: number }>();
        if (config.sourceOrigin === 'ZEUS') {
            const quotRows: any[] = sqlMode
                ? (await mssqlPool.request().query(`
                    SELECT id, zeusInvoiceNumber, comisionFreelanceValue, comisionFreelancePercentage, valorBase
                    FROM dbo.[Quotation]
                    WHERE zeusInvoiceNumber IS NOT NULL
                      AND LTRIM(RTRIM(zeusInvoiceNumber)) <> ''
                      AND (ISNULL(comisionFreelanceValue, 0) > 0 OR ISNULL(comisionFreelancePercentage, 0) > 0)
                `)).recordset || []
                : await prisma.quotation.findMany({
                    where: {
                        zeusInvoiceNumber: { not: null },
                        OR: [
                            { comisionFreelanceValue: { gt: 0 } },
                            { comisionFreelancePercentage: { gt: 0 } }
                        ]
                    },
                    select: {
                        id: true,
                        zeusInvoiceNumber: true,
                        comisionFreelanceValue: true,
                        comisionFreelancePercentage: true,
                        valorBase: true
                    }
                });

            for (const q of quotRows) {
                const rawZeusInv = String(q.zeusInvoiceNumber || '').trim().toUpperCase();
                if (!rawZeusInv) continue;
                const pct = Number(q.comisionFreelancePercentage || 0);
                const rawVal = Number(q.comisionFreelanceValue || 0) > 0
                    ? Number(q.comisionFreelanceValue)
                    : ((pct / 100) * Number(q.valorBase || 0));
                const roundedVal = Math.round(rawVal);
                if (roundedVal <= 0) continue;

                const entry = { value: roundedVal, percent: pct };
                korexQuotationCommissionByInv.set(rawZeusInv, entry);
                const strippedKey = normalizeInvKey(rawZeusInv);
                if (strippedKey) korexQuotationCommissionByInv.set(strippedKey, entry);
            }
        }

        // 2. Deduplicar combinaciones de parámetros de regla y resolverlas en paralelo (lotes de 20)
        interface RuleEvalReq {
            cacheKey: string;
            invoiceDate: Date;
            sellerId: number | null;
            classificationId: number | null;
            airlineCode: string | null;
            airlineNation: string | null;
            zeusConceptCode: string | null;
            korexProductId: number | null;
            serviceCategory: string | null;
            originCountry: string | null;
            originCity: string | null;
            destinationCity: string | null;
            routeDescription: string | null;
            fareClass: string | null;
        }
        const uniqueRuleReqs = new Map<string, RuleEvalReq>();
        const lineMeta = rawLines.map(line => {
            const matchedSeller = line.sellerCode ? sellerByCode.get(line.sellerCode.trim().toUpperCase()) : undefined;
            const sellerId = matchedSeller?.id || null;
            const classificationId = matchedSeller?.classificationId || null;
            const existing = existingByKey.get(line.operationKey) || null;
            const isLiquidated = Boolean(existing && (existing.liquidationStatus === 'LIQUIDADA_VALOR' || existing.liquidationStatus === 'LIQUIDADA_CERO'));
            const isManualEdited = Boolean(existing && manualEditedIds.has(Number(existing.id)));

            let cacheKey = '';
            if (!isLiquidated && !isManualEdited) {
                const dateDay = line.invoiceDate instanceof Date && !isNaN(line.invoiceDate.getTime())
                    ? line.invoiceDate.toISOString().slice(0, 10)
                    : '';
                cacheKey = [
                    dateDay, sellerId ?? '', classificationId ?? '', line.airlineCode || '',
                    line.airlineNation || '', line.zeusConceptCode || '', line.korexProductId ?? '',
                    line.serviceCategory || '', line.originCountry || '', line.originCity || '',
                    line.destinationCity || '', line.routeDescription || '', line.fareClass || ''
                ].join('|');
                if (!uniqueRuleReqs.has(cacheKey)) {
                    uniqueRuleReqs.set(cacheKey, {
                        cacheKey,
                        invoiceDate: line.invoiceDate,
                        sellerId,
                        classificationId,
                        airlineCode: line.airlineCode,
                        airlineNation: line.airlineNation,
                        zeusConceptCode: line.zeusConceptCode,
                        korexProductId: line.korexProductId,
                        serviceCategory: line.serviceCategory,
                        originCountry: line.originCountry,
                        originCity: line.originCity,
                        destinationCity: line.destinationCity,
                        routeDescription: line.routeDescription,
                        fareClass: line.fareClass
                    });
                }
            }
            return { line, matchedSeller, sellerId, classificationId, existing, isLiquidated, isManualEdited, cacheKey };
        });

        const ruleResultByKey = new Map<string, { ruleId: number | null; appliedPercent: number }>();
        const evalList = Array.from(uniqueRuleReqs.values());
        const RULE_CHUNK = 20;
        for (let i = 0; i < evalList.length; i += RULE_CHUNK) {
            const chunk = evalList.slice(i, i + RULE_CHUNK);
            await Promise.all(chunk.map(async (item) => {
                let ruleId: number | null = null;
                let appliedPercent = 0;
                if (sqlMode) {
                    const res = await mssqlPool.request()
                        .input('p_sale_date', item.invoiceDate)
                        .input('p_seller_id', item.sellerId)
                        .input('p_classification_id', item.classificationId)
                        .input('p_airline_code', item.airlineCode)
                        .input('p_airline_nationality', item.airlineNation)
                        .input('p_zeus_concept_code', item.zeusConceptCode)
                        .input('p_korex_product_id', item.korexProductId)
                        .input('p_service_category', item.serviceCategory)
                        .input('p_origin_country', item.originCountry)
                        .input('p_origin_city', item.originCity)
                        .input('p_destination_city', item.destinationCity)
                        .input('p_route_pattern', item.routeDescription)
                        .input('p_fare_class', item.fareClass)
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
                            item.invoiceDate, item.sellerId, item.classificationId, item.airlineCode, item.airlineNation,
                            item.zeusConceptCode, item.korexProductId, item.serviceCategory, item.originCountry,
                            item.originCity, item.destinationCity, item.routeDescription, item.fareClass
                        ]
                    );
                    const row = rows?.[0];
                    if (row) {
                        ruleId = row.rule_id ?? null;
                        appliedPercent = Number(row.commission_percent || 0);
                    }
                }
                ruleResultByKey.set(item.cacheKey, { ruleId, appliedPercent });
            }));
        }

        // 3. Clasificar cambios: solo actualizar si cambió algo, e insertar nuevos en lote
        const korexTargetOpByInvoice = new Map<string, { targetOpKey: string | null; value: number; percent: number }>();
        if (config.sourceOrigin === 'ZEUS' && korexQuotationCommissionByInv.size > 0) {
            const groupedByInv = new Map<string, typeof lineMeta>();
            for (const m of lineMeta) {
                if (m.line.sourceSystem !== 'ZEUS') continue;
                const rawInv = String(m.line.invoiceNumber || '').trim().toUpperCase();
                const strippedInv = normalizeInvKey(rawInv);
                const match = korexQuotationCommissionByInv.get(rawInv) || korexQuotationCommissionByInv.get(strippedInv);
                if (!match) continue;
                const invKey = strippedInv || rawInv;
                const arr = groupedByInv.get(invKey) || [];
                arr.push(m);
                groupedByInv.set(invKey, arr);
            }

            for (const [invKey, group] of groupedByInv.entries()) {
                const rawInv = String(group[0].line.invoiceNumber || '').trim().toUpperCase();
                const match = korexQuotationCommissionByInv.get(rawInv) || korexQuotationCommissionByInv.get(invKey);
                if (!match) continue;

                const hasProtectedCommission = group.some(
                    g => (g.isLiquidated || g.isManualEdited) && Number(g.existing?.commissionAmount || 0) > 0
                );
                if (hasProtectedCommission) {
                    korexTargetOpByInvoice.set(invKey, { targetOpKey: null, ...match });
                    continue;
                }

                const candidates = group.filter(g => !g.isLiquidated && !g.isManualEdited);
                let best = candidates[0] || null;
                for (const c of candidates) {
                    if (best && Number(c.line.fareAmount || 0) > Number(best.line.fareAmount || 0)) {
                        best = c;
                    }
                }
                korexTargetOpByInvoice.set(invKey, {
                    targetOpKey: best ? best.line.operationKey : null,
                    ...match
                });
            }
        }

        const toUpdateLiquidated: { id: number; portfolioStatus: string; pendingBalance: number; totalInvoice: number }[] = [];
        const toUpdatePending: any[] = [];
        const toInsert: any[] = [];

        for (const m of lineMeta) {
            const { line, matchedSeller, sellerId, classificationId, existing, isLiquidated, isManualEdited, cacheKey } = m;

            if (isLiquidated && existing) {
                if (
                    existing.portfolioStatus !== line.portfolioStatus ||
                    Math.abs(Number(existing.pendingBalance || 0) - line.pendingBalance) > 0.01 ||
                    Math.abs(Number(existing.totalInvoice || 0) - line.totalInvoice) > 0.01
                ) {
                    toUpdateLiquidated.push({
                        id: Number(existing.id),
                        portfolioStatus: line.portfolioStatus,
                        pendingBalance: line.pendingBalance,
                        totalInvoice: line.totalInvoice
                    });
                }
                continue;
            }

            const resolved = cacheKey ? (ruleResultByKey.get(cacheKey) || { ruleId: null, appliedPercent: 0 }) : { ruleId: null, appliedPercent: 0 };
            let effectivePercent = isManualEdited && existing ? Number(existing.appliedPercent || 0) : resolved.appliedPercent;
            const effectiveRuleId = isManualEdited && existing ? (existing.appliedRuleId ?? null) : resolved.ruleId;
            let commissionAmount = Number(((line.fareAmount * effectivePercent) / 100).toFixed(2));

            if (!isManualEdited && line.sourceSystem === 'ZEUS') {
                const invKey = normalizeInvKey(line.invoiceNumber) || String(line.invoiceNumber || '').trim().toUpperCase();
                const korexAssign = korexTargetOpByInvoice.get(invKey);
                if (korexAssign && korexAssign.targetOpKey) {
                    if (line.operationKey === korexAssign.targetOpKey) {
                        effectivePercent = korexAssign.percent > 0 ? korexAssign.percent : effectivePercent;
                        commissionAmount = korexAssign.value;
                    } else {
                        effectivePercent = 0;
                        commissionAmount = 0;
                    }
                }
            }

            const sName = matchedSeller?.name || line.sellerName;

            if (existing) {
                const changed =
                    (existing.sellerId ?? null) !== sellerId ||
                    (existing.classificationId ?? null) !== classificationId ||
                    (existing.airlineCode || null) !== (line.airlineCode || null) ||
                    (existing.zeusConceptCode || null) !== (line.zeusConceptCode || null) ||
                    (existing.originCountry || null) !== (line.originCountry || null) ||
                    (existing.routeDescription || null) !== (line.routeDescription || null) ||
                    (existing.serviceCategory || null) !== (line.serviceCategory || null) ||
                    (existing.ticketOrService || null) !== (line.ticketOrService || null) ||
                    (existing.passengerName || null) !== (line.passengerName || null) ||
                    (existing.providerName || null) !== (line.providerName || null) ||
                    existing.portfolioStatus !== line.portfolioStatus ||
                    (existing.appliedRuleId ?? null) !== effectiveRuleId ||
                    Math.abs(Number(existing.fareAmount || 0) - line.fareAmount) > 0.01 ||
                    Math.abs(Number(existing.totalInvoice || 0) - line.totalInvoice) > 0.01 ||
                    Math.abs(Number(existing.pendingBalance || 0) - line.pendingBalance) > 0.01 ||
                    Math.abs(Number(existing.appliedPercent || 0) - effectivePercent) > 0.0001 ||
                    Math.abs(Number(existing.commissionAmount || 0) - commissionAmount) > 0.01;

                if (changed) {
                    toUpdatePending.push({
                        id: Number(existing.id),
                        line,
                        sellerId,
                        sName,
                        classificationId,
                        effectiveRuleId,
                        effectivePercent,
                        commissionAmount
                    });
                }
            } else {
                toInsert.push({
                    operationKey: line.operationKey,
                    sourceSystem: line.sourceSystem,
                    sourceInvoiceId: line.sourceInvoiceId,
                    sourceLineId: line.sourceLineId,
                    invoiceNumber: line.invoiceNumber,
                    invoiceDate: line.invoiceDate,
                    ticketOrService: line.ticketOrService,
                    passengerName: line.passengerName,
                    providerName: line.providerName,
                    airlineCode: line.airlineCode,
                    airlineNation: line.airlineNation,
                    originCity: line.originCity,
                    destinationCity: line.destinationCity,
                    originCountry: line.originCountry,
                    routeDescription: line.routeDescription,
                    fareClass: line.fareClass,
                    serviceCategory: line.serviceCategory,
                    serviceTypeName: line.serviceTypeName,
                    zeusConceptCode: line.zeusConceptCode,
                    korexProductId: line.korexProductId,
                    sellerId,
                    sellerCode: line.sellerCode,
                    sellerName: sName,
                    classificationId,
                    fareAmount: line.fareAmount,
                    totalInvoice: line.totalInvoice,
                    pendingBalance: line.pendingBalance,
                    portfolioStatus: line.portfolioStatus,
                    appliedRuleId: effectiveRuleId,
                    appliedPercent: effectivePercent,
                    commissionAmount,
                    liquidationStatus: 'PENDIENTE',
                    paymentStatus: 'NO_APLICA'
                });
            }
        }

        const WRITE_CHUNK = 20;
        for (let i = 0; i < toUpdateLiquidated.length; i += WRITE_CHUNK) {
            const chunk = toUpdateLiquidated.slice(i, i + WRITE_CHUNK);
            await Promise.all(chunk.map(item =>
                sqlMode
                    ? mssqlPool.request()
                        .input('id', item.id)
                        .input('ps', item.portfolioStatus)
                        .input('pb', item.pendingBalance)
                        .input('ti', item.totalInvoice)
                        .query(`UPDATE dbo.[CommissionOperation] SET portfolioStatus = @ps, pendingBalance = @pb, totalInvoice = @ti, updatedAt = GETDATE() WHERE id = @id`)
                    : prisma.commissionOperation.update({
                        where: { id: item.id },
                        data: { portfolioStatus: item.portfolioStatus, pendingBalance: item.pendingBalance, totalInvoice: item.totalInvoice, updatedAt: new Date() }
                    })
            ));
        }

        for (let i = 0; i < toUpdatePending.length; i += WRITE_CHUNK) {
            const chunk = toUpdatePending.slice(i, i + WRITE_CHUNK);
            await Promise.all(chunk.map(({ id, line, sellerId, sName, classificationId, effectiveRuleId, effectivePercent, commissionAmount }) =>
                sqlMode
                    ? mssqlPool.request()
                        .input('id', id)
                        .input('sellerId', sellerId)
                        .input('sellerCode', line.sellerCode)
                        .input('sellerName', sName)
                        .input('classificationId', classificationId)
                        .input('ticketOrService', line.ticketOrService)
                        .input('passengerName', line.passengerName)
                        .input('providerName', line.providerName)
                        .input('airlineCode', line.airlineCode)
                        .input('originCity', line.originCity)
                        .input('destinationCity', line.destinationCity)
                        .input('routeDescription', line.routeDescription)
                        .input('fareClass', line.fareClass)
                        .input('serviceTypeName', line.serviceTypeName)
                        .input('zeusConceptCode', line.zeusConceptCode)
                        .input('originCountry', line.originCountry)
                        .input('airlineNation', line.airlineNation)
                        .input('fareAmount', line.fareAmount)
                        .input('totalInvoice', line.totalInvoice)
                        .input('pendingBalance', line.pendingBalance)
                        .input('portfolioStatus', line.portfolioStatus)
                        .input('appliedRuleId', effectiveRuleId)
                        .input('serviceCategory', line.serviceCategory)
                        .input('appliedPercent', effectivePercent)
                        .input('commissionAmount', commissionAmount)
                        .query(`
                            UPDATE dbo.[CommissionOperation]
                            SET sellerId=@sellerId, sellerCode=@sellerCode, sellerName=@sellerName, classificationId=@classificationId,
                                ticketOrService=@ticketOrService, passengerName=@passengerName, providerName=@providerName,
                                airlineCode=@airlineCode, originCity=@originCity, destinationCity=@destinationCity,
                                routeDescription=@routeDescription, fareClass=@fareClass,
                                serviceCategory=@serviceCategory, serviceTypeName=@serviceTypeName, zeusConceptCode=@zeusConceptCode,
                                originCountry=@originCountry, airlineNation=@airlineNation,
                                fareAmount=@fareAmount, totalInvoice=@totalInvoice, pendingBalance=@pendingBalance,
                                portfolioStatus=@portfolioStatus, appliedRuleId=@appliedRuleId, appliedPercent=@appliedPercent,
                                commissionAmount=@commissionAmount, calculatedAt=GETDATE(), updatedAt=GETDATE()
                            WHERE id=@id
                        `)
                    : prisma.commissionOperation.update({
                        where: { id },
                        data: {
                            sellerId, sellerCode: line.sellerCode, sellerName: sName, classificationId,
                            ticketOrService: line.ticketOrService, passengerName: line.passengerName, providerName: line.providerName,
                            airlineCode: line.airlineCode, originCity: line.originCity, destinationCity: line.destinationCity,
                            routeDescription: line.routeDescription, fareClass: line.fareClass,
                            serviceCategory: line.serviceCategory, serviceTypeName: line.serviceTypeName,
                            zeusConceptCode: line.zeusConceptCode, originCountry: line.originCountry, airlineNation: line.airlineNation,
                            fareAmount: line.fareAmount, totalInvoice: line.totalInvoice, pendingBalance: line.pendingBalance,
                            portfolioStatus: line.portfolioStatus, appliedRuleId: effectiveRuleId, appliedPercent: effectivePercent,
                            commissionAmount, calculatedAt: new Date()
                        }
                    })
            ));
        }

        if (toInsert.length > 0) {
            if (!sqlMode) {
                for (let i = 0; i < toInsert.length; i += 200) {
                    const chunk = toInsert.slice(i, i + 200);
                    await prisma.commissionOperation.createMany({ data: chunk, skipDuplicates: true });
                }
            } else {
                for (let i = 0; i < toInsert.length; i += WRITE_CHUNK) {
                    const chunk = toInsert.slice(i, i + WRITE_CHUNK);
                    await Promise.all(chunk.map(row =>
                        mssqlPool.request()
                            .input('operationKey', row.operationKey)
                            .input('sourceSystem', row.sourceSystem)
                            .input('sourceInvoiceId', row.sourceInvoiceId)
                            .input('sourceLineId', row.sourceLineId)
                            .input('invoiceNumber', row.invoiceNumber)
                            .input('invoiceDate', row.invoiceDate)
                            .input('ticketOrService', row.ticketOrService)
                            .input('passengerName', row.passengerName)
                            .input('providerName', row.providerName)
                            .input('airlineCode', row.airlineCode)
                            .input('airlineNation', row.airlineNation)
                            .input('originCity', row.originCity)
                            .input('destinationCity', row.destinationCity)
                            .input('originCountry', row.originCountry)
                            .input('routeDescription', row.routeDescription)
                            .input('fareClass', row.fareClass)
                            .input('serviceCategory', row.serviceCategory)
                            .input('serviceTypeName', row.serviceTypeName)
                            .input('zeusConceptCode', row.zeusConceptCode)
                            .input('korexProductId', row.korexProductId)
                            .input('sellerId', row.sellerId)
                            .input('sellerCode', row.sellerCode)
                            .input('sellerName', row.sellerName)
                            .input('classificationId', row.classificationId)
                            .input('fareAmount', row.fareAmount)
                            .input('totalInvoice', row.totalInvoice)
                            .input('pendingBalance', row.pendingBalance)
                            .input('portfolioStatus', row.portfolioStatus)
                            .input('appliedRuleId', row.appliedRuleId)
                            .input('appliedPercent', row.appliedPercent)
                            .input('commissionAmount', row.commissionAmount)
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
                            `)
                    ));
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

/**
 * Re-evalúa las operaciones en estado PENDIENTE contra las reglas de comisión vigentes
 * (respetando ediciones manuales registradas en CommissionAuditLog), para que en pantalla
 * siempre se muestre el % y el valor de comisión calculados antes de liquidar.
 */
export async function reevaluatePendingOperations(filters?: {
    dateFrom?: string | null;
    dateTo?: string | null;
    sellerId?: string | number | null;
    classificationId?: string | number | null;
}): Promise<number> {
    const sqlMode = isSQLServerMode();
    let updatedCount = 0;

    if (sqlMode) {
        const pool = await getSQLServerConnection();
        try {
            const req = pool.request();
            let where = `WHERE liquidationStatus = 'PENDIENTE'`;
            if (filters?.dateFrom) {
                req.input('dateFrom', new Date(`${String(filters.dateFrom).slice(0, 10)}T00:00:00`));
                where += ` AND invoiceDate >= @dateFrom`;
            }
            if (filters?.dateTo) {
                req.input('dateTo', new Date(`${String(filters.dateTo).slice(0, 10)}T23:59:59`));
                where += ` AND invoiceDate <= @dateTo`;
            }
            if (filters?.sellerId) {
                req.input('sellerId', Number(filters.sellerId));
                where += ` AND sellerId = @sellerId`;
            }
            if (filters?.classificationId) {
                req.input('classificationId', Number(filters.classificationId));
                where += ` AND classificationId = @classificationId`;
            }

            const [opsRes, manRes] = await Promise.all([
                req.query(`SELECT * FROM dbo.[CommissionOperation] ${where}`),
                pool.request().query(`
                    SELECT DISTINCT TRY_CAST(entityId AS INT) AS opId
                    FROM dbo.[CommissionAuditLog]
                    WHERE entityType = 'CommissionOperation' AND operation = 'EDIT_PERCENT_MANUAL' AND TRY_CAST(entityId AS INT) IS NOT NULL
                `)
            ]);

            const manualEditedIds = new Set<number>((manRes.recordset || []).map((r: any) => Number(r.opId)));
            const pendingOps = (opsRes.recordset || []).filter((op: any) => !manualEditedIds.has(Number(op.id)));
            const CHUNK_SIZE = 15;
            for (let i = 0; i < pendingOps.length; i += CHUNK_SIZE) {
                const chunk = pendingOps.slice(i, i + CHUNK_SIZE);
                const results = await Promise.all(chunk.map(async (op: any) => {
                    const effectiveOriginCountry =
                        op.serviceCategory === 'TARIFA_ADMIN' && String(op.zeusConceptCode || '').toUpperCase() === 'TAO'
                            ? 'COLOMBIA'
                            : (op.originCountry || null);

                    const res = await pool.request()
                        .input('p_sale_date', op.invoiceDate)
                        .input('p_seller_id', op.sellerId ?? null)
                        .input('p_classification_id', op.classificationId ?? null)
                        .input('p_airline_code', op.airlineCode || null)
                        .input('p_airline_nationality', op.airlineNation || null)
                        .input('p_zeus_concept_code', op.zeusConceptCode || null)
                        .input('p_korex_product_id', op.korexProductId ?? null)
                        .input('p_service_category', op.serviceCategory || null)
                        .input('p_origin_country', effectiveOriginCountry)
                        .input('p_origin_city', op.originCity || null)
                        .input('p_destination_city', op.destinationCity || null)
                        .input('p_route_pattern', op.routeDescription || null)
                        .input('p_fare_class', op.fareClass || null)
                        .execute('dbo.spComisionResolverRegla');

                    const row = res.recordset?.[0];
                    const newRuleId = row?.rule_id ?? null;
                    const newPercent = Number(row?.commission_percent || 0);
                    const newAmount = Number(((Number(op.fareAmount || 0) * newPercent) / 100).toFixed(2));

                    if (
                        (op.appliedRuleId ?? null) !== newRuleId ||
                        Math.abs(Number(op.appliedPercent || 0) - newPercent) > 0.0001 ||
                        Math.abs(Number(op.commissionAmount || 0) - newAmount) > 0.01 ||
                        (op.originCountry || null) !== effectiveOriginCountry
                    ) {
                        await pool.request()
                            .input('id', op.id)
                            .input('ruleId', newRuleId)
                            .input('pct', newPercent)
                            .input('amt', newAmount)
                            .input('originCountry', effectiveOriginCountry)
                            .query(`
                                UPDATE dbo.[CommissionOperation]
                                SET appliedRuleId = @ruleId,
                                    appliedPercent = @pct,
                                    commissionAmount = @amt,
                                    originCountry = @originCountry,
                                    calculatedAt = GETDATE(),
                                    updatedAt = GETDATE()
                                WHERE id = @id
                            `);
                        return 1;
                    }
                    return 0;
                }));
                updatedCount += results.reduce((acc: number, v: number) => acc + v, 0);
            }
        } finally {
            await pool.close();
        }
    } else {
        const where: any = { liquidationStatus: 'PENDIENTE' };
        if (filters?.dateFrom || filters?.dateTo) {
            where.invoiceDate = {};
            if (filters.dateFrom) where.invoiceDate.gte = new Date(`${String(filters.dateFrom).slice(0, 10)}T00:00:00`);
            if (filters.dateTo) where.invoiceDate.lte = new Date(`${String(filters.dateTo).slice(0, 10)}T23:59:59`);
        }
        if (filters?.sellerId) where.sellerId = Number(filters.sellerId);
        if (filters?.classificationId) where.classificationId = Number(filters.classificationId);

        const [ops, manRows] = await Promise.all([
            prisma.commissionOperation.findMany({ where }),
            executePostgresQuery(
                `SELECT DISTINCT CAST("entityId" AS INTEGER) AS "opId" FROM public."CommissionAuditLog" WHERE "entityType" = 'CommissionOperation' AND "operation" = 'EDIT_PERCENT_MANUAL' AND "entityId" ~ '^[0-9]+$'`,
                []
            )
        ]);

        const manualEditedIds = new Set<number>((manRows || []).map((r: any) => Number(r.opId)));
        for (const op of ops) {
            if (manualEditedIds.has(Number(op.id))) continue;

            const effectiveOriginCountry =
                op.serviceCategory === 'TARIFA_ADMIN' && String(op.zeusConceptCode || '').toUpperCase() === 'TAO'
                    ? 'COLOMBIA'
                    : (op.originCountry || null);

            const rows = await executePostgresQuery(
                `SELECT * FROM public.fnComisionResolverRegla($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
                [
                    op.invoiceDate, op.sellerId ?? null, op.classificationId ?? null, op.airlineCode || null,
                    op.airlineNation || null, op.zeusConceptCode || null, op.korexProductId ?? null,
                    op.serviceCategory || null, effectiveOriginCountry, op.originCity || null,
                    op.destinationCity || null, op.routeDescription || null, op.fareClass || null
                ]
            );
            const row = rows?.[0];
            const newRuleId = row?.rule_id ?? null;
            const newPercent = Number(row?.commission_percent || 0);
            const newAmount = Number(((Number(op.fareAmount || 0) * newPercent) / 100).toFixed(2));

            if (
                (op.appliedRuleId ?? null) !== newRuleId ||
                Math.abs(Number(op.appliedPercent || 0) - newPercent) > 0.0001 ||
                Math.abs(Number(op.commissionAmount || 0) - newAmount) > 0.01 ||
                (op.originCountry || null) !== effectiveOriginCountry
            ) {
                await prisma.commissionOperation.update({
                    where: { id: op.id },
                    data: {
                        appliedRuleId: newRuleId,
                        appliedPercent: newPercent,
                        commissionAmount: newAmount,
                        originCountry: effectiveOriginCountry,
                        calculatedAt: new Date()
                    }
                });
                updatedCount++;
            }
        }
    }

    return updatedCount;
}

