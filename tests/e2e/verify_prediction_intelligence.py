"""Live Playwright E2E Verification for Stock Research & Prediction Intelligence Center.

Runs completely isolated on temporary ports (V4: 8045, Enterprise API: 8145, Next.js: 3101)
using real ephemeral server-side scoped tokens, real Phase 8/9 research panels, and the real
persisted frozen Russell XGBoost artifact. Never modifies prospective ledger or V3.
"""
from __future__ import annotations

import json
import os
from pathlib import Path
import secrets
import shutil
import subprocess
import tempfile
import time
import urllib.request

from playwright.sync_api import sync_playwright

ENT_ROOT = Path(r"C:\Users\mh31c\FlowOS_Enterprise1")
V2_ROOT = Path(r"E:\COMPANY_MAIN_FOLDER_ONESMARTER\COMPANY_PROJECT_1\Company_Project_V2")
V4_ROOT = V2_ROOT / "flowos_v4"
V4_PY = V2_ROOT / ".venv/Scripts/python.exe"
ENT_PY = ENT_ROOT / "apps/enterprise-api/.venv/Scripts/python.exe"
SHOTS = ENT_ROOT / "docs/screenshots"
SHOTS.mkdir(parents=True, exist_ok=True)


def wait_http(url: str, timeout: float = 40.0) -> None:
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=2.5) as resp:
                if resp.status < 500:
                    return
        except Exception:
            time.sleep(0.4)
    raise RuntimeError(f"Timed out waiting for {url}")


def totp_now(secret: str) -> str:
    return subprocess.check_output(
        [str(ENT_PY), "-c", f"import pyotp; print(pyotp.TOTP({secret!r}).now())"],
        text=True,
    ).strip()


def approve_admin(db_path: Path, email: str) -> None:
    code = (
        f"import sqlite3; c=sqlite3.connect({str(db_path)!r}); "
        f"u=c.execute('SELECT user_id FROM users WHERE email=?', ({email!r},)).fetchone(); "
        "c.execute('UPDATE users SET is_platform_admin=1 WHERE user_id=?', (u[0],)); "
        "c.execute(\"UPDATE memberships SET role='org_admin', status='active', approved_by='e2e' WHERE user_id=?\", (u[0],)); "
        "c.commit(); c.close()"
    )
    subprocess.check_call([str(ENT_PY), "-c", code])


