import { NextRequest, NextResponse } from 'next/server'
import { registerLog } from '@/lib/logger'
import { executeSQLServerProcedure } from '@/lib/sqlserver'
import { executePostgresQuery } from '@/lib/postgres'
import { generateTraceCode, recordTraceEvent } from '@/lib/traceability'
import { getNextTransactionConsecutive } from '@/lib/consecutives'

export const dynamic = 'force-dynamic'

function normalizeDateString(val: any): string {
    if (!val) return '';
    let str = val.toString().trim();
    if (!str) return '';
    if (str.includes('/')) str = str.replace(/\//g, '-');
    if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
        return str.substring(0, 10);
    }
    const d = new Date(val);
    if (!isNaN(d.getTime())) {
        return d.toISOString().split('T')[0];
    }
    return str;
}

function getExcelPrestadoraCode(row: any): string {
    if (!row || typeof row !== 'object') return '';
    const explicit = row.Prestadora_Codigo || row.Prestadora_Cod || row.Prestadora_Co || row.Prestadora ||
                     row.Hotel_Codigo || row.Hotel_id || row.Hotel ||
                     row['Prestadora_Codigo'] || row['Prestadora Codigo'] || row['Prestadora_Cod'] ||
                     row['Prestadora_Co'] || row['Prestadora'] || row['Hotel_Codigo'] || row['Hotel Codigo'] ||
                     row['Hotel_id'] || row['Hotel'];
    if (explicit !== undefined && explicit !== null && explicit !== '') {
        return explicit.toString().trim();
    }
    for (const key of Object.keys(row)) {
        if (/^prestadora/i.test(key.trim()) || /^hotel/i.test(key.trim())) {
            const val = row[key];
            if (val !== undefined && val !== null && val.toString().trim() !== '') {
                return val.toString().trim();
            }
        }
    }
    return '';
}

export function parseExcelPassengers(row: any): { name: string; firstName: string; lastName: string; document: string; prefix: string; age: number | null }[] {
    if (!row || typeof row !== 'object') return [];
    const directFirstName = (row.Pasajero_Nombres || row.Pasajero_Nombre || row.passengerFirstName || row['Pasajero Nombres'] || '').toString().trim();
    const directLastName = (row.Pasajero_Apellidos || row.Pasajero_Apellido || row.passengerLastName || row['Pasajero Apellidos'] || '').toString().trim();
    const directDoc = (row.Pasajero_Documento || row.passengerDocument || row['Pasajero Documento'] || '').toString().trim();
    const directPrefix = (row.Pasajero_Prefijo || row.Prefijo || row.passengerPrefix || '').toString().trim().substring(0, 10);
    const directAgeRaw = (row.Pasajero_Edad || row.Edad || row.passengerAge || '').toString().trim();
    const directAgeParsed = directAgeRaw !== '' && !isNaN(parseInt(directAgeRaw, 10)) ? parseInt(directAgeRaw, 10) : null;

    const paxStr = (row.Pasajeros || row.Pasajero || row.Pax || '').toString().trim();
    const result: { name: string; firstName: string; lastName: string; document: string; prefix: string; age: number | null }[] = [];

    if (paxStr) {
        const items = paxStr.split('|');
        for (const it of items) {
            const itemTrim = it.trim();
            if (!itemTrim) continue;
            const parts = itemTrim.split(':').map((p: string) => p.trim());
            let fn = '';
            let ln = '';
            let doc = '';
            let full = '';
            let prefix = '';
            let age: number | null = null;

            if (parts.length >= 3) {
                fn = parts[0];
                ln = parts[1];
                doc = parts[2] || '';
                full = `${fn} ${ln}`.trim();
                if (parts.length >= 4 && parts[3]) {
                    prefix = parts[3].substring(0, 10);
                }
                if (parts.length >= 5 && parts[4] !== '') {
                    const parsedAge = parseInt(parts[4], 10);
                    if (!isNaN(parsedAge) && parsedAge >= 0) age = parsedAge;
                }
            } else if (parts.length === 2) {
                full = parts[0];
                doc = parts[1];
                const spc = full.indexOf(' ');
                if (spc > 0) {
                    fn = full.substring(0, spc).trim();
                    ln = full.substring(spc + 1).trim();
                } else {
                    fn = full;
                    ln = '';
                }
            } else {
                full = parts[0];
                const spc = full.indexOf(' ');
                if (spc > 0) {
                    fn = full.substring(0, spc).trim();
                    ln = full.substring(spc + 1).trim();
                } else {
                    fn = full;
                    ln = '';
                }
            }
            result.push({ name: full, firstName: fn, lastName: ln, document: doc, prefix, age });
        }
    }

    if (result.length === 0 && (directFirstName || directLastName)) {
        const full = `${directFirstName} ${directLastName}`.trim();
        result.push({ name: full, firstName: directFirstName, lastName: directLastName, document: directDoc, prefix: directPrefix, age: directAgeParsed });
    } else if (result.length > 0) {
        if (directFirstName && directLastName && !result[0].firstName && !result[0].lastName) {
            result[0].firstName = directFirstName;
            result[0].lastName = directLastName;
        }
        if (directPrefix && !result[0].prefix) {
            result[0].prefix = directPrefix;
        }
        if (directAgeParsed !== null && result[0].age === null) {
            result[0].age = directAgeParsed;
        }
    }

    return result;
}

