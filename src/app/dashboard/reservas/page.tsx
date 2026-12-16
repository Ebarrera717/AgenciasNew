'use client'
import { useState } from 'react'
import SearchBookingModal from '../invoices/new/SearchBookingModal'
import InvoiceForm from '../invoices/new/invoice-form'

export default function Reservas() {
  const [selection, setSelection] = useState<any>(null)
  return (
    <>
      <SearchBookingModal
        standalone
        isOpen={!selection}
        onClose={() => setSelection(null)}
        onSelectBooking={setSelection}
      />
      {selection && (
        <main className="p-6">
          <h1 className="mb-5 text-3xl font-bold">Nueva factura desde reservas</h1>
          <InvoiceForm bookingSelection={selection} onCancel={() => setSelection(null)} />
        </main>
      )}
    </>
  )
}
