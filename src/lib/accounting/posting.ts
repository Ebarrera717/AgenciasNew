import { createHash, createHmac } from 'node:crypto'

export class PostingError extends Error {}
export type Mapping = { account: string; thirdParty: string; center: string }
export type Rule = Mapping & { treatment?: 'own' | 'intermediary' }
export type Settings = {
  mode: 'off' | 'review' | 'auto'
  company: number
  document: string
  center: string
  receivable: string
  sales: string
  charges: string
  rules: Record<string, Rule>
  requireProductRule?: boolean
  binding?: string
}
export type Line = Mapping & {
  key: string
  label: string
  debit: number
  credit: number
  accountSource?: 'CARGO_IMPUESTO' | 'PRODUCTO' | 'REGLA' | 'PLANTILLA' | 'CLIENTE' | 'CORRECCION'
}
export type Voucher = {
  reference: string
  date: string
  number: string
  company: number
  document: string
  amount: number
  lines: Line[]
  errors: string[]
}
export type Outcome = {
  phase: 'ERROR' | 'UNKNOWN' | 'RECEIVED' | 'POSTED'
  note: string
  receipt?: Record<string, string>
}
const trim = (s: unknown) => String(s ?? '').trim()
export const digest = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex')
export function mapping(input: any): Mapping {
  const m = { account: trim(input?.account), thirdParty: trim(input?.thirdParty), center: trim(input?.center) }
  if (m.account.length > 30 || m.thirdParty.length > 50 || m.center.length > 50)
    throw new PostingError('Revise la longitud de cuenta, tercero y centro de costo.')
  return m
}
export function settings(input: any): Settings {
  const { mode, company, document, center, receivable, sales, charges } = input || {}
  if (!['off', 'review', 'auto'].includes(mode)) throw new PostingError('Modalidad inválida.')
  if (
    mode !== 'off' &&
    (!Number.isSafeInteger(Number(company)) ||
      Number(company) <= 0 ||
      !trim(document) ||
      trim(document).length > 20)
  )
    throw new PostingError('Indique la empresa destino y un tipo de comprobante de hasta 20 caracteres.')
  const rules: Record<string, Rule> = {}
  for (const [key, val] of Object.entries(input.rules || {})) {
    if (!/^(product|tax):[a-z0-9_.-]+$/i.test(key))
      throw new PostingError('Revise los códigos de productos e impuestos.')
    const rule: Rule = mapping(val)
    const treatment = (val as Rule | null)?.treatment
    if (treatment !== undefined) {
      if (!key.startsWith('product:') || !['own', 'intermediary'].includes(treatment))
        throw new PostingError('Tratamiento contable inválido para ' + key)
      if (!rule.account) throw new PostingError('Seleccione una cuenta para ' + key)
      rule.treatment = treatment
    }
    rules[key] = rule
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
  }
}
const cents = (n: number) => Math.round(n * 100)
export function buildVoucher(
  source: string,
  cfg: Settings,
  invoice: any,
  products: any[],
  taxes: any[],
  corrections: Record<string, Mapping> = {},
): Voucher {
  const lines: Line[] = [],
    errors: string[] = []
  const amount = cents(Number(invoice.totalAmount))
  if (invoice.currency !== 'COP')
    errors.push('La plantilla inicial admite COP. Se requiere una regla de conversión para esta moneda.')
  if (!Number.isSafeInteger(amount) || amount <= 0) errors.push('El total debe ser positivo.')
  if (invoice.zeusInvoiceNumber) errors.push('La factura ya tiene un documento en Zeus.')
  if (/ANUL|CANCEL|VOID|REVERS/i.test(invoice.state || '')) errors.push('La factura ya no está vigente.')
  if (!products.length) errors.push('Factura sin productos.')
  function add(
    key: string,
    label: string,
    value: number,
    account: string,
    rule?: Rule,
    debit = false,
    overrideAccount?: string,
    defaultSource: Line['accountSource'] = 'PLANTILLA',
    thirdPartyOverride?: string,
    requireExplicitThirdParty = false,
    centerOverride?: string,
  ) {
    if (!Number.isSafeInteger(value) || value <= 0) {
      errors.push('Importe no válido en ' + label)
      return
    }
    const defaultCenter =
      trim(centerOverride) ||
      trim(invoice.costCenter) ||
      trim(invoice.sellerCostCenter) ||
      trim(invoice.ticketPrinterCostCenter) ||
      trim(invoice.implantCostCenter) ||
      trim(invoice.branchCostCenter) ||
      cfg.center
    const forced = trim(overrideAccount)
    const resolvedAccount = forced || rule?.account || account
    const accountSource: Line['accountSource'] = corrections[key]
      ? 'CORRECCION'
      : forced
        ? 'CARGO_IMPUESTO'
        : rule?.account
          ? 'REGLA'
          : defaultSource
    const resolvedThirdParty = requireExplicitThirdParty
      ? trim(rule?.thirdParty) || trim(thirdPartyOverride)
      : trim(rule?.thirdParty) || trim(thirdPartyOverride) || (rule?.treatment === 'intermediary' ? '' : trim(invoice.document))
    const m = corrections[key] || {
      account: resolvedAccount,
      thirdParty: resolvedThirdParty,
      center: trim(centerOverride) || rule?.center || defaultCenter,
    }
    if (!m.account || m.account.length > 30) errors.push('Revise la cuenta de ' + label)
    if (!m.thirdParty || m.thirdParty.length > 50) {
      if (requireExplicitThirdParty && !corrections[key]) {
        errors.push(
          'El producto "' +
            label +
            '" usa cuenta de terceros / por pagar (' +
            (m.account || 'sin cuenta') +
            '), pero no tiene un proveedor válido con código/NIT en la transacción.',
        )
      } else {
        errors.push('Revise el tercero de ' + label)
      }
    }
    if (m.center.length > 50) errors.push('Revise el centro de costo de ' + label)
    lines.push({
      key,
      label,
      ...m,
      debit: debit ? value / 100 : 0,
      credit: debit ? 0 : value / 100,
      accountSource,
    })
  }
  const clientAccount = trim(invoice.clientAccountingAccount)
  add(
    'client',
    'Cartera del cliente',
    amount,
    clientAccount || cfg.receivable,
    undefined,
    true,
    undefined,
    clientAccount ? 'CLIENTE' : 'PLANTILLA',
  )
  const productLineResolved = new Map<number, { account: string; thirdParty: string; isThirdPartyLine: boolean; costCenter: string }>()
  for (const p of products) {
    const code = p.code || String(p.productId)
    const mainTaxAccount = trim(p.mainTaxAccountingAccount)
    const explicitRule = cfg.rules['product:' + code]
    const prodTreatmentRaw = trim(p.accountingTreatment).toUpperCase()
    const prodTreatment: Rule['treatment'] =
      prodTreatmentRaw === 'INTERMEDIARY' ? 'intermediary'
      : prodTreatmentRaw === 'OWN' ? 'own'
      : undefined
    const prodAccount =
      prodTreatment === 'intermediary'
        ? trim(p.thirdPartyAccount) || trim(p.incomeAccount)
        : prodTreatment === 'own'
          ? trim(p.incomeAccount)
          : trim(p.incomeAccount) || trim(p.thirdPartyAccount)
    const rule: Rule | undefined = explicitRule || (prodTreatment || prodAccount
      ? { account: prodAccount, thirdParty: '', center: '', ...(prodTreatment ? { treatment: prodTreatment } : {}) }
      : undefined)
    const finalCandidateAccount = mainTaxAccount || rule?.account || (cfg.requireProductRule || rule?.treatment ? '' : cfg.sales)
    const usesThirdPartyAccount = Boolean(trim(p.thirdPartyAccount)) && finalCandidateAccount === trim(p.thirdPartyAccount)
    const isThirdPartyLine =
      prodTreatment === 'intermediary' ||
      rule?.treatment === 'intermediary' ||
      usesThirdPartyAccount
    const providerThirdParty = trim(p.providerDocument) || trim(p.providerCode)
    const resolvedLineAccount =
      trim(mainTaxAccount) ||
      trim(rule?.account) ||
      (cfg.requireProductRule || rule?.treatment ? '' : trim(cfg.sales))
    const productCenter = trim(p.costCenter)
    productLineResolved.set(Number(p.id), {
      account: resolvedLineAccount,
      thirdParty: providerThirdParty,
      isThirdPartyLine,
      costCenter: productCenter,
    })
    const concept = rule?.treatment === 'intermediary' || isThirdPartyLine ? 'Valor para terceros'
      : rule?.treatment === 'own' ? 'Ingreso propio'
      : prodTreatmentRaw === 'MIXED' ? 'Operación mixta' : 'Producto'
    const label = concept + ' ' + code + ' · ' + (p.description || '') + (p.ticketCode ? ' · ' + p.ticketCode : '')
    if (cfg.requireProductRule && !mainTaxAccount && !rule?.treatment && prodTreatmentRaw !== 'MIXED')
      errors.push('Clasifique ' + label + ' en el maestro de productos o en la plantilla y vuelva a aplicarla.')
    add(
      'p' + p.id,
      label,
      cents(p.price * p.quantity),
      cfg.requireProductRule || rule?.treatment ? '' : cfg.sales,
      rule,
      false,
      mainTaxAccount,
      prodAccount && !explicitRule ? 'PRODUCTO' : 'PLANTILLA',
      isThirdPartyLine ? providerThirdParty : undefined,
      isThirdPartyLine,
      productCenter,
    )
  }
  for (const t of taxes) {
    if (t.isMain || t.chargeAndTaxId === t.mainTaxId || Number(t.explicitAmount) === 0) continue
    const code = t.code || String(t.chargeAndTaxId)
    const taxMasterAccount = trim(t.accountingAccount)
    const taxRule = cfg.rules['tax:' + code]
    const parentLine = t.invoiceProductId != null ? productLineResolved.get(Number(t.invoiceProductId)) : undefined
    const useParentFallback = !taxMasterAccount && !trim(taxRule?.account) && Boolean(parentLine?.account)
    const isSubtract = String(t.operation || '').toUpperCase() === 'SUBTRACT'
    add(
      't' + t.id,
      (isSubtract ? 'Deducción/Retención ' : 'Impuesto/Cargo ') + code + ' · ' + (t.name || ''),
      Math.abs(cents(Number(t.explicitAmount))),
      useParentFallback ? parentLine!.account : '',
      taxRule,
      isSubtract,
      taxMasterAccount,
      useParentFallback ? 'PRODUCTO' : 'PLANTILLA',
      useParentFallback && parentLine?.isThirdPartyLine ? parentLine.thirdParty : undefined,
      useParentFallback && Boolean(parentLine?.isThirdPartyLine),
      useParentFallback ? parentLine?.costCenter : undefined,
    )
  }
  if (Number(invoice.chargesAndTaxes))
    add('charges', 'Otros cargos', cents(Number(invoice.chargesAndTaxes)), cfg.charges)

  const groupedLines: typeof lines = []
  const groupIndex = new Map<string, number>()
  for (const l of lines) {
    if (!trim(l.account)) {
      groupedLines.push(l)
      continue
    }
    const nature = l.debit > 0 ? 'D' : 'C'
    const key = [trim(l.account), trim(l.thirdParty), trim(l.center), nature].join('|')
    const existingIdx = groupIndex.get(key)
    if (existingIdx === undefined) {
      groupIndex.set(key, groupedLines.length)
      groupedLines.push({ ...l })
    } else {
      const target = groupedLines[existingIdx]
      const newDebitCents = cents(target.debit) + cents(l.debit)
      const newCreditCents = cents(target.credit) + cents(l.credit)
      target.debit = newDebitCents / 100
      target.credit = newCreditCents / 100
      if (l.label && !target.label.includes(l.label)) {
        target.label = `${target.label} + ${l.label}`
      }
    }
  }

  const totalDebitCents = groupedLines.reduce((sum, l) => sum + cents(l.debit), 0)
  const totalCreditCents = groupedLines.reduce((sum, l) => sum + cents(l.credit), 0)
  if (totalDebitCents !== totalCreditCents)
    errors.push(
      `El comprobante no cuadra (Débito: ${(totalDebitCents / 100).toFixed(2)} vs Crédito: ${(totalCreditCents / 100).toFixed(2)}). Revise las tarifas, impuestos, retenciones y descuentos de la factura.`,
    )
  return {
    reference: 'AG-' + digest([source, cfg.company, invoice.id, 'SALE']).slice(0, 32),
    date: new Date(invoice.date).toISOString().slice(0, 10),
    number: invoice.internalNumber,
    company: cfg.company,
    document: cfg.document,
    amount: totalDebitCents / 100,
    lines: groupedLines,
    errors,
  }
}

