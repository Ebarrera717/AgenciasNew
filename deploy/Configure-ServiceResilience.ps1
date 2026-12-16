<#
.SYNOPSIS
    Configure-ServiceResilience.ps1
    Script todo-en-uno para endurecer el Servicio de Windows de Korex y registrar
    un Watchdog automatico (Tarea Programada) que valida cada 2 minutos que el servicio
    y el puerto backend (3001) esten activos, reiniciandolos automaticamente si caen.

.USAGE
    Ejecutar en PowerShell como Administrador en el servidor de destino:
      powershell -NoProfile -ExecutionPolicy Bypass -File .\Configure-ServiceResilience.ps1
    O especificando ruta de instalacion:
      powershell -NoProfile -ExecutionPolicy Bypass -File .\Configure-ServiceResilience.ps1 -TargetDir "C:\Korex"
#>

param(
    [string]$TargetDir = "",
    [int]$IntervalMinutes = 2,
    [int]$Port = 0
)

$ErrorActionPreference = "Continue"

function Write-Info($msg) { Write-Host "[INFO]  $msg" -ForegroundColor Cyan }
function Write-Ok($msg)   { Write-Host "[OK]    $msg" -ForegroundColor Green }
function Write-Warn($msg) { Write-Host "[WARN]  $msg" -ForegroundColor Yellow }
function Write-Err($msg)  { Write-Host "[ERROR] $msg" -ForegroundColor Red }

# 1. Validar privilegios de Administrador
$currentPrincipal = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
if (-not $currentPrincipal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Write-Err "Este script debe ejecutarse en PowerShell como Administrador."
    exit 1
}

# 2. Detectar directorio de instalacion de Korex
if ([string]::IsNullOrWhiteSpace($TargetDir)) {
    $candidates = @(
        (Get-Location).Path,
        $PSScriptRoot,
        (Split-Path $PSScriptRoot -Parent)
    )
    foreach ($c in $candidates) {
        if ($c -and ((Test-Path (Join-Path $c ".env")) -or (Test-Path (Join-Path $c "server.js")))) {
            $TargetDir = $c
            break
        }
    }
    if ([string]::IsNullOrWhiteSpace($TargetDir)) {
        $TargetDir = (Get-Location).Path
    }
}
Write-Info "Directorio de instalacion detectado: $TargetDir"

# 3. Detectar puerto y motor desde .env
$envPath = Join-Path $TargetDir ".env"
$engine = "POSTGRESQL"
$detectedPort = 3001

if (Test-Path $envPath) {
    $envLines = Get-Content $envPath -ErrorAction SilentlyContinue
    foreach ($line in $envLines) {
        if ($line -match '^\s*PORT\s*=\s*"?(\d+)"?') {
            $detectedPort = [int]$matches[1]
        }
        if ($line -match '^\s*DB_ENGINE\s*=\s*"?(SQLSERVER|MSSQL)"?' -or $line -match 'sqlserver://') {
            $engine = "SQLSERVER"
        }
    }
}

if ($Port -le 0) { $Port = $detectedPort }
Write-Info "Motor detectado: $engine | Puerto Backend: $Port"

# 4. Detectar Servicio de Windows existente
$serviceCandidates = @("korex_nextjs.exe", "Korex_NextJS", "Korex_SQLServer_Service")
$svc = $null
foreach ($name in $serviceCandidates) {
    $found = Get-Service -Name $name -ErrorAction SilentlyContinue
    if ($found) {
        $svc = $found
        break
    }
}

