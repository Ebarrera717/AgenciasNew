---
name: accounting-retry-reconciliation
description: Controlar reintentos, confirmaciones, errores y trazabilidad de comprobantes pendientes entre AgenciasNew y KOREX Contabilidad.
---

# Reenvío y conciliación

1. Identificar unívocamente origen, empresa, documento y clase de comprobante. Reservar cada envío con una transición atómica y rechazar intentos simultáneos.
2. Ante rechazo explícito sin registro, conservar la factura, mostrar el motivo, corregir y validar de nuevo. No volver a enviar comprobantes aceptados de la misma factura.
3. Si se pierde la respuesta, registrar incertidumbre. Buscar el identificador externo en el receptor antes de reenviar. Exigir evidencia y autorización para liberar un intento sin registro.
4. Verificar número, estado, empresa, referencia e importes. Un código de transporte no demuestra contabilización. Registrar usuario, fecha, resultado y motivo de cada transición sin credenciales.
5. Probar doble clic, respuestas tardías, caída tras envío, aceptación sin número y rechazo corregido.
