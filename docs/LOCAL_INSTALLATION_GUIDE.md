# Local Installation & Startup Guide

## Prerequisites

- **Node.js** `>= 20` (tested on `v26.15.1` / `npm 11.21.3`)
- **Python** `3.13` (tested on `3.13.12`)
- **Existing V4 Backend** (optional for live `/v4/*` data): loopback `http://127.0.0.1:8044` with scoped tokens provided only via environment variables.

## First-Time Setup

```powershell
cd E:\COMPANY_MAIN_FOLDER_ONESMARTER\COMPANY_PROJECT_1\FlowOS_Enterprise
npm install
python -m venv apps\enterprise-api\.venv
apps\enterprise-api\.venv\Scripts\python.exe -m pip install -r apps\enterprise-api\requirements.txt
```

## Optional: Seed Local Platform Admin (No Hardcoded Secrets)

```powershell
$env:FLOWOS_DEMO_ADMIN_EMAIL = "admin@flowos.local"
$env:FLOWOS_DEMO_ADMIN_PASSWORD = "<strong-12+-char-password>"
apps\enterprise-api\.venv\Scripts\python.exe scripts\seed_demo.py
```

MFA enrollment remains mandatory on first sign-in.

## Start, Check, and Stop

```powershell
# Optionally set scoped V4 tokens in env so /v4/* routes connect read-only to 127.0.0.1:8044
.\scripts\start_enterprise.ps1 -BuildWeb
.\scripts\health_check.ps1
.\scripts\stop_enterprise.ps1
```

- Website & Dashboard: `http://127.0.0.1:3100`
- Enterprise API: `http://127.0.0.1:8144/readyz`
- Local Testing Mail Sink: `http://127.0.0.1:3100/auth/dev-mailbox`
