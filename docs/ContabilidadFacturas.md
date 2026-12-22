# Facturas de AgenciasNew en KOREX Contabilidad

## Puesta en marcha en pruebas

1. Aplique el actualizador del motor seleccionado en la base de AgenciasNew. Para una prueba aislada también puede ejecutar únicamente SQL/PostgreSQL/ContabilidadFacturas.sql o SQL/SqlServer/ContabilidadFacturas.sql según corresponda. En SQL Server use un cliente compatible con GO. La instalación deja la integración desactivada.
2. Configure en el servidor KOREX_ACCOUNTING_SOURCE con el valor exacto de la pantalla, por ejemplo `postgresql/agencias_qa` o `sqlserver/Agencias_Pruebas`. Cada instancia apunta a un único origen. KOREX_ACCOUNTING_URL es la URL base HTTPS de Contabilidad, sin la ruta de la API. Defina KOREX_ACCOUNTING_USER_ID con el identificador numérico del usuario autorizado en destino y KOREX_WEBHOOK_SECRET con el secreto compartido. Reinicie el servicio. No publique estas variables en el navegador.
3. En **Contabilidad → Configuración** elija **Confirmar antes de enviar**. Indique empresa destino, tipo de comprobante, cuentas de cartera y ventas, cuenta para cargos y centro de costo si aplica. Use los códigos reales de destino aprobados por el responsable contable. Registre excepciones por producto e impuestos secundarios, por ejemplo `product:TIQ` y `tax:IVA`. La tarifa principal ya está incluida en la venta.
4. Conceda acceso a Facturas y la acción `accounting.send` para enviar. Reserve `accounting.manage` para quien pueda configurar, corregir, enviar y conciliar. Verifique los permisos con el usuario operativo de cada sucursal.
5. Guarde una factura nueva en COP. Abra el asiento, verifique tercero, centro, débitos y créditos. Corrija y valide si es necesario. Confirme el envío. Coteje la referencia y cada partida en Contabilidad. Pruebe el modo automático solo tras validar la plantilla. En ese modo el primer intento se inicia al guardar.

## Selección de cuentas de KOREX

1. Abra **Contabilidad → Configuración** con permiso `accounting.manage`. Indique la empresa de destino y el tipo de documento.
2. Pulse la lupa junto a cartera, ventas, otros cargos o la cuenta de una regla de producto o impuesto. Busque por una parte del código o del nombre. La consulta muestra hasta 20 auxiliares activos por página, con su naturaleza y requisitos de tercero y centro de costo.
3. Seleccione una fila. AgenciasNew conserva el código, incluidos los ceros iniciales, y consulta el nombre en KOREX al abrir la plantilla. Puede escribir el código manualmente. Al guardar en modo de confirmación o automático se comprueban los códigos contra el catálogo. Si un código no es válido o el servicio no responde, la configuración anterior se conserva. Se puede desactivar la integración aunque KOREX esté desconectado.
4. Para corregir solo una factura, abra **Ver asiento** y utilice la lupa de la línea pendiente o rechazada. Revise el tercero y el centro de costo antes de confirmar el reenvío. El cambio individual no modifica la plantilla.

La operación firmada `ACCOUNT_LIST` utiliza la misma ruta y credenciales que la integración de facturas. Instale la versión actualizada del receptor de KOREX antes del emisor. No requiere tablas nuevas para el catálogo. Los códigos de cuenta admiten hasta 30 caracteres. El servicio comprueba el origen, el usuario de integración, la empresa, la base de destino y la licencia. Las consultas leen el plan de cuentas sin crear comprobantes ni reservar consecutivos.

## Terceros, centros de costo y tipos de comprobante

Con el permiso de administración contable, seleccione la empresa y abra la lupa del campo que desea configurar. La búsqueda consulta KOREX en el momento y muestra 20 resultados por página. La selección conserva el código o el documento exacto. El nombre se vuelve a consultar al abrir la plantilla.

| Catálogo | Búsqueda | Aplicación |
|---|---|---|
| Terceros | Documento, nombre o razón social | Tercero activo por regla o partida. En la plantilla, el campo vacío conserva el tercero del cliente de la factura. |
| Centros de costo | Código o nombre | Centro activo general, por regla o por partida. Una regla sin centro utiliza el de la plantilla. |
| Tipos de comprobante | Código, nombre o prefijo | Tipo de venta activo con numeración automática, en la plantilla o en un comprobante pendiente o rechazado. |

Al guardar una plantilla activa se verifican los valores contra el catálogo de la empresa seleccionada. Si la consulta falla, revise la conexión y reintente. La modalidad desactivada permite pausar el envío incluso si el servicio está fuera de línea.

Para cambiar un solo comprobante abra **Ver asiento**, seleccione el tipo y ajuste el tercero y el centro de cada línea. **Validar y guardar** conserva los cambios en ese comprobante. Revise los datos antes de confirmar el envío. El receptor valida nuevamente los maestros al contabilizar. La plantilla y los comprobantes ya procesados permanecen intactos.

El receptor admite las consultas firmadas `THIRD_PARTY_LIST`, `COST_CENTER_LIST` y `DOCUMENT_TYPE_LIST` en la misma ruta. Se requiere actualizar ambos aplicativos. No hay migraciones adicionales para estos catálogos.

## Seguimiento por comprobante

