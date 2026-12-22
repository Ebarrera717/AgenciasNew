"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.digest = exports.PostingError = void 0;
exports.mapping = mapping;
exports.settings = settings;
exports.buildVoucher = buildVoucher;
exports.destination = destination;
exports.requestBody = requestBody;
exports.transmit = transmit;
exports.queryCatalog = queryCatalog;
exports.planAccounts = planAccounts;
const node_crypto_1 = require("node:crypto");
class PostingError extends Error {
}
exports.PostingError = PostingError;
const trim = (s) => String(s ?? '').trim();
const digest = (value) => (0, node_crypto_1.createHash)('sha256').update(JSON.stringify(value)).digest('hex');
exports.digest = digest;
function mapping(input) {
    const m = { account: trim(input?.account), thirdParty: trim(input?.thirdParty), center: trim(input?.center) };
    if (m.account.length > 30 || m.thirdParty.length > 50 || m.center.length > 50)
        throw new PostingError('Revise la longitud de cuenta, tercero y centro de costo.');
    return m;
}
function settings(input) {
    const { mode, company, document, center, receivable, sales, charges } = input || {};
    if (!['off', 'review', 'auto'].includes(mode))
        throw new PostingError('Modalidad inválida.');
    if (mode !== 'off' &&
        (!Number.isSafeInteger(Number(company)) ||
            Number(company) <= 0 ||
            !trim(document) ||
            trim(document).length > 20))
        throw new PostingError('Indique la empresa destino y un tipo de comprobante de hasta 20 caracteres.');
    const rules = {};
    for (const [key, val] of Object.entries(input.rules || {})) {
        if (!/^(product|tax):[a-z0-9_.-]+$/i.test(key))
            throw new PostingError('Revise los códigos de productos e impuestos.');
        const rule = mapping(val);
        const treatment = val?.treatment;
        if (treatment !== undefined) {
            if (!key.startsWith('product:') || !['own', 'intermediary'].includes(treatment))
                throw new PostingError('Tratamiento contable inválido para ' + key);
            if (!rule.account)
                throw new PostingError('Seleccione una cuenta para ' + key);
            rule.treatment = treatment;
        }
        rules[key] = rule;
    }
    return {
        mode,
        company: Number(company) || 0,
        document: trim(document),
        center: trim(center),
        receivable: trim(receivable),
        sales: trim(sales),
        charges: trim(charges),
        rules,
        requireProductRule: input.requireProductRule === true,
    };
}
const cents = (n) => Math.round(n * 100);
function buildVoucher(source, cfg, invoice, products, taxes, corrections = {}) {
    const lines = [], errors = [];
    const amount = cents(Number(invoice.totalAmount));
    if (invoice.currency !== 'COP')
        errors.push('La plantilla inicial admite COP. Se requiere una regla de conversión para esta moneda.');
    if (!Number.isSafeInteger(amount) || amount <= 0)
        errors.push('El total debe ser positivo.');
    if (invoice.zeusInvoiceNumber)
        errors.push('La factura ya tiene un documento en Zeus.');
    if (/ANUL|CANCEL|VOID|REVERS/i.test(invoice.state || ''))
        errors.push('La factura ya no está vigente.');
    if (!products.length)
        errors.push('Factura sin productos.');
    function add(key, label, value, account, rule, debit = false) {
        if (!Number.isSafeInteger(value) || value <= 0) {
            errors.push('Importe no válido en ' + label);
            return;
        }
        const defaultCenter = trim(invoice.implantCostCenter) || trim(invoice.branchCostCenter) || cfg.center;
        const m = corrections[key] || {
            account: rule?.account || account,
            thirdParty: rule?.thirdParty || (rule?.treatment === 'intermediary' ? '' : trim(invoice.document)),
            center: rule?.center || defaultCenter,
        };
        if (!m.account || m.account.length > 30)
            errors.push('Revise la cuenta de ' + label);
        if (!m.thirdParty || m.thirdParty.length > 50)
            errors.push('Revise el tercero de ' + label);
        if (m.center.length > 50)
            errors.push('Revise el centro de costo de ' + label);
        lines.push({ key, label, ...m, debit: debit ? value / 100 : 0, credit: debit ? 0 : value / 100 });
    }
    add('client', 'Cartera del cliente', amount, trim(invoice.clientAccountingAccount) || cfg.receivable, undefined, true);
    for (const p of products) {
        const code = p.code || String(p.productId);
        const explicitRule = cfg.rules['product:' + code];
        const prodTreatmentRaw = trim(p.accountingTreatment).toUpperCase();
        const prodTreatment = prodTreatmentRaw === 'INTERMEDIARY' ? 'intermediary'
            : prodTreatmentRaw === 'OWN' ? 'own'
                : undefined;
        const prodAccount = prodTreatment === 'intermediary'
            ? trim(p.thirdPartyAccount) || trim(p.incomeAccount)
            : prodTreatmentRaw === 'MIXED'
                ? trim(p.incomeAccount) || trim(p.thirdPartyAccount)
                : trim(p.incomeAccount);
        const rule = explicitRule || (prodTreatment || prodAccount
            ? { account: prodAccount, thirdParty: '', center: '', ...(prodTreatment ? { treatment: prodTreatment } : {}) }
            : undefined);
        const concept = rule?.treatment === 'intermediary' ? 'Valor para terceros'
            : rule?.treatment === 'own' ? 'Ingreso propio'
                : prodTreatmentRaw === 'MIXED' ? 'Operación mixta' : 'Producto';
        const label = concept + ' ' + code + ' · ' + (p.description || '') + (p.ticketCode ? ' · ' + p.ticketCode : '');
        if (cfg.requireProductRule && !rule?.treatment && prodTreatmentRaw !== 'MIXED')
            errors.push('Clasifique ' + label + ' en el maestro de productos o en la plantilla y vuelva a aplicarla.');
        add('p' + p.id, label, cents(p.price * p.quantity), cfg.requireProductRule || rule?.treatment ? '' : cfg.sales, rule);
    }
    for (const t of taxes) {
        if (t.isMain || t.chargeAndTaxId === t.mainTaxId || Number(t.explicitAmount) === 0)
            continue;
        const code = t.code || String(t.chargeAndTaxId);
        add('t' + t.id, 'Impuesto ' + code + ' · ' + (t.name || ''), cents(Number(t.explicitAmount)), '', cfg.rules['tax:' + code]);
    }
    if (Number(invoice.chargesAndTaxes))
        add('charges', 'Otros cargos', cents(Number(invoice.chargesAndTaxes)), cfg.charges);
    if (lines.reduce((sum, l) => sum + cents(l.credit), 0) !== amount)
        errors.push('El crédito no coincide con el total. Revise las tarifas y los impuestos de la factura.');
    return {
        reference: 'AG-' + (0, exports.digest)([source, cfg.company, invoice.id, 'SALE']).slice(0, 32),
        date: new Date(invoice.date).toISOString().slice(0, 10),
        number: invoice.internalNumber,
        company: cfg.company,
        document: cfg.document,
        amount: amount / 100,
        lines,
        errors,
    };
}
function destination(source) {
    if (process.env.KOREX_ACCOUNTING_SOURCE !== source)
        throw new PostingError('El origen contable configurado no coincide con ' + source + '.');
    let base;
    try {
        base = new URL(process.env.KOREX_ACCOUNTING_URL || '');
    }
    catch {
        throw new PostingError('Falta la dirección del servicio contable.');
    }
    if (base.username ||
        base.password ||
        base.search ||
        base.hash ||
        !(base.protocol === 'https:' ||
            (base.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(base.hostname))))
        throw new PostingError('Utilice HTTPS para el servicio contable.');
    const secret = process.env.KOREX_WEBHOOK_SECRET;
    const userId = Number(process.env.KOREX_ACCOUNTING_USER_ID);
    if (!secret || !Number.isSafeInteger(userId) || userId <= 0)
        throw new PostingError('Falta el secreto de integración o el usuario contable.');
    const url = base.href.replace(/\/$/, '') + '/api/interfaces/external/agency';
    return { source, url, userId, secret, binding: (0, exports.digest)([source, url, userId]) };
}
function requestBody(v, userId) {
    return {
        companyId: v.company,
        endpointCode: 'AGENCIASNEW',
        eventType: 'INVOICE',
        userId,
        autoPost: true,
        entries: [
            {
                externalId: v.reference,
                documentTypeCode: v.document,
                entryDate: v.date,
                concept: 'Factura ' + v.number + ' · ' + v.reference,
                lines: v.lines.map((l) => ({
                    accountCode: l.account,
                    thirdPartyDoc: l.thirdParty,
                    costCenterCode: l.center,
                    debit: l.debit,
                    credit: l.credit,
                    description: l.label.slice(0, 255),
                    documentReference: v.number,
                })),
            },
        ],
    };
}
async function transmit(v, dest, lookup = false) {
    if (v.errors.length)
        throw new PostingError('Corrija los errores antes de enviar.');
    const data = JSON.stringify({
        ...requestBody(v, dest.userId),
        version: 1,
        source: dest.source,
        eventType: lookup ? 'INVOICE_STATUS' : 'INVOICE',
    });
    const signature = (0, node_crypto_1.createHmac)('sha256', dest.secret).update(data).digest('hex');
    const unknown = {
        phase: 'UNKNOWN',
        note: 'Sin resultado verificable. Consulte la referencia en Contabilidad antes de continuar.',
    };
    try {
        const response = await fetch(dest.url, {
            method: 'POST',
            body: data,
            headers: {
                'Content-Type': 'application/json',
                'x-korex-signature': signature,
                'Idempotency-Key': v.reference,
            },
            signal: AbortSignal.timeout(10000),
            redirect: 'error',
            cache: 'no-store',
        });
        const result = await response.json();
        if (response.status === 401 || response.status === 403)
            return { phase: 'ERROR', note: 'Autenticación rechazada. Revise las credenciales del servicio.' };
        if (!response.ok || result.totalRows !== 1)
            return unknown;
        if (result.success === false && result.successRows === 0 && result.failedRows === 1) {
            return {
                phase: 'ERROR',
                note: String(result.errors?.[0]?.error || 'Comprobante rechazado por Contabilidad.').slice(0, 450),
                receipt: { txCode: trim(result.txCode) },
            };
        }
        if (result.success !== true || result.successRows !== 1 || result.failedRows !== 0)
            return unknown;
        const a = result.receipt;
        if (a?.status === 'POSTED' &&
            a.externalId === v.reference &&
            a.companyId === v.company &&
            a.documentTypeCode === v.document &&
            trim(a.id) &&
            trim(a.number) &&
            Number(a.totalDebit) === v.amount &&
            Number(a.totalCredit) === v.amount)
            return {
                phase: 'POSTED',
                note: 'Contabilizado en KOREX · ' + trim(a.number),
                receipt: {
                    status: a.status,
                    postedAt: trim(a.postedAt),
                    id: trim(a.id),
                    number: trim(a.number),
                    txCode: trim(result.txCode),
                },
            };
        if (a?.externalId === v.reference && a.companyId === v.company && a.status === 'NOT_FOUND')
            return { ...unknown, note: 'Referencia no encontrada en KOREX. Verifique antes de habilitar el reenvío.' };
        if (a)
            return { ...unknown, note: 'Estado en destino sin confirmar. Revise la referencia y los importes.' };
        return {
            phase: 'RECEIVED',
            note: 'Lote aceptado. Verifique el número y el estado del comprobante en Contabilidad.',
            receipt: { txCode: trim(result.txCode) },
        };
    }
    catch {
        return unknown;
    }
}
const events = {
    account: 'ACCOUNT_LIST',
    thirdParty: 'THIRD_PARTY_LIST',
    center: 'COST_CENTER_LIST',
    document: 'DOCUMENT_TYPE_LIST',
};
async function queryCatalog(dest, companyId, filter, kind) {
    if (!Object.prototype.hasOwnProperty.call(events, kind))
        throw new PostingError('Catálogo inválido.');
    const eventType = events[kind];
    if (!Number.isSafeInteger(companyId) || companyId <= 0)
        throw new PostingError('Indique el ID de empresa destino antes de consultar el catálogo.');
    const data = JSON.stringify({
        version: 1,
        endpointCode: 'AGENCIASNEW',
        eventType,
        companyId,
        userId: dest.userId,
        source: dest.source,
        search: filter.search,
        after: filter.after,
        codes: filter.codes,
    });
    const signature = (0, node_crypto_1.createHmac)('sha256', dest.secret).update(data).digest('hex');
    try {
        const response = await fetch(dest.url, {
            method: 'POST',
            body: data,
            headers: { 'Content-Type': 'application/json', 'x-korex-signature': signature },
            signal: AbortSignal.timeout(10000),
            redirect: 'error',
            cache: 'no-store',
        });
        if (response.status === 401 || response.status === 403)
            throw new PostingError('KOREX rechazó la consulta. Revise la empresa y los datos de integración.');
        const result = await response.json();
        const items = kind === 'account' ? result.accounts : result.items;
        if (!response.ok ||
            !result.success ||
            result.companyId !== companyId ||
            !Array.isArray(items) ||
            (result.eventType !== eventType && !(kind === 'account' && !result.eventType)))
            throw new PostingError(result.error || 'No se pudo verificar el catálogo en KOREX.');
        const max = kind === 'thirdParty' ? 50 : kind === 'document' ? 20 : 30;
        if (!items.every((a) => typeof a.code === 'string' && a.code.length > 0 && a.code.length <= max && typeof a.name === 'string'))
            throw new PostingError('Respuesta de catálogo inválida.');
        return { items, more: result.more === true };
    }
    catch (e) {
        if (e instanceof PostingError)
            throw e;
        throw new PostingError('No se pudo contactar el catálogo de KOREX. Vuelva a intentar.');
    }
}
async function planAccounts(dest, companyId, filter) {
    const { items, more } = await queryCatalog(dest, companyId, filter, 'account');
    return { accounts: items, more };
}
