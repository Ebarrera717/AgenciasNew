import { NextResponse } from 'next/server'
import { requireActingUserId, MissingActingUserError } from '@/lib/acting-user'
import { ReservationError, searchBookings, withBookingDB } from '@/lib/booking-db'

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
