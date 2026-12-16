@echo off
title Activador de Licencia - Korex Agencias

echo ================================================================
echo           ACTIVADOR DE LICENCIA DEL SISTEMA KOREX             
echo ================================================================
echo.

node "%~dp0scripts\activar-licencia.js" %*
set "LIC_RESULT=%ERRORLEVEL%"
echo.
if "%~1"=="" pause
exit /b %LIC_RESULT
