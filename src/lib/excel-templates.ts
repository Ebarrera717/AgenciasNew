import * as XLSX from 'xlsx'
import ExcelJS from 'exceljs'

export function getQuotationTemplateData() {
    return [
        {
            Grupo_Cotizacion: '1',
            Cliente_Documento: '12345678',
            Cliente_Nombre: 'Cliente Ejemplo S.A.S.',
            Sucursal_Codigo: 'BOG01',
            Implant_Codigo: 'IMP01',
            Vendedor_Codigo: 'VEN-001',
            Tiqueteador_Codigo: 'TIQ-001',
            Moneda: 'USD',
            Tasa_Cambio: 4000,
            Comision_Global_Pct: 10,
            Cargos_A_Cotizacion: 0,
            Producto_Codigo: 'AL-DES',
            Proveedor_Codigo: 'GHL',
            Prestadora_Codigo: 'GHL-BOG',
            Impuestos_Nombres_Y_Valores: 'IVA:95.50|FEE:10.00',
            Variables_Codigos_Y_Valores: 'TKT-VUELO:784561|PNR-RESERVA:XYZZ12',
            Pasajero_Nombres: 'Juan Carlos',
            Pasajero_Apellidos: 'Perez Gomez',
            Pasajeros: 'Juan Carlos:Perez Gomez:12345678|Maria Elena:Garcia Lopez:87654321',
            Precio_Unitario: 15.0,
            Cantidad: 2,
            Costo: 10.0,
            CheckIn: '2026-12-01',
            CheckOut: '2026-12-10',
            Pax_Adultos: 2,
            Pax_Ninos: 0,
            Destino: 'BOG',
            Tipo_Servicio: 'ALIMENTACION',
            Reserva: 'RES123',
            Comision_Vendedor_Producto: 0,
            Comision_Tiqueteador_Producto: 0,
            Combo_Codigos: '',
            Nacionalidad: 1,
            Cargo_Principal: 'IVA-19',
            Servicios: 'Desayuno Buffet Incluido',
            Descripcion: 'Alojamiento con Desayuno',
            Fecha_Vencimiento_Proveedor: '2026-11-25',
            Factura_Proveedor: 'FPROV-99881',
            Observaciones: 'Observaciones generales de la cotización'
        },
        {
            Grupo_Cotizacion: '1',
            Cliente_Documento: '12345678',
            Cliente_Nombre: 'Cliente Ejemplo S.A.S.',
            Sucursal_Codigo: 'BOG01',
            Implant_Codigo: 'IMP01',
            Vendedor_Codigo: 'VEN-001',
            Tiqueteador_Codigo: 'TIQ-001',
            Moneda: 'USD',
            Tasa_Cambio: 4000,
            Comision_Global_Pct: 10,
            Cargos_A_Cotizacion: 0,
            Producto_Codigo: 'TR-AERO',
            Proveedor_Codigo: 'DEC',
            Prestadora_Codigo: 'DEC-BARU',
            Impuestos_Nombres_Y_Valores: '',
            Variables_Codigos_Y_Valores: '',
            Pasajero_Nombres: 'Juan Carlos',
            Pasajero_Apellidos: 'Perez Gomez',
            Pasajeros: 'Juan Carlos:Perez Gomez:12345678',
            Precio_Unitario: 25.0,
            Cantidad: 1,
            Costo: 20.0,
            CheckIn: '2026-12-01',
            CheckOut: '2026-12-01',
            Pax_Adultos: 2,
            Pax_Ninos: 0,
            Destino: 'CTG',
            Tipo_Servicio: 'TRANSPORTE',
            Reserva: 'XXL123',
            Comision_Vendedor_Producto: 5,
            Comision_Tiqueteador_Producto: 2,
            Combo_Codigos: '',
            Nacionalidad: 1,
            Cargo_Principal: 'IVA-19',
            Servicios: 'Traslado Privado Aeropuerto-Hotel',
            Descripcion: 'Servicio de transfer',
            Fecha_Vencimiento_Proveedor: '',
            Factura_Proveedor: '',
            Observaciones: 'Observaciones generales de la cotización'
        }
    ]
}