$svcName = ""
if ($svc) {
    $svcName = $svc.Name
    Write-Ok "Servicio de Windows encontrado: '$svcName' (Estado actual: $($svc.Status), Inicio: $($svc.StartType))"

    # 4a. Configurar inicio automatico diferido y politicas de recuperacion en SCM
    Write-Info "Configurando inicio automatico diferido (delayed-auto) y recuperacion ante fallos en SCM..."
    $null = cmd.exe /c "sc.exe config `"$svcName`" start= delayed-auto" 2>&1
    $null = cmd.exe /c "sc.exe failure `"$svcName`" reset= 86400 actions= restart/5000/restart/10000/restart/30000" 2>&1
    $null = cmd.exe /c "sc.exe failureflag `"$svcName`" 1" 2>&1

    if ($LASTEXITCODE -eq 0) {
        Write-Ok "Politicas de autorecuperacion SCM aplicadas correctamente a '$svcName'."
    } else {
        Write-Warn "No se pudo aplicar alguna bandera SCM (codigo $LASTEXITCODE), continuando con Watchdog..."
    }

    # 4b. Iniciar el servicio si esta detenido
    if ($svc.Status -ne 'Running') {
        Write-Info "El servicio '$svcName' esta detenido. Iniciando..."
        try {
            Start-Service -Name $svcName -ErrorAction Stop
            Start-Sleep -Seconds 3
            $svc.Refresh()
            Write-Ok "Servicio '$svcName' iniciado (Estado: $($svc.Status))."
        } catch {
            Write-Warn "No se pudo iniciar '$svcName' con Start-Service: $($_.Exception.Message)"
        }
    }
} else {
    Write-Warn "No se encontro servicio Windows (korex_nextjs.exe / Korex_NextJS / Korex_SQLServer_Service). El Watchdog usara Task Scheduler / arranque directo."
}

# 5. Generar script Watchdog local (korex_watchdog.ps1) en el directorio de instalacion
$watchdogPath = Join-Path $TargetDir "korex_watchdog.ps1"
$watchdogLog  = Join-Path $TargetDir "korex_watchdog.log"
$startupTaskName = if ($engine -eq "SQLSERVER") { "Korex SQLServer - Startup" } else { "Korex NextJS - Startup" }
$monitorTaskName = if ($engine -eq "SQLSERVER") { "Korex SQLServer - Monitor" } else { "Korex NextJS - Monitor" }

$watchdogContent = @"
# Auto-generado por Configure-ServiceResilience.ps1
# Verifica que el servicio Korex y el puerto $Port esten activos; de lo contrario, los reinicia.

`$ErrorActionPreference = "SilentlyContinue"
`$TargetDir   = "$TargetDir"
`$Port        = $Port
`$ServiceName = "$svcName"
`$StartupTask = "$startupTaskName"
`$LogFile     = "$watchdogLog"

function Write-WatchdogLog([string]`$msg) {
    `$ts = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    if ((Test-Path `$LogFile) -and ((Get-Item `$LogFile).Length -gt 5MB)) {
        Move-Item -Path `$LogFile -Destination "`$LogFile.old" -Force
    }
    Add-Content -Path `$LogFile -Value "[`$ts] `$msg"
}

# 1. Verificar puerto TCP escuchando
`$listening = `$false
try {
    `$conn = Get-NetTCPConnection -LocalPort `$Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
    if (`$conn) { `$listening = `$true }
} catch {}

# 2. Verificar estado del Servicio de Windows (si aplica)
`$svcObj = `$null
if (-not [string]::IsNullOrWhiteSpace(`$ServiceName)) {
    `$svcObj = Get-Service -Name `$ServiceName -ErrorAction SilentlyContinue
}

if (`$svcObj) {
    if (`$svcObj.Status -ne 'Running') {
        Write-WatchdogLog "ALERTA: Servicio '`$ServiceName' en estado '`$(`$svcObj.Status)'. Intentando Start-Service..."
        Start-Service -Name `$ServiceName
        Start-Sleep -Seconds 5
        `$svcObj.Refresh()
        if (`$svcObj.Status -eq 'Running') {
            Write-WatchdogLog "RECUPERADO: Servicio '`$ServiceName' iniciado correctamente."
        } else {
            Write-WatchdogLog "ERROR: Servicio '`$ServiceName' no logro iniciar (estado: `$(`$svcObj.Status))."
        }
        exit 0
    }

    if (-not `$listening) {
        Write-WatchdogLog "ALERTA: Servicio '`$ServiceName' figura Running pero puerto `$Port NO escucha. Reiniciando servicio..."
        Restart-Service -Name `$ServiceName -Force
        Start-Sleep -Seconds 5
        `$conn2 = Get-NetTCPConnection -LocalPort `$Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
        if (`$conn2) {
            Write-WatchdogLog "RECUPERADO: Puerto `$Port escuchando nuevamente tras Restart-Service (PID: `$(`$conn2.OwningProcess))."
        } else {
            Write-WatchdogLog "ERROR: Puerto `$Port sigue sin responder tras Restart-Service."
        }
        exit 0
    }
} else {
    # Modo Task Scheduler / Fallback sin servicio Windows
    if (-not `$listening) {
        Write-WatchdogLog "ALERTA: Puerto `$Port no escucha y no hay servicio Windows configurado. Ejecutando tarea '`$StartupTask'..."
        if (Get-Command Start-ScheduledTask -ErrorAction SilentlyContinue) {
            Start-ScheduledTask -TaskName `$StartupTask
        } else {
            cmd.exe /c "schtasks.exe /run /tn `"`$StartupTask`"" | Out-Null
        }
        Start-Sleep -Seconds 5
        `$conn3 = Get-NetTCPConnection -LocalPort `$Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
        if (`$conn3) {
            Write-WatchdogLog "RECUPERADO: Puerto `$Port levantado via Task Scheduler (PID: `$(`$conn3.OwningProcess))."
        } else {
            Write-WatchdogLog "ERROR: No se pudo levantar el puerto `$Port via Task Scheduler."
        }
    }
}
"@