def main() -> None:
    tmp = Path(tempfile.mkdtemp(prefix="flowos_pi_e2e_"))
    db_path = tmp / "pi_e2e.sqlite3"
    outbox = tmp / "outbox"
    read_tok = secrets.token_urlsafe(32)
    infer_tok = secrets.token_urlsafe(32)
    ops_tok = secrets.token_urlsafe(32)

    env_v4 = os.environ.copy()
    env_v4.update({
        "PYTHONPATH": str(V4_ROOT / "src"),
        "FLOWOS_V4_API_READ_TOKEN": read_tok,
        "FLOWOS_V4_API_INFER_TOKEN": infer_tok,
        "FLOWOS_V4_API_OPS_TOKEN": ops_tok,
    })
    v4_cmd = [
        str(V4_PY),
        "-c",
        (
            "import pathlib, uvicorn; "
            "from flowos_v4.phase22.config import Phase22Config; "
            "from flowos_v4.phase22.app import create_phase22_app; "
            f"root=pathlib.Path(r'{V2_ROOT}'); "
            "cfg=Phase22Config.from_project_root(root, registry_db_path=root/'data/v4/phase21_registry/flowos_v4_registry.sqlite3', host='127.0.0.1', port=8045, portable_mode=False); "
            "uvicorn.run(create_phase22_app(cfg), host='127.0.0.1', port=8045, log_level='warning')"
        ),
    ]

    env_ent = os.environ.copy()
    env_ent.update({
        "ENTERPRISE_DB_PATH": str(db_path),
        "EMAIL_OUTBOX_DIR": str(outbox),
        "ENTERPRISE_API_HOST": "127.0.0.1",
        "ENTERPRISE_API_PORT": "8145",
        "ENTERPRISE_WEB_URL": "http://127.0.0.1:3101",
        "FLOWOS_V4_URL": "http://127.0.0.1:8045",
        "FLOWOS_V4_API_READ_TOKEN": read_tok,
        "FLOWOS_V4_API_INFER_TOKEN": infer_tok,
        "FLOWOS_V4_API_OPS_TOKEN": ops_tok,
        "FLOWOS_V4_TIMEOUT_SECONDS": "45",
        "LOCAL_DEV_MAILBOX": "true",
    })
    env_web = os.environ.copy()
    env_web["ENTERPRISE_API_URL"] = "http://127.0.0.1:8145"

    subprocess.check_call([str(ENT_PY), str(ENT_ROOT / "scripts/init_db.py")], env=env_ent)

    v4_proc = subprocess.Popen(v4_cmd, cwd=str(V4_ROOT), env=env_v4, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    ent_proc = subprocess.Popen(
        [str(ENT_PY), "-m", "uvicorn", "apps.enterprise-api.app.main:app", "--host", "127.0.0.1", "--port", "8145", "--log-level", "warning"],
        cwd=str(ENT_ROOT), env=env_ent, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    web_proc = subprocess.Popen(
        ["npm.cmd", "--workspace", "@flowos/website", "run", "start", "--", "--hostname", "127.0.0.1", "--port", "3101"],
        cwd=str(ENT_ROOT), env=env_web, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )

    summary: dict[str, object] = {"checks": [], "console_errors": [], "token_leaks": 0, "overflow": [], "screenshots": []}
    try:
        wait_http("http://127.0.0.1:8045/livez", timeout=90.0)
        wait_http("http://127.0.0.1:8145/healthz", timeout=60.0)
        wait_http("http://127.0.0.1:3101/", timeout=60.0)
        summary["checks"].append("all_3_services_ready")  # type: ignore[attr-defined]

        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            ctx = browser.new_context(viewport={"width": 1440, "height": 900})
            page = ctx.new_page()
            console_errs: list[str] = []
            net_leaks = 0
            page.on("console", lambda m: console_errs.append(m.text) if m.type == "error" else None)

            def check_resp(resp):
                nonlocal net_leaks
                if "127.0.0.1:3101/api/" in resp.url:
                    try:
                        txt = resp.text()
                        if any(tok in txt for tok in (read_tok, infer_tok, ops_tok)):
                            net_leaks += 1
                    except Exception:
                        pass

            page.on("response", check_resp)

            # 1. Signup -> Verify Email -> TOTP MFA -> Approve
            page.goto("http://127.0.0.1:3101/auth/signup", wait_until="networkidle")
            page.fill('input[name="full_name"]', "Demo Researcher")
            page.fill('input[name="email"]', "demo.pi@flowos.local")
            page.fill('input[name="job_title"]', "Principal Quant")
            page.fill('input[name="password"]', "StakeholderDemo!2027")
            page.get_by_role("button", name="Create account").click()
            page.wait_for_url("**/auth/verify-email**", timeout=15_000)

            page.goto("http://127.0.0.1:3101/auth/dev-mailbox", wait_until="networkidle")
            page.get_by_role("link", name="Open single-use link →").first.click()
            page.wait_for_selector("text=Email verified", timeout=15_000)
            page.get_by_role("button", name="Continue to MFA enrollment").click()
            page.wait_for_url("**/auth/mfa/enroll**", timeout=15_000)
            page.get_by_role("button", name="Generate QR Code & Secret").click()
            page.wait_for_selector("img[alt='TOTP authenticator QR code']", timeout=15_000)
            secret = page.locator("div.font-mono.text-xs.font-bold").inner_text().strip()
            page.fill('input[name="code"]', totp_now(secret))
            page.get_by_role("button", name="Verify & Activate MFA").click()
            page.wait_for_selector("text=MFA Activated", timeout=15_000)
            approve_admin(db_path, "demo.pi@flowos.local")
            summary["checks"].append("mfa_onboarding_ok")  # type: ignore[attr-defined]

            # 2. Executive Overview live check
            page.goto("http://127.0.0.1:3101/app", wait_until="networkidle")
            page.wait_for_selector("text=Backend connected", timeout=15_000)
            summary["checks"].append("overview_live_connected")  # type: ignore[attr-defined]

            # 3. Prediction Intelligence genuine frozen Russell XGBoost replay!
            page.get_by_role("link", name="Prediction Intelligence").first.click()
            page.wait_for_url("**/app/predictions**", timeout=15_000)
            page.wait_for_selector("text=9/9 Ready", timeout=25_000)
            page.get_by_role("button", name="Analyze Stock").click()
            page.wait_for_selector("text=HISTORICAL_RESEARCH_REPLAY", timeout=25_000)
            page.wait_for_selector("text=XGBOOST_TREE_SHAP_PRED_CONTRIBS", timeout=15_000)
            page.wait_for_selector("text=Additive check:", timeout=15_000)
            page.wait_for_selector("text=Zero Future Lookahead", timeout=15_000)
            page.wait_for_timeout(400)

            prob_text = page.locator("span.text-3xl.font-extrabold").first.inner_text().strip()
            body_html = page.content()
            if any(tok in body_html for tok in (read_tok, infer_tok, ops_tok)):
                net_leaks += 1

            shot_desk = SHOTS / "pi_01_desktop_analysis.png"
            page.screenshot(path=str(shot_desk), full_page=True)
            summary["screenshots"].append(shot_desk.name)  # type: ignore[attr-defined]
            summary["displayed_probability"] = prob_text
            summary["checks"].append("genuine_frozen_replay_verified")  # type: ignore[attr-defined]

            # 4. Compare Models tab
            page.get_by_role("button", name="Compare Models").click()
            page.get_by_role("button", name="Compare (").click()
            page.wait_for_selector("table.sp-data-table tbody tr td", timeout=45_000)
            page.wait_for_timeout(300)
            shot_cmp = SHOTS / "pi_02_compare_models.png"
            page.screenshot(path=str(shot_cmp), full_page=True)
            summary["screenshots"].append(shot_cmp.name)  # type: ignore[attr-defined]
            summary["checks"].append("compare_models_verified")  # type: ignore[attr-defined]

            # 5. Org History tab check
            page.get_by_role("button", name="Org History (").click()
            page.wait_for_selector("table.sp-data-table tbody tr td", timeout=10_000)
            summary["checks"].append("org_history_persisted")  # type: ignore[attr-defined]

            # 6. ML Studio regression check
            page.goto("http://127.0.0.1:3101/app/studio", wait_until="networkidle")
            page.wait_for_selector("text=Registered Models (32)", timeout=15_000)
            summary["checks"].append("ml_studio_regression_ok")  # type: ignore[attr-defined]

            # 7. Dark mode screenshot of Prediction Intelligence
            page.goto("http://127.0.0.1:3101/app/predictions", wait_until="networkidle")
            page.wait_for_selector("text=9/9 Ready", timeout=20_000)
            page.get_by_role("button", name="Analyze Stock").click()
            page.wait_for_selector("text=HISTORICAL_RESEARCH_REPLAY", timeout=20_000)
            page.get_by_role("button", name="Switch to dark mode").click()
            page.wait_for_timeout(250)
            shot_dark = SHOTS / "pi_03_dark_mode.png"
            page.screenshot(path=str(shot_dark), full_page=False)
            summary["screenshots"].append(shot_dark.name)  # type: ignore[attr-defined]

            # 8. Mobile 390x844 screenshot & overflow check (back in light Spectrum)
            page.get_by_role("button", name="Switch to light mode").click()
            page.set_viewport_size({"width": 390, "height": 844})
            page.wait_for_timeout(300)
            if page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1"):
                summary["overflow"].append("predictions_390x844")  # type: ignore[attr-defined]
            shot_mob = SHOTS / "pi_04_mobile_390.png"
            page.screenshot(path=str(shot_mob), full_page=True)
            summary["screenshots"].append(shot_mob.name)  # type: ignore[attr-defined]

            summary["console_errors"] = console_errs
            summary["token_leaks"] = net_leaks
            browser.close()
    finally:
        for proc in (web_proc, ent_proc, v4_proc):
            if proc.poll() is None:
                proc.terminate()
                try:
                    proc.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    proc.kill()
        shutil.rmtree(tmp, ignore_errors=True)

    (ENT_ROOT / "tests/e2e/pi_e2e_results.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print(json.dumps(summary, indent=2))
    assert summary["token_leaks"] == 0, "API token leak detected!"
    assert not summary["overflow"], f"Horizontal overflow detected: {summary['overflow']}"


if __name__ == "__main__":
    main()
