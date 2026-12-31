# Gracefully stop FlowOS Enterprise local background processes (never touches V3 or Phase 30)
$ErrorActionPreference = "SilentlyContinue"
$Root = Resolve-Path (Join-Path $PSScriptRoot "..")
foreach ($name in @("api.pid", "web.pid")) {
    $pidFile = Join-Path $Root "data\logs\$name"
    if (Test-Path $pidFile) {
        $procId = (Get-Content $pidFile -Raw).Trim()
        if ($procId -match '^\d+$') {
            Stop-Process -Id ([int]$procId) -Force
            Write-Host "Stopped $name PID $procId"
        }
        Remove-Item $pidFile -Force
    }
}
