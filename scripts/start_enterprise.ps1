# Start FlowOS Enterprise locally on non-conflicting loopback ports (API: 8144, Web: 3100)
param(
    [switch]$BuildWeb
)
$ErrorActionPreference = "Stop"
$Root = Resolve-Path (Join-Path $PSScriptRoot "..")
$Py = Join-Path $Root "apps\enterprise-api\.venv\Scripts\python.exe"
if (-not (Test-Path $Py)) {
    throw "Enterprise API venv not found at $Py"
}

New-Item -ItemType Directory -Force -Path (Join-Path $Root "data\logs") | Out-Null
& $Py (Join-Path $Root "scripts\init_db.py")

if (-not $env:ENTERPRISE_API_HOST) { $env:ENTERPRISE_API_HOST = "127.0.0.1" }
if (-not $env:ENTERPRISE_API_PORT) { $env:ENTERPRISE_API_PORT = "8144" }
if (-not $env:ENTERPRISE_WEB_URL) { $env:ENTERPRISE_WEB_URL = "http://127.0.0.1:3100" }
if (-not $env:FLOWOS_V4_URL) { $env:FLOWOS_V4_URL = "http://127.0.0.1:8044" }

$apiLog = Join-Path $Root "data\logs\enterprise_api.log"
$webLog = Join-Path $Root "data\logs\enterprise_web.log"

$apiProc = Start-Process -FilePath $Py `
    -ArgumentList @("-m", "uvicorn", "apps.enterprise-api.app.main:app", "--host", $env:ENTERPRISE_API_HOST, "--port", $env:ENTERPRISE_API_PORT) `
    -WorkingDirectory $Root -RedirectStandardOutput $apiLog -RedirectStandardError ($apiLog + ".err") -PassThru -WindowStyle Hidden
$apiProc.Id | Set-Content (Join-Path $Root "data\logs\api.pid")

if ($BuildWeb -or -not (Test-Path (Join-Path $Root "apps\website\.next\BUILD_ID"))) {
    Push-Location $Root
    try { npm run build } finally { Pop-Location }
}

$webProc = Start-Process -FilePath "npm.cmd" `
    -ArgumentList @("--workspace", "@flowos/website", "run", "start", "--", "--hostname", "127.0.0.1", "--port", "3100") `
    -WorkingDirectory $Root -RedirectStandardOutput $webLog -RedirectStandardError ($webLog + ".err") -PassThru -WindowStyle Hidden
$webProc.Id | Set-Content (Join-Path $Root "data\logs\web.pid")

Write-Host "Started FlowOS Enterprise API (PID $($apiProc.Id)) on http://127.0.0.1:8144"
Write-Host "Started FlowOS Enterprise Web (PID $($webProc.Id)) on http://127.0.0.1:3100"
Write-Host "Run scripts\health_check.ps1 to verify readiness."
