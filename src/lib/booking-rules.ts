export const norm = (s: unknown) =>
  String(s ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .toUpperCase()
export const passengerName = (p: any) => norm(p.name || [p.firstName, p.lastName].join(' '))
export const passengerKey = (p: any) => (norm(p.document) ? 'D:' + norm(p.document) : 'N:' + passengerName(p))
export function passengerSet(item: any) {
  return JSON.stringify((item.passengers || []).map(passengerKey).sort())
}
export function validateSelection(items: any[], allowDifferent = false) {
  if (items.length > 100) return 'Seleccione hasta 100 servicios por factura.'
  if (!items.length) return 'Seleccione al menos un servicio.'
  const passengerIssue = validatePassengerMix(items, allowDifferent)
  if (passengerIssue) return passengerIssue
  const seen = new Set()
  const first = items[0]
  for (const item of items) {
    if (seen.has(item.id)) return 'El servicio ya está en la factura.'
    seen.add(item.id)
    if (!item.available) return 'Servicio no disponible. Actualice la consulta.'
    for (const key of ['client', 'blanch', 'currency', 'exchangeRate', 'implant']) {
      if (norm(first[key]) !== norm(item[key]))
        return 'Las reservas deben coincidir en cliente, sucursal, implant, moneda y tasa.'
    }
    if (
      !norm(item.client) ||
      !norm(item.blanch) ||
      !norm(item.currency) ||
      !(item.exchangeRate > 0) ||
      !(item.quantity > 0) ||
      !(item.price >= 0)
    )
      return 'Revise cliente, sucursal, moneda, tasa, cantidad y precio.'
  }
  return ''
}

// Las observaciones comerciales se revisan por separado. Confirmar una mezcla nunca resuelve un conflicto de identidad.
export function validatePassengerMix(items: any[], allowDifferent = false, lines?: any[]) {
  const mixed = new Set(items.map((item) => item.bookingId)).size > 1
  const names = new Map<string, string>()
  const tickets = new Set<string>()
  let missingDocument = false
  for (const item of items) {
    const passengers = item.passengers || []
    if (!Array.isArray(passengers)) return 'Revise los pasajeros de la reserva.'
    if (!passengers.length) missingDocument = true
    const persons = new Set<string>()
    for (const p of passengers) {
      if (!p || !passengerName(p)) return 'Hay pasajeros sin nombre en un servicio.'
      const key = passengerKey(p)
      const name = passengerName(p)
      if (!norm(p.document)) missingDocument = true
      if (names.has(key) && names.get(key) !== name)
        return (
          'Un documento figura con nombres diferentes. Revise el documento ' +
          norm(p.document) +
          ' en las reservas.'
        )
      if (persons.has(key)) return 'Hay pasajeros repetidos en un servicio.'
      names.set(key, name)
      persons.add(key)
      if (norm(item.ticketCode)) {
        const pair = JSON.stringify([norm(item.ticketCode), key])
        if (tickets.has(pair)) return 'Tiquete repetido para el mismo pasajero.'
        tickets.add(pair)
      }
    }
  }
  if (mixed && missingDocument) return 'Para mezclar reservas se requiere el documento de cada pasajero.'
  if (mixed && !allowDifferent && items.some((item) => passengerSet(item) !== passengerSet(items[0])))
    return 'Los pasajeros son diferentes. Revise los documentos y confirme si desea incluirlos.'

  if (lines) {
    // No confiar en los datos editables ni en el orden de los pasajeros del formulario.
    for (const [i, item] of items.entries()) {
      const submitted = lines[i]?.passengers
      const error = 'Los pasajeros de la factura no coinciden con la reserva. Vuelva a cargarla.'
      if (!Array.isArray(submitted) || submitted.some((p) => !p)) return error
      if (mixed && passengerSet(lines[i]) !== passengerSet(item)) return error
      for (const p of submitted) {
        const key = passengerKey(p)
        const parts = norm([p.firstName, p.lastName].join(' '))
        const name = passengerName(p)
        if (parts && parts !== name) return error
        if (norm(p.document)) {
          if (names.has(key) && names.get(key) !== name)
            return (
              'Un documento figura con nombres diferentes. Revise el documento ' +
              norm(p.document) +
              ' en la factura.'
            )
          names.set(key, name)
        }
      }
    }
  }
  return ''
}
