-- Safeguards de Columnas para Tablas de Zeus ERP referenciadas en spCotizacionesCrear
IF OBJECT_ID('dbo.ImpRet', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.ImpRet') AND name = 'bl_contabilizarCxPProvee') ALTER TABLE dbo.ImpRet ADD bl_contabilizarCxPProvee BIT NULL DEFAULT 0;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.ImpRet') AND name = 'bl_contabilizar_proveedor') ALTER TABLE dbo.ImpRet ADD bl_contabilizar_proveedor BIT NULL DEFAULT 0;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.ImpRet') AND name = 'cd_cuenta') ALTER TABLE dbo.ImpRet ADD cd_cuenta VARCHAR(20) NULL;
END;
GO
IF OBJECT_ID('dbo.CotizacionServicios_PaxAdicional', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.CotizacionServicios_PaxAdicional') AND name = 'in_edad') ALTER TABLE dbo.CotizacionServicios_PaxAdicional ADD in_edad INT NULL DEFAULT 0;
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('dbo.CotizacionServicios_PaxAdicional') AND name = 'cd_tiquete') ALTER TABLE dbo.CotizacionServicios_PaxAdicional ADD cd_tiquete VARCHAR(50) NULL;
END;
GO

-- Eliminar si existe
IF OBJECT_ID('dbo.spCotizacionesCrear', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spCotizacionesCrear;
GO

CREATE OR ALTER PROCEDURE dbo.spCotizacionesCrear
(
    @xml VARCHAR(MAX)
)
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    BEGIN TRY
        DECLARE @xmlData XML;

        DECLARE @Cotizacion TABLE(
			id INT IDENTITY(1,1) NOT NULL,
			id_sucursal INT NOT NULL,
			id_implante INT NULL,
			cd_consecutivo char(8) NOT NULL,
			id_usuario INT NOT NULL,
			dt_fechacont smalldatetime NOT NULL,
			dt_fecha smalldatetime NOT NULL,
			id_usuarioAct INT NOT NULL,
			dt_fechaAct smalldatetime NOT NULL,
			cd_tercero_codigo varchar(25) NOT NULL,
			ds_tercero_nombre varchar(250) NOT NULL,
			cd_cliente_codigo varchar(25) NOT NULL,
			ds_cliente_nombre varchar(250) NOT NULL,
			ds_cliente_dir varchar(250) NOT NULL,
			ds_cliente_ciudad varchar(40) NOT NULL,
			ds_cliente_tel varchar(25) NULL,
			ds_cliente_dirdesp varchar(250) NULL,
			ds_cliente_email varchar(60) NULL,
			ds_cliente_contacto varchar(40) NULL,
			ds_cliente_contacto_email varchar(60) NULL,
			id_monedas_IATA INT NOT NULL,
			cd_vendedor char(3) NOT NULL,
			id_tiqueteador INT NOT NULL,
			bn_anexo varbinary(max) NULL,
			am_tcambio smallmoney NOT NULL,
			am_tcambiousd money NULL,
			cd_cencosto char(16) NULL,
			ds_observacion varchar(8000) NULL,
			ds_Campo_libre1 varchar(500) NULL,
			ds_Campo_libre2 varchar(500) NULL,
			id_tipoventa INT NULL,
			in_estado tinyINT NOT NULL,
			dt_vence smalldatetime NULL,
			Id_Etapa INT NULL,
			ds_seguimiento_etapa varchar(500) NULL,
			bl_ManejaOpciones bit NOT NULL,
			in_NumeroOpciones INT NULL,
			bl_CerrarCotizacion bit NOT NULL,
			in_OpcionSeleccionada INT NULL,
			bl_grupos bit NOT NULL,
			gk_sabre varchar(25) NULL,
			id_Especialista INT NULL,
			id_TipoFormaPagoProveedor INT NULL,
			id_MedioReservacion INT NULL,
			bl_bloqueada bit NOT NULL,
			id_usuario_Bloqueo INT NULL,
			ds_AlertaSolicitud varchar(8000) NULL,
			bl_comisiona bit NOT NULL,
			ds_FormaDePago varchar(250) NULL,
			ds_records varchar(25) NULL,
			bl_entregadoCliente bit NOT NULL,
			dt_entregadoCliente smalldatetime NULL,
			id_sys_entidades INT NULL,
			id_MonedaPagoDestino INT NULL,
			id_FormaPagoDestino INT NULL,
			ds_DocumentoPagoDestino varchar(50) NULL,
			dt_CheckInPagoDestino smalldatetime NULL,
			dt_CheckOutPagoDestino smalldatetime NULL,
			bl_fechaPagoDestino bit NOT NULL,
			ds_hotelTieneTiquete varchar(2) NULL,
			ds_GDS varchar(2) NULL,
			id_Evento INT NULL,
			id_Cotizacion INT NULL,
			bl_existe BIT NULL
		)

		DECLARE @CotizacionServicios TABLE(
			id INT IDENTITY(1,1) NOT NULL,
			id_TiposConceptFac INT NOT NULL,
			id_ConceptoFacturacion INT NOT NULL,
			id_TiposServicio INT NULL,
			id_Cotizacion INT NULL,
			id_fac_factura INT NULL,
			id_fac_remision INT NULL,
			cd_proveedores varchar(25) NULL,
			ds_tiposervnm varchar(50) NULL,
			cd_prov_hotel char(10) NULL,
			cd_prov_car char(10) NULL,
			cd_prov_air char(10) NULL,
			ds_destino varchar(30) NULL,
			ds_servicio varchar(250) NULL,
			ds_descrip varchar(4000) NULL,
			ds_paxname varchar(20) NULL,
			ds_paxape varchar(20) NULL,
			cd_paxtype char(3) NULL,
			in_nacionalidad tinyINT NOT NULL,
			cd_voucher varchar(20) NULL,
			in_cantpax INT NOT NULL,
			dt_llegada smalldatetime NULL,
			dt_salida smalldatetime NULL,
			cd_cencosto varchar(16) NULL,
			cd_auxiliar varchar(16) NULL,
			cd_item varchar(16) NULL,
			am_valorprov money NULL,
			id_monedaprov INT NULL,
			ds_InfoAdicional varchar(8000) NULL,
			id_carrental INT NULL,
			id_hoteles INT NULL,
			bl_anulado bit NOT NULL,
			cd_tiquete char(11) NULL,
			cd_fuente_anul char(2) NULL,
			cd_serie_anul char(2) NULL,
			cd_consecutivo_anul char(8) NULL,
			id_usuario_anul INT NULL,
			id_sucursal_anul INT NULL,
			id_implante_anul INT NULL,
			am_basecomisionable money NULL,
			am_porcomision numeric(8, 4) NULL,
			cd_voucherPrefijo varchar(3) NULL,
			bl_notdomicilionacional bit NULL,
			Valor_Comision money NULL,
			Valor_Recaudo money NULL,
			dias_recaudo INT NULL,
			ds_paxClasificacion char(7) NULL,
			id_tipoplan INT NULL,
			id_acomodacion INT NULL,
			in_dias INT NULL,
			in_noches INT NULL,
			ds_records varchar(25) NULL,
			id_GrConcepto INT NULL,
			in_diasSrv INT NULL,
			in_nochesSrv INT NULL,
			Id_Especialista INT NULL,
			am_porcentaje_descuento numeric(8, 4) NULL,
			am_valor_descuento money NULL,
			ds_motivo_descuento varchar(1000) NULL,
			id_cargosdesc_descuento INT NULL,
			in_NumeroOpcion INT NULL,
			dt_FechaSalidaSrv smalldatetime NULL,
			dt_FechaLlegadaSrv smalldatetime NULL,
			cd_localizador varchar(25) NULL,
			cd_voucherpax varchar(25) NULL,
			am_basecomisionableprov money NULL,
			am_porcomisionprov numeric(8, 4) NULL,
			cd_NumeFac varchar(15) NULL,
			dt_VenceFac smalldatetime NULL,
			id_AcomodacionSrv INT NULL,
			id_TipoPlanSrv INT NULL,
			in_habitaciones INT NULL,
			in_habitacionesSrv INT NULL,
			cd_Consecutivo_VariablesAdicionales varchar(8) NULL,
			cd_confirmacion varchar(25) NULL,
			ds_confirmadopor varchar(250) NULL,
			cd_paxidentificacion varchar(25) NULL,
			bl_politicaCancelacion bit NOT NULL,
			dt_politicaCancelacion smalldatetime NULL,
			id_tipoHabitacion INT NULL,
			id_fac_facturaComision INT NULL,
			id_fac_remisionComision INT NULL,
			id_TarjetaAsistencia INT NULL,
			id_Regiones INT NULL,
			Iden_GDS INT NULL,
			id_sys_entidades INT NULL,
			ds_TipoAuto varchar(50) NULL,
			ds_Origen varchar(30) NULL,
			ds_DirOrigen varchar(250) NULL,
			ds_DirDestino varchar(250) NULL,
			ds_TipoTarifa varchar(50) NULL,
			am_ValorUSD money NULL,
			ds_NoVuelo varchar(25) NULL,
			ds_Vehiculo varchar(250) NULL,
			ds_Placa varchar(25) NULL,
			ds_CategoriaVehiculo varchar(250) NULL,
			ds_NombreConductor varchar(50) NULL,
			ds_telefono varchar(25) NULL,
			ds_IdiomaConductor varchar(25) NULL,
			id_MonedaSrv INT NULL,
			id_TipoServicio INT NULL,
			id_Aerolinea INT NULL,
			in_EdadPax INT NULL,
			am_PorFacParcial numeric(8, 4) NOT NULL,
			ds_GDS varchar(2) NULL,
			dt_fechaficheroBBVA smalldatetime NULL,
			bl_tiquete bit NOT NULL,
			am_basedescuento money NULL,
			am_pordescuento numeric(18, 4) NULL,
			id_CotizacionServicios_Depende INT NULL,
			id_CotizacionServicios INT NULL,
			cd_Cotizacion varchar(25) NULL
		 )

		 DECLARE @CotizacionServicios_PaxAdicional TABLE(
			id int IDENTITY(1,1) NOT NULL,
			id_Cotizacion int NULL,
			id_CotizacionServicios int NULL,
			ds_paxape varchar(30) NULL,
			ds_paxname varchar(30) NULL,
			ds_paxprefix char(3) NULL,
			ds_paxClasificacion char(7) NULL,
			cd_voucherpax varchar(25) NULL,
			cd_paxidentificacion varchar(25) NULL,
			in_edad int NULL,
			cd_tiquete char(50) NULL,
			cd_Cotizacion varchar(25) NULL,
			cd_CotizacionServicios varchar(25) NULL
		)

		DECLARE @CotizacionCargos TABLE(
			id int IDENTITY(1,1) NOT NULL,
			id_CotizacionServicios int NULL,
			id_cargosdesc int NOT NULL,
			ds_cargonm varchar(50) NOT NULL,
			bl_noshow bit NOT NULL,
			am_contado money NOT NULL,
			am_credito money NOT NULL,
			am_valor  AS (am_contado+am_credito),
			am_contado_ME money NOT NULL,
			am_credito_ME money NOT NULL,
			am_valor_ME  AS (am_contado_ME+am_credito_ME),
			id_CotizacionCargos INT NULL,
			cd_CotizacionCargos varchar(25) NULL,
			cd_Cotizacion varchar(25) NULL,
			cd_CotizacionServicios varchar(25) NULL
		 )

		 DECLARE @CotizacionImpuestos TABLE(
			id int IDENTITY(1,1) NOT NULL,
			id_CotizacionCargos int NULL,
			id_ImpRet int NOT NULL,
			ds_Impas varchar(50) NOT NULL,
			cd_impcta varchar(16) NULL,
			am_porcentaje smallmoney NOT NULL,
			bl_contabilizar bit NOT NULL,
			am_contado money NOT NULL,
			am_credito money NOT NULL,
			am_valor  AS (am_contado+am_credito),
			am_contado_ME money NOT NULL,
			am_credito_ME money NOT NULL,
			am_valor_ME  AS (am_contado_ME+am_credito_ME),
			cd_CotizacionImpuestos varchar(25) NULL,
			cd_CotizacionCargos varchar(25) NULL,
			cd_Cotizacion varchar(25) NULL,
			cd_CotizacionServicios varchar(25) NULL
		)

		DECLARE @VariableDatosMaestro TABLE(
			id INT IDENTITY(1,1) NOT NULL,
			IDEN_Maestro numeric(18, 0) NOT NULL,
			IDEN_Variable numeric(18, 0) NOT NULL,
			CodigoMaestro varchar(50) NOT NULL,
			ValorNumerico numeric(18, 6) NULL,
			ValorFecha smalldatetime NULL,
			ValorVarchar varchar(500) NULL,
			cd_VariableDatosMaestro varchar(25) NULL,
			cd_Cotizacion varchar(25) NULL,
			cd_CotizacionServicios varchar(25) NULL
		 )

		 DECLARE @Fac_Servicios_TiposFacturacionHoteles TABLE(
			id INT IDENTITY(1,1) NOT NULL,
			cd_Cotizacion varchar(25) NULL,
			cd_CotizacionServicios varchar(25) NULL,
			cd_TiposFacturacionHoteles varchar(25) NULL,
			cd_cargosdesc varchar(25) NULL,
			id_Fac_Servicios int NULL,
			id_CotizacionServicios int NULL,
			Id_TiposFacturacionHoteles int NOT NULL,
			in_cantidad int NULL,
			am_valor money NULL,
			am_contado money NOT NULL,
			am_credito money NOT NULL,
			Id_Cotizacion_Solicitud int NULL,
			id_cargosdesc int NULL,
			ds_cargonm varchar(50) NULL
		 )
		
		DECLARE @CotizacionServicios_TipoProv TABLE(
			id int IDENTITY(1,1) NOT NULL,
			cd_Cotizacion varchar(25) NULL,
			cd_CotizacionServicios varchar(25) NULL,
			id_CotizacionServicios int NULL,
			id_TipoProveedores int NULL,
			cd_TipoProveedores varchar(25) NULL,
			ds_TipoProveedores varchar(60) NULL,
			cd_proveedores varchar(25) NULL,
			ds_proveedores varchar(250) NULL
		)

		DECLARE @CotizacionServiciosFormasPago TABLE(
			id INT IDENTITY(1,1) NOT NULL,
			cd_Cotizacion VARCHAR(25) NULL,
			cd_CotizacionServicios VARCHAR(25) NULL,
			id_CotizacionServicios INT NULL,
			Id_Cotizacion INT NULL,
			id_FormasPago INT NULL,
			cd_codigo VARCHAR(25) NULL,
			ds_FPnm VARCHAR(50) NULL,
			bl_FPrepresenta BIT NOT NULL DEFAULT 0,
			id_TarjetasCredito INT NULL,
			cd_tccode NCHAR(10) NULL,
			ds_tcnumber CHAR(16) NULL,
			ds_tcvoucher VARCHAR(25) NULL,
			cd_idbanco VARCHAR(25) NULL,
			ds_cheque VARCHAR(30) NULL,
			ds_referencia VARCHAR(50) NULL,
			am_valor MONEY NOT NULL DEFAULT 0,
			ds_tcexp VARCHAR(7) NULL,
			ds_plaza VARCHAR(25) NULL,
			ds_Poliza VARCHAR(20) NULL,
			ds_PolAnexo VARCHAR(20) NULL,
			am_valor_ME MONEY NOT NULL DEFAULT 0,
			ds_tcautorizacion VARCHAR(25) NULL,
			in_tccuotas INT NULL
		)

        -- Validar que el XML sea correcto
        IF @xml IS NULL OR LTRIM(RTRIM(@xml)) = ''
        BEGIN
            --THROW 50001, 'El XML es obligatorio.', 1;
            SELECT 'El XML es obligatorio.' AS 'Respuesta', 1 AS 'Estado'
			RETURN 1;
        END

        -- Limpiar saltos de línea y tabuladores para evitar que se guarden en campos de texto (usuario, tercero, dirección, etc.)
        SET @xml = REPLACE(REPLACE(REPLACE(@xml, CHAR(13), ''), CHAR(10), ''), CHAR(9), '');

        SET @xmlData = TRY_CAST(@xml AS XML);

        IF @xmlData IS NULL
        BEGIN
            --THROW 50002, 'El XML no tiene un formato válido.', 1;
            SELECT 'El XML no tiene un formato válido.' AS 'Respuesta', 1 AS 'Estado'
			RETURN 1;
        END

        -- Extraer los principales códigos maestros del XML para validarlos y resolverlos
        DECLARE @val_cd_cliente_codigo VARCHAR(25) = @xmlData.value('(Cotizaciones/Cotizacion/cd_cliente_codigo)[1]', 'VARCHAR(25)');
        DECLARE @val_cd_sucursal VARCHAR(25) = @xmlData.value('(Cotizaciones/Cotizacion/cd_sucursal)[1]', 'VARCHAR(25)');
        DECLARE @val_ds_sucursal VARCHAR(100) = @xmlData.value('(Cotizaciones/Cotizacion/ds_sucursal)[1]', 'VARCHAR(100)');
        DECLARE @val_cd_implante VARCHAR(25) = @xmlData.value('(Cotizaciones/Cotizacion/cd_implante)[1]', 'VARCHAR(25)');
        DECLARE @val_ds_implante VARCHAR(100) = @xmlData.value('(Cotizaciones/Cotizacion/ds_implante)[1]', 'VARCHAR(100)');
        DECLARE @val_cd_vendedor VARCHAR(25) = @xmlData.value('(Cotizaciones/Cotizacion/cd_vendedor)[1]', 'VARCHAR(25)');
        DECLARE @val_cd_tiqueteador VARCHAR(25) = @xmlData.value('(Cotizaciones/Cotizacion/cd_tiqueteador)[1]', 'VARCHAR(25)');

        -- 1. Validar Cliente
        IF @val_cd_cliente_codigo IS NOT NULL AND @val_cd_cliente_codigo <> ''
        BEGIN
            IF OBJECT_ID('dbo.CLIENTES') IS NOT NULL
            BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM dbo.CLIENTES WHERE LTRIM(RTRIM(IDCLIENTE)) = LTRIM(RTRIM(@val_cd_cliente_codigo))
                )
                BEGIN
                    SELECT 'cliente ' + @val_cd_cliente_codigo + ' no existe en Zeus ERP' AS 'Respuesta', 1 AS 'Estado';
                    RETURN 1;
                END
            END
            ELSE IF OBJECT_ID('dbo.[Client]') IS NOT NULL
            BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM dbo.[Client] WHERE document = @val_cd_cliente_codigo OR CAST(id AS VARCHAR(25)) = @val_cd_cliente_codigo
                )
                BEGIN
                    SELECT 'cliente ' + @val_cd_cliente_codigo + ' no existe' AS 'Respuesta', 1 AS 'Estado';
                    RETURN 1;
                END
            END
        END

        -- 2. Resolver Sucursal de forma dinámica y tolerante (Zeus ERP dbo.Sucursales / Korex dbo.Branch)
        DECLARE @val_id_sucursal INT = NULL;
        IF OBJECT_ID('dbo.Sucursales') IS NOT NULL
        BEGIN
            IF @val_cd_sucursal IS NOT NULL AND @val_cd_sucursal <> ''
            BEGIN
                -- 2.1 Por cd_codigo exacto
                SELECT TOP 1 @val_id_sucursal = id 
                FROM dbo.Sucursales 
                WHERE LTRIM(RTRIM(cd_codigo)) = LTRIM(RTRIM(@val_cd_sucursal));

                -- 2.2 Por cd_alterno
                IF @val_id_sucursal IS NULL
                    SELECT TOP 1 @val_id_sucursal = id 
                    FROM dbo.Sucursales 
                    WHERE LTRIM(RTRIM(cd_alterno)) = LTRIM(RTRIM(@val_cd_sucursal));

                -- 2.3 Por ID numérico directo
                IF @val_id_sucursal IS NULL AND TRY_CAST(@val_cd_sucursal AS INT) IS NOT NULL
                    SELECT TOP 1 @val_id_sucursal = id 
                    FROM dbo.Sucursales 
                    WHERE id = TRY_CAST(@val_cd_sucursal AS INT);

                -- 2.4 Por coincidencia de texto en ds_nombre usando el código
                IF @val_id_sucursal IS NULL
                    SELECT TOP 1 @val_id_sucursal = id 
                    FROM dbo.Sucursales 
                    WHERE LTRIM(RTRIM(ds_nombre)) LIKE '%' + LTRIM(RTRIM(@val_cd_sucursal)) + '%';
            END

            -- 2.5 Por ds_sucursal (nombre descriptivo enviado desde Korex)
            IF @val_id_sucursal IS NULL AND @val_ds_sucursal IS NOT NULL AND @val_ds_sucursal <> ''
            BEGIN
                SELECT TOP 1 @val_id_sucursal = id 
                FROM dbo.Sucursales 
                WHERE LTRIM(RTRIM(ds_nombre)) = LTRIM(RTRIM(@val_ds_sucursal))
                   OR LTRIM(RTRIM(ds_nombre)) LIKE '%' + LTRIM(RTRIM(@val_ds_sucursal)) + '%';
            END

            -- 2.6 Fallback seguro a primera sucursal existente en Zeus ERP
            IF @val_id_sucursal IS NULL
                SELECT TOP 1 @val_id_sucursal = id FROM dbo.Sucursales ORDER BY id ASC;
        END
        ELSE IF OBJECT_ID('dbo.[Branch]') IS NOT NULL
        BEGIN
            IF @val_cd_sucursal IS NOT NULL AND @val_cd_sucursal <> ''
            BEGIN
                SELECT TOP 1 @val_id_sucursal = id 
                FROM dbo.[Branch] 
                WHERE code = @val_cd_sucursal OR id = TRY_CAST(@val_cd_sucursal AS INT);
            END
            IF @val_id_sucursal IS NULL
                SELECT TOP 1 @val_id_sucursal = id FROM dbo.[Branch] ORDER BY id ASC;
        END

        IF @val_id_sucursal IS NULL SET @val_id_sucursal = 1;

        -- 2.b Resolver Implante de forma dinámica y tolerante (Zeus ERP dbo.Implantes / Korex dbo.Implant)
        DECLARE @val_id_implante INT = NULL;
        IF OBJECT_ID('dbo.Implantes') IS NOT NULL
        BEGIN
            IF @val_cd_implante IS NOT NULL AND @val_cd_implante <> ''
            BEGIN
                -- 2.b.1 Por cd_codigo dentro de la sucursal asignada
                SELECT TOP 1 @val_id_implante = id 
                FROM dbo.Implantes 
                WHERE LTRIM(RTRIM(cd_codigo)) = LTRIM(RTRIM(@val_cd_implante)) 
                  AND id_sucursal = @val_id_sucursal;

                -- 2.b.2 Por cd_alterno dentro de la sucursal asignada
                IF @val_id_implante IS NULL
                    SELECT TOP 1 @val_id_implante = id 
                    FROM dbo.Implantes 
                    WHERE LTRIM(RTRIM(cd_alterno)) = LTRIM(RTRIM(@val_cd_implante)) 
                      AND id_sucursal = @val_id_sucursal;

                -- 2.b.3 Por cd_codigo general
                IF @val_id_implante IS NULL
                    SELECT TOP 1 @val_id_implante = id 
                    FROM dbo.Implantes 
                    WHERE LTRIM(RTRIM(cd_codigo)) = LTRIM(RTRIM(@val_cd_implante));

                -- 2.b.4 Por cd_alterno general
                IF @val_id_implante IS NULL
                    SELECT TOP 1 @val_id_implante = id 
                    FROM dbo.Implantes 
                    WHERE LTRIM(RTRIM(cd_alterno)) = LTRIM(RTRIM(@val_cd_implante));

                -- 2.b.5 Por ID numérico
                IF @val_id_implante IS NULL AND TRY_CAST(@val_cd_implante AS INT) IS NOT NULL
                    SELECT TOP 1 @val_id_implante = id 
                    FROM dbo.Implantes 
                    WHERE id = TRY_CAST(@val_cd_implante AS INT);

                -- 2.b.6 Por coincidencia en ds_nombre usando el código
                IF @val_id_implante IS NULL
                    SELECT TOP 1 @val_id_implante = id 
                    FROM dbo.Implantes 
                    WHERE LTRIM(RTRIM(ds_nombre)) LIKE '%' + LTRIM(RTRIM(@val_cd_implante)) + '%';
            END

            -- 2.b.7 Por ds_implante (nombre descriptivo enviado desde Korex)
            IF @val_id_implante IS NULL AND @val_ds_implante IS NOT NULL AND @val_ds_implante <> ''
            BEGIN
                SELECT TOP 1 @val_id_implante = id 
                FROM dbo.Implantes 
                WHERE (LTRIM(RTRIM(ds_nombre)) = LTRIM(RTRIM(@val_ds_implante))
                       OR LTRIM(RTRIM(ds_nombre)) LIKE '%' + LTRIM(RTRIM(@val_ds_implante)) + '%')
                  AND id_sucursal = @val_id_sucursal;

                IF @val_id_implante IS NULL
                    SELECT TOP 1 @val_id_implante = id 
                    FROM dbo.Implantes 
                    WHERE LTRIM(RTRIM(ds_nombre)) = LTRIM(RTRIM(@val_ds_implante))
                       OR LTRIM(RTRIM(ds_nombre)) LIKE '%' + LTRIM(RTRIM(@val_ds_implante)) + '%';
            END
        END
        ELSE IF OBJECT_ID('dbo.[Implant]') IS NOT NULL
        BEGIN
            IF @val_cd_implante IS NOT NULL AND @val_cd_implante <> ''
            BEGIN
                SELECT TOP 1 @val_id_implante = id 
                FROM dbo.[Implant] 
                WHERE code = @val_cd_implante OR id = TRY_CAST(@val_cd_implante AS INT);
            END
        END

        IF @val_id_implante IS NULL SET @val_id_implante = 0;

        -- 3. Validar / Resolver Vendedor (Prioridad: 1. Vendedor asignado en Korex -> 2. Vendedor asignado al Cliente en Zeus dbo.CLIENTES.IDVENDE -> 3. Fallback seguro MAEVENDE)
        SET @val_cd_vendedor = LTRIM(RTRIM(ISNULL(@val_cd_vendedor, '')));
        IF OBJECT_ID('dbo.MAEVENDE') IS NOT NULL
        BEGIN
            -- 3.1 Verificar si el vendedor enviado desde Korex existe en MAEVENDE
            IF @val_cd_vendedor <> ''
            BEGIN
                SELECT TOP 1 @val_cd_vendedor = LTRIM(RTRIM(IDVENDE))
                FROM dbo.MAEVENDE WITH (NOLOCK)
                WHERE LTRIM(RTRIM(IDVENDE)) = @val_cd_vendedor;

                IF @@ROWCOUNT = 0
                    SET @val_cd_vendedor = '';
            END

            -- 3.2 Si no tiene vendedor asignado en Korex (o no existe en MAEVENDE), tomar SIEMPRE el vendedor asignado al Cliente en Zeus (dbo.CLIENTES.IDVENDE)
            IF @val_cd_vendedor = '' AND OBJECT_ID('dbo.CLIENTES') IS NOT NULL AND @val_cd_cliente_codigo IS NOT NULL AND LTRIM(RTRIM(@val_cd_cliente_codigo)) <> ''
            BEGIN
                DECLARE @val_cliente_vendedor VARCHAR(25) = NULL;
                SELECT TOP 1 @val_cliente_vendedor = LTRIM(RTRIM(IDVENDE))
                FROM dbo.CLIENTES WITH (NOLOCK)
                WHERE LTRIM(RTRIM(IDCLIENTE)) = LTRIM(RTRIM(@val_cd_cliente_codigo))
                   OR LTRIM(RTRIM(IDTERCERO)) = LTRIM(RTRIM(@val_cd_cliente_codigo))
                ORDER BY
                    CASE WHEN LTRIM(RTRIM(IDCLIENTE)) = LTRIM(RTRIM(@val_cd_cliente_codigo)) THEN 0 ELSE 1 END,
                    IDCLIENTE ASC;

                IF @val_cliente_vendedor IS NOT NULL AND @val_cliente_vendedor <> ''
                BEGIN
                    IF EXISTS (SELECT 1 FROM dbo.MAEVENDE WITH (NOLOCK) WHERE LTRIM(RTRIM(IDVENDE)) = @val_cliente_vendedor)
                        SET @val_cd_vendedor = @val_cliente_vendedor;
                END
            END

            -- 3.3 Fallback de último recurso SOLO si ni Korex ni el Cliente en Zeus tienen vendedor asignado
            IF @val_cd_vendedor = ''
            BEGIN
                SELECT TOP 1 @val_cd_vendedor = LTRIM(RTRIM(IDVENDE)) FROM dbo.MAEVENDE WITH (NOLOCK) WHERE LTRIM(RTRIM(IDVENDE)) = '000';
                IF @val_cd_vendedor = '' OR @val_cd_vendedor IS NULL
                    SELECT TOP 1 @val_cd_vendedor = LTRIM(RTRIM(IDVENDE)) FROM dbo.MAEVENDE WITH (NOLOCK) WHERE Deshabilitado = 0 ORDER BY IDVENDE ASC;
                IF @val_cd_vendedor = '' OR @val_cd_vendedor IS NULL
                    SELECT TOP 1 @val_cd_vendedor = LTRIM(RTRIM(IDVENDE)) FROM dbo.MAEVENDE WITH (NOLOCK) ORDER BY IDVENDE ASC;
            END
        END
        ELSE IF @val_cd_vendedor = ''
        BEGIN
            SET @val_cd_vendedor = '000';
        END

        -- 4. Validar Tiqueteador
        IF @val_cd_tiqueteador IS NOT NULL AND @val_cd_tiqueteador <> ''
        BEGIN
            IF OBJECT_ID('dbo.[TicketPrinter]') IS NOT NULL
            BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM dbo.[TicketPrinter] WHERE code = @val_cd_tiqueteador OR CAST(id AS VARCHAR(25)) = @val_cd_tiqueteador
                )
                BEGIN
                    SELECT 'tiqueteador ' + @val_cd_tiqueteador + ' no existe' AS 'Respuesta', 1 AS 'Estado';
                    RETURN 1;
                END
            END
        END

        -- 5. Validar Proveedores de Servicios
        DECLARE @invalid_proveedor VARCHAR(25) = NULL;
        IF OBJECT_ID('dbo.PROVEEDORES') IS NOT NULL
        BEGIN
            SELECT TOP 1 @invalid_proveedor = S.node.value('cd_proveedores[1]', 'VARCHAR(25)')
            FROM @xmlData.nodes('Cotizaciones/Cotizacion/CotizacionServicios') AS S(node)
            WHERE S.node.value('cd_proveedores[1]', 'VARCHAR(25)') IS NOT NULL 
              AND S.node.value('cd_proveedores[1]', 'VARCHAR(25)') <> ''
              AND NOT EXISTS (
                  SELECT 1 FROM dbo.PROVEEDORES WHERE LTRIM(RTRIM(IDPROVE)) = LTRIM(RTRIM(S.node.value('cd_proveedores[1]', 'VARCHAR(25)')))
              );
        END
        ELSE IF OBJECT_ID('dbo.[Provider]') IS NOT NULL
        BEGIN
            SELECT TOP 1 @invalid_proveedor = S.node.value('cd_proveedores[1]', 'VARCHAR(25)')
            FROM @xmlData.nodes('Cotizaciones/Cotizacion/CotizacionServicios') AS S(node)
            WHERE S.node.value('cd_proveedores[1]', 'VARCHAR(25)') IS NOT NULL 
              AND S.node.value('cd_proveedores[1]', 'VARCHAR(25)') <> ''
              AND NOT EXISTS (
                  SELECT 1 FROM dbo.[Provider] WHERE code = S.node.value('cd_proveedores[1]', 'VARCHAR(25)') OR CAST(id AS VARCHAR(25)) = S.node.value('cd_proveedores[1]', 'VARCHAR(25)')
              );
        END

        IF @invalid_proveedor IS NOT NULL
        BEGIN
            SELECT 'proveedor ' + @invalid_proveedor + ' no existe' AS 'Respuesta', 1 AS 'Estado';
            RETURN 1;
        END

        -- 6. Si la base de datos es Standalone KoreX (sin tabla dbo.Cotizacion de Zeus ERP), responder OK
        IF OBJECT_ID('dbo.Cotizacion', 'U') IS NULL
        BEGIN
            SELECT 'Cotización exportada exitosamente (Entorno Standalone KoreX)' AS 'Respuesta', 0 AS 'Estado';
            RETURN 0;
        END

        -- Extraer datos del XML
        BEGIN TRANSACTION;

		INSERT INTO @Cotizacion(
			id_sucursal,
			id_implante,
			cd_consecutivo,
			id_usuario,
			dt_fechacont,
			dt_fecha,
			id_usuarioAct,
			dt_fechaAct,
			cd_tercero_codigo,
			ds_tercero_nombre,
			cd_cliente_codigo,
			ds_cliente_nombre,
			ds_cliente_dir,
			ds_cliente_ciudad,
			ds_cliente_tel,
			ds_cliente_dirdesp,
			ds_cliente_email,
			ds_cliente_contacto,
			ds_cliente_contacto_email,
			id_monedas_IATA,
			cd_vendedor,
			id_tiqueteador,
			bn_anexo,
			am_tcambio,
			am_tcambiousd,
			cd_cencosto,
			ds_observacion,
			ds_Campo_libre1,
			ds_Campo_libre2,
			id_tipoventa,
			in_estado,
			dt_vence,
			Id_Etapa,
			ds_seguimiento_etapa,
			bl_ManejaOpciones,
			in_NumeroOpciones,
			bl_CerrarCotizacion,
			in_OpcionSeleccionada,
			bl_grupos,
			gk_sabre,
			id_Especialista,
			id_TipoFormaPagoProveedor,
			id_MedioReservacion,
			bl_bloqueada,
			id_usuario_Bloqueo,
			ds_AlertaSolicitud,
			bl_comisiona,
			ds_FormaDePago,
			ds_records,
			bl_entregadoCliente,
			dt_entregadoCliente,
			id_sys_entidades,
			id_MonedaPagoDestino,
			id_FormaPagoDestino,
			ds_DocumentoPagoDestino,
			dt_CheckInPagoDestino,
			dt_CheckOutPagoDestino,
			bl_fechaPagoDestino,
			ds_hotelTieneTiquete,
			ds_GDS,
			id_Evento,
			id_Cotizacion,
			bl_existe
		)	
        SELECT 
			id_sucursal = ISNULL(@val_id_sucursal, 1),
			id_implante = ISNULL(@val_id_implante, 0),
			cd_consecutivo = CASE 
				WHEN ISNUMERIC(RTRIM(LTRIM(C.Cotizacion.value('cd_consecutivo[1]','VARCHAR(25)')))) = 1 
				     AND LEN(RTRIM(LTRIM(C.Cotizacion.value('cd_consecutivo[1]','VARCHAR(25)')))) < 8
				THEN RIGHT('00000000' + RTRIM(LTRIM(C.Cotizacion.value('cd_consecutivo[1]','VARCHAR(25)'))), 8)
				ELSE SUBSTRING(RTRIM(LTRIM(C.Cotizacion.value('cd_consecutivo[1]','VARCHAR(25)'))), 1, 8)
			END,
			id_usuario = ISNULL(TRY_CAST(C.Cotizacion.value('cd_usuario[1]','VARCHAR(250)') AS INT), 1),
			dt_fechacont = ISNULL(C.Cotizacion.value('dt_fechacont[1]','SMALLDATETIME'),'19000101'),
			dt_fecha = ISNULL(C.Cotizacion.value('dt_fecha[1]','SMALLDATETIME'),'19000101'),
			id_usuarioAct = ISNULL(TRY_CAST(C.Cotizacion.value('cd_usuario[1]','VARCHAR(250)') AS INT), 1),
			dt_fechaAct = ISNULL(C.Cotizacion.value('dt_fechaAct[1]','SMALLDATETIME'),'19000101'),
			cd_tercero_codigo = SUBSTRING(ISNULL(C.Cotizacion.value('cd_tercero_codigo[1]','VARCHAR(50)'), ISNULL(C.Cotizacion.value('cd_cliente_codigo[1]','VARCHAR(50)'),'')), 1, 25),
			ds_tercero_nombre = ISNULL(C.Cotizacion.value('ds_tercero_nombre[1]','VARCHAR(250)'), ISNULL(C.Cotizacion.value('ds_cliente_nombre[1]','VARCHAR(250)'),'')),
			cd_cliente_codigo = SUBSTRING(ISNULL(C.Cotizacion.value('cd_cliente_codigo[1]','VARCHAR(50)'),''), 1, 10),
			ds_cliente_nombre = ISNULL(C.Cotizacion.value('ds_cliente_nombre[1]','VARCHAR(250)'),''),
			ds_cliente_dir = ISNULL(C.Cotizacion.value('ds_cliente_dir[1]','VARCHAR(250)'),''),
			ds_cliente_ciudad = ISNULL(C.Cotizacion.value('ds_cliente_ciudad[1]','VARCHAR(40)'),''),
			ds_cliente_tel = ISNULL(C.Cotizacion.value('ds_cliente_tel[1]','VARCHAR(25)'),''),
			ds_cliente_dirdesp = ISNULL(C.Cotizacion.value('ds_cliente_dirdesp[1]','VARCHAR(250)'),''),
			ds_cliente_email = ISNULL(C.Cotizacion.value('ds_cliente_email[1]','VARCHAR(60)'),''),
			ds_cliente_contacto = ISNULL(C.Cotizacion.value('ds_cliente_contacto[1]','VARCHAR(40)'),''),
			ds_cliente_contacto_email = ISNULL(C.Cotizacion.value('ds_cliente_contacto_email[1]','VARCHAR(60)'),''),
			id_monedas_IATA = ISNULL((SELECT TOP 1 id FROM dbo.Monedas_IATA WHERE id = 1), (SELECT TOP 1 id FROM dbo.Monedas_IATA ORDER BY id ASC)),
			cd_vendedor = SUBSTRING(LTRIM(RTRIM(ISNULL(C.Cotizacion.value('cd_vendedor[1]','VARCHAR(25)'), ''))), 1, 3),
			id_tiqueteador = ISNULL(
				(SELECT TOP 1 id FROM dbo.Tiqueteadores WHERE RTRIM(LTRIM(cd_codigo)) = RTRIM(LTRIM(C.Cotizacion.value('cd_tiqueteador[1]','VARCHAR(25)')))),
				ISNULL(
					(SELECT TOP 1 id FROM dbo.Tiqueteadores WHERE RTRIM(LTRIM(cd_alterno)) = RTRIM(LTRIM(C.Cotizacion.value('cd_tiqueteador[1]','VARCHAR(25)')))),
					ISNULL(
						(SELECT TOP 1 id FROM dbo.Tiqueteadores WHERE id = TRY_CAST(C.Cotizacion.value('cd_tiqueteador[1]','VARCHAR(25)') AS INT)),
						ISNULL(
							(SELECT TOP 1 id FROM dbo.Tiqueteadores WHERE ds_nombre LIKE '%' + RTRIM(LTRIM(C.Cotizacion.value('cd_tiqueteador[1]','VARCHAR(50)'))) + '%'),
							ISNULL((SELECT TOP 1 id FROM dbo.Tiqueteadores WHERE bl_inactivo = 0 ORDER BY id ASC), 1)
						)
					)
				)
			),
			bn_anexo = NULL,
			am_tcambio = ISNULL(C.Cotizacion.value('am_tcambio[1]','SMALLMONEY'),1),
			am_tcambiousd = ISNULL(C.Cotizacion.value('am_tcambiousd[1]','MONEY'),1),
			cd_cencosto = SUBSTRING(ISNULL(C.Cotizacion.value('cd_cencosto[1]','VARCHAR(50)'),''), 1, 16),
			ds_observacion = ISNULL(C.Cotizacion.value('ds_observacion[1]','VARCHAR(8000)'),''),
			ds_Campo_libre1 = ISNULL(C.Cotizacion.value('ds_Campo_libre1[1]','VARCHAR(500)'),''),
			ds_Campo_libre2 = ISNULL(C.Cotizacion.value('ds_Campo_libre2[1]','VARCHAR(500)'),''),
			id_tipoventa = ISNULL((SELECT TOP 1 id FROM dbo.TipoVenta WHERE bl_inactivo = 0), (SELECT TOP 1 id FROM dbo.TipoVenta ORDER BY id ASC)),
			in_estado = ISNULL(C.Cotizacion.value('in_estado[1]','INT'),1),
			dt_vence = C.Cotizacion.value('dt_vence[1]','SMALLDATETIME'),
			Id_Etapa = NULL,
			ds_seguimiento_etapa = '',
			bl_ManejaOpciones = 0,
			in_NumeroOpciones = NULL,
			bl_CerrarCotizacion = 0,
			in_OpcionSeleccionada = NULL,
			bl_grupos = 0,
			gk_sabre = '',
			id_Especialista = NULL,
			id_TipoFormaPagoProveedor = NULL,
			id_MedioReservacion = NULL,
			bl_bloqueada = 0,
			id_usuario_Bloqueo = NULL,
			ds_AlertaSolicitud = '',
			bl_comisiona = 0,
			ds_FormaDePago = ISNULL(C.Cotizacion.value('ds_FormaDePago[1]','VARCHAR(250)'),''),
			ds_records = SUBSTRING(ISNULL(C.Cotizacion.value('ds_records[1]','VARCHAR(100)'),''), 1, 25),
			bl_entregadoCliente = 0,
			dt_entregadoCliente = NULL,
			id_sys_entidades = ISNULL(NULLIF(TRY_CAST(C.Cotizacion.value('id_sys_entidades[1]','VARCHAR(25)') AS INT), 0), 65),
			id_MonedaPagoDestino = NULL,
			id_FormaPagoDestino = NULL,
			ds_DocumentoPagoDestino = NULL,
			dt_CheckInPagoDestino = NULL,
			dt_CheckOutPagoDestino = NULL,
			bl_fechaPagoDestino = 0,
			ds_hotelTieneTiquete = NULL,
			ds_GDS = SUBSTRING(ISNULL(C.Cotizacion.value('ds_GDS[1]','VARCHAR(50)'),''), 1, 2),
			id_Evento = NULL,
			id_Cotizacion = NULL,
			bl_existe = 0
        FROM @xmlData.nodes('Cotizaciones/Cotizacion') AS C(Cotizacion);		 
		
		-- Resolver datos del Cliente (Código, Tercero, Ciudad, Dirección, Teléfono, Email, Vendedor, etc.) desde dbo.CLIENTES para @Cotizacion
		IF OBJECT_ID('dbo.CLIENTES') IS NOT NULL
		BEGIN
			UPDATE COT
			SET 
				COT.cd_cliente_codigo = COALESCE(NULLIF(RTRIM(LTRIM(CL.IDCLIENTE)), ''), COT.cd_cliente_codigo),
				COT.cd_tercero_codigo = COALESCE(NULLIF(RTRIM(LTRIM(CL.IDTERCERO)), ''), COT.cd_cliente_codigo),
				COT.ds_cliente_nombre = LEFT(COALESCE(NULLIF(RTRIM(LTRIM(COT.ds_cliente_nombre)), ''), NULLIF(RTRIM(LTRIM(CL.RAZONCIAL)), ''), COT.ds_cliente_nombre), 250),
				COT.ds_tercero_nombre = LEFT(COALESCE(NULLIF(RTRIM(LTRIM(COT.ds_tercero_nombre)), ''), NULLIF(RTRIM(LTRIM(CL.RAZONCIAL)), ''), COT.ds_tercero_nombre), 250),
				COT.ds_cliente_ciudad = LEFT(COALESCE(NULLIF(RTRIM(LTRIM(CL.CIUDAD)), ''), NULLIF(RTRIM(LTRIM(COT.ds_cliente_ciudad)), '')), 40),
				COT.ds_cliente_dir = LEFT(COALESCE(NULLIF(RTRIM(LTRIM(CL.DIRECCION)), ''), NULLIF(RTRIM(LTRIM(COT.ds_cliente_dir)), ''), COT.ds_cliente_dir), 250),
				COT.ds_cliente_tel = LEFT(COALESCE(NULLIF(RTRIM(LTRIM(CL.TELEFONO)), ''), NULLIF(RTRIM(LTRIM(COT.ds_cliente_tel)), ''), COT.ds_cliente_tel), 25),
				COT.ds_cliente_email = LEFT(COALESCE(NULLIF(RTRIM(LTRIM(COT.ds_cliente_email)), ''), NULLIF(RTRIM(LTRIM(CL.EMAIL)), ''), COT.ds_cliente_email), 60),
				-- Regla obligatoria de Vendedor: 1. Si Korex asignó vendedor válido en MAEVENDE, respetarlo -> 2. Si no tiene vendedor en Korex, tomar SIEMPRE el vendedor asignado al Cliente en Zeus (CL.IDVENDE)
				COT.cd_vendedor = CASE
					WHEN RTRIM(LTRIM(ISNULL(COT.cd_vendedor, ''))) <> ''
					     AND (OBJECT_ID('dbo.MAEVENDE') IS NULL OR EXISTS (SELECT 1 FROM dbo.MAEVENDE MV WITH (NOLOCK) WHERE RTRIM(LTRIM(MV.IDVENDE)) = RTRIM(LTRIM(COT.cd_vendedor))))
					THEN SUBSTRING(RTRIM(LTRIM(COT.cd_vendedor)), 1, 3)
					WHEN NULLIF(RTRIM(LTRIM(ISNULL(CL.IDVENDE, ''))), '') IS NOT NULL
					     AND (OBJECT_ID('dbo.MAEVENDE') IS NULL OR EXISTS (SELECT 1 FROM dbo.MAEVENDE MV WITH (NOLOCK) WHERE RTRIM(LTRIM(MV.IDVENDE)) = RTRIM(LTRIM(CL.IDVENDE))))
					THEN SUBSTRING(RTRIM(LTRIM(CL.IDVENDE)), 1, 3)
					ELSE COT.cd_vendedor
				END,
				COT.dt_vence = CASE
					WHEN COT.dt_vence IS NOT NULL AND CAST(COT.dt_vence AS DATE) > CAST(COALESCE(NULLIF(COT.dt_fecha, '19000101'), GETDATE()) AS DATE)
					THEN COT.dt_vence
					WHEN ISNULL(CL.DIPLAZO, 0) > 0
					THEN DATEADD(DAY, ISNULL(CL.DIPLAZO, 0), COALESCE(NULLIF(COT.dt_fecha, '19000101'), GETDATE()))
					ELSE COALESCE(COT.dt_vence, NULLIF(COT.dt_fecha, '19000101'), GETDATE())
				END
			FROM @Cotizacion COT
			CROSS APPLY (
				SELECT TOP 1 IDCLIENTE, IDTERCERO, RAZONCIAL, CIUDAD, DIRECCION, TELEFONO, EMAIL, IDVENDE, DIPLAZO
				FROM dbo.CLIENTES CL WITH (NOLOCK)
				WHERE RTRIM(LTRIM(CL.IDCLIENTE)) = RTRIM(LTRIM(COT.cd_cliente_codigo)) 
				   OR RTRIM(LTRIM(CL.IDTERCERO)) = RTRIM(LTRIM(COT.cd_cliente_codigo))
				   OR RTRIM(LTRIM(CL.IDCLIENTE)) = RTRIM(LTRIM(COT.cd_tercero_codigo))
				   OR RTRIM(LTRIM(CL.IDTERCERO)) = RTRIM(LTRIM(COT.cd_tercero_codigo))
				ORDER BY 
				   CASE WHEN RTRIM(LTRIM(CL.IDCLIENTE)) = RTRIM(LTRIM(COT.cd_cliente_codigo)) THEN 0 ELSE 1 END,
				   CL.IDCLIENTE ASC
			) CL;
		END;

		-- Salvaguarda de Vendedor por fila: solo si ni Korex ni el Cliente en Zeus tienen vendedor válido en MAEVENDE
		IF OBJECT_ID('dbo.MAEVENDE') IS NOT NULL
		BEGIN
			DECLARE @fallback_cd_vendedor CHAR(3) = NULL;
			SELECT TOP 1 @fallback_cd_vendedor = SUBSTRING(RTRIM(LTRIM(IDVENDE)), 1, 3) FROM dbo.MAEVENDE WITH (NOLOCK) WHERE RTRIM(LTRIM(IDVENDE)) = '000';
			IF @fallback_cd_vendedor IS NULL
				SELECT TOP 1 @fallback_cd_vendedor = SUBSTRING(RTRIM(LTRIM(IDVENDE)), 1, 3) FROM dbo.MAEVENDE WITH (NOLOCK) WHERE Deshabilitado = 0 ORDER BY IDVENDE ASC;
			IF @fallback_cd_vendedor IS NULL
				SELECT TOP 1 @fallback_cd_vendedor = SUBSTRING(RTRIM(LTRIM(IDVENDE)), 1, 3) FROM dbo.MAEVENDE WITH (NOLOCK) ORDER BY IDVENDE ASC;

			UPDATE COT
			SET COT.cd_vendedor = ISNULL(@fallback_cd_vendedor, '000')
			FROM @Cotizacion COT
			WHERE RTRIM(LTRIM(ISNULL(COT.cd_vendedor, ''))) = ''
			   OR NOT EXISTS (SELECT 1 FROM dbo.MAEVENDE MV WITH (NOLOCK) WHERE RTRIM(LTRIM(MV.IDVENDE)) = RTRIM(LTRIM(COT.cd_vendedor)));
		END
		ELSE
		BEGIN
			UPDATE @Cotizacion
			SET cd_vendedor = '000'
			WHERE RTRIM(LTRIM(ISNULL(cd_vendedor, ''))) = '';
		END;

		-- Si la ciudad aún está vacía, buscar en dbo.TERCEROS si existe
		IF OBJECT_ID('dbo.TERCEROS') IS NOT NULL
		BEGIN
			UPDATE COT
			SET COT.ds_cliente_ciudad = COALESCE(NULLIF(RTRIM(LTRIM(COT.ds_cliente_ciudad)), ''), NULLIF(RTRIM(LTRIM(T.CIUDAD)), ''))
			FROM @Cotizacion COT
			JOIN dbo.TERCEROS T ON RTRIM(LTRIM(T.IDTERCERO)) = RTRIM(LTRIM(COT.cd_tercero_codigo)) OR RTRIM(LTRIM(T.IDTERCERO)) = RTRIM(LTRIM(COT.cd_cliente_codigo))
			WHERE COT.ds_cliente_ciudad IS NULL OR RTRIM(LTRIM(COT.ds_cliente_ciudad)) = '';
		END;

		-- Salvaguarda: garantizar que ds_cliente_ciudad nunca quede vacía en @Cotizacion para que no detenga el proceso
		UPDATE @Cotizacion
		SET ds_cliente_ciudad = 'BOGOTA'
		WHERE ds_cliente_ciudad IS NULL OR RTRIM(LTRIM(ds_cliente_ciudad)) = '';
 
		-- Verificar si la cotización ya existe en Zeus ERP (por consecutivo exacto, numérico o con ceros a la izquierda)
		IF OBJECT_ID('dbo.Cotizacion', 'U') IS NOT NULL
		BEGIN
			UPDATE C
			SET 
				C.bl_existe = 1,
				C.id_Cotizacion = EX.id
			FROM @Cotizacion C
			JOIN dbo.Cotizacion EX WITH (NOLOCK) ON 
				RTRIM(LTRIM(EX.cd_consecutivo)) = RTRIM(LTRIM(C.cd_consecutivo))
				OR (
					ISNUMERIC(RTRIM(LTRIM(EX.cd_consecutivo))) = 1 
					AND ISNUMERIC(RTRIM(LTRIM(C.cd_consecutivo))) = 1 
					AND CAST(RTRIM(LTRIM(EX.cd_consecutivo)) AS BIGINT) = CAST(RTRIM(LTRIM(C.cd_consecutivo)) AS BIGINT)
				)
				OR RIGHT('00000000' + RTRIM(LTRIM(EX.cd_consecutivo)), 8) = RTRIM(LTRIM(C.cd_consecutivo));

			-- Normalizar consecutivo, ciudad, teléfono y tiqueteador en dbo.Cotizacion si estaban vacíos o descalzados
			UPDATE EX
			SET 
				EX.cd_consecutivo = C.cd_consecutivo,
				EX.ds_cliente_ciudad = CASE WHEN C.ds_cliente_ciudad IS NOT NULL AND RTRIM(LTRIM(C.ds_cliente_ciudad)) <> '' AND RTRIM(LTRIM(C.ds_cliente_ciudad)) <> 'BOGOTA' THEN C.ds_cliente_ciudad WHEN EX.ds_cliente_ciudad IS NULL OR RTRIM(LTRIM(EX.ds_cliente_ciudad)) = '' THEN C.ds_cliente_ciudad ELSE EX.ds_cliente_ciudad END,
				EX.ds_cliente_tel = CASE WHEN C.ds_cliente_tel IS NOT NULL AND RTRIM(LTRIM(C.ds_cliente_tel)) <> '' THEN C.ds_cliente_tel ELSE EX.ds_cliente_tel END,
				EX.id_tiqueteador = CASE WHEN C.id_tiqueteador IS NOT NULL AND C.id_tiqueteador > 0 THEN C.id_tiqueteador ELSE EX.id_tiqueteador END
			FROM dbo.Cotizacion EX
			JOIN @Cotizacion C ON 
				EX.id = C.id_Cotizacion;
		END;

		INSERT INTO @CotizacionServicios(
			id_TiposConceptFac ,
			id_ConceptoFacturacion ,
			id_TiposServicio ,
			id_Cotizacion ,
			id_fac_factura ,
			id_fac_remision,
			cd_proveedores ,
			ds_tiposervnm ,
			cd_prov_hotel,
			cd_prov_car,
			cd_prov_air,
			ds_destino ,
			ds_servicio ,
			ds_descrip,
			ds_paxname,
			ds_paxape,
			cd_paxtype,
			in_nacionalidad ,
			cd_voucher ,
			in_cantpax ,
			dt_llegada ,
			dt_salida ,
			cd_cencosto ,
			cd_auxiliar ,
			cd_item ,
			am_valorprov ,
			id_monedaprov ,
			ds_InfoAdicional ,
			id_carrental ,
			id_hoteles ,
			bl_anulado ,
			cd_tiquete ,
			cd_fuente_anul ,
			cd_serie_anul ,
			cd_consecutivo_anul ,
			id_usuario_anul,
			id_sucursal_anul,
			id_implante_anul,
			am_basecomisionable,
			am_porcomision ,
			cd_voucherPrefijo,
			bl_notdomicilionacional,
			Valor_Comision,
			Valor_Recaudo,
			dias_recaudo,
			ds_paxClasificacion,
			id_tipoplan,
			id_acomodacion ,
			in_dias,
			in_noches ,
			ds_records ,
			id_GrConcepto,
			in_diasSrv,
			in_nochesSrv ,
			Id_Especialista ,
			am_porcentaje_descuento ,
			am_valor_descuento ,
			ds_motivo_descuento ,
			id_cargosdesc_descuento,
			in_NumeroOpcion ,
			dt_FechaSalidaSrv ,
			dt_FechaLlegadaSrv ,
			cd_localizador ,
			cd_voucherpax ,
			am_basecomisionableprov ,
			am_porcomisionprov ,
			cd_NumeFac ,
			dt_VenceFac ,
			id_AcomodacionSrv ,
			id_TipoPlanSrv ,
			in_habitaciones ,
			in_habitacionesSrv ,
			cd_Consecutivo_VariablesAdicionales ,
			cd_confirmacion,
			ds_confirmadopor,
			cd_paxidentificacion,
			bl_politicaCancelacion,
			dt_politicaCancelacion,
			id_tipoHabitacion,
			id_fac_facturaComision,
			id_fac_remisionComision,
			id_TarjetaAsistencia,
			id_Regiones,
			Iden_GDS,
			id_sys_entidades,
			ds_TipoAuto,
			ds_Origen,
			ds_DirOrigen ,
			ds_DirDestino,
			ds_TipoTarifa,
			am_ValorUSD,
			ds_NoVuelo ,
			ds_Vehiculo,
			ds_Placa ,
			ds_CategoriaVehiculo ,
			ds_NombreConductor ,
			ds_telefono ,
			ds_IdiomaConductor ,
			id_MonedaSrv ,
			id_TipoServicio ,
			id_Aerolinea ,
			in_EdadPax,
			am_PorFacParcial,
			ds_GDS,
			dt_fechaficheroBBVA,
			bl_tiquete,
			am_basedescuento,
			am_pordescuento,
			id_CotizacionServicios_Depende,
			id_CotizacionServicios,
			cd_Cotizacion
		 )
		 SELECT
			id_TiposConceptFac = ISNULL(CF.id_TiposConceptoFacturacion, ISNULL((SELECT TOP 1 id_TiposConceptoFacturacion FROM dbo.ConceptoFacturacion WHERE RTRIM(LTRIM(cd_codigo)) = RTRIM(LTRIM(C.CotizacionServicios.value('cd_conceptofacturacion[1]','VARCHAR(25)')))), ISNULL((SELECT TOP 1 id_TiposConceptoFacturacion FROM dbo.ConceptoFacturacion WHERE RTRIM(LTRIM(cd_codigo)) = 'SOP'), 2))),
			id_ConceptoFacturacion = ISNULL(CF.id, ISNULL((SELECT TOP 1 id FROM dbo.ConceptoFacturacion WHERE RTRIM(LTRIM(cd_codigo)) = RTRIM(LTRIM(C.CotizacionServicios.value('cd_conceptofacturacion[1]','VARCHAR(25)')))), ISNULL((SELECT TOP 1 id FROM dbo.ConceptoFacturacion WHERE RTRIM(LTRIM(cd_codigo)) = 'SOP'), 3))),
			id_TiposServicio = CASE
				WHEN LTRIM(RTRIM(ISNULL(C.CotizacionServicios.value('cd_tiposservicio[1]','VARCHAR(50)'), ''))) = '' THEN NULL
				ELSE COALESCE(
					TS.id,
					(SELECT TOP 1 id FROM dbo.TiposServicios WHERE ISNULL(bl_inactivo, 0) = 0 AND RTRIM(LTRIM(cd_codigo)) = RTRIM(LTRIM(C.CotizacionServicios.value('cd_tiposservicio[1]','VARCHAR(50)')))),
					(SELECT TOP 1 id FROM dbo.TiposServicios WHERE ISNULL(bl_inactivo, 0) = 0 AND RTRIM(LTRIM(ds_nombre)) = RTRIM(LTRIM(C.CotizacionServicios.value('cd_tiposservicio[1]','VARCHAR(100)'))))
				)
			END,
			id_Cotizacion=NULL ,
			id_fac_factura=NULL ,
			id_fac_remision=NULL,
			cd_proveedores=ISNULL(C.CotizacionServicios.value('cd_proveedores[1]','VARCHAR(25)'),'') ,
			ds_tiposervnm=ISNULL(C.CotizacionServicios.value('ds_tiposervnm[1]','VARCHAR(25)'),'') ,
			cd_prov_hotel=ISNULL(C.CotizacionServicios.value('cd_prov_hotel[1]','VARCHAR(25)'),'') ,
			cd_prov_car=ISNULL(C.CotizacionServicios.value('cd_prov_car[1]','VARCHAR(25)'),'') ,
			cd_prov_air=ISNULL(C.CotizacionServicios.value('cd_prov_air[1]','VARCHAR(25)'),'') ,
			ds_destino=SUBSTRING(ISNULL(C.CotizacionServicios.value('ds_destino[1]','VARCHAR(100)'),''), 1, 30) ,
			ds_servicio=ISNULL(C.CotizacionServicios.value('ds_servicio[1]','VARCHAR(250)'), ISNULL(C.CotizacionServicios.value('servicios[1]','VARCHAR(250)'), '')) ,
			ds_descrip=ISNULL(C.CotizacionServicios.value('ds_descrip[1]','VARCHAR(4000)'),'') ,
			ds_paxname=SUBSTRING(ISNULL(C.CotizacionServicios.value('ds_paxname[1]','VARCHAR(150)'),''), 1, 20) ,
			ds_paxape=SUBSTRING(ISNULL(C.CotizacionServicios.value('ds_paxape[1]','VARCHAR(150)'),''), 1, 20) ,
			cd_paxtype=SUBSTRING(ISNULL(C.CotizacionServicios.value('cd_paxtype[1]','VARCHAR(50)'),''), 1, 3) ,
			in_nacionalidad=ISNULL(C.CotizacionServicios.value('in_nacionalidad[1]','INT'),1) ,
			cd_voucher=SUBSTRING(ISNULL(C.CotizacionServicios.value('cd_voucher[1]','VARCHAR(50)'),''), 1, 20) ,
			in_cantpax=ISNULL(C.CotizacionServicios.value('in_cantpax[1]','INT'),1) ,
			-- En Zeus ERP (dbo.CotizacionServicios):
			-- dt_salida = Check In (Fecha Inicial)
			-- dt_llegada = Check Out (Fecha Final)
			-- dt_FechaSalidaSrv = Salida del servicio (Fecha Inicial)
			-- dt_FechaLlegadaSrv = Llegada del servicio (Fecha Final)
			-- NOTA POSICIONAL T-SQL: En el INSERT la columna ordinal 16 es dt_llegada y la 17 es dt_salida.
			dt_llegada=COALESCE(C.CotizacionServicios.value('dt_fechallegadasrv[1]','SMALLDATETIME'), C.CotizacionServicios.value('dt_salida[1]','SMALLDATETIME'), C.CotizacionServicios.value('fecha_salida[1]','SMALLDATETIME'), '19000101'),
			dt_salida=COALESCE(C.CotizacionServicios.value('dt_fechasalidasrv[1]','SMALLDATETIME'), C.CotizacionServicios.value('dt_llegada[1]','SMALLDATETIME'), C.CotizacionServicios.value('fecha_llegada[1]','SMALLDATETIME'), '19000101'),
			cd_cencosto=SUBSTRING(ISNULL(C.CotizacionServicios.value('cd_cencosto[1]','VARCHAR(50)'),''), 1, 16)  ,
			cd_auxiliar=SUBSTRING(ISNULL(C.CotizacionServicios.value('cd_auxiliar[1]','VARCHAR(50)'),''), 1, 16)  ,
			cd_item =SUBSTRING(ISNULL(C.CotizacionServicios.value('cd_item[1]','VARCHAR(50)'),''), 1, 16) ,
			am_valorprov = 0,
			id_monedaprov = NULL,
			ds_InfoAdicional ='',
			id_carrental = NULL,
			id_hoteles = H.id,
			bl_anulado = 0,
			cd_tiquete ='',
			cd_fuente_anul ='',
			cd_serie_anul ='',
			cd_consecutivo_anul ='',
			id_usuario_anul=NULL,
			id_sucursal_anul=NULL,
			id_implante_anul=NULL,
			am_basecomisionable=ISNULL(C.CotizacionServicios.value('am_basecomisionable[1]','MONEY'),0) ,
			am_porcomision=ISNULL(C.CotizacionServicios.value('am_porcomision[1]','MONEY'),0) ,
			cd_voucherPrefijo='',
			bl_notdomicilionacional=0,
			Valor_Comision=ISNULL(C.CotizacionServicios.value('valor_comision[1]','MONEY'),0) ,
			Valor_Recaudo=0,
			dias_recaudo=0,
			ds_paxClasificacion=SUBSTRING(ISNULL(C.CotizacionServicios.value('ds_paxclasificacion[1]','VARCHAR(50)'),''), 1, 7) ,
			id_tipoplan=NULL,
			id_acomodacion=NULL ,
			in_dias=COALESCE(
				NULLIF(C.CotizacionServicios.value('in_dias[1]','INT'), 0),
				NULLIF(C.CotizacionServicios.value('in_noches[1]','INT'), 0),
				NULLIF(ABS(DATEDIFF(day, 
					COALESCE(C.CotizacionServicios.value('dt_fechasalidasrv[1]','SMALLDATETIME'), C.CotizacionServicios.value('dt_salida[1]','SMALLDATETIME'), C.CotizacionServicios.value('fecha_salida[1]','SMALLDATETIME'), C.CotizacionServicios.value('dt_llegada[1]','SMALLDATETIME')), 
					COALESCE(C.CotizacionServicios.value('dt_fechallegadasrv[1]','SMALLDATETIME'), C.CotizacionServicios.value('dt_llegada[1]','SMALLDATETIME'), C.CotizacionServicios.value('fecha_llegada[1]','SMALLDATETIME'), C.CotizacionServicios.value('dt_salida[1]','SMALLDATETIME'))
				)), 0),
				1
			),
			in_noches=COALESCE(
				NULLIF(C.CotizacionServicios.value('in_noches[1]','INT'), 0),
				NULLIF(C.CotizacionServicios.value('in_dias[1]','INT'), 0),
				NULLIF(ABS(DATEDIFF(day, 
					COALESCE(C.CotizacionServicios.value('dt_fechasalidasrv[1]','SMALLDATETIME'), C.CotizacionServicios.value('dt_salida[1]','SMALLDATETIME'), C.CotizacionServicios.value('fecha_salida[1]','SMALLDATETIME'), C.CotizacionServicios.value('dt_llegada[1]','SMALLDATETIME')), 
					COALESCE(C.CotizacionServicios.value('dt_fechallegadasrv[1]','SMALLDATETIME'), C.CotizacionServicios.value('dt_llegada[1]','SMALLDATETIME'), C.CotizacionServicios.value('fecha_llegada[1]','SMALLDATETIME'), C.CotizacionServicios.value('dt_salida[1]','SMALLDATETIME'))
				)), 0),
				1
			),
			ds_records =SUBSTRING(COALESCE(NULLIF(LTRIM(RTRIM(C.CotizacionServicios.value('ds_records[1]','VARCHAR(100)'))), ''), NULLIF(LTRIM(RTRIM(C.CotizacionServicios.value('cd_localizador[1]','VARCHAR(100)'))), ''), NULLIF(LTRIM(RTRIM(C.CotizacionServicios.value('codigoreserva[1]','VARCHAR(100)'))), ''), ''), 1, 25) ,
			id_GrConcepto=NULL,
			in_diasSrv=COALESCE(
				NULLIF(C.CotizacionServicios.value('in_diassrv[1]','INT'), 0),
				NULLIF(C.CotizacionServicios.value('in_dias[1]','INT'), 0),
				NULLIF(C.CotizacionServicios.value('in_noches[1]','INT'), 0),
				NULLIF(ABS(DATEDIFF(day, 
					COALESCE(C.CotizacionServicios.value('dt_fechasalidasrv[1]','SMALLDATETIME'), C.CotizacionServicios.value('dt_salida[1]','SMALLDATETIME'), C.CotizacionServicios.value('fecha_salida[1]','SMALLDATETIME'), C.CotizacionServicios.value('dt_llegada[1]','SMALLDATETIME')), 
					COALESCE(C.CotizacionServicios.value('dt_fechallegadasrv[1]','SMALLDATETIME'), C.CotizacionServicios.value('dt_llegada[1]','SMALLDATETIME'), C.CotizacionServicios.value('fecha_llegada[1]','SMALLDATETIME'), C.CotizacionServicios.value('dt_salida[1]','SMALLDATETIME'))
				)), 0),
				1
			),
			in_nochesSrv=COALESCE(
				NULLIF(C.CotizacionServicios.value('in_nochessrv[1]','INT'), 0),
				NULLIF(C.CotizacionServicios.value('in_noches[1]','INT'), 0),
				NULLIF(C.CotizacionServicios.value('in_dias[1]','INT'), 0),
				NULLIF(ABS(DATEDIFF(day, 
					COALESCE(C.CotizacionServicios.value('dt_fechasalidasrv[1]','SMALLDATETIME'), C.CotizacionServicios.value('dt_salida[1]','SMALLDATETIME'), C.CotizacionServicios.value('fecha_salida[1]','SMALLDATETIME'), C.CotizacionServicios.value('dt_llegada[1]','SMALLDATETIME')), 
					COALESCE(C.CotizacionServicios.value('dt_fechallegadasrv[1]','SMALLDATETIME'), C.CotizacionServicios.value('dt_llegada[1]','SMALLDATETIME'), C.CotizacionServicios.value('fecha_llegada[1]','SMALLDATETIME'), C.CotizacionServicios.value('dt_salida[1]','SMALLDATETIME'))
				)), 0),
				1
			),
			Id_Especialista=NULL ,
			am_porcentaje_descuento=0 ,
			am_valor_descuento=0 ,
			ds_motivo_descuento='' ,
			id_cargosdesc_descuento=NULL,
			in_NumeroOpcion=0 ,
			dt_FechaSalidaSrv=COALESCE(C.CotizacionServicios.value('dt_fechasalidasrv[1]','SMALLDATETIME'), C.CotizacionServicios.value('dt_salida[1]','SMALLDATETIME'), C.CotizacionServicios.value('fecha_salida[1]','SMALLDATETIME'), C.CotizacionServicios.value('dt_llegada[1]','SMALLDATETIME'), GETDATE()) ,
			dt_FechaLlegadaSrv=COALESCE(C.CotizacionServicios.value('dt_fechallegadasrv[1]','SMALLDATETIME'), C.CotizacionServicios.value('dt_llegada[1]','SMALLDATETIME'), C.CotizacionServicios.value('fecha_llegada[1]','SMALLDATETIME'), C.CotizacionServicios.value('dt_salida[1]','SMALLDATETIME'), GETDATE()) ,
			cd_localizador=SUBSTRING(COALESCE(NULLIF(LTRIM(RTRIM(C.CotizacionServicios.value('cd_localizador[1]','VARCHAR(100)'))), ''), NULLIF(LTRIM(RTRIM(C.CotizacionServicios.value('ds_records[1]','VARCHAR(100)'))), ''), NULLIF(LTRIM(RTRIM(C.CotizacionServicios.value('codigoreserva[1]','VARCHAR(100)'))), ''), ''), 1, 25) ,
			cd_voucherpax=SUBSTRING(ISNULL(C.CotizacionServicios.value('cd_voucherpax[1]','VARCHAR(50)'),''), 1, 25) ,
			am_basecomisionableprov=0 ,
			am_porcomisionprov=0 ,
			cd_NumeFac=SUBSTRING(ISNULL(C.CotizacionServicios.value('cd_numefac[1]','VARCHAR(50)'),''), 1, 15) ,
			dt_VenceFac=GETDATE() ,
			id_AcomodacionSrv=NULL ,
			id_TipoPlanSrv=NULL ,
			in_habitaciones=COALESCE(NULLIF(C.CotizacionServicios.value('in_habitaciones[1]','INT'), 0), 1) ,
			in_habitacionesSrv=COALESCE(NULLIF(C.CotizacionServicios.value('in_habitacionessrv[1]','INT'), 0), NULLIF(C.CotizacionServicios.value('in_habitaciones[1]','INT'), 0), 1) ,
			cd_Consecutivo_VariablesAdicionales=SUBSTRING(ISNULL(C.CotizacionServicios.value('cd_consecutivo_variablesadicionales[1]','VARCHAR(50)'),''), 1, 8) ,
			cd_confirmacion=SUBSTRING(COALESCE(NULLIF(LTRIM(RTRIM(C.CotizacionServicios.value('cd_confirmacion[1]','VARCHAR(100)'))), ''), NULLIF(LTRIM(RTRIM(C.CotizacionServicios.value('ds_records[1]','VARCHAR(100)'))), ''), NULLIF(LTRIM(RTRIM(C.CotizacionServicios.value('cd_localizador[1]','VARCHAR(100)'))), ''), ''), 1, 25),
			ds_confirmadopor=SUBSTRING(ISNULL(C.CotizacionServicios.value('ds_confirmadopor[1]','VARCHAR(500)'),''), 1, 250),
			cd_paxidentificacion=SUBSTRING(ISNULL(C.CotizacionServicios.value('cd_paxidentificacion[1]','VARCHAR(50)'),''), 1, 25),
			bl_politicaCancelacion=0,
			dt_politicaCancelacion=NULL,
			id_tipoHabitacion=NULL,
			id_fac_facturaComision=NULL,
			id_fac_remisionComision=NULL,
			id_TarjetaAsistencia=NULL,
			id_Regiones=NULL,
			Iden_GDS=NULL,
			id_sys_entidades=ISNULL(NULLIF(TRY_CAST(C.CotizacionServicios.value('id_sys_entidades[1]','VARCHAR(25)') AS INT), 0), 109),
			ds_TipoAuto='',
			ds_Origen='',
			ds_DirOrigen='' ,
			ds_DirDestino='',
			ds_TipoTarifa='',
			am_ValorUSD=1,
			ds_NoVuelo='' ,
			ds_Vehiculo='',
			ds_Placa='' ,
			ds_CategoriaVehiculo='' ,
			ds_NombreConductor='' ,
			ds_telefono='' ,
			ds_IdiomaConductor='' ,
			id_MonedaSrv=NULL,
			id_TipoServicio=NULL ,
			id_Aerolinea=NULL ,
			in_EdadPax=0,
			am_PorFacParcial=0,
			ds_GDS=SUBSTRING(ISNULL(C.CotizacionServicios.value('ds_gds[1]','VARCHAR(50)'),''), 1, 2),
			dt_fechaficheroBBVA=GETDATE(),
			bl_tiquete=0,
			am_basedescuento=0,
			am_pordescuento=0,
			id_CotizacionServicios_Depende=NULL,
			id_CotizacionServicios=NULL,
			cd_Cotizacion = CASE 
				WHEN ISNUMERIC(RTRIM(LTRIM(COALESCE(C.CotizacionServicios.value('cd_cotizacion[1]','VARCHAR(25)'), C.CotizacionServicios.value('cd_Cotizacion[1]','VARCHAR(25)'))))) = 1 
				     AND LEN(RTRIM(LTRIM(COALESCE(C.CotizacionServicios.value('cd_cotizacion[1]','VARCHAR(25)'), C.CotizacionServicios.value('cd_Cotizacion[1]','VARCHAR(25)'))))) < 8
				THEN RIGHT('00000000' + RTRIM(LTRIM(COALESCE(C.CotizacionServicios.value('cd_cotizacion[1]','VARCHAR(25)'), C.CotizacionServicios.value('cd_Cotizacion[1]','VARCHAR(25)')))), 8)
				ELSE SUBSTRING(RTRIM(LTRIM(COALESCE(C.CotizacionServicios.value('cd_cotizacion[1]','VARCHAR(25)'), C.CotizacionServicios.value('cd_Cotizacion[1]','VARCHAR(25)'), ''))), 1, 8)
			END 
		 FROM @xmlData.nodes('Cotizaciones/Cotizacion/CotizacionServicios') AS C(CotizacionServicios)
		 LEFT JOIN dbo.ConceptoFacturacion CF ON RTRIM(LTRIM(CF.cd_codigo)) = RTRIM(LTRIM(C.CotizacionServicios.value('cd_conceptofacturacion[1]','VARCHAR(25)')))
		 LEFT JOIN dbo.TiposServicios TS ON RTRIM(LTRIM(TS.cd_codigo)) = RTRIM(LTRIM(C.CotizacionServicios.value('cd_tiposservicio[1]','VARCHAR(25)'))) AND ISNULL(TS.bl_inactivo, 0) = 0
		 LEFT JOIN dbo.Hoteles H ON H.cd_codigo=C.CotizacionServicios.value('cd_hoteles[1]','VARCHAR(25)')
        
		-- Resolver IDTERCERO (NIT/Tercero) para Proveedores en @CotizacionServicios
		IF OBJECT_ID('dbo.PROVEEDORES') IS NOT NULL
		BEGIN
			UPDATE CS
			SET CS.cd_proveedores = COALESCE(NULLIF(RTRIM(LTRIM(P.IDTERCERO)), ''), CS.cd_proveedores)
			FROM @CotizacionServicios CS
			JOIN dbo.PROVEEDORES P ON RTRIM(P.IDPROVE) = RTRIM(CS.cd_proveedores) OR RTRIM(P.IDTERCERO) = RTRIM(CS.cd_proveedores)
			WHERE P.IDTERCERO IS NOT NULL AND LTRIM(RTRIM(P.IDTERCERO)) <> '';
		END;

		INSERT INTO @CotizacionServicios_PaxAdicional(
			id_Cotizacion,
			id_CotizacionServicios,
			ds_paxape,
			ds_paxname,
			ds_paxprefix,
			ds_paxClasificacion,
			cd_voucherpax,
			cd_paxidentificacion,
			in_edad,
			cd_tiquete,
			cd_Cotizacion,
			cd_CotizacionServicios
		)
		SELECT
			id_Cotizacion=NULL,
			id_CotizacionServicios=NULL,
			ds_paxape=ISNULL(C.CotizacionServicios_PaxAdicional.value('ds_paxape[1]','VARCHAR(30)'),''),
			ds_paxname=ISNULL(C.CotizacionServicios_PaxAdicional.value('ds_paxname[1]','VARCHAR(30)'),''),
			ds_paxprefix=ISNULL(C.CotizacionServicios_PaxAdicional.value('ds_paxprefix[1]','VARCHAR(3)'),''),
			ds_paxClasificacion=ISNULL(C.CotizacionServicios_PaxAdicional.value('ds_paxClasificacion[1]','VARCHAR(7)'),''),
			cd_voucherpax=ISNULL(C.CotizacionServicios_PaxAdicional.value('cd_voucherpax[1]','VARCHAR(25)'),''),
			cd_paxidentificacion=ISNULL(C.CotizacionServicios_PaxAdicional.value('cd_tiquete[1]','VARCHAR(25)'),''),
			in_edad=ISNULL(C.CotizacionServicios_PaxAdicional.value('in_edad[1]','INT'),''),
			cd_tiquete=ISNULL(C.CotizacionServicios_PaxAdicional.value('cd_tiquete[1]','VARCHAR(11)'),''),
			cd_Cotizacion=ISNULL(C.CotizacionServicios_PaxAdicional.value('cd_cotizacion[1]','VARCHAR(25)'),''),
			cd_CotizacionServicios=ISNULL(C.CotizacionServicios_PaxAdicional.value('cd_cotizacionservicios[1]','VARCHAR(25)'),'') 
		FROM @xmlData.nodes('Cotizaciones/Cotizacion/CotizacionServicios/CotizacionServicios_PaxAdicional') AS C(CotizacionServicios_PaxAdicional)	
		
		INSERT INTO @CotizacionCargos(
			id_CotizacionServicios,
			id_cargosdesc,
			ds_cargonm,
			bl_noshow,
			am_contado ,
			am_credito ,
			am_contado_ME ,
			am_credito_ME ,
			id_CotizacionCargos,
			cd_CotizacionCargos,
			cd_Cotizacion,
			cd_CotizacionServicios
		 )
		 SELECT 
			id_CotizacionServicios=NULL,
			id_cargosdesc=COALESCE(CD.id, TRY_CAST(C.CotizacionCargos.value('id_cargosdesc[1]','VARCHAR(25)') AS INT), (SELECT TOP 1 id FROM dbo.CargosDesc WHERE ds_nombre = C.CotizacionCargos.value('ds_cargonm[1]','VARCHAR(50)')), 1),
			ds_cargonm=ISNULL(C.CotizacionCargos.value('ds_cargonm[1]','VARCHAR(50)'),''),
			bl_noshow=ISNULL(C.CotizacionCargos.value('bl_noshow[1]','INT'),''),
			am_contado=ISNULL(C.CotizacionCargos.value('am_contado[1]','MONEY'),''),
			am_credito=ISNULL(C.CotizacionCargos.value('am_credito[1]','MONEY'),''),
			am_contado_ME=ISNULL(C.CotizacionCargos.value('am_contado_ME[1]','MONEY'),''),
			am_credito_ME=ISNULL(C.CotizacionCargos.value('am_credito_ME[1]','MONEY'),''),
			id_CotizacionCargos=NULL,
			cd_CotizacionCargos = ISNULL(C.CotizacionCargos.value('cd_cotizacioncargos[1]','VARCHAR(25)'),''),
			cd_Cotizacion=ISNULL(C.CotizacionCargos.value('cd_cotizacion[1]','VARCHAR(25)'),''),
			cd_CotizacionServicios=ISNULL(C.CotizacionCargos.value('cd_cotizacionservicios[1]','VARCHAR(25)'),'') 
		 FROM @xmlData.nodes('Cotizaciones/Cotizacion/CotizacionServicios/CotizacionCargos') AS C(CotizacionCargos)
		 LEFT JOIN dbo.CargosDesc CD ON CD.cd_codigo=ISNULL(C.CotizacionCargos.value('cd_cargosdesc[1]','VARCHAR(3)'),'') 

		INSERT INTO @CotizacionImpuestos(
			id_CotizacionCargos,
			id_ImpRet,
			ds_Impas,
			cd_impcta,
			am_porcentaje,
			bl_contabilizar,
			am_contado,
			am_credito,
			am_contado_ME,
			am_credito_ME,
			cd_CotizacionImpuestos,
			cd_CotizacionCargos,
			cd_Cotizacion,
			cd_CotizacionServicios
		)
		SELECT
			id_CotizacionCargos=NULL,
			id_ImpRet=IR.id,
			ds_Impas= ISNULL(C.CotizacionImpuestos.value('ds_impas[1]','VARCHAR(16)'),''),
			cd_impcta= ISNULL(C.CotizacionImpuestos.value('cd_impcta[1]','VARCHAR(16)'),''),
			am_porcentaje=ISNULL(C.CotizacionImpuestos.value('am_porcentaje[1]','MONEY'),0),
			bl_contabilizar=ISNULL(C.CotizacionImpuestos.value('bl_contabilizar[1]','INT'),0),
			am_contado=ISNULL(C.CotizacionImpuestos.value('am_contado[1]','MONEY'),0),
			am_credito=ISNULL(C.CotizacionImpuestos.value('am_credito[1]','MONEY'),0),
			am_contado_ME=ISNULL(C.CotizacionImpuestos.value('am_contado_ME[1]','MONEY'),0),
			am_credito_ME=ISNULL(C.CotizacionImpuestos.value('am_credito_ME[1]','MONEY'),0),
			cd_CotizacionImpuestos = ISNULL(C.CotizacionImpuestos.value('cd_cotizacionimpuestos[1]','VARCHAR(25)'),''),
			cd_CotizacionCargos = ISNULL(C.CotizacionImpuestos.value('cd_cotizacioncargos[1]','VARCHAR(25)'),''),
			cd_Cotizacion=ISNULL(C.CotizacionImpuestos.value('cd_cotizacion[1]','VARCHAR(25)'),''),
			cd_CotizacionServicios=ISNULL(C.CotizacionImpuestos.value('cd_cotizacionservicios[1]','VARCHAR(25)'),'')
		FROM @xmlData.nodes('Cotizaciones/Cotizacion/CotizacionServicios/CotizacionImpuestos') AS C(CotizacionImpuestos)
		OUTER APPLY (
			SELECT TOP 1 IR1.id, IR1.cd_cuenta
			FROM dbo.ImpRet IR1
			WHERE LTRIM(RTRIM(IR1.cd_codigo)) = LTRIM(RTRIM(C.CotizacionImpuestos.value('cd_impret[1]','VARCHAR(25)')))
			   OR IR1.id = TRY_CAST(C.CotizacionImpuestos.value('cd_impret[1]','VARCHAR(25)') AS INT)
			   OR LTRIM(RTRIM(IR1.ds_nombre)) = LTRIM(RTRIM(C.CotizacionImpuestos.value('ds_impas[1]','VARCHAR(50)')))
			ORDER BY CASE WHEN LTRIM(RTRIM(IR1.cd_codigo)) = LTRIM(RTRIM(C.CotizacionImpuestos.value('cd_impret[1]','VARCHAR(25)'))) THEN 1
			              WHEN IR1.id = TRY_CAST(C.CotizacionImpuestos.value('cd_impret[1]','VARCHAR(25)') AS INT) THEN 2
			              ELSE 3 END
		) IR 

		INSERT INTO @VariableDatosMaestro(
			IDEN_Maestro ,
			IDEN_Variable ,
			CodigoMaestro ,
			ValorNumerico ,
			ValorFecha ,
			ValorVarchar 
		 )
		 SELECT
			IDEN_Maestro=M.IDEN ,
			IDEN_Variable=V.IDEN ,
			CodigoMaestro=ISNULL(C.CotizacionServicios_VariableAdicional.value('cd_cotizacionservicios[1]','VARCHAR(50)'),'') ,
			ValorNumerico=NULL ,
			ValorFecha=NULL ,
			ValorVarchar=ISNULL(C.CotizacionServicios_VariableAdicional.value('ds_valor[1]','VARCHAR(500)'),'') 
		 FROM @xmlData.nodes('Cotizaciones/Cotizacion/CotizacionServicios/CotizacionServicios_VariableAdicional') AS C(CotizacionServicios_VariableAdicional)
		 LEFT JOIN dbo.VariableDefinicion V ON V.Nombre = ISNULL(C.CotizacionServicios_VariableAdicional.value('cd_codigo[1]','VARCHAR(25)'),'')
		 LEFT JOIN dbo.VariableDefinicionMaestro M ON M.Codigo = ISNULL(C.CotizacionServicios_VariableAdicional.value('ds_maestro[1]','VARCHAR(30)'),'')
		 
		 INSERT INTO @Fac_Servicios_TiposFacturacionHoteles (
			cd_Cotizacion,
			cd_CotizacionServicios,
			cd_TiposFacturacionHoteles,
			cd_cargosdesc,
			id_Fac_Servicios,
			id_CotizacionServicios,
			Id_TiposFacturacionHoteles,
			in_cantidad,
			am_valor,
			am_contado,
			am_credito,
			Id_Cotizacion_Solicitud,
			id_cargosdesc,
			ds_cargonm
		)
		SELECT cd_Cotizacion=ISNULL(C.TiposFacturacionHoteles.value('cd_cotizacion[1]','VARCHAR(25)'),''),
			   cd_CotizacionServicios=ISNULL(C.TiposFacturacionHoteles.value('cd_cotizacionservicios[1]','VARCHAR(25)'),''),
			   cd_TiposFacturacionHoteles=ISNULL(C.TiposFacturacionHoteles.value('cd_tiposfacturacionhoteles[1]','VARCHAR(25)'),''),
			   cd_cargosdesc=ISNULL(C.TiposFacturacionHoteles.value('cd_cargosdesc[1]','VARCHAR(25)'),'TAR'),
			   id_Fac_Servicios=NULL,
			   id_CotizacionServicios=NULL,
			   Id_TiposFacturacionHoteles=ISNULL(TF.id,5),
			   in_cantidad=ISNULL(C.TiposFacturacionHoteles.value('in_cantidad[1]','INT'),1),
			   am_valor=ISNULL(C.TiposFacturacionHoteles.value('am_valor[1]','MONEY'),0),
			   am_contado=ISNULL(C.TiposFacturacionHoteles.value('am_contado[1]','MONEY'),0),
			   am_credito=ISNULL(C.TiposFacturacionHoteles.value('am_credito[1]','MONEY'),0),
			   Id_Cotizacion_Solicitud=NULL,
			   id_cargosdesc=ISNULL(CD.id,1),
			   ds_cargonm=ISNULL(CD.ds_nombre,'Tarifa')
		FROM @xmlData.nodes('Cotizaciones/Cotizacion/CotizacionServicios/Fac_Servicios_TiposFacturacionHoteles') AS C(TiposFacturacionHoteles)
		LEFT JOIN dbo.TiposFacturacionHoteles TF ON TF.cd_codigo=ISNULL(C.TiposFacturacionHoteles.value('cd_tiposfacturacionhoteles[1]','VARCHAR(25)'),'') 
		LEFT JOIN dbo.CargosDesc CD ON CD.cd_codigo=ISNULL(C.TiposFacturacionHoteles.value('cd_cargosdesc[1]','VARCHAR(25)'),'') 

		INSERT INTO @CotizacionServicios_TipoProv(
			cd_Cotizacion,
			cd_CotizacionServicios,
			id_CotizacionServicios,
			id_TipoProveedores,
			cd_TipoProveedores,
			ds_TipoProveedores,
			cd_proveedores,
			ds_proveedores
		)
		SELECT
			cd_Cotizacion=ISNULL(C.CotizacionServicios_TipoProv.value('cd_cotizacion[1]','VARCHAR(25)'),''),
			cd_CotizacionServicios=ISNULL(C.CotizacionServicios_TipoProv.value('cd_cotizacionservicios[1]','VARCHAR(25)'),''),
			id_CotizacionServicios=NULL,
			id_TipoProveedores=ISNULL(TP.id,1),
			cd_TipoProveedores=ISNULL(TP.cd_codigo,'Hotel'),
			ds_TipoProveedores=ISNULL(TP.ds_descrip,'Proveedor Tipo Hotel'),
			cd_proveedores=ISNULL(H.cd_codigo,''),
			ds_proveedores=ISNULL(H.ds_nombre,'')	
		FROM @xmlData.nodes('Cotizaciones/Cotizacion/CotizacionServicios/CotizacionServicios_TipoProv') AS C(CotizacionServicios_TipoProv)
		LEFT JOIN dbo.TipoProveedores TP ON TP.cd_codigo=ISNULL(C.CotizacionServicios_TipoProv.value('cd_tipoproveedores[1]','VARCHAR(3)'),'')
		LEFT JOIN dbo.Hoteles H ON H.cd_codigo=ISNULL(C.CotizacionServicios_TipoProv.value('cd_proveedores[1]','VARCHAR(25)'),'')
		
		-- Validar Regla Universal de Cuentas Contables para Cotizaciones
		-- 1. CARGOS / SERVICIOS (3 Niveles: 1. Tipo de Servicio -> 2. Concepto de Facturación -> 3. Cargo)
		DECLARE @c_srv_name VARCHAR(100), @c_id_ts INT, @c_id_cf INT, @c_id_cd INT, @c_cargo_name VARCHAR(100), @c_acct VARCHAR(20), @c_cot_num VARCHAR(50);
		DECLARE curCotCargos CURSOR LOCAL FAST_FORWARD FOR
		SELECT 
			CS.ds_servicio,
			CS.id_TiposServicio,
			CS.id_ConceptoFacturacion,
			CC.id_cargosdesc,
			CC.ds_cargonm,
			CC.cd_Cotizacion
		FROM @CotizacionCargos CC
		JOIN @CotizacionServicios CS ON CS.cd_Consecutivo_VariablesAdicionales = CC.cd_CotizacionServicios AND CS.cd_Cotizacion = CC.cd_Cotizacion;

		OPEN curCotCargos;
		FETCH NEXT FROM curCotCargos INTO @c_srv_name, @c_id_ts, @c_id_cf, @c_id_cd, @c_cargo_name, @c_cot_num;
		WHILE @@FETCH_STATUS = 0
		BEGIN
			SET @c_acct = NULL;
			
			-- 1. Tipo de Servicio
			IF @c_id_ts IS NOT NULL
				SELECT TOP 1 @c_acct = cd_cuenta FROM dbo.TiposServicios WHERE id = @c_id_ts AND cd_cuenta IS NOT NULL AND RTRIM(LTRIM(cd_cuenta)) <> '';
				
			-- 2. Concepto de Facturación
			IF (@c_acct IS NULL OR RTRIM(LTRIM(@c_acct)) = '') AND @c_id_cf IS NOT NULL
				SELECT TOP 1 @c_acct = cd_cuenta FROM dbo.ConceptoFacturacion WHERE id = @c_id_cf AND cd_cuenta IS NOT NULL AND RTRIM(LTRIM(cd_cuenta)) <> '';
				
			-- 3. Cargo
			IF (@c_acct IS NULL OR RTRIM(LTRIM(@c_acct)) = '') AND @c_id_cd IS NOT NULL
				SELECT TOP 1 @c_acct = cd_cuenta FROM dbo.CargosDesc WHERE id = @c_id_cd AND cd_cuenta IS NOT NULL AND RTRIM(LTRIM(cd_cuenta)) <> '';
				
			IF @c_acct IS NULL OR RTRIM(LTRIM(@c_acct)) = ''
			BEGIN
				CLOSE curCotCargos;
				DEALLOCATE curCotCargos;
				DECLARE @err_cot_acct NVARCHAR(4000) = '❌ Cotización ' + ISNULL(@c_cot_num, '') + ': Error de Parametrización Contable: No fue posible determinar la cuenta contable para el Cargo/Servicio "' + ISNULL(@c_cargo_name, ISNULL(@c_srv_name, 'Cargo')) + '". Verifique la parametrización en Tipo de Servicio, Concepto de Facturación o Cargo.';
				RAISERROR(@err_cot_acct, 16, 1);
				RETURN;
			END

			FETCH NEXT FROM curCotCargos INTO @c_srv_name, @c_id_ts, @c_id_cf, @c_id_cd, @c_cargo_name, @c_cot_num;
		END
		CLOSE curCotCargos;
		DEALLOCATE curCotCargos;

		-- 2. IMPUESTOS (Directo desde ImpRet)
		DECLARE @c_tax_name VARCHAR(100), @c_id_ir INT, @c_tax_acct VARCHAR(20), @c_tax_cot VARCHAR(50);
		DECLARE curCotTaxes CURSOR LOCAL FAST_FORWARD FOR
		SELECT CI.ds_Impas, CI.id_ImpRet, CI.cd_Cotizacion
		FROM @CotizacionImpuestos CI;

		OPEN curCotTaxes;
		FETCH NEXT FROM curCotTaxes INTO @c_tax_name, @c_id_ir, @c_tax_cot;
		WHILE @@FETCH_STATUS = 0
		BEGIN
			SET @c_tax_acct = NULL;
			DECLARE @c_bl_cxp_provee BIT = 0;
			IF @c_id_ir IS NOT NULL
				SELECT TOP 1 
				       @c_tax_acct = cd_cuenta,
				       @c_bl_cxp_provee = ISNULL(bl_contabilizarCxPProvee, ISNULL(bl_contabilizar_proveedor, 0))
				FROM dbo.ImpRet WHERE id = @c_id_ir;
				
			IF ISNULL(@c_bl_cxp_provee, 0) = 0 AND (@c_tax_acct IS NULL OR RTRIM(LTRIM(@c_tax_acct)) = '')
			BEGIN
				CLOSE curCotTaxes;
				DEALLOCATE curCotTaxes;
				DECLARE @err_cot_tax NVARCHAR(4000) = '❌ Cotización ' + ISNULL(@c_tax_cot, '') + ': Error de Parametrización Contable: El Impuesto "' + ISNULL(@c_tax_name, 'Impuesto') + '" no tiene cuenta contable configurada en la tabla de Impuestos (ImpRet).';
				RAISERROR(@err_cot_tax, 16, 1);
				RETURN;
			END

			FETCH NEXT FROM curCotTaxes INTO @c_tax_name, @c_id_ir, @c_tax_cot;
		END
		CLOSE curCotTaxes;
		DEALLOCATE curCotTaxes;

		-- Insert (cd_consecutivo automático)
        INSERT INTO dbo.Cotizacion(
				id_sucursal,
				id_implante,
				cd_consecutivo,
				id_usuario,
				dt_fechacont,
				id_usuarioAct,  
				dt_fechaAct,
				dt_vence, 
				cd_tercero_codigo,
				ds_tercero_nombre,
				cd_cliente_codigo,
				ds_cliente_nombre,
				ds_cliente_dir,
				ds_cliente_ciudad,
				ds_cliente_tel,
				ds_cliente_dirdesp,
				ds_cliente_email,
				ds_cliente_contacto,
				ds_cliente_contacto_email,
				id_monedas_IATA,
				am_tcambio,
				cd_vendedor,
				id_tiqueteador,
				am_tcambiousd,
				id_tipoventa,
				ds_observacion,
				ds_Campo_libre1,
				ds_Campo_libre2,
				in_estado,
				bl_ManejaOpciones,
				in_NumeroOpciones,
				bl_CerrarCotizacion,
				in_OpcionSeleccionada,
				bl_grupos,
				id_Especialista,
				id_TipoFormaPagoProveedor,
				id_MedioReservacion,
				bl_comisiona,
				ds_alertasolicitud	,
				ds_FormaDePago ,
				bl_entregadoCliente,
				dt_entregadoCliente,
				id_sys_entidades, 
				id_MonedaPagoDestino,	
				id_FormaPagoDestino	,
				ds_DocumentoPagoDestino,
				BL_fechaPagoDestino,
				dt_CheckInPagoDestino,	
				dt_CheckOutPagoDestino,
				ds_hotelTieneTiquete, 
				ds_GDS, 
				id_evento
		)
		SELECT id_sucursal,
				id_implante,
				cd_consecutivo,
				id_usuario,
				dt_fechacont,
				id_usuarioAct,  
				dt_fechaAct,
				dt_vence, 
				cd_tercero_codigo,
				ds_tercero_nombre,
				cd_cliente_codigo,
				ds_cliente_nombre,
				ds_cliente_dir,
				ds_cliente_ciudad,
				ds_cliente_tel,
				ds_cliente_dirdesp,
				ds_cliente_email,
				ds_cliente_contacto,
				ds_cliente_contacto_email,
				id_monedas_IATA,
				am_tcambio,
				cd_vendedor,
				id_tiqueteador,
				am_tcambiousd,
				id_tipoventa,
				ds_observacion,
				ds_Campo_libre1,
				ds_Campo_libre2,
				in_estado,
				bl_ManejaOpciones,
				in_NumeroOpciones,
				bl_CerrarCotizacion,
				in_OpcionSeleccionada,
				bl_grupos,
				id_Especialista,
				id_TipoFormaPagoProveedor,
				id_MedioReservacion,
				bl_comisiona,
				ds_alertasolicitud	,
				ds_FormaDePago ,
				bl_entregadoCliente,
				dt_entregadoCliente,
				id_sys_entidades, 
				id_MonedaPagoDestino,	
				id_FormaPagoDestino	,
				ds_DocumentoPagoDestino,
				BL_fechaPagoDestino,
				dt_CheckInPagoDestino,	
				dt_CheckOutPagoDestino,
				ds_hotelTieneTiquete, 
				ds_GDS, 	
				id_evento
		FROM (
			SELECT *, ROW_NUMBER() OVER(PARTITION BY cd_consecutivo ORDER BY id ASC) AS rn_cot
			FROM @Cotizacion
		) COT_INSERT
		WHERE COT_INSERT.rn_cot = 1
		  AND COT_INSERT.bl_existe = 0
		  AND NOT EXISTS (
			  SELECT 1 FROM dbo.Cotizacion EX WITH (NOLOCK)
			  WHERE RTRIM(LTRIM(EX.cd_consecutivo)) = RTRIM(LTRIM(COT_INSERT.cd_consecutivo))
				 OR (
					 ISNUMERIC(RTRIM(LTRIM(EX.cd_consecutivo))) = 1 
					 AND ISNUMERIC(RTRIM(LTRIM(COT_INSERT.cd_consecutivo))) = 1 
					 AND CAST(RTRIM(LTRIM(EX.cd_consecutivo)) AS BIGINT) = CAST(RTRIM(LTRIM(COT_INSERT.cd_consecutivo)) AS BIGINT)
				 )
				 OR RIGHT('00000000' + RTRIM(LTRIM(EX.cd_consecutivo)), 8) = RTRIM(LTRIM(COT_INSERT.cd_consecutivo))
		  );

		UPDATE CC
		SET CC.id_cotizacion=C.id
		FROM @Cotizacion CC
		INNER JOIN dbo.Cotizacion C ON (C.id = CC.id_Cotizacion OR C.cd_consecutivo = CC.cd_consecutivo)

		UPDATE C
		SET C.ds_observacion = CASE WHEN ISNULL(LTRIM(RTRIM(CC.ds_observacion)), '') <> '' THEN CC.ds_observacion ELSE C.ds_observacion END,
		    C.ds_records = CASE WHEN ISNULL(LTRIM(RTRIM(CC.ds_records)), '') <> '' THEN CC.ds_records ELSE C.ds_records END
		FROM @Cotizacion CC
		INNER JOIN dbo.Cotizacion C ON C.id = CC.id_Cotizacion
		WHERE CC.bl_existe=1

		UPDATE CS
		SET CS.id_cotizacion=CC.id_Cotizacion
		FROM @CotizacionServicios CS
		INNER JOIN @Cotizacion CC ON (CC.cd_consecutivo=CS.cd_Cotizacion OR TRY_CAST(CC.cd_consecutivo AS INT) = TRY_CAST(CS.cd_Cotizacion AS INT))

		;WITH CTE_EX AS (
			SELECT CS_EX.*, ROW_NUMBER() OVER (PARTITION BY CS_EX.id_Cotizacion ORDER BY CS_EX.id ASC) AS rn
			FROM dbo.CotizacionServicios CS_EX
			INNER JOIN @Cotizacion CC ON CC.id_Cotizacion = CS_EX.id_Cotizacion AND CC.bl_existe = 1
		),
		CTE_NEW AS (
			SELECT CS.*, ROW_NUMBER() OVER (PARTITION BY CS.id_Cotizacion ORDER BY CS.id ASC) AS rn
			FROM @CotizacionServicios CS
			INNER JOIN @Cotizacion CC ON CC.id_Cotizacion = CS.id_Cotizacion AND CC.bl_existe = 1
		)
		UPDATE EX
		SET EX.ds_records = CASE WHEN ISNULL(LTRIM(RTRIM(COALESCE(N.ds_records, N1.ds_records))), '') <> '' THEN SUBSTRING(COALESCE(N.ds_records, N1.ds_records), 1, 25) ELSE EX.ds_records END,
		    EX.cd_localizador = CASE WHEN ISNULL(LTRIM(RTRIM(COALESCE(N.cd_localizador, N1.cd_localizador))), '') <> '' THEN SUBSTRING(COALESCE(N.cd_localizador, N1.cd_localizador), 1, 25) ELSE EX.cd_localizador END,
		    EX.cd_confirmacion = CASE WHEN ISNULL(LTRIM(RTRIM(COALESCE(N.cd_confirmacion, N1.cd_confirmacion))), '') <> '' THEN SUBSTRING(COALESCE(N.cd_confirmacion, N1.cd_confirmacion), 1, 25) ELSE EX.cd_confirmacion END,
		    EX.ds_servicio = CASE WHEN ISNULL(LTRIM(RTRIM(N.ds_servicio)), '') <> '' THEN SUBSTRING(N.ds_servicio, 1, 250) ELSE EX.ds_servicio END,
		    EX.ds_descrip = CASE WHEN ISNULL(LTRIM(RTRIM(N.ds_descrip)), '') <> '' THEN SUBSTRING(N.ds_descrip, 1, 4000) ELSE EX.ds_descrip END,
		    EX.ds_destino = CASE WHEN ISNULL(LTRIM(RTRIM(N.ds_destino)), '') <> '' THEN SUBSTRING(N.ds_destino, 1, 30) ELSE EX.ds_destino END,
		    EX.dt_llegada = COALESCE(N.dt_llegada, EX.dt_llegada),
		    EX.dt_salida = COALESCE(N.dt_salida, EX.dt_salida),
		    EX.dt_FechaSalidaSrv = COALESCE(N.dt_FechaSalidaSrv, EX.dt_FechaSalidaSrv),
		    EX.dt_FechaLlegadaSrv = COALESCE(N.dt_FechaLlegadaSrv, EX.dt_FechaLlegadaSrv),
		    EX.in_noches = COALESCE(NULLIF(N.in_noches, 0), NULLIF(EX.in_noches, 0), 1),
		    EX.in_nochesSrv = COALESCE(NULLIF(N.in_nochesSrv, 0), NULLIF(N.in_noches, 0), NULLIF(EX.in_nochesSrv, 0), NULLIF(EX.in_noches, 0), 1),
		    EX.in_dias = COALESCE(NULLIF(N.in_dias, 0), NULLIF(N.in_noches, 0), NULLIF(EX.in_dias, 0), 1),
		    EX.in_diasSrv = COALESCE(NULLIF(N.in_diasSrv, 0), NULLIF(N.in_dias, 0), NULLIF(EX.in_diasSrv, 0), 1),
		    EX.in_habitaciones = COALESCE(NULLIF(N.in_habitaciones, 0), NULLIF(EX.in_habitaciones, 0), 1),
		    EX.in_habitacionesSrv = COALESCE(NULLIF(N.in_habitacionesSrv, 0), NULLIF(EX.in_habitacionesSrv, 0), 1),
		    EX.id_TiposServicio = CASE WHEN N.id IS NOT NULL AND EX.id_fac_factura IS NULL THEN N.id_TiposServicio ELSE EX.id_TiposServicio END,
		    EX.cd_Consecutivo_VariablesAdicionales = COALESCE(NULLIF(N.cd_Consecutivo_VariablesAdicionales, ''), EX.cd_Consecutivo_VariablesAdicionales)
		FROM CTE_EX EX
		LEFT JOIN CTE_NEW N ON EX.id_Cotizacion = N.id_Cotizacion AND EX.rn = N.rn
		LEFT JOIN CTE_NEW N1 ON EX.id_Cotizacion = N1.id_Cotizacion AND N1.rn = 1;

		-- Si la cotización ya existía en Zeus (bl_existe = 1), mapear los id_CotizacionServicios correspondientes en @CotizacionServicios
		;WITH CTE_EX_MAP AS (
			SELECT CS_EX.id, CS_EX.id_Cotizacion, ROW_NUMBER() OVER (PARTITION BY CS_EX.id_Cotizacion ORDER BY CS_EX.id ASC) AS rn
			FROM dbo.CotizacionServicios CS_EX
			INNER JOIN @Cotizacion CC ON CC.id_Cotizacion = CS_EX.id_Cotizacion AND CC.bl_existe = 1
		),
		CTE_NEW_MAP AS (
			SELECT CS.id AS new_id, CS.id_Cotizacion, ROW_NUMBER() OVER (PARTITION BY CS.id_Cotizacion ORDER BY CS.id ASC) AS rn
			FROM @CotizacionServicios CS
			INNER JOIN @Cotizacion CC ON CC.id_Cotizacion = CS.id_Cotizacion AND CC.bl_existe = 1
		)
		UPDATE CS
		SET CS.id_CotizacionServicios = EX.id
		FROM @CotizacionServicios CS
		JOIN CTE_NEW_MAP N ON N.new_id = CS.id
		JOIN CTE_EX_MAP EX ON EX.id_Cotizacion = N.id_Cotizacion AND EX.rn = N.rn;
		
		INSERT INTO CotizacionServicios(
			id_TiposConceptFac,
			id_ConceptoFacturacion,
			id_TiposServicio,
			id_Cotizacion,
			id_fac_factura,
			id_fac_remision,
			cd_proveedores,
			ds_tiposervnm ,
			cd_prov_hotel,
			cd_prov_car,
			cd_prov_air,
			ds_destino ,
			ds_servicio,
			ds_descrip ,
			ds_paxname,
			ds_paxape,
			cd_paxtype ,
			in_nacionalidad,
			cd_voucher,
			in_cantpax ,
			dt_llegada ,
			dt_salida ,
			cd_cencosto ,
			cd_auxiliar,
			cd_item ,
			am_valorprov,
			id_monedaprov,
			ds_InfoAdicional,
			id_carrental,
			id_hoteles,
			bl_anulado ,
			cd_tiquete ,
			cd_fuente_anul ,
			cd_serie_anul ,
			cd_consecutivo_anul,
			id_usuario_anul,
			id_sucursal_anul,
			id_implante_anul,
			am_basecomisionable,
			am_porcomision,
			cd_voucherPrefijo,
			bl_notdomicilionacional,
			Valor_Comision,
			Valor_Recaudo,
			dias_recaudo,
			ds_paxClasificacion,
			id_tipoplan,
			id_acomodacion,
			in_dias,
			in_noches,
			ds_records,
			id_GrConcepto,
			in_diasSrv,
			in_nochesSrv,
			Id_Especialista,
			am_porcentaje_descuento,
			am_valor_descuento,
			ds_motivo_descuento,
			id_cargosdesc_descuento,
			in_NumeroOpcion,
			dt_FechaSalidaSrv,
			dt_FechaLlegadaSrv,
			cd_localizador,
			cd_voucherpax,
			am_basecomisionableprov,
			am_porcomisionprov,
			cd_NumeFac,
			dt_VenceFac,
			id_AcomodacionSrv,
			id_TipoPlanSrv,
			in_habitaciones,
			in_habitacionesSrv,
			cd_Consecutivo_VariablesAdicionales,
			cd_confirmacion ,
			ds_confirmadopor ,
			cd_paxidentificacion ,
			bl_politicaCancelacion ,
			dt_politicaCancelacion ,
			id_tipoHabitacion ,
			id_fac_facturaComision,
			id_fac_remisionComision,
			id_TarjetaAsistencia ,
			id_Regiones,
			Iden_GDS,
			id_sys_entidades,
			ds_TipoAuto,
			ds_Origen,
			ds_DirOrigen,
			ds_DirDestino,
			ds_TipoTarifa,
			am_ValorUSD,
			ds_NoVuelo,
			ds_Vehiculo,
			ds_Placa,
			ds_CategoriaVehiculo,
			ds_NombreConductor,
			ds_telefono,
			ds_IdiomaConductor,
			id_MonedaSrv,
			id_TipoServicio,
			id_Aerolinea,
			in_EdadPax,
			am_PorFacParcial,
			ds_GDS,
			dt_fechaficheroBBVA,
			bl_tiquete ,
			am_basedescuento,
			am_pordescuento,
			id_CotizacionServicios_Depende
		)
		SELECT
			cs.id_TiposConceptFac,
			cs.id_ConceptoFacturacion,
			cs.id_TiposServicio,
			cs.id_Cotizacion,
			cs.id_fac_factura,
			cs.id_fac_remision,
			SUBSTRING(RTRIM(LTRIM(cs.cd_proveedores)), 1, 10),
			cs.ds_tiposervnm ,
			cs.cd_prov_hotel,
			cs.cd_prov_car,
			cs.cd_prov_air,
			cs.ds_destino ,
			cs.ds_servicio,
			cs.ds_descrip ,
			SUBSTRING(ISNULL(cs.ds_paxname, ''), 1, 20),
			SUBSTRING(ISNULL(cs.ds_paxape, ''), 1, 20),
			cs.cd_paxtype ,
			cs.in_nacionalidad,
			cs.cd_voucher,
			cs.in_cantpax ,
			cs.dt_llegada ,
			cs.dt_salida ,
			cs.cd_cencosto ,
			cs.cd_auxiliar,
			cs.cd_item ,
			cs.am_valorprov,
			cs.id_monedaprov,
			cs.ds_InfoAdicional,
			cs.id_carrental,
			cs.id_hoteles,
			cs.bl_anulado ,
			cs.cd_tiquete ,
			cs.cd_fuente_anul ,
			cs.cd_serie_anul ,
			cs.cd_consecutivo_anul,
			cs.id_usuario_anul,
			cs.id_sucursal_anul,
			cs.id_implante_anul,
			cs.am_basecomisionable,
			cs.am_porcomision,
			cs.cd_voucherPrefijo,
			cs.bl_notdomicilionacional,
			cs.Valor_Comision,
			cs.Valor_Recaudo,
			cs.dias_recaudo,
			cs.ds_paxClasificacion,
			cs.id_tipoplan,
			cs.id_acomodacion,
			cs.in_dias,
			cs.in_noches,
			cs.ds_records,
			cs.id_GrConcepto,
			cs.in_diasSrv,
			cs.in_nochesSrv,
			cs.Id_Especialista,
			cs.am_porcentaje_descuento,
			cs.am_valor_descuento,
			cs.ds_motivo_descuento,
			cs.id_cargosdesc_descuento,
			cs.in_NumeroOpcion,
			cs.dt_FechaSalidaSrv,
			cs.dt_FechaLlegadaSrv,
			cs.cd_localizador,
			cs.cd_voucherpax,
			cs.am_basecomisionableprov,
			cs.am_porcomisionprov,
			cs.cd_NumeFac,
			cs.dt_VenceFac,
			cs.id_AcomodacionSrv,
			cs.id_TipoPlanSrv,
			cs.in_habitaciones,
			cs.in_habitacionesSrv,
			cs.cd_Consecutivo_VariablesAdicionales,
			cs.cd_confirmacion ,
			cs.ds_confirmadopor ,
			cs.cd_paxidentificacion ,
			cs.bl_politicaCancelacion ,
			cs.dt_politicaCancelacion ,
			cs.id_tipoHabitacion ,
			cs.id_fac_facturaComision,
			cs.id_fac_remisionComision,
			cs.id_TarjetaAsistencia ,
			cs.id_Regiones,
			cs.Iden_GDS,
			cs.id_sys_entidades,
			cs.ds_TipoAuto,
			cs.ds_Origen,
			cs.ds_DirOrigen,
			cs.ds_DirDestino,
			cs.ds_TipoTarifa,
			cs.am_ValorUSD,
			cs.ds_NoVuelo,
			cs.ds_Vehiculo,
			cs.ds_Placa,
			cs.ds_CategoriaVehiculo,
			cs.ds_NombreConductor,
			cs.ds_telefono,
			cs.ds_IdiomaConductor,
			cs.id_MonedaSrv,
			cs.id_TipoServicio,
			cs.id_Aerolinea,
			cs.in_EdadPax,
			cs.am_PorFacParcial,
			cs.ds_GDS,
			cs.dt_fechaficheroBBVA,
			cs.bl_tiquete ,
			cs.am_basedescuento,
			cs.am_pordescuento,
			cs.id_CotizacionServicios_Depende	
		FROM @CotizacionServicios cs
		INNER JOIN @Cotizacion c ON (c.cd_consecutivo=cs.cd_Cotizacion OR TRY_CAST(c.cd_consecutivo AS INT) = TRY_CAST(cs.cd_Cotizacion AS INT)) AND c.bl_existe=0

		UPDATE CCS
		SET CCS.id_CotizacionServicios=CS.id
		FROM @CotizacionServicios CCS
		INNER JOIN dbo.CotizacionServicios CS ON CS.cd_Consecutivo_VariablesAdicionales=CCS.cd_Consecutivo_VariablesAdicionales

		UPDATE CSP
		SET CSP.id_Cotizacion=CS.id_Cotizacion,
			CSP.id_CotizacionServicios=CS.id
		FROM @CotizacionServicios_PaxAdicional CSP 
		INNER JOIN dbo.CotizacionServicios CS ON CS.cd_Consecutivo_VariablesAdicionales=CSP.cd_CotizacionServicios
		INNER JOIN @Cotizacion C ON C.cd_consecutivo = CSP.cd_Cotizacion AND bl_existe=0

		INSERT INTO dbo.CotizacionServicios_PaxAdicional(
			id_Cotizacion,
			id_CotizacionServicios,
			ds_paxape,
			ds_paxname,
			ds_paxprefix,
			ds_paxClasificacion,
			cd_voucherpax,
			cd_paxidentificacion,
			in_edad,
			cd_tiquete
		)
		SELECT
			id_Cotizacion,
			id_CotizacionServicios,
			ds_paxape,
			ds_paxname,
			ds_paxprefix,
			ds_paxClasificacion,
			cd_voucherpax,
			cd_paxidentificacion,
			in_edad,
			cd_tiquete
		FROM @CotizacionServicios_PaxAdicional
		WHERE id_CotizacionServicios IS NOT NULL 

		-- =========================================================================
		-- PROCESAMIENTO Y SINCRONIZACIÓN DE CARGOS (@CotizacionCargos)
		-- =========================================================================
		-- 1. Mapear id_CotizacionServicios en @CotizacionCargos (tanto para bl_existe=0 como bl_existe=1)
		UPDATE CC
		SET CC.id_CotizacionServicios = CS.id_CotizacionServicios
		FROM @CotizacionCargos CC
		INNER JOIN @CotizacionServicios CS ON CS.cd_Consecutivo_VariablesAdicionales = CC.cd_CotizacionServicios
		WHERE CC.id_CotizacionServicios IS NULL;

		UPDATE CC
		SET CC.id_CotizacionServicios = CS.id
		FROM @CotizacionCargos CC
		INNER JOIN dbo.CotizacionServicios CS ON CS.cd_Consecutivo_VariablesAdicionales = CC.cd_CotizacionServicios
		WHERE CC.id_CotizacionServicios IS NULL;

		-- Si aun es NULL y la cotizacion solo tiene 1 servicio, asociarlo a ese servicio
		UPDATE CC
		SET CC.id_CotizacionServicios = CS.id_CotizacionServicios
		FROM @CotizacionCargos CC
		CROSS APPLY (
			SELECT TOP 1 CS1.id_CotizacionServicios
			FROM @CotizacionServicios CS1
			WHERE CS1.id_CotizacionServicios IS NOT NULL
		) CS
		WHERE CC.id_CotizacionServicios IS NULL;

		-- 2. Para cotizaciones NUEVAS (bl_existe = 0): Insertar todos los cargos
		INSERT INTO dbo.CotizacionCargos(
			id_CotizacionServicios,
			id_cargosdesc,
			ds_cargonm,
			bl_noshow,
			am_contado,
			am_credito,
			am_contado_ME,
			am_credito_ME
		)
		SELECT
			CC.id_CotizacionServicios,
			CC.id_cargosdesc,
			CC.ds_cargonm,
			CC.bl_noshow,
			CC.am_contado,
			CC.am_credito,
			CC.am_contado_ME,
			CC.am_credito_ME
		FROM @CotizacionCargos CC
		INNER JOIN @Cotizacion CT ON CT.cd_consecutivo = CC.cd_Cotizacion AND CT.bl_existe = 0
		WHERE CC.id_CotizacionServicios IS NOT NULL;

		-- Mapear id_CotizacionCargos para cotizaciones nuevas (bl_existe = 0)
		UPDATE CC
		SET CC.id_CotizacionCargos = C.id
		FROM @CotizacionCargos CC
		INNER JOIN dbo.CotizacionCargos C ON C.id_cargosdesc = CC.id_cargosdesc AND C.id_CotizacionServicios = CC.id_CotizacionServicios
		INNER JOIN @Cotizacion CT ON CT.cd_consecutivo = CC.cd_Cotizacion AND CT.bl_existe = 0;

		UPDATE CC
		SET CC.id_CotizacionCargos = C.id
		FROM @CotizacionCargos CC
		CROSS APPLY (
			SELECT TOP 1 C1.id
			FROM dbo.CotizacionCargos C1
			WHERE C1.id_CotizacionServicios = CC.id_CotizacionServicios
			ORDER BY CASE WHEN C1.ds_cargonm LIKE '%TAR%' OR C1.id_cargosdesc = 1 THEN 0 ELSE 1 END, C1.id ASC
		) C
		INNER JOIN @Cotizacion CT ON CT.cd_consecutivo = CC.cd_Cotizacion AND CT.bl_existe = 0
		WHERE CC.id_CotizacionCargos IS NULL AND CC.id_CotizacionServicios IS NOT NULL;

		-- 3. Para cotizaciones YA EXISTENTES (bl_existe = 1):
		-- 3.1 Mapear cargos existentes de los servicios
		UPDATE CC
		SET CC.id_CotizacionCargos = C.id
		FROM @CotizacionCargos CC
		INNER JOIN dbo.CotizacionCargos C ON C.id_CotizacionServicios = CC.id_CotizacionServicios
		                                 AND (C.id_cargosdesc = CC.id_cargosdesc OR C.ds_cargonm = CC.ds_cargonm)
		INNER JOIN @Cotizacion CT ON CT.cd_consecutivo = CC.cd_Cotizacion AND CT.bl_existe = 1;

		-- Si no hubo match por cargo exacto pero el servicio ya tiene cargos, mapear al primer cargo
		UPDATE CC
		SET CC.id_CotizacionCargos = C.id
		FROM @CotizacionCargos CC
		CROSS APPLY (
			SELECT TOP 1 C1.id
			FROM dbo.CotizacionCargos C1
			WHERE C1.id_CotizacionServicios = CC.id_CotizacionServicios
			ORDER BY CASE WHEN C1.ds_cargonm LIKE '%TAR%' OR C1.id_cargosdesc = 1 THEN 0 ELSE 1 END, C1.id ASC
		) C
		INNER JOIN @Cotizacion CT ON CT.cd_consecutivo = CC.cd_Cotizacion AND CT.bl_existe = 1
		WHERE CC.id_CotizacionCargos IS NULL AND CC.id_CotizacionServicios IS NOT NULL;

		-- 3.2 Actualizar montos en dbo.CotizacionCargos para cargos existentes
		UPDATE C
		SET C.am_contado = CC.am_contado,
		    C.am_credito = CC.am_credito,
		    C.am_contado_ME = CC.am_contado_ME,
		    C.am_credito_ME = CC.am_credito_ME
		FROM dbo.CotizacionCargos C
		INNER JOIN @CotizacionCargos CC ON CC.id_CotizacionCargos = C.id
		INNER JOIN @Cotizacion CT ON CT.cd_consecutivo = CC.cd_Cotizacion AND CT.bl_existe = 1;

		-- 3.3 Insertar cargos nuevos para servicios existentes si los hubiere
		INSERT INTO dbo.CotizacionCargos(
			id_CotizacionServicios,
			id_cargosdesc,
			ds_cargonm,
			bl_noshow,
			am_contado,
			am_credito,
			am_contado_ME,
			am_credito_ME
		)
		SELECT
			CC.id_CotizacionServicios,
			CC.id_cargosdesc,
			CC.ds_cargonm,
			CC.bl_noshow,
			CC.am_contado,
			CC.am_credito,
			CC.am_contado_ME,
			CC.am_credito_ME
		FROM @CotizacionCargos CC
		INNER JOIN @Cotizacion CT ON CT.cd_consecutivo = CC.cd_Cotizacion AND CT.bl_existe = 1
		WHERE CC.id_CotizacionCargos IS NULL AND CC.id_CotizacionServicios IS NOT NULL;

		-- Mapear el ID recién insertado
		UPDATE CC
		SET CC.id_CotizacionCargos = C.id
		FROM @CotizacionCargos CC
		INNER JOIN dbo.CotizacionCargos C ON C.id_CotizacionServicios = CC.id_CotizacionServicios
		                                 AND (C.id_cargosdesc = CC.id_cargosdesc OR C.ds_cargonm = CC.ds_cargonm)
		INNER JOIN @Cotizacion CT ON CT.cd_consecutivo = CC.cd_Cotizacion AND CT.bl_existe = 1
		WHERE CC.id_CotizacionCargos IS NULL;

		-- =========================================================================
		-- PROCESAMIENTO Y SINCRONIZACIÓN DE IMPUESTOS (@CotizacionImpuestos)
		-- =========================================================================
		-- Nivel 1: Match exacto por cd_CotizacionCargos y cd_CotizacionServicios
		UPDATE I
		SET I.id_CotizacionCargos = C.id_CotizacionCargos
		FROM @CotizacionImpuestos I
		INNER JOIN @CotizacionCargos C ON C.cd_CotizacionCargos = I.cd_CotizacionCargos 
		                              AND C.cd_CotizacionServicios = I.cd_CotizacionServicios
		WHERE C.id_CotizacionCargos IS NOT NULL;

		-- Nivel 2: Fallback por cd_CotizacionServicios al cargo principal (TARIFA / primer cargo)
		UPDATE I
		SET I.id_CotizacionCargos = C.id_CotizacionCargos
		FROM @CotizacionImpuestos I
		CROSS APPLY (
			SELECT TOP 1 CC.id_CotizacionCargos
			FROM @CotizacionCargos CC
			WHERE CC.cd_CotizacionServicios = I.cd_CotizacionServicios
			  AND CC.id_CotizacionCargos IS NOT NULL
			ORDER BY CASE WHEN CC.ds_cargonm LIKE '%TAR%' OR CC.id_cargosdesc = 1 THEN 0 ELSE 1 END, CC.id ASC
		) C
		WHERE I.id_CotizacionCargos IS NULL;

		-- Nivel 3: Fallback por cargo existente en base de datos para ese servicio
		UPDATE I
		SET I.id_CotizacionCargos = C.id
		FROM @CotizacionImpuestos I
		CROSS APPLY (
			SELECT TOP 1 CC_EX.id
			FROM dbo.CotizacionCargos CC_EX
			INNER JOIN @CotizacionServicios CS ON CS.id_CotizacionServicios = CC_EX.id_CotizacionServicios
			WHERE CS.cd_Consecutivo_VariablesAdicionales = I.cd_CotizacionServicios
			ORDER BY CASE WHEN CC_EX.ds_cargonm LIKE '%TAR%' OR CC_EX.id_cargosdesc = 1 THEN 0 ELSE 1 END, CC_EX.id ASC
		) C
		WHERE I.id_CotizacionCargos IS NULL;

		-- Nivel 4: Fallback al primer cargo disponible de toda la cotizacion
		UPDATE I
		SET I.id_CotizacionCargos = C.id_CotizacionCargos
		FROM @CotizacionImpuestos I
		CROSS APPLY (
			SELECT TOP 1 CC.id_CotizacionCargos
			FROM @CotizacionCargos CC
			WHERE CC.id_CotizacionCargos IS NOT NULL
			ORDER BY CASE WHEN CC.ds_cargonm LIKE '%TAR%' OR CC.id_cargosdesc = 1 THEN 0 ELSE 1 END, CC.id ASC
		) C
		WHERE I.id_CotizacionCargos IS NULL;

		-- Para cotizaciones existentes (bl_existe = 1), eliminar impuestos anteriores de los cargos afectados para refrescar
		DELETE CI_EX
		FROM dbo.CotizacionImpuestos CI_EX
		WHERE CI_EX.id_CotizacionCargos IN (
			SELECT DISTINCT CC.id_CotizacionCargos 
			FROM @CotizacionCargos CC 
			INNER JOIN @Cotizacion CT ON CT.cd_consecutivo = CC.cd_Cotizacion AND CT.bl_existe = 1
			WHERE CC.id_CotizacionCargos IS NOT NULL
		);

		-- Insertar impuestos (tanto para bl_existe = 0 como bl_existe = 1)
		INSERT INTO dbo.CotizacionImpuestos(
			id_CotizacionCargos,
			id_ImpRet,
			ds_Impas,
			cd_impcta,
			am_porcentaje,
			bl_contabilizar,
			am_contado,
			am_credito,
			am_contado_ME,
			am_credito_ME
		)
		SELECT 
			id_CotizacionCargos,
			id_ImpRet,
			ds_Impas,
			cd_impcta,
			am_porcentaje,
			bl_contabilizar,
			am_contado,
			am_credito,
			am_contado_ME,
			am_credito_ME
		FROM @CotizacionImpuestos
		WHERE id_CotizacionCargos IS NOT NULL; 
		
		INSERT INTO dbo.VariableDatosMaestro(
			IDEN_Maestro,
			IDEN_Variable,
			CodigoMaestro,
			ValorNumerico,
			ValorFecha,
			ValorVarchar
		 )
		 SELECT 
			V.IDEN_Maestro,
			V.IDEN_Variable,
			V.CodigoMaestro,
			V.ValorNumerico,
			V.ValorFecha,
			V.ValorVarchar
		 FROM @VariableDatosMaestro V
		 INNER JOIN @CotizacionServicios CS ON CS.cd_Consecutivo_VariablesAdicionales = V.CodigoMaestro
		 INNER JOIN @Cotizacion C ON C.cd_consecutivo = CS.cd_Cotizacion AND bl_existe=0
		 GROUP BY V.IDEN_Maestro,
				  V.IDEN_Variable,
				  V.CodigoMaestro,
				  V.ValorNumerico,
				  V.ValorFecha,
				  V.ValorVarchar
		
		UPDATE TF
		SET TF.id_CotizacionServicios=CS.id_CotizacionServicios,
		    TF.in_cantidad = CASE
		        WHEN ISNULL(TF.in_cantidad, 0) > 0 THEN TF.in_cantidad
		        WHEN TF.Id_TiposFacturacionHoteles = 5 THEN COALESCE(NULLIF(CS.in_noches, 0), NULLIF(CS.in_nochesSrv, 0), 0)
		        ELSE TF.in_cantidad
		    END
		FROM @Fac_Servicios_TiposFacturacionHoteles TF
		INNER JOIN @CotizacionServicios CS ON CS.cd_Consecutivo_VariablesAdicionales = TF.cd_CotizacionServicios
		INNER JOIN @Cotizacion C ON C.cd_consecutivo = CS.cd_Cotizacion AND C.bl_existe=0;

		-- Si la cotización ya existía en Zeus y se enviaron TiposFacturacionHoteles en el XML, sincronizar valores
		IF EXISTS (SELECT 1 FROM @Fac_Servicios_TiposFacturacionHoteles WHERE ISNULL(in_cantidad, 0) > 0)
		BEGIN
			UPDATE FTH
			SET FTH.in_cantidad = TF.in_cantidad,
			    FTH.am_valor = TF.am_valor,
			    FTH.am_contado = TF.am_contado,
			    FTH.am_credito = TF.am_credito
			FROM dbo.Fac_Servicios_TiposFacturacionHoteles FTH
			INNER JOIN dbo.CotizacionServicios CS ON CS.id = FTH.id_CotizacionServicios
			INNER JOIN @Cotizacion C ON C.id_Cotizacion = CS.id_Cotizacion AND C.bl_existe = 1
			INNER JOIN @Fac_Servicios_TiposFacturacionHoteles TF
			    ON TF.cd_CotizacionServicios = CS.cd_Consecutivo_VariablesAdicionales
			   AND TF.Id_TiposFacturacionHoteles = FTH.Id_TiposFacturacionHoteles
			WHERE ISNULL(TF.in_cantidad, 0) > 0;
		END;

		INSERT INTO dbo.Fac_Servicios_TiposFacturacionHoteles(
			id_Fac_Servicios,
			id_CotizacionServicios,
			Id_TiposFacturacionHoteles,
			in_cantidad,
			am_valor,
			am_contado,
			am_credito,
			Id_Cotizacion_Solicitud,
			id_cargosdesc,
			ds_cargonm
		)
		SELECT id_Fac_Servicios,
			   id_CotizacionServicios,
			   Id_TiposFacturacionHoteles,
			   in_cantidad,
			   am_valor,
			   am_contado,
			   am_credito,
			   Id_Cotizacion_Solicitud,
			   id_cargosdesc,
			   ds_cargonm
		FROM @Fac_Servicios_TiposFacturacionHoteles
		WHERE Id_TiposFacturacionHoteles IS NOT NULL
		  AND id_CotizacionServicios IS NOT NULL
		  AND ISNULL(in_cantidad, 0) > 0;


		UPDATE TP
		SET TP.id_CotizacionServicios=CS.id
		FROM @CotizacionServicios_TipoProv TP
		INNER JOIN dbo.CotizacionServicios CS ON CS.cd_Consecutivo_VariablesAdicionales = TP.cd_CotizacionServicios

		
		INSERT INTO dbo.CotizacionServicios_TipoProv(
			id_CotizacionServicios,
			id_TipoProveedores,
			cd_TipoProveedores,
			ds_TipoProveedores,
			cd_proveedores,
			ds_proveedores
		)
		SELECT 
			id_CotizacionServicios,
			id_TipoProveedores,
			cd_TipoProveedores,
			ds_TipoProveedores,
			cd_proveedores,
			ds_proveedores
		FROM @CotizacionServicios_TipoProv
		WHERE ISNULL(cd_proveedores,'') <> ''  

		-- Parsear formas de pago desde el XML
		INSERT INTO @CotizacionServiciosFormasPago(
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
			FP.FormasPago.value('cd_cotizacion[1]', 'VARCHAR(25)') AS cd_Cotizacion,
			FP.FormasPago.value('cd_cotizacionservicios[1]', 'VARCHAR(25)') AS cd_CotizacionServicios,
			ISNULL(FP.FormasPago.value('cd_codigo[1]', 'VARCHAR(25)'), '') AS cd_codigo,
			ISNULL(FP.FormasPago.value('ds_fpnm[1]', 'VARCHAR(50)'), '') AS ds_FPnm,
			ISNULL(FP.FormasPago.value('bl_fprepresenta[1]', 'BIT'), 0) AS bl_FPrepresenta,
			ISNULL(FP.FormasPago.value('ds_tcnumber[1]', 'CHAR(16)'), '') AS ds_tcnumber,
			ISNULL(FP.FormasPago.value('ds_tcvoucher[1]', 'VARCHAR(25)'), '') AS ds_tcvoucher,
			ISNULL(FP.FormasPago.value('ds_referencia[1]', 'VARCHAR(50)'), '') AS ds_referencia,
			ISNULL(FP.FormasPago.value('am_valor[1]', 'MONEY'), 0) AS am_valor,
			ISNULL(FP.FormasPago.value('ds_tcexp[1]', 'VARCHAR(7)'), '') AS ds_tcexp,
			ISNULL(FP.FormasPago.value('am_valor_me[1]', 'MONEY'), 0) AS am_valor_ME,
			ISNULL(FP.FormasPago.value('ds_tcautorizacion[1]', 'VARCHAR(25)'), '') AS ds_tcautorizacion
		FROM @xmlData.nodes('Cotizaciones/Cotizacion/CotizacionServicios/CotizacionServiciosFormasPago') AS FP(FormasPago);

		-- Resolver FKs de formas de pago
		-- ds_FPnm viene con el cd_codigo desde Postgres; se obtiene id y nombre real desde dbo.FormasPago
		UPDATE FP
		SET FP.id_CotizacionServicios = CS.id,
		    FP.Id_Cotizacion          = CS.Id_Cotizacion,
		    FP.id_FormasPago          = ISNULL(FPM.id, 1),
		    FP.ds_FPnm                = ISNULL(FPM.ds_nombre, FP.ds_FPnm)
		FROM @CotizacionServiciosFormasPago FP
		LEFT JOIN dbo.FormasPago FPM ON FPM.cd_codigo = FP.cd_codigo
		INNER JOIN dbo.CotizacionServicios CS ON CS.cd_Consecutivo_VariablesAdicionales = FP.cd_CotizacionServicios
		INNER JOIN @Cotizacion C ON C.cd_consecutivo = FP.cd_Cotizacion;

		-- Si bl_existe = 1, refrescar formas de pago para servicios existentes
		DELETE FP_EX
		FROM dbo.CotizacionServiciosFormasPago FP_EX
		INNER JOIN @CotizacionServiciosFormasPago FP ON FP.id_CotizacionServicios = FP_EX.id_CotizacionServicios
		INNER JOIN @Cotizacion C ON C.cd_consecutivo = FP.cd_Cotizacion AND C.bl_existe = 1;

		-- Insertar en tabla real (para bl_existe = 0 y bl_existe = 1)
		INSERT INTO dbo.CotizacionServiciosFormasPago(
			id_CotizacionServicios,
			Id_Cotizacion,
			id_FormasPago,
			ds_FPnm,
			bl_FPrepresenta,
			id_TarjetasCredito,
			cd_tccode,
			ds_tcnumber,
			ds_tcvoucher,
			cd_idbanco,
			ds_cheque,
			ds_referencia,
			am_valor,
			ds_tcexp,
			ds_plaza,
			ds_Poliza,
			ds_PolAnexo,
			am_valor_ME,
			ds_tcautorizacion,
			in_tccuotas
		)
		SELECT
			id_CotizacionServicios,
			Id_Cotizacion,
			id_FormasPago,
			ds_FPnm,
			bl_FPrepresenta,
			id_TarjetasCredito,
			cd_tccode,
			ds_tcnumber,
			ds_tcvoucher,
			cd_idbanco,
			ds_cheque,
			ds_referencia,
			am_valor,
			ds_tcexp,
			ds_plaza,
			ds_Poliza,
			ds_PolAnexo,
			am_valor_ME,
			ds_tcautorizacion,
			in_tccuotas
		FROM @CotizacionServiciosFormasPago
		WHERE id_CotizacionServicios IS NOT NULL;

		--ROLLBACK TRANSACTION;
        COMMIT TRANSACTION;

		DECLARE @estado VARCHAR(8000)
		SET @estado=''
		SELECT @estado=@estado+ISNULL(cd_consecutivo,'0') + ':' + CASE WHEN id_Cotizacion IS NOT NULL THEN 'ENVIADO' ELSE 'NUEVO' END + '|'
		FROM @Cotizacion;
        -- Retorno mejorado: Lista resumida de lo procesado
        SELECT 
            cd_consecutivo AS Cotizacion,
            CASE 
                WHEN bl_existe = 1 THEN 'Actualizada exitosamente en SQL Server'
                ELSE 'Creada exitosamente'
            END AS Estado,
            bl_existe,
            id_Cotizacion AS IdProcesado,
			@estado AS Estados
        FROM @Cotizacion;

		RETURN 0
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;

        DECLARE 
            @ErrorMessage NVARCHAR(4000),
            @ErrorSeverity INT,
            @ErrorState INT;

        SELECT 
            @ErrorMessage = ERROR_MESSAGE(),
            @ErrorSeverity = ERROR_SEVERITY(),
            @ErrorState = ERROR_STATE();

        RAISERROR (@ErrorMessage, @ErrorSeverity, @ErrorState);
    END CATCH
END
GO