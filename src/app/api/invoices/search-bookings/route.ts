import { NextResponse } from 'next/server'
import { requireActingUserId, MissingActingUserError } from '@/lib/acting-user'
import { ReservationError, deleteBookings, searchBookings, withBookingDB } from '@/lib/booking-db'
import { recordTraceEvent } from '@/lib/traceability'

export const dynamic = 'force-dynamic'
export async function GET(req: Request) {
  try {
    const user = await requireActingUserId(req)
    const params = new URL(req.url).searchParams
    const result = await withBookingDB(false, (db) => searchBookings(db, user, params))
    return NextResponse.json({ success: true, ...result }, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch (e) {
    if (e instanceof MissingActingUserError || e instanceof ReservationError)
      return NextResponse.json({ message: e.message }, { status: 403 })
    console.error('Consulta de reservas', e)
    return NextResponse.json(
      { message: 'No se pudieron consultar las reservas. Verifique la actualización de la base.' },
      { status: 500 },
    )
  }
}

export async function DELETE(req: Request) {
  const startedAt = Date.now()
  let actingUserId: number | null = null
  let requestedIds: number[] = []
  let reason: string | undefined
  try {
    actingUserId = await requireActingUserId(req)
    const body = await req.json().catch(() => ({}))
    requestedIds = Array.isArray(body?.bookingIds) ? body.bookingIds : []
    reason = typeof body?.reason === 'string' ? body.reason : undefined

    const result = await withBookingDB(true, (db) => deleteBookings(db, actingUserId!, requestedIds, reason))

    await recordTraceEvent({
      userId: actingUserId,
      module: 'RESERVAS',
      screen: 'Reservas para facturar',
      action: 'ELIMINAR_RESERVA',
      process: 'DELETE_BOOKINGS',
      eventType: 'DELETE',
      stepName: 'Eliminación de reserva(s)',
      endpoint: '/api/invoices/search-bookings',
      durationMs: Date.now() - startedAt,
      status: 'SUCCESS',
      inputData: { bookingIds: requestedIds, reason: result.reason },
      outputData: {
        deletedCount: result.deletedCount,
        deletedCodes: result.deletedCodes,
        deletedBookings: result.snapshot,
      },
      functionalMessage: `Se eliminó ${result.deletedCount} reserva(s): ${result.deletedCodes.join(', ')}${result.reason ? ` (Motivo: ${result.reason})` : ''}.`,
      affectedId: result.deletedIds.join(','),
    })

    return NextResponse.json(
      {
        success: true,
        deletedCount: result.deletedCount,
        deletedCodes: result.deletedCodes,
        message: `Se eliminó ${result.deletedCount} reserva(s): ${result.deletedCodes.join(', ')}.`,
      },
      { headers: { 'Cache-Control': 'private, no-store' } },
    )
  } catch (e: any) {
    const isControlled = e instanceof MissingActingUserError || e instanceof ReservationError
    await recordTraceEvent({
      userId: actingUserId,
      module: 'RESERVAS',
      screen: 'Reservas para facturar',
      action: 'ELIMINAR_RESERVA',
      process: 'DELETE_BOOKINGS',
      eventType: isControlled ? 'VALIDACION' : 'ERROR',
      stepName: 'Error eliminando reserva(s)',
      endpoint: '/api/invoices/search-bookings',
      durationMs: Date.now() - startedAt,
      status: isControlled ? 'WARNING' : 'ERROR',
      inputData: { bookingIds: requestedIds, reason: reason || null },
      techMessage: e?.message || String(e),
      functionalMessage: isControlled ? e.message : 'No se pudieron eliminar las reservas seleccionadas.',
      stackTrace: isControlled ? undefined : e?.stack,
      affectedId: requestedIds.join(',') || undefined,
    })

    if (isControlled) {
      return NextResponse.json({ message: e.message }, { status: e instanceof MissingActingUserError ? 403 : 400 })
    }
    console.error('Eliminación de reservas', e)
    return NextResponse.json(
      { message: 'No se pudieron eliminar las reservas seleccionadas.' },
      { status: 500 },
    )
  }
}