- Una factura asignada a KOREX queda excluida de la exportación a Zeus en los flujos de facturación integrados. Desactivar la modalidad pausa los envíos y conserva el historial. Revise la configuración previa de Zeus para las facturas nuevas antes de desactivar KOREX.
- Los cambios de plantilla se aplican a facturas nuevas. En un pendiente se puede volver a aplicar la plantilla y reemplazar las correcciones. Los importes provienen de la factura.
- Ante un rechazo explícito, corrija el asiento y use **Validar y reenviar**. Si se interrumpe el envío, busque la referencia en destino antes de cualquier reintento. Para liberar un envío sin respuesta se debe documentar la ausencia de registro y de procesamiento en curso. Si sigue en envío espere al menos dos minutos.
- La bandeja muestra el número de KOREX. El detalle indica la fecha de contabilización. Si se perdió la respuesta use **Consultar estado en KOREX**. La consulta solo lee la referencia y permite recuperar el recibo sin volver a crear un asiento. Si no aparece, verifique el destino y la evidencia antes de autorizar un reenvío.
- Los lotes anteriores sin confirmación individual requieren conciliación manual. No vuelva a enviarlos a la nueva ruta. Para facturas nuevas guarde de nuevo la configuración después de instalar la integración. El cambio de ruta bloquea los pendientes con una plantilla anterior para evitar cruzar destinos.

## Alcance de esta etapa

Un comprobante por factura de venta nueva en COP, incluidas reservas. Quedan fuera importaciones Excel, facturas históricas, recaudos, anulaciones y reversión automática. Los pendientes se atienden desde la bandeja. La ruta individual procesa ambas bases de Contabilidad. La importación de lotes existente es independiente.

## Configuración en KOREX Contabilidad

Instale los procedimientos spComprobanteGuardar y spComprobanteContabilizar del motor y la tabla AgencyReceipt del actualizador. Para una instalación existente con ambos procedimientos, la migración específica está en `SQL/Table/07_AgencyReceipt.sql` o `SQL/SqlServer/13_AgencyReceipt.sql`. La tabla conserva la referencia, la huella del contenido y el vínculo único con JournalEntry. Manténgala en las copias de seguridad.

| Variable de servidor | Valor |
|---|---|
| KOREX_AGENCY_SOURCE | El mismo motor y nombre de base que KOREX_ACCOUNTING_SOURCE en AgenciasNew |
| KOREX_AGENCY_TARGET | Motor y base de Contabilidad, por ejemplo `sqlserver/Contabilidad_Pruebas` o `postgresql/contabilidad_qa` |
| KOREX_AGENCY_COMPANY_ID | ID de la empresa activa configurada en la plantilla |
| KOREX_AGENCY_USER_ID | ID del usuario activo asignado a esa empresa, igual a KOREX_ACCOUNTING_USER_ID |
| KOREX_WEBHOOK_SECRET | Secreto compartido por las aplicaciones, distinto por entorno |

Reinicie el servidor. Requiere licencia vigente en la base seleccionada, un período abierto, tipo de documento con numeración automática y maestros activos. La firma de la licencia se valida con la configuración habitual de KOREX. La API no requiere una sesión interactiva. Exponga solo mediante HTTPS.

El POST firmado a `/api/interfaces/external/agency` usa la versión 1 con INVOICE o INVOICE_STATUS. La referencia se envía también en Idempotency-Key. El receptor guarda, contabiliza, verifica número, fecha, empresa y totales, y registra la referencia dentro de una transacción. Solo responde con el recibo tras confirmar la transacción. Una repetición idéntica devuelve el mismo asiento. Otra operación con igual referencia y contenido distinto queda bloqueada.

## Prueba reproducible

Defina QA_POSTGRES_DB y QA_SQLSERVER_DB con bases migradas de pruebas. La conexión SQL Server debe apuntar a esa misma base. Ejecute `node scripts/test-booking-invoices.cjs --accounting`. La prueba usa transacciones con reversión y simula el receptor en memoria. Los consecutivos internos de identidad pueden avanzar.

### Prueba integrada con bases reales

Desde el directorio de KOREX Contabilidad, con AgenciasNew como proyecto hermano y las dos variables de bases de prueba de origen configuradas, ejecute `node scripts/qa-agency.cjs postgresql` y `node scripts/qa-agency.cjs sqlserver`. Use exclusivamente servidores de QA. El script crea una base aislada por ejecución. PostgreSQL usa la conexión de AgenciasNew o QA_ACCOUNTING_PG_URL. SQL Server usa el servidor configurado de Contabilidad. QA_ACCOUNTING_REUSE permite reutilizar exclusivamente una base con el nombre generado por este script.

Se ejecutan el emisor y el manejador HTTP real con credenciales temporales en localhost. El origen revierte la transacción y el destino conserva los asientos de prueba. La licencia de ensayo se retira al finalizar. Se verifican errores de clasificación, permisos de origen y empresa, diferencias de centavos, doble envío y recuperación tras pérdida de respuesta. El ensayo no inicia el escritorio, no usa el receptor de lotes y no invoca exportaciones a Zeus.

### Prueba del catálogo sin contabilizar

Desde KOREX Contabilidad, con las mismas variables de QA, ejecute `node scripts/qa-agency.cjs postgresql --catalog` y `node scripts/qa-agency.cjs sqlserver --catalog`. El ensayo crea temporalmente auxiliares, terceros, centros y tipos de comprobante en las bases de QA y los retira al finalizar. Prueba la edición individual con una factura dentro de una transacción que se revierte sin enviarla. Comprueba búsqueda, paginación, exclusión de cuentas inactivas y de agrupación, rechazo de otra empresa, guardado y lectura de la plantilla. Revierte la configuración de origen y verifica que no cambie el número de asientos en destino.