export function getInvoiceTemplateData() {
    return [
        {
            Grupo_Factura: '1',
            Cliente_Documento: '12345678',
            Cliente_Nombre: 'Cliente Ejemplo S.A.S.',
            Sucursal_Codigo: 'BOG01',
            Implant_Codigo: 'IMP01',
            Vendedor_Codigo: 'VEN-001',
            Tiqueteador_Codigo: 'TIQ-001',
            Moneda: 'USD',
            Tasa_Cambio: 4000,
            Comision_Global_Pct: 10,
            Cargos_A_Factura: 0,
            Producto_Codigo: 'AL-DES',
            Proveedor_Nombre: 'Hotel GHL',
            Proveedor_Codigo: 'GHL',
            Prestadora_Codigo: 'GHL-BOG',
            Impuestos_Nombres_Y_Valores: 'IVA-19:19000|FEE:5000',
            Variables_Codigos_Y_Valores: 'PNR-RESERVA:XYZZ12',
            Pasajero_Nombres: 'Juan Carlos',
            Pasajero_Apellidos: 'Perez Gomez',
            Pasajeros: 'Juan Carlos:Perez Gomez:12345678:SR:35|Maria Elena:Garcia Lopez:87654321:SRA:32',
            Tipo_Facturacion_Hotel: 'Noches',
            Precio_Unitario: 100000.0,
            Cantidad: 2,
            CheckIn: '2026-12-01',
            CheckOut: '2026-12-10',
            Pax_Adultos: 2,
            Pax_Ninos: 0,
            Destino: 'BOG',
            Tipo_Servicio: 'ALIMENTACION',
            Reserva: 'RES123',
            Comision_Vendedor_Producto: 5.0,
            Comision_Tiqueteador_Producto: 2.0,
            Combo_Codigos: '',
            Nacionalidad: 1,
            Cargo_Principal: 'IVA-19',
            Costo: 80000.0,
            Servicios: 'Desayuno incluido',
            Descripcion: 'Habitación doble estándar',
            Itinerario: '',
            Clase: '',
            Aerolinea: '',
            Tipo_Tiquete_Codigo: '',
            Pagos: '100000:Efectivo:REF-123|100000:Tarjeta:REF-456:2026-12-01:1:1234:AUTH123:VOUCH456:2028-12',
            Itinerarios: '',
            Fuente: 'FAC',
            Serie: 'A',
            Consecutivo: '000123',
            Fecha_Vencimiento_Proveedor: '2026-11-25',
            Factura_Proveedor: 'FPROV-99881',
            Acomodacion: 'dob',
            Tipo_Plan: 'HLO',
            Tipo_Habitacion: 'KNG',
            Centro_Costo: '',
            Observaciones: 'Observaciones generales de la factura grupo 1'
        },
        {
            Grupo_Factura: '2',
            Cliente_Documento: '87654321',
            Cliente_Nombre: 'Comercializadora Global Ltda.',
            Sucursal_Codigo: 'BOG01',
            Implant_Codigo: 'IMP01',
            Vendedor_Codigo: 'VEN-002',
            Tiqueteador_Codigo: 'TIQ-002',
            Moneda: 'COP',
            Tasa_Cambio: 1,
            Comision_Global_Pct: 0,
            Cargos_A_Factura: 15000,
            Producto_Codigo: 'TKT-AIR',
            Proveedor_Nombre: 'Avianca',
            Proveedor_Codigo: 'AV',
            Prestadora_Codigo: 'AV-BOG',
            Impuestos_Nombres_Y_Valores: 'IVA-19:57000',
            Variables_Codigos_Y_Valores: 'TKT-N:000123456',
            Pasajero_Nombres: 'Carlos Alberto',
            Pasajero_Apellidos: 'Gomez Restrepo',
            Pasajeros: 'Carlos Alberto:Gomez Restrepo:10987654:SR:40',
            Tipo_Facturacion_Hotel: '',
            Precio_Unitario: 300000.0,
            Cantidad: 1,
            CheckIn: '2026-10-15',
            CheckOut: '2026-10-15',
            Pax_Adultos: 1,
            Pax_Ninos: 0,
            Destino: 'CTG',
            Tipo_Servicio: 'Tiquete',
            Reserva: 'AVPNR7',
            Comision_Vendedor_Producto: 0,
            Comision_Tiqueteador_Producto: 0,
            Combo_Codigos: '',
            Nacionalidad: 1,
            Cargo_Principal: 'IVA-19',
            Costo: 250000.0,
            Servicios: 'Equipaje de mano',
            Descripcion: 'Vuelo directo de ida',
            Itinerario: 'BOG-CTG',
            Clase: 'Económica',
            Aerolinea: 'Avianca',
            Tipo_Tiquete_Codigo: 'TKT-NAC',
            Pagos: '357000:Efectivo:REF-789',
            Itinerarios: 'BOG:CTG:Económica:2026-10-15:2026-10-15:1|CTG:BOG:Económica:2026-10-20:2026-10-20:2',
            Fuente: 'FAC',
            Serie: 'A',
            Consecutivo: '000124',
            Fecha_Vencimiento_Proveedor: '2026-10-10',
            Factura_Proveedor: 'AV-98124',
            Acomodacion: '',
            Tipo_Plan: '',
            Tipo_Habitacion: '',
            Centro_Costo: '',
            Observaciones: 'Observaciones generales de la factura grupo 2'
        }
    ]
}

