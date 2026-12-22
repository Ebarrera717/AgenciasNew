---
name: accounting-posting-validation
description: Validar plantillas, importes y partidas dobles de facturas antes de contabilizar. Aplicar al modificar productos, impuestos, terceros y centros de costo.
---

# Validación de asientos

1. Leer el documento persistido en el servidor y validar empresa, moneda, período, estado y tercero. Bloquear conceptos sin clasificación o equivalencia.
2. Distribuir cartera al débito y cada producto, impuesto o cargo al crédito según el modelo aprobado por el contador. Separar intermediación de ingresos propios. No imponer un plan contable universal.
3. Trabajar en unidades mínimas de moneda. Reconciliar cantidad por precio, excluir la tarifa principal de la suma de impuestos adicionales y comparar ambas sumas contra el total de origen.
4. Exigir que el receptor valide auxiliares, centros, terceros y períodos. Mostrar el campo y el servicio afectados. Aplicar correcciones autorizadas al comprobante y distinguirlas de los cambios permanentes de plantilla.
5. Probar cantidades múltiples, redondeos, cuenta vacía, impuesto duplicado, moneda incompatible y diferencia de un centavo.
