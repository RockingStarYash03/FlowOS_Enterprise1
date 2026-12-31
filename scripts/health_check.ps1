# Verify FlowOS Enterprise loopback health (never alters data or V3/V4 services)
$ErrorActionPreference = "Stop"
$api = Invoke-RestMethod -Uri "http://127.0.0.1:8144/readyz" -TimeoutSec 5
Write-Host ("Enterprise API Ready: {0} | DB OK: {1} | V4 Reachable: {2}" -f $api.ready, $api.db_ok, $api.v4_backend_reachable)
$web = Invoke-WebRequest -Uri "http://127.0.0.1:3100/" -UseBasicParsing -TimeoutSec 5
Write-Host ("Enterprise Web Status: {0}" -f $web.StatusCode)
