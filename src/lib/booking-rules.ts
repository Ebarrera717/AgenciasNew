export const norm = (s: unknown) =>
  String(s ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .toUpperCase()
export const passengerName = (p: any) => norm(p.name || [p.firstName, p.lastName].join(' '))
export const passengerKey = (p: any) => (norm(p.document) ? 'D:' + norm(p.document) : 'N:' + passengerName(p))
export function passengerSet(item: any) {
  return (item.passengers || []).map(passengerKey).sort().join('|')
}
export function validateSelection(items: any[], allowDifferent = false) {
  if (items.length > 100) return 'Seleccione hasta 100 servicios por factura.'
  if (!items.length) return 'Seleccione al menos un servicio.'
  const seen = new Set(),
    names = new Map(),
    tickets = new Set()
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
    const persons = new Set()
    for (const p of item.passengers) {
      const key = passengerKey(p),
        name = passengerName(p)
      if (!name || persons.has(key)) return 'Hay pasajeros sin nombre o repetidos en un servicio.'
      persons.add(key)
      if (names.has(key) && names.get(key) !== name)
        return 'Un documento figura con nombres diferentes. Revise la reserva.'
      names.set(key, name)
      if (item.ticketCode) {
        const pair = norm(item.ticketCode) + '|' + key
        if (tickets.has(pair)) return 'Tiquete repetido para el mismo pasajero.'
        tickets.add(pair)
      }
    }
  }
  if (new Set(items.map((i) => i.bookingId)).size > 1) {
    if (items.some((i) => !i.passengers.length || i.passengers.some((p: any) => !norm(p.document))))
      return 'Para mezclar reservas se requiere el documento de cada pasajero.'
    if (!allowDifferent && items.some((i) => passengerSet(i) !== passengerSet(first)))
      return 'Los pasajeros son diferentes. Revise los documentos y confirme si desea incluirlos.'
  }
  return ''
}