export type DbConnection = {
  url: string
  secret: string
  userId: number
  company?: number
}

/**
 * Decodifica un código de enlace en 1 paso generado por KOREX Contabilidad.
 * Acepta formato `KXPAIR:<base64url>` o JSON directo `{ url, secret, userId, company? }`.
 */
export function parsePairingCode(raw: string): DbConnection {
  const input = trim(raw)
  if (!input) throw new PostingError('Pegue el código de enlace generado en KOREX Contabilidad.')
  let jsonText = input
  if (input.toUpperCase().startsWith('KXPAIR:')) {
    const encoded = input.slice(7).trim()
    try {
      const normalized = encoded.replace(/-/g, '+').replace(/_/g, '/')
      jsonText = Buffer.from(normalized, 'base64').toString('utf8')
    } catch {
      throw new PostingError('El código de enlace no es válido (error de codificación).')
    }
  }
  let parsed: any
  try {
    parsed = JSON.parse(jsonText)
  } catch {
    throw new PostingError('El código de enlace no tiene un formato válido. Cópielo completo desde KOREX Contabilidad.')
  }
  const url = trim(parsed?.url || parsed?.accountingUrl)
  const secret = trim(parsed?.secret || parsed?.webhookSecret)
  const userId = Number(parsed?.userId ?? parsed?.integrationUserId ?? 1)
  const company = Number(parsed?.company ?? parsed?.companyId ?? 0)
  validateServiceUrl(url)
  if (!secret || secret.length < 8)
    throw new PostingError('El código de enlace no contiene un secreto válido.')
  if (!Number.isSafeInteger(userId) || userId <= 0)
    throw new PostingError('El código de enlace no contiene un usuario de integración válido.')
  return {
    url: url.replace(/\/$/, ''),
    secret,
    userId,
    ...(Number.isSafeInteger(company) && company > 0 ? { company } : {}),
  }
}