export function buildExcelPassengersString(row: any): string {
    const parsed = parseExcelPassengers(row);
    if (parsed.length === 0) return '';
    return parsed.map(p => `${p.firstName}:${p.lastName}:${p.document}:${p.prefix || ''}:${p.age !== null ? p.age : ''}`).join('|');
}

export async function POST(req: NextRequest) {
    const startTime = Date.now();
    const traceCode = generateTraceCode();
    const { requireActingUserId, MissingActingUserError } = await import('@/lib/acting-user');
    let actingUserId: number;
    try {
        actingUserId = await requireActingUserId(req);
    } catch (err: any) {
        if (err instanceof MissingActingUserError) {
            return NextResponse.json({ message: err.message }, { status: err.statusCode });
        }
        throw err;
    }

    try {
        const rows = await req.json()
        if (!Array.isArray(rows) || rows.length === 0) {
            await recordTraceEvent({
                code: traceCode,
                userId: actingUserId,
                origin: 'EXCEL',
                module: 'Cotizaciones',
                screen: 'Importación Excel',
                action: 'IMPORTAR_EXCEL_COTIZACIONES',
                process: 'Validación de Archivo',
                eventType: 'ERROR',
                stepName: 'Archivo Vacío',
                endpoint: '/api/quotations/import',
                durationMs: Date.now() - startTime,
                status: 'ERROR',
                functionalMessage: 'El archivo Excel está vacío o no es válido'
            });
            return NextResponse.json({ message: 'El archivo está vacío o no es válido' }, { status: 400 })
        }

        await recordTraceEvent({
            code: traceCode,
            userId: actingUserId,
            origin: 'EXCEL',
            module: 'Cotizaciones',
            screen: 'Importación Excel',
            action: 'IMPORTAR_EXCEL_COTIZACIONES',
            process: 'Procesamiento de Filas Excel',
            eventType: 'INICIO_PROCESO',
            stepName: `Recepción de ${rows.length} filas Excel`,
            endpoint: '/api/quotations/import',
            inputData: { rowCount: rows.length, sampleRow: rows[0] },
            status: 'IN_PROGRESS'
        });

        // MOTOR ACTIVO = UNA ÚNICA INFRAESTRUCTURA (Skill: motor-engine-isolation)
        const { isSQLServerMode, getSQLServerConnection } = await import('@/lib/sqlserver');
        if (isSQLServerMode()) {
            console.log('[IMPORT_QUOTATIONS_SQLSERVER] Motor Activo: SQL Server. Procesando importación 100% nativa en SQL Server (Korex_pruebas)...');
            const mssql = (await import('mssql')).default;
            const pool = await getSQLServerConnection();
            
            const grouped = new Map<string, any[]>();
            for (const r of rows) {
                const key = (r.Grupo_Cotizacion || '1').toString();
                if (!grouped.has(key)) grouped.set(key, []);
                grouped.get(key)!.push(r);
            }

            const createdIds: number[] = [];
            const createdConsecutives: string[] = [];

            const transaction = new mssql.Transaction(pool);
            await transaction.begin();
            let isTxActive = true;

            try {
                for (const [groupKey, items] of grouped.entries()) {
                    const first = items[0];
                    
                    // 1. Resolver Cliente
                    const clientDoc = (first.Cliente_Documento || '').toString().trim();
                    let clientId = 1;
                    if (clientDoc) {
                        const clientRes = await new mssql.Request(transaction)
                            .input('doc', mssql.VarChar, clientDoc)
                            .query(`SELECT TOP 1 id FROM dbo.[Client] WHERE document = @doc`);
                        if (clientRes.recordset && clientRes.recordset.length > 0) {
                            clientId = clientRes.recordset[0].id;
                        } else {
                            const newClientRes = await new mssql.Request(transaction)
                                .input('name', mssql.VarChar, first.Cliente_Nombre || `Cliente ${clientDoc}`)
                                .input('doc', mssql.VarChar, clientDoc)
                                .query(`INSERT INTO dbo.[Client] (name, document) OUTPUT INSERTED.id VALUES (@name, @doc)`);
                            if (newClientRes.recordset && newClientRes.recordset.length > 0) {
                                clientId = newClientRes.recordset[0].id;
                            }
                        }
                    }

                    // 2. Resolver Sucursal, Implante, Vendedor, Tiqueteador
                    let branchId = 1;
                    if (first.Sucursal_Codigo) {
                        const bRes = await new mssql.Request(transaction).input('code', mssql.VarChar, first.Sucursal_Codigo.toString().trim()).query(`SELECT TOP 1 id FROM dbo.[Branch] WHERE code = @code`);
                        if (bRes.recordset && bRes.recordset.length > 0) branchId = bRes.recordset[0].id;
                    }
                    let implantId: number | null = null;
                    if (first.Implant_Codigo) {
                        const iRes = await new mssql.Request(transaction).input('code', mssql.VarChar, first.Implant_Codigo.toString().trim()).query(`SELECT TOP 1 id FROM dbo.[Implant] WHERE code = @code`);
                        if (iRes.recordset && iRes.recordset.length > 0) implantId = iRes.recordset[0].id;
                    }
                    let sellerId: number | null = null;
                    const rawSellerCode = first.Vendedor_Codigo ? first.Vendedor_Codigo.toString().trim() : '';
                    if (rawSellerCode) {
                        const sRes = await new mssql.Request(transaction).input('code', mssql.VarChar, rawSellerCode).query(`SELECT TOP 1 id FROM dbo.[Seller] WHERE code = @code`);
                        if (sRes.recordset && sRes.recordset.length > 0) sellerId = sRes.recordset[0].id;
                    }

                    // Validación del parámetro ValidarVendedorAsociadoClienteCotizaciones
                    const paramRes = await new mssql.Request(transaction).query(
                        `SELECT TOP 1 [value] FROM dbo.[SystemParameter] WHERE [code] = N'ValidarVendedorAsociadoClienteCotizaciones'`
                    );
                    const validateSellerParam = (paramRes.recordset?.[0]?.value || '0').toString().trim().toUpperCase();
                    if (['1', 'TRUE', 'T', 'SI'].includes(validateSellerParam)) {
                        const cSellerRes = await new mssql.Request(transaction)
                            .input('cId', mssql.Int, clientId)
                            .query(`SELECT [sellerId] FROM dbo.[Client] WHERE [id] = @cId`);
                        const clientSellerId: number | null = cSellerRes.recordset?.[0]?.sellerId ?? null;
                        if (clientSellerId !== null) {
                            if (rawSellerCode && (sellerId === null || sellerId !== clientSellerId)) {
                                throw new Error(`ERROR en GRUPO ${groupKey}: El parámetro ValidarVendedorAsociadoClienteCotizaciones está activo. El vendedor indicado no corresponde al vendedor asociado al cliente.`);
                            }
                            sellerId = clientSellerId;
                        } else {
                            if (rawSellerCode) {
                                throw new Error(`ERROR en GRUPO ${groupKey}: El parámetro ValidarVendedorAsociadoClienteCotizaciones está activo. El cliente no tiene vendedor asociado, por lo que no se permite asignar un vendedor manualmente.`);
                            }
                            sellerId = null;
                        }
                    }

                    let ticketPrinterId: number | null = null;
                    if (first.Tiqueteador_Codigo) {
                        const tRes = await new mssql.Request(transaction).input('code', mssql.VarChar, first.Tiqueteador_Codigo.toString().trim()).query(`SELECT TOP 1 id FROM dbo.[TicketPrinter] WHERE code = @code`);
                        if (tRes.recordset && tRes.recordset.length > 0) ticketPrinterId = tRes.recordset[0].id;
                    }

                    // Validar variables adicionales obligatorias del cliente para cotizaciones en SQL Server
                    const clientObjRes = await new mssql.Request(transaction)
                        .input('cId', mssql.Int, clientId)
                        .query(`SELECT mandatoryVariables FROM dbo.[Client] WHERE id = @cId`);
                    if (clientObjRes.recordset && clientObjRes.recordset.length > 0) {
                        let mvRaw = clientObjRes.recordset[0].mandatoryVariables;
                        if (typeof mvRaw === 'string') {
                            try { mvRaw = JSON.parse(mvRaw); } catch (e) {}
                        }
                        let reqVarIds: number[] = [];
                        if (Array.isArray(mvRaw)) {
                            reqVarIds = mvRaw;
                        } else if (mvRaw && typeof mvRaw === 'object') {
                            reqVarIds = Array.isArray(mvRaw.quotation) ? mvRaw.quotation : (Array.isArray(mvRaw.quotations) ? mvRaw.quotations : []);
                        }

                        if (reqVarIds.length > 0) {
                            for (const itm of items) {
                                const varStr = (itm.Variables_Adicionales || itm.Variables_Codigos_Y_Valores || itm.Variables_Cotizacion || itm.Variables || '').toString();
                                for (const reqId of reqVarIds) {
                                    const varMasterRes = await new mssql.Request(transaction)
                                        .input('vId', mssql.Int, reqId)
                                        .query(`SELECT id, code, name FROM dbo.[MasterVariable] WHERE id = @vId`);
                                    const vMaster = varMasterRes.recordset?.[0];
                                    const vCode = vMaster?.code?.toLowerCase();
                                    const vName = vMaster?.name || `Variable #${reqId}`;

                                    const hasVar = varStr.split('|').some((part: string) => {
                                        const [c, val] = part.split(':');
                                        return (c?.trim().toLowerCase() === vCode || c?.trim() === reqId.toString()) && val?.trim();
                                    });

                                    if (!hasVar) {
                                        throw new Error(`ERROR en GRUPO ${groupKey}: El cliente requiere completar la variable adicional "${vName}" en el producto "${itm.Producto_Codigo || 'Ítem'}".`);
                                    }
                                }
                            }
                        }
                    }

                    const consecInfo = await getNextTransactionConsecutive('QUOTATION', branchId, implantId);
                    let internalNum = first.Consecutivo 
                        ? (first.Serie ? `${first.Serie}-${first.Consecutivo}` : first.Consecutivo)
                        : (consecInfo.prefix ? consecInfo.formattedConsecutive : null);
                    const globalCargos = parseFloat(first.Cargos_A_Cotizacion || '0');
                    const currency = first.Moneda || 'COP';
                    const exchangeRate = parseFloat(first.Tasa_Cambio || '1');
                    const commissionPct = parseFloat(first.Comision_Global_Pct || '0');
                    const observations = (first.Observaciones || first.Observacion || first.Observations || first.Notas || '').toString().trim() || null;

                    const firstPaxList = parseExcelPassengers(first);
                    const headerPaxFirstName = firstPaxList[0]?.firstName || null;
                    const headerPaxLastName = firstPaxList[0]?.lastName || null;
                    const headerPax = firstPaxList[0]?.name || null;

                    // Insert Quotation Header
                    const qRes = await new mssql.Request(transaction)
                        .input('internalNumber', mssql.VarChar, internalNum || 'TEMP')
                        .input('clientId', mssql.Int, clientId)
                        .input('currency', mssql.VarChar, currency)
                        .input('exchangeRate', mssql.Float, exchangeRate)
                        .input('branchId', mssql.Int, branchId)
                        .input('implantId', mssql.Int, implantId)
                        .input('sellerId', mssql.Int, sellerId)
                        .input('ticketPrinterId', mssql.Int, ticketPrinterId)
                        .input('commissionPercentage', mssql.Float, commissionPct)
                        .input('chargesAndTaxes', mssql.Float, globalCargos)
                        .input('totalAmount', mssql.Float, 0)
                        .input('userId', mssql.Int, actingUserId)
                        .input('observations', mssql.NVarChar, observations)
                        .input('passenger', mssql.NVarChar, headerPax)
                        .input('passengerFirstName', mssql.NVarChar, headerPaxFirstName)
                        .input('passengerLastName', mssql.NVarChar, headerPaxLastName)
                        .query(`
                            INSERT INTO dbo.[Quotation] (
                                internalNumber, clientId, currency, exchangeRate, branchId, implantId, sellerId,
                                ticketPrinterId, commissionPercentage, chargesAndTaxes, totalAmount, userId, observations,
                                passenger, passengerFirstName, passengerLastName
                            ) OUTPUT INSERTED.id VALUES (
                                @internalNumber, @clientId, @currency, @exchangeRate, @branchId, @implantId, @sellerId,
                                @ticketPrinterId, @commissionPercentage, @chargesAndTaxes, @totalAmount, @userId, @observations,
                                @passenger, @passengerFirstName, @passengerLastName
                            )
                        `);

                    const quotationId = qRes.recordset[0].id;
                    if (!internalNum) {
                        internalNum = String(quotationId);
                        await new mssql.Request(transaction)
                            .input('id', mssql.Int, quotationId)
                            .input('internalNumber', mssql.VarChar, internalNum)
                            .query(`UPDATE dbo.[Quotation] SET internalNumber = @internalNumber WHERE id = @id`);
                    }
                    let quotationTotalSum = globalCargos;

                    // Insert Items
                    for (const it of items) {
                        let productId = 1;
                        if (it.Producto_Codigo) {
                            const pRes = await new mssql.Request(transaction).input('code', mssql.VarChar, it.Producto_Codigo.toString().trim()).query(`SELECT TOP 1 id FROM dbo.[Product] WHERE code = @code`);
                            if (pRes.recordset && pRes.recordset.length > 0) productId = pRes.recordset[0].id;
                        }
                        let providerId: number | null = null;
                        if (it.Proveedor_Codigo) {
                            const prCode = it.Proveedor_Codigo.toString().trim();
                            const prRes = await new mssql.Request(transaction).input('code', mssql.VarChar, prCode).query(`SELECT TOP 1 id FROM dbo.[Provider] WHERE UPPER(code) = UPPER(@code) OR UPPER(name) LIKE '%' + UPPER(@code) + '%'`);
                            if (prRes.recordset && prRes.recordset.length > 0) providerId = prRes.recordset[0].id;
                        }

                        let prestadoraId: number | null = null;
                        const prestCode = getExcelPrestadoraCode(it);
                        if (prestCode) {
                            const prestRes = await new mssql.Request(transaction)
                                .input('code', mssql.VarChar, prestCode)
                                .query(`SELECT TOP 1 id FROM dbo.[Prestadora] WHERE UPPER(code) = UPPER(@code) OR UPPER(name) = UPPER(@code) OR UPPER(name) LIKE '%' + UPPER(@code) + '%'`);
                            if (prestRes.recordset && prestRes.recordset.length > 0) {
                                prestadoraId = prestRes.recordset[0].id;
                            }
                        }

                        const rawPrice = it.Precio_Unitario ?? it['Precio Unitario'] ?? it.Precio ?? '0';
                        let itemPrice = parseFloat(rawPrice || '0');
                        const quantity = parseInt(it.Cantidad || '1', 10);
                        const cost = parseFloat(it.Costo || '0');
                        const checkIn = normalizeDateString(it.CheckIn || it['Check-In'] || '');
                        const checkOut = normalizeDateString(it.CheckOut || it['Check-Out'] || '');
                        const sellerComm = parseFloat(it.Comision_Vendedor_Producto || '0');
                        const ticketPrinterComm = parseFloat(it.Comision_Tiqueteador_Producto || '0');
                        const inNationality = parseInt(it.Nacionalidad || '1', 10);

                        let nights: number | null = null;
                        if (checkIn && checkOut) {
                            const diffTime = Math.abs(new Date(checkOut).getTime() - new Date(checkIn).getTime());
                            nights = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                        } else if (it.Noches) {
                            nights = parseInt(it.Noches || '1', 10);
                        }

                        const itPaxList = parseExcelPassengers(it);
                        const itPaxFirstName = itPaxList[0]?.firstName || headerPaxFirstName;
                        const itPaxLastName = itPaxList[0]?.lastName || headerPaxLastName;
                        const itPax = itPaxList[0]?.name || headerPax;

                        const qpRes = await new mssql.Request(transaction)
                            .input('quotationId', mssql.Int, quotationId)
                            .input('productId', mssql.Int, productId)
                            .input('quantity', mssql.Int, quantity)
                            .input('price', mssql.Float, itemPrice)
                            .input('cost', mssql.Float, cost)
                            .input('providerId', mssql.Int, providerId)
                            .input('prestadoraId', mssql.Int, prestadoraId)
                            .input('checkInDate', mssql.VarChar, checkIn || null)
                            .input('checkOutDate', mssql.VarChar, checkOut || null)
                            .input('nights', mssql.Int, nights)
                            .input('paxAdults', mssql.Int, parseInt(it.Pax_Adultos || '1', 10))
                            .input('paxChildren', mssql.Int, parseInt(it.Pax_Ninos || '0', 10))
                            .input('serviceType', mssql.VarChar, it.Tipo_Servicio || null)
                            .input('destination', mssql.VarChar, it.Destino || null)
                            .input('reservationCode', mssql.VarChar, it.Reserva || null)
                            .input('sellerCommission', mssql.Float, sellerComm)
                            .input('ticketPrinterCommission', mssql.Float, ticketPrinterComm)
                            .input('inNationality', mssql.Int, inNationality)
                            .input('servicios', mssql.VarChar, it.Servicios || null)
                            .input('descripcion', mssql.VarChar, it.Descripcion || null)
                            .input('passenger', mssql.NVarChar, itPax)
                            .input('passengerFirstName', mssql.NVarChar, itPaxFirstName)
                            .input('passengerLastName', mssql.NVarChar, itPaxLastName)
                            .input('providerDueDate', mssql.VarChar, normalizeDateString(it.Fecha_Vencimiento_Proveedor || it.Fecha_Vencimiento || it.Vencimiento_Proveedor || it.providerDueDate || '') || null)
                            .input('providerInvoice', mssql.VarChar, (it.Factura_Proveedor || it.Factura || it.Factura_Prov || it.providerInvoice || '').toString().trim() || null)
                            .query(`
                                INSERT INTO dbo.[QuotationProduct] (
                                    quotationId, productId, quantity, price, cost, providerId, prestadoraId,
                                    checkInDate, checkOutDate, nights, paxAdults, paxChildren,
                                    serviceType, destination, reservationCode, sellerCommission, ticketPrinterCommission,
                                    inNationality, servicios, descripcion, passenger, passengerFirstName, passengerLastName, providerDueDate, providerInvoice
                                ) OUTPUT INSERTED.id VALUES (
                                    @quotationId, @productId, @quantity, @price, @cost, @providerId, @prestadoraId,
                                    TRY_CAST(@checkInDate AS DATETIME2), TRY_CAST(@checkOutDate AS DATETIME2), @nights, @paxAdults, @paxChildren,
                                    @serviceType, @destination, @reservationCode, @sellerCommission, @ticketPrinterCommission,
                                    @inNationality, @servicios, @descripcion, @passenger, @passengerFirstName, @passengerLastName, TRY_CAST(@providerDueDate AS DATETIME2), @providerInvoice
                                )
                            `);

                        const qpId = qpRes.recordset[0].id;
                        for (const p of itPaxList) {
                            await new mssql.Request(transaction)
                                .input('quotationProductId', mssql.Int, qpId)
                                .input('name', mssql.VarChar, p.name)
                                .input('firstName', mssql.VarChar, p.firstName)
                                .input('lastName', mssql.VarChar, p.lastName)
                                .input('document', mssql.VarChar, p.document)
                                .query(`INSERT INTO dbo.[QuotationProductPassenger] (quotationProductId, name, firstName, lastName, document) VALUES (@quotationProductId, @name, @firstName, @lastName, @document)`);
                        }

                        quotationTotalSum += (itemPrice * quantity);
                    }

                    // Update Total
                    await new mssql.Request(transaction).input('id', mssql.Int, quotationId).input('total', mssql.Float, quotationTotalSum).query(`UPDATE dbo.[Quotation] SET totalAmount = @total WHERE id = @id`);

                    createdIds.push(quotationId);
                    createdConsecutives.push(internalNum);
                }

                await transaction.commit();
                isTxActive = false;
            } catch (txErr: any) {
                if (isTxActive) {
                    try { await transaction.rollback(); } catch (_) {}
                    isTxActive = false;
                }
                await pool.close();
                throw txErr;
            }

            await pool.close();

            const createdConsecutiveStr = createdConsecutives.join(', ');
            const dbMessage = `SUCCESS: ${createdIds.length} cotizaciones importadas nativamente en SQL Server (Korex_pruebas). [${createdConsecutiveStr}]`;

            await recordTraceEvent({
                code: traceCode,
                userId: actingUserId,
                origin: 'EXCEL',
                module: 'Cotizaciones',
                screen: 'Importación Excel SQL Server',
                action: 'IMPORTAR_EXCEL_COTIZACIONES_SQLSERVER',
                process: 'Fin Importación SQL Server Nativo',
                eventType: 'FIN_PROCESO',
                stepName: 'Importación Excel Completada en SQL Server',
                endpoint: '/api/quotations/import',
                durationMs: Date.now() - startTime,
                status: 'SUCCESS',
                outputData: { detail: dbMessage, importedCount: grouped.size, createdIds, createdConsecutives },
                functionalMessage: dbMessage
            });

            // Exportación opcional a Zeus ERP solo si la regla de parámetro automático está explícitamente habilitada (value === '1')
            let autoExportResult = null;
            if (createdIds.length > 0) {
                try {
                    const { autoExportQuotationToZeusERP } = await import('@/lib/zeus-auto-export');
                    autoExportResult = await autoExportQuotationToZeusERP(createdIds, actingUserId);
                } catch (expErr: any) {
                    console.warn('[AUTO_EXPORT] Auto-export to Zeus ERP warning on SQL Server import:', expErr?.message);
                }
            }

            return NextResponse.json({
                message: 'Importación finalizada',
                detail: dbMessage,
                importedCount: grouped.size,
                createdIds,
                createdConsecutives,
                autoExportResult
            });
        }

        // 1. Convertir el array de objetos a un string delimitado (Texto Plano)
        const textData = rows.map((row: any) => {
            const cols = [
                row.Grupo_Cotizacion || '',
                row.Cliente_Documento || '',
                row.Sucursal_Codigo || '',
                row.Implant_Codigo || '',
                row.Vendedor_Codigo || '',
                row.Tiqueteador_Codigo || '',
                row.Moneda || '',
                row.Tasa_Cambio || '',
                row.Comision_Global_Pct || '',
                row.Cargos_A_Cotizacion || '',
                row.Producto_Codigo || '',
                '', // Proveedor_Nombre
                row.Proveedor_Codigo || '',
                getExcelPrestadoraCode(row),
                row.Impuestos_Nombres_Y_Valores || '',
                row.Variables_Codigos_Y_Valores || '',
                buildExcelPassengersString(row),
                row.Precio_Unitario || '',
                row.Cantidad || '',
                row.CheckIn || '',
                row.CheckOut || '',
                row.Pax_Adultos || '',
                row.Pax_Ninos || '',
                row.Destino || '',
                row.Tipo_Servicio || '',
                row.Reserva || '',
                row.Comision_Vendedor_Producto || '',
                row.Comision_Tiqueteador_Producto || '',
                row.Combo_Codigos || '',
                row.Nacionalidad || '1',
                row.Cargo_Principal || '',
                row.Costo || '',
                normalizeDateString(row.Fecha_Vencimiento_Proveedor || row.Fecha_Vencimiento || row.Vencimiento_Proveedor || row.providerDueDate || ''),
                (row.Factura_Proveedor || row.Factura || row.Factura_Prov || row.providerInvoice || '').toString().trim()
            ];
            // Limpieza profunda: evitar que caracteres especiales rompan el formato caret (^)
            return cols.map(c => (c !== undefined && c !== null ? c.toString().replace(/\^/g, ' ') : '')).join('^');
        }).join('\n');

        // 2. Ejecutar el Stored Procedure enviando el TEXTO
        const result: any[] = await executePostgresQuery(
            `CALL public."spImportQuotation"($1, $2, $3)`,
            [textData, actingUserId, '']
        );

        // Extraer mensaje
        const rowData = result && result.length > 0 ? result[0] : null;
        let dbMessage = (rowData?.p_mensaje_resultado || rowData?.mensaje_resultado || (rowData ? Object.values(rowData)[0] : '')) as string;
        
        console.log('[Import API] SP Result:', dbMessage);

        if (dbMessage.startsWith('ERROR')) {
            throw new Error(dbMessage);
        }

        // 3. Extraer IDs de las cotizaciones creadas
        const idMatch = dbMessage.match(/(?:ID_LIST)?\[([^\]]+)\]/);
        const createdIdsStr = idMatch ? idMatch[1] : '';
        const createdIds = createdIdsStr ? createdIdsStr.split(',').map((id: string) => parseInt(id.trim())).filter(id => !isNaN(id)) : [];

        let createdConsecutives: string[] = [];
        if (createdIds.length > 0) {
            try {
                const fetched: any[] = await executePostgresQuery(
                    `SELECT id, "internalNumber" FROM public."Quotation" WHERE id = ANY($1::int[])`,
                    [createdIds]
                );
                const mapIdToConsec = new Map(fetched.map(f => [f.id, f.internalNumber || f.id.toString()]));
                createdConsecutives = createdIds.map(id => mapIdToConsec.get(id) || id.toString());
                const createdConsecutiveStr = createdConsecutives.join(', ');
                dbMessage = dbMessage.replace(/\[[^\]]+\]/, `[${createdConsecutiveStr}]`);

                // Sincronizar observaciones por grupo en PostgreSQL
                const distinctGroups: string[] = [];
                const groupObsMap = new Map<string, string>();
                for (const r of rows) {
                    const gKey = (r.Grupo_Cotizacion || '1').toString();
                    if (!groupObsMap.has(gKey)) {
                        distinctGroups.push(gKey);
                        const obs = (r.Observaciones || r.Observacion || r.Observations || r.Notas || '').toString().trim();
                        groupObsMap.set(gKey, obs);
                    }
                }
                for (let i = 0; i < createdIds.length; i++) {
                    const cId = createdIds[i];
                    const gKey = distinctGroups[i];
                    const obs = gKey ? groupObsMap.get(gKey) : null;
                    if (obs) {
                        try {
                            await executePostgresQuery(
                                `UPDATE public."Quotation" SET "observations" = $1 WHERE id = $2`,
                                [obs, cId]
                            );
                        } catch (err) {
                            console.warn(`[IMPORT API] Could not update observations for Quotation #${cId}:`, err);
                        }
                    }
                }
            } catch (e) {
                console.warn('[IMPORT API] Could not fetch internalNumbers or update observations for created quotations:', e);
            }
        }

        // 4. Auditoría de la importación
        await registerLog(
            actingUserId,
            'QUOTATION',
            'IMPORT',
            `Importación masiva mediante SP. Filas: ${rows.length}. IDs creados: ${createdIdsStr}`,
            { rowCount: rows.length, dbMessage, createdIds }
        );

        // Exportación opcional a Zeus ERP solo si la regla de parámetro automático está explícitamente habilitada (value === '1')
        let autoExportResult = null;
        if (createdIds.length > 0) {
            try {
                const { autoExportQuotationToZeusERP } = await import('@/lib/zeus-auto-export');
                autoExportResult = await autoExportQuotationToZeusERP(createdIds, actingUserId);
            } catch (expErr: any) {
                console.warn('[AUTO_EXPORT] Auto-export to Zeus ERP warning on Postgres import:', expErr?.message);
            }
        }

        await recordTraceEvent({
            code: traceCode,
            userId: actingUserId,
            origin: 'EXCEL',
            module: 'Cotizaciones',
            screen: 'Importación Excel',
            action: 'IMPORTAR_EXCEL_COTIZACIONES',
            process: 'Fin Importación Excel',
            eventType: 'FIN_PROCESO',
            stepName: 'Importación Excel Completada',
            endpoint: '/api/quotations/import',
            durationMs: Date.now() - startTime,
            status: 'SUCCESS',
            outputData: { detail: dbMessage, importedCount: rows.length, createdIds, autoExportResult },
            functionalMessage: dbMessage
        });

        return NextResponse.json({ 
            message: 'Importación finalizada',
            detail: dbMessage,
            importedCount: rows.length,
            createdIds,
            autoExport: autoExportResult
        })
    } catch (error: any) {
        console.error('Import error (via SP TEXT):', error);

        await recordTraceEvent({
            code: traceCode,
            userId: actingUserId,
            origin: 'EXCEL',
            module: 'Cotizaciones',
            screen: 'Importación Excel',
            action: 'IMPORTAR_EXCEL_COTIZACIONES',
            process: 'Excepción Capturada',
            eventType: 'EXCEPCION',
            stepName: 'Fallo al Procesar Excel',
            endpoint: '/api/quotations/import',
            durationMs: Date.now() - startTime,
            status: 'ERROR',
            functionalMessage: error.message,
            techMessage: error.toString(),
            stackTrace: error.stack
        });
        
        // Registrar error catastrófico en auditoría
        await registerLog(actingUserId, 'QUOTATION', 'IMPORT_CRITICAL_ERROR', error.message, { stack: error.stack });

        return NextResponse.json({ 
            message: `Error durante la importación: ${error.message}`, 
            error: error.message,
            detail: error.toString()
        }, { status: 500 })
    }
}