export function downloadQuotationTemplate() {
    const templateData = getQuotationTemplateData()
    const ws = XLSX.utils.json_to_sheet(templateData)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Plantilla Cotizaciones')
    XLSX.writeFile(wb, 'plantilla_cotizacion.xlsx')
}

export async function downloadInvoiceTemplate() {
    const templateData = getInvoiceTemplateData()
    const headers = Object.keys(templateData[0] || {})
    const wb = new ExcelJS.Workbook()

    const ws = wb.addWorksheet('Plantilla Facturas')
    ws.columns = headers.map((h) => ({
        header: h,
        key: h,
        width: h === 'Tipo_Facturacion_Hotel' ? 24 : Math.max(16, h.length + 4),
    }))
    templateData.forEach((row) => ws.addRow(row))

    // Hoja de referencia con las 5 opciones válidas de Zeus ERP
    const wsRef = wb.addWorksheet('Tipos Facturacion Hotel')
    wsRef.columns = [
        { header: 'Tipo_Facturacion_Hotel', key: 'tipo', width: 24 },
        { header: 'Codigo_Zeus', key: 'code', width: 14 },
        { header: 'Descripcion', key: 'desc', width: 62 },
    ]
    wsRef.addRows([
        { tipo: 'Adulto', code: 'ADT', desc: 'Facturación por adulto' },
        { tipo: 'Niño', code: 'CHD', desc: 'Facturación por niño' },
        { tipo: 'Habitación', code: 'HAB', desc: 'Facturación por habitación' },
        { tipo: 'Cantidades', code: 'CAN', desc: 'Facturación por cantidades' },
        { tipo: 'Noches', code: 'NCH', desc: 'Facturación por noches (si CheckIn = CheckOut: días = 1, noches = 0)' },
    ])

    // Lista desplegable real en Excel para la columna Tipo_Facturacion_Hotel (filas 2 a 1000)
    const tipoColIdx = headers.indexOf('Tipo_Facturacion_Hotel') + 1
    if (tipoColIdx > 0) {
        const colLetter = ws.getColumn(tipoColIdx).letter
        for (let r = 2; r <= 1000; r++) {
            ws.getCell(`${colLetter}${r}`).dataValidation = {
                type: 'list',
                allowBlank: true,
                formulae: ["'Tipos Facturacion Hotel'!$A$2:$A$6"],
                showInputMessage: true,
                promptTitle: 'Tipo de Facturación Hotel',
                prompt: 'Seleccione una opción: Adulto, Niño, Habitación, Cantidades o Noches.',
                showErrorMessage: true,
                errorStyle: 'stop',
                errorTitle: 'Opción no válida',
                error: 'Seleccione una opción válida de la lista: Adulto, Niño, Habitación, Cantidades o Noches.',
            }
        }
    }

    // Descarga directa en navegador
    const buffer = await wb.xlsx.writeBuffer()
    const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'plantilla_factura.xlsx'
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
}