function validateServiceUrl(rawUrl: string): URL {
  let base: URL
  try {
    base = new URL(rawUrl || '')
  } catch {
    throw new PostingError('Falta la dirección del servicio contable (ej. http://localhost:3003).')
  }
  if (
    base.username ||
    base.password ||
    base.search ||
    base.hash ||
    !(
      base.protocol === 'https:' ||
      (base.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(base.hostname))
    )
  ) {
    throw new PostingError('Utilice HTTPS para el servicio contable (o HTTP solo en localhost/127.0.0.1).')
  }
  return base
}

export function destination(source: string, dbConn?: DbConnection | null) {
  if (dbConn && trim(dbConn.url) && trim(dbConn.secret) && Number.isSafeInteger(Number(dbConn.userId)) && Number(dbConn.userId) > 0) {
    const base = validateServiceUrl(trim(dbConn.url))
    const secret = trim(dbConn.secret)
    const userId = Number(dbConn.userId)
    const url = base.href.replace(/\/$/, '') + '/api/interfaces/external/agency'
    return { source, url, userId, secret, binding: digest([source, url, userId]) }
  }
  if (process.env.KOREX_ACCOUNTING_SOURCE !== source)
    throw new PostingError('Configure la conexión con KOREX Contabilidad usando el Código de enlace (sin editar .env).')
  const base = validateServiceUrl(process.env.KOREX_ACCOUNTING_URL || '')
  const secret = process.env.KOREX_WEBHOOK_SECRET
  const userId = Number(process.env.KOREX_ACCOUNTING_USER_ID)
  if (!secret || !Number.isSafeInteger(userId) || userId <= 0)
    throw new PostingError('Falta el secreto de integración o el usuario contable.')
  const url = base.href.replace(/\/$/, '') + '/api/interfaces/external/agency'
  return { source, url, userId, secret, binding: digest([source, url, userId]) }
}
export function requestBody(v: Voucher, userId: number) {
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
  }
}
export async function transmit(
  v: Voucher,
  dest: ReturnType<typeof destination>,
  lookup = false,
): Promise<Outcome> {
  if (v.errors.length) throw new PostingError('Corrija los errores antes de enviar.')
  const data = JSON.stringify({
    ...requestBody(v, dest.userId),
    version: 1,
    source: dest.source,
    eventType: lookup ? 'INVOICE_STATUS' : 'INVOICE',
  })
  const signature = createHmac('sha256', dest.secret).update(data).digest('hex')
  const unknown: Outcome = {
    phase: 'UNKNOWN',
    note: 'Sin resultado verificable. Consulte la referencia en Contabilidad antes de continuar.',
  }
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
    })
    let result: any = null
    try {
      result = await response.json()
    } catch {
      result = null
    }
    const serverDetail = String(
      result?.errors?.[0]?.error || result?.error || result?.message || '',
    ).trim()
    if (response.status === 401 || response.status === 403)
      return {
        phase: 'ERROR',
        note:
          `Autenticación/autorización rechazada (HTTP ${response.status})` +
          (serverDetail ? `: ${serverDetail}` : '. Revise las credenciales y la autorización de empresa/usuario/origen.'),
      }
    if (!response.ok || result?.totalRows !== 1)
      return {
        phase: 'UNKNOWN',
        note:
          (serverDetail
            ? `KOREX Contabilidad (HTTP ${response.status}): ${serverDetail}. `
            : `Respuesta no verificable de KOREX Contabilidad (HTTP ${response.status}). `) +
          `Referencia: ${v.reference}.`,
      }
    if (result.success === false && result.successRows === 0 && result.failedRows === 1) {
      return {
        phase: 'ERROR',
        note: String(result.errors?.[0]?.error || result.error || 'Comprobante rechazado por Contabilidad.').slice(0, 450),
        receipt: { txCode: trim(result.txCode) },
      }
    }
    if (result.success !== true || result.successRows !== 1 || result.failedRows !== 0)
      return {
        phase: 'UNKNOWN',
        note:
          (serverDetail
            ? `KOREX Contabilidad: ${serverDetail}. `
            : 'Resultado incompleto de KOREX Contabilidad. ') +
          `Referencia: ${v.reference}.`,
      }
    const a = result.receipt
    if (
      a?.status === 'POSTED' &&
      a.externalId === v.reference &&
      a.companyId === v.company &&
      a.documentTypeCode === v.document &&
      trim(a.id) &&
      trim(a.number) &&
      Number(a.totalDebit) === v.amount &&
      Number(a.totalCredit) === v.amount
    )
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
      }
    if (a?.externalId === v.reference && a.companyId === v.company && a.status === 'NOT_FOUND')
      return { ...unknown, note: 'Referencia no encontrada en KOREX. Verifique antes de habilitar el reenvío.' }
    if (a) return { ...unknown, note: 'Estado en destino sin confirmar. Revise la referencia y los importes.' }
    return {
      phase: 'RECEIVED',
      note: 'Lote aceptado. Verifique el número y el estado del comprobante en Contabilidad.',
      receipt: { txCode: trim(result.txCode) },
    }
  } catch (err: any) {
    const code = err?.cause?.code || ''
    const reason =
      err?.name === 'TimeoutError'
        ? 'Tiempo de espera agotado al contactar KOREX Contabilidad.'
        : code === 'ECONNREFUSED'
          ? 'Conexión rechazada (verifique que KOREX Contabilidad esté encendido).'
          : err?.message || 'Error de red al contactar KOREX Contabilidad.'
    return {
      phase: 'UNKNOWN',
      note: `${reason} Referencia: ${v.reference}.`,
    }
  }
}