Set-Content -Path $watchdogPath -Value $watchdogContent -Encoding UTF8 -Force
Write-Ok "Script Watchdog creado en: $watchdogPath"

# 6. Registrar Tarea Programada de Monitoreo cada $IntervalMinutes minutos
Write-Info "Registrando Tarea Programada '$monitorTaskName' (cada $IntervalMinutes minutos como SYSTEM)..."
$registered = $false

try {
    if (Get-Command Register-ScheduledTask -ErrorAction SilentlyContinue) {
        $action    = New-ScheduledTaskAction -Execute "powershell.exe" -Argument "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$watchdogPath`"" -WorkingDirectory "$TargetDir"
        $trigger   = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes $IntervalMinutes) -RepetitionDuration (New-TimeSpan -Days 3650)
        $principal = New-ScheduledTaskPrincipal -UserId "NT AUTHORITY\SYSTEM" -LogonType ServiceAccount -RunLevel Highest
        $settings  = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Minutes 5) -MultipleInstances IgnoreNew

        Register-ScheduledTask -TaskName $monitorTaskName -Action $action -Trigger $trigger -Principal $principal -Settings $settings -Force | Out-Null
        $registered = $true
        Write-Ok "Tarea Programada '$monitorTaskName' registrada exitosamente."
    }
} catch {
    Write-Warn "Register-ScheduledTask fallo ($($_.Exception.Message)). Intentando con schtasks.exe..."
}

if (-not $registered) {
    $cmdTask = "schtasks.exe /create /tn `"$monitorTaskName`" /tr `"powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File \`"$watchdogPath\`"`" /sc minute /mo $IntervalMinutes /ru `"SYSTEM`" /rl highest /f"
    $out = cmd.exe /c $cmdTask 2>&1
    if ($LASTEXITCODE -eq 0) {
        $registered = $true
        Write-Ok "Tarea Programada '$monitorTaskName' registrada via schtasks.exe."
    } else {
        Write-Err "No se pudo registrar la Tarea Programada: $out"
    }
}

# 7. Ejecutar una validacion inmediata del Watchdog y mostrar resumen
Write-Info "Ejecutando validacion inmediata..."
& powershell.exe -NoProfile -ExecutionPolicy Bypass -File "$watchdogPath"

Start-Sleep -Seconds 2
$portCheck = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1

Write-Host ""
Write-Host "================ RESUMEN DE RESILIENCIA ================" -ForegroundColor Cyan
if ($svcName) {
    $svcFinal = Get-Service -Name $svcName -ErrorAction SilentlyContinue
    Write-Host " Servicio Windows : $svcName ($($svcFinal.Status) | Inicio: $($svcFinal.StartType))"
} else {
    Write-Host " Servicio Windows : No instalado (modo Task Scheduler)"
}
Write-Host " Watchdog Script  : $watchdogPath"
Write-Host " Tarea Monitor    : $monitorTaskName (cada $IntervalMinutes min)"
if ($portCheck) {
    Write-Host " Puerto $Port      : ESCUCHANDO (PID: $($portCheck.OwningProcess))" -ForegroundColor Green
} else {
    Write-Host " Puerto $Port      : NO ESCUCHA (revise $watchdogLog o daemon\korex_nextjs.err.log)" -ForegroundColor Red
}
Write-Host "========================================================" -ForegroundColor Cyan
