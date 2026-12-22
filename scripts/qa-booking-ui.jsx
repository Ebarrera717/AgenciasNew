import { createRoot } from 'react-dom/client'
import { UnsavedChangesProvider } from '../src/context/UnsavedChangesContext'
import Reservas from '../src/app/dashboard/reservas/page'
import Form from '../src/app/dashboard/invoices/new/invoice-form'
createRoot(document.getElementById('app')).render(
  <UnsavedChangesProvider>{location.pathname === '/reservas' ? <Reservas /> : <Form />}</UnsavedChangesProvider>,
)