const events = {
  account: 'ACCOUNT_LIST',
  thirdParty: 'THIRD_PARTY_LIST',
  center: 'COST_CENTER_LIST',
  document: 'DOCUMENT_TYPE_LIST',
  salesperson: 'SALESPERSON_LIST',
} as const
export type CatalogKind = keyof typeof events
export type CatalogItem = {
  code: string
  name: string
  nature?: string
  requiresThirdParty?: boolean
  requiresCostCenter?: boolean
  level?: number
  prefix?: string
  documentType?: string
  isCustomer?: boolean
  isSupplier?: boolean
  isEmployee?: boolean
  paymentDays?: number
  salespersonCode?: string | null
  salespersonName?: string | null
  receivableAccount?: string | null
  payableAccount?: string | null
}
export type CatalogFilter = { search?: string; after?: string; codes?: string[] }
export async function queryCatalog(
  dest: ReturnType<typeof destination>,
  companyId: number,
  filter: CatalogFilter,
  kind: CatalogKind,
) {
  if (!Object.prototype.hasOwnProperty.call(events, kind)) throw new PostingError('Catálogo inválido.')
  const eventType = events[kind]
  if (!Number.isSafeInteger(companyId) || companyId <= 0)
    throw new PostingError('Indique el ID de empresa destino antes de consultar el catálogo.')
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
  })
  const signature = createHmac('sha256', dest.secret).update(data).digest('hex')
  try {
    const response = await fetch(dest.url, {
      method: 'POST',
      body: data,
      headers: { 'Content-Type': 'application/json', 'x-korex-signature': signature },
      signal: AbortSignal.timeout(15000),
      redirect: 'error',
      cache: 'no-store',
    })
    let result: any = null
    try {
      result = await response.json()
    } catch {
      result = null
    }
    const serverDetail = String(result?.error || result?.message || '').trim()
    if (response.status === 401 || response.status === 403)
      throw new PostingError(
        `KOREX rechazó la consulta (HTTP ${response.status})` +
          (serverDetail ? `: ${serverDetail}` : '. Revise la empresa, el usuario y el origen.'),
      )
    const items: CatalogItem[] = kind === 'account' ? result?.accounts : result?.items
    if (
      !response.ok ||
      !result?.success ||
      result?.companyId !== companyId ||
      !Array.isArray(items) ||
      (result?.eventType !== eventType && !(kind === 'account' && !result?.eventType))
    )
      throw new PostingError(
        serverDetail
          ? `KOREX Contabilidad (HTTP ${response.status}): ${serverDetail}`
          : `No se pudo verificar el catálogo en KOREX (HTTP ${response.status}).`,
      )
    const max = kind === 'thirdParty' ? 50 : kind === 'document' ? 20 : 30
    if (
      !items.every(
        (a) =>
          typeof a.code === 'string' && a.code.length > 0 && a.code.length <= max && typeof a.name === 'string',
      )
    )
      throw new PostingError('Respuesta de catálogo inválida.')
    return { items, more: result.more === true }
  } catch (e: any) {
    if (e instanceof PostingError) throw e
    const code = e?.cause?.code || ''
    if (e?.name === 'TimeoutError')
      throw new PostingError('Tiempo de espera agotado al consultar el catálogo de KOREX Contabilidad.')
    if (code === 'ECONNREFUSED')
      throw new PostingError('No se pudo conectar con KOREX Contabilidad (conexión rechazada). Verifique que esté encendido.')
    throw new PostingError('No se pudo contactar el catálogo de KOREX. ' + (e?.message || 'Vuelva a intentar.'))
  }
}
export async function planAccounts(
  dest: ReturnType<typeof destination>,
  companyId: number,
  filter: CatalogFilter,
) {
  const { items, more } = await queryCatalog(dest, companyId, filter, 'account')
  return { accounts: items, more }
}

