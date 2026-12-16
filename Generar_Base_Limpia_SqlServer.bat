@echo off
title Generador de Base de Datos Limpia SQL Server - KoreX
cd /d "%~dp0"
echo ================================================================
echo   GENERADOR DE BASE DE DATOS LIMPIA SQL SERVER - KOREX
echo ================================================================
node "%~dp0deploy\gen_clean_db_sqlserver.js"
pause
