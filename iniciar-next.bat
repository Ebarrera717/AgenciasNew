@echo off
chcp 65001 > nul
title Servidor Next.js - AgenciasNew Platform
cd /d "%~dp0"

IF NOT EXIST package.json (
  echo ERROR: No se encontro package.json
  pause
  exit /b 1
)

echo ==========================================================
echo        PLATAFORMA AGENCIASNEW - INICIO DE SERVIDOR        
echo ==========================================================
echo.
echo  [1] Continuar con la configuracion actual de .env (Recomendado)
echo  [2] Activar SQL Server (Sin alterar credenciales de .env)
echo  [3] Activar PostgreSQL (Sin alterar credenciales de .env)
echo  [4] Abrir Asistente de Configuracion (.env)
echo  [5] Limpiar cache .next + regenerar Prisma e iniciar (solo si hay error 404)
echo.
set DB_CHOICE=1
set /p DB_CHOICE="Seleccione una opcion [1-5, por defecto 1]: "

set CLEAN_CACHE=0
if "%DB_CHOICE%"=="2" goto SWITCH_SQLSERVER
if "%DB_CHOICE%"=="3" goto SWITCH_POSTGRES
if "%DB_CHOICE%"=="4" goto OPEN_CONFIG
if "%DB_CHOICE%"=="5" (
  set CLEAN_CACHE=1
  goto START_CURRENT
)
goto START_CURRENT

:SWITCH_SQLSERVER
echo.
echo Cambiando motor a SQL Server...
call node scripts/select_db_provider.js sqlserver
goto START_CURRENT

:SWITCH_POSTGRES
echo.
echo Cambiando motor a PostgreSQL...
call node scripts/select_db_provider.js postgresql
goto START_CURRENT

:OPEN_CONFIG
call "%~dp0Configurar_Env.bat"
goto START_CURRENT

:START_CURRENT
IF "%CLEAN_CACHE%"=="1" goto CLEAN_START
IF NOT EXIST "node_modules\.prisma\client" (
  echo.
  echo Generando cliente Prisma inicial...
  call npx prisma generate
)
goto RUN_SERVER

:CLEAN_START
echo.
echo Sincronizando modelos Prisma...
call npx prisma generate
echo.
echo Limpiando cache previa .next para evitar errores 404...
IF EXIST ".next" (
  rmdir /s /q ".next"
  IF EXIST ".next" (
    echo [AVISO] Algunos archivos de .next estaban en uso; cierre otras consolas de Next.js si persiste un 404.
  ) ELSE (
    echo Cache .next limpiada correctamente.
  )
)

:RUN_SERVER
echo.
echo Iniciando servidor Next.js en Puerto 3001...
call npm run dev -- -p 3001

IF %ERRORLEVEL% NEQ 0 (
  echo.
  echo Error al iniciar el servidor Next.js
  pause
)