/**
 * Valida en vivo las cuentas, terceros, centros de costo y tipo de comprobante
 * de un comprobante contra los catálogos activos de KOREX Contabilidad.
 */
export async function validateVoucherAgainstCatalog(
  dest: ReturnType<typeof destination>,
  voucher: Voucher,
): Promise<string[]> {
  const errs: string[] = []
  if (!voucher.company || voucher.company <= 0) return errs

  const checkCodes = async (kind: CatalogKind, rawCodes: string[], label: string) => {
    const unique = [...new Set(rawCodes.map((c) => trim(c)).filter(Boolean))]
    if (!unique.length) return
    for (let i = 0; i < unique.length; i += 100) {
      const batch = unique.slice(i, i + 100)
      const { items } = await queryCatalog(dest, voucher.company, { codes: batch }, kind)
      const found = new Set(items.map((it) => trim(it.code)))
      const missing = batch.filter((c) => !found.has(c))
      if (missing.length) {
        errs.push(`${label} en KOREX Contabilidad: ${missing.join(', ')}.`)
      }
    }
  }

  try {
    await checkCodes('document', [voucher.document], 'Tipo de comprobante inactivo, inexistente o sin numeración automática')
    await checkCodes('account', voucher.lines.map((l) => l.account), 'Cuenta(s) contable(s) inexistente(s), inactiva(s) o sin movimiento')
    await checkCodes('thirdParty', voucher.lines.map((l) => l.thirdParty), 'Tercero(s) no registrado(s) o inactivo(s)')
    await checkCodes('center', voucher.lines.map((l) => l.center), 'Centro(s) de costo inexistente(s) o inactivo(s)')
  } catch (e: any) {
    errs.push('Validación en vivo con KOREX Contabilidad: ' + (e?.message || 'No fue posible consultar el catálogo.'))
  }
  return errs
}
