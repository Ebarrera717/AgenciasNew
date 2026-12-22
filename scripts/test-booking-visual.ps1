# Ejecutar desde la raíz con QA_POSTGRES_DB, QA_SQLSERVER_DB y QA_IMAGES definidos.
# Requiere Chrome, Puppeteer y esbuild 0.28.2 en caché. No llama a exportadores.
$ErrorActionPreference = 'Stop'
if (!$env:QA_IMAGES -or !(Test-Path -LiteralPath $env:QA_IMAGES -PathType Container)) {
    throw 'Indique un directorio existente para las capturas en QA_IMAGES.'
}
$bundle = Join-Path ([IO.Path]::GetTempPath()) 'qa-booking-ui.js'
& npx.cmd --offline esbuild@0.28.2 scripts/qa-booking-ui.jsx --alias:next/navigation=./scripts/qa-booking-router.js --bundle --platform=browser --jsx=automatic "--outfile=$bundle"
if ($LASTEXITCODE -ne 0) { throw 'Falló la compilación de las pantallas.' }
& node scripts/test-booking-invoices.cjs --visual
if ($LASTEXITCODE -ne 0) { throw 'Falló la validación de reservas.' }
