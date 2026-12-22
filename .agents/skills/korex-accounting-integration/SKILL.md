---
name: korex-accounting-integration
description: Integrar documentos de AgenciasNew con KOREX Contabilidad. Aplicar al cambiar conexiones, generación automática, configuración, API y distribución multibase.
---

# Integración contable de KOREX

1. Identificar motor, base de origen, empresa destino, usuario de integración y tipo de documento antes de habilitar. Mantener las credenciales en el servidor. Evitar conexiones directas al catálogo externo.
2. Registrar la obligación de envío en la transacción local del documento. Después del commit, transmitir por la API firmada. Una caída del destino debe dejar una tarea recuperable sin repetir la venta.
3. Elegir un solo destino por factura. Cuando el destino sea KOREX, impedir incluso la ruta automática de Zeus ante errores.
4. Mantener el contrato explícito y versionado. Diferenciar aceptación de transporte, borrador y contabilización. Probar las dos bases de origen, el modo desactivado y un receptor local sin tráfico externo.
5. Distribuir migraciones idempotentes con instalación y actualización. Documentar límites de cada motor receptor.
