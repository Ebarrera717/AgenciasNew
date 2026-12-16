DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN 
        SELECT oid::regprocedure AS proc_name 
        FROM pg_proc 
        WHERE proname ILIKE 'spExportQuotation'
    LOOP
        EXECUTE 'DROP PROCEDURE ' || r.proc_name || '';
    END LOOP;
END $$;

CREATE OR REPLACE PROCEDURE public.spExportQuotation(
    Quotation_id TEXT,
	User_id INT,
	INOUT mensaje_resultado TEXT
)
LANGUAGE plpgsql
AS $$
/*
    AUTOR: Rubiel Gelis Guzman
    DESCRIPCIÓN: Generación de XML poblando TODAS las columnas de las tablas temporales con nombres explícitos en los SELECT.
*/
DECLARE
    v_xml TEXT;
    v_nombre_usuario TEXT;
	v_state   TEXT;
    v_msg     TEXT;
    v_context TEXT;
    v_line    TEXT;
    v_enviar_tipos_fac_hoteles VARCHAR(50) := '1';
BEGIN
    -- 1. Inicializar
    mensaje_resultado := '';

    Quotation_id := TRIM(BOTH ',' FROM TRIM(COALESCE(Quotation_id, '')));
    IF Quotation_id = '' THEN
        mensaje_resultado := 'ERROR: No se han proporcionado IDs de cotización válidos.';
        RETURN;
    END IF;

    -- 2. Validación estricta de usuario (PROHIBIDO asignar usuario por defecto)
    IF User_id IS NULL OR User_id <= 0 THEN
        mensaje_resultado := 'ERROR: No se pudo identificar el usuario que ejecuta la exportación. Por favor inicie sesión nuevamente.';
        RETURN;
    END IF;

    SELECT "name" INTO v_nombre_usuario FROM public."User" WHERE id = User_id;
    IF NOT FOUND THEN
        mensaje_resultado := 'ERROR: El usuario que ejecuta la exportación no existe en el sistema. Por favor inicie sesión nuevamente.';
        RETURN;
    END IF;

    -- 3. Crear Tablas Temporales (ESQUEMA COMPLETO)
    CREATE TEMP TABLE IF NOT EXISTS Cotizacion (
		id INT GENERATED ALWAYS AS IDENTITY,
		cd_sucursal VARCHAR(250),
		ds_sucursal VARCHAR(250),
		cd_implante VARCHAR(250),
		ds_implante VARCHAR(250),
		cd_consecutivo VARCHAR(250),
		cd_usuario VARCHAR(250),
		dt_fechacont TIMESTAMP ,
		dt_fecha TIMESTAMP ,
		cd_usuarioAct VARCHAR(250),
		dt_fechaAct TIMESTAMP ,
		cd_tercero_codigo VARCHAR(250) ,
		ds_tercero_nombre VARCHAR(250) ,
		cd_cliente_codigo VARCHAR(250) ,
		ds_cliente_nombre VARCHAR(250) ,
		ds_cliente_dir VARCHAR(250) ,
		ds_cliente_ciudad VARCHAR(250) ,
		ds_cliente_tel VARCHAR(250) ,
		ds_cliente_dirdesp VARCHAR(250) ,
		ds_cliente_email VARCHAR(250) ,
		ds_cliente_contacto VARCHAR(250) ,
		ds_cliente_contacto_email VARCHAR(250) ,
		cd_monedas_IATA VARCHAR(250),
		cd_vendedor VARCHAR(250) ,
		cd_tiqueteador VARCHAR(250) ,
		bn_anexo BYTEA ,
		am_tcambio DECIMAL ,
		am_tcambiousd DECIMAL ,
		cd_cencosto VARCHAR(250) ,
		ds_observacion VARCHAR(8000) ,
		ds_Campo_libre1 VARCHAR(500) ,
		ds_Campo_libre2 VARCHAR(500) ,
		cd_tipoventa VARCHAR(250),
		in_estado INT ,
		dt_vence TIMESTAMP ,
		cd_Etapa VARCHAR(250),
		ds_seguimiento_etapa VARCHAR(500) ,
		bl_ManejaOpciones BIT(1) DEFAULT B'0',
		in_NumeroOpciones INT ,
		bl_CerrarCotizacion BIT(1) DEFAULT B'0',
		in_OpcionSeleccionada INT ,
		bl_grupos BIT(1) DEFAULT B'0',
		gk_sabre VARCHAR(250) ,
		cd_Especialista VARCHAR(250),
		cd_TipoFormaPagoProveedor VARCHAR(250),
		cd_MedioReservacion VARCHAR(250),
		bl_bloqueada BIT(1) DEFAULT B'0',
		cd_usuario_Bloqueo VARCHAR(250),
		ds_AlertaSolicitud VARCHAR(8000) ,
		bl_comisiona BIT(1) DEFAULT B'0',
		ds_FormaDePago VARCHAR(500) ,
		ds_records VARCHAR(250) ,
		bl_entregadoCliente BIT(1) DEFAULT B'0',
		dt_entregadoCliente TIMESTAMP ,
		id_sys_entidades INT ,
		cd_MonedaPagoDestino VARCHAR(250) ,
		cd_FormaPagoDestino VARCHAR(250) ,
		ds_DocumentoPagoDestino VARCHAR(250) ,
		dt_CheckInPagoDestino TIMESTAMP ,
		dt_CheckOutPagoDestino TIMESTAMP ,
		bl_fechaPagoDestino BIT(1) DEFAULT B'0',
		ds_hotelTieneTiquete VARCHAR(20),
		ds_GDS VARCHAR(20),
		cd_Evento VARCHAR(250),
        orig_id_ref INT
    ) ON COMMIT DROP;

	CREATE TEMP TABLE IF NOT EXISTS CotizacionServicios(
		id INT GENERATED ALWAYS AS IDENTITY,
		cd_TiposConceptFac VARCHAR(250),
		cd_ConceptoFacturacion VARCHAR(250),
		cd_TiposServicio VARCHAR(250) ,
		cd_Cotizacion VARCHAR(250) ,
		cd_fac_factura VARCHAR(250) ,
		cd_fac_remision VARCHAR(250) ,
		cd_proveedores VARCHAR(250) ,
		ds_tiposervnm VARCHAR(250) ,
		cd_prov_hotel VARCHAR(250) ,
		cd_prov_car VARCHAR(250) ,
		cd_prov_air VARCHAR(250) ,
		ds_destino VARCHAR(250) ,
		ds_servicio VARCHAR(500) ,
		ds_descrip VARCHAR(4000) ,
		ds_paxname VARCHAR(250) ,
		ds_paxape VARCHAR(250) ,
		cd_paxtype VARCHAR(250) ,
		in_nacionalidad INT ,
		cd_voucher VARCHAR(250) ,
		in_cantpax INT ,
		dt_llegada TIMESTAMP ,
		dt_salida TIMESTAMP ,
		cd_cencosto VARCHAR(250) ,
		cd_auxiliar VARCHAR(250) ,
		cd_item VARCHAR(250) ,
		am_valorprov DECIMAL ,
		cd_monedaprov VARCHAR(250) ,
		ds_InfoAdicional VARCHAR(8000) ,
		cd_carrental VARCHAR(250) ,
		cd_hoteles VARCHAR(250) ,
		bl_anulado BIT(1) DEFAULT B'0' ,
		cd_tiquete VARCHAR(250) ,
		cd_fuente_anul VARCHAR(20) ,
		cd_serie_anul VARCHAR(20) ,
		cd_consecutivo_anul VARCHAR(50) ,
		cd_usuario_anul VARCHAR(250),
		cd_sucursal_anul VARCHAR(250) ,
		cd_implante_anul VARCHAR(250) ,
		am_basecomisionable DECIMAL ,
		am_porcomision NUMERIC(8, 4) ,
		cd_voucherPrefijo VARCHAR(250) ,
		bl_notdomicilionacional BIT(1) DEFAULT B'0' ,
		Valor_Comision DECIMAL ,
		Valor_Recaudo DECIMAL ,
		dias_recaudo INT ,
		ds_paxClasificacion VARCHAR(50) ,
		cd_tipoplan VARCHAR(250) ,
		cd_acomodacion VARCHAR(250) ,
		in_dias INT ,
		in_noches INT ,
		ds_records VARCHAR(250) ,
		cd_GrConcepto VARCHAR(250) ,
		in_diasSrv INT ,
		in_nochesSrv INT ,
		cd_Especialista VARCHAR(250),
		am_porcentaje_descuento NUMERIC(8, 4) ,
		am_valor_descuento DECIMAL ,
		ds_motivo_descuento VARCHAR(1000) ,
		cd_cargosdesc_descuento VARCHAR(250) ,
		in_NumeroOpcion INT ,
		dt_FechaSalidaSrv TIMESTAMP ,
		dt_FechaLlegadaSrv TIMESTAMP ,
		cd_localizador VARCHAR(250) ,
		cd_voucherpax VARCHAR(250) ,
		am_basecomisionableprov DECIMAL ,
		am_porcomisionprov NUMERIC(8, 4) ,
		cd_NumeFac VARCHAR(250) ,
		dt_VenceFac TIMESTAMP ,
		cd_AcomodacionSrv VARCHAR(250) ,
		cd_TipoPlanSrv VARCHAR(250) ,
		in_habitaciones INT ,
		in_habitacionesSrv INT ,
		cd_Consecutivo_VARiablesAdicionales VARCHAR(50) ,
		cd_confirmacion VARCHAR(250) ,
		ds_confirmadopor VARCHAR(250) ,
		cd_paxidentificacion VARCHAR(250) ,
		bl_politicaCancelacion BIT(1) DEFAULT B'0' ,
		dt_politicaCancelacion TIMESTAMP ,
		cd_tipoHabitacionacion VARCHAR(250) ,
		cd_fac_facturaComision VARCHAR(250) ,
		cd_fac_remisionComision VARCHAR(250) ,
		cd_TarjetaAsistencia VARCHAR(250) ,
		cd_Regiones VARCHAR(250) ,
		Iden_GDS INT ,
		id_sys_entidades INT ,
		ds_TipoAuto VARCHAR(250) ,
		ds_Origen VARCHAR(250) ,
		ds_DirOrigen VARCHAR(250) ,
		ds_DirDestino VARCHAR(250) ,
		ds_TipoTarifa VARCHAR(250) ,
		am_ValorUSD DECIMAL ,
		ds_NoVuelo VARCHAR(250) ,
		ds_Vehiculo VARCHAR(250) ,
		ds_Placa VARCHAR(250) ,
		ds_CategoriaVehiculo VARCHAR(250) ,
		ds_NombreConductor VARCHAR(250) ,
		ds_telefono VARCHAR(250) ,
		ds_IdiomaConductor VARCHAR(250) ,
		cd_MonedaSrv VARCHAR(250) ,
		cd_TipoServicio VARCHAR(250) ,
		cd_Aerolinea VARCHAR(250) ,
		in_EdadPax INT ,
		am_PorFacParcial NUMERIC(8, 4) ,
		ds_GDS VARCHAR(250) ,
		dt_fechaficheroBBVA TIMESTAMP ,
		bl_tiquete BIT(1) DEFAULT B'0' ,
		am_basedescuento DECIMAL ,
		am_pordescuento NUMERIC(18, 4) ,
		cd_CotizacionServicios_Depende VARCHAR(250),
        orig_id_ref INT,
		orig_id_quotationref INT,
		mainTaxId INT
	) ON COMMIT DROP;

	CREATE TEMP TABLE IF NOT EXISTS CotizacionServicios_PaxAdicional(
		id INT GENERATED ALWAYS AS IDENTITY,
		cd_Cotizacion VARCHAR(25),
		cd_CotizacionServicios VARCHAR(25),
		ds_paxape VARCHAR(30),
		ds_paxname VARCHAR(30),
		ds_paxprefix CHAR(25),
		ds_paxClasificacion CHAR(25),
		cd_voucherpax VARCHAR(25),
		cd_paxidentificacion VARCHAR(25),
		in_edad INT,
		cd_tiquete CHAR(50)
	) ON COMMIT DROP;

	CREATE TEMP TABLE IF NOT EXISTS CotizacionServicios_VariableAdicional(
		id INT GENERATED ALWAYS AS IDENTITY,
		cd_Cotizacion VARCHAR(25),
		cd_CotizacionServicios VARCHAR(25),
		ds_maestro VARCHAR(25), 
		ds_VariableAdicional VARCHAR(25),
		ds_valor VARCHAR(500),
		cd_codigo CHAR(25)
	) ON COMMIT DROP;

	CREATE TEMP TABLE IF NOT EXISTS CotizacionCargos(
		id INT GENERATED ALWAYS AS IDENTITY,
		cd_CotizacionServicios VARCHAR(25) ,
		cd_CotizacionCargos VARCHAR(25),
		cd_cargosdesc VARCHAR(25) ,
		ds_cargonm VARCHAR(50) ,
		bl_noshow BIT(1) DEFAULT B'0' ,
		am_contado DECIMAL ,
		am_credito DECIMAL ,
		am_valor DECIMAL GENERATED ALWAYS AS (am_contado + am_credito) STORED,
		am_contado_ME DECIMAL ,
		am_credito_ME DECIMAL ,
		am_valor_ME DECIMAL GENERATED ALWAYS AS (am_contado_ME + am_credito_ME) STORED,
        orig_id_ref INT,
		cd_Cotizacion VARCHAR(25) 
	) ON COMMIT DROP;

	CREATE TEMP TABLE IF NOT EXISTS CotizacionImpuestos(
		id INT GENERATED ALWAYS AS IDENTITY,
		cd_CotizacionCargos VARCHAR(25),
		cd_CotizacionImpuestos VARCHAR(25),
		cd_ImpRet VARCHAR(25),
		ds_Impas VARCHAR(50),
		cd_impcta VARCHAR(16),
		am_porcentaje DECIMAL,
		bl_contabilizar BIT(1) DEFAULT B'0' ,
		am_contado DECIMAL,
		am_credito DECIMAL,
		am_valor DECIMAL GENERATED ALWAYS AS (am_contado + am_credito) STORED,
		am_contado_ME DECIMAL,
		am_credito_ME DECIMAL,
		am_valor_ME DECIMAL GENERATED ALWAYS AS (am_contado_ME + am_credito_ME) STORED,
		cd_CotizacionServicios VARCHAR(25),
		cd_Cotizacion VARCHAR(25)
	) ON COMMIT DROP;

	CREATE TEMP TABLE IF NOT EXISTS Fac_Servicios_TiposFacturacionHoteles(
		id INT GENERATED ALWAYS AS IDENTITY,
		cd_Cotizacion varchar(25),
		cd_CotizacionServicios varchar(25),
		cd_TiposFacturacionHoteles varchar(25),
		cd_cargosdesc varchar(25),
		in_cantidad INT,
		am_contado DECIMAL,
		am_credito DECIMAL,
		am_valor DECIMAL,
		ds_cargonm varchar(50) NULL
	) ON COMMIT DROP;

	CREATE TEMP TABLE IF NOT EXISTS CotizacionServicios_TipoProv(
		id INT GENERATED ALWAYS AS IDENTITY,
		cd_Cotizacion varchar(25),
		cd_CotizacionServicios varchar(25),
		cd_TipoProveedores varchar(25),
		ds_TipoProveedores varchar(60),
		cd_proveedores varchar(25),
		ds_proveedores varchar(250)
	) ON COMMIT DROP;

	CREATE TEMP TABLE IF NOT EXISTS CotizacionServiciosFormasPago(
		id INT GENERATED ALWAYS AS IDENTITY,
		cd_Cotizacion VARCHAR(25),
		cd_CotizacionServicios VARCHAR(25),
		cd_codigo VARCHAR(25),
		ds_FPnm VARCHAR(100),
		bl_FPrepresenta BIT(1) DEFAULT B'0',
		id_TarjetasCredito INT,
		cd_tccode VARCHAR(10),
		ds_tcnumber VARCHAR(16),
		ds_tcvoucher VARCHAR(25),
		cd_idbanco VARCHAR(25),
		ds_cheque VARCHAR(30),
		ds_referencia VARCHAR(50),
		am_valor DECIMAL,
		ds_tcexp VARCHAR(7),
		ds_plaza VARCHAR(25),
		ds_Poliza VARCHAR(20),
		ds_PolAnexo VARCHAR(20),
		am_valor_ME DECIMAL DEFAULT 0,
		ds_tcautorizacion VARCHAR(25),
		in_tccuotas INT
	) ON COMMIT DROP;

    -- 4. Poblar Tablas Temporales (POBLANDO TODAS LAS COLUMNAS CON NOMBRES EXPLÍCITOS)
    
    INSERT INTO Cotizacion (
        cd_sucursal, ds_sucursal, cd_implante, ds_implante, cd_consecutivo, cd_usuario, dt_fechacont, dt_fecha, 
        cd_usuarioAct, dt_fechaAct, cd_tercero_codigo, ds_tercero_nombre, cd_cliente_codigo, 
        ds_cliente_nombre, ds_cliente_dir, ds_cliente_ciudad, ds_cliente_tel, ds_cliente_dirdesp, 
        ds_cliente_email, ds_cliente_contacto, ds_cliente_contacto_email, cd_monedas_IATA, 
        cd_vendedor, cd_tiqueteador, bn_anexo, am_tcambio, am_tcambiousd, cd_cencosto, 
        ds_observacion, ds_Campo_libre1, ds_Campo_libre2, cd_tipoventa, in_estado, 
        dt_vence, cd_Etapa, ds_seguimiento_etapa, bl_ManejaOpciones, in_NumeroOpciones, 
        bl_CerrarCotizacion, in_OpcionSeleccionada, bl_grupos, gk_sabre, cd_Especialista, 
        cd_TipoFormaPagoProveedor, cd_MedioReservacion, bl_bloqueada, cd_usuario_Bloqueo, 
        ds_AlertaSolicitud, bl_comisiona, ds_FormaDePago, ds_records, bl_entregadoCliente, 
        dt_entregadoCliente, id_sys_entidades, cd_MonedaPagoDestino, cd_FormaPagoDestino, 
        ds_DocumentoPagoDestino, dt_CheckInPagoDestino, dt_CheckOutPagoDestino, 
        bl_fechaPagoDestino, ds_hotelTieneTiquete, ds_GDS, cd_Evento, orig_id_ref
    )
    SELECT 
        COALESCE(b.code, '') as cd_sucursal, 
        NULLIF(COALESCE(b.name, ''), '') as ds_sucursal, 
        COALESCE(i.code, '') as cd_implante, 
        NULLIF(COALESCE(i.name, ''), '') as ds_implante, 
        COALESCE(
            CASE 
                WHEN TRIM(COALESCE(q."internalNumber", '')) ~ '^[0-9]+$' THEN LPAD(TRIM(q."internalNumber"), 8, '0')
                WHEN NULLIF(TRIM(COALESCE(q."internalNumber", '')), '') IS NOT NULL THEN SUBSTRING(TRIM(q."internalNumber"), 1, 8)
                ELSE LPAD(q."id"::text, 8, '0')
            END,
            LPAD(q."id"::text, 8, '0')
        ) as cd_consecutivo, 
        public."fnQuitarEspeciales"(v_nombre_usuario) as cd_usuario,
        q.date as dt_fechacont, 
        q.date as dt_fecha,
        public."fnQuitarEspeciales"(v_nombre_usuario) as cd_usuarioAct, 
        q.date as dt_fechaAct, 
        COALESCE(c.document, '') as cd_tercero_codigo, 
        public."fnQuitarEspeciales"(c.name) as ds_tercero_nombre, 
        COALESCE(c.document, '') as cd_cliente_codigo,
        public."fnQuitarEspeciales"(c.name) as ds_cliente_nombre, 
        public."fnQuitarEspeciales"(COALESCE(c.address, '')) as ds_cliente_dir, 
        '' as ds_cliente_ciudad, 
        public."fnQuitarEspeciales"(COALESCE(c."contactInfo", '')) as ds_cliente_tel, 
        '' as ds_cliente_dirdesp, 
        COALESCE(u.email, '') as ds_cliente_email, 
        public."fnQuitarEspeciales"(c.name) as ds_cliente_contacto, 
        '' as ds_cliente_contacto_email, 
        q.currency as cd_monedas_IATA,
        COALESCE(s.code, '') as cd_vendedor, 
        public."fnQuitarEspeciales"(COALESCE(t.code, '')) as cd_tiqueteador, 
        NULL as bn_anexo, 
        q."exchangeRate" as am_tcambio, 
        q."exchangeRate" as am_tcambiousd, 
        '' as cd_cencosto,
        public."fnQuitarEspeciales"(COALESCE(q."observations", '')) as ds_observacion, 
        '' as ds_Campo_libre1, 
        '' as ds_Campo_libre2, 
        '' as cd_tipoventa, 
        1 as in_estado, 
        CASE
            WHEN q."dueDate" IS NOT NULL AND DATE(q."dueDate") > DATE(q.date) THEN q."dueDate"
            WHEN COALESCE(c."creditDays", 0) > 0 THEN q.date + (COALESCE(c."creditDays", 0) * INTERVAL '1 day')
            ELSE COALESCE(q."dueDate", q.date)
        END as dt_vence, 
        '' as cd_Etapa, 
        '' as ds_seguimiento_etapa, 
        B'0' as bl_ManejaOpciones, 
        0 as in_NumeroOpciones, 
        B'0' as bl_CerrarCotizacion, 
        0 as in_OpcionSeleccionada, 
        B'0' as bl_grupos, 
        '' as gk_sabre, 
        '' as cd_Especialista, 
        '' as cd_TipoFormaPagoProveedor, 
        '' as cd_MedioReservacion, 
        B'0' as bl_bloqueada, 
        '' as cd_usuario_Bloqueo, 
        '' as ds_AlertaSolicitud, 
        B'0' as bl_comisiona, 
        COALESCE((
            SELECT string_agg(DISTINCT qpmt."paymentMethod", ', ' ORDER BY qpmt."paymentMethod")
            FROM public."QuotationProduct" qp2
            JOIN public."QuotationProductPayment" qpmt ON qpmt."quotationProductId" = qp2.id
            WHERE qp2."quotationId" = q.id
              AND qpmt."paymentMethod" IS NOT NULL
              AND qpmt."paymentMethod" <> ''
        ), '') as ds_FormaDePago, 
        SUBSTRING(public."fnQuitarEspeciales"(COALESCE(q."reservationCode", '')), 1, 25) as ds_records, 
        B'0' as bl_entregadoCliente, 
        q.date as dt_entregadoCliente, 
        65 as id_sys_entidades, 
        '' as cd_MonedaPagoDestino, 
        '' as cd_FormaPagoDestino, 
        '' as ds_DocumentoPagoDestino, 
        q.date as dt_CheckInPagoDestino, 
        q.date as dt_CheckOutPagoDestino, 
        B'0' as bl_fechaPagoDestino, 
        '' as ds_hotelTieneTiquete, 
        '' as ds_GDS, 
        '' as cd_Evento, 
        q.id as orig_id_ref
    FROM public."Quotation" q
    LEFT JOIN public."Client" c ON q."clientId" = c.id
    LEFT JOIN public."Branch" b ON q."branchId" = b.id
    LEFT JOIN public."Implant" i ON q."implantId" = i.id
    LEFT JOIN public."Seller" s ON q."sellerId" = s.id
    LEFT JOIN public."TicketPrinter" t ON q."ticketPrinterId" = t.id
    LEFT JOIN public."User" u ON q."userId" = u.id -- Traer email del usuario creador
    WHERE q.id = ANY(string_to_array(Quotation_id, ',')::int[]);

    INSERT INTO CotizacionServicios (
        cd_TiposConceptFac, cd_ConceptoFacturacion, cd_TiposServicio, cd_Cotizacion,
        cd_fac_factura, cd_fac_remision, cd_proveedores, ds_tiposervnm, cd_prov_hotel,
        cd_prov_car, cd_prov_air, ds_destino, ds_servicio, ds_descrip, ds_paxname,
        ds_paxape, cd_paxtype, in_nacionalidad, cd_voucher, in_cantpax, dt_llegada,
        dt_salida, cd_cencosto, cd_auxiliar, cd_item, am_valorprov, cd_monedaprov,
        ds_InfoAdicional, cd_carrental, cd_hoteles, bl_anulado, cd_tiquete,
        cd_fuente_anul, cd_serie_anul, cd_consecutivo_anul, cd_usuario_anul,
        cd_sucursal_anul, cd_implante_anul, am_basecomisionable, am_porcomision,
        cd_voucherPrefijo, bl_notdomicilionacional, Valor_Comision, Valor_Recaudo,
        dias_recaudo, ds_paxClasificacion, cd_tipoplan, cd_acomodacion, in_dias,
        in_noches, ds_records, cd_GrConcepto, in_diasSrv, in_nochesSrv, cd_Especialista,
        am_porcentaje_descuento, am_valor_descuento, ds_motivo_descuento,
        cd_cargosdesc_descuento, in_NumeroOpcion, dt_FechaSalidaSrv, dt_FechaLlegadaSrv,
        cd_localizador, cd_voucherpax, am_basecomisionableprov, am_porcomisionprov,
        cd_NumeFac, dt_VenceFac, cd_AcomodacionSrv, cd_TipoPlanSrv, in_habitaciones,
        in_habitacionesSrv, cd_Consecutivo_VARiablesAdicionales, cd_confirmacion,
        ds_confirmadopor, cd_paxidentificacion, bl_politicaCancelacion,
        dt_politicaCancelacion, cd_tipoHabitacionacion, cd_fac_facturaComision,
        cd_fac_remisionComision, cd_TarjetaAsistencia, cd_Regiones, Iden_GDS, id_sys_entidades,
        ds_TipoAuto, ds_Origen, ds_DirOrigen, ds_DirDestino, ds_TipoTarifa, am_ValorUSD,
        ds_NoVuelo, ds_Vehiculo, ds_Placa, ds_CategoriaVehiculo, ds_NombreConductor,
        ds_telefono, ds_IdiomaConductor, cd_MonedaSrv, cd_TipoServicio, cd_Aerolinea,
        in_EdadPax, am_PorFacParcial, ds_GDS, dt_fechaficheroBBVA, bl_tiquete,
        am_basedescuento, am_pordescuento, cd_CotizacionServicios_Depende, 
		orig_id_ref, orig_id_quotationref, mainTaxId
    )
    SELECT 
        COALESCE(pr."type", '') as cd_TiposConceptFac, 
        COALESCE(NULLIF(TRIM(pr."billingConcept"), ''), NULLIF(TRIM(pr.code), ''), '') as cd_ConceptoFacturacion, 
        COALESCE(NULLIF(TRIM(qp."serviceType"), ''), '') as cd_TiposServicio, 
        q.cd_consecutivo as cd_Cotizacion,
        '' as cd_fac_factura, 
        '' as cd_fac_remision, 
        COALESCE(prov.code, prov.name, '') as cd_proveedores, 
        COALESCE(qp."serviceType", '') as ds_tiposervnm, 
        '' as cd_prov_hotel,
        '' as cd_prov_car, 
        '' as cd_prov_air, 
        COALESCE(qp.destination, '') as ds_destino, 
        COALESCE(NULLIF(TRIM(qp.servicios), ''), NULLIF(TRIM(qp.descripcion), ''), NULLIF(TRIM(pr.description), ''), '') as ds_servicio, 
        COALESCE(NULLIF(TRIM(qp.descripcion), ''), NULLIF(TRIM(pr.description), ''), '') as ds_descrip, 
		SUBSTRING(COALESCE(
	        NULLIF(TRIM(qpp.firstName), ''),
	        CASE 
	            WHEN qpp.name IS NULL OR TRIM(qpp.name) = '' THEN ''
	            WHEN TRIM(qpp.name) NOT LIKE '% %' THEN TRIM(qpp.name)
	            ELSE COALESCE(arr[1], '')
	        END
	    ), 1, 20) AS ds_paxname,
	    SUBSTRING(COALESCE(
	        NULLIF(TRIM(qpp.lastName), ''),
	        CASE 
	            WHEN qpp.name IS NULL OR TRIM(qpp.name) = '' THEN ''
	            WHEN TRIM(qpp.name) NOT LIKE '% %' THEN ''
	            ELSE COALESCE(arr[2], '')
	        END
	    ), 1, 20) AS ds_paxape,
        CASE 
	        WHEN TRIM(qpp.name) LIKE '% %' THEN SUBSTRING(COALESCE(arr[3], ''), 1, 3)
	        ELSE ''
	    END as cd_paxtype, 
        COALESCE(qp."inNationality", 1) as in_nacionalidad, 
        '' as cd_voucher, 
        qp.quantity as in_cantpax, 
        COALESCE(qp."checkInDate", q.dt_fecha) as dt_llegada,
        COALESCE(qp."checkOutDate", qp."checkInDate", q.dt_fecha) as dt_salida, 
        '' as cd_cencosto, 
        '' as cd_auxiliar, 
        '' as cd_item, 
        (
            COALESCE(qp.price, 0) +
            COALESCE((
                SELECT SUM(qpt2."explicitAmount")
                FROM public."QuotationProductTax" qpt2
                JOIN public."ChargeAndTax" ct2 ON ct2.id = qpt2."chargeAndTaxId"
                LEFT JOIN public."ChargeAndTax" target_ct ON target_ct.id = ct2."targetTaxId"
                WHERE qpt2."quotationProductId" = qp.id
                  AND qpt2."isMain" = false
                  AND ct2."targetTaxId" IS NOT NULL
                  AND (
                      target_ct.type = 'PRINCIPAL' OR target_ct."isEditable" = false OR target_ct.code = 'TAR' OR target_ct.name ILIKE '%TARIFA%' OR target_ct.id = qp."mainTaxId"
                  )
            ), 0)
        ) as am_valorprov, 
        qt.currency as cd_monedaprov,
        '' as ds_InfoAdicional, 
        '' as cd_carrental, 
        COALESCE(pre."code",'') as cd_hoteles, 
        B'0' as bl_anulado, 
        '' as cd_tiquete,
        '' as cd_fuente_anul, 
        '' as cd_serie_anul, 
        '' as cd_consecutivo_anul, 
        '' as cd_usuario_anul,
        '' as cd_sucursal_anul, 
        '' as cd_implante_anul, 
        0 as am_basecomisionable, 
        0 as am_porcomision,
        '' as cd_voucherPrefijo, 
        B'0' as bl_notdomicilionacional, 
        0 as Valor_Comision, 
        0 as Valor_Recaudo,
        0 as dias_recaudo, 
        CASE 
	        WHEN TRIM(qpp.name) LIKE '% %' THEN COALESCE(arr[4], '')
	        ELSE ''
	    END  as ds_paxClasificacion, 
        '' as cd_tipoplan, 
        '' as cd_acomodacion, 
        COALESCE(NULLIF(qp.nights, 0), GREATEST(ABS(DATE(COALESCE(qp."checkOutDate", qp."checkInDate", q.dt_fecha)) - DATE(COALESCE(qp."checkInDate", q.dt_fecha))), 1)) as in_dias,
        COALESCE(NULLIF(qp.nights, 0), GREATEST(ABS(DATE(COALESCE(qp."checkOutDate", qp."checkInDate", q.dt_fecha)) - DATE(COALESCE(qp."checkInDate", q.dt_fecha))), 1)) as in_noches, 
        SUBSTRING(public."fnQuitarEspeciales"(COALESCE(NULLIF(TRIM(qp."reservationCode"), ''), NULLIF(TRIM(qt."reservationCode"), ''), '')), 1, 25) as ds_records, 
        '' as cd_GrConcepto, 
        COALESCE(NULLIF(qp.nights, 0), GREATEST(ABS(DATE(COALESCE(qp."checkOutDate", qp."checkInDate", q.dt_fecha)) - DATE(COALESCE(qp."checkInDate", q.dt_fecha))), 1)) as in_diasSrv, 
        COALESCE(NULLIF(qp.nights, 0), GREATEST(ABS(DATE(COALESCE(qp."checkOutDate", qp."checkInDate", q.dt_fecha)) - DATE(COALESCE(qp."checkInDate", q.dt_fecha))), 1)) as in_nochesSrv, 
        '' as cd_Especialista,
        0 as am_porcentaje_descuento, 
        0 as am_valor_descuento, 
        '' as ds_motivo_descuento,
        '' as cd_cargosdesc_descuento, 
        0 as in_NumeroOpcion, 
        COALESCE(qp."checkInDate", q.dt_fecha) as dt_FechaSalidaSrv, 
        COALESCE(qp."checkOutDate", qp."checkInDate", q.dt_fecha) as dt_FechaLlegadaSrv,
        SUBSTRING(public."fnQuitarEspeciales"(COALESCE(NULLIF(TRIM(qp."reservationCode"), ''), NULLIF(TRIM(qt."reservationCode"), ''), '')), 1, 25) as cd_localizador, 
        '' as cd_voucherpax, 
        0 as am_basecomisionableprov, 
        0 as am_porcomisionprov,
        COALESCE(qp."providerInvoice", '') as cd_NumeFac, 
        COALESCE(qp."providerDueDate", qp."checkInDate", q.dt_fecha) as dt_VenceFac, 
        '' as cd_AcomodacionSrv, 
        '' as cd_TipoPlanSrv, 
        1 as in_habitaciones,
        1 as in_habitacionesSrv, 
        'Q' || LPAD(qp."id"::text, 7, '0') as cd_Consecutivo_VARiablesAdicionales, 
        SUBSTRING(public."fnQuitarEspeciales"(COALESCE(NULLIF(TRIM(qp."reservationCode"), ''), NULLIF(TRIM(qt."reservationCode"), ''), '')), 1, 25) as cd_confirmacion,
        '' as ds_confirmadopor, 
        COALESCE(qpp.document,'') as cd_paxidentificacion, 
        B'0' as bl_politicaCancelacion,
        q.dt_fecha as dt_politicaCancelacion, 
        '' as cd_tipoHabitacionacion, 
        '' as cd_fac_facturaComision,
        '' as cd_fac_remisionComision, 
        '' as cd_TarjetaAsistencia, 
        '' as cd_Regiones, 
        0 as Iden_GDS, 
        109 as id_sys_entidades,
        '' as ds_TipoAuto, 
        '' as ds_Origen, 
        '' as ds_DirOrigen, 
        '' as ds_DirDestino, 
        '' as ds_TipoTarifa, 
        0 as am_ValorUSD,
        '' as ds_NoVuelo, 
        '' as ds_Vehiculo, 
        '' as ds_Placa, 
        '' as ds_CategoriaVehiculo, 
        '' as ds_NombreConductor,
        '' as ds_telefono, 
        '' as ds_IdiomaConductor, 
        qt.currency as cd_MonedaSrv, 
        '' as cd_TipoServicio, 
        '' as cd_Aerolinea,
        0 as in_EdadPax, 
        0 as am_PorFacParcial, 
        '' as ds_GDS, 
        q.dt_fecha as dt_fechaficheroBBVA, 
        B'0' as bl_tiquete,
        0 as am_basedescuento, 
        0 as am_pordescuento, 
        '' as cd_CotizacionServicios_Depende, 
        qp.id as orig_id_ref,
		q.orig_id_ref as orig_id_quotationref,
		qp."mainTaxId" as mainTaxId
    FROM public."QuotationProduct" qp
	JOIN public."Quotation" qt ON qp."quotationId" = qt.id
    JOIN public."Product" pr ON qp."productId" = pr.id
    JOIN Cotizacion q ON qp."quotationId" = q.orig_id_ref
    LEFT JOIN public."Provider" prov ON qp."providerId" = prov."id"
	LEFT JOIN public."Prestadora" pre ON pre."id" = qp."prestadoraId"
	LEFT JOIN LATERAL ( 
        SELECT 
            COALESCE(pp.id, 999999) as id,
            COALESCE(NULLIF(TRIM(pp."firstName"), ''), NULLIF(TRIM(qp."passengerFirstName"), ''), NULLIF(TRIM(qt."passengerFirstName"), '')) as firstName,
            COALESCE(NULLIF(TRIM(pp."lastName"), ''), NULLIF(TRIM(qp."passengerLastName"), ''), NULLIF(TRIM(qt."passengerLastName"), '')) as lastName,
            COALESCE(pp.name, qp.passenger, '') as name,
            COALESCE(pp.document, '') as document,
            regexp_split_to_array(TRIM(COALESCE(pp.name, qp.passenger, '')), '\s+') AS arr
        FROM (SELECT 1) dummy
        LEFT JOIN public."QuotationProductPassenger" pp ON pp."quotationProductId" = qp.id
        ORDER BY pp.id NULLS LAST
        LIMIT 1
    ) qpp ON true;

    --INSERT INTO CotizacionServicios_PaxAdicional (
    --    cd_Cotizacion, cd_CotizacionServicios, ds_paxape, ds_paxname, ds_paxprefix,
    --    ds_paxClasificacion, cd_voucherpax, cd_paxidentificacion, in_edad, cd_tiquete
    --)
    --SELECT 
    --    cs.cd_Cotizacion, 
    --    cs.cd_Consecutivo_VARiablesAdicionales as cd_CotizacionServicios, 
    --    '' as ds_paxape, 
    --    p.name as ds_paxname, 
    --    '' as ds_paxprefix, 
    --    '' as ds_paxClasificacion, 
    --    '' as cd_voucherpax, 
    --    p.document as cd_paxidentificacion, 
    --    0 as in_edad, 
    --    '' as cd_tiquete
    --FROM public."QuotationProductPassenger" p
    --JOIN CotizacionServicios cs ON p."quotationProductId" = cs.orig_id_ref;

	INSERT INTO CotizacionServicios_PaxAdicional (
				cd_Cotizacion,cd_CotizacionServicios, ds_paxape, ds_paxname, ds_paxprefix,
				ds_paxClasificacion, cd_voucherpax, cd_paxidentificacion,in_edad, cd_tiquete
	)
	SELECT 
	    cs.cd_Cotizacion, 
	    cs.cd_Consecutivo_VARiablesAdicionales AS cd_CotizacionServicios, 
	    SUBSTRING(COALESCE(
	        NULLIF(TRIM(p."lastName"), ''),
	        CASE 
	            WHEN p.name IS NULL OR TRIM(p.name) = '' THEN ''
	            WHEN TRIM(p.name) NOT LIKE '% %' THEN ''
	            ELSE COALESCE(arr[2], '')
	        END
	    ), 1, 30) AS ds_paxape,
	    SUBSTRING(COALESCE(
	        NULLIF(TRIM(p."firstName"), ''),
	        CASE 
	            WHEN p.name IS NULL OR TRIM(p.name) = '' THEN ''
	            WHEN TRIM(p.name) NOT LIKE '% %' THEN TRIM(p.name)
	            ELSE COALESCE(arr[1], '')
	        END
	    ), 1, 30) AS ds_paxname,
	    CASE 
	        WHEN TRIM(p.name) LIKE '% %' THEN SUBSTRING(COALESCE(arr[3], ''), 1, 3)
	        ELSE ''
	    END AS ds_paxprefix,
	    CASE 
	        WHEN TRIM(p.name) LIKE '% %' THEN SUBSTRING(COALESCE(arr[4], ''), 1, 7)
	        ELSE ''
	    END AS ds_paxClasificacion,
	    CASE 
	        WHEN TRIM(p.name) LIKE '% %' THEN SUBSTRING(COALESCE(arr[5], ''), 1, 25)
	        ELSE ''
	    END AS cd_voucherpax,
	    SUBSTRING(COALESCE(p.document, ''), 1, 25) AS cd_paxidentificacion, 
	    0 AS in_edad, 
	    '' AS cd_tiquete
		FROM (
		    SELECT 
		        p.*,
		        regexp_split_to_array(TRIM(p.name), '\s+') AS arr,
		        ROW_NUMBER() OVER (
		            PARTITION BY p."quotationProductId"
		            ORDER BY p.id
		        ) AS rn
		    FROM public."QuotationProductPassenger" p
		) p
		JOIN CotizacionServicios cs 
		    ON p."quotationProductId" = cs.orig_id_ref
		WHERE p.rn > 1;

    INSERT INTO CotizacionServicios_VariableAdicional (
        cd_Cotizacion, cd_CotizacionServicios, ds_maestro, ds_VariableAdicional, ds_valor, cd_codigo
    )
    SELECT 
        cs.cd_Cotizacion, 
        cs.cd_Consecutivo_VARiablesAdicionales as cd_CotizacionServicios, 
        'CotizacionServicios' as ds_maestro, 
        mv.name as ds_VariableAdicional, 
        v.value as ds_valor, 
        mv.code as cd_codigo
    FROM public."QuotationProductVariable" v
    JOIN public."MasterVariable" mv ON v."masterVariableId" = mv."id"
    JOIN CotizacionServicios cs ON v."quotationProductId" = cs.orig_id_ref;

    -- SEPARACIÓN CARGOS vs IMPUESTOS (respetando targetTaxId si está configurado)
    INSERT INTO CotizacionCargos (
        cd_CotizacionServicios, cd_CotizacionCargos, cd_cargosdesc, ds_cargonm, bl_noshow, am_contado,
        am_credito, am_contado_ME, am_credito_ME, orig_id_ref, cd_Cotizacion
    )
    SELECT 
        cs.cd_Consecutivo_VARiablesAdicionales as cd_CotizacionServicios,
		t."id"::text as cd_CotizacionCargos,
        COALESCE(target_ct.code, ct.code, '') as cd_cargosdesc, 
        COALESCE(target_ct.name, ct.name, '') as ds_cargonm, 
        B'0' as bl_noshow, 
        (
            t."explicitAmount" +
            CASE WHEN (t."isMain" = true OR ct.type = 'PRINCIPAL' OR ct.code = 'TAR' OR ct.name ILIKE '%TARIFA%' OR ct.id = cs.mainTaxId) THEN
                COALESCE((
                    SELECT SUM(sub_t."explicitAmount")
                    FROM public."QuotationProductTax" sub_t
                    JOIN public."ChargeAndTax" sub_ct ON sub_t."chargeAndTaxId" = sub_ct.id
                    WHERE sub_t."quotationProductId" = t."quotationProductId"
                      AND sub_t."isMain" = false
                      AND sub_ct."targetTaxId" = ct.id
                ), 0)
            ELSE 0 END
        ) as am_contado, 
        0 as am_credito, 
        0 as am_contado_ME, 
        0 as am_credito_ME, 
        t.id as orig_id_ref,
		cs.cd_Cotizacion as cd_Cotizacion 
    FROM public."QuotationProductTax" t
    JOIN public."ChargeAndTax" ct ON t."chargeAndTaxId" = ct.id
    LEFT JOIN public."ChargeAndTax" target_ct ON ct."targetTaxId" = target_ct.id
    JOIN CotizacionServicios cs ON t."quotationProductId" = cs.orig_id_ref
    WHERE COALESCE(target_ct.type, ct.type) <> 'TAX'
      AND NOT (
          t."isMain" = false AND ct."targetTaxId" IS NOT NULL AND (
              target_ct.type = 'PRINCIPAL' OR target_ct."isEditable" = false OR target_ct.code = 'TAR' OR target_ct.name ILIKE '%TARIFA%' OR target_ct.id = cs.mainTaxId
          )
      );

    INSERT INTO CotizacionImpuestos (
        cd_CotizacionCargos, cd_CotizacionImpuestos, cd_ImpRet, ds_Impas, cd_impcta, am_porcentaje,
        bl_contabilizar, am_contado, am_credito, am_contado_ME, am_credito_ME,
		cd_CotizacionServicios, cd_Cotizacion
    )
    SELECT 
        COALESCE(tp."id", 1)::text  as cd_CotizacionCargos,
		t."id"::text as cd_CotizacionImpuestos,
        COALESCE(target_ct.code, ct.code, '') as cd_ImpRet, 
        COALESCE(target_ct.name, ct.name, '') as ds_Impas, 
        '' as cd_impcta, 
        COALESCE(t."valueSnapshot", 0) as am_porcentaje,
        B'0' as bl_contabilizar, 
        COALESCE(t."explicitAmount", 0) as am_contado, 
        0 as am_credito, 
        0 as am_contado_ME, 
        0 as am_credito_ME,
		cs.cd_Consecutivo_VARiablesAdicionales as cd_CotizacionServicios,
		cs.cd_Cotizacion as cd_Cotizacion
    FROM public."QuotationProductTax" t
    JOIN public."ChargeAndTax" ct ON t."chargeAndTaxId" = ct.id
    LEFT JOIN public."ChargeAndTax" target_ct ON ct."targetTaxId" = target_ct.id
    JOIN CotizacionServicios cs ON t."quotationProductId" = cs.orig_id_ref
	LEFT JOIN public."QuotationProduct" qp ON qp.id = cs.orig_id_ref
	LEFT JOIN public."QuotationProductTax" tp ON tp."quotationProductId" = cs.orig_id_ref and tp."chargeAndTaxId" = qp."mainTaxId"
    WHERE COALESCE(target_ct.type, ct.type) = 'TAX';

	-- Poblar Fac_Servicios_TiposFacturacionHoteles (controlado por parámetro general EnviarTiposFacturacionHotelesZeus)
	SELECT COALESCE(TRIM(value), '1')
	INTO v_enviar_tipos_fac_hoteles
	FROM public."SystemParameter"
	WHERE UPPER(code) = 'ENVIARTIPOSFACTURACIONHOTELESZEUS'
	LIMIT 1;

	IF UPPER(COALESCE(v_enviar_tipos_fac_hoteles, '1')) IN ('1', 'TRUE', 'SI', 'S') THEN
		INSERT INTO Fac_Servicios_TiposFacturacionHoteles(
			cd_Cotizacion,
			cd_CotizacionServicios,
			cd_TiposFacturacionHoteles,
			cd_cargosdesc,
			in_cantidad,
			am_valor,
			am_contado,
			am_credito,
			ds_cargonm
		)	
		SELECT 
			'Q' || LPAD(qp."quotationId"::text, 7, '0') as cd_Cotizacion, 
			'Q' || LPAD(qp."id"::text, 7, '0') as cd_CotizacionServicios,
			'NCH' AS cd_TiposFacturacionHoteles, --ADT Adulto,CHD Niño,HAB Habitacion,CAN Cantidad,NCH Noches
			COALESCE(ct."code",'TAR') AS cd_cargosdesc,
			nh.calc_nights AS in_cantidad,
			ROUND((nh.total_val / NULLIF(nh.calc_nights, 0))::numeric, 2) AS am_valor,
			nh.total_val AS am_contado,
			0 AS am_credito,
			COALESCE(ct."name",'Tarifa') AS ds_cargonm
		FROM public."QuotationProduct" qp
		JOIN Cotizacion q ON qp."quotationId" = q.orig_id_ref
		LEFT JOIN public."ChargeAndTax" ct ON ct.id = qp."mainTaxId"
		LEFT JOIN public."QuotationProductTax" tp ON tp."quotationProductId" = qp."id" and tp."chargeAndTaxId" = qp."mainTaxId"
		CROSS JOIN LATERAL (
			SELECT
				CASE
					WHEN qp.nights IS NOT NULL AND qp.nights > 0 THEN qp.nights
					WHEN qp."checkInDate" IS NOT NULL AND qp."checkOutDate" IS NOT NULL
					     AND (DATE(qp."checkOutDate") - DATE(qp."checkInDate")) > 0
					THEN (DATE(qp."checkOutDate") - DATE(qp."checkInDate"))::int
					ELSE 0
				END AS calc_nights,
				ROUND(COALESCE(
					NULLIF(tp."explicitAmount", 0),
					COALESCE(qp.price, 0) * COALESCE(NULLIF(qp.quantity, 0), 1),
					0
				)::numeric, 2) AS total_val
		) nh
		WHERE nh.calc_nights > 0
		  AND nh.total_val > 0;
	END IF;

	INSERT INTO CotizacionServicios_TipoProv(
		cd_Cotizacion,
		cd_CotizacionServicios,
		cd_TipoProveedores,
		ds_TipoProveedores,
		cd_proveedores,
		ds_proveedores
	)
	SELECT 
		'Q' || LPAD(qp."quotationId"::text, 7, '0') as cd_Cotizacion, 
		'Q' || LPAD(qp."id"::text, 7, '0') as cd_CotizacionServicios,
		'HTL' as cd_TipoProveedores,
		'HOTEL' as ds_TipoProveedores,
		COALESCE(pre."code",'') as cd_proveedores,
		COALESCE(pre."name",'') as ds_proveedores
	FROM public."QuotationProduct" qp
	JOIN Cotizacion q ON qp."quotationId" = q.orig_id_ref
	LEFT JOIN public."Prestadora" pre ON pre."id" = qp."prestadoraId";

	-- Poblar formas de pago por servicio desde QuotationProductPayment
	INSERT INTO CotizacionServiciosFormasPago(
		cd_Cotizacion,
		cd_CotizacionServicios,
		cd_codigo,
		ds_FPnm,
		bl_FPrepresenta,
		ds_tcnumber,
		ds_tcvoucher,
		ds_referencia,
		am_valor,
		ds_tcexp,
		am_valor_ME,
		ds_tcautorizacion
	)
	SELECT
		cs.cd_Cotizacion,
		cs.cd_Consecutivo_VARiablesAdicionales AS cd_CotizacionServicios,
		SUBSTRING(COALESCE(p.code, qpmt."paymentMethod", ''), 1, 25) AS cd_codigo,
		COALESCE(qpmt."paymentMethod", '') AS ds_FPnm,
		B'0' AS bl_FPrepresenta,
		COALESCE(qpmt."cardNumber", '') AS ds_tcnumber,
		COALESCE(qpmt."voucher", '') AS ds_tcvoucher,
		COALESCE(qpmt."reference", '') AS ds_referencia,
		COALESCE(qpmt."amount", 0) AS am_valor,
		COALESCE(qpmt."expirationDate", '') AS ds_tcexp,
		0 AS am_valor_ME,
		COALESCE(qpmt."authorizationCode", '') AS ds_tcautorizacion
	FROM CotizacionServicios cs
	JOIN public."QuotationProductPayment" qpmt ON qpmt."quotationProductId" = cs.orig_id_ref
	LEFT JOIN public."Payment" p ON LOWER(p.name)=LOWER(qpmt."paymentMethod")  
	WHERE qpmt."paymentMethod" IS NOT NULL AND qpmt."paymentMethod" <> '';

    -- 5. Generar XML
    SELECT xmlroot(
        xmlelement(name "Cotizaciones",
            xmlagg(
                xmlelement(name "Cotizacion",
                    xmlforest(
                        q.cd_sucursal, q.ds_sucursal, q.cd_implante, q.ds_implante, q.cd_consecutivo, q.cd_usuario,
                        q.dt_fechacont, q.dt_fecha, q.cd_usuarioAct, q.dt_fechaAct,
                        q.cd_tercero_codigo, q.ds_tercero_nombre, q.cd_cliente_codigo,
                        q.ds_cliente_nombre, q.ds_cliente_dir, q.ds_cliente_ciudad,
                        q.ds_cliente_tel, q.ds_cliente_dirdesp, q.ds_cliente_email,
                        q.ds_cliente_contacto, q.ds_cliente_contacto_email, q.cd_monedas_IATA,
                        q.cd_vendedor, q.cd_tiqueteador, q.bn_anexo, q.am_tcambio,
                        q.am_tcambiousd, q.cd_cencosto, q.ds_observacion, q.ds_Campo_libre1,
                        q.ds_Campo_libre2, q.cd_tipoventa, q.in_estado, q.dt_vence,
                        q.cd_Etapa, q.ds_seguimiento_etapa, q.bl_ManejaOpciones,
                        q.in_NumeroOpciones, q.bl_CerrarCotizacion, q.in_OpcionSeleccionada,
                        q.bl_grupos, q.gk_sabre, q.cd_Especialista, q.cd_TipoFormaPagoProveedor,
                        q.cd_MedioReservacion, q.bl_bloqueada, q.cd_usuario_Bloqueo,
                        q.ds_AlertaSolicitud, q.bl_comisiona, q.ds_FormaDePago, q.ds_records,
                        q.bl_entregadoCliente, q.dt_entregadoCliente, q.id_sys_entidades,
                        q.cd_MonedaPagoDestino, q.cd_FormaPagoDestino, q.ds_DocumentoPagoDestino,
                        q.dt_CheckInPagoDestino, q.dt_CheckOutPagoDestino, q.bl_fechaPagoDestino,
                        q.ds_hotelTieneTiquete, q.ds_GDS, q.cd_Evento
                    ),
                    (
                        SELECT xmlagg(
                            xmlelement(name "CotizacionServicios",
                                xmlforest(
                                    s.cd_TiposConceptFac, s.cd_ConceptoFacturacion, s.cd_TiposServicio,
                                    s.cd_Cotizacion, s.cd_fac_factura, s.cd_fac_remision,
                                    s.cd_proveedores, s.ds_tiposervnm, s.cd_prov_hotel,
                                    s.cd_prov_car, s.cd_prov_air, s.ds_destino, s.ds_servicio,
                                    s.ds_descrip, s.ds_paxname, s.ds_paxape, s.cd_paxtype,
                                    s.in_nacionalidad, s.cd_voucher, s.in_cantpax, s.dt_llegada,
                                    s.dt_salida, s.cd_cencosto, s.cd_auxiliar, s.cd_item,
                                    s.am_valorprov, s.cd_monedaprov, s.ds_InfoAdicional,
                                    s.cd_carrental, s.cd_hoteles, s.bl_anulado, s.cd_tiquete,
                                    s.cd_fuente_anul, s.cd_serie_anul, s.cd_consecutivo_anul,
                                    s.cd_usuario_anul, s.cd_sucursal_anul, s.cd_implante_anul,
                                    s.am_basecomisionable, s.am_porcomision, s.cd_voucherPrefijo,
                                    s.bl_notdomicilionacional, s.Valor_Comision, s.Valor_Recaudo,
                                    s.dias_recaudo, s.ds_paxClasificacion, s.cd_tipoplan,
                                    s.cd_acomodacion, s.in_dias, s.in_noches, s.ds_records,
                                    s.cd_GrConcepto, s.in_diasSrv, s.in_nochesSrv, s.cd_Especialista,
                                    s.am_porcentaje_descuento, s.am_valor_descuento,
                                    s.ds_motivo_descuento, s.cd_cargosdesc_descuento,
                                    s.in_NumeroOpcion, s.dt_FechaSalidaSrv, s.dt_FechaLlegadaSrv,
                                    s.cd_localizador, s.cd_voucherpax, s.am_basecomisionableprov,
                                    s.am_porcomisionprov, s.cd_NumeFac, s.dt_VenceFac,
                                    s.cd_AcomodacionSrv, s.cd_TipoPlanSrv, s.in_habitaciones,
                                    s.in_habitacionesSrv, s.cd_Consecutivo_VARiablesAdicionales,
                                    s.cd_confirmacion, s.ds_confirmadopor, s.cd_paxidentificacion,
                                    s.bl_politicaCancelacion, s.dt_politicaCancelacion,
                                    s.cd_tipoHabitacionacion, s.cd_fac_facturaComision,
                                    s.cd_fac_remisionComision, s.cd_TarjetaAsistencia,
                                    s.cd_Regiones, s.Iden_GDS, s.id_sys_entidades,
                                    s.ds_TipoAuto, s.ds_Origen, s.ds_DirOrigen, s.ds_DirDestino, s.ds_TipoTarifa,
                                    s.am_ValorUSD, s.ds_NoVuelo, s.ds_Vehiculo, s.ds_Placa,
                                    s.ds_CategoriaVehiculo, s.ds_NombreConductor, s.ds_telefono,
                                    s.ds_IdiomaConductor, s.cd_MonedaSrv, s.cd_TipoServicio,
                                    s.cd_Aerolinea, s.in_EdadPax, s.am_PorFacParcial, s.ds_GDS,
                                    s.dt_fechaficheroBBVA, s.bl_tiquete, s.am_basedescuento,
                                    s.am_pordescuento, s.cd_CotizacionServicios_Depende
                                ),
                                (
                                    SELECT xmlagg(
                                        xmlelement(name "CotizacionServicios_PaxAdicional",
                                            xmlforest(
                                                p.cd_Cotizacion, p.cd_CotizacionServicios, p.ds_paxape,
                                                p.ds_paxname, p.ds_paxprefix, p.ds_paxClasificacion,
                                                p.cd_voucherpax, p.cd_paxidentificacion, p.in_edad,
                                                p.cd_tiquete
                                            )
                                        )
                                    )
                                    FROM CotizacionServicios_PaxAdicional p
                                    WHERE p.cd_CotizacionServicios = s.cd_Consecutivo_VARiablesAdicionales
                                ),
                                (
                                    SELECT xmlagg(
                                        xmlelement(name "CotizacionServicios_VariableAdicional",
                                            xmlforest(
                                                v.cd_Cotizacion, v.cd_CotizacionServicios, v.ds_maestro,
                                                v.ds_VariableAdicional, v.ds_valor, v.cd_codigo
                                            )
                                        )
                                    )
                                    FROM CotizacionServicios_VariableAdicional v
                                    WHERE v.cd_CotizacionServicios = s.cd_Consecutivo_VARiablesAdicionales
                                ),
                                (
                                    SELECT xmlagg(
                                        xmlelement(name "CotizacionCargos",
                                            xmlforest(
                                                cr.cd_CotizacionServicios, cr.cd_cargosdesc,
                                                cr.ds_cargonm, cr.bl_noshow, cr.am_contado,
                                                cr.am_credito, cr.am_valor, cr.am_contado_ME,
                                                cr.am_credito_ME, cr.am_valor_ME,
												cr.orig_id_ref::text AS cd_CotizacionCargos,
												cr.cd_Cotizacion as cd_Cotizacion 
                                            )
                                        )
                                    )
                                    FROM CotizacionCargos cr
                                    WHERE cr.cd_CotizacionServicios = s.cd_Consecutivo_VARiablesAdicionales
                                ),
                                (
                                    SELECT xmlagg(
                                        xmlelement(name "CotizacionImpuestos",
                                            xmlforest(
                                                imp.cd_CotizacionServicios, imp.cd_CotizacionCargos, imp.cd_ImpRet,
                                                imp.ds_Impas, imp.cd_impcta, imp.am_porcentaje,
                                                imp.bl_contabilizar, imp.am_contado,
                                                imp.am_credito, imp.am_valor, imp.am_contado_ME,
                                                imp.am_credito_ME, imp.am_valor_ME,
												imp.cd_CotizacionImpuestos AS cd_CotizacionImpuestos,
												imp.cd_Cotizacion as cd_Cotizacion 
                                            )
                                        )
                                    )
                                    FROM CotizacionImpuestos imp
                                    WHERE imp.cd_CotizacionServicios = s.cd_Consecutivo_VARiablesAdicionales
                                ),
								(
									SELECT xmlagg(
                                        xmlelement(name "Fac_Servicios_TiposFacturacionHoteles",
                                            xmlforest(
													TF.cd_Cotizacion as cd_Cotizacion,
													TF.cd_CotizacionServicios as cd_CotizacionServicios,
													TF.cd_TiposFacturacionHoteles as cd_TiposFacturacionHoteles,
													TF.cd_cargosdesc as cd_cargosdesc,
													TF.in_cantidad as in_cantidad,
													TF.am_contado as am_contado,
													TF.am_credito as am_credito,
													TF.am_valor as am_valor,
													TF.ds_cargonm as ds_cargonm
											)
                                        )
                                    )				
									FROM Fac_Servicios_TiposFacturacionHoteles TF
									WHERE TF.cd_CotizacionServicios = s.cd_Consecutivo_VARiablesAdicionales
								),
								(
									SELECT xmlagg(
                                        xmlelement(name "CotizacionServicios_TipoProv",
                                            xmlforest(
												PRE.cd_Cotizacion as cd_Cotizacion,
												PRE.cd_CotizacionServicios as cd_CotizacionServicios,
												PRE.cd_TipoProveedores as cd_TipoProveedores,
												PRE.ds_TipoProveedores as ds_TipoProveedores,
												PRE.cd_proveedores as cd_proveedores,
												PRE.ds_proveedores as ds_proveedores
											)
                                        )
                                    )				
									FROM CotizacionServicios_TipoProv PRE
									WHERE PRE.cd_CotizacionServicios = s.cd_Consecutivo_VARiablesAdicionales			
								),
								(
									SELECT xmlagg(
										xmlelement(name "CotizacionServiciosFormasPago",
											xmlforest(
												FP.cd_Cotizacion AS cd_Cotizacion,
												FP.cd_CotizacionServicios AS cd_CotizacionServicios,
												FP.cd_codigo AS cd_codigo,
												FP.ds_FPnm AS ds_FPnm,
												FP.bl_FPrepresenta::int AS bl_FPrepresenta,
												FP.ds_tcnumber AS ds_tcnumber,
												FP.ds_tcvoucher AS ds_tcvoucher,
												FP.ds_referencia AS ds_referencia,
												FP.am_valor AS am_valor,
												FP.ds_tcexp AS ds_tcexp,
												FP.am_valor_ME AS am_valor_ME,
												FP.ds_tcautorizacion AS ds_tcautorizacion
											)
										)
									)
									FROM CotizacionServiciosFormasPago FP
									WHERE FP.cd_CotizacionServicios = s.cd_Consecutivo_VARiablesAdicionales
								)
                            )
                        )
                        FROM CotizacionServicios s
                        WHERE s.cd_Cotizacion = q.cd_consecutivo
                    )
                )
            )
        ),
        version '1.0', standalone yes
    )::text INTO v_xml
    FROM Cotizacion q;

    -- 6. Resultado Final
    mensaje_resultado := coalesce(v_xml, '<?xml version="1.0" standalone="yes"?><Cotizaciones />');

EXCEPTION
    WHEN OTHERS THEN
	
		-- 1. Capturar los diagnósticos del error
        GET STACKED DIAGNOSTICS 
            v_state   = RETURNED_SQLSTATE,
            v_msg     = MESSAGE_TEXT,
            v_context = PG_EXCEPTION_CONTEXT;

        -- 2. Extraer la línea del texto del contexto (usando Regex)
		v_line :=substring(v_context from 'line ([0-9]+)')::TEXT;
	

        mensaje_resultado := format('ERROR: %s | EN LÍNEA: %s | ESTADO: %s', v_msg, v_line, v_state);
END;
$$;