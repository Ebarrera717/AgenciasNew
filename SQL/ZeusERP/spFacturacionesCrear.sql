SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO

IF OBJECT_ID('dbo.spFacturacionesCrear', 'P') IS NOT NULL
    DROP PROCEDURE dbo.spFacturacionesCrear;
GO

CREATE OR ALTER PROCEDURE dbo.spFacturacionesCrear
(
    @xml VARCHAR(MAX)
)
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT OFF;

    IF OBJECT_ID('dbo.parametros') IS NULL
    BEGIN
        CREATE TABLE dbo.parametros (
            id INT IDENTITY(1,1) PRIMARY KEY,
            nombre VARCHAR(250) NULL,
            valor VARCHAR(MAX) NULL
        );
        IF NOT EXISTS (SELECT 1 FROM dbo.parametros WHERE id = 33)
        BEGIN
            SET IDENTITY_INSERT dbo.parametros ON;
            INSERT INTO dbo.parametros (id, nombre, valor) VALUES (33, 'NumeroDecimales', '2');
            SET IDENTITY_INSERT dbo.parametros OFF;
        END;
        IF NOT EXISTS (SELECT 1 FROM dbo.parametros WHERE id = 326)
        BEGIN
            SET IDENTITY_INSERT dbo.parametros ON;
            INSERT INTO dbo.parametros (id, nombre, valor) VALUES (326, 'CalcularAutoValoresItemFac', 'N');
            SET IDENTITY_INSERT dbo.parametros OFF;
        END;
    END;

    IF OBJECT_ID('dbo.Parametr') IS NULL
    BEGIN
        CREATE TABLE dbo.Parametr (
            PARAMETRO VARCHAR(50) PRIMARY KEY,
            VALOPAR VARCHAR(250) NULL
        );
    END;

    BEGIN TRY
        -- BEGIN TRANSACTION; -- Comentado para permitir transacciones individuales por factura

        DECLARE @xmlData XML;

        Declare @Error Int
	
		DECLARE @cd_fuente VARCHAR(2)
		DECLARE @cd_serie VARCHAR(2)
		DECLARE @cd_consecutivo VARCHAR(8)
		DECLARE @id_facturacion INT
		DECLARE @id_item INT
		DECLARE @in_tipoitem INT
		Declare @Iden Int
		Declare @Categoria varchar(50)
		Declare @Operacion varchar(500)
		Declare @Llave1 varchar(50)
		Declare @Llave2 varchar(50)
		Declare @Llave3 varchar(50)
		Declare @Llave4 varchar(50)
		Declare @transaccion_guid uniqueidentifier
		Declare @Estado varchar(50)
		Declare @UltimoMensaje varchar(1000)
		Declare @Procesado datetime
		Declare @id_facture INT

		Declare @Fecha datetime
		Declare @FechaCont datetime
		Declare @Intentos Int
		Declare @Minute_wait INT

		Declare @MsjErrorValidar Varchar(MAX)
		Declare @Mensaje_Error Varchar(500);

		Declare @cur_cd_sucursal VARCHAR(MAX)
		Declare @cur_cd_implante VARCHAR(MAX)
		Declare @cur_id_sucursal INT
		Declare @cur_id_implante INT

		Declare @ReservaFactura VARCHAR(100)
		Declare @ds_cliid CHAR(10)
		Declare @cd_cliente CHAR(10)
		Declare @ds_cliname VARCHAR(250)
		Declare @ds_clidir VARCHAR(250)
		Declare @ds_clicity VARCHAR(50)
		Declare @ds_clitel VARCHAR(25)
		Declare @ds_ClienteEmail VARCHAR(100)
		Declare @ds_moneda CHAR(3)
		Declare @cd_vendedor CHAR(3)
		Declare @cd_tiqueteador VARCHAR(6)
		Declare @am_TasaCambio MONEY
		Declare @cd_tipoventa VARCHAR(10)
		Declare @cd_licitacion INT
		Declare @ds_descripcion VARCHAR(500)
		Declare @ds_Observaciones VARCHAR(8000)
		Declare @ds_archivo VARCHAR(250)
		Declare @id_reserva INT
		Declare @cd_reserva VARCHAR(10)
		Declare @cd_sucursal CHAR(5)
		Declare @cd_implante CHAR(5)
		Declare @id_sucursal INT
		Declare @id_implante INT
		Declare @cd_bu VARCHAR(25) 

		Declare @id_monedas_iata INT
		Declare @id_tiqueteador INT
		Declare @id_tipoventa INT
		Declare @am_tcambiousd MONEY
		Declare @ValorFactura MONEY

		Declare @ds_impas_iva VARCHAR(50)
		Declare @cd_impcta_iva VARCHAR(16)
		Declare @am_porcentaje_iva NUMERIC(5,2)

		-- Variables to fetch item fields inside the cursor of a specific invoice
		Declare @item_Tipo VARCHAR(5)
		Declare @item_id_reserva INT
		Declare @item_iden_gds INT
		Declare @item_ds_aero_code CHAR(3)
		Declare @item_ds_tkt_number CHAR(10)
		Declare @item_in_nacionalidad TINYINT
		Declare @item_am_tarifa MONEY
		Declare @item_am_iva MONEY
		Declare @item_am_tua MONEY
		Declare @item_am_comb MONEY
		Declare @item_am_vat MONEY
		Declare @item_am_Comision MONEY
		Declare @item_ds_pax_firstnm VARCHAR(30)
		Declare @item_ds_pax_lastnm VARCHAR(30)
		Declare @item_ds_pax_prefix CHAR(3)
		Declare @item_cd_tourcode VARCHAR(25)
		Declare @item_NumTktConj INT
		Declare @item_cd_TipoTiquete CHAR(3)
		Declare @item_id_air INT
		Declare @item_ds_itinerario VARCHAR(250)
		Declare @item_cd_Ahorro CHAR(3)
		Declare @item_am_highfare MONEY
		Declare @item_am_lowfare MONEY
		Declare @item_ds_solicita VARCHAR(200)
		Declare @item_ds_lapsoviaje VARCHAR(50)
		Declare @item_cd_tktrevisado VARCHAR(14)
		Declare @item_cd_PasaportePax VARCHAR(25)
		Declare @item_am_PorFacParcial MONEY
		Declare @item_in_cantpax INT
		Declare @item_Id_Precompra INT
		Declare @item_cd_FormaPagoTAO VARCHAR(3)
		Declare @item_TarjetaCreditoTAO VARCHAR(4)
		Declare @item_NumeroTarjetaTAO VARCHAR(25)
		Declare @item_am_fptao MONEY
		Declare @item_am_tao MONEY
		Declare @item_am_ivatao MONEY
		Declare @item_Id_Srv INT
		Declare @item_cd_conceptofacturacion INT
		Declare @item_cd_tiposervicio INT
		Declare @item_cd_proveedores VARCHAR(25)
		Declare @item_ds_proveedores VARCHAR(250)
		Declare @item_cd_confirmation VARCHAR(25)
		Declare @item_dt_checkin SMALLDATETIME
		Declare @item_dt_checkout SMALLDATETIME
		Declare @item_cd_city VARCHAR(25)
		Declare @item_in_noches INT
		Declare @item_Servicio VARCHAR(123)
		Declare @item_Descrip VARCHAR(78)
		Declare @item_am_TarifaContado MONEY
		Declare @item_am_IvaContado MONEY
		Declare @item_am_TarifaCredito MONEY
		Declare @item_am_IvaCredito MONEY
		Declare @item_cd_centrocosto VARCHAR(50)
		Declare @item_cd_auxiliar VARCHAR(50)
		DECLARE @item_cd_item VARCHAR(50)
		Declare @item_cd_fp_OtrosItems VARCHAR(3)
		Declare @item_id_tipoproveedor INT
		Declare @item_cd_tipoproveedor VARCHAR(10)
		Declare @item_ds_tipoproveedor VARCHAR(100)
		Declare @item_Fecha_Salida SMALLDATETIME
		Declare @item_Fecha_Llegada SMALLDATETIME
		Declare @item_PNR VARCHAR(62)
		Declare @item_ds_itinerarioaerolinea VARCHAR(128)
		Declare @item_ds_tkt_prefix CHAR(3)
		Declare @item_bl_ahorro BIT
		Declare @item_cd_VencimientoTarjetaTAO CHAR(6)
		Declare @item_cd_NumeroPolizaTAO VARCHAR(50)
		Declare @item_cd_AnexoPolizaTAO VARCHAR(50)
		Declare @item_ds_AutorizacionTarjetaTAO VARCHAR(25)
		Declare @item_in_cuotasTarjetaTAO INT
		Declare @item_id_FormasPago INT
		Declare @item_id_TarjetasCredito INT
		Declare @item_am_fp1 MONEY
		Declare @item_ds_cc_code VARCHAR(2)
		Declare @item_ds_cc_number VARCHAR(25)
		Declare @item_ds_cc_vence VARCHAR(5)
		Declare @item_ds_cc_autorizacion VARCHAR(25)
		Declare @item_ds_cc_voucher VARCHAR(25)
		Declare @item_in_cc_cuotas INT
		Declare @item_am_fp2 MONEY
		Declare @item_ds_cc_code2 VARCHAR(2)
		Declare @item_ds_cc_number2 VARCHAR(25)
		Declare @item_ds_cc_vence2 VARCHAR(5)
		Declare @item_ds_cc_autorizacion2 VARCHAR(25)
		Declare @item_ds_cc_voucher2 VARCHAR(25)
		Declare @item_in_cc_cuotas2 INT
		Declare @item_cd_pax_CC VARCHAR(20)
		Declare @item_cd_destino VARCHAR(3)
		Declare @item_ds_clases VARCHAR(61)
		Declare @item_ds_Observaciones VARCHAR(8000)
		Declare @item_ds_fecha SMALLDATETIME
		Declare @SqlStmt NVARCHAR(MAX)

		Declare @LogResults TABLE (
			invoiceId INT,
			success INT,
			message VARCHAR(MAX)
		);

		Declare @ItemIndex INT
		Declare @ContadoRatio FLOAT
		Declare @TarifaSqlStmt NVARCHAR(MAX)
		Declare @TktSqlStmt NVARCHAR(MAX)
		Declare @TktItinSqlStmt NVARCHAR(MAX)
		Declare @TaoCargSqlStmt NVARCHAR(MAX)
		Declare @TaoFpSqlStmt NVARCHAR(MAX)
		Declare @TaoSqlStmt NVARCHAR(MAX)
		Declare @SrvCargSqlStmt NVARCHAR(MAX)
		Declare @SrvProvSqlStmt NVARCHAR(MAX)
		Declare @SrvPaxSqlStmt NVARCHAR(MAX)
		Declare @SrvHtlSqlStmt NVARCHAR(MAX)
		Declare @SrvImpuestosSqlStmt NVARCHAR(MAX)
		Declare @SrvFpSqlStmt NVARCHAR(MAX)
		Declare @SrvSqlStmt NVARCHAR(MAX)

		Declare @id_formaspago_tao INT
		Declare @ds_fpnm_tao VARCHAR(50)
		Declare @id_tarjetascredito_tao INT

		Declare @ResultTable TABLE (
			Respuesta VARCHAR(1000), 
			Estado INT,
			id_ReciboCaja INT,
			id_FormaPago INT,
			ds_FormaPago VARCHAR(100),
			cd_fuente VARCHAR(10),
			cd_serie VARCHAR(10),
			cd_consecutivo VARCHAR(20),
			ds_Tipo VARCHAR(50),
			am_valor MONEY,
			Resolucionmsg VARCHAR(1000),
			NCF VARCHAR(50),
			FechaCaducidad DATETIME,
			ds_Alerta VARCHAR(1000),
			in_ConsecutivoUnicoDocumento INT,
			DocumentoCausacionCxP VARCHAR(100)
		)
		Declare @FacturaRespuesta VARCHAR(MAX)
		Declare @FacturaEstado INT

		-- Variables for #GenerarConceptosAuto cursor loop
		Declare @c_id_ConceptoFacturacion INT
		Declare @c_cd_ConceptoFacturacion VARCHAR(50)
		Declare @c_ds_ConceptoFacturacion VARCHAR(250)
		Declare @c_id_TiposConceptFac INT
		Declare @c_bl_contorlarCargImp BIT
		Declare @c_bl_CalculoAutoValoresFacturacion BIT
		Declare @c_id_TiposServicio INT
		Declare @c_cd_TiposServicio VARCHAR(50)
		Declare @c_ds_TiposServicio VARCHAR(250)
		Declare @c_cd_proveedores VARCHAR(25)
		Declare @c_ds_proveedores VARCHAR(250)
		Declare @c_cd_tiquete VARCHAR(50)
		Declare @c_ds_servicio VARCHAR(250)
		Declare @c_ds_descrip VARCHAR(500)
		Declare @c_ds_paxname VARCHAR(30)
		Declare @c_ds_paxape VARCHAR(30)
		Declare @c_cd_paxtype CHAR(3)
		Declare @c_ds_paxClasificacion CHAR(6)
		Declare @c_in_nacionalidad TINYINT
		Declare @c_dt_llegada SMALLDATETIME
		Declare @c_dt_salida SMALLDATETIME
		Declare @c_cd_cencosto VARCHAR(50)
		Declare @c_cd_auxiliar VARCHAR(50)
		Declare @c_cd_item VARCHAR(50)
		Declare @c_Valor MONEY
		Declare @c_am_Contado MONEY
		Declare @c_am_Credito MONEY
		Declare @c_ValorIva MONEY
		Declare @c_Total MONEY
		Declare @c_PorIva NUMERIC(5,2)
		Declare @c_am_ContadoIva MONEY
		Declare @c_am_CreditoIva MONEY
		Declare @c_codigoimpiva VARCHAR(3)
		Declare @c_nombreimpiva VARCHAR(50) 
		Declare @c_ColId VARCHAR(25)
		Declare @c_cd_Consecutivo_depende VARCHAR(50)
		Declare @c_CodigoReserva VARCHAR(50)
		Declare @c_am_ImpuestoComision MONEY
		Declare @c_Respuesta VARCHAR(1000)
		Declare @c_bl_RutaExentaIva BIT
		Declare @c_id_FormasPago INT
		Declare @c_id_TarjetasCredito INT
		Declare @c_am_basedescuento MONEY
		Declare @c_am_pordescuento NUMERIC(8,4)
		Declare @c_id_FormasPagoAirPlus INT
		Declare @c_cd_FormasPagoAirPlus VARCHAR(3)
		Declare @c_ds_FormasPagoAirPlus VARCHAR(100)
		Declare @c_id_TarjetasCreditoAirPlus INT
		Declare @c_cd_TarjetasCreditoAirPlus VARCHAR(4)
		Declare @c_ds_numerotarjetaAirPlus VARCHAR(25)
		Declare @c_cd_codigotc VARCHAR(2)
		Declare @c_ds_numerotc VARCHAR(25)
		Declare @c_ds_vencetc VARCHAR(5)
		Declare @c_ds_autorizaciontc VARCHAR(25)
		Declare @c_ds_vouchertc VARCHAR(25)
		Declare @c_in_cuotastc INT


		DECLARE @CalcularAutoValoresItemFac CHAR(1) = 'N';
		DECLARE @RecalcTotalValue MONEY;
		DECLARE @RecalcTotalPayment MONEY;
		DECLARE @NumDecimales INT

		CREATE TABLE #Facturacion (
			id INT IDENTITY(1,1) PRIMARY KEY,
			cd_fuente VARCHAR(2) COLLATE DATABASE_DEFAULT,
			cd_serie VARCHAR(2) COLLATE DATABASE_DEFAULT,
			cd_consecutivo VARCHAR(8) COLLATE DATABASE_DEFAULT,
			Tipo VARCHAR(25) COLLATE DATABASE_DEFAULT,
			Servicio VARCHAR(123) COLLATE DATABASE_DEFAULT,
			Descrip VARCHAR(78) COLLATE DATABASE_DEFAULT,
			id_factura INT,
			id_item INT,
			in_tipoitem INT,
			iden_gds INT,
			ds_fecha SMALLDATETIME,
			cd_tiqueteador VARCHAR(6) COLLATE DATABASE_DEFAULT,
			cd_vendedor CHAR(3) COLLATE DATABASE_DEFAULT,
			cd_cliente CHAR(10) COLLATE DATABASE_DEFAULT,
			am_highfare MONEY,
			am_lowfare MONEY,
			am_fare MONEY,
			ds_reasoncode CHAR(2) COLLATE DATABASE_DEFAULT,
			ds_cliname VARCHAR(250) COLLATE DATABASE_DEFAULT,
			ds_clidir VARCHAR(250) COLLATE DATABASE_DEFAULT,
			ds_clicity VARCHAR(50) COLLATE DATABASE_DEFAULT,
			ds_cliid CHAR(10) COLLATE DATABASE_DEFAULT,
			ds_itinerario VARCHAR(250) COLLATE DATABASE_DEFAULT,
			ds_clases VARCHAR(61) COLLATE DATABASE_DEFAULT,
			in_nacionalidad TINYINT,
			id_air INT,
			ds_pax_number TINYINT,
			ds_pax_firstnm VARCHAR(30) COLLATE DATABASE_DEFAULT,
			ds_pax_lastnm VARCHAR(30) COLLATE DATABASE_DEFAULT,
			ds_pax_prefix CHAR(3) COLLATE DATABASE_DEFAULT,
			ds_tkt_number CHAR(10) COLLATE DATABASE_DEFAULT,
			ds_tkt_prefix CHAR(3) COLLATE DATABASE_DEFAULT,
			ds_aero_code CHAR(3) COLLATE DATABASE_DEFAULT,
			ds_moneda CHAR(3) COLLATE DATABASE_DEFAULT,
			am_tarifa MONEY,
			am_iva MONEY,
			am_tua MONEY,
			am_comb MONEY,
			am_vat MONEY,
			ds_cc_code CHAR(2) COLLATE DATABASE_DEFAULT,
			ds_cc_number VARCHAR(25) COLLATE DATABASE_DEFAULT,
			am_tao MONEY,
			am_ivatao MONEY,
			am_cap MONEY,
			am_ivacap MONEY,
			ds_cc_code2 CHAR(2) COLLATE DATABASE_DEFAULT,
			ds_cc_number2 CHAR(16) COLLATE DATABASE_DEFAULT,
			am_fp1 MONEY,
			am_fp2 MONEY,
			cd_tktrevisado VARCHAR(14) COLLATE DATABASE_DEFAULT,
			am_TarifaContado MONEY,
			am_IvaContado MONEY,
			am_OtrosContado MONEY,
			am_TarifaCredito MONEY,
			am_IvaCredito MONEY,
			am_OtrosCredito MONEY,
			am_Comision MONEY,
			cd_clitipodoc VARCHAR(100) COLLATE DATABASE_DEFAULT,
			cd_clitipotercero CHAR(1) COLLATE DATABASE_DEFAULT,
			ds_clirazoncial VARCHAR(250) COLLATE DATABASE_DEFAULT,
			ds_cliname2 VARCHAR(60) COLLATE DATABASE_DEFAULT,
			ds_clilastname VARCHAR(60) COLLATE DATABASE_DEFAULT,
			ds_clilastname2 VARCHAR(60) COLLATE DATABASE_DEFAULT,
			cd_clipais VARCHAR(25) COLLATE DATABASE_DEFAULT,
			ds_clitel VARCHAR(100) COLLATE DATABASE_DEFAULT,
			cd_TipoTransaccion VARCHAR(1) COLLATE DATABASE_DEFAULT,
			Fecha_Salida SMALLDATETIME,
			Fecha_Llegada SMALLDATETIME,
			Id_Srv INT,
			cd_conceptofacturacion INT,
			cd_tiposervicio INT,
			cd_proveedores VARCHAR(25) COLLATE DATABASE_DEFAULT,
			ds_proveedores VARCHAR(250) COLLATE DATABASE_DEFAULT,
			id_car INT,
			dt_entrega SMALLDATETIME,
			in_cars INT,
			cd_carcode VARCHAR(25) COLLATE DATABASE_DEFAULT,
			cd_conf_car VARCHAR(25) COLLATE DATABASE_DEFAULT,
			cd_citysalida VARCHAR(25) COLLATE DATABASE_DEFAULT,
			dt_retorno SMALLDATETIME,
			cd_cartype VARCHAR(25) COLLATE DATABASE_DEFAULT,
			cd_currency VARCHAR(10) COLLATE DATABASE_DEFAULT,
			am_tarifacar MONEY,
			cd_bookingsource VARCHAR(25) COLLATE DATABASE_DEFAULT,
			cd_ratecode VARCHAR(25) COLLATE DATABASE_DEFAULT,
			id_htl INT,
			dt_checkin SMALLDATETIME,
			in_guests INT,
			cd_confirmation VARCHAR(25) COLLATE DATABASE_DEFAULT,
			cd_city VARCHAR(25) COLLATE DATABASE_DEFAULT,
			cd_htlchain VARCHAR(25) COLLATE DATABASE_DEFAULT,
			dt_checkout SMALLDATETIME,
			in_noches INT,
			ds_htlname VARCHAR(250) COLLATE DATABASE_DEFAULT,
			in_habs INT,
			cd_bed VARCHAR(25) COLLATE DATABASE_DEFAULT,
			cd_ratecode_htl VARCHAR(25) COLLATE DATABASE_DEFAULT,
			cd_htlcur VARCHAR(10) COLLATE DATABASE_DEFAULT,
			am_htltarifa MONEY,
			cd_agcur VARCHAR(10) COLLATE DATABASE_DEFAULT,
			am_agtarifa MONEY,
			ds_dir1 VARCHAR(250) COLLATE DATABASE_DEFAULT,
			ds_tel VARCHAR(100) COLLATE DATABASE_DEFAULT,
			ds_fax VARCHAR(100) COLLATE DATABASE_DEFAULT,
			cd_centrocosto VARCHAR(50) COLLATE DATABASE_DEFAULT,
			NumTktConj INT,
			Respuesta VARCHAR(1) COLLATE DATABASE_DEFAULT,
			ds_solicita VARCHAR(200) COLLATE DATABASE_DEFAULT,
			cd_pax_CC VARCHAR(20) COLLATE DATABASE_DEFAULT,
			ds_lapsoviaje VARCHAR(50) COLLATE DATABASE_DEFAULT,
			ds_archivo VARCHAR(250) COLLATE DATABASE_DEFAULT,
			ds_Observaciones VARCHAR(8000) COLLATE DATABASE_DEFAULT,
			ds_ClienteEmail VARCHAR(100) COLLATE DATABASE_DEFAULT,
			cd_sucursal VARCHAR(25) COLLATE DATABASE_DEFAULT,
			cd_implante VARCHAR(25) COLLATE DATABASE_DEFAULT,
			bl_ClienteActualizar BIT,
			bl_NotificacionMPD BIT,
			cd_FormaPagoTAO VARCHAR(3) COLLATE DATABASE_DEFAULT,
			cd_TarjetaCreditoTAO VARCHAR(4) COLLATE DATABASE_DEFAULT,
			cd_NumeroTarjetaTAO VARCHAR(25) COLLATE DATABASE_DEFAULT,
			cd_VencimientoTarjetaTAO CHAR(6) COLLATE DATABASE_DEFAULT,
			cd_NumeroPolizaTAO VARCHAR(50) COLLATE DATABASE_DEFAULT,
			cd_AnexoPolizaTAO VARCHAR(50) COLLATE DATABASE_DEFAULT,
			am_PorDesFormaPagoTA NUMERIC(8,4),
			cd_Penalidad CHAR(14) COLLATE DATABASE_DEFAULT,
			ds_cc_vence CHAR(5) COLLATE DATABASE_DEFAULT,
			ds_cc_vence2 CHAR(5) COLLATE DATABASE_DEFAULT,
			ds_cc_autorizacion VARCHAR(25) COLLATE DATABASE_DEFAULT,
			ds_cc_autorizacion2 VARCHAR(25) COLLATE DATABASE_DEFAULT,
			ds_cc_voucher VARCHAR(25) COLLATE DATABASE_DEFAULT,
			ds_cc_voucher2 VARCHAR(10) COLLATE DATABASE_DEFAULT,
			ds_AutorizacionTarjetaTAO VARCHAR(25) COLLATE DATABASE_DEFAULT,
			ds_VoucherTarjetaTAO VARCHAR(25) COLLATE DATABASE_DEFAULT,
			am_fptao MONEY,
			in_cc_cuotas INT,
			in_cc_cuotas2 INT,
			in_cuotasTarjetaTAO INT,
			cd_TipoTarifaTAO VARCHAR(25) COLLATE DATABASE_DEFAULT,
			cd_TipoTiquete CHAR(3) COLLATE DATABASE_DEFAULT,
			am_TasaCambio MONEY,
			cd_tiqueteador_facturador CHAR(3) COLLATE DATABASE_DEFAULT,
			bl_ahorro BIT,
			in_CantidadTarifaTAO INT,
			in_CantidadSegmentoTAO INT,
			cd_tourcode VARCHAR(25) COLLATE DATABASE_DEFAULT,
			ds_contrato VARCHAR(25) COLLATE DATABASE_DEFAULT,
			cd_PasaportePax VARCHAR(25) COLLATE DATABASE_DEFAULT,
			ds_itinerarioaerolinea VARCHAR(128) COLLATE DATABASE_DEFAULT,
			ds_tkt_prefixIata CHAR(3) COLLATE DATABASE_DEFAULT,
			ds_Evento VARCHAR(250) COLLATE DATABASE_DEFAULT,
			cd_iata VARCHAR(25) COLLATE DATABASE_DEFAULT,
			ds_aero_codeIata CHAR(3) COLLATE DATABASE_DEFAULT,
			ReservaFactura VARCHAR(100) COLLATE DATABASE_DEFAULT,
			cd_Ahorro CHAR(3) COLLATE DATABASE_DEFAULT,
			cd_Categoria VARCHAR(50) COLLATE DATABASE_DEFAULT,
			Id_FormasPagoAirPlus INT,
			cd_FormasPagoAirPlus VARCHAR(3) COLLATE DATABASE_DEFAULT,
			ds_FormasPagoAirPlus VARCHAR(100) COLLATE DATABASE_DEFAULT,
			cd_TarjetasCreditoAirPlus VARCHAR(4) COLLATE DATABASE_DEFAULT,
			ds_numerotarjetaAirPlus VARCHAR(25) COLLATE DATABASE_DEFAULT,
			am_PorFacParcial MONEY,
			am_PorFacParcial_Utilizar MONEY,
			in_cantpax INT,
			Id_Precompra INT,
			id_sucursal INT,
			bl_cotizacion BIT,
			cd_htl VARCHAR(50) COLLATE DATABASE_DEFAULT,
			id_FormasPago INT,
			id_TarjetasCredito INT,
			id_formapago_cliente INT,
			cd_formapago_cliente VARCHAR(3) COLLATE DATABASE_DEFAULT,
			ds_formapago_cliente VARCHAR(100) COLLATE DATABASE_DEFAULT,
			cd_fp_OtrosItems VARCHAR(3) COLLATE DATABASE_DEFAULT,
			cd_auxiliar VARCHAR(50) COLLATE DATABASE_DEFAULT,
			cd_tipoventa VARCHAR(10) COLLATE DATABASE_DEFAULT,
			am_iva2 MONEY,
			cd_licitacion INT,
			ds_descripcion VARCHAR(500) COLLATE DATABASE_DEFAULT,
			id_tipoproveedor INT,
			cd_tipoproveedor VARCHAR(10) COLLATE DATABASE_DEFAULT,
			ds_tipoproveedor VARCHAR(100) COLLATE DATABASE_DEFAULT,
			cd_Consecutivo_variablesadicionales VARCHAR(50) COLLATE DATABASE_DEFAULT,
			cd_item VARCHAR(50) COLLATE DATABASE_DEFAULT
		);

		CREATE TABLE #CargosImpuestos (
			id INT, id_facturacion INT, id_item INT, in_tipoitem INT,
			in_orden INT, cd_codigo VARCHAR(20) COLLATE DATABASE_DEFAULT, ds_nombre VARCHAR(100) COLLATE DATABASE_DEFAULT, cd_tipo CHAR(1) COLLATE DATABASE_DEFAULT, 
			cd_codigopadre VARCHAR(20) COLLATE DATABASE_DEFAULT, cd_tipopadre VARCHAR(20) COLLATE DATABASE_DEFAULT, am_porcentaje NUMERIC(8,4),
			am_contado MONEY, am_credito MONEY, am_valor MONEY, id_carg INT, id_imp INT, bl_iva BIT
		);

		CREATE TABLE #FormasPagos (
			id INT, id_facturacion INT, id_item INT, in_tipoitem INT,
			in_orden INT, id_formaspago INT, cd_codigo VARCHAR(10) COLLATE DATABASE_DEFAULT, ds_nombre VARCHAR(50) COLLATE DATABASE_DEFAULT,
			id_tarjetascredito INT, cd_tipotarjeta VARCHAR(10) COLLATE DATABASE_DEFAULT, ds_numerotarjeta VARCHAR(50) COLLATE DATABASE_DEFAULT,
			ds_vouchertarjeta VARCHAR(50) COLLATE DATABASE_DEFAULT, ds_expiraciontarjeta VARCHAR(10) COLLATE DATABASE_DEFAULT, ds_autorizaciontarjeta VARCHAR(50) COLLATE DATABASE_DEFAULT,
			in_coutas INT, cd_banco VARCHAR(50) COLLATE DATABASE_DEFAULT, ds_cheque VARCHAR(50) COLLATE DATABASE_DEFAULT, ds_plaza VARCHAR(50) COLLATE DATABASE_DEFAULT,
			ds_referencia VARCHAR(50) COLLATE DATABASE_DEFAULT, ds_Poliza VARCHAR(50) COLLATE DATABASE_DEFAULT, ds_PolizaAnexo VARCHAR(50) COLLATE DATABASE_DEFAULT, am_valor MONEY
		);

		CREATE TABLE #Pasajeros (
			id INT IDENTITY(1,1),
			id_facturacion INT, id_item INT, in_tipoitem INT,
			ds_paxape VARCHAR(50) COLLATE DATABASE_DEFAULT, ds_paxname VARCHAR(50) COLLATE DATABASE_DEFAULT,
			ds_paxprefix VARCHAR(10) COLLATE DATABASE_DEFAULT, ds_paxClasificacion VARCHAR(10) COLLATE DATABASE_DEFAULT,
			cd_voucherpax VARCHAR(50) COLLATE DATABASE_DEFAULT, cd_paxidentificacion VARCHAR(50) COLLATE DATABASE_DEFAULT,
			in_edad INT, cd_tiquete VARCHAR(50) COLLATE DATABASE_DEFAULT
		);

		CREATE TABLE #Itinerarios (
			id_facturacion INT, id_item INT, in_tipoitem INT, in_orden INT,
			ds_origen VARCHAR(25) COLLATE DATABASE_DEFAULT, ds_destino VARCHAR(25) COLLATE DATABASE_DEFAULT,
			ds_clase VARCHAR(25) COLLATE DATABASE_DEFAULT, dt_llegada SMALLDATETIME, dt_salida SMALLDATETIME,
			ds_terminal VARCHAR(25) COLLATE DATABASE_DEFAULT, cd_aerolinea VARCHAR(25) COLLATE DATABASE_DEFAULT,
			cd_farebasis VARCHAR(25) COLLATE DATABASE_DEFAULT, ds_numerovuelo VARCHAR(25) COLLATE DATABASE_DEFAULT,
			ds_tipovuelo VARCHAR(25) COLLATE DATABASE_DEFAULT, am_valor MONEY, am_co2 MONEY
		);

		CREATE TABLE #VariablesAdicionales (
			id_facturacion INT, id_item INT, in_tipoitem INT,
			ds_maestro VARCHAR(25) COLLATE DATABASE_DEFAULT, ds_VariableAdicional VARCHAR(25) COLLATE DATABASE_DEFAULT,
			ds_valor VARCHAR(500) COLLATE DATABASE_DEFAULT, cd_codigo VARCHAR(25) COLLATE DATABASE_DEFAULT
		);

		CREATE TABLE #TmpTiposFacturacionHoteles (
			id INT IDENTITY(1,1) PRIMARY KEY,
			id_facturacion INT,
			id_item INT,
			in_tipoitem INT,
			cd_TiposFacturacionHoteles VARCHAR(25) COLLATE DATABASE_DEFAULT,
			ds_TiposFacturacionHoteles VARCHAR(100) COLLATE DATABASE_DEFAULT,
			Id_TiposFacturacionHoteles INT,
			in_cantidad INT,
			am_valor MONEY,
			am_contado MONEY,
			am_credito MONEY,
			cd_cargosdesc VARCHAR(25) COLLATE DATABASE_DEFAULT,
			ds_cargonm VARCHAR(100) COLLATE DATABASE_DEFAULT,
			id_cargosdesc INT
		);

		CREATE TABLE #GenerarConceptosAuto (
			id_ConceptoFacturacion INT,
			cd_ConceptoFacturacion VARCHAR(50) COLLATE DATABASE_DEFAULT,
			ds_ConceptoFacturacion VARCHAR(250) COLLATE DATABASE_DEFAULT,
			id_TiposConceptFac INT,
			bl_contorlarCargImp BIT,
			bl_CalculoAutoValoresFacturacion BIT,
			id_TiposServicio INT,
			cd_TiposServicio VARCHAR(50) COLLATE DATABASE_DEFAULT,
			ds_TiposServicio VARCHAR(250) COLLATE DATABASE_DEFAULT,
			cd_proveedores VARCHAR(25) COLLATE DATABASE_DEFAULT,
			ds_proveedores VARCHAR(250) COLLATE DATABASE_DEFAULT,
			cd_tiquete VARCHAR(50) COLLATE DATABASE_DEFAULT,
			ds_servicio VARCHAR(250) COLLATE DATABASE_DEFAULT,
			ds_descrip VARCHAR(500) COLLATE DATABASE_DEFAULT,
			ds_paxname VARCHAR(30) COLLATE DATABASE_DEFAULT,
			ds_paxape VARCHAR(30) COLLATE DATABASE_DEFAULT,
			cd_paxtype CHAR(3) COLLATE DATABASE_DEFAULT,
			ds_paxClasificacion CHAR(6) COLLATE DATABASE_DEFAULT,
			in_nacionalidad TINYINT,
			dt_llegada SMALLDATETIME,
			dt_salida SMALLDATETIME,
			cd_cencosto VARCHAR(50) COLLATE DATABASE_DEFAULT,
			cd_auxiliar VARCHAR(50) COLLATE DATABASE_DEFAULT,
			cd_item VARCHAR(50) COLLATE DATABASE_DEFAULT,
			Valor MONEY,
			am_Contado MONEY,
			am_Credito MONEY,
			ColId VARCHAR(25) COLLATE DATABASE_DEFAULT,
			cd_Consecutivo_depende VARCHAR(50) COLLATE DATABASE_DEFAULT,
			CodigoReserva VARCHAR(50) COLLATE DATABASE_DEFAULT,
			am_ImpuestoComision MONEY,
			Respuesta VARCHAR(1000) COLLATE DATABASE_DEFAULT,
			bl_RutaExentaIva BIT,
			id_FormasPago INT,
			id_TarjetasCredito INT,
			am_basedescuento MONEY,
			am_pordescuento NUMERIC(8,4),
			id_FormasPagoAirPlus INT,
			cd_FormasPagoAirPlus VARCHAR(3) COLLATE DATABASE_DEFAULT,
			ds_FormasPagoAirPlus VARCHAR(100) COLLATE DATABASE_DEFAULT,
			id_TarjetasCreditoAirPlus INT,
			cd_TarjetasCreditoAirPlus VARCHAR(4) COLLATE DATABASE_DEFAULT,
			ds_numerotarjetaAirPlus VARCHAR(25) COLLATE DATABASE_DEFAULT,
			cd_codigotc VARCHAR(2) COLLATE DATABASE_DEFAULT,
			ds_numerotc VARCHAR(25) COLLATE DATABASE_DEFAULT,
			ds_vencetc VARCHAR(5) COLLATE DATABASE_DEFAULT,
			ds_autorizaciontc VARCHAR(25) COLLATE DATABASE_DEFAULT,
			ds_vouchertc VARCHAR(25) COLLATE DATABASE_DEFAULT,
			in_cuotastc INT
		);

		CREATE TABLE #TmpFacturaItems (
			id INT IDENTITY(1,1) PRIMARY KEY,
			id_factura INT,
			id_item INT,
			in_tipoitem INT,
			tipo_item VARCHAR(10),                 -- 'Aire', 'TAO', 'SRV','Hotel','Auto'
			id_referencia_origen INT,              -- ID de ReservasGDS_Detalles or ReservaGDS_Servicios
			cd_fuente VARCHAR(2) COLLATE DATABASE_DEFAULT,
			cd_serie VARCHAR(2) COLLATE DATABASE_DEFAULT,
			cd_consecutivo VARCHAR(8) COLLATE DATABASE_DEFAULT,
			cd_tiquete VARCHAR(50),
			ds_descrip VARCHAR(500),
			in_nacionalidad INT,
			cd_cencosto VARCHAR(50),
			cd_auxiliar VARCHAR(50),
			cd_item VARCHAR(50),
			am_tarifa MONEY,
			am_iva MONEY,
			am_tua MONEY,
			am_comb MONEY,
			am_vat MONEY,
			am_Comision MONEY,
			ds_paxname VARCHAR(30),
			ds_paxape VARCHAR(30),
			ds_paxprefix CHAR(3),
			cd_tourcode VARCHAR(25),
			NumTktConj INT,
			cd_TipoTiquete CHAR(3),
			id_air INT,
			ds_itinerario VARCHAR(250),
			ds_itinerarioaerolinea VARCHAR(128),
			ds_clases VARCHAR(61),
			ds_Observaciones VARCHAR(8000),
			am_highfare MONEY,
			am_lowfare MONEY,
			ds_solicita VARCHAR(200),
			ds_lapsoviaje VARCHAR(50),
			cd_tktrevisado VARCHAR(14),
			cd_PasaportePax VARCHAR(25),
			cd_pax_CC VARCHAR(20),
			am_PorFacParcial MONEY,
			in_cantpax INT,
			Id_Precompra INT,
			cd_FormaPagoTAO VARCHAR(3),
			cd_TarjetaCreditoTAO VARCHAR(4),
			cd_NumeroTarjetaTAO VARCHAR(25),
			cd_VencimientoTarjetaTAO CHAR(6),
			cd_NumeroPolizaTAO VARCHAR(50),
			cd_AnexoPolizaTAO VARCHAR(50),
			ds_AutorizacionTarjetaTAO VARCHAR(25),
			in_cuotasTarjetaTAO INT,
			id_FormasPago INT,
			id_TarjetasCredito INT,
			am_fp1 MONEY,
			ds_cc_code VARCHAR(2),
			ds_cc_number VARCHAR(25),
			ds_cc_vence VARCHAR(5),
			ds_cc_autorizacion VARCHAR(25),
			ds_cc_voucher VARCHAR(25),
			in_cc_cuotas INT,
			am_fp2 MONEY,
			ds_cc_code2 VARCHAR(2),
			ds_cc_number2 VARCHAR(25),
			ds_cc_vence2 VARCHAR(5),
			ds_cc_autorizacion2 VARCHAR(25),
			ds_cc_voucher2 VARCHAR(25),
			in_cc_cuotas2 INT,
			id_monedas_iata INT,
			Tcambio MONEY,
			id_sucursal INT,
			id_implante INT,
			bl_ahorro BIT,
			cd_TipoTiqueteGDS VARCHAR(3),
			id_TiposDocumento INT,
			id_entdist INT,
			id_entvend INT,
			cd_destino VARCHAR(3),
			dt_fechaexped SMALLDATETIME,
			id_tiqueteadores INT,
			id_gds INT,
			iden_gds INT,
			am_comisionPNR MONEY,
			ds_records VARCHAR(62),
			bl_NoCalcComision BIT,
			bl_NoCalcIvaComision BIT,
			am_basecomisionable MONEY,
			am_porcomision MONEY,
			id_tiposconceptfac INT,
			id_conceptofacturacion INT,
			id_tiposservicio INT,
			cd_proveedores VARCHAR(25),
			ds_servicio VARCHAR(250),
			am_valorprov MONEY,
			id_monedaprov INT,
			dt_llegada SMALLDATETIME,
			dt_salida SMALLDATETIME,
			am_pordescuento NUMERIC(8,4),
			am_basedescuento MONEY,
			Fecha_Salida SMALLDATETIME,
			Fecha_Llegada SMALLDATETIME,
			cd_facturaproveedor VARCHAR(25) COLLATE DATABASE_DEFAULT,
			dt_fechavencimientoproveedor SMALLDATETIME,
			ColId VARCHAR(25),
			cd_Consecutivo_depende VARCHAR(50),
			CodigoReserva VARCHAR(50),
			cd_Consecutivo_variablesadicionales VARCHAR(50),
			am_valor_total MONEY,
			ds_proveedores VARCHAR(250) COLLATE DATABASE_DEFAULT,
			id_tipoproveedor INT,
			cd_tipoproveedor VARCHAR(10) COLLATE DATABASE_DEFAULT,
			ds_tipoproveedor VARCHAR(100) COLLATE DATABASE_DEFAULT,
			id_FormasPagoAirPlus INT,
			cd_FormasPagoAirPlus VARCHAR(3) COLLATE DATABASE_DEFAULT,
			ds_FormasPagoAirPlus VARCHAR(100) COLLATE DATABASE_DEFAULT,
			id_TarjetasCreditoAirPlus INT,
			cd_TarjetasCreditoAirPlus VARCHAR(4) COLLATE DATABASE_DEFAULT,
			ds_numerotarjetaAirPlus VARCHAR(25) COLLATE DATABASE_DEFAULT,
			id_reserva INT,
			OrdenGrabacion INT,
			in_edad INT,
			cd_acomodacion VARCHAR(100) COLLATE DATABASE_DEFAULT,
			cd_tipoplan VARCHAR(100) COLLATE DATABASE_DEFAULT,
			cd_tipohabitacion VARCHAR(100) COLLATE DATABASE_DEFAULT
		);

		CREATE TABLE #TmpFacturaCargos (
			id_cargo_temp INT IDENTITY(1,1) PRIMARY KEY,
			id_item INT,
			cd_codigo VARCHAR(20) COLLATE DATABASE_DEFAULT,
			ds_nombre VARCHAR(100) COLLATE DATABASE_DEFAULT,
			cd_tipo CHAR(1) COLLATE DATABASE_DEFAULT,
			am_porcentaje NUMERIC(8,4),
			am_valor MONEY,
			am_contado MONEY,
			am_credito MONEY,
			id_carg INT,
			id_imp INT,
			bl_iva BIT,
			in_orden INT
		);

		CREATE TABLE #TmpFacturaFormasPago (
			id_fp_temp INT IDENTITY(1,1) PRIMARY KEY,
			id_item INT,
			id_formaspago INT,
			cd_codigo VARCHAR(10) COLLATE DATABASE_DEFAULT,
			ds_nombre VARCHAR(50) COLLATE DATABASE_DEFAULT,
			id_tarjetascredito INT,
			cd_tipotarjeta VARCHAR(10) COLLATE DATABASE_DEFAULT,
			ds_numerotarjeta VARCHAR(50) COLLATE DATABASE_DEFAULT,
			ds_vouchertarjeta VARCHAR(50) COLLATE DATABASE_DEFAULT,
			ds_expiraciontarjeta VARCHAR(10) COLLATE DATABASE_DEFAULT,
			ds_autorizaciontarjeta VARCHAR(50) COLLATE DATABASE_DEFAULT,
			in_cuotas INT,
			cd_banco VARCHAR(50) COLLATE DATABASE_DEFAULT,
			ds_cheque VARCHAR(50) COLLATE DATABASE_DEFAULT,
			ds_plaza VARCHAR(50) COLLATE DATABASE_DEFAULT,
			ds_referencia VARCHAR(50) COLLATE DATABASE_DEFAULT,
			ds_Poliza VARCHAR(50) COLLATE DATABASE_DEFAULT,
			ds_PolizaAnexo VARCHAR(50) COLLATE DATABASE_DEFAULT,
			am_valor MONEY
		);


		IF OBJECT_ID('dbo.ImpRet', 'U') IS NOT NULL
		BEGIN
			SELECT TOP 1 
				@ds_impas_iva = ds_nombre, 
				@cd_impcta_iva = cd_cuenta, 
				@am_porcentaje_iva = am_porcentaje,
				@c_PorIva = am_porcentaje,
				@c_codigoimpiva = cd_codigo,
				@c_nombreimpiva = ds_nombre
			FROM dbo.ImpRet WITH (NOLOCK)
			WHERE id = 1;
		END
		IF @am_porcentaje_iva IS NULL SET @am_porcentaje_iva = 19.00;
		IF @c_PorIva IS NULL SET @c_PorIva = 19.00;

		IF OBJECT_ID('dbo.parametros', 'U') IS NOT NULL
		BEGIN
			SELECT TOP 1 @NumDecimales = TRY_CAST(LTRIM(RTRIM(valor)) AS INT) FROM dbo.parametros WITH (NOLOCK) WHERE id = 33;
			SELECT TOP 1 @CalcularAutoValoresItemFac = ISNULL(LTRIM(RTRIM(valor)), 'N') FROM dbo.parametros WITH (NOLOCK) WHERE id = 326;
		END
		IF @NumDecimales IS NULL SET @NumDecimales = 2;
		IF @CalcularAutoValoresItemFac IS NULL SET @CalcularAutoValoresItemFac = 'N';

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

        -- Extraer datos del XML

		INSERT INTO #Facturacion(
			cd_fuente, 
			cd_serie,
			cd_consecutivo,
			Tipo,
			Servicio,
			Descrip,
			id_factura,
			id_item,
			in_tipoitem,
			iden_gds,
			ds_fecha,
			cd_tiqueteador,
			cd_vendedor,
			cd_cliente,
			am_highfare,
			am_lowfare,
			am_fare,
			ds_reasoncode,
			ds_cliname,
			ds_clidir,
			ds_clicity,
			ds_cliid,
			ds_itinerario,
			ds_clases,
			in_nacionalidad,
			id_air,
			ds_pax_number,
			ds_pax_firstnm,
			ds_pax_lastnm,
			ds_pax_prefix,
			ds_tkt_number,
			ds_tkt_prefix,
			ds_aero_code,
			ds_moneda,
			am_tarifa,
			am_iva,
			am_tua,
			am_comb,
			am_vat,
			ds_cc_code,
			ds_cc_number,
			am_tao,
			am_ivatao,
			am_cap,
			am_ivacap,
			ds_cc_code2,
			ds_cc_number2,
			am_fp1,
			am_fp2,
			cd_tktrevisado,
			am_TarifaContado,
			am_IvaContado,
			am_OtrosContado,
			am_TarifaCredito,
			am_IvaCredito,
			am_OtrosCredito,
			am_Comision,
			cd_clitipodoc,
			cd_clitipotercero,
			ds_clirazoncial,
			ds_cliname2,
			ds_clilastname,
			ds_clilastname2,
			cd_clipais,
			ds_clitel,
			cd_TipoTransaccion,
			Fecha_Salida,
			Fecha_Llegada,
			Id_Srv,
			cd_conceptofacturacion,
			cd_tiposervicio,
			cd_proveedores,
			ds_proveedores,
			id_car,
			dt_entrega,
			in_cars,
			cd_carcode,
			cd_conf_car,
			cd_citysalida,
			dt_retorno,
			cd_cartype,
			cd_currency,
			am_tarifacar,
			cd_bookingsource,
			cd_ratecode,
			id_htl,
			dt_checkin,
			in_guests,
			cd_confirmation,
			cd_city,
			cd_htlchain,
			dt_checkout,
			in_noches,
			ds_htlname,
			in_habs,
			cd_bed,
			cd_ratecode_htl,
			cd_htlcur,
			am_htltarifa,
			cd_agcur,
			am_agtarifa,
			ds_dir1,
			ds_tel,
			ds_fax,
			cd_centrocosto,
			NumTktConj,
			Respuesta,
			ds_solicita,
			cd_pax_CC,
			ds_lapsoviaje,
			ds_archivo,
			ds_Observaciones,
			ds_ClienteEmail,
			cd_sucursal,
			cd_implante, 
			bl_ClienteActualizar,
			bl_NotificacionMPD,
			cd_FormaPagoTAO,
			cd_TarjetaCreditoTAO, 
			cd_NumeroTarjetaTAO, 
			cd_VencimientoTarjetaTAO, 
			cd_NumeroPolizaTAO,
			cd_AnexoPolizaTAO,
			am_PorDesFormaPagoTA, 
			cd_Penalidad, 
			ds_cc_vence, 
			ds_cc_vence2,
			ds_cc_autorizacion ,
			ds_cc_autorizacion2 ,
			ds_cc_voucher,
			ds_cc_voucher2 ,
			ds_AutorizacionTarjetaTAO,
			ds_VoucherTarjetaTAO,
			am_fptao,
			in_cc_cuotas,
			in_cc_cuotas2,
			in_cuotasTarjetaTAO,
			cd_TipoTarifaTAO,
			cd_TipoTiquete,
			am_TasaCambio,
			cd_tiqueteador_facturador ,
			bl_ahorro	,
			in_CantidadTarifaTAO,
			in_CantidadSegmentoTAO,
			cd_tourcode ,
			ds_contrato,
			cd_PasaportePax,
			ds_itinerarioaerolinea,
			ds_tkt_prefixIata,
			ds_Evento,
			cd_iata ,
			ds_aero_codeIata,
			ReservaFactura ,
			cd_Ahorro,
			cd_Categoria ,
			Id_FormasPagoAirPlus,
			cd_FormasPagoAirPlus,
			ds_FormasPagoAirPlus,
			cd_TarjetasCreditoAirPlus,
			ds_numerotarjetaAirPlus,
			am_PorFacParcial,
			am_PorFacParcial_Utilizar,
			in_cantpax,
			Id_Precompra,
			id_sucursal,
			bl_cotizacion,
			cd_htl,
			id_FormasPago,
			id_TarjetasCredito,
			id_formapago_cliente,
			cd_formapago_cliente,
			ds_formapago_cliente,
			cd_fp_OtrosItems,
			cd_auxiliar,
			cd_tipoventa,
			am_iva2,
			cd_licitacion,
			ds_descripcion,
			id_tipoproveedor,
			cd_tipoproveedor,
			ds_tipoproveedor,
			cd_Consecutivo_variablesadicionales,
			cd_item

		)	        
		SELECT 
			cd_fuente = F.Facturacion.value('cd_fuente[1]','VARCHAR(2)'), 
			cd_serie = F.Facturacion.value('cd_serie[1]','VARCHAR(2)'),
			cd_consecutivo = F.Facturacion.value('cd_consecutivo[1]','VARCHAR(8)'),
			Tipo = NULL,
			Servicio = '',
			Descrip = '',
			id_factura = F.Facturacion.value('id_factura[1]','INT'),
			id_item = NULL,
			in_tipoitem = NULL,
			iden_gds = NULL,
			ds_fecha = ISNULL(F.Facturacion.value('dt_fechacont[1]','SMALLDATETIME'),'19000101'),
			cd_tiqueteador = SUBSTRING(ISNULL(F.Facturacion.value('cd_tiqueteador[1]','VARCHAR(25)'),''), 1, 6),
			cd_vendedor = SUBSTRING(ISNULL(F.Facturacion.value('cd_vendedor[1]','VARCHAR(25)'),''), 1, 3),
			cd_cliente = SUBSTRING(ISNULL(F.Facturacion.value('cd_cliente_codigo[1]','VARCHAR(25)'),''), 1, 25),
			am_highfare = 0,
			am_lowfare = 0,
			am_fare = 0,
			ds_reasoncode = '',
			ds_cliname = SUBSTRING(ISNULL(F.Facturacion.value('ds_cliente_nombre[1]','VARCHAR(250)'),''), 1, 250),
			ds_clidir = SUBSTRING(ISNULL(F.Facturacion.value('ds_cliente_dir[1]','VARCHAR(250)'),''), 1, 250),
			ds_clicity = SUBSTRING(ISNULL(F.Facturacion.value('ds_cliente_ciudad[1]','VARCHAR(50)'),''), 1, 40),
			ds_cliid = SUBSTRING(ISNULL(F.Facturacion.value('cd_cliente_codigo[1]','VARCHAR(25)'),''), 1, 25),
			ds_itinerario = '',
			ds_clases = '',
			in_nacionalidad = 0,
			id_air = NULL,
			ds_pax_number = 0,
			ds_pax_firstnm = '',
			ds_pax_lastnm = '',
			ds_pax_prefix = '',
			ds_tkt_number = '',
			ds_tkt_prefix = '',
			ds_aero_code = '',
			ds_moneda = SUBSTRING(ISNULL(F.Facturacion.value('cd_monedas_iata[1]','VARCHAR(25)'),'COP'), 1, 3),
			am_tarifa = 0,
			am_iva = 0,
			am_tua = 0,
			am_comb = 0,
			am_vat = 0,
			ds_cc_code = '',
			ds_cc_number = '',
			am_tao = 0,
			am_ivatao = 0,
			am_cap = 0,
			am_ivacap = 0,
			ds_cc_code2 = '',
			ds_cc_number2 = '',
			am_fp1 = 0,
			am_fp2 = 0,
			cd_tktrevisado = '',
			am_TarifaContado = 0,
			am_IvaContado = 0,
			am_OtrosContado = 0,
			am_TarifaCredito = 0,
			am_IvaCredito = 0,
			am_OtrosCredito = 0,
			am_Comision = 0,
			cd_clitipodoc = '',
			cd_clitipotercero = '',
			ds_clirazoncial = '',
			ds_cliname2 = '',
			ds_clilastname = '',
			ds_clilastname2 = '',
			cd_clipais = '',
			ds_clitel = SUBSTRING(ISNULL(F.Facturacion.value('ds_cliente_tel[1]','VARCHAR(200)'),''), 1, 100),
			cd_TipoTransaccion = '',
			Fecha_Salida = GETDATE(),
			Fecha_Llegada = GETDATE(),
			Id_Srv = NULL,
			cd_conceptofacturacion = '',
			cd_tiposervicio = '',
			cd_proveedores = '',
			ds_proveedores = '',
			id_car = NULL,
			dt_entrega = GETDATE(),
			in_cars = 0,
			cd_carcode = '',
			cd_conf_car = '',
			cd_citysalida=SUBSTRING(ISNULL(F.Facturacion.value('cd_citysalida[1]','VARCHAR(100)'),''), 1, 25),
			dt_retorno=F.Facturacion.value('dt_retorno[1]','SMALLDATETIME'),
			cd_cartype=SUBSTRING(ISNULL(F.Facturacion.value('cd_cartype[1]','VARCHAR(100)'),''), 1, 25),
			cd_currency=SUBSTRING(ISNULL(F.Facturacion.value('cd_currency[1]','VARCHAR(25)'),'COP'), 1, 10),
			am_tarifacar=ISNULL(F.Facturacion.value('am_tarifacar[1]','MONEY'),0),
			cd_bookingsource=SUBSTRING(ISNULL(F.Facturacion.value('cd_bookingsource[1]','VARCHAR(100)'),''), 1, 25),
			cd_ratecode=SUBSTRING(ISNULL(F.Facturacion.value('cd_ratecode[1]','VARCHAR(100)'),''), 1, 25),
			id_htl=NULL,
			dt_checkin=F.Facturacion.value('dt_checkin[1]','SMALLDATETIME'),
			in_guests=ISNULL(F.Facturacion.value('in_guests[1]','INT'),0),
			cd_confirmation=SUBSTRING(ISNULL(F.Facturacion.value('cd_confirmation[1]','VARCHAR(100)'),''), 1, 25),
			cd_city=SUBSTRING(ISNULL(F.Facturacion.value('cd_city[1]','VARCHAR(100)'),''), 1, 25),
			cd_htlchain=SUBSTRING(ISNULL(F.Facturacion.value('cd_htlchain[1]','VARCHAR(100)'),''), 1, 25),
			dt_checkout=F.Facturacion.value('dt_checkout[1]','SMALLDATETIME'),
			in_noches=ISNULL(F.Facturacion.value('in_noches[1]','INT'),0),
			ds_htlname=SUBSTRING(ISNULL(F.Facturacion.value('ds_htlname[1]','VARCHAR(500)'),''), 1, 250),
			in_habs=ISNULL(F.Facturacion.value('in_habs[1]','INT'),0),
			cd_bed=SUBSTRING(ISNULL(F.Facturacion.value('cd_bed[1]','VARCHAR(100)'),''), 1, 25),
			cd_ratecode_htl=SUBSTRING(ISNULL(F.Facturacion.value('cd_ratecode_htl[1]','VARCHAR(100)'),''), 1, 25),
			cd_htlcur=SUBSTRING(ISNULL(F.Facturacion.value('cd_htlcur[1]','VARCHAR(100)'),''), 1, 10),
			am_htltarifa=ISNULL(F.Facturacion.value('am_htltarifa[1]','MONEY'),0),
			cd_agcur=SUBSTRING(ISNULL(F.Facturacion.value('cd_agcur[1]','VARCHAR(100)'),''), 1, 10),
			am_agtarifa=ISNULL(F.Facturacion.value('am_agtarifa[1]','MONEY'),0),
			ds_dir1=SUBSTRING(ISNULL(F.Facturacion.value('ds_dir1[1]','VARCHAR(500)'),''), 1, 250),
			ds_tel=SUBSTRING(ISNULL(F.Facturacion.value('ds_tel[1]','VARCHAR(200)'),''), 1, 100),
			ds_fax=SUBSTRING(ISNULL(F.Facturacion.value('ds_fax[1]','VARCHAR(200)'),''), 1, 100),
			cd_centrocosto=SUBSTRING(ISNULL(F.Facturacion.value('cd_centrocosto[1]','VARCHAR(100)'),''), 1, 50),
			NumTktConj=TRY_CAST(F.Facturacion.value('NumTktConj[1]','VARCHAR(61)') AS INT),
			Respuesta=NULL,
			ds_solicita = '',
			cd_pax_CC = '',
			ds_lapsoviaje = '',
			ds_archivo = SUBSTRING(ISNULL(F.Facturacion.value('ds_archivo[1]','VARCHAR(500)'),''), 1, 250),
			ds_Observaciones = ISNULL(F.Facturacion.value('ds_Observacion[1]','VARCHAR(8000)'),''),
			ds_ClienteEmail = SUBSTRING(ISNULL(F.Facturacion.value('ds_cliente_email[1]','VARCHAR(200)'),''), 1, 100),
			cd_sucursal = SUBSTRING(ISNULL(F.Facturacion.value('cd_sucursal[1]','VARCHAR(50)'),'OFP'), 1, 25),
			cd_implante = SUBSTRING(ISNULL(F.Facturacion.value('cd_implante[1]','VARCHAR(50)'),''), 1, 25), 
			bl_ClienteActualizar = 0,
			bl_NotificacionMPD = 0,
			cd_FormaPagoTAO = '',
			cd_TarjetaCreditoTAO = '', 
			cd_NumeroTarjetaTAO = '', 
			cd_VencimientoTarjetaTAO = '__/__', 
			cd_NumeroPolizaTAO = '',
			cd_AnexoPolizaTAO = '',
			am_PorDesFormaPagoTA = 0, 
			cd_Penalidad = '', 
			ds_cc_vence = '', 
			ds_cc_vence2 = '',
			ds_cc_autorizacion = '',
			ds_cc_autorizacion2 = '',
			ds_cc_voucher = '',
			ds_cc_voucher2 = '',
			ds_AutorizacionTarjetaTAO = '',
			ds_VoucherTarjetaTAO = '',
			am_fptao = 0,
			in_cc_cuotas = 0,
			in_cc_cuotas2 = 0,
			in_cuotasTarjetaTAO = 0,
			cd_TipoTarifaTAO = '',
			cd_TipoTiquete = '',
			am_TasaCambio = ISNULL(F.Facturacion.value('Tcambio[1]','MONEY'),1),
			cd_tiqueteador_facturador = '',
			bl_ahorro = 0,
			in_CantidadTarifaTAO = 0,
			in_CantidadSegmentoTAO = 0,
			cd_tourcode = '',
			ds_contrato = '',
			cd_PasaportePax = '',
			ds_itinerarioaerolinea = '',
			ds_tkt_prefixIata = '',
			ds_Evento = ISNULL(F.Facturacion.value('ds_Evento[1]','VARCHAR(61)'),''),
			cd_iata = ISNULL(F.Facturacion.value('cd_iata[1]','VARCHAR(61)'),''),
			ds_aero_codeIata = '',
			ReservaFactura = '',
			cd_Ahorro = '',
			cd_Categoria = '',
			Id_FormasPagoAirPlus = NULL,
			cd_FormasPagoAirPlus = '',
			ds_FormasPagoAirPlus = '',
			cd_TarjetasCreditoAirPlus = '',
			ds_numerotarjetaAirPlus = '',
			am_PorFacParcial = 100,
			am_PorFacParcial_Utilizar = 0,
			in_cantpax = 0,
			Id_Precompra = NULL,
			id_sucursal = 1,
			bl_cotizacion = 0,
			cd_htl = '',
			id_FormasPago = NULL,
			id_TarjetasCredito = NULL,
			id_formapago_cliente = NULL,
			cd_formapago_cliente = '',
			ds_formapago_cliente = '',
			cd_fp_OtrosItems = '',
			cd_auxiliar = '',
			cd_tipoventa = ISNULL(F.Facturacion.value('id_tipoventa[1]','VARCHAR(61)'),''),
			am_iva2 = 0,
			cd_licitacion = ISNULL(F.Facturacion.value('id_Licitacion[1]','VARCHAR(61)'),''),
			ds_descripcion = '',
			id_tipoproveedor = NULL,
			cd_tipoproveedor = '',
			ds_tipoproveedor = '',
			cd_Consecutivo_variablesadicionales = '',
			cd_item = ''
        FROM @xmlData.nodes('/Facturaciones/Facturacion') AS F(Facturacion);


		INSERT INTO #TmpFacturaItems (
			id_factura, id_item, in_tipoitem, tipo_item, id_referencia_origen, cd_fuente, cd_serie, cd_consecutivo, cd_tiquete, ds_descrip, in_nacionalidad, 
			cd_cencosto, cd_auxiliar, cd_item, am_tarifa, am_iva, am_tua, am_comb, am_vat, am_Comision, 
			ds_paxname, ds_paxape, ds_paxprefix, cd_tourcode, NumTktConj, cd_TipoTiquete, id_air, 
			ds_itinerario, ds_itinerarioaerolinea, ds_clases, ds_Observaciones, am_highfare, am_lowfare, 
			ds_solicita, ds_lapsoviaje, cd_tktrevisado, cd_PasaportePax, cd_pax_CC, am_PorFacParcial, 
			in_cantpax, Id_Precompra, cd_FormaPagoTAO, cd_TarjetaCreditoTAO, cd_NumeroTarjetaTAO, 
			cd_VencimientoTarjetaTAO, cd_NumeroPolizaTAO, cd_AnexoPolizaTAO, ds_AutorizacionTarjetaTAO, 
			in_cuotasTarjetaTAO, id_FormasPago, id_TarjetasCredito, am_fp1, ds_cc_code, ds_cc_number, 
			ds_cc_vence, ds_cc_autorizacion, ds_cc_voucher, in_cc_cuotas, am_fp2, ds_cc_code2, 
			ds_cc_number2, ds_cc_vence2, ds_cc_autorizacion2, ds_cc_voucher2, in_cc_cuotas2, 
			id_monedas_iata, Tcambio, id_sucursal, id_implante, bl_ahorro, cd_TipoTiqueteGDS, 
			id_TiposDocumento, id_entdist, id_entvend, cd_destino, dt_fechaexped, id_tiqueteadores, 
			id_gds, iden_gds, am_comisionPNR, ds_records, bl_NoCalcComision, bl_NoCalcIvaComision, 
			am_basecomisionable, am_porcomision, id_tiposconceptfac, id_conceptofacturacion, 
			id_tiposservicio, cd_proveedores, ds_servicio, am_valorprov, id_monedaprov, 
			dt_llegada, dt_salida, am_pordescuento, Fecha_Salida, Fecha_Llegada, 
			cd_facturaproveedor, dt_fechavencimientoproveedor,
			am_basedescuento, cd_Consecutivo_depende, 
			cd_Consecutivo_variablesadicionales, am_valor_total, ds_proveedores, id_tipoproveedor, cd_tipoproveedor, ds_tipoproveedor,
			id_FormasPagoAirPlus, cd_FormasPagoAirPlus, ds_FormasPagoAirPlus, id_TarjetasCreditoAirPlus,
			cd_TarjetasCreditoAirPlus, ds_numerotarjetaAirPlus, id_reserva,	OrdenGrabacion,
			in_edad, cd_acomodacion, cd_tipoplan, cd_tipohabitacion
		)
		SELECT 
			id_factura = F.Item.value('id_factura[1]','INT'),
			id_item = F.Item.value('id_item[1]','INT'),
			in_tipoitem = F.Item.value('in_tipoitem[1]','INT'),
			tipo_item = F.Item.value('tipo_item[1]','VARCHAR(10)'),
			id_referencia_origen = F.Item.value('id_referencia_origen[1]','INT'),
			cd_fuente=FF.cd_fuente,
			cd_serie=FF.cd_serie,
			cd_consecutivo=FF.cd_consecutivo,
			cd_tiquete = SUBSTRING(ISNULL(F.Item.value('cd_tiquete[1]','VARCHAR(50)'),''), 1, 11),
			ds_descrip = SUBSTRING(ISNULL(F.Item.value('ds_descrip[1]','VARCHAR(500)'),''), 1, 4000),
			in_nacionalidad = ISNULL(F.Item.value('in_nacionalidad[1]','INT'),0),
			cd_cencosto = SUBSTRING(ISNULL(F.Item.value('cd_cencosto[1]','VARCHAR(50)'),''), 1, 16),
			cd_auxiliar = SUBSTRING(ISNULL(F.Item.value('cd_auxiliar[1]','VARCHAR(50)'),''), 1, 16),
			cd_item = SUBSTRING(ISNULL(F.Item.value('cd_item[1]','VARCHAR(50)'),''), 1, 16),
			am_tarifa = ISNULL(F.Item.value('am_tarifa[1]','MONEY'),0),
			am_iva = ISNULL(F.Item.value('am_iva[1]','MONEY'),0),
			am_tua = ISNULL(F.Item.value('am_tua[1]','MONEY'),0),
			am_comb = ISNULL(F.Item.value('am_comb[1]','MONEY'),0),
			am_vat = ISNULL(F.Item.value('am_vat[1]','MONEY'),0),
			am_Comision = ISNULL(F.Item.value('am_comision[1]','MONEY'),0),
			ds_paxname = SUBSTRING(ISNULL(F.Item.value('ds_paxname[1]','VARCHAR(100)'),''), 1, 20),
			ds_paxape = SUBSTRING(ISNULL(F.Item.value('ds_paxape[1]','VARCHAR(100)'),''), 1, 20),
			ds_paxprefix = SUBSTRING(ISNULL(F.Item.value('ds_paxprefix[1]','VARCHAR(10)'),''), 1, 3),
			cd_tourcode = SUBSTRING(ISNULL(F.Item.value('cd_tourcode[1]','VARCHAR(50)'),''), 1, 25),
			NumTktConj = F.Item.value('NumTktConj[1]','INT'),
			cd_TipoTiquete = SUBSTRING(ISNULL(F.Item.value('cd_tipotiquete[1]','VARCHAR(10)'),''), 1, 3),
			id_air = F.Item.value('id_air[1]','INT'),
			ds_itinerario = SUBSTRING(ISNULL(F.Item.value('ds_itinerario[1]','VARCHAR(250)'),''), 1, 63),
			ds_itinerarioaerolinea = SUBSTRING(ISNULL(F.Item.value('ds_itinerarioaerolinea[1]','VARCHAR(250)'),''), 1, 63),
			ds_clases = SUBSTRING(ISNULL(F.Item.value('ds_clases[1]','VARCHAR(100)'),''), 1, 29),
			ds_Observaciones = ISNULL(F.Item.value('ds_observaciones[1]','VARCHAR(8000)'),''),
			am_highfare = ISNULL(F.Item.value('am_highfare[1]','MONEY'),0),
			am_lowfare = ISNULL(F.Item.value('am_lowfare[1]','MONEY'),0),
			ds_solicita = SUBSTRING(ISNULL(F.Item.value('ds_solicita[1]','VARCHAR(200)'),''), 1, 200),
			ds_lapsoviaje = SUBSTRING(ISNULL(F.Item.value('ds_lapsoviaje[1]','VARCHAR(50)'),''), 1, 50),
			cd_tktrevisado = SUBSTRING(ISNULL(F.Item.value('cd_tktrevisado[1]','VARCHAR(50)'),''), 1, 14),
			cd_PasaportePax = SUBSTRING(ISNULL(F.Item.value('cd_pasaportepax[1]','VARCHAR(50)'),''), 1, 25),
			cd_pax_CC = SUBSTRING(COALESCE(NULLIF(F.Item.value('cd_pax_CC[1]','VARCHAR(50)'),''), NULLIF(F.Item.value('cd_pax_cc[1]','VARCHAR(50)'),''), ''), 1, 20),
			am_PorFacParcial = ISNULL(F.Item.value('am_porfacparcial[1]','MONEY'),100),
			in_cantpax = ISNULL(F.Item.value('in_cantpax[1]','INT'),0),
			Id_Precompra = F.Item.value('id_precompra[1]','INT'),
			cd_FormaPagoTAO = SUBSTRING(ISNULL(F.Item.value('cd_formapagotao[1]','VARCHAR(10)'),''), 1, 3),
			cd_TarjetaCreditoTAO = SUBSTRING(ISNULL(F.Item.value('cd_tarjetacreditotao[1]','VARCHAR(10)'),''), 1, 4),
			cd_NumeroTarjetaTAO = SUBSTRING(ISNULL(F.Item.value('cd_numerotarjetatao[1]','VARCHAR(50)'),''), 1, 25),
			cd_VencimientoTarjetaTAO = SUBSTRING(ISNULL(F.Item.value('cd_vencimientotarjetatao[1]','VARCHAR(10)'),''), 1, 6),
			cd_NumeroPolizaTAO = SUBSTRING(ISNULL(F.Item.value('cd_numeropolizatao[1]','VARCHAR(50)'),''), 1, 50),
			cd_AnexoPolizaTAO = SUBSTRING(ISNULL(F.Item.value('cd_anexopolizatao[1]','VARCHAR(50)'),''), 1, 50),
			ds_AutorizacionTarjetaTAO = SUBSTRING(ISNULL(F.Item.value('ds_autorizaciontarjetatao[1]','VARCHAR(50)'),''), 1, 25),
			in_cuotasTarjetaTAO = ISNULL(F.Item.value('in_cuotasTarjetatao[1]','INT'),0),
			id_FormasPago = FP.id,
			id_TarjetasCredito = TC.id,
			am_fp1 = ISNULL(F.Item.value('am_fp1[1]','MONEY'),0),
			ds_cc_code = ISNULL(F.Item.value('ds_cc_code[1]','VARCHAR(2)'),''),
			ds_cc_number = ISNULL(F.Item.value('ds_cc_number[1]','VARCHAR(25)'),''),
			ds_cc_vence = ISNULL(F.Item.value('ds_cc_vence[1]','VARCHAR(5)'),''),
			ds_cc_autorizacion = ISNULL(F.Item.value('ds_cc_autorizacion[1]','VARCHAR(25)'),''),
			ds_cc_voucher = ISNULL(F.Item.value('ds_cc_voucher[1]','VARCHAR(25)'),''),
			in_cc_cuotas = ISNULL(F.Item.value('in_cc_cuotas[1]','INT'),0),
			am_fp2 = ISNULL(F.Item.value('am_fp2[1]','MONEY'),0),
			ds_cc_code2 = ISNULL(F.Item.value('ds_cc_code2[1]','VARCHAR(2)'),''),
			ds_cc_number2 = ISNULL(F.Item.value('ds_cc_number2[1]','VARCHAR(25)'),''),
			ds_cc_vence2 = ISNULL(F.Item.value('ds_cc_vence2[1]','VARCHAR(5)'),''),
			ds_cc_autorizacion2 = ISNULL(F.Item.value('ds_cc_autorizacion2[1]','VARCHAR(25)'),''),
			ds_cc_voucher2 = ISNULL(F.Item.value('ds_cc_voucher2[1]','VARCHAR(25)'),''),
			in_cc_cuotas2 = ISNULL(F.Item.value('in_cc_cuotas2[1]','INT'),0),
			id_monedas_iata = M.id,
			Tcambio = ISNULL(F.Item.value('tcambio[1]','MONEY'),1),
			id_sucursal = S.id,
			id_implante = I.id,
			bl_ahorro = ISNULL(F.Item.value('bl_ahorro[1]','BIT'),0),
			cd_TipoTiqueteGDS = ISNULL(F.Item.value('cd_tipotiquetegds[1]','VARCHAR(3)'),''),
			id_TiposDocumento = TD.id,
			id_entdist = ED.id,
			id_entvend = EV.id,
			cd_destino = SUBSTRING(ISNULL(F.Item.value('cd_destino[1]','VARCHAR(10)'),''), 1, 3),
			dt_fechaexped = F.Item.value('dt_fechaexped[1]','SMALLDATETIME'),
			id_tiqueteadores = TQ.id,
			id_gds = F.Item.value('id_gds[1]','INT'),
			iden_gds = F.Item.value('iden_gds[1]','INT'),
			am_comisionPNR = ISNULL(F.Item.value('am_comisionpnr[1]','MONEY'),0),
			ds_records = SUBSTRING(ISNULL(F.Item.value('ds_records[1]','VARCHAR(100)'),''), 1, 25),
			bl_NoCalcComision = ISNULL(F.Item.value('bl_nocalccomision[1]','BIT'),0),
			bl_NoCalcIvaComision = ISNULL(F.Item.value('bl_nocalcivacomision[1]','BIT'),0),
			am_basecomisionable = ISNULL(F.Item.value('am_basecomisionable[1]','MONEY'),0),
			am_porcomision = ISNULL(F.Item.value('am_porcomision[1]','MONEY'),0),
			id_tiposconceptfac = ISNULL(CF.id_TiposConceptoFacturacion, ISNULL((SELECT TOP 1 id_TiposConceptoFacturacion FROM dbo.ConceptoFacturacion WITH (NOLOCK) WHERE RTRIM(LTRIM(cd_codigo)) = RTRIM(LTRIM(F.Item.value('cd_conceptofacturacion[1]','VARCHAR(25)')))), ISNULL((SELECT TOP 1 id_TiposConceptoFacturacion FROM dbo.ConceptoFacturacion WITH (NOLOCK) WHERE RTRIM(LTRIM(cd_codigo)) = 'SOP'), 2))),
			id_conceptofacturacion = ISNULL(CF.id, ISNULL((SELECT TOP 1 id FROM dbo.ConceptoFacturacion WITH (NOLOCK) WHERE RTRIM(LTRIM(cd_codigo)) = RTRIM(LTRIM(F.Item.value('cd_conceptofacturacion[1]','VARCHAR(25)')))), ISNULL((SELECT TOP 1 id FROM dbo.ConceptoFacturacion WITH (NOLOCK) WHERE RTRIM(LTRIM(cd_codigo)) = 'SOP'), 3))),
			id_tiposservicio = CASE
				WHEN LTRIM(RTRIM(ISNULL(F.Item.value('cd_tiposservicio[1]','VARCHAR(50)'), ''))) = '' THEN NULL
				ELSE COALESCE(
					TS.id,
					(SELECT TOP 1 id FROM dbo.TiposServicios WITH (NOLOCK) WHERE ISNULL(bl_inactivo, 0) = 0 AND RTRIM(LTRIM(cd_codigo)) = RTRIM(LTRIM(F.Item.value('cd_tiposservicio[1]','VARCHAR(50)')))),
					(SELECT TOP 1 id FROM dbo.TiposServicios WITH (NOLOCK) WHERE ISNULL(bl_inactivo, 0) = 0 AND RTRIM(LTRIM(ds_nombre)) = RTRIM(LTRIM(F.Item.value('cd_tiposservicio[1]','VARCHAR(100)'))))
				)
			END,
			cd_proveedores = SUBSTRING(ISNULL(F.Item.value('cd_proveedores[1]','VARCHAR(50)'),''), 1, 25),
			ds_servicio = SUBSTRING(ISNULL(F.Item.value('ds_servicio[1]','VARCHAR(500)'), ISNULL(F.Item.value('servicios[1]','VARCHAR(500)'), '')), 1, 250),
			am_valorprov = ISNULL(F.Item.value('am_valorprov[1]','MONEY'),0),
			id_monedaprov = F.Item.value('id_monedaprov[1]','INT'),
			dt_llegada = COALESCE(F.Item.value('dt_fechasalidasrv[1]','SMALLDATETIME'), F.Item.value('dt_llegada[1]','SMALLDATETIME'), F.Item.value('fecha_llegada[1]','SMALLDATETIME'), F.Item.value('checkin[1]','SMALLDATETIME')),
			dt_salida = COALESCE(F.Item.value('dt_fechallegadasrv[1]','SMALLDATETIME'), F.Item.value('dt_salida[1]','SMALLDATETIME'), F.Item.value('fecha_salida[1]','SMALLDATETIME'), F.Item.value('checkout[1]','SMALLDATETIME')),
			am_pordescuento = ISNULL(F.Item.value('am_pordescuento[1]','NUMERIC(8,4)'),0),
			Fecha_Salida = COALESCE(F.Item.value('fecha_salida[1]','SMALLDATETIME'), F.Item.value('dt_fechasalidasrv[1]','SMALLDATETIME'), F.Item.value('dt_salida[1]','SMALLDATETIME'), F.Item.value('checkin[1]','SMALLDATETIME')),
			Fecha_Llegada = COALESCE(F.Item.value('fecha_llegada[1]','SMALLDATETIME'), F.Item.value('dt_fechallegadasrv[1]','SMALLDATETIME'), F.Item.value('dt_llegada[1]','SMALLDATETIME'), F.Item.value('checkout[1]','SMALLDATETIME')),
			cd_facturaproveedor = SUBSTRING(ISNULL(F.Item.value('cd_facturaproveedor[1]','VARCHAR(50)'), ISNULL(F.Item.value('Factura_Proveedor[1]','VARCHAR(50)'), ISNULL(F.Item.value('FacturaProveedor[1]','VARCHAR(50)'), ''))), 1, 15),
			dt_fechavencimientoproveedor = ISNULL(F.Item.value('dt_fechavencimientoproveedor[1]','SMALLDATETIME'), ISNULL(F.Item.value('Fecha_Vencimiento_Proveedor[1]','SMALLDATETIME'), F.Item.value('FechaVencimientoProveedor[1]','SMALLDATETIME'))),
			am_basedescuento = ISNULL(F.Item.value('am_basedescuento[1]','MONEY'),0),
			cd_Consecutivo_depende = SUBSTRING(ISNULL(F.Item.value('cd_consecutivo_depende[1]','VARCHAR(50)'),''), 1, 12),
			cd_Consecutivo_variablesadicionales = SUBSTRING(ISNULL(F.Item.value('cd_consecutivo_variablesadicionales[1]','VARCHAR(50)'),''), 1, 8),
			am_valor_total = ISNULL(F.Item.value('am_valor_total[1]','MONEY'),0), 
			ds_proveedores = SUBSTRING(ISNULL(F.Item.value('ds_proveedores[1]','VARCHAR(250)'),''), 1, 25),
			id_tipoproveedor = ISNULL(TP.id,1),
			cd_tipoproveedor = ISNULL(F.Item.value('cd_tipoproveedor[1]','VARCHAR(25)'),'HTL'),
			ds_tipoproveedor = ISNULL(F.Item.value('ds_tipoproveedor[1]','VARCHAR(50)'),'Hotel'),
			id_FormasPagoAirPlus = F.Item.value('id_formaspagoairplus[1]','INT'),
			cd_FormasPagoAirPlus = ISNULL(F.Item.value('cd_formaspagoairplus[1]','VARCHAR(25)'),''),
			ds_FormasPagoAirPlus = ISNULL(F.Item.value('ds_formaspagoairplus[1]','VARCHAR(50)'),''),
			id_TarjetasCreditoAirPlus = F.Item.value('id_tarjetascreditoairplus[1]','INT'),
			cd_TarjetasCreditoAirPlus = ISNULL(F.Item.value('cd_tarjetascreditoairplus[1]','VARCHAR(25)'),''),
			ds_numerotarjetaAirPlus = ISNULL(F.Item.value('ds_numerotarjetaairplus[1]','VARCHAR(50)'),''),
			id_reserva = F.Item.value('id_reserva[1]','INT'),	
			OrdenGrabacion = ROW_NUMBER() OVER (ORDER BY id_item ASC),
			in_edad = ISNULL(F.Item.value('in_edad[1]','INT'), 0),
			cd_acomodacion = LTRIM(RTRIM(ISNULL(F.Item.value('cd_acomodacion[1]','VARCHAR(100)'), ''))),
			cd_tipoplan = LTRIM(RTRIM(ISNULL(F.Item.value('cd_tipoplan[1]','VARCHAR(100)'), ''))),
			cd_tipohabitacion = LTRIM(RTRIM(ISNULL(F.Item.value('cd_tipohabitacion[1]','VARCHAR(100)'), '')))
		FROM @xmlData.nodes('/Facturaciones/Facturacion/Item') F(Item)
		LEFT JOIN #Facturacion FF ON FF.id_factura = F.Item.value('id_factura[1]','INT')
		LEFT JOIN dbo.Monedas_IATA M WITH (NOLOCK) ON M.cd_codigo = F.Item.value('cd_monedas_iata[1]','VARCHAR(25)')
		LEFT JOIN dbo.Sucursales S WITH (NOLOCK) ON S.cd_codigo = F.Item.value('cd_sucursal[1]','VARCHAR(25)')
		LEFT JOIN dbo.Implantes I WITH (NOLOCK) ON I.cd_codigo = F.Item.value('cd_implante[1]','VARCHAR(25)')
		LEFT JOIN dbo.FormasPago FP WITH (NOLOCK) ON FP.cd_codigo = F.Item.value('cd_formasPago[1]','VARCHAR(25)')
		LEFT JOIN dbo.TarjetasCredito TC WITH (NOLOCK) ON TC.cd_codigo = F.Item.value('cd_tarjetascredito[1]','VARCHAR(25)')
		LEFT JOIN dbo.TiposDocumento TD WITH (NOLOCK) ON TD.cd_codigo = F.Item.value('cd_tiposdocumento[1]','VARCHAR(25)')
		LEFT JOIN dbo.Entidades ED WITH (NOLOCK) ON ED.cd_codigo = F.Item.value('cd_entdist[1]','VARCHAR(25)')
		LEFT JOIN dbo.Entidades	EV WITH (NOLOCK) ON EV.cd_codigo = F.Item.value('cd_entvend[1]','VARCHAR(25)')
		LEFT JOIN dbo.Tiqueteadores	TQ WITH (NOLOCK) ON TQ.cd_codigo = F.Item.value('cd_tiqueteadores[1]','VARCHAR(25)')
		LEFT JOIN dbo.TiposServicios TS WITH (NOLOCK) ON RTRIM(LTRIM(TS.cd_codigo)) = RTRIM(LTRIM(F.Item.value('cd_tiposservicio[1]','VARCHAR(25)'))) AND ISNULL(TS.bl_inactivo, 0) = 0
		LEFT JOIN dbo.ConceptoFacturacion CF WITH (NOLOCK) ON RTRIM(LTRIM(CF.cd_codigo)) = RTRIM(LTRIM(F.Item.value('cd_conceptofacturacion[1]','VARCHAR(25)')))
		LEFT JOIN dbo.TipoProveedores TP WITH (NOLOCK) ON TP.cd_codigo = F.Item.value('cd_tipoproveedor[1]','VARCHAR(25)')
		
		-- Populate child tables from XML
		DELETE FROM #Pasajeros;
		INSERT INTO #Pasajeros (
			id_facturacion, id_item, in_tipoitem, ds_paxape, ds_paxname, ds_paxprefix, ds_paxClasificacion, cd_voucherpax, cd_paxidentificacion, in_edad, cd_tiquete
		)
		SELECT 
			id_facturacion=ISNULL(P.Pax.value('id_factura[1]', 'INT'),0),
			id_item=ISNULL(P.Pax.value('id_item[1]', 'INT'),0),
			in_tipoitem=ISNULL(P.Pax.value('in_tipoitem[1]', 'INT'),0),
			ds_paxape=SUBSTRING(ISNULL(P.Pax.value('ds_paxape[1]', 'VARCHAR(100)'),''), 1, 30),
			ds_paxname=SUBSTRING(ISNULL(P.Pax.value('ds_paxname[1]', 'VARCHAR(100)'),''), 1, 30),
			ds_paxprefix=SUBSTRING(ISNULL(P.Pax.value('ds_paxprefix[1]', 'VARCHAR(10)'),''), 1, 3),
			ds_paxclasificacion=SUBSTRING(ISNULL(P.Pax.value('ds_paxclasificacion[1]', 'VARCHAR(10)'),''), 1, 7),
			cd_voucherpax=SUBSTRING(ISNULL(P.Pax.value('cd_voucherpax[1]', 'VARCHAR(50)'),''), 1, 25),
			cd_paxidentificacion=SUBSTRING(ISNULL(P.Pax.value('cd_paxidentificacion[1]', 'VARCHAR(50)'),''), 1, 25),
			in_edad=ISNULL(P.Pax.value('in_edad[1]', 'INT'),0),
			cd_tiquete=SUBSTRING(ISNULL(P.Pax.value('cd_tiquete[1]', 'VARCHAR(50)'),''), 1, 11)
		FROM @xmlData.nodes('/Facturaciones/Facturacion/Item/Pasajeros') P(Pax);

		DELETE FROM #Itinerarios;
		INSERT INTO #Itinerarios (
			id_facturacion, id_item, in_tipoitem, in_orden, ds_origen, ds_destino, ds_clase, dt_llegada, dt_salida, ds_terminal, cd_aerolinea, cd_farebasis, ds_numerovuelo, ds_tipovuelo, am_valor, am_co2
		)
		SELECT 
			id_facturacion=ISNULL(I.Itin.value('id_factura[1]', 'INT'),0),
			id_item=ISNULL(I.Itin.value('id_item[1]', 'INT'),0),
			in_tipoitem=ISNULL(I.Itin.value('in_tipoitem[1]', 'INT'),0),
			in_orden=ISNULL(I.Itin.value('in_orden[1]', 'INT'),0),
			ds_origen=ISNULL(I.Itin.value('ds_origen[1]', 'VARCHAR(25)'),''),
			ds_destino=ISNULL(I.Itin.value('ds_destino[1]', 'VARCHAR(25)'),''),
			ds_clase=ISNULL(I.Itin.value('ds_clase[1]', 'VARCHAR(25)'),''),
			dt_llegada=ISNULL(I.Itin.value('dt_llegada[1]', 'SMALLDATETIME'),'19000101 00:00'),
			dt_salida=ISNULL(I.Itin.value('dt_salida[1]', 'SMALLDATETIME'),'19000101 00:00'),
			ds_terminal=ISNULL(I.Itin.value('ds_terminal[1]', 'VARCHAR(25)'),''),
			cd_aerolinea=ISNULL(I.Itin.value('cd_aerolinea[1]', 'VARCHAR(25)'),''),
			cd_farebasis=ISNULL(I.Itin.value('cd_farebasis[1]', 'VARCHAR(25)'),''),
			ds_numerovuelo=ISNULL(I.Itin.value('ds_numerovuelo[1]', 'VARCHAR(25)'),''),
			ds_tipovuelo=ISNULL(I.Itin.value('ds_tipovuelo[1]', 'VARCHAR(25)'),''),
			am_valor=ISNULL(I.Itin.value('am_valor[1]', 'MONEY'),0),
			am_co2=ISNULL(I.Itin.value('am_co2[1]', 'MONEY'),0)
		FROM @xmlData.nodes('/Facturaciones/Facturacion/Item/itinerarios') I(Itin);

		DELETE FROM #CargosImpuestos;
		INSERT INTO #CargosImpuestos (
			id_facturacion, id_item, in_tipoitem, cd_codigo, ds_nombre, cd_tipo, am_porcentaje, am_contado, am_credito, am_valor, id_carg, id_imp, bl_iva, in_orden
		)
		SELECT 
			id_facturacion=ISNULL(C.Cargo.value('id_factura[1]', 'INT'),0),
			id_item=ISNULL(C.Cargo.value('id_item[1]', 'INT'),0),
			in_tipoitem=ISNULL(C.Cargo.value('in_tipoitem[1]', 'INT'),0),
			cd_codigo=ISNULL(C.Cargo.value('cd_codigo[1]', 'VARCHAR(20)'),''),
			ds_nombre=ISNULL(C.Cargo.value('ds_nombre[1]', 'VARCHAR(100)'),''),
			cd_tipo=ISNULL(C.Cargo.value('cd_tipo[1]', 'CHAR(1)'),''),
			am_porcentaje=ISNULL(C.Cargo.value('am_porcentaje[1]', 'MONEY'),0),
			am_contado=ISNULL(C.Cargo.value('am_contado[1]', 'MONEY'),0),
			am_credito=ISNULL(C.Cargo.value('am_credito[1]', 'MONEY'),0),
			am_valor=ISNULL(C.Cargo.value('am_valor[1]', 'MONEY'),0),
			id_carg = ISNULL(
				CD.id,
				ISNULL(
					(SELECT TOP 1 id FROM dbo.CargosDesc WHERE RTRIM(LTRIM(cd_codigo)) = RTRIM(LTRIM(C.Cargo.value('cd_codigo[1]', 'VARCHAR(20)'))) OR RTRIM(LTRIM(ds_nombre)) = RTRIM(LTRIM(C.Cargo.value('ds_nombre[1]', 'VARCHAR(100)')))),
					ISNULL(
						(SELECT TOP 1 id FROM dbo.CargosDesc WHERE cd_codigo = 'TAR'),
						CASE WHEN CD.id IS NOT NULL THEN CD.id ELSE 1 END
					)
				)
			),
			id_imp=IR.id, 
			bl_iva=ISNULL(C.Cargo.value('bl_iva[1]', 'BIT'), 0),
			in_orden=ISNULL(C.Cargo.value('in_orden[1]', 'INT'),0)
		FROM @xmlData.nodes('/Facturaciones/Facturacion/Item/CargosImpuestos') C(Cargo)
		LEFT JOIN dbo.CargosDesc CD WITH (NOLOCK) ON CD.cd_codigo=C.Cargo.value('cd_codigo[1]', 'VARCHAR(20)') AND C.Cargo.value('cd_tipo[1]', 'CHAR(1)') IN ('C','D')
		LEFT JOIN dbo.ImpRet IR WITH (NOLOCK) ON IR.cd_codigo=C.Cargo.value('cd_codigo[1]', 'VARCHAR(20)') AND C.Cargo.value('cd_tipo[1]', 'CHAR(1)') IN ('I','R'); 

		DELETE FROM #FormasPagos;
		INSERT INTO #FormasPagos (
			id_facturacion, id_item, in_tipoitem, id_formaspago, cd_codigo, ds_nombre, id_tarjetascredito, cd_tipotarjeta, ds_numerotarjeta, ds_vouchertarjeta, ds_expiraciontarjeta, ds_autorizaciontarjeta, in_coutas, cd_banco, ds_cheque, ds_plaza, ds_referencia, ds_Poliza, ds_PolizaAnexo, am_valor
		)
		SELECT 
			id_facturacion=ISNULL(F.Pago.value('id_factura[1]', 'INT'),0),
			id_item=ISNULL(F.Pago.value('id_item[1]', 'INT'),0),
			in_tipoitem=ISNULL(F.Pago.value('in_tipoitem[1]', 'INT'),0),
			id_formaspago=ISNULL(FP.id,0),
			cd_codigo=ISNULL(F.Pago.value('cd_codigo[1]', 'VARCHAR(10)'),''),
			ds_nombre=ISNULL(F.Pago.value('ds_nombre[1]', 'VARCHAR(50)'),''),
			id_tarjetascredito=ISNULL(TC.id,0),
			cd_tipotarjeta=ISNULL(F.Pago.value('cd_tipotarjeta[1]', 'VARCHAR(10)'),''),
			ds_numerotarjeta=ISNULL(F.Pago.value('ds_numerotarjeta[1]', 'VARCHAR(50)'),''),
			ds_vouchertarjeta=ISNULL(F.Pago.value('ds_vouchertarjeta[1]', 'VARCHAR(50)'),''),
			ds_expiraciontarjeta=ISNULL(F.Pago.value('ds_expiraciontarjeta[1]', 'VARCHAR(10)'),''),
			ds_autorizaciontarjeta=ISNULL(F.Pago.value('ds_autorizaciontarjeta[1]', 'VARCHAR(50)'),''),
			in_cuotas=ISNULL(F.Pago.value('in_cuotas[1]', 'INT'),0),
			cd_banco=ISNULL(F.Pago.value('cd_banco[1]', 'VARCHAR(50)'),''),
			ds_cheque=ISNULL(F.Pago.value('ds_cheque[1]', 'VARCHAR(50)'),''),
			ds_plaza=ISNULL(F.Pago.value('ds_plaza[1]', 'VARCHAR(50)'),''),
			ds_referencia=ISNULL(F.Pago.value('ds_referencia[1]', 'VARCHAR(50)'),''),
			ds_Poliza=ISNULL(F.Pago.value('ds_Poliza[1]', 'VARCHAR(50)'),''),
			ds_PolizaAnexo=ISNULL(F.Pago.value('ds_PolizaAnexo[1]', 'VARCHAR(50)'),''),
			am_valor=ISNULL(F.Pago.value('am_valor[1]', 'MONEY'),0)
		FROM @xmlData.nodes('/Facturaciones/Facturacion/Item/Formaspago') F(Pago)
		LEFT JOIN dbo.FormasPago FP WITH (NOLOCK) ON FP.cd_codigo = F.Pago.value('cd_codigo[1]', 'VARCHAR(10)')
		LEFT JOIN dbo.TarjetasCredito TC WITH (NOLOCK) ON TC.cd_codigo = F.Pago.value('cd_tipotarjeta[1]', 'VARCHAR(10)');

		DELETE FROM #VariablesAdicionales;
		INSERT INTO #VariablesAdicionales (
			id_facturacion, id_item, in_tipoitem, ds_maestro, ds_VariableAdicional, ds_valor, cd_codigo
		)
		SELECT 
			id_facturacion=ISNULL(NULLIF(V.Var.value('id_factura[1]', 'INT'),0), ISNULL(NULLIF(V.Var.value('../id_factura[1]', 'INT'),0), ISNULL(V.Var.value('../../id_factura[1]', 'INT'),0))),
			id_item=ISNULL(V.Var.value('id_item[1]', 'INT'),0),
			in_tipoitem=ISNULL(V.Var.value('in_tipoitem[1]', 'INT'),0),
			ds_maestro=ISNULL(V.Var.value('ds_maestro[1]', 'VARCHAR(25)'),''),
			ds_VariableAdicional=ISNULL(V.Var.value('ds_VariableAdicional[1]', 'VARCHAR(25)'),''),
			ds_valor=ISNULL(V.Var.value('ds_valor[1]', 'VARCHAR(500)'),''),
			cd_codigo=ISNULL(V.Var.value('cd_codigo[1]', 'VARCHAR(25)'),'')
		FROM @xmlData.nodes('/Facturaciones/Facturacion/Item/Variables') V(Var);

		DELETE FROM #TmpTiposFacturacionHoteles;
		INSERT INTO #TmpTiposFacturacionHoteles (
			id_facturacion, id_item, in_tipoitem, cd_TiposFacturacionHoteles, ds_TiposFacturacionHoteles, Id_TiposFacturacionHoteles, in_cantidad, am_valor, am_contado, am_credito, cd_cargosdesc, ds_cargonm, id_cargosdesc
		)
		SELECT 
			id_facturacion = ISNULL(H.Htl.value('id_factura[1]', 'INT'), 0),
			id_item = ISNULL(H.Htl.value('id_item[1]', 'INT'), 0),
			in_tipoitem = ISNULL(H.Htl.value('in_tipoitem[1]', 'INT'), 0),
			cd_TiposFacturacionHoteles = ISNULL(H.Htl.value('cd_tiposfacturacionhoteles[1]', 'VARCHAR(25)'), 'NCH'),
			ds_TiposFacturacionHoteles = ISNULL(H.Htl.value('ds_tiposfacturacionhoteles[1]', 'VARCHAR(100)'), 'Noches'),
			Id_TiposFacturacionHoteles = ISNULL(TF.id, 5),
			in_cantidad = ISNULL(H.Htl.value('in_cantidad[1]', 'INT'), 1),
			am_valor = ISNULL(H.Htl.value('am_valor[1]', 'MONEY'), 0),
			am_contado = ISNULL(H.Htl.value('am_contado[1]', 'MONEY'), 0),
			am_credito = ISNULL(H.Htl.value('am_credito[1]', 'MONEY'), 0),
			cd_cargosdesc = ISNULL(H.Htl.value('cd_cargosdesc[1]', 'VARCHAR(25)'), 'TAR'),
			ds_cargonm = ISNULL(CD.ds_nombre, ISNULL(H.Htl.value('ds_cargonm[1]', 'VARCHAR(100)'), 'Tarifa')),
			id_cargosdesc = ISNULL(CD.id, 1)
		FROM @xmlData.nodes('/Facturaciones/Facturacion/Item/TiposFacturacionHoteles') H(Htl)
		LEFT JOIN dbo.TiposFacturacionHoteles TF WITH (NOLOCK) ON TF.cd_codigo = ISNULL(H.Htl.value('cd_tiposfacturacionhoteles[1]', 'VARCHAR(25)'), 'NCH')
		LEFT JOIN dbo.CargosDesc CD WITH (NOLOCK) ON CD.cd_codigo = ISNULL(H.Htl.value('cd_cargosdesc[1]', 'VARCHAR(25)'), 'TAR');
	
	
	--While 1 = 1
	--Begin
		SET @Fecha = GETDATE();
		IF OBJECT_ID('dbo.Parametr', 'U') IS NOT NULL
		BEGIN
			SELECT TOP 1 @FechaCont = REPLACE(VALOPAR, '/', '') FROM dbo.Parametr WHERE PARAMETRO = 'FECHACT';
		END
		IF @FechaCont IS NULL SET @FechaCont = GETDATE();
		

			-- Cursor over unique ReservaFactura in this query result
			DECLARE curInvoices CURSOR LOCAL FOR
			SELECT DISTINCT id_factura, cd_fuente, cd_serie, cd_consecutivo
			FROM #Facturacion;

			OPEN curInvoices;
			FETCH NEXT FROM curInvoices INTO @id_facturacion, @cd_fuente, @cd_serie, @cd_consecutivo;

			WHILE @@FETCH_STATUS = 0
			BEGIN
			
				DELETE FROM #TmpFacturaCargos;
				DELETE FROM #TmpFacturaFormasPago;

				SET IDENTITY_INSERT #TmpFacturaItems ON;
				

				INSERT INTO #TmpFacturaCargos (id_item, cd_codigo, ds_nombre, cd_tipo, am_porcentaje, am_valor, am_contado, am_credito, id_carg, id_imp, bl_iva, in_orden)
				SELECT id_item, cd_codigo, ds_nombre, cd_tipo, am_porcentaje, am_valor, am_contado, am_credito, id_carg, id_imp, bl_iva, in_orden
				FROM #CargosImpuestos
				WHERE id_facturacion = @id_facturacion;

				INSERT INTO #TmpFacturaFormasPago (id_item, id_formaspago, cd_codigo, ds_nombre, id_tarjetascredito, cd_tipotarjeta, ds_numerotarjeta, ds_vouchertarjeta, ds_expiraciontarjeta, ds_autorizaciontarjeta, in_cuotas, cd_banco, ds_cheque, ds_plaza, ds_referencia, ds_Poliza, ds_PolizaAnexo, am_valor)
				SELECT id_item, id_formaspago, cd_codigo, ds_nombre, id_tarjetascredito, cd_tipotarjeta, ds_numerotarjeta, ds_vouchertarjeta, ds_expiraciontarjeta, ds_autorizaciontarjeta, in_coutas, cd_banco, ds_cheque, ds_plaza, ds_referencia, ds_Poliza, ds_PolizaAnexo, am_valor
				FROM #FormasPagos
				WHERE id_facturacion = @id_facturacion;

				-- Fetch header details from the specific invoice record

				SELECT TOP 1
					@id_item = id_item,
					@in_tipoitem = in_tipoitem, 
					@ds_cliid = ds_cliid,
					@cd_cliente = cd_cliente,
					@ds_cliname = ds_cliname,
					@ds_clidir = ds_clidir,
					@ds_clicity = ds_clicity,
					@ds_clitel = ds_clitel,
					@ds_ClienteEmail = ds_ClienteEmail,
					@ds_moneda = ds_moneda,
					@cd_vendedor = cd_vendedor,
					@cd_tiqueteador = cd_tiqueteador,
					@am_TasaCambio = am_TasaCambio,
					@cd_tipoventa = cd_tipoventa,
					@cd_licitacion = cd_licitacion,
					@ds_descripcion = ds_descripcion,
					@ds_Observaciones = ds_Observaciones,
					@ds_archivo = ds_archivo,
					@id_reserva = id,
					@cd_reserva = ReservaFactura,
					@cd_sucursal = cd_sucursal,
					@cd_implante = cd_implante,
					@FechaCont = ds_fecha
				FROM #Facturacion
				WHERE id_factura = @id_facturacion;

				-- Enriquecimiento obligatorio desde el maestro CLIENTES de Zeus ERP
				DECLARE @z_dir VARCHAR(250), @z_ciudad VARCHAR(50), @z_tel VARCHAR(50), @z_email VARCHAR(100), @z_vendedor VARCHAR(10), @z_razoncial VARCHAR(250);
				SELECT TOP 1 
					@z_razoncial = RTRIM(LTRIM(RAZONCIAL)),
					@z_dir = RTRIM(LTRIM(DIRECCION)), 
					@z_ciudad = RTRIM(LTRIM(CIUDAD)), 
					@z_tel = RTRIM(LTRIM(TELEFONO)), 
					@z_email = RTRIM(LTRIM(EMAIL)), 
					@z_vendedor = RTRIM(LTRIM(IDVENDE)) 
				FROM dbo.CLIENTES WITH (NOLOCK)
				WHERE RTRIM(LTRIM(IDCLIENTE)) = RTRIM(LTRIM(@cd_cliente))
				   OR RTRIM(LTRIM(IDCLIENTE)) = RTRIM(LTRIM(@ds_cliid))
				   OR RTRIM(LTRIM(IDTERCERO)) = RTRIM(LTRIM(@cd_cliente))
				   OR RTRIM(LTRIM(IDTERCERO)) = RTRIM(LTRIM(@ds_cliid))
				ORDER BY
				   CASE WHEN RTRIM(LTRIM(IDCLIENTE)) = RTRIM(LTRIM(@cd_cliente)) THEN 0 ELSE 1 END,
				   IDCLIENTE ASC;

				IF @z_dir IS NOT NULL AND @z_dir <> '' SET @ds_clidir = @z_dir;
				IF @z_ciudad IS NOT NULL AND @z_ciudad <> '' SET @ds_clicity = @z_ciudad;
				IF @z_tel IS NOT NULL AND @z_tel <> '' SET @ds_clitel = @z_tel;
				IF @z_email IS NOT NULL AND @z_email <> '' SET @ds_ClienteEmail = @z_email;
				IF @z_razoncial IS NOT NULL AND @z_razoncial <> '' SET @ds_cliname = @z_razoncial;

				-- Regla obligatoria de Vendedor: 1. Si Korex asignó vendedor válido en MAEVENDE, respetarlo -> 2. Si no tiene vendedor en Korex, tomar SIEMPRE el vendedor asignado al Cliente en Zeus (dbo.CLIENTES.IDVENDE) -> 3. Fallback seguro MAEVENDE
				SET @cd_vendedor = RTRIM(LTRIM(ISNULL(@cd_vendedor, '')));
				IF @cd_vendedor = '' OR NOT EXISTS (SELECT 1 FROM dbo.MAEVENDE WITH (NOLOCK) WHERE RTRIM(LTRIM(IDVENDE)) = @cd_vendedor)
				BEGIN
					IF @z_vendedor IS NOT NULL AND @z_vendedor <> '' AND EXISTS (SELECT 1 FROM dbo.MAEVENDE WITH (NOLOCK) WHERE RTRIM(LTRIM(IDVENDE)) = @z_vendedor)
						SET @cd_vendedor = SUBSTRING(@z_vendedor, 1, 3);
					ELSE
					BEGIN
						SELECT TOP 1 @cd_vendedor = SUBSTRING(RTRIM(LTRIM(IDVENDE)), 1, 3) FROM dbo.MAEVENDE WITH (NOLOCK) WHERE RTRIM(LTRIM(IDVENDE)) = '000';
						IF @cd_vendedor IS NULL OR RTRIM(LTRIM(@cd_vendedor)) = ''
							SELECT TOP 1 @cd_vendedor = SUBSTRING(RTRIM(LTRIM(IDVENDE)), 1, 3) FROM dbo.MAEVENDE WITH (NOLOCK) WHERE Deshabilitado = 0 ORDER BY IDVENDE ASC;
						IF @cd_vendedor IS NULL OR RTRIM(LTRIM(@cd_vendedor)) = ''
							SELECT TOP 1 @cd_vendedor = SUBSTRING(RTRIM(LTRIM(IDVENDE)), 1, 3) FROM dbo.MAEVENDE WITH (NOLOCK) WHERE IDVENDE IS NOT NULL ORDER BY IDVENDE ASC;
					END
				END;

				-- Resolve IDs for headers (Sucursales e Implantes con búsqueda multi-criterio)
				SET @id_sucursal = NULL;
				IF ISNULL(@cd_sucursal,'') <> ''
				BEGIN
					-- 1. Por cd_codigo exacto
					SELECT TOP 1 @id_sucursal = id FROM dbo.Sucursales WITH (NOLOCK) WHERE LTRIM(RTRIM(cd_codigo)) = LTRIM(RTRIM(@cd_sucursal));
					-- 2. Por cd_alterno
					IF @id_sucursal IS NULL
						SELECT TOP 1 @id_sucursal = id FROM dbo.Sucursales WITH (NOLOCK) WHERE LTRIM(RTRIM(cd_alterno)) = LTRIM(RTRIM(@cd_sucursal));
					-- 3. Por ID numérico
					IF @id_sucursal IS NULL AND TRY_CAST(@cd_sucursal AS INT) IS NOT NULL
						SELECT TOP 1 @id_sucursal = id FROM dbo.Sucursales WITH (NOLOCK) WHERE id = TRY_CAST(@cd_sucursal AS INT);
					-- 4. Por coincidencia en ds_nombre
					IF @id_sucursal IS NULL
						SELECT TOP 1 @id_sucursal = id FROM dbo.Sucursales WITH (NOLOCK) WHERE LTRIM(RTRIM(ds_nombre)) LIKE '%' + LTRIM(RTRIM(@cd_sucursal)) + '%';
				END
				IF @id_sucursal IS NULL SELECT TOP 1 @id_sucursal = id FROM dbo.Sucursales WITH (NOLOCK) ORDER BY id;

				SET @id_implante = NULL;
				IF ISNULL(@cd_implante,'') <> ''
				BEGIN
					-- 1. Por cd_codigo dentro de la sucursal
					SELECT TOP 1 @id_implante = id FROM dbo.Implantes WITH (NOLOCK) WHERE LTRIM(RTRIM(cd_codigo)) = LTRIM(RTRIM(@cd_implante)) AND id_sucursal = @id_sucursal;
					-- 2. Por cd_alterno dentro de la sucursal
					IF @id_implante IS NULL
						SELECT TOP 1 @id_implante = id FROM dbo.Implantes WITH (NOLOCK) WHERE LTRIM(RTRIM(cd_alterno)) = LTRIM(RTRIM(@cd_implante)) AND id_sucursal = @id_sucursal;
					-- 3. Por cd_codigo general
					IF @id_implante IS NULL
						SELECT TOP 1 @id_implante = id FROM dbo.Implantes WITH (NOLOCK) WHERE LTRIM(RTRIM(cd_codigo)) = LTRIM(RTRIM(@cd_implante));
					-- 4. Por cd_alterno general
					IF @id_implante IS NULL
						SELECT TOP 1 @id_implante = id FROM dbo.Implantes WITH (NOLOCK) WHERE LTRIM(RTRIM(cd_alterno)) = LTRIM(RTRIM(@cd_implante));
					-- 5. Por ID numérico
					IF @id_implante IS NULL AND TRY_CAST(@cd_implante AS INT) IS NOT NULL
						SELECT TOP 1 @id_implante = id FROM dbo.Implantes WITH (NOLOCK) WHERE id = TRY_CAST(@cd_implante AS INT);
					-- 6. Por coincidencia en ds_nombre
					IF @id_implante IS NULL
						SELECT TOP 1 @id_implante = id FROM dbo.Implantes WITH (NOLOCK) WHERE LTRIM(RTRIM(ds_nombre)) LIKE '%' + LTRIM(RTRIM(@cd_implante)) + '%';
				END
				SELECT TOP 1 @id_monedas_iata = id FROM dbo.Monedas_IATA WITH (NOLOCK) WHERE cd_codigo = @ds_moneda;
				IF @id_monedas_iata IS NULL SELECT TOP 1 @id_monedas_iata = id FROM dbo.Monedas_IATA WITH (NOLOCK) ORDER BY id;

				SELECT TOP 1 @id_tiqueteador = id FROM dbo.Tiqueteadores WITH (NOLOCK) WHERE cd_codigo = @cd_tiqueteador;
				IF @id_tiqueteador IS NULL SELECT TOP 1 @id_tiqueteador = id FROM dbo.Tiqueteadores WITH (NOLOCK) ORDER BY id;
				IF @id_tiqueteador IS NULL SET @id_tiqueteador = 2;

				SELECT TOP 1 @id_tipoventa = id_tipoventa FROM dbo.Tiqueteadores WITH (NOLOCK) WHERE id = @id_tiqueteador;
				SELECT TOP 1 @cd_bu = cd_bu FROM dbo.Implantes WITH (NOLOCK) WHERE id = @id_implante;
				IF ISNULL(@cd_bu,'')='' SELECT TOP 1 @cd_bu = cd_bu FROM dbo.Sucursales WITH (NOLOCK) WHERE id = @id_sucursal;
				IF @id_tipoventa IS NULL SET @id_tipoventa = 1;

				SELECT TOP 1 @am_tcambiousd = am_tasa_cambio FROM dbo.Monedas_IATA WITH (NOLOCK) WHERE cd_codigo = 'USD';
				IF @am_tcambiousd IS NULL SET @am_tcambiousd = 1.0;

				SELECT @ValorFactura = SUM(
					CASE 
						WHEN tipo_item = 'Aire' THEN (am_tarifa + am_iva + am_tua + am_comb + am_vat)
						ELSE am_tarifa + am_iva + am_vat
					END
				)
				FROM #TmpFacturaItems
				WHERE id_factura = @id_facturacion;

				IF @ValorFactura IS NULL OR @ValorFactura = 0
				BEGIN
					SELECT @ValorFactura = SUM(am_valor)
					FROM #TmpFacturaCargos;
				END;
				IF @ValorFactura IS NULL SET @ValorFactura = 0;

				UPDATE #Facturacion
				SET cd_Consecutivo_variablesadicionales = LEFT(REPLACE(CONVERT(VARCHAR(36), NEWID()), '-', ''), 8)
				WHERE tipo IN ('SRV','Hotel','Auto') AND cd_Consecutivo_variablesadicionales IS NULL AND id_factura = @id_facturacion;

				-- Build dynamic SQL @SqlStmt
				SET @SqlStmt = '';
				SET @ItemIndex = 1;	
					

				-- Generar cd_Consecutivo_variablesadicionales aleatorio para los servicios padres (8 caracteres para concordar con Fac_Servicios)
				UPDATE #TmpFacturaItems
				SET cd_Consecutivo_variablesadicionales = LEFT(REPLACE(CONVERT(VARCHAR(36), NEWID()), '-', ''), 8)
				WHERE tipo_item IN ('SRV','Hotel','Auto') AND (cd_Consecutivo_variablesadicionales IS NULL OR cd_Consecutivo_variablesadicionales = '') AND id_factura = @id_facturacion;
				 
				UPDATE C
				SET C.am_valor = ROUND(p.am_valor * (C.am_porcentaje/ 100.0), @NumDecimales),
					C.am_contado = ROUND(p.am_contado * (C.am_porcentaje / 100.0), @NumDecimales),
					C.am_Credito = ROUND(p.am_Credito * (C.am_porcentaje / 100.0), @NumDecimales)
				FROM #TmpFacturaCargos C
				INNER JOIN #TmpFacturaCargos P ON P.id_cargo_temp <> C.id_cargo_temp AND P.id_item = C.id_item AND p.id_carg = C.id_carg AND ISNULL(P.am_valor,0)<>0 AND P.cd_tipo = 'C'
				INNER JOIN #TmpFacturaItems FI ON FI.id_item = C.id_item
				inner join dbo.ConceptoFacturacion CF ON CF.id = FI.id_conceptofacturacion
				WHERE ISNULL(C.am_valor,0)=0 AND ISNULL(C.am_porcentaje,0)<>0 AND C.cd_tipo IN ('I') AND (@CalcularAutoValoresItemFac = 'S' OR CF.bl_CalculoAutoValoresFacturacion=1)	
					  AND CF.id NOT IN(1,2);

				UPDATE FP
				SET FP.am_valor=ISNULL((SELECT SUM(C.am_valor) FROM #TmpFacturaCargos C WHERE C.id_item = FP.id_item AND ISNULL(C.am_valor,0)<>0),FP.am_valor) 
				FROM #TmpFacturaFormasPago FP
				INNER JOIN #TmpFacturaItems FI ON FI.id_item = FP.id_item
				INNER JOIN dbo.ConceptoFacturacion CF ON CF.id = FI.id_conceptofacturacion
				WHERE (@CalcularAutoValoresItemFac = 'S' OR CF.bl_CalculoAutoValoresFacturacion=1)
					  AND CF.id NOT IN(1,2)
					  AND ISNULL(FP.am_valor, 0) = 0
					  AND (SELECT COUNT(*) FROM #TmpFacturaFormasPago WHERE id_item = FP.id_item) = 1;	
								
				-- Reconstruct dynamic @SqlStmt from tables
				SET @SqlStmt = '';
				SET @ItemIndex = 1;

				DECLARE @gen_id_item INT, @gen_tipo_item VARCHAR(10), @gen_cd_tiquete VARCHAR(50), @gen_ds_descrip VARCHAR(500), @gen_in_nacionalidad INT, @gen_cd_cencosto VARCHAR(50), @gen_cd_auxiliar VARCHAR(50), @gen_cd_item VARCHAR(50), @gen_am_tarifa MONEY, @gen_am_iva MONEY, @gen_am_tua MONEY, @gen_am_comb MONEY, @gen_am_vat MONEY, @gen_am_Comision MONEY, @gen_ds_paxname VARCHAR(30), @gen_ds_paxape VARCHAR(30), @gen_ds_paxprefix CHAR(3), @gen_cd_tourcode VARCHAR(25), @gen_NumTktConj INT, @gen_cd_TipoTiquete CHAR(3), @gen_id_air INT, @gen_ds_itinerario VARCHAR(250), @gen_ds_itinerarioaerolinea VARCHAR(128), @gen_ds_clases VARCHAR(61), @gen_ds_Observaciones VARCHAR(8000), @gen_am_highfare MONEY, @gen_am_lowfare MONEY, @gen_ds_solicita VARCHAR(200), @gen_ds_lapsoviaje VARCHAR(50), @gen_cd_tktrevisado VARCHAR(14), @gen_cd_PasaportePax VARCHAR(25), @gen_cd_pax_CC VARCHAR(20), @gen_am_PorFacParcial MONEY, @gen_in_cantpax INT, @gen_Id_Precompra INT, @gen_id_FormasPago INT, @gen_id_TarjetasCredito INT, @gen_id_sucursal INT, @gen_id_implante INT, @gen_bl_ahorro BIT, @gen_cd_TipoTiqueteGDS VARCHAR(3), @gen_id_TiposDocumento INT, @gen_id_entdist INT, @gen_id_entvend INT, @gen_cd_destino VARCHAR(3), @gen_dt_fechaexped SMALLDATETIME, @gen_id_tiqueteadores INT, @gen_id_gds INT, @gen_iden_gds INT, @gen_am_comisionPNR MONEY, @gen_ds_records VARCHAR(62), @gen_bl_NoCalcComision BIT, @gen_bl_NoCalcIvaComision BIT, @gen_am_basecomisionable MONEY, @gen_am_porcomision MONEY, @gen_id_tiposconceptfac INT, @gen_id_conceptofacturacion INT, @gen_id_tiposservicio INT,@gen_ds_tiposservicio VARCHAR(50), @gen_cd_proveedores VARCHAR(25), @gen_ds_servicio VARCHAR(250), @gen_am_valorprov MONEY, @gen_id_monedaprov INT, @gen_dt_llegada SMALLDATETIME, @gen_dt_salida SMALLDATETIME, @gen_am_pordescuento NUMERIC(8,4), @gen_Fecha_Salida SMALLDATETIME, @gen_Fecha_Llegada SMALLDATETIME, @gen_cd_facturaproveedor VARCHAR(25), @gen_dt_fechavencimientoproveedor SMALLDATETIME, @gen_am_basedescuento MONEY, @gen_cd_Consecutivo_depende VARCHAR(50), @gen_cd_Consecutivo_variablesadicionales VARCHAR(50), @gen_id_referencia_origen INT, @gen_id_tipoproveedor INT, @gen_cd_tipoproveedor VARCHAR(50), @gen_ds_tipoproveedor VARCHAR(250);


				DECLARE curGenItems CURSOR LOCAL FAST_FORWARD FOR
				SELECT 
					id_item, tipo_item, cd_tiquete, ds_descrip, in_nacionalidad, cd_cencosto, cd_auxiliar, cd_item, am_tarifa, am_iva, am_tua, am_comb, am_vat, am_Comision,
					ds_paxname, ds_paxape, ds_paxprefix, cd_tourcode, NumTktConj, cd_TipoTiquete, id_air, ds_itinerario, ds_itinerarioaerolinea, ds_clases, ds_Observaciones,
					am_highfare, am_lowfare, ds_solicita, ds_lapsoviaje, cd_tktrevisado, cd_PasaportePax, cd_pax_CC, am_PorFacParcial, in_cantpax, Id_Precompra,
					id_FormasPago, id_TarjetasCredito, id_sucursal, id_implante, bl_ahorro, cd_TipoTiqueteGDS, id_TiposDocumento, id_entdist, id_entvend,
					cd_destino, dt_fechaexped, id_tiqueteadores, id_gds, iden_gds, am_comisionPNR, ds_records, bl_NoCalcComision, bl_NoCalcIvaComision,
					am_basecomisionable, am_porcomision, id_tiposconceptfac, id_conceptofacturacion, id_tiposservicio, cd_proveedores, ds_servicio,
					am_valorprov, id_monedaprov, dt_llegada, dt_salida, am_pordescuento, Fecha_Salida, Fecha_Llegada, cd_facturaproveedor, dt_fechavencimientoproveedor, am_basedescuento, cd_Consecutivo_depende, cd_Consecutivo_variablesadicionales, id_referencia_origen, id_tipoproveedor, cd_tipoproveedor, ds_tipoproveedor
				FROM #TmpFacturaItems
				WHERE id_factura=@id_facturacion
				ORDER BY id_item;

				IF OBJECT_ID('tempdb..#TmpVariablesObtenidas') IS NOT NULL DROP TABLE #TmpVariablesObtenidas;
				CREATE TABLE #TmpVariablesObtenidas (
					Iden_Variable INT,
					Nombre VARCHAR(100) COLLATE DATABASE_DEFAULT,
					ValorObtenido VARCHAR(MAX) COLLATE DATABASE_DEFAULT,
					Id_Reserva INT,
					IDEN_Maestro INT,
					cd_Maestro VARCHAR(50) COLLATE DATABASE_DEFAULT
				);

				OPEN curGenItems;
				FETCH NEXT FROM curGenItems INTO 
					@gen_id_item, @gen_tipo_item, @gen_cd_tiquete, @gen_ds_descrip, @gen_in_nacionalidad, @gen_cd_cencosto, @gen_cd_auxiliar, @gen_cd_item, @gen_am_tarifa, @gen_am_iva, @gen_am_tua, @gen_am_comb, @gen_am_vat, @gen_am_Comision,
					@gen_ds_paxname, @gen_ds_paxape, @gen_ds_paxprefix, @gen_cd_tourcode, @gen_NumTktConj, @gen_cd_TipoTiquete, @gen_id_air, @gen_ds_itinerario, @gen_ds_itinerarioaerolinea, @gen_ds_clases, @gen_ds_Observaciones,
					@gen_am_highfare, @gen_am_lowfare, @gen_ds_solicita, @gen_ds_lapsoviaje, @gen_cd_tktrevisado, @gen_cd_PasaportePax, @gen_cd_pax_CC, @gen_am_PorFacParcial, @gen_in_cantpax, @gen_Id_Precompra,
					@gen_id_FormasPago, @gen_id_TarjetasCredito, @gen_id_sucursal, @gen_id_implante, @gen_bl_ahorro, @gen_cd_TipoTiqueteGDS, @gen_id_TiposDocumento, @gen_id_entdist, @gen_id_entvend,
					@gen_cd_destino, @gen_dt_fechaexped, @gen_id_tiqueteadores, @gen_id_gds, @gen_iden_gds, @gen_am_comisionPNR, @gen_ds_records, @gen_bl_NoCalcComision, @gen_bl_NoCalcIvaComision,
					@gen_am_basecomisionable, @gen_am_porcomision, @gen_id_tiposconceptfac, @gen_id_conceptofacturacion, @gen_id_tiposservicio, @gen_cd_proveedores, @gen_ds_servicio,
					@gen_am_valorprov, @gen_id_monedaprov, @gen_dt_llegada, @gen_dt_salida, @gen_am_pordescuento, @gen_Fecha_Salida, @gen_Fecha_Llegada, @gen_cd_facturaproveedor, @gen_dt_fechavencimientoproveedor, @gen_am_basedescuento, @gen_cd_Consecutivo_depende, @gen_cd_Consecutivo_variablesadicionales, @gen_id_referencia_origen, @gen_id_tipoproveedor, @gen_cd_tipoproveedor, @gen_ds_tipoproveedor;
			
				WHILE @@FETCH_STATUS = 0
				BEGIN 
					IF @gen_tipo_item IN ('Aire')
					BEGIN

						-- Build cargos / impuestos SQL
						SET @TktSqlStmt = '';
						
						-- Variables Adicionales para Tiquetes (desde #VariablesAdicionales enviadas en XML)
						DECLARE @var_Iden_Variable INT, @var_IDEN_Maestro INT, @var_ValorObtenido VARCHAR(MAX), @var_TipoDato VARCHAR(20);
						DECLARE curVarsTkt CURSOR LOCAL FAST_FORWARD FOR
						SELECT 
							ISNULL(vd.IDEN, 0) AS Iden_Variable,
							ISNULL(vdm.IDEN, 35) AS IDEN_Maestro,
							va.ds_valor AS ValorObtenido,
							ISNULL(vd.TipoDato, 'Varchar') AS TipoDato
						FROM #VariablesAdicionales va
						LEFT JOIN dbo.VariableDefinicion vd WITH (NOLOCK) ON (
							vd.Nombre = va.ds_VariableAdicional
							OR vd.Nombre = va.cd_codigo
							OR vd.Descripcion = va.ds_VariableAdicional
							OR vd.Presentacion = '[' + va.ds_VariableAdicional + ']'
							OR vd.Presentacion = '[' + va.cd_codigo + ']'
							OR UPPER(RTRIM(LTRIM(vd.Nombre))) = UPPER(RTRIM(LTRIM(va.ds_VariableAdicional)))
							OR UPPER(RTRIM(LTRIM(vd.Nombre))) = UPPER(RTRIM(LTRIM(va.cd_codigo)))
							OR UPPER(RTRIM(LTRIM(vd.Descripcion))) = UPPER(RTRIM(LTRIM(va.ds_VariableAdicional)))
							OR UPPER(RTRIM(LTRIM(vd.Presentacion))) = '[' + UPPER(RTRIM(LTRIM(va.ds_VariableAdicional))) + ']'
							OR UPPER(RTRIM(LTRIM(vd.Presentacion))) = '[' + UPPER(RTRIM(LTRIM(va.cd_codigo))) + ']'
						)
						LEFT JOIN dbo.VariableDefinicionMaestro vdm WITH (NOLOCK) ON vdm.Codigo = 'Tiquetes'
						WHERE (va.id_item = @gen_id_item OR (va.id_facturacion = @id_facturacion AND (va.id_item IS NULL OR va.id_item = 0)))
						  AND ISNULL(va.ds_valor, '') <> '';

						OPEN curVarsTkt;
						FETCH NEXT FROM curVarsTkt INTO @var_Iden_Variable, @var_IDEN_Maestro, @var_ValorObtenido, @var_TipoDato;
						WHILE @@FETCH_STATUS = 0
						BEGIN
							IF @var_Iden_Variable > 0
							BEGIN
								SET @TktSqlStmt = @TktSqlStmt + CHAR(13) + CHAR(10) + ' IF NOT EXISTS (SELECT 1 FROM dbo.VariableMaestro WHERE IDEN_Maestro = ' + CAST(@var_IDEN_Maestro AS VARCHAR) + ' AND IDEN_Variable = ' + CAST(@var_Iden_Variable AS VARCHAR) + ') INSERT INTO dbo.VariableMaestro (IDEN_Maestro, IDEN_Variable, Formula, OrdenEvaluacion) VALUES (' + CAST(@var_IDEN_Maestro AS VARCHAR) + ', ' + CAST(@var_Iden_Variable AS VARCHAR) + ', '''', 0);' + CHAR(13) + CHAR(10) +
									' IF NOT EXISTS (SELECT 1 FROM dbo.VariableDatosMaestro WHERE IDEN_Maestro = ' + CAST(@var_IDEN_Maestro AS VARCHAR) + ' AND IDEN_Variable = ' + CAST(@var_Iden_Variable AS VARCHAR) + ' AND CodigoMaestro = ''' + REPLACE(@gen_cd_tiquete, '''', '''''') + ''')' +
									' INSERT INTO dbo.VariableDatosMaestro (IDEN_Maestro, IDEN_Variable, CodigoMaestro, ValorNumerico, ValorFecha, ValorVarchar) VALUES (' + 
									CAST(@var_IDEN_Maestro AS VARCHAR) + ', ' + 
									CAST(@var_Iden_Variable AS VARCHAR) + ', ''' + 
									REPLACE(@gen_cd_tiquete, '''', '''''') + ''', ' +
									CASE WHEN @var_TipoDato IN ('Numeric', 'Integer') AND ISNUMERIC(@var_ValorObtenido) = 1 THEN REPLACE(@var_ValorObtenido, ',', '.') ELSE 'NULL' END + ', ' +
									CASE WHEN @var_TipoDato = 'Date' AND ISDATE(@var_ValorObtenido) = 1 THEN '''' + REPLACE(@var_ValorObtenido, '''', '''''') + '''' ELSE 'NULL' END + ', ''' +
									REPLACE(@var_ValorObtenido, '''', '''''') + ''');';
							END;
							FETCH NEXT FROM curVarsTkt INTO @var_Iden_Variable, @var_IDEN_Maestro, @var_ValorObtenido, @var_TipoDato;
						END;
						CLOSE curVarsTkt;
						DEALLOCATE curVarsTkt;
						
						DECLARE @c_codigo VARCHAR(20), @ds_nombre VARCHAR(100), @cd_tipo CHAR(1), @am_porcentaje NUMERIC(8,4), @am_valor MONEY, @am_contado MONEY, @am_credito MONEY, @id_carg INT, @id_imp INT;
						
						DECLARE @TktImpuestosSqlStmt VARCHAR(MAX) = '';
						
						DECLARE curItemCargos CURSOR LOCAL FAST_FORWARD FOR
						SELECT cd_codigo, ds_nombre, cd_tipo, am_porcentaje, am_valor, am_contado, am_credito, id_carg, id_imp
						FROM #TmpFacturaCargos
						WHERE id_item = @gen_id_item AND cd_tipo IN ('C','D');

						OPEN curItemCargos;
						FETCH NEXT FROM curItemCargos INTO @c_codigo, @ds_nombre, @cd_tipo, @am_porcentaje, @am_valor, @am_contado, @am_credito, @id_carg, @id_imp;
						WHILE @@FETCH_STATUS = 0
						BEGIN
							DECLARE @c_codigotax VARCHAR(20), @ds_nombretax VARCHAR(100), @cd_tipotax CHAR(1), @am_porcentajetax NUMERIC(8,4), @am_valortax MONEY, @am_contadotax MONEY, @am_creditotax MONEY, @id_cargtax INT, @id_imptax INT;
							SET @TktImpuestosSqlStmt='';
							DECLARE curItemTaxes CURSOR LOCAL FAST_FORWARD FOR
							SELECT cd_codigo, ds_nombre, cd_tipo, am_porcentaje, am_valor, am_contado, am_credito, id_carg, id_imp
							FROM #TmpFacturaCargos
							WHERE id_item = @gen_id_item AND id_carg = @id_carg AND cd_tipo IN ('I','R');

							OPEN curItemTaxes;
							FETCH NEXT FROM curItemTaxes INTO @c_codigotax, @ds_nombretax, @cd_tipotax, @am_porcentajetax, @am_valortax, @am_contadotax, @am_creditotax, @id_cargtax, @id_imptax;
							WHILE @@FETCH_STATUS = 0
							BEGIN
								SET @TktImpuestosSqlStmt = @TktImpuestosSqlStmt + CHAR(13) + CHAR(10) + ' EXECUTE dbo.spza_TiqueteImpuestos_Insertar @id_tiquetecargos = @NewCargId, @id_impret = ' + CAST(ISNULL(@id_imptax, 1) AS VARCHAR) + ', @ds_impas = ''' + ISNULL(@ds_nombretax,'') + ''', @cd_impcta = '''', @am_valor = ' + CAST(ISNULL(@am_valortax,0) AS VARCHAR) + ', @am_contado = ' + CAST(ISNULL(@am_contadotax,0) AS VARCHAR) + ', @am_credito = ' + CAST(ISNULL(@am_creditotax,0) AS VARCHAR) + ', @am_porcentaje=' + CAST(ISNULL(@am_porcentajetax,0) AS VARCHAR) + ', @id_monedas_iata = @id_monedas_iata, @Tcambio = @Tcambio, @bl_contabilizar=1;' 
								FETCH NEXT FROM curItemTaxes INTO @c_codigotax, @ds_nombretax, @cd_tipotax, @am_porcentajetax, @am_valortax, @am_contadotax, @am_creditotax, @id_cargtax, @id_imptax;
							END
							CLOSE curItemTaxes;
							DEALLOCATE curItemTaxes;

							SET @TktSqlStmt = @TktSqlStmt + CHAR(13) + CHAR(10) + ' EXECUTE dbo.spza_TiqueteCargos_Insertar @id_fac_factura = @NewFacId, @id_fac_remision = @NewRmId, @id_tiquetes = @NewTktId, @id_cargosdesc = ' + CAST(ISNULL(@id_carg, 1) AS VARCHAR) + ', @ds_cargonm = ''' + ISNULL(@ds_nombre,'') + ''', @am_valor = ' + CAST(ISNULL(@am_valor,0) AS VARCHAR) + ', @am_contado = ' + CAST(ISNULL(@am_contado,0) AS VARCHAR) + ', @am_credito = ' + CAST(ISNULL(@am_credito,0) AS VARCHAR) + ', @bl_noshow = 0, @id_monedas_iata = @id_monedas_iata, @Tcambio = @Tcambio, @SqlStmt = ''' + REPLACE(ISNULL(@TktImpuestosSqlStmt,''), '''', '''''') + ''';'  
							
							FETCH NEXT FROM curItemCargos INTO @c_codigo, @ds_nombre, @cd_tipo, @am_porcentaje, @am_valor, @am_contado, @am_credito, @id_carg, @id_imp;
						END
						CLOSE curItemCargos;
						DEALLOCATE curItemCargos;
								

						-- Build Formas de Pago SQL
						DECLARE @fp_id_fp INT, @fp_id_tc INT, @fp_cd_codigo VARCHAR(10), @fp_ds_nombre VARCHAR(50), @fp_cd_tipotarjeta VARCHAR(10), @fp_ds_numerotarjeta VARCHAR(50), @fp_ds_vouchertarjeta VARCHAR(50), @fp_ds_expiraciontarjeta VARCHAR(10), @fp_ds_autorizaciontarjeta VARCHAR(50), @fp_in_cuotas INT, @fp_am_valor MONEY;
						DECLARE curItemFPs CURSOR LOCAL FAST_FORWARD FOR
						SELECT id_formaspago, id_tarjetascredito, cd_codigo, ds_nombre, cd_tipotarjeta, ds_numerotarjeta, ds_vouchertarjeta, ds_expiraciontarjeta, ds_autorizaciontarjeta, in_cuotas, am_valor
						FROM #TmpFacturaFormasPago
						WHERE id_item = @gen_id_item;

						OPEN curItemFPs;
						FETCH NEXT FROM curItemFPs INTO @fp_id_fp, @fp_id_tc, @fp_cd_codigo, @fp_ds_nombre, @fp_cd_tipotarjeta, @fp_ds_numerotarjeta, @fp_ds_vouchertarjeta, @fp_ds_expiraciontarjeta, @fp_ds_autorizaciontarjeta, @fp_in_cuotas, @fp_am_valor;
						WHILE @@FETCH_STATUS = 0
						BEGIN
							SET @TktSqlStmt = @TktSqlStmt + CHAR(13) + CHAR(10) + ' EXECUTE dbo.spza_TiqueteFormasPago_Insertar @id_fac_factura = @NewFacId, @id_fac_remision = @NewRmId, @id_Tiquetes = @NewTktId, @id_formaspago = ' + CAST(@fp_id_fp AS VARCHAR) + ', @ds_fpnm = ''' + REPLACE(@fp_ds_nombre, '''', '''''') + ''', @bl_fprepresenta = 0, @id_tarjetascredito = ' + ISNULL(CAST(@fp_id_tc AS VARCHAR), 'NULL') + ', @cd_tccode = ' + ISNULL('''' + @fp_cd_tipotarjeta + '''', 'NULL') + ', @ds_tcnumber = ' + ISNULL('''' + @fp_ds_numerotarjeta + '''', 'NULL') + ', @ds_tcvoucher = ' + ISNULL('''' + @fp_ds_vouchertarjeta + '''', 'NULL') + ', @ds_tcexp = ' + ISNULL('''' + @fp_ds_expiraciontarjeta + '''', 'NULL') + ', @cd_idbanco = NULL, @ds_cheque = NULL, @ds_plaza = NULL, @ds_referencia = NULL, @ds_poliza = NULL, @ds_polanexo = NULL, @am_valor = ' + CAST(@fp_am_valor AS VARCHAR) + ', @id_monedas_iata = @id_monedas_iata, @Tcambio = @Tcambio, @ds_tcautorizacion = ' + ISNULL('''' + @fp_ds_autorizaciontarjeta + '''', 'NULL') + ', @in_tccuotas = ' + ISNULL(CAST(@fp_in_cuotas AS VARCHAR), '0') + ';' 
							FETCH NEXT FROM curItemFPs INTO @fp_id_fp, @fp_id_tc, @fp_cd_codigo, @fp_ds_nombre, @fp_cd_tipotarjeta, @fp_ds_numerotarjeta, @fp_ds_vouchertarjeta, @fp_ds_expiraciontarjeta, @fp_ds_autorizaciontarjeta, @fp_in_cuotas, @fp_am_valor;
						END
						CLOSE curItemFPs;
						DEALLOCATE curItemFPs;

						-- Asegurar orden cronológico de fechas en itinerarios (dt_salida = salida vuelo <= dt_llegada = llegada vuelo)
						UPDATE #Itinerarios
						SET dt_salida = dt_llegada, dt_llegada = dt_salida
						WHERE id_item = @gen_id_item AND dt_salida > dt_llegada;

						-- Build Itinerarios SQL (inline query, no temp table needed)
						SET @TktItinSqlStmt = '';
						SELECT 
							@TktItinSqlStmt = @TktItinSqlStmt + + CHAR(13) + CHAR(10) + 
							'EXECUTE dbo.spza_TiqueteItinerarios_Insertar 
								@id_fac_factura = @NewFacId, 
								@id_fac_remision = @NewRmId, 
								@id_Tiquetes = @NewTktId, 
								@orden = ' + CAST(in_orden AS VARCHAR) + ', 
								@cd_origen = ''' + ISNULL(ds_origen,'') + ''', 
								@cd_destino = ''' + ISNULL(ds_destino,'') + ''', 
								@cd_clase = ''' + ISNULL(LEFT(ds_clase,1),'') + ''', 
								@fecha_salida = ''' + ISNULL(CONVERT(VARCHAR(10),dt_salida,111),'') + ''', 
								@hora_salida = ''' + ISNULL(CONVERT(VARCHAR(8),dt_salida,108),'') + ''', 
								@hora_llegada = ''' + ISNULL(CONVERT(VARCHAR(8),dt_llegada,108),'') + ''', 
								@terminal = ''' + REPLACE(ISNULL(ds_terminal,''), '''', '''''') + ''', 
								@cd_aero_siglas = ''' + ISNULL(cd_aerolinea,'') + ''', 
								@cd_farebasis = ''' + ISNULL(cd_farebasis,'') + ''', 
								@ds_NumVuelo = ''' + ISNULL(ds_numerovuelo,'') + ''', 
								@ds_TipoVuelo = ''' + ISNULL(ds_tipovuelo,'') + ''', 
								@am_valor = ' + CAST(ISNULL(am_valor, 0) AS VARCHAR) + ', 
								@bl_NoUtilizado = NULL, 
								@am_co2 = ' + CAST(ISNULL(am_co2, 0) AS VARCHAR) + '; '
						FROM #Itinerarios
						WHERE id_item = @gen_id_item
						ORDER BY in_orden;

						-- Resolver fechas de tiquete garantizando dt_fechasalida (salida vuelo) <= dt_fechallegada (retorno/llegada)
						DECLARE @tkt_fechasalida SMALLDATETIME = ISNULL(@gen_Fecha_Salida, @gen_dt_llegada);
						DECLARE @tkt_fechallegada SMALLDATETIME = ISNULL(@gen_Fecha_Llegada, @gen_dt_salida);
						IF @tkt_fechasalida IS NOT NULL AND @tkt_fechallegada IS NOT NULL AND @tkt_fechallegada < @tkt_fechasalida
						BEGIN
							DECLARE @tmp_tkt_dt SMALLDATETIME = @tkt_fechasalida;
							SET @tkt_fechasalida = @tkt_fechallegada;
							SET @tkt_fechallegada = @tmp_tkt_dt;
						END;

						SET @SqlStmt = @SqlStmt + CHAR(13) + CHAR(10) + '
						DECLARE @NewTktId_' + CAST(@ItemIndex AS VARCHAR) + ' INT;
						EXECUTE dbo.spza_Tiquete_Vender
							@cd_tiquete = ''' + ISNULL(@gen_cd_tiquete,'') + ''',
							@id_TiposDocumento = ' + ISNULL(CAST(@gen_id_TiposDocumento AS VARCHAR),'NULL') + ',
							@id_entdist = ' + ISNULL(CAST(@gen_id_entdist AS VARCHAR),'1') + ',
							@in_estado = 1,
							@in_nacionalidad = ' + ISNULL(CAST(@gen_in_nacionalidad AS VARCHAR),'1') + ',
							@id_entvend = ' + ISNULL(CAST(@gen_id_entvend AS VARCHAR),'NULL') + ',
							@id_fac_factura = @NewFacId,
							@id_fac_remision = @NewRmId,
							@cd_tktrevisado = ' + ISNULL('''' + @gen_cd_tktrevisado + '''', 'NULL') + ',
							@id_pax = NULL,
							@ds_paxname = ''' + SUBSTRING(ISNULL(@gen_ds_paxname,''), 1, 30) + ''',
							@ds_paxape = ''' + SUBSTRING(ISNULL(@gen_ds_paxape,''), 1, 30) + ''',
							@ds_paxprefix = ''' + SUBSTRING(ISNULL(@gen_ds_paxprefix, ''), 1, 3) + ''',
							@cd_paxcedula = ''' + SUBSTRING(ISNULL(@gen_cd_pax_CC, ''), 1, 20) + ''',
							@ds_itinerario = ''' + SUBSTRING(ISNULL(@gen_ds_itinerario, ''), 1, 63) + ''',
							@ds_itinerarioaerolinea = ''' + SUBSTRING(ISNULL(@gen_ds_itinerarioaerolinea, ''), 1, 63) + ''',
							@ds_clases = ''' + SUBSTRING(ISNULL(@gen_ds_clases, ''), 1, 29) + ''',
							@dt_fechasalida = ' + ISNULL('''' + CONVERT(VARCHAR, @tkt_fechasalida, 120) + '''', 'NULL') + ',
							@dt_fechallegada = ' + ISNULL('''' + CONVERT(VARCHAR, @tkt_fechallegada, 120) + '''', 'NULL') + ',
							@cd_destino = ''' + SUBSTRING(ISNULL(@gen_cd_destino, ''), 1, 3) + ''',
							@dt_fechaexped = ''' + ISNULL(CONVERT(VARCHAR, @gen_dt_fechaexped, 120),'19000101') + ''',
							@id_usuario = 1,
							@id_tiqueteadores = ' + ISNULL(CAST(@gen_id_tiqueteadores AS VARCHAR),'NULL') + ',
							@am_hf = ' + ISNULL(CAST(@gen_am_highfare AS VARCHAR),'0') + ',
							@am_lf = ' + ISNULL(CAST(@gen_am_lowfare AS VARCHAR),'0') + ',
							@am_tarifa = ' + ISNULL(CAST(@gen_am_tarifa AS VARCHAR),'0') + ',
							@am_iva = ' + ISNULL(CAST(@gen_am_iva AS VARCHAR),'0') + ',
							@am_comision = ' + ISNULL(CAST(@gen_am_comision AS VARCHAR),'0') + ',
							@am_porcomision = ' + ISNULL(CAST(@gen_am_porcomision AS VARCHAR),'0') + ',
							@am_tua = ' + ISNULL(CAST(@gen_am_tua AS VARCHAR),'0') + ',
							@am_comb = ' + ISNULL(CAST(@gen_am_comb AS VARCHAR),'0') + ',
							@am_vat = ' + ISNULL(CAST(@gen_am_vat AS VARCHAR),'0') + ',
							@cd_ah = ''' + SUBSTRING(ISNULL(@gen_cd_tourcode, ''), 1, 3) + ''',
							@am_desah = 0,
							@id_gds = ' + ISNULL(CAST(@gen_id_gds AS VARCHAR),'NULL') + ',
							@iden_gds = ' + ISNULL(CAST(@gen_iden_gds AS VARCHAR),'NULL') + ',
							@in_numtktconj = ' + ISNULL(CAST(@gen_NumTktConj AS VARCHAR),'0') + ',
							@bl_NoCalcComision = 0,
							@bl_NoCalcIvaComision = 0,
							@am_comisionPNR = ' + ISNULL(CAST(@gen_am_Comision AS VARCHAR),'0') + ',
							@am_basecomisionable = ' + ISNULL(CAST(@gen_am_tarifa AS VARCHAR),'0') + ',
							@ds_records = ''' + SUBSTRING(ISNULL(@gen_ds_records,''), 1, 15) + ''',
							@id_hotel = NULL,
							@id_precompra = ' + ISNULL(CAST(@gen_Id_Precompra AS VARCHAR), 'NULL') + ',
							@id_TipoTiquete = NULL,
							@id_ReassonCode = NULL,
							@cencosto_interno = ''' + ISNULL(@gen_cd_cencosto, '') + ''',
							@ds_solicita = ''' + ISNULL(@gen_ds_solicita, '') + ''',
							@ds_lapsoviaje = ''' + ISNULL(@gen_ds_lapsoviaje, '') + ''',
							@id_monedas_iata = @id_monedas_iata,
							@Tcambio = @Tcambio,
							@cd_TiqueteGr = NULL,
							@SqlStmt = ''' + REPLACE(ISNULL(@TktSqlStmt,''), '''', '''''') + ''',
							@SqlStmtItinerarios = ''' + REPLACE(ISNULL(@TktItinSqlStmt,''), '''', '''''') + ''',
							@id_sucursal = @id_sucursal,
							@id_implante = @id_implante,
							@bl_ahorro = ' + CAST(@gen_bl_ahorro AS VARCHAR) + ',
							@cd_TipoTiqueteGDS = ''' + ISNULL(@gen_cd_TipoTiqueteGDS, '') + ''',
							@cd_tourcode = ''' + ISNULL(@gen_cd_tourcode, '') + ''',
							@cd_PasaportePax = ''' + ISNULL(@gen_cd_PasaportePax, '') + ''',
							@am_valor_aerolinea = ' + ISNULL(CAST(@gen_am_tarifa AS VARCHAR),'') + ',
							@am_porcentaje_comision_BackEnd = 0,
							@am_valor_comision_BackEnd = 0,
							@am_PorFacParcial = ' + CAST(ISNULL(@gen_am_PorFacParcial, 100) AS VARCHAR) + ',
							@in_cantpax = ' + CAST(ISNULL(@gen_in_cantpax, 1) AS VARCHAR) + ',
							@OrdenGrabacion = ' + CAST(ISNULL(@ItemIndex, 1) AS VARCHAR) + ',
							@cd_Penalidad = NULL,
							@id_entdistIata = NULL,
							@id_entvendIata = NULL; ';			
					END
					ELSE IF @gen_tipo_item = 'TAO'
					BEGIN 
						-- Build cargos / impuestos SQL
						SET @TaoCargSqlStmt = '';
						
						DECLARE @tc_codigo VARCHAR(20), @tc_ds_nombre VARCHAR(100), @tc_cd_tipo CHAR(1), @tc_am_porcentaje NUMERIC(8,4), @tc_am_valor MONEY, @tc_am_contado MONEY, @tc_am_credito MONEY, @tc_id_carg INT, @tc_id_imp INT;
						
						DECLARE @TaoImpuestosSqlStmt VARCHAR(MAX) = '';
												
						DECLARE curItemTaoCargos CURSOR LOCAL FAST_FORWARD FOR
						SELECT cd_codigo, ds_nombre, cd_tipo, am_porcentaje, am_valor, am_contado, am_credito, id_carg, id_imp
						FROM #TmpFacturaCargos
						WHERE id_item = @gen_id_item AND cd_tipo IN ('C','D');

						OPEN curItemTaoCargos;
						FETCH NEXT FROM curItemTaoCargos INTO @tc_codigo, @tc_ds_nombre, @tc_cd_tipo, @tc_am_porcentaje, @tc_am_valor, @tc_am_contado, @tc_am_credito, @tc_id_carg, @tc_id_imp;
						WHILE @@FETCH_STATUS = 0
						BEGIN
							DECLARE @tc_codigotax VARCHAR(20), @tc_ds_nombretax VARCHAR(100), @tc_cd_tipotax CHAR(1), @tc_am_porcentajetax NUMERIC(8,4), @tc_am_valortax MONEY, @tc_am_contadotax MONEY, @tc_am_creditotax MONEY, @tc_id_cargtax INT, @tc_id_imptax INT;
							SET @TaoImpuestosSqlStmt='';

							DECLARE curItemTaoTaxes CURSOR LOCAL FAST_FORWARD FOR
							SELECT cd_codigo, ds_nombre, cd_tipo, am_porcentaje, am_valor, am_contado, am_credito, id_carg, id_imp
							FROM #TmpFacturaCargos
							WHERE id_item = @gen_id_item AND id_carg=@tc_id_carg AND cd_tipo IN ('I','R');

							OPEN curItemTaoTaxes;
							FETCH NEXT FROM curItemTaoTaxes INTO @tc_codigotax, @tc_ds_nombretax, @tc_cd_tipotax, @tc_am_porcentajetax, @tc_am_valortax, @tc_am_contadotax, @tc_am_creditotax, @tc_id_cargtax, @tc_id_imptax;	
							WHILE @@FETCH_STATUS = 0
							BEGIN
								SET @TaoImpuestosSqlStmt = @TaoImpuestosSqlStmt + CHAR(13) + CHAR(10) + ' EXECUTE dbo.spza_TaoImpuestos_Insertar @id_FacTaoCargos = @NewCargId, @id_impret = ' + CAST(ISNULL(@tc_id_imptax, 1) AS VARCHAR) + ', @ds_impas = ''' + ISNULL(@tc_ds_nombretax,'') + ''', @cd_impcta='''', @am_valor = ' + CAST(ISNULL(@tc_am_valortax,0) AS VARCHAR) + ', @am_contado = ' + CAST(ISNULL(@tc_am_contadotax,0) AS VARCHAR) + ', @am_credito = ' + CAST(ISNULL(@tc_am_creditotax,0) AS VARCHAR) + ', @am_porcentaje=' + CAST(ISNULL(@tc_am_porcentajetax,0) AS VARCHAR) + ', @id_monedas_iata = @id_monedas_iata, @Tcambio = @Tcambio, @bl_contabilizar=1;' 
								FETCH NEXT FROM curItemTaoTaxes INTO @tc_codigotax, @tc_ds_nombretax, @tc_cd_tipotax, @tc_am_porcentajetax, @tc_am_valortax, @tc_am_contadotax, @tc_am_creditotax, @tc_id_cargtax, @tc_id_imptax;
							END
							CLOSE curItemTaoTaxes;
							DEALLOCATE curItemTaoTaxes;

							SET @TaoCargSqlStmt = @TaoCargSqlStmt + CHAR(13) + CHAR(10) + ' EXECUTE dbo.spza_TaoCargos_Insertar @id_fac_remision = @NewRmId, @id_fac_factura = @NewFacId, @Id_Fac_Tao = @NewTaoId, @id_cargosdesc = ' + CAST(ISNULL(@tc_id_carg, 1) AS VARCHAR) + ', @ds_cargonm = ''' + ISNULL(@tc_ds_nombre,'') + ''', @am_valor = ' + CAST(ISNULL(@tc_am_valor,0) AS VARCHAR) + ', @am_contado = ' + CAST(ISNULL(@tc_am_contado,0) AS VARCHAR) + ', @am_credito = ' + CAST(ISNULL(@tc_am_credito,0) AS VARCHAR) + ', @bl_noshow = 0, @id_monedas_iata = @id_monedas_iata, @Tcambio = @Tcambio, @SqlStmt = ''' + REPLACE(ISNULL(@TaoImpuestosSqlStmt,''), '''', '''''') + ''';' 
							FETCH NEXT FROM curItemTaoCargos INTO @tc_codigo, @tc_ds_nombre, @tc_cd_tipo, @tc_am_porcentaje, @tc_am_valor, @tc_am_contado, @tc_am_credito, @tc_id_carg, @tc_id_imp;
						END
						CLOSE curItemTaoCargos;
						DEALLOCATE curItemTaoCargos;
						
						SET @TaoFpSqlStmt = '';
						
						DECLARE @tfp_id_fp INT, @tfp_id_tc INT, @tfp_cd_codigo VARCHAR(10), @tfp_ds_nombre VARCHAR(50), @tfp_cd_tipotarjeta VARCHAR(10), @tfp_ds_numerotarjeta VARCHAR(50), @tfp_ds_vouchertarjeta VARCHAR(50), @tfp_ds_expiraciontarjeta VARCHAR(10), @tfp_ds_autorizaciontarjeta VARCHAR(50), @tfp_in_cuotas INT, @tfp_am_valor MONEY;
						DECLARE curItemTaoFPs CURSOR LOCAL FAST_FORWARD FOR
						SELECT id_formaspago, id_tarjetascredito, cd_codigo, ds_nombre, cd_tipotarjeta , ds_numerotarjeta, ds_vouchertarjeta, ds_expiraciontarjeta, ds_autorizaciontarjeta, in_cuotas, am_valor
						FROM #TmpFacturaFormasPago
						WHERE id_item = @gen_id_item;

						OPEN curItemTaoFPs;
						FETCH NEXT FROM curItemTaoFPs INTO @tfp_id_fp, @tfp_id_tc, @tfp_cd_codigo, @tfp_ds_nombre, @tfp_cd_tipotarjeta, @tfp_ds_numerotarjeta, @tfp_ds_vouchertarjeta, @tfp_ds_expiraciontarjeta, @tfp_ds_autorizaciontarjeta, @tfp_in_cuotas, @tfp_am_valor;
						WHILE @@FETCH_STATUS = 0
						BEGIN
							SET @TaoFpSqlStmt = @TaoFpSqlStmt + CHAR(13) + CHAR(10) + ' EXECUTE dbo.spza_TaoFormasPago_Insertar @Id_Fac_Tao = @NewTaoId, @id_fac_factura = @NewFacId, @id_fac_remision = @NewRmId, @id_formaspago = ' + CAST(@tfp_id_fp AS VARCHAR) + ', @ds_fpnm = ''' + REPLACE(@tfp_ds_nombre, '''', '''''') + ''', @bl_fprepresenta = 0, @id_tarjetascredito = ' + ISNULL(CAST(@tfp_id_tc AS VARCHAR), 'NULL') + ', @cd_tccode = ' + ISNULL('''' + @tfp_cd_tipotarjeta + '''', 'NULL') + ', @ds_tcnumber = ' + ISNULL('''' + @tfp_ds_numerotarjeta + '''', 'NULL') + ', @ds_tcvoucher = ' + ISNULL('''' + @tfp_ds_vouchertarjeta + '''', 'NULL') + ', @ds_tcexp = ' + ISNULL('''' + @tfp_ds_expiraciontarjeta + '''', 'NULL') + ', @cd_idbanco = NULL, @ds_cheque = NULL, @ds_plaza = NULL, @ds_referencia = NULL, @ds_poliza = NULL, @ds_polanexo = NULL, @am_valor = ' + CAST(@tfp_am_valor AS VARCHAR) + ', @id_monedas_iata = @id_monedas_iata, @Tcambio = @Tcambio, @ds_tcautorizacion = ' + ISNULL('''' + @tfp_ds_autorizaciontarjeta + '''', 'NULL') + ', @in_tccuotas = ' + ISNULL(CAST(@tfp_in_cuotas AS VARCHAR), '0') + ';' 
							FETCH NEXT FROM curItemTaoFPs INTO @tfp_id_fp, @tfp_id_tc, @tfp_cd_codigo, @tfp_ds_nombre, @tfp_cd_tipotarjeta, @tfp_ds_numerotarjeta, @tfp_ds_vouchertarjeta, @tfp_ds_expiraciontarjeta, @tfp_ds_autorizaciontarjeta, @tfp_in_cuotas, @tfp_am_valor;
						END
						CLOSE curItemTaoFPs;
						DEALLOCATE curItemTaoFPs;

						SET @SqlStmt = @SqlStmt + CHAR(13) + CHAR(10) +'
						DECLARE @NewTaoId_' + CAST(@ItemIndex AS VARCHAR) + ' INT;
						EXECUTE dbo.spza_Tao_Vender
							@cd_tiquete = ''' + ISNULL(@gen_cd_tiquete, '') + ''',
							@ds_descrip = ''' + ISNULL(@gen_ds_descrip, '') + ''',
							@id_fac_factura = @NewFacId,
							@id_fac_remision = @NewRmId,
							@in_nacionalidad = ' + CAST(ISNULL(@gen_in_nacionalidad,0) AS VARCHAR) + ',
							@cd_cencosto = ''' + ISNULL(@gen_cd_cencosto, '') + ''',
							@cd_aux = ''' + ISNULL(@gen_cd_auxiliar, '') + ''',
							@cd_coditem = ''' + ISNULL(@gen_cd_item, '') + ''',
							@am_basecomisionable = ' + CAST(ISNULL(@gen_am_tarifa,0) AS VARCHAR) + ',
							@am_porcomision = 0,
							@id_monedas_iata = @id_monedas_iata,
							@Tcambio = @Tcambio,
							@OrdenGrabacion = ' + CAST(@ItemIndex AS VARCHAR) + ',
							@SqlStmt = ''' + REPLACE(@TaoCargSqlStmt + @TaoFpSqlStmt, '''', '''''') + '''; '

							
					END
					ELSE IF @gen_tipo_item IN ('SRV','Hotel','Auto')
					BEGIN
						-- Build cargos / impuestos / provider / pax SQL
						SET @SrvSqlStmt = '';
						SET @SrvImpuestosSqlStmt = '';
						
						-- Variables Adicionales para Servicios (desde #VariablesAdicionales enviadas en XML)
						IF ISNULL(@gen_cd_Consecutivo_variablesadicionales, '') = ''
						BEGIN
							SET @gen_cd_Consecutivo_variablesadicionales = 'I' + RIGHT('0000000' + CAST(@gen_id_item AS VARCHAR), 7);
						END;

						DECLARE @SrvVarsSqlStmt VARCHAR(MAX) = '';
						SET @SrvVarsSqlStmt = '';
						DECLARE @var_Iden_Variable_srv INT, @var_IDEN_Maestro_srv INT, @var_ValorObtenido_srv VARCHAR(MAX), @var_TipoDato_srv VARCHAR(20);
						DECLARE curVarsSrv CURSOR LOCAL FAST_FORWARD FOR
						SELECT 
							ISNULL(vd.IDEN, 0) AS Iden_Variable,
							ISNULL(vdm.IDEN, 37) AS IDEN_Maestro,
							va.ds_valor AS ValorObtenido,
							ISNULL(vd.TipoDato, 'Varchar') AS TipoDato
						FROM #VariablesAdicionales va
						LEFT JOIN dbo.VariableDefinicion vd WITH (NOLOCK) ON (
							vd.Nombre = va.ds_VariableAdicional
							OR vd.Nombre = va.cd_codigo
							OR vd.Descripcion = va.ds_VariableAdicional
							OR vd.Presentacion = '[' + va.ds_VariableAdicional + ']'
							OR vd.Presentacion = '[' + va.cd_codigo + ']'
							OR UPPER(RTRIM(LTRIM(vd.Nombre))) = UPPER(RTRIM(LTRIM(va.ds_VariableAdicional)))
							OR UPPER(RTRIM(LTRIM(vd.Nombre))) = UPPER(RTRIM(LTRIM(va.cd_codigo)))
							OR UPPER(RTRIM(LTRIM(vd.Descripcion))) = UPPER(RTRIM(LTRIM(va.ds_VariableAdicional)))
							OR UPPER(RTRIM(LTRIM(vd.Presentacion))) = '[' + UPPER(RTRIM(LTRIM(va.ds_VariableAdicional))) + ']'
							OR UPPER(RTRIM(LTRIM(vd.Presentacion))) = '[' + UPPER(RTRIM(LTRIM(va.cd_codigo))) + ']'
						)
						LEFT JOIN dbo.VariableDefinicionMaestro vdm WITH (NOLOCK) ON vdm.Codigo = 'FacturacionServicios'
						WHERE (va.id_item = @gen_id_item OR (va.id_facturacion = @id_facturacion AND (va.id_item IS NULL OR va.id_item = 0)))
						  AND ISNULL(va.ds_valor, '') <> '';

						OPEN curVarsSrv;
						FETCH NEXT FROM curVarsSrv INTO @var_Iden_Variable_srv, @var_IDEN_Maestro_srv, @var_ValorObtenido_srv, @var_TipoDato_srv;
						WHILE @@FETCH_STATUS = 0
						BEGIN
							IF @var_Iden_Variable_srv > 0
							BEGIN
								SET @SrvVarsSqlStmt = @SrvVarsSqlStmt + CHAR(13) + CHAR(10) + ' IF NOT EXISTS (SELECT 1 FROM dbo.VariableMaestro WHERE IDEN_Maestro = ' + CAST(@var_IDEN_Maestro_srv AS VARCHAR) + ' AND IDEN_Variable = ' + CAST(@var_Iden_Variable_srv AS VARCHAR) + ') INSERT INTO dbo.VariableMaestro (IDEN_Maestro, IDEN_Variable, Formula, OrdenEvaluacion) VALUES (' + CAST(@var_IDEN_Maestro_srv AS VARCHAR) + ', ' + CAST(@var_Iden_Variable_srv AS VARCHAR) + ', '''', 0);' + CHAR(13) + CHAR(10) +
									' IF NOT EXISTS (SELECT 1 FROM dbo.VariableDatosMaestro WHERE IDEN_Maestro = ' + CAST(@var_IDEN_Maestro_srv AS VARCHAR) + ' AND IDEN_Variable = ' + CAST(@var_Iden_Variable_srv AS VARCHAR) + ' AND CodigoMaestro = (SELECT cd_Consecutivo_VariablesAdicionales FROM dbo.Fac_Servicios WHERE id = @NewSrvId))' +
									' INSERT INTO dbo.VariableDatosMaestro (IDEN_Maestro, IDEN_Variable, CodigoMaestro, ValorNumerico, ValorFecha, ValorVarchar)' +
									' SELECT ' + CAST(@var_IDEN_Maestro_srv AS VARCHAR) + ', ' + CAST(@var_Iden_Variable_srv AS VARCHAR) + ', cd_Consecutivo_VariablesAdicionales, ' +
									CASE WHEN @var_TipoDato_srv IN ('Numeric', 'Integer') AND ISNUMERIC(@var_ValorObtenido_srv) = 1 THEN REPLACE(@var_ValorObtenido_srv, ',', '.') ELSE 'NULL' END + ', ' +
									CASE WHEN @var_TipoDato_srv = 'Date' AND ISDATE(@var_ValorObtenido_srv) = 1 THEN '''' + REPLACE(@var_ValorObtenido_srv, '''', '''''') + '''' ELSE 'NULL' END + ', ''' +
									REPLACE(@var_ValorObtenido_srv, '''', '''''') + '''' +
									' FROM dbo.Fac_Servicios WHERE id = @NewSrvId;';
							END;
							FETCH NEXT FROM curVarsSrv INTO @var_Iden_Variable_srv, @var_IDEN_Maestro_srv, @var_ValorObtenido_srv, @var_TipoDato_srv;
						END;
						CLOSE curVarsSrv;
						DEALLOCATE curVarsSrv;

						SET @SrvCargSqlStmt = '';
						SET @SrvFpSqlStmt = '';

						DECLARE @sc_codigo VARCHAR(20), @sc_ds_nombre VARCHAR(100), @sc_cd_tipo CHAR(1), @sc_am_porcentaje NUMERIC(8,4), @sc_am_valor MONEY, @sc_am_contado MONEY, @sc_am_credito MONEY, @sc_id_carg INT, @sc_id_imp INT;
						DECLARE @HasTarCargo BIT, @IsFirstCargo BIT;
						
						-- First Pass: accumulate service taxes (impuestos/retenciones)
						-- Second Pass: process cargos and link accumulated taxes to 'TAR' or first cargo
						DECLARE curItemSrvCargos CURSOR LOCAL FAST_FORWARD FOR
						SELECT cd_codigo, ds_nombre, cd_tipo, am_porcentaje, am_valor, am_contado, am_credito, id_carg, id_imp
						FROM #TmpFacturaCargos
						WHERE id_item = @gen_id_item AND cd_tipo IN ('C','D');
						

						OPEN curItemSrvCargos;
						FETCH NEXT FROM curItemSrvCargos INTO @sc_codigo, @sc_ds_nombre, @sc_cd_tipo, @sc_am_porcentaje, @sc_am_valor, @sc_am_contado, @sc_am_credito, @sc_id_carg, @sc_id_imp;
						WHILE @@FETCH_STATUS = 0
						BEGIN
							DECLARE @sc_codigotax VARCHAR(20), @sc_ds_nombretax VARCHAR(100), @sc_cd_tipotax CHAR(1), @sc_am_porcentajetax NUMERIC(8,4), @sc_am_valortax MONEY, @sc_am_contadotax MONEY, @sc_am_creditotax MONEY, @sc_id_cargtax INT, @sc_id_imptax INT;
							SET @SrvImpuestosSqlStmt='';
							DECLARE curItemSrvTaxes CURSOR LOCAL FAST_FORWARD FOR
							SELECT cd_codigo, ds_nombre, cd_tipo, am_porcentaje, am_valor, am_contado, am_credito, id_carg, id_imp
							FROM #TmpFacturaCargos
							WHERE id_item = @gen_id_item AND id_carg=@sc_id_carg AND cd_tipo IN ('I','R');

							OPEN curItemSrvTaxes;
							FETCH NEXT FROM curItemSrvTaxes INTO @sc_codigotax, @sc_ds_nombretax, @sc_cd_tipotax, @sc_am_porcentajetax, @sc_am_valortax, @sc_am_contadotax, @sc_am_creditotax, @sc_id_cargtax, @sc_id_imptax;
							WHILE @@FETCH_STATUS = 0
							BEGIN
								-- Validar cuenta del Impuesto (Directo desde ImpRet)
							IF @sc_id_imptax IS NOT NULL OR (@sc_codigotax IS NOT NULL AND RTRIM(LTRIM(@sc_codigotax)) <> '')
							BEGIN
								DECLARE @tax_acct_val VARCHAR(20);
								DECLARE @bl_cxp_provee BIT;
								DECLARE @zeus_id_impret INT;

								SET @tax_acct_val = NULL;
								SET @bl_cxp_provee = 0;
								SET @zeus_id_impret = NULL;

								IF @sc_codigotax IS NOT NULL AND RTRIM(LTRIM(@sc_codigotax)) <> ''
								BEGIN
									SELECT TOP 1 
									       @zeus_id_impret = id,
									       @tax_acct_val = cd_cuenta
									FROM dbo.ImpRet WITH (NOLOCK)
									WHERE UPPER(RTRIM(LTRIM(cd_codigo))) = UPPER(RTRIM(LTRIM(@sc_codigotax)))
									   OR UPPER(RTRIM(LTRIM(ds_nombre))) = UPPER(RTRIM(LTRIM(@sc_ds_nombretax)));
								END;

								IF (@zeus_id_impret IS NULL OR @tax_acct_val IS NULL) AND @sc_id_imptax IS NOT NULL AND @sc_id_imptax > 0
								BEGIN
									SELECT TOP 1 
									       @zeus_id_impret = id,
									       @tax_acct_val = cd_cuenta
									FROM dbo.ImpRet WITH (NOLOCK)
									WHERE id = @sc_id_imptax;
								END;

								IF (@zeus_id_impret IS NULL OR @tax_acct_val IS NULL)
								BEGIN
									SELECT TOP 1 
									       @zeus_id_impret = id,
									       @tax_acct_val = cd_cuenta
									FROM dbo.ImpRet WITH (NOLOCK)
									WHERE UPPER(RTRIM(LTRIM(cd_codigo))) LIKE '%' + UPPER(RTRIM(LTRIM(@sc_codigotax))) + '%'
									   OR UPPER(RTRIM(LTRIM(ds_nombre))) LIKE '%' + UPPER(RTRIM(LTRIM(@sc_ds_nombretax))) + '%';
								END;

								IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.ImpRet') AND name = 'bl_contabilizarCxPProvee')
								BEGIN
								    EXEC sp_executesql N'SELECT TOP 1 @val = ISNULL(bl_contabilizarCxPProvee, 0) FROM dbo.ImpRet WHERE UPPER(RTRIM(LTRIM(cd_codigo))) = UPPER(RTRIM(LTRIM(@code))) OR (@id IS NOT NULL AND id = @id)',
								        N'@id INT, @code VARCHAR(20), @val BIT OUTPUT',
								        @id = @zeus_id_impret, @code = @sc_codigotax, @val = @bl_cxp_provee OUTPUT;
								END
								ELSE IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.ImpRet') AND name = 'bl_contabilizar_proveedor')
								BEGIN
								    EXEC sp_executesql N'SELECT TOP 1 @val = ISNULL(bl_contabilizar_proveedor, 0) FROM dbo.ImpRet WHERE UPPER(RTRIM(LTRIM(cd_codigo))) = UPPER(RTRIM(LTRIM(@code))) OR (@id IS NOT NULL AND id = @id)',
								        N'@id INT, @code VARCHAR(20), @val BIT OUTPUT',
								        @id = @zeus_id_impret, @code = @sc_codigotax, @val = @bl_cxp_provee OUTPUT;
								END;

								-- Si no contabiliza en CXP proveedor (bl_contabilizarCxPProvee = 0) y no tiene cuenta contable, detener y emitir error
								IF ISNULL(@bl_cxp_provee, 0) = 0 AND (@tax_acct_val IS NULL OR RTRIM(LTRIM(@tax_acct_val)) = '')
								BEGIN
									DECLARE @err_tax_msg NVARCHAR(4000) = '❌ Error de Parametrización Contable: El Impuesto "' + ISNULL(@sc_ds_nombretax, 'DESCONOCIDO') + '" [codigo=' + ISNULL(@sc_codigotax, 'NULL') + ', id_imp=' + CAST(ISNULL(@sc_id_imptax, 0) AS VARCHAR) + ', zeus_id=' + CAST(ISNULL(@zeus_id_impret, 0) AS VARCHAR) + ', cta=' + ISNULL(@tax_acct_val, 'NULL') + '] no tiene cuenta contable configurada en la tabla de Impuestos (ImpRet). Por favor verifique la parametrización en AgenciasNew o en Zeus ERP antes de continuar.';
									RAISERROR(@err_tax_msg, 16, 1);
									RETURN;
								END;
							END;
								SET @SrvImpuestosSqlStmt = @SrvImpuestosSqlStmt + CHAR(13) + CHAR(10) + ' EXECUTE dbo.spza_ServicioImpuestos_Insertar @id_FacServiciosCargos = @NewCargId, @id_impret = ' + CAST(ISNULL(@zeus_id_impret, ISNULL(@sc_id_imptax, 1)) AS VARCHAR) + ', @ds_impas = ''' + ISNULL(@sc_ds_nombretax,'') + ''', @cd_impcta='''', @am_valor = ' + CAST(ISNULL(@sc_am_valortax,0) AS VARCHAR) + ', @am_contado = ' + CAST(ISNULL(@sc_am_contadotax,0) AS VARCHAR) + ', @am_credito = ' + CAST(ISNULL(@sc_am_creditotax,0) AS VARCHAR) + ', @am_porcentaje=' + CAST(ISNULL(@sc_am_porcentajetax,0) AS VARCHAR) + ', @id_monedas_iata = @id_monedas_iata, @Tcambio = @Tcambio, @bl_contabilizar=1;' 
								
							FETCH NEXT FROM curItemSrvTaxes INTO @sc_codigotax, @sc_ds_nombretax, @sc_cd_tipotax, @sc_am_porcentajetax, @sc_am_valortax, @sc_am_contadotax, @sc_am_creditotax, @sc_id_cargtax, @sc_id_imptax;
						END
						CLOSE curItemSrvTaxes;
						DEALLOCATE curItemSrvTaxes;

						-- REGLA UNIVERSAL DE ASIGNACION DE CUENTAS CONTABLES (3 NIVELES)
						-- 1ª Prioridad: Tipo de Servicio (TiposServicios.cd_cuenta)
						-- 2ª Prioridad: Concepto de Facturacion (ConceptoFacturacion.cd_cuenta)
						-- 3ª Prioridad: Cargo (CargosDesc.cd_cuenta)
						DECLARE @resolved_account VARCHAR(20) = NULL;
						DECLARE @zeus_id_cargosdesc INT = NULL;
						IF @sc_codigo IS NOT NULL AND RTRIM(LTRIM(@sc_codigo)) <> ''
						BEGIN
							SELECT TOP 1 @zeus_id_cargosdesc = id FROM dbo.CargosDesc WITH (NOLOCK) WHERE RTRIM(LTRIM(cd_codigo)) = RTRIM(LTRIM(@sc_codigo));
						END;
						IF @zeus_id_cargosdesc IS NULL AND @sc_id_carg IS NOT NULL
						BEGIN
							SELECT TOP 1 @zeus_id_cargosdesc = id FROM dbo.CargosDesc WITH (NOLOCK) WHERE id = @sc_id_carg;
						END;

						IF @gen_id_tiposservicio IS NOT NULL
						BEGIN
							SELECT @resolved_account = cd_cuenta 
							FROM dbo.TiposServicios WITH (NOLOCK) 
							WHERE id = @gen_id_tiposservicio AND cd_cuenta IS NOT NULL AND RTRIM(LTRIM(cd_cuenta)) <> '';
						END;

						IF (@resolved_account IS NULL OR RTRIM(LTRIM(@resolved_account)) = '') AND @gen_id_conceptofacturacion IS NOT NULL
						BEGIN
							SELECT @resolved_account = cd_cuenta 
							FROM dbo.ConceptoFacturacion WITH (NOLOCK) 
							WHERE id = @gen_id_conceptofacturacion AND cd_cuenta IS NOT NULL AND RTRIM(LTRIM(cd_cuenta)) <> '';
						END;

						IF (@resolved_account IS NULL OR RTRIM(LTRIM(@resolved_account)) = '') AND @sc_codigo IS NOT NULL
						BEGIN
							SELECT @resolved_account = cd_cuenta 
							FROM dbo.CargosDesc WITH (NOLOCK) 
							WHERE RTRIM(LTRIM(cd_codigo)) = RTRIM(LTRIM(@sc_codigo)) AND cd_cuenta IS NOT NULL AND RTRIM(LTRIM(cd_cuenta)) <> '';
						END;

						IF (@resolved_account IS NULL OR RTRIM(LTRIM(@resolved_account)) = '') AND @sc_id_carg IS NOT NULL
						BEGIN
							SELECT @resolved_account = cd_cuenta 
							FROM dbo.CargosDesc WITH (NOLOCK) 
							WHERE id = @sc_id_carg AND cd_cuenta IS NOT NULL AND RTRIM(LTRIM(cd_cuenta)) <> '';
						END;

						-- Si ninguno de los 3 niveles tiene cuenta contable, detener y emitir error controlado
						IF @resolved_account IS NULL OR RTRIM(LTRIM(@resolved_account)) = ''
						BEGIN
							DECLARE @err_cargo_msg NVARCHAR(4000) = '❌ Error de Parametrización Contable: No fue posible determinar la cuenta contable para el Cargo/Servicio "' + ISNULL(@sc_ds_nombre, 'DESCONOCIDO') + '". Verifique la parametrización en Tipo de Servicio (' + ISNULL(@gen_ds_tiposservicio, '') + '), Concepto de Facturación o Cargo.';
							RAISERROR(@err_cargo_msg, 16, 1);
							RETURN;
						END;

						-- NOTA: CargosDesc.cd_cuenta permanece NULL para cargos de pasaje/servicio no gravados (TAR) de modo que Zeus ERP agrupe el total CxP en una sola linea al Proveedor
						-- La cuenta contable resuelta de 3 niveles (@resolved_account) fue validada previamente arriba.

						SET @SrvCargSqlStmt = @SrvCargSqlStmt + CHAR(13) + CHAR(10) + ' EXECUTE dbo.spza_ServicioCargos_Insertar @id_Fac_Servicios = @NewSrvId, @id_cargosdesc = ' + CAST(ISNULL(@zeus_id_cargosdesc, ISNULL(@sc_id_carg, 1)) AS VARCHAR) + ', @ds_cargonm = ''' + ISNULL(@sc_ds_nombre,'') + ''', @am_valor = ' + CAST(ISNULL(@sc_am_valor,0) AS VARCHAR) + ', @am_contado = ' + CAST(ISNULL(@sc_am_contado,0) AS VARCHAR) + ', @am_credito = ' + CAST(ISNULL(@sc_am_credito,0) AS VARCHAR) + ', @bl_noshow = 0, @id_monedas_iata = @id_monedas_iata, @Tcambio = @Tcambio, @SqlStmt = ''' + REPLACE(ISNULL(@SrvImpuestosSqlStmt,''), '''', '''''') + ''';' 
						
						FETCH NEXT FROM curItemSrvCargos INTO @sc_codigo, @sc_ds_nombre, @sc_cd_tipo, @sc_am_porcentaje, @sc_am_valor, @sc_am_contado, @sc_am_credito, @sc_id_carg, @sc_id_imp;
					END
					CLOSE curItemSrvCargos;
					DEALLOCATE curItemSrvCargos;
					 
					-- Build Formas de Pago SQL
					DECLARE @sfp_id_fp INT, @sfp_id_tc INT, @sfp_cd_codigo VARCHAR(10), @sfp_ds_nombre VARCHAR(50), @sfp_cd_tipotarjeta VARCHAR(10), @sfp_ds_numerotarjeta VARCHAR(50), @sfp_ds_vouchertarjeta VARCHAR(50), @sfp_ds_expiraciontarjeta VARCHAR(10), @sfp_ds_autorizaciontarjeta VARCHAR(50), @sfp_in_cuotas INT, @sfp_am_valor MONEY;
					DECLARE curItemSrvFPs CURSOR LOCAL FAST_FORWARD FOR
					SELECT id_formaspago, id_tarjetascredito, cd_codigo, ds_nombre, cd_tipotarjeta, ds_numerotarjeta, ds_vouchertarjeta, ds_expiraciontarjeta, ds_autorizaciontarjeta, in_cuotas, am_valor
					FROM #TmpFacturaFormasPago
					WHERE id_item = @gen_id_item;

					OPEN curItemSrvFPs;
					FETCH NEXT FROM curItemSrvFPs INTO @sfp_id_fp, @sfp_id_tc, @sfp_cd_codigo, @sfp_ds_nombre, @sfp_cd_tipotarjeta, @sfp_ds_numerotarjeta, @sfp_ds_vouchertarjeta, @sfp_ds_expiraciontarjeta, @sfp_ds_autorizaciontarjeta, @sfp_in_cuotas, @sfp_am_valor;
					WHILE @@FETCH_STATUS = 0
					BEGIN
						SET @SrvFpSqlStmt = @SrvFpSqlStmt + CHAR(13) + CHAR(10) + ' EXECUTE dbo.spza_ServicioFormasPago_Insertar @id_fac_factura = @NewFacId, @id_fac_remision = @NewRmId, @id_Fac_Servicios = @NewSrvId, @id_formaspago = ' + CAST(@sfp_id_fp AS VARCHAR) + ', @ds_fpnm = ''' + REPLACE(@sfp_ds_nombre, '''', '''''') + ''', @bl_fprepresenta = 0, @id_tarjetascredito = ' + ISNULL(CAST(@sfp_id_tc AS VARCHAR), 'NULL') + ', @cd_tccode = ' + ISNULL('''' + @sfp_cd_tipotarjeta + '''', 'NULL') + ', @ds_tcnumber = ' + ISNULL('''' + @sfp_ds_numerotarjeta + '''', 'NULL') + ', @ds_tcvoucher = ' + ISNULL('''' + @sfp_ds_vouchertarjeta + '''', 'NULL') + ', @ds_tcexp = ' + ISNULL('''' + @sfp_ds_expiraciontarjeta + '''', 'NULL') + ', @cd_idbanco = NULL, @ds_cheque = NULL, @ds_plaza = NULL, @ds_referencia = NULL, @ds_poliza = NULL, @ds_polanexo = NULL, @am_valor = ' + CAST(@sfp_am_valor AS VARCHAR) + ', @id_monedas_iata = @id_monedas_iata, @Tcambio = @Tcambio, @ds_tcautorizacion = ' + ISNULL('''' + @sfp_ds_autorizaciontarjeta + '''', 'NULL') + ', @in_tccuotas = ' + ISNULL(CAST(@sfp_in_cuotas AS VARCHAR), '0') + ';' 
						FETCH NEXT FROM curItemSrvFPs INTO @sfp_id_fp, @sfp_id_tc, @sfp_cd_codigo, @sfp_ds_nombre, @sfp_cd_tipotarjeta, @sfp_ds_numerotarjeta, @sfp_ds_vouchertarjeta, @sfp_ds_expiraciontarjeta, @sfp_ds_autorizaciontarjeta, @sfp_in_cuotas, @sfp_am_valor;
					END
					CLOSE curItemSrvFPs;
					DEALLOCATE curItemSrvFPs;

					-- Build provider SQL
					SET @SrvProvSqlStmt = '';
					DECLARE @c_id_tipoproveedor INT, @c_cd_tipoproveedor VARCHAR(10), @c_ds_tipoproveedor VARCHAR(100);
					
					IF @gen_cd_proveedores IS NOT NULL
					BEGIN
						SELECT TOP 1
							@c_id_tipoproveedor = tp.id,
							@c_cd_tipoproveedor = tp.cd_codigo,
							@c_ds_tipoproveedor = tp.ds_nombre
						FROM dbo.TipoProveedores tp WITH(NOLOCK) 
						WHERE tp.cd_codigo = ISNULL(@gen_cd_tipoproveedor,'HTL');

						SELECT @c_cd_proveedores = IDPROVE
							   ,@c_ds_proveedores = RAZONCIAL
						FROM dbo.PROVEEDORES 
						WHERE IDPROVE = @gen_cd_proveedores;
						
						IF @c_id_tipoproveedor IS NOT NULL
						BEGIN
							SET @SrvProvSqlStmt = CHAR(13) + CHAR(10) + ' EXECUTE dbo.spza_ServicioTipoProv_Insertar @id_Fac_Servicios = @NewSrvId, @id_tipoproveedores = ' + CAST(@c_id_tipoproveedor AS VARCHAR) + ', @cd_TipoProveedores = ''' + ISNULL(@c_cd_tipoproveedor,'') + ''', @ds_TipoProveedores = ''' + ISNULL(@c_ds_tipoproveedor,'')+ ''', @cd_proveedores = ''' + ISNULL(@c_cd_proveedores,'')+''', @ds_proveedores = ''' + ISNULL(@c_cd_proveedores,'')+ ''';'
						END;
					END;

					IF @gen_id_tiposservicio IS NULL
					BEGIN
						SELECT TOP 1 @gen_id_tiposservicio = ISNULL(
							(SELECT TOP 1 id FROM dbo.TiposServicios WHERE RTRIM(LTRIM(cd_codigo)) = RTRIM(LTRIM(@gen_ds_tiposservicio))),
							ISNULL(
								(SELECT TOP 1 id FROM dbo.TiposServicios WHERE RTRIM(LTRIM(ds_nombre)) = RTRIM(LTRIM(@gen_ds_tiposservicio))),
								ISNULL(
									(SELECT TOP 1 id FROM dbo.TiposServicios WHERE RTRIM(LTRIM(ds_nombre)) = RTRIM(LTRIM(@gen_ds_servicio))),
									ISNULL((SELECT TOP 1 id FROM dbo.TiposServicios WHERE RTRIM(LTRIM(cd_codigo)) = 'htn'), 1)
								)
							)
						);
					END;

						SELECT @gen_ds_tiposservicio = ds_nombre FROM dbo.TiposServicios WHERE id = @gen_id_tiposservicio;

						-- Separar nombre y apellido del titular si ds_paxape viene vacio
						IF (ISNULL(@gen_ds_paxape, '') = '' AND CHARINDEX(' ', LTRIM(RTRIM(@gen_ds_paxname))) > 0)
						BEGIN
							DECLARE @raw_pax_main VARCHAR(100) = LTRIM(RTRIM(@gen_ds_paxname));
							IF LEN(@raw_pax_main) - LEN(REPLACE(@raw_pax_main, ' ', '')) = 1
							BEGIN
								SET @gen_ds_paxape = LTRIM(SUBSTRING(@raw_pax_main, CHARINDEX(' ', @raw_pax_main) + 1, 100));
								SET @gen_ds_paxname = SUBSTRING(@raw_pax_main, 1, CHARINDEX(' ', @raw_pax_main) - 1);
							END
							ELSE
							BEGIN
								DECLARE @sp_idx INT = CHARINDEX(' ', @raw_pax_main, CHARINDEX(' ', @raw_pax_main) + 1);
								SET @gen_ds_paxape = LTRIM(SUBSTRING(@raw_pax_main, @sp_idx + 1, 100));
								SET @gen_ds_paxname = SUBSTRING(@raw_pax_main, 1, @sp_idx - 1);
							END
						END;

						-- Build pax adicionales SQL (pasajeros orden > 1)
						SET @SrvPaxSqlStmt = '';
						DECLARE @ad_paxname VARCHAR(50), @ad_paxape VARCHAR(50), @ad_paxprefix VARCHAR(10), @ad_voucher VARCHAR(50), @ad_ident VARCHAR(50), @ad_edad INT;
						DECLARE curExtraPax CURSOR LOCAL FAST_FORWARD FOR
						SELECT 
							CASE 
								WHEN ISNULL(ds_paxape, '') <> '' THEN ds_paxname
								WHEN CHARINDEX(' ', LTRIM(RTRIM(ds_paxname))) = 0 THEN ds_paxname
								WHEN LEN(LTRIM(RTRIM(ds_paxname))) - LEN(REPLACE(LTRIM(RTRIM(ds_paxname)), ' ', '')) = 1 
									THEN SUBSTRING(LTRIM(RTRIM(ds_paxname)), 1, CHARINDEX(' ', LTRIM(RTRIM(ds_paxname))) - 1)
								ELSE SUBSTRING(LTRIM(RTRIM(ds_paxname)), 1, CHARINDEX(' ', LTRIM(RTRIM(ds_paxname)), CHARINDEX(' ', LTRIM(RTRIM(ds_paxname))) + 1) - 1)
							END AS ds_paxname,
							CASE 
								WHEN ISNULL(ds_paxape, '') <> '' THEN ds_paxape
								WHEN CHARINDEX(' ', LTRIM(RTRIM(ds_paxname))) = 0 THEN ''
								WHEN LEN(LTRIM(RTRIM(ds_paxname))) - LEN(REPLACE(LTRIM(RTRIM(ds_paxname)), ' ', '')) = 1 
									THEN LTRIM(SUBSTRING(LTRIM(RTRIM(ds_paxname)), CHARINDEX(' ', LTRIM(RTRIM(ds_paxname))) + 1, 100))
								ELSE LTRIM(SUBSTRING(LTRIM(RTRIM(ds_paxname)), CHARINDEX(' ', LTRIM(RTRIM(ds_paxname)), CHARINDEX(' ', LTRIM(RTRIM(ds_paxname))) + 1) + 1, 100))
							END AS ds_paxape,
							ISNULL(NULLIF(ds_paxprefix, ''), 'SR') AS ds_paxprefix,
							cd_voucherpax,
							cd_paxidentificacion,
							ISNULL(in_edad, 0) AS in_edad
						FROM (
							SELECT *, ROW_NUMBER() OVER (ORDER BY id ASC) AS rn
							FROM #Pasajeros
							WHERE id_item = @gen_id_item
						) p_numbered
						WHERE p_numbered.rn > 1;

						OPEN curExtraPax;
						FETCH NEXT FROM curExtraPax INTO @ad_paxname, @ad_paxape, @ad_paxprefix, @ad_voucher, @ad_ident, @ad_edad;
						WHILE @@FETCH_STATUS = 0
						BEGIN
							SET @SrvPaxSqlStmt = @SrvPaxSqlStmt + CHAR(13) + CHAR(10) + 
								' EXECUTE dbo.spza_ServicioPaxAdicional_insertar @FacId = @NewFacId, @RemId = @NewRemId, @id_Fac_Servicios = @NewSrvId, @ds_paxname = ''' + 
								SUBSTRING(REPLACE(@ad_paxname, '''', ''''''), 1, 30) + ''', @ds_paxape = ''' + SUBSTRING(REPLACE(@ad_paxape, '''', ''''''), 1, 30) + 
								''', @in_edad = ' + CASE WHEN ISNULL(@ad_edad, 0) > 0 THEN CAST(@ad_edad AS VARCHAR) ELSE 'NULL' END + ', @ds_paxprefix= ''' + SUBSTRING(@ad_paxprefix, 1, 3) + ''', @ds_paxClasificacion = NULL, @cd_voucherpax=NULL, @cd_tiquete=NULL;';
							FETCH NEXT FROM curExtraPax INTO @ad_paxname, @ad_paxape, @ad_paxprefix, @ad_voucher, @ad_ident, @ad_edad;
						END;
						CLOSE curExtraPax;
						DEALLOCATE curExtraPax;

						-- Determinar con precisión Check-In (fecha inicial) y Check-Out (fecha final)
						-- En el XML de AgenciasNew / Korex:
						-- dt_llegada / fecha_llegada representa la Fecha Inicial (Check In)
						-- dt_salida / fecha_salida representa la Fecha Final (Check Out)
						DECLARE @srv_checkin SMALLDATETIME = COALESCE(@gen_dt_llegada, @gen_Fecha_Llegada, @gen_Fecha_Salida, @gen_dt_salida);
						DECLARE @srv_checkout SMALLDATETIME = COALESCE(@gen_dt_salida, @gen_Fecha_Salida, @gen_Fecha_Llegada, @gen_dt_llegada);

						-- Safeguard absoluto: Si vienen invertidas (checkout < checkin), normalizarlas
						IF @srv_checkin IS NOT NULL AND @srv_checkout IS NOT NULL AND @srv_checkout < @srv_checkin
						BEGIN
							DECLARE @tmp_srv_dt SMALLDATETIME = @srv_checkin;
							SET @srv_checkin = @srv_checkout;
							SET @srv_checkout = @tmp_srv_dt;
						END;

						-- Calcular noches y dias (si CheckIn = CheckOut => noches = 0, dias = 1)
						DECLARE @calc_noches INT = DATEDIFF(day, @srv_checkin, @srv_checkout);
						IF @calc_noches IS NULL OR @calc_noches < 0 SET @calc_noches = 0;
						DECLARE @calc_dias INT = CASE WHEN @calc_noches = 0 THEN 1 ELSE @calc_noches END;

						-- Build TiposFacturacionHoteles SQL (estrictamente controlado por XML desde Korex / parámetro EnviarTiposFacturacionHotelesZeus)
						SET @SrvHtlSqlStmt = '';
						DECLARE @th_id_tiposfacturacionhoteles INT, @th_in_cantidad INT, @th_am_valor MONEY, @th_am_contado MONEY, @th_am_credito MONEY, @th_id_cargosdesc INT, @th_ds_cargonm VARCHAR(100);
						DECLARE curItemSrvHtl CURSOR LOCAL FAST_FORWARD FOR
						SELECT Id_TiposFacturacionHoteles, in_cantidad, am_valor, am_contado, am_credito, id_cargosdesc, ds_cargonm
						FROM #TmpTiposFacturacionHoteles
						WHERE id_item = @gen_id_item
						  AND ISNULL(in_cantidad, 0) > 0;

						OPEN curItemSrvHtl;
						FETCH NEXT FROM curItemSrvHtl INTO @th_id_tiposfacturacionhoteles, @th_in_cantidad, @th_am_valor, @th_am_contado, @th_am_credito, @th_id_cargosdesc, @th_ds_cargonm;
						WHILE @@FETCH_STATUS = 0
						BEGIN
							SET @SrvHtlSqlStmt = @SrvHtlSqlStmt + CHAR(13) + CHAR(10) + 
								' INSERT INTO dbo.Fac_Servicios_TiposFacturacionHoteles (id_Fac_Servicios, id_CotizacionServicios, Id_TiposFacturacionHoteles, in_cantidad, am_valor, am_contado, am_credito, Id_Cotizacion_Solicitud, id_cargosdesc, ds_cargonm) ' +
								' VALUES (@NewSrvId, NULL, ' + CAST(ISNULL(@th_id_tiposfacturacionhoteles, 5) AS VARCHAR) + ', ' +
								CAST(@th_in_cantidad AS VARCHAR) + ', ' +
								CAST(ISNULL(@th_am_valor, 0) AS VARCHAR) + ', ' +
								CAST(ISNULL(@th_am_contado, 0) AS VARCHAR) + ', ' +
								CAST(ISNULL(@th_am_credito, 0) AS VARCHAR) + ', NULL, ' +
								CAST(ISNULL(@th_id_cargosdesc, 1) AS VARCHAR) + ', ''' +
								REPLACE(ISNULL(@th_ds_cargonm, 'Tarifa'), '''', '''''') + ''');';
							FETCH NEXT FROM curItemSrvHtl INTO @th_id_tiposfacturacionhoteles, @th_in_cantidad, @th_am_valor, @th_am_contado, @th_am_credito, @th_id_cargosdesc, @th_ds_cargonm;
						END;
						CLOSE curItemSrvHtl;
						DEALLOCATE curItemSrvHtl;

						SET @SrvSqlStmt = @SrvVarsSqlStmt + @SrvCargSqlStmt + @SrvFpSqlStmt + @SrvProvSqlStmt + @SrvHtlSqlStmt;

						DECLARE @srv_paxidentificacion VARCHAR(25) = NULLIF(LTRIM(RTRIM(ISNULL(@gen_cd_pax_CC, ''))), '');
						IF @srv_paxidentificacion IS NULL
						BEGIN
							SELECT TOP 1 @srv_paxidentificacion = NULLIF(LTRIM(RTRIM(cd_paxidentificacion)), '')
							FROM #Pasajeros
							WHERE id_item = @gen_id_item
							  AND NULLIF(LTRIM(RTRIM(cd_paxidentificacion)), '') IS NOT NULL
							ORDER BY id ASC;
						END;
						
						DECLARE @srv_in_edad INT = 0, @srv_cd_acomodacion VARCHAR(100) = '', @srv_cd_tipoplan VARCHAR(100) = '', @srv_cd_tipohabitacion VARCHAR(100) = '';
						SELECT TOP 1
							@srv_in_edad = ISNULL(in_edad, 0),
							@srv_cd_acomodacion = ISNULL(cd_acomodacion, ''),
							@srv_cd_tipoplan = ISNULL(cd_tipoplan, ''),
							@srv_cd_tipohabitacion = ISNULL(cd_tipohabitacion, '')
						FROM #TmpFacturaItems
						WHERE id_factura = @id_facturacion AND id_item = @gen_id_item;

						IF ISNULL(@srv_in_edad, 0) = 0
						BEGIN
							SELECT TOP 1 @srv_in_edad = ISNULL(in_edad, 0)
							FROM #Pasajeros
							WHERE id_item = @gen_id_item AND ISNULL(in_edad, 0) > 0
							ORDER BY id ASC;
						END;

						DECLARE @srv_id_acomodacion INT = NULL, @srv_id_tipoplan INT = NULL, @srv_id_tipohabitacion INT = NULL;
						IF LTRIM(RTRIM(@srv_cd_acomodacion)) <> ''
						BEGIN
							SELECT TOP 1 @srv_id_acomodacion = id
							FROM dbo.Acomodacion WITH (NOLOCK)
							WHERE UPPER(LTRIM(RTRIM(cd_codigo))) = UPPER(LTRIM(RTRIM(@srv_cd_acomodacion)))
							   OR UPPER(LTRIM(RTRIM(ds_nombre))) = UPPER(LTRIM(RTRIM(@srv_cd_acomodacion)));
						END;
						IF LTRIM(RTRIM(@srv_cd_tipoplan)) <> ''
						BEGIN
							SELECT TOP 1 @srv_id_tipoplan = id
							FROM dbo.TipoPlan WITH (NOLOCK)
							WHERE UPPER(LTRIM(RTRIM(cd_codigo))) = UPPER(LTRIM(RTRIM(@srv_cd_tipoplan)))
							   OR UPPER(LTRIM(RTRIM(ds_nombre))) = UPPER(LTRIM(RTRIM(@srv_cd_tipoplan)));
						END;
						IF LTRIM(RTRIM(@srv_cd_tipohabitacion)) <> ''
						BEGIN
							SELECT TOP 1 @srv_id_tipohabitacion = id
							FROM dbo.TipoHabitacion WITH (NOLOCK)
							WHERE UPPER(LTRIM(RTRIM(cd_codigo))) = UPPER(LTRIM(RTRIM(@srv_cd_tipohabitacion)))
							   OR UPPER(LTRIM(RTRIM(ds_nombre))) = UPPER(LTRIM(RTRIM(@srv_cd_tipohabitacion)));
						END;
						
						SET @SqlStmt = @SqlStmt + CHAR(13) + CHAR(10) + '
						DECLARE @NewSrvId_' + CAST(@ItemIndex AS VARCHAR) + ' INT;
						EXECUTE dbo.spza_Servicio_Vender
							@ds_descrip = ''' + ISNULL(@gen_ds_descrip, '') + ''',
							@id_fac_factura = @NewFacId,
							@id_fac_remision = @NewRmId,
							@id_CotizacionServicios = NULL,
							@in_nacionalidad = ' + CAST(ISNULL(@gen_in_nacionalidad,1) AS VARCHAR) + ',
							@cd_cencosto = ' + CASE WHEN LTRIM(RTRIM(ISNULL(@gen_cd_cencosto, '')))='' THEN 'NULL' ELSE '''' + REPLACE(LTRIM(RTRIM(@gen_cd_cencosto)), '''', '''''') + '''' END + ',
							@cd_auxiliar = ''' + ISNULL(@gen_cd_auxiliar, '') + ''',
							@cd_item = ''' + ISNULL(@gen_cd_item, '') + ''',
							@id_tiposconceptfac = ' + ISNULL(CAST(@gen_id_tiposconceptfac AS VARCHAR), 'NULL') + ',
							@id_conceptofacturacion = ' + ISNULL(CAST(@gen_id_conceptofacturacion AS VARCHAR), 'NULL') + ',
							@id_tiposservicio = ' + ISNULL(CAST(@gen_id_tiposservicio AS VARCHAR), 'NULL') + ',
							@cd_tiquete = ' + ISNULL('''' + @gen_cd_tiquete + '''', 'NULL') + ',
							@id_voucherstocks = NULL,
							@cd_voucherPrefijo = NULL,
							@cd_proveedores = ''' + ISNULL(@gen_cd_proveedores, '') + ''',
							@ds_tiposervnm = ''' + ISNULL(@gen_ds_tiposservicio, '') + ''',
							@cd_prov_hotel = NULL,
							@cd_prov_car = NULL,
							@cd_prov_air = NULL,
							@ds_servicio = ''' + ISNULL(@gen_ds_servicio, '') + ''',
							@am_valorprov = ' + CAST(ISNULL(@gen_am_tarifa,0) AS VARCHAR) + ',
							@id_monedaprov = ' + ISNULL(CAST(@id_monedas_iata AS VARCHAR), 'NULL') + ',
							@ds_InfoAdicional = NULL,
							@ds_paxname = ''' + SUBSTRING(ISNULL(@gen_ds_paxname, ''), 1, 20) + ''',
							@ds_paxape = ''' + SUBSTRING(ISNULL(@gen_ds_paxape, ''), 1, 20) + ''',
							@cd_paxtype = ''' + SUBSTRING(ISNULL(@gen_ds_paxprefix, ''), 1, 3) + ''',
							@in_edad = ' + CASE WHEN ISNULL(@srv_in_edad, 0) > 0 THEN CAST(@srv_in_edad AS VARCHAR) ELSE 'NULL' END + ',
							@cd_voucher = NULL,
							@in_cantpax = ' + CAST(CASE WHEN ISNULL(@gen_in_cantpax, 0) > 0 THEN @gen_in_cantpax ELSE 1 END AS VARCHAR) + ',
							-- En Zeus ERP (dbo.Fac_Servicios):
							-- dt_salida = Check In (Fecha Inicial)
							-- dt_llegada = Check Out (Fecha Final)
							-- dt_FechaSalidaSrv = Salida del servicio (Fecha Inicial)
							-- dt_FechaLlegadaSrv = Llegada del servicio (Fecha Final)
							@dt_llegada = ' + ISNULL('''' + CONVERT(VARCHAR, @srv_checkout, 120) + '''', 'NULL') + ',
							@dt_salida = ' + ISNULL('''' + CONVERT(VARCHAR, @srv_checkin, 120) + '''', 'NULL') + ',
							@ds_destino = ''' + SUBSTRING(ISNULL(@gen_cd_destino, ''), 1, 30) + ''',
							@id_gds = '+ CAST(ISNULL(@gen_id_gds,1) AS VARCHAR) + ',
							@am_basecomisionable = ' + CAST(ISNULL(@gen_am_basecomisionable,0) AS VARCHAR) + ',
							@am_porcomision = 0,
							@id_tipoplan = ' + ISNULL(CAST(@srv_id_tipoplan AS VARCHAR), 'NULL') + ',
							@id_acomodacion = ' + ISNULL(CAST(@srv_id_acomodacion AS VARCHAR), 'NULL') + ',
							@ds_paxClasificacion = NULL,
							@in_dias = ' + CAST(@calc_dias AS VARCHAR) + ',
							@in_noches = ' + CAST(@calc_noches AS VARCHAR) + ',
							@bl_notdomicilionacional=0,
							@CodigoReserva =''' + SUBSTRING(ISNULL(@gen_ds_records,''), 1, 25) + ''',
							@AnticiposSqlStmt = NULL,
							@PaxAdicionalSqlStmt = ''' + REPLACE(ISNULL(@SrvPaxSqlStmt,''), '''', '''''') + ''', 
							@VoucherAdicionalSqlStmt = NULL,
							@id_monedas_iata = @id_monedas_iata,
							@Tcambio = @Tcambio,
							@Id_GrConcepto = NULL,
							@in_diasSrv = ' + CAST(@calc_dias AS VARCHAR) + ',
							@in_nochesSrv = ' + CAST(@calc_noches AS VARCHAR) + ',
							@OrdenGrabacion = ' + CAST(@ItemIndex AS VARCHAR) + ',
							@Id_Especialista = NULL,
							@am_porcentaje_descuento = ' + CAST(ISNULL(@gen_am_pordescuento, 0) AS VARCHAR) + ',
							@am_valor_descuento = 0,
							@ds_motivo_descuento = NULL,
							@Id_CargosDesc_Descuento = NULL,
							@dt_FechaSalidaSrv = ' + ISNULL('''' + CONVERT(VARCHAR, @srv_checkin, 120) + '''', 'NULL') + ',
							@dt_FechaLlegadaSrv = ' + ISNULL('''' + CONVERT(VARCHAR, @srv_checkout, 120) + '''', 'NULL') + ',
							@cd_localizador = NULL,
							@cd_VoucherPax = NULL,
							@am_basecomisionableprov = ' + CAST(ISNULL(@gen_am_basecomisionable,0) AS VARCHAR) + ',
							@am_porcomisionprov = 0,
							@cd_NumeFac = ' + ISNULL('''' + @gen_cd_facturaproveedor + '''', 'NULL') + ',
							@dt_VenceFac = ' + ISNULL('''' + CONVERT(VARCHAR, ISNULL(@gen_dt_fechavencimientoproveedor, ISNULL(@gen_dt_fechaexped, GETDATE())), 120) + '''', 'NULL') + ',
							@Id_AcomodacionSrv = ' + ISNULL(CAST(@srv_id_acomodacion AS VARCHAR), 'NULL') + ',
							@Id_TipoPlanSrv = ' + ISNULL(CAST(@srv_id_tipoplan AS VARCHAR), 'NULL') + ',
							@in_habitaciones = 1,
							@in_habitacionesSrv = 1,
							@SqlStmt = ''' + REPLACE(@SrvSqlStmt, '''', '''''') + ''',
							@cd_Consecutivo_variablesadicionales = ' + ISNULL('''' + @gen_cd_Consecutivo_variablesadicionales + '''', 'NULL') + ',
							@cd_confirmacion = NULL,
							@ds_confirmadopor = NULL,
							@cd_paxidentificacion = ' + ISNULL('''' + REPLACE(SUBSTRING(@srv_paxidentificacion, 1, 25), '''', '''''') + '''', 'NULL') + ',
							@bl_politicaCancelacion = 0,
							@dt_politicaCancelacion = NULL,
							@id_tipoHabitacion = ' + ISNULL(CAST(@srv_id_tipohabitacion AS VARCHAR), 'NULL') + ',
							@cd_Consecutivo_depende = ' + ISNULL('''' + @gen_cd_Consecutivo_depende + '''', 'NULL') + ',
							@id_TarjetaAsistencia = NULL,
							@id_Regiones = NULL,
							@Iden_GDS = NULL,
							@id_sys_entidades = 108,
							@ds_TipoAuto = NULL,
							@ds_Origen = NULL,
							@ds_DirOrigen = NULL,
							@ds_DirDestino = NULL,
							@ds_TipoTarifa = NULL,
							@am_ValorUSD = NULL,
							@ds_NoVuelo = NULL,
							@ds_Vehiculo = NULL,
							@ds_Placa = NULL,
							@ds_CategoriaVehiculo = NULL,
							@ds_NombreConductor = NULL,
							@ds_telefono = NULL,
							@ds_IdiomaConductor = NULL,
							@id_MonedaSrv = ' + ISNULL(CAST(@gen_id_monedaprov AS VARCHAR), 'NULL') + ',
							@id_TipoServicio = NULL,
							@id_Aerolinea = NULL,
							@am_PorFacParcial = 100,
							@ds_GDS = NULL,
							@am_basedescuento = ' + CAST(ISNULL(@gen_am_basedescuento, 0) AS VARCHAR) + ',
							@am_pordescuento = ' + CAST(ISNULL(@gen_am_pordescuento, 0) AS VARCHAR) + '; '

					END;
					SET @ItemIndex = @ItemIndex + 1;
					FETCH NEXT FROM curGenItems INTO 
						@gen_id_item, @gen_tipo_item, @gen_cd_tiquete, @gen_ds_descrip, @gen_in_nacionalidad, @gen_cd_cencosto, @gen_cd_auxiliar, @gen_cd_item, @gen_am_tarifa, @gen_am_iva, @gen_am_tua, @gen_am_comb, @gen_am_vat, @gen_am_Comision,
						@gen_ds_paxname, @gen_ds_paxape, @gen_ds_paxprefix, @gen_cd_tourcode, @gen_NumTktConj, @gen_cd_TipoTiquete, @gen_id_air, @gen_ds_itinerario, @gen_ds_itinerarioaerolinea, @gen_ds_clases, @gen_ds_Observaciones,
						@gen_am_highfare, @gen_am_lowfare, @gen_ds_solicita, @gen_ds_lapsoviaje, @gen_cd_tktrevisado, @gen_cd_PasaportePax, @gen_cd_pax_CC, @gen_am_PorFacParcial, @gen_in_cantpax, @gen_Id_Precompra,
						@gen_id_FormasPago, @gen_id_TarjetasCredito, @gen_id_sucursal, @gen_id_implante, @gen_bl_ahorro, @gen_cd_TipoTiqueteGDS, @gen_id_TiposDocumento, @gen_id_entdist, @gen_id_entvend,
						@gen_cd_destino, @gen_dt_fechaexped, @gen_id_tiqueteadores, @gen_id_gds, @gen_iden_gds, @gen_am_comisionPNR, @gen_ds_records, @gen_bl_NoCalcComision, @gen_bl_NoCalcIvaComision,
						@gen_am_basecomisionable, @gen_am_porcomision, @gen_id_tiposconceptfac, @gen_id_conceptofacturacion, @gen_id_tiposservicio, @gen_cd_proveedores, @gen_ds_servicio,
						@gen_am_valorprov, @gen_id_monedaprov, @gen_dt_llegada, @gen_dt_salida, @gen_am_pordescuento, @gen_Fecha_Salida, @gen_Fecha_Llegada, @gen_cd_facturaproveedor, @gen_dt_fechavencimientoproveedor, @gen_am_basedescuento, @gen_cd_Consecutivo_depende, @gen_cd_Consecutivo_variablesadicionales, @gen_id_referencia_origen, @gen_id_tipoproveedor, @gen_cd_tipoproveedor, @gen_ds_tipoproveedor;
				END;
				CLOSE curGenItems;
				DEALLOCATE curGenItems;
				
				-- VALIDACIÓN PREVIA DE REGLAS DE NEGOCIO Y MAESTROS ZEUS ERP
				DECLARE @ValidacionError VARCHAR(2000) = NULL;

				-- 1. Validar Cliente en Zeus ERP (por IDCLIENTE o IDTERCERO)
				IF @ValidacionError IS NULL AND NOT EXISTS (
					SELECT 1 FROM dbo.CLIENTES WITH (NOLOCK) 
					WHERE RTRIM(IDCLIENTE) = RTRIM(@cd_cliente) 
					   OR RTRIM(IDTERCERO) = RTRIM(@cd_cliente)
					   OR RTRIM(IDCLIENTE) = RTRIM(@ds_cliid)
					   OR RTRIM(IDTERCERO) = RTRIM(@ds_cliid)
				)
				BEGIN
					SET @ValidacionError = 'El Cliente ''' + RTRIM(ISNULL(@cd_cliente, '')) + ''' no existe en la tabla de Clientes (dbo.CLIENTES) de Zeus ERP.';
				END;

				-- 2. Validar Vendedor en Zeus ERP
				IF @ValidacionError IS NULL AND @cd_vendedor IS NOT NULL AND LTRIM(RTRIM(@cd_vendedor)) <> '' AND NOT EXISTS (SELECT 1 FROM dbo.MAEVENDE WITH (NOLOCK) WHERE RTRIM(IDVENDE) = RTRIM(@cd_vendedor))
				BEGIN
					SET @ValidacionError = 'El Vendedor ''' + RTRIM(@cd_vendedor) + ''' no existe en la tabla de Vendedores (dbo.MAEVENDE) de Zeus ERP.';
				END;

				-- 3. Validar Sucursal en Zeus ERP
				IF @ValidacionError IS NULL AND @id_sucursal IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.Sucursales WITH (NOLOCK) WHERE id = @id_sucursal)
				BEGIN
					SET @ValidacionError = 'La Sucursal con ID ''' + CAST(@id_sucursal AS VARCHAR) + ''' no existe en la tabla dbo.Sucursales de Zeus ERP.';
				END;

				-- 4. Validar Tiqueteador en Zeus ERP
				IF @ValidacionError IS NULL AND @id_tiqueteador IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.Tiqueteadores WITH (NOLOCK) WHERE id = @id_tiqueteador)
				BEGIN
					SET @ValidacionError = 'El Tiqueteador con ID ''' + CAST(@id_tiqueteador AS VARCHAR) + ''' no existe en la tabla dbo.Tiqueteadores de Zeus ERP.';
				END;

				-- 5. Validar Proveedores de los Ítems (por IDPROVE o IDTERCERO)
				IF @ValidacionError IS NULL
				BEGIN
					SELECT TOP 1 @ValidacionError = 'El Proveedor con NIT/Código ''' + RTRIM(ISNULL(TI.cd_proveedores, '')) + ''' asignado al ítem ''' + RTRIM(ISNULL(TI.ds_descrip, '')) + ''' no existe en la tabla dbo.PROVEEDORES de Zeus ERP.'
					FROM #TmpFacturaItems TI
					WHERE TI.id_factura = @id_facturacion
					  AND LTRIM(RTRIM(ISNULL(TI.cd_proveedores, ''))) <> ''
					  AND NOT EXISTS (
						  SELECT 1 FROM dbo.PROVEEDORES WITH (NOLOCK) 
						  WHERE RTRIM(IDPROVE) = RTRIM(TI.cd_proveedores) 
							 OR RTRIM(IDTERCERO) = RTRIM(TI.cd_proveedores)
					  );
				END;

				-- 6. Validar Tipos de Servicio de los Ítems
				IF @ValidacionError IS NULL
				BEGIN
					SELECT TOP 1 @ValidacionError = 'El Tipo de Servicio ID ''' + CAST(TI.id_tiposservicio AS VARCHAR) + ''' (ítem: ' + RTRIM(ISNULL(TI.ds_descrip, '')) + ') no existe en la tabla dbo.TiposServicios de Zeus ERP.'
					FROM #TmpFacturaItems TI
					WHERE TI.id_factura = @id_facturacion
					  AND TI.id_tiposservicio IS NOT NULL
					  AND NOT EXISTS (SELECT 1 FROM dbo.TiposServicios WITH (NOLOCK) WHERE id = TI.id_tiposservicio);
				END;

				-- 7. Validar Concepto de Facturación de los Ítems
				IF @ValidacionError IS NULL
				BEGIN
					SELECT TOP 1 @ValidacionError = 'El Concepto de Facturación ID ''' + CAST(TI.id_conceptofacturacion AS VARCHAR) + ''' (ítem: ' + RTRIM(ISNULL(TI.ds_descrip, '')) + ') no existe en la tabla dbo.ConceptoFacturacion de Zeus ERP.'
					FROM #TmpFacturaItems TI
					WHERE TI.id_factura = @id_facturacion
					  AND TI.id_conceptofacturacion IS NOT NULL
					  AND NOT EXISTS (SELECT 1 FROM dbo.ConceptoFacturacion WITH (NOLOCK) WHERE id = TI.id_conceptofacturacion);
				END;

				-- 8. Validar Variables Adicionales Exigidas por el Cliente en Zeus ERP
				IF @ValidacionError IS NULL AND OBJECT_ID('dbo.Cliente_ConfiguracionVariables', 'U') IS NOT NULL AND OBJECT_ID('dbo.VariableDefinicion', 'U') IS NOT NULL
				BEGIN
					SELECT TOP 1 @ValidacionError = 'La Variable Adicional obligatoria ''' + RTRIM(ISNULL(VD.Nombre, '')) + ''' (en ' + CASE WHEN CCV.IDEN_Maestro = 37 THEN 'Servicios' ELSE 'Tiquetes' END + ') no fue enviada o está vacía para el cliente ''' + RTRIM(@cd_cliente) + '''.'
					FROM dbo.Cliente_ConfiguracionVariables CCV WITH (NOLOCK)
					JOIN dbo.VariableDefinicion VD WITH (NOLOCK) ON VD.IDEN = CCV.Iden_Variable
					WHERE RTRIM(LTRIM(CCV.id_cliente)) = RTRIM(LTRIM(@cd_cliente))
					  AND CCV.bl_Exige = 1
					  AND (
						  -- Maestro 35: Tiquetes -> Solo validar si la factura contiene tiquetes (Aire / in_tipoitem = 1)
						  (CCV.IDEN_Maestro = 35 AND EXISTS (
							  SELECT 1 FROM #TmpFacturaItems TI 
							  WHERE TI.id_factura = @id_facturacion 
							    AND (TI.tipo_item = 'Aire' OR TI.in_tipoitem = 1)
						  ))
						  OR
						  -- Maestro 37: Servicios -> Solo validar si la factura contiene servicios (tipo_item <> 'Aire')
						  (CCV.IDEN_Maestro = 37 AND EXISTS (
							  SELECT 1 FROM #TmpFacturaItems TI 
							  WHERE TI.id_factura = @id_facturacion 
							    AND (TI.tipo_item IN ('SRV', 'Hotel', 'Auto', 'TAO') OR (TI.tipo_item <> 'Aire' AND ISNULL(TI.in_tipoitem, 0) <> 1))
						  ))
					  )
					  AND NOT EXISTS (
						  SELECT 1 FROM #VariablesAdicionales VA
						  WHERE VA.id_facturacion = @id_facturacion
						    AND RTRIM(LTRIM(VA.ds_VariableAdicional)) = RTRIM(LTRIM(VD.Nombre))
						    AND LTRIM(RTRIM(ISNULL(VA.ds_valor, ''))) <> ''
						    AND (
							    (CCV.IDEN_Maestro = 35 AND (VA.ds_maestro IN ('Tiquetes', 'FacturacionTiquetes') OR VA.in_tipoitem = 1 OR ISNULL(VA.ds_maestro, '') = ''))
							    OR
							    (CCV.IDEN_Maestro = 37 AND (VA.ds_maestro IN ('FacturacionServicios', 'Servicios') OR VA.in_tipoitem <> 1 OR ISNULL(VA.ds_maestro, '') = ''))
						    )
					  )
					  AND ISNULL(LTRIM(RTRIM(VD.DefaultVarchar)), '') = '';
				END;

				-- 9. Validar Permisos de Facturación en Zeus ERP (Proceso 93)
				IF @ValidacionError IS NULL AND OBJECT_ID('dbo.ProcesosUsuarios', 'U') IS NOT NULL
				BEGIN
					IF EXISTS (
						SELECT 1 FROM dbo.ProcesosUsuarios WITH (NOLOCK)
						WHERE id_usuario = 1 AND id_proceso = 93 AND bl_permit = 0
					)
					BEGIN
						SET @ValidacionError = 'El usuario no posee permisos suficientes en Zeus ERP para facturar (Proceso 93 - Facturación).';
					END;
				END;

				-- 10. Validar Parametrización de Transacción y Consecutivos de la Sucursal en Zeus ERP
				IF @ValidacionError IS NULL AND OBJECT_ID('dbo.ConfiguracionTransacciones', 'U') IS NOT NULL
				BEGIN
					DECLARE @chk_cfg_id INT = NULL, @chk_cfg_consec VARCHAR(20) = NULL;
					SELECT TOP 1 @chk_cfg_id = id, @chk_cfg_consec = cd_consecutivo
					FROM dbo.ConfiguracionTransacciones WITH (NOLOCK)
					WHERE id_transaccion = 2 AND id_sucursal = @id_sucursal
					  AND (id_implante = @id_implante OR (@id_implante IS NULL AND id_implante IS NULL));

					IF @chk_cfg_id IS NULL
					BEGIN
						DECLARE @nomSuc VARCHAR(100) = (SELECT TOP 1 ds_nombre FROM dbo.Sucursales WITH (NOLOCK) WHERE id = @id_sucursal);
						SET @ValidacionError = 'La Sucursal ''' + ISNULL(@nomSuc, CAST(@id_sucursal AS VARCHAR)) + ''' [ID ' + CAST(@id_sucursal AS VARCHAR) + '] no tiene parametrizada la transacción de Facturación en Zeus ERP (dbo.ConfiguracionTransacciones). Debe solicitar al administrador del sistema parametrizar la transacción.';
					END
					ELSE IF @chk_cfg_consec = '99999999'
					BEGIN
						SET @ValidacionError = 'El consecutivo de Facturación para la Sucursal [ID ' + CAST(@id_sucursal AS VARCHAR) + '] ha llegado al límite máximo en Zeus ERP. Consulte al administrador.';
					END;
				END;

				-- 11. Validar Rango de Numeración y Vencimiento de Resolución de Facturación
				IF @ValidacionError IS NULL AND OBJECT_ID('dbo.Sucursales', 'U') IS NOT NULL
				BEGIN
					DECLARE @v_num_ini NUMERIC(18,0), @v_num_fin NUMERIC(18,0), @v_bl_sin_res BIT;
					IF @id_implante IS NOT NULL AND @id_implante > 0 AND OBJECT_ID('dbo.Implantes', 'U') IS NOT NULL
					BEGIN
						SELECT @v_num_ini = in_num_inicial, @v_num_fin = in_num_final, @v_bl_sin_res = bl_facturarsinresolucion
						FROM dbo.Implantes WITH (NOLOCK) WHERE id = @id_implante;
					END;
					IF @v_num_ini IS NULL OR (@v_num_ini <= 0 AND @v_num_fin <= 0)
					BEGIN
						SELECT @v_num_ini = in_num_inicial, @v_num_fin = in_num_final, @v_bl_sin_res = bl_facturarsinresolucion
						FROM dbo.Sucursales WITH (NOLOCK) WHERE id = @id_sucursal;
					END;
					
					IF ISNULL(@v_bl_sin_res, 0) = 0 AND (ISNULL(@v_num_ini, 0) <= 0 OR ISNULL(@v_num_fin, 0) <= 0)
					BEGIN
						SET @ValidacionError = 'La Sucursal [ID ' + CAST(@id_sucursal AS VARCHAR) + '] no tiene configurado un rango de numeración autorizado en Zeus ERP y no tiene habilitada la opción de facturar sin resolución.';
					END;
				END;

				IF @ValidacionError IS NULL AND OBJECT_ID('dbo.resoluciones', 'U') IS NOT NULL
				BEGIN
					SELECT TOP 1 @ValidacionError = 'La resolución de Facturación N° ''' + RTRIM(ISNULL(r.ds_num_resolucion, '')) + ''' de la Sucursal ''' + ISNULL(s.ds_nombre, CAST(@id_sucursal AS VARCHAR)) + ''' está vencida desde ' + CONVERT(VARCHAR, r.dt_Fechavencimiento, 111) + '. Verifique la parametrización en el maestro de resoluciones de Zeus ERP.'
					FROM dbo.resoluciones r WITH (NOLOCK)
					JOIN dbo.Sucursales s WITH (NOLOCK) ON s.id = r.id_sucursal
					WHERE r.id_sucursal = @id_sucursal
					  AND (r.id_implante = @id_implante OR (r.id_implante IS NULL AND @id_implante IS NULL))
					  AND r.bl_activa = 1
					  AND r.dt_Fechavencimiento IS NOT NULL
					  AND r.dt_Fechavencimiento < GETDATE()
					  AND r.bl_nopermitirvencidas = 1;
				END;

				-- Si hubo un error de validación previa, detener y retornar mensaje claro de inmediato
				IF @ValidacionError IS NOT NULL
				BEGIN
					SET @FacturaEstado = 1;
					SET @FacturaRespuesta = '❌ Error de Parametrización Zeus ERP: ' + @ValidacionError;
					INSERT INTO @LogResults (invoiceId, success, message)
					VALUES (@id_facturacion, 0, @FacturaRespuesta);

					FETCH NEXT FROM curInvoices INTO @id_facturacion, @cd_fuente, @cd_serie, @cd_consecutivo;
					CONTINUE;
				END;

				BEGIN TRY
					DECLARE @ReturnCode INT;
					DECLARE @FacturaExecSqlStmt NVARCHAR(MAX);
					DECLARE @MaxFacIdBefore INT = ISNULL((SELECT MAX(id) FROM dbo.fac_factura WITH (NOLOCK)), 0);

					-- Resolver IDCLIENTE (Código Cliente) e IDTERCERO (NIT/Tercero) desde dbo.CLIENTES
					DECLARE @cd_cliente_real VARCHAR(25) = NULL;
					DECLARE @cd_tercero_real VARCHAR(25) = NULL;

					SELECT TOP 1 
						@cd_cliente_real = NULLIF(RTRIM(LTRIM(IDCLIENTE)), ''),
						@cd_tercero_real = NULLIF(RTRIM(LTRIM(IDTERCERO)), '')
					FROM dbo.CLIENTES WITH (NOLOCK)
					WHERE RTRIM(IDCLIENTE) = RTRIM(@cd_cliente) 
					   OR RTRIM(IDTERCERO) = RTRIM(@cd_cliente)
					   OR RTRIM(IDCLIENTE) = RTRIM(@ds_cliid)
					   OR RTRIM(IDTERCERO) = RTRIM(@ds_cliid);

					IF @cd_cliente_real IS NOT NULL
						SET @cd_cliente = @cd_cliente_real;

					IF @cd_tercero_real IS NULL OR @cd_tercero_real = ''
						SET @cd_tercero_real = @cd_cliente;

					DECLARE @ZML_VariablesStr VARCHAR(MAX) = NULL;
					
					-- 1. Variables explícitas desde el XML
					SELECT 
						@ZML_VariablesStr = COALESCE(@ZML_VariablesStr + ' UNION ALL ', '') + 
						'SELECT ' + ISNULL('''' + REPLACE(
							CASE 
								WHEN FI.tipo_item = 'Aire' THEN ISNULL(NULLIF(FI.cd_tiquete, ''), VA.cd_codigo)
								ELSE ISNULL(NULLIF(FI.cd_Consecutivo_variablesadicionales, ''), VA.cd_codigo)
							END, '''', '''''') + '''', 'NULL') + ' AS cd_items, NULL AS ds_Items, ' + 
						ISNULL('''' + REPLACE(VA.ds_maestro, '''', '''''') + '''', 'NULL') + ' AS ds_Maestro, ' + 
						ISNULL('''' + REPLACE(VA.ds_VariableAdicional, '''', '''''') + '''', 'NULL') + ' AS ds_Variable, ' + 
						ISNULL('''' + REPLACE(VA.ds_valor, '''', '''''') + '''', 'NULL') + ' AS ds_Valor, ' +
						ISNULL('''' + REPLACE(@cd_cliente, '''', '''''') + '''', 'NULL') + ' AS id_Clientes'
					FROM #VariablesAdicionales VA
					LEFT JOIN #TmpFacturaItems FI ON FI.id_item = VA.id_item AND FI.id_factura = VA.id_facturacion
					WHERE VA.id_facturacion = @id_facturacion;

					-- 2. Variables exigidas por el cliente en Zeus ERP para Servicios (IDEN_Maestro = 37 / FacturacionServicios)
					SELECT 
						@ZML_VariablesStr = COALESCE(@ZML_VariablesStr + ' UNION ALL ', '') + 
						'SELECT ' + ISNULL('''' + REPLACE(FI.cd_Consecutivo_variablesadicionales, '''', '''''') + '''', 'NULL') + ' AS cd_items, NULL AS ds_Items, ''FacturacionServicios'' AS ds_Maestro, ' + 
						ISNULL('''' + REPLACE(VD.Nombre, '''', '''''') + '''', 'NULL') + ' AS ds_Variable, ' + 
						'ISNULL(NULLIF(''' + REPLACE(ISNULL(VD.DefaultVarchar, 'N/A'), '''', '''''') + ''', ''''), ''N/A'') AS ds_Valor, ' +
						ISNULL('''' + REPLACE(@cd_cliente, '''', '''''') + '''', 'NULL') + ' AS id_Clientes'
					FROM #TmpFacturaItems FI
					CROSS JOIN dbo.Cliente_ConfiguracionVariables CCV
					JOIN dbo.VariableDefinicion VD ON VD.IDEN = CCV.Iden_Variable
					WHERE FI.id_factura = @id_facturacion 
					  AND (FI.tipo_item IN ('SRV', 'Hotel', 'Auto', 'TAO') OR (FI.tipo_item <> 'Aire' AND ISNULL(FI.in_tipoitem, 0) <> 1))
					  AND CCV.IDEN_Maestro = 37
					  AND RTRIM(LTRIM(CCV.id_cliente)) = RTRIM(LTRIM(@cd_cliente))
					  AND CCV.bl_Exige = 1
					  AND NOT EXISTS (
						  SELECT 1 FROM #VariablesAdicionales VA 
						  WHERE VA.id_facturacion = @id_facturacion 
						    AND VA.cd_codigo = FI.cd_Consecutivo_variablesadicionales
						    AND VA.ds_VariableAdicional = VD.Nombre
					  );

					-- 3. Variables exigidas por el cliente en Zeus ERP para Tiquetes (IDEN_Maestro = 35 / FacturacionTiquetes)
					SELECT 
						@ZML_VariablesStr = COALESCE(@ZML_VariablesStr + ' UNION ALL ', '') + 
						'SELECT ' + ISNULL('''' + REPLACE(FI.cd_tiquete, '''', '''''') + '''', 'NULL') + ' AS cd_items, NULL AS ds_Items, ''FacturacionTiquetes'' AS ds_Maestro, ' + 
						ISNULL('''' + REPLACE(VD.Nombre, '''', '''''') + '''', 'NULL') + ' AS ds_Variable, ' + 
						'ISNULL(NULLIF(''' + REPLACE(ISNULL(VD.DefaultVarchar, 'N/A'), '''', '''''') + ''', ''''), ''N/A'') AS ds_Valor, ' +
						ISNULL('''' + REPLACE(@cd_cliente, '''', '''''') + '''', 'NULL') + ' AS id_Clientes'
					FROM #TmpFacturaItems FI
					CROSS JOIN dbo.Cliente_ConfiguracionVariables CCV
					JOIN dbo.VariableDefinicion VD ON VD.IDEN = CCV.Iden_Variable
					WHERE FI.id_factura = @id_facturacion 
					  AND (FI.tipo_item = 'Aire' OR FI.in_tipoitem = 1)
					  AND CCV.IDEN_Maestro = 35
					  AND RTRIM(LTRIM(CCV.id_cliente)) = RTRIM(LTRIM(@cd_cliente))
					  AND CCV.bl_Exige = 1
					  AND NOT EXISTS (
						  SELECT 1 FROM #VariablesAdicionales VA 
						  WHERE VA.id_facturacion = @id_facturacion 
						    AND VA.cd_codigo = FI.cd_tiquete
						    AND VA.ds_VariableAdicional = VD.Nombre
					  );

					SET @FacturaExecSqlStmt = N'
						EXEC @ReturnCode = dbo.spza_Factura_Crear' + CHAR(13) + CHAR(10) +
							'@id_usuario = 1,' + CHAR(13) + CHAR(10) +
							'@id_sucursal = ' + ISNULL(CAST(@id_sucursal AS VARCHAR), 'NULL') + ',' + CHAR(13) + CHAR(10) +
							'@id_implante = ' + ISNULL(CAST(@id_implante AS VARCHAR), 'NULL') + ',' + CHAR(13) + CHAR(10) +
							'@dt_fechacont = ' + ISNULL('''' + CONVERT(VARCHAR, @FechaCont, 120) + '''', 'NULL') + ',' + CHAR(13) + CHAR(10) +
							'@dt_vence = ' + ISNULL('''' + CONVERT(VARCHAR, @FechaCont, 120) + '''', 'NULL') + ',' + CHAR(13) + CHAR(10) +
							'@cd_tercero_codigo = ' + ISNULL('''' + SUBSTRING(REPLACE(@cd_tercero_real, '''', ''''''), 1, 25) + '''', 'NULL') + ',' + CHAR(13) + CHAR(10) +
							'@ds_tercero_nombre = ' + ISNULL('''' + SUBSTRING(REPLACE(@ds_cliname, '''', ''''''), 1, 250) + '''', 'NULL') + ',' + CHAR(13) + CHAR(10) +
							'@cd_cliente_codigo = ' + ISNULL('''' + SUBSTRING(REPLACE(@cd_cliente, '''', ''''''), 1, 25) + '''', 'NULL') + ',' + CHAR(13) + CHAR(10) +
							'@ds_cliente_nombre = ' + ISNULL('''' + SUBSTRING(REPLACE(@ds_cliname, '''', ''''''), 1, 250) + '''', 'NULL') + ',' + CHAR(13) + CHAR(10) +
							'@ds_cliente_dir = ' + ISNULL('''' + SUBSTRING(REPLACE(@ds_clidir, '''', ''''''), 1, 250) + '''', 'NULL') + ',' + CHAR(13) + CHAR(10) +
							'@ds_cliente_ciudad = ' + ISNULL('''' + SUBSTRING(REPLACE(@ds_clicity, '''', ''''''), 1, 40) + '''', 'NULL') + ',' + CHAR(13) + CHAR(10) +
							'@ds_cliente_tel = ' + ISNULL('''' + SUBSTRING(REPLACE(@ds_clitel, '''', ''''''), 1, 25) + '''', 'NULL') + ',' + CHAR(13) + CHAR(10) +
							'@ds_cliente_dirdesp = ' + ISNULL('''' + SUBSTRING(REPLACE(@ds_clidir, '''', ''''''), 1, 250) + '''', 'NULL') + ',' + CHAR(13) + CHAR(10) +
							'@ds_cliente_email = ' + ISNULL('''' + SUBSTRING(REPLACE(@ds_ClienteEmail, '''', ''''''), 1, 60) + '''', 'NULL') + ',' + CHAR(13) + CHAR(10) +
							'@ds_cliente_contacto = ' + ISNULL('''' + SUBSTRING(REPLACE(@ds_cliname, '''', ''''''), 1, 40) + '''', 'NULL') + ',' + CHAR(13) + CHAR(10) +
							'@ds_cliente_contacto_email = ' + ISNULL('''' + SUBSTRING(REPLACE(@ds_ClienteEmail, '''', ''''''), 1, 60) + '''', 'NULL') + ',' + CHAR(13) + CHAR(10) +
							'@id_monedas_iata = ' + ISNULL(CAST(@id_monedas_iata AS VARCHAR), 'NULL') + ',' + CHAR(13) + CHAR(10) +
							'@cd_vendedor = ' + ISNULL('''' + SUBSTRING(REPLACE(@cd_vendedor, '''', ''''''), 1, 3) + '''', 'NULL') + ',' + CHAR(13) + CHAR(10) +
							'@id_tiqueteador = ' + ISNULL(CAST(@id_tiqueteador AS VARCHAR), 'NULL') + ',' + CHAR(13) + CHAR(10) +
							'@bn_anexo = NULL,' + CHAR(13) + CHAR(10) +
							'@Tcambio = ' + ISNULL(CAST(@am_TasaCambio AS VARCHAR), 'NULL') + ',' + CHAR(13) + CHAR(10) +
							'@am_tcambiousd = ' + ISNULL(CAST(@am_tcambiousd AS VARCHAR), 'NULL') + ',' + CHAR(13) + CHAR(10) +
							'@id_tipoventa = ' + ISNULL(CAST(@id_tipoventa AS VARCHAR), 'NULL') + ',' + CHAR(13) + CHAR(10) +
							'@ds_num_resolucion = '''',' + CHAR(13) + CHAR(10) +
							'@in_num_inicial = 0,' + CHAR(13) + CHAR(10) +
							'@in_num_final = 0,' + CHAR(13) + CHAR(10) +
							'@ds_numeracion_autorizada = NULL,' + CHAR(13) + CHAR(10) +
							'@dt_fecha_resolucion = NULL,' + CHAR(13) + CHAR(10) +
							'@CodigoArchivoFisico = '''',' + CHAR(13) + CHAR(10) +
							'@ds_Observacion = ' + ISNULL('''' + REPLACE(@ds_Observaciones, '''', '''''') + '''', 'NULL') + ',' + CHAR(13) + CHAR(10) +
							'@ds_Campo_libre1 = NULL,' + CHAR(13) + CHAR(10) +
							'@ds_Campo_libre2 = NULL,' + CHAR(13) + CHAR(10) +
							'@cd_fuente_Reemplaza = NULL,' + CHAR(13) + CHAR(10) +
							'@cd_serie_Reemplaza = NULL,' + CHAR(13) + CHAR(10) +
							'@cd_consecutivo_Reemplaza = NULL,' + CHAR(13) + CHAR(10) +
							'@ds_Actividad_Economica = NULL,' + CHAR(13) + CHAR(10) +
							'@ds_Tarifa_ICA = NULL,' + CHAR(13) + CHAR(10) +
							'@SqlStmt = ' + ISNULL('''' + REPLACE(@SqlStmt, '''', '''''') + '''', 'NULL') + ',' + CHAR(13) + CHAR(10) +
							'@AnticiposSqlStmt = NULL,' + CHAR(13) + CHAR(10) +
							'@TotalFactura = ' + ISNULL(CAST(@ValorFactura AS VARCHAR), 'NULL') + ',' + CHAR(13) + CHAR(10) +
							'@TotalCupoCreditoCliente = 0,' + CHAR(13) + CHAR(10) +
							'@bl_BloqueoCupoCredito = 0,' + CHAR(13) + CHAR(10) +
							'@bl_generadaauto = 1,' + CHAR(13) + CHAR(10) +
							'@ds_CotizacionesId = NULL,' + CHAR(13) + CHAR(10) +
							'@Id_Cierre = NULL,' + CHAR(13) + CHAR(10) +
							'@cd_TipoFact = ''FA'',' + CHAR(13) + CHAR(10) +
							'@id_fac_remisionRelacionada = NULL,' + CHAR(13) + CHAR(10) +
							'@id_fac_facturaRelacionada = NULL,' + CHAR(13) + CHAR(10) +
							'@ds_DescripcionFac = ' + ISNULL('''' + REPLACE(@ds_descripcion, '''', '''''') + '''', 'NULL') + ',' + CHAR(13) + CHAR(10) +
							'@bl_nocont = 0,' + CHAR(13) + CHAR(10) +
							'@ProductosSqlStmt = NULL,' + CHAR(13) + CHAR(10) +
							'@cd_CF_TipoComprobante = NULL,' + CHAR(13) + CHAR(10) +
							'@id_Licitacion = ' + ISNULL(CAST(@cd_licitacion AS VARCHAR), 'NULL') + ',' + CHAR(13) + CHAR(10) +
							'@ValorFactura = ' + ISNULL(CAST(@ValorFactura AS VARCHAR), 'NULL') + ',' + CHAR(13) + CHAR(10) +
							'@id_Especialista = NULL,' + CHAR(13) + CHAR(10) +
							'@id_tiqueteador_Facturador = NULL,' + CHAR(13) + CHAR(10) +
							'@id_TipoFormaPagoProveedor = NULL,' + CHAR(13) + CHAR(10) +
							'@id_MedioReservacion = NULL,' + CHAR(13) + CHAR(10) +
							'@bl_refacturacion = 0,' + CHAR(13) + CHAR(10) +
							'@bl_comisiona = 0,' + CHAR(13) + CHAR(10) +
							'@cd_fuente_factura = NULL,' + CHAR(13) + CHAR(10) +
							'@cd_serie_factura = NULL,' + CHAR(13) + CHAR(10) +
							'@cd_consecutivo_factura = NULL,' + CHAR(13) + CHAR(10) +
							'@id_NotasAerolinea = NULL,' + CHAR(13) + CHAR(10) +
							'@bl_interface = 0,' + CHAR(13) + CHAR(10) +
							'@id_evento = NULL,' + CHAR(13) + CHAR(10) +
							'@bl_NoEnviarFacElectronica = 0,' + CHAR(13) + CHAR(10) +
							'@bl_DescontarComisionCxP = 0,' + CHAR(13) + CHAR(10) +
							'@ds_num_resolucion_Adicional = '''',' + CHAR(13) + CHAR(10) +
							'@id_fac_facturaRefacturacion = NULL,' + CHAR(13) + CHAR(10) +
							'@bl_refacturacion_contabilizar_saldos = 0,' + CHAR(13) + CHAR(10) +
							'@ZML_VariablesXML = @ZML_VariablesXML,' + CHAR(13) + CHAR(10) +
							'@bl_FormatoResumidoFactElectro = 0,' + CHAR(13) + CHAR(10) +
							'@bl_ExigeAdjuntoFactElectro = 0,' + CHAR(13) + CHAR(10) +
							'@bl_omitir_Validar_IVA_facturacion = 0,' + CHAR(13) + CHAR(10) +
							'@ZML_AjusteIvaXML = NULL;';
					
					EXEC sp_executesql @FacturaExecSqlStmt, 
						N'@ZML_VariablesXML VARCHAR(MAX), @FacturaRespuesta VARCHAR(8000) OUTPUT, @ReturnCode INT OUTPUT', 
						@ZML_VariablesXML = @ZML_VariablesStr,
						@FacturaRespuesta = @FacturaRespuesta OUTPUT, 
						@ReturnCode = @ReturnCode OUTPUT;
					
					DECLARE @RespXml XML = NULL;
					DECLARE @RespEstado INT = NULL;
					DECLARE @RespTexto NVARCHAR(MAX) = NULL;

					IF @FacturaRespuesta IS NOT NULL AND CHARINDEX('<', @FacturaRespuesta) > 0
					BEGIN
						BEGIN TRY
							SET @RespXml = CAST(@FacturaRespuesta AS XML);
							SELECT TOP 1 
								@RespEstado = T.c.value('(Estado)[1]', 'INT'),
								@RespTexto = T.c.value('(Texto)[1]', 'NVARCHAR(MAX)')
							FROM @RespXml.nodes('//Resultado') T(c);
						END TRY
						BEGIN CATCH
						END CATCH;
					END;

					IF @RespEstado IS NOT NULL AND @RespEstado <> 0
					BEGIN
						SET @FacturaEstado = 1;
						SET @ReturnCode = @RespEstado;
						SET @FacturaRespuesta = ISNULL(@RespTexto, @FacturaRespuesta);
					END
					ELSE IF @ReturnCode = 0
					BEGIN
						SET @FacturaEstado = 0;

						-- Consultar el último registro recién creado en Zeus ERP fac_factura
						DECLARE @NewZeusFacId INT = NULL;
						DECLARE @resFuente VARCHAR(10) = NULL;
						DECLARE @resSerie VARCHAR(10) = NULL;
						DECLARE @resConsecutivo VARCHAR(20) = NULL;

						SELECT TOP 1 
							@NewZeusFacId = id,
							@resFuente = LTRIM(RTRIM(cd_fuente)),
							@resSerie = LTRIM(RTRIM(cd_serie)),
							@resConsecutivo = LTRIM(RTRIM(cd_consecutivo))
						FROM dbo.fac_factura WITH (NOLOCK)
						WHERE id > @MaxFacIdBefore
						ORDER BY id ASC;

						IF @NewZeusFacId IS NOT NULL AND @resConsecutivo IS NOT NULL
						BEGIN
							IF @resFuente IS NULL SET @resFuente = ISNULL(NULLIF(LTRIM(RTRIM(@cd_fuente)), ''), '55');
							IF @resSerie IS NULL SET @resSerie = ISNULL(NULLIF(LTRIM(RTRIM(@cd_serie)), ''), '33');

							-- Inserción por lote directa en FacturaProveedor en Zeus ERP (Set-based)
							INSERT INTO dbo.FacturaProveedor (
								id_fac_factura, id_fac_remision, cd_FacturaProveedor, cd_NCFProveedor, cd_Proveedor, dt_fecha, dt_fechaFacturaProveedor
							)
							SELECT DISTINCT 
								@NewZeusFacId, 
								NULL, 
								SUBSTRING(LTRIM(RTRIM(TI.cd_facturaproveedor)), 1, 25), 
								SUBSTRING(LTRIM(RTRIM(TI.cd_facturaproveedor)), 1, 25), 
								SUBSTRING(LTRIM(RTRIM(TI.cd_proveedores)), 1, 10), 
								GETDATE(), 
								ISNULL(TI.dt_fechavencimientoproveedor, GETDATE())
							FROM #TmpFacturaItems TI
							WHERE TI.id_factura = @id_facturacion
							  AND LTRIM(RTRIM(ISNULL(TI.cd_facturaproveedor, ''))) <> ''
							  AND LTRIM(RTRIM(ISNULL(TI.cd_proveedores, ''))) <> ''
							  AND NOT EXISTS (
								  SELECT 1 FROM dbo.FacturaProveedor FP WITH (NOLOCK)
								  WHERE FP.id_fac_factura = @NewZeusFacId 
								    AND FP.cd_FacturaProveedor = SUBSTRING(LTRIM(RTRIM(TI.cd_facturaproveedor)), 1, 25)
							  );
							
							-- Actualizar registro local de Invoices si la tabla existe en la BD activa (Korex local)
							DECLARE @numInterno VARCHAR(50) = NULL;
							IF OBJECT_ID('dbo.Invoices', 'U') IS NOT NULL
							BEGIN
								UPDATE dbo.[Invoices]
								SET 
									fuente = @resFuente,
									serie = @resSerie,
									consecutivo = @resConsecutivo,
									state = 'EXPORTED'
								WHERE id = @id_facturacion;

								SELECT TOP 1 @numInterno = ISNULL(internalNumber, CAST(id AS VARCHAR)) FROM dbo.[Invoices] WHERE id = @id_facturacion;
							END;

							SET @FacturaRespuesta = '✅ Factura ' + ISNULL(@numInterno, CAST(@id_facturacion AS VARCHAR)) + ' (Zeus ERP N° ' + ISNULL(@resFuente, '') + '-' + ISNULL(@resSerie, '') + '-' + ISNULL(@resConsecutivo, '') + '): Exportada e inyectada correctamente a Zeus ERP.';
						END
						ELSE
						BEGIN
							SET @FacturaEstado = 1;
							SET @ReturnCode = 1;
							IF @RespTexto IS NOT NULL AND LTRIM(RTRIM(@RespTexto)) <> ''
								SET @FacturaRespuesta = @RespTexto;
							ELSE IF @FacturaRespuesta IS NULL OR LTRIM(RTRIM(@FacturaRespuesta)) = ''
								SET @FacturaRespuesta = 'Error: spza_Factura_Crear no generó un nuevo registro en fac_factura de Zeus ERP.';
						END
					END
					ELSE
					BEGIN
						SET @FacturaEstado = 1;
						IF @RespTexto IS NOT NULL AND LTRIM(RTRIM(@RespTexto)) <> ''
							SET @FacturaRespuesta = @RespTexto;
						ELSE IF @FacturaRespuesta IS NOT NULL AND LTRIM(RTRIM(@FacturaRespuesta)) <> '' AND @FacturaRespuesta NOT LIKE '%Código de retorno%'
							SET @FacturaRespuesta = @FacturaRespuesta;
						ELSE
						BEGIN
							-- Diagnóstico dinámico automático de causa raíz (consultas directas a tablas de Zeus ERP sin alterar transacciones)
							DECLARE @diagReason NVARCHAR(1000) = NULL;

							IF @diagReason IS NULL AND OBJECT_ID('dbo.ConfiguracionTransacciones', 'U') IS NOT NULL
							BEGIN
								IF NOT EXISTS (
									SELECT 1 FROM dbo.ConfiguracionTransacciones WITH (NOLOCK)
									WHERE id_transaccion = 2 AND id_sucursal = @id_sucursal
									  AND (id_implante = @id_implante OR (@id_implante IS NULL AND id_implante IS NULL))
								)
								BEGIN
									SET @diagReason = 'La Sucursal [ID ' + CAST(@id_sucursal AS VARCHAR) + '] no tiene parametrizada la transacción de Facturación en Zeus ERP (dbo.ConfiguracionTransacciones). Debe solicitar al administrador del sistema parametrizar la transacción.';
								END;
							END;

							IF @diagReason IS NULL AND OBJECT_ID('dbo.Sucursales', 'U') IS NOT NULL
							BEGIN
								DECLARE @d_num_ini NUMERIC(18,0), @d_num_fin NUMERIC(18,0), @d_bl_sin_res BIT;
								IF @id_implante IS NOT NULL AND @id_implante > 0 AND OBJECT_ID('dbo.Implantes', 'U') IS NOT NULL
								BEGIN
									SELECT @d_num_ini = in_num_inicial, @d_num_fin = in_num_final, @d_bl_sin_res = bl_facturarsinresolucion
									FROM dbo.Implantes WITH (NOLOCK) WHERE id = @id_implante;
								END;
								IF @d_num_ini IS NULL OR (@d_num_ini <= 0 AND @d_num_fin <= 0)
								BEGIN
									SELECT @d_num_ini = in_num_inicial, @d_num_fin = in_num_final, @d_bl_sin_res = bl_facturarsinresolucion
									FROM dbo.Sucursales WITH (NOLOCK) WHERE id = @id_sucursal;
								END;
								IF ISNULL(@d_bl_sin_res, 0) = 0 AND (ISNULL(@d_num_ini, 0) <= 0 OR ISNULL(@d_num_fin, 0) <= 0)
								BEGIN
									SET @diagReason = 'La Sucursal [ID ' + CAST(@id_sucursal AS VARCHAR) + '] no tiene configurado un rango de numeración autorizado en Zeus ERP (dbo.Sucursales / dbo.resoluciones).';
								END;
							END;

							IF @diagReason IS NULL AND @id_implante IS NOT NULL AND OBJECT_ID('dbo.Implantes', 'U') IS NOT NULL
							BEGIN
								IF NOT EXISTS (SELECT 1 FROM dbo.Implantes WITH (NOLOCK) WHERE id = @id_implante AND id_sucursal = @id_sucursal)
									SET @diagReason = 'El Implante ID ' + CAST(@id_implante AS VARCHAR) + ' no está asociado a la Sucursal ID ' + CAST(@id_sucursal AS VARCHAR) + ' en Zeus ERP';
							END;

							IF @diagReason IS NULL AND OBJECT_ID('dbo.ProcesosUsuarios', 'U') IS NOT NULL
							BEGIN
								IF EXISTS (
									SELECT 1 FROM dbo.ProcesosUsuarios WITH (NOLOCK)
									WHERE id_usuario = 1 AND id_proceso = 93 AND bl_permit = 0
								)
								BEGIN
									SET @diagReason = 'El usuario no posee permisos suficientes en Zeus ERP (Proceso 93 - Facturación)';
								END;
							END;

							SET @FacturaRespuesta = '❌ Error en dbo.spza_Factura_Crear (Código de retorno: ' + CAST(ISNULL(@ReturnCode, 1) AS VARCHAR) + ')' + 
								CASE WHEN @diagReason IS NOT NULL THEN ' ➔ Causa identificada: ' + @diagReason ELSE '' END;
						END;
						SET @FacturaRespuesta = @FacturaRespuesta + CHAR(13) + CHAR(10) + '--- DYNAMIC EXECUTION TRACE ---' + CHAR(13) + CHAR(10) + ISNULL(@FacturaExecSqlStmt, '');
					END
				END TRY
				BEGIN CATCH
					SET @FacturaEstado = 1;
					DECLARE @ErrNum INT = ERROR_NUMBER();
					DECLARE @ErrLine INT = ERROR_LINE();
					DECLARE @ErrMsg NVARCHAR(4000) = ERROR_MESSAGE();
					DECLARE @ErrProc NVARCHAR(128) = ERROR_PROCEDURE();
					SET @FacturaRespuesta = '❌ Error ' + CAST(@ErrNum AS VARCHAR) + ' (Línea ' + CAST(@ErrLine AS VARCHAR) + ' en ' + ISNULL(@ErrProc, 'spFacturaCrear') + '): ' + ISNULL(@ErrMsg, 'Error no especificado') + CHAR(13) + CHAR(10) + '--- DYNAMIC EXECUTION TRACE ---' + CHAR(13) + CHAR(10) + ISNULL(@FacturaExecSqlStmt, '');
				END CATCH
				-- Collect log result
				INSERT INTO @LogResults (invoiceId, success, message)
				VALUES (@id_facturacion, CASE WHEN @FacturaEstado = 0 THEN 1 ELSE 0 END, @FacturaRespuesta);

				FETCH NEXT FROM curInvoices INTO @id_facturacion, @cd_fuente, @cd_serie, @cd_consecutivo;
			END;

			CLOSE curInvoices;
			DEALLOCATE curInvoices;
			
			IF @@TRANCOUNT > 0
				COMMIT TRANSACTION;
			
			SELECT invoiceId, success, message FROM @LogResults;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;

        DECLARE 
            @ErrorMessage NVARCHAR(4000),
            @ErrorSeverity INT,
            @ErrorState INT,
            @ErrorLine INT,
            @ErrorNumber INT,
            @ErrorProc NVARCHAR(128);

        SELECT 
            @ErrorMessage = ERROR_MESSAGE(),
            @ErrorSeverity = ERROR_SEVERITY(),
            @ErrorState = ERROR_STATE(),
            @ErrorLine = ERROR_LINE(),
            @ErrorNumber = ERROR_NUMBER(),
            @ErrorProc = ERROR_PROCEDURE();

        DECLARE @FullErrorMsg NVARCHAR(4000) = '❌ Error ' + CAST(ISNULL(@ErrorNumber,0) AS NVARCHAR) + ' (Línea ' + CAST(ISNULL(@ErrorLine,0) AS NVARCHAR) + ' de ' + ISNULL(@ErrorProc, 'spFacturacionesCrear') + '): ' + ISNULL(@ErrorMessage, 'Error no especificado');

        RAISERROR (@FullErrorMsg, @ErrorSeverity, @ErrorState);
    END CATCH
END
GO