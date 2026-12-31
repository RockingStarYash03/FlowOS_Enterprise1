"""Live Playwright E2E + Multi-Viewport Screenshot Verification for FlowOS Enterprise (Phase 31J).
Starts isolated temp API (127.0.0.1:8144) + built Next.js production server (127.0.0.1:3100),
never modifies V3 or Phase 30 repositories, and tears down cleanly on exit.
"""
from __future__ import annotations

import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.request

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
API_PY = Path(os.environ.get("FLOWOS_E2E_API_PYTHON", str(ROOT / ("apps/enterprise-api/.venv/Scripts/python.exe" if os.name == "nt" else "apps/enterprise-api/.venv/bin/python"))))
SHOTS = Path(os.environ.get("FLOWOS_E2E_SCREENSHOT_DIR", str(ROOT / "docs/screenshots")))
SHOTS.mkdir(parents=True, exist_ok=True)


def wait_http(url: str, timeout: float = 35.0) -> None:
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
    out = subprocess.check_output(
        [str(API_PY), "-c", f"import pyotp; print(pyotp.TOTP({secret!r}).now())"],
        text=True,
    )
    return out.strip()


def approve_user_in_temp_db(db_path: Path, email: str) -> None:
    code = (
        f"import sqlite3; c=sqlite3.connect({str(db_path)!r}); "
        f"u=c.execute('SELECT user_id FROM users WHERE email=?', ({email!r},)).fetchone(); "
        "c.execute(\"UPDATE users SET is_platform_admin=1 WHERE user_id=?\", (u[0],)); "
        "c.execute(\"UPDATE memberships SET role='org_admin', status='active', approved_by='e2e' WHERE user_id=?\", (u[0],)); "
        "c.commit(); c.close()"
    )
    subprocess.check_call([str(API_PY), "-c", code])


def main() -> None:
    tmp = Path(tempfile.mkdtemp(prefix="flowos_ent_e2e_"))
    db_path = tmp / "e2e.sqlite3"
    outbox = tmp / "outbox"
    env_api = os.environ.copy()
    env_api.update({
        "ENTERPRISE_DB_PATH": str(db_path),
        "EMAIL_OUTBOX_DIR": str(outbox),
        "ENTERPRISE_API_HOST": "127.0.0.1",
        "ENTERPRISE_API_PORT": "8144",
        "ENTERPRISE_WEB_URL": "http://127.0.0.1:3100",
        "FLOWOS_V4_URL": "http://127.0.0.1:8044",
        "LOCAL_DEV_MAILBOX": "true",
    })
    env_web = os.environ.copy()
    env_web["ENTERPRISE_API_URL"] = "http://127.0.0.1:8144"

    # Initialize default org in temp DB
    subprocess.check_call([str(API_PY), str(ROOT / "scripts/init_db.py")], env=env_api)

    api_proc = subprocess.Popen(
        [str(API_PY), "-m", "uvicorn", "apps.enterprise-api.app.main:app", "--host", "127.0.0.1", "--port", "8144"],
        cwd=str(ROOT),
        env=env_api,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    web_proc = subprocess.Popen(
        ["npm.cmd" if os.name == "nt" else "npm", "--workspace", "@flowos/website", "run", "start", "--", "--hostname", "127.0.0.1", "--port", "3100"],
        cwd=str(ROOT),
        env=env_web,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )

    results: dict[str, object] = {"checks": [], "console_errors": [], "overflow_issues": [], "screenshots": []}

    try:
        wait_http("http://127.0.0.1:8144/healthz")
        wait_http("http://127.0.0.1:3100/")
        results["checks"].append("servers_started")  # type: ignore[attr-defined]

        with sync_playwright() as p:
            browser_args = {"headless": True}
            if os.environ.get("FLOWOS_E2E_BROWSER_EXECUTABLE"):
                browser_args["executable_path"] = os.environ["FLOWOS_E2E_BROWSER_EXECUTABLE"]
            browser = p.chromium.launch(**browser_args)
            context = browser.new_context(viewport={"width": 1440, "height": 900})
            page = context.new_page()
            console_errs: list[str] = []
            page.on("console", lambda m: console_errs.append(m.text) if m.type == "error" else None)
            page_errors: list[str] = []
            page.on("pageerror", lambda error: page_errors.append(str(error)))

            # 1. Homepage + Mega Menu
            page.goto("http://127.0.0.1:3100/", wait_until="networkidle")
            assert "Intelligence," in page.inner_text("h1") and "All in FlowOS." in page.inner_text("h1")
            page.screenshot(path=str(SHOTS / "00_home_hero.png"), full_page=False)
            results["screenshots"].append("00_home_hero.png")
            shot = SHOTS / "01_home_desktop_1440.png"
            page.screenshot(path=str(shot), full_page=True)
            results["screenshots"].append(shot.name)  # type: ignore[attr-defined]

            # Open Platform mega menu
            page.get_by_role("button", name="Platform").click()
            page.wait_for_timeout(200)
            shot_mega = SHOTS / "02_home_mega_menu.png"
            page.screenshot(path=str(shot_mega), full_page=False)
            results["screenshots"].append(shot_mega.name)  # type: ignore[attr-defined]
            page.keyboard.press("Escape")
            page.get_by_role("button", name="Machine learning", exact=True).click()
            page.get_by_text("From model artifact to governed inference.").wait_for()
            page.get_by_role("button", name="Data intelligence", exact=True).click()
            page.get_by_text("Trace every result back to its data.").wait_for()
            page.get_by_role("button", name="Quantitative research", exact=True).click()
            page.get_by_role("button", name="Russell 2000", exact=True).click()
            page.get_by_text("Small-cap research book", exact=True).wait_for()
            results["checks"].append("interactive_product_explorer_ok")

            # 2. Multi-viewport overflow checks on homepage
            for w, h, fname in [
                (1280, 720, "03_home_1280.png"),
                (768, 1024, "04_home_tablet_768.png"),
                (390, 844, "05_home_mobile_390.png"),
            ]:
                page.set_viewport_size({"width": w, "height": h})
                page.wait_for_timeout(200)
                overflow = page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")
                if overflow:
                    results["overflow_issues"].append(f"home_{w}x{h}")  # type: ignore[attr-defined]
                if w in (768, 390):
                    page.screenshot(path=str(SHOTS / fname), full_page=True)
                    results["screenshots"].append(fname)  # type: ignore[attr-defined]

            page.set_viewport_size({"width": 1440, "height": 900})

            # 3. Verify key corporate routes load cleanly
            for route in ["/platform", "/ml-intelligence", "/research/russell-2000", "/model-governance", "/security", "/developers/api", "/architecture", "/solutions/research-teams", "/solutions/ml-engineering", "/solutions/risk-compliance", "/status"]:
                response = page.goto(f"http://127.0.0.1:3100{route}", wait_until="domcontentloaded")
                assert response and response.status == 200, route
                assert page.inner_text("h1").strip()
            results["checks"].append("corporate_routes_ok")  # type: ignore[attr-defined]
            page.screenshot(path=str(SHOTS / "06_status_page.png"), full_page=True)
            results["screenshots"].append("06_status_page.png")  # type: ignore[attr-defined]

            # 4. Pricing link and real demo request; no actual billing or activation.
            response = page.goto("http://127.0.0.1:3100/pricing", wait_until="domcontentloaded")
            assert response and response.status == 200
            page.screenshot(path=str(SHOTS / "15_pricing.png"), full_page=True)
            results["screenshots"].append("15_pricing.png")
            page.set_viewport_size({"width":390,"height":844})
            if page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1"):
                results["overflow_issues"].append("pricing_390x844")
            page.set_viewport_size({"width":1440,"height":900})
            page.get_by_role("button", name="Yearly", exact=True).click()
            page.get_by_text("Proposed yearly membership").first.wait_for()
            page.get_by_role("link", name="Request plan details").click()
            page.wait_for_url("**/request-demo?**", timeout=10_000)
            page.wait_for_function("document.querySelector('#message')?.value.includes('yearly')", timeout=8_000)
            results["checks"].append("pricing_plan_prefill_ok")
            page.fill('input[name="full_name"]', "Stakeholder QA")
            page.fill('input[name="work_email"]', "qa@example.org")
            page.fill('input[name="organization"]', "FlowOS Demo Org")
            page.get_by_role("button", name="Submit Demo Request").click()
            page.wait_for_selector("text=Demo request recorded locally", timeout=10_000)
            results["checks"].append("demo_request_ok")  # type: ignore[attr-defined]

            # 5. Unauthenticated /app redirects to /auth/signin
            page.goto("http://127.0.0.1:3100/app", wait_until="networkidle")
            page.wait_for_url("**/auth/signin**", timeout=10_000)
            results["checks"].append("unauth_app_redirect_ok")  # type: ignore[attr-defined]

            # 6. Full Interactive Signup -> Local Mail Sink -> Email Verify -> TOTP MFA -> Admin Approval -> Dashboard!
            page.goto("http://127.0.0.1:3100/auth/signup", wait_until="networkidle")
            page.screenshot(path=str(SHOTS / "07_auth_signup.png"), full_page=False)
            results["screenshots"].append("07_auth_signup.png")  # type: ignore[attr-defined]
            page.fill('input[name="full_name"]', "Ada Researcher")
            page.fill('input[name="email"]', "ada.e2e@flowos.local")
            page.fill('input[name="job_title"]', "Principal Quant")
            page.fill('input[name="password"]', "EnterpriseStrong!2026")
            page.get_by_role("button", name="Create account").click()
            page.wait_for_url("**/auth/verify-email**", timeout=10_000)

            page.goto("http://127.0.0.1:3100/auth/dev-mailbox", wait_until="networkidle")
            page.get_by_role("link", name="Open single-use link →").first.click()
            page.wait_for_selector("text=Email verified", timeout=10_000)
            page.get_by_role("button", name="Continue to MFA enrollment").click()
            page.wait_for_url("**/auth/mfa/enroll**", timeout=10_000)

            page.get_by_role("button", name="Generate QR Code & Secret").click()
            page.wait_for_selector("img[alt='TOTP authenticator QR code']", timeout=10_000)
            # Do not capture enrollment QR codes, TOTP secrets, or recovery codes.

            secret = page.locator("div.font-mono.text-xs.font-bold").inner_text().strip()
            code = totp_now(secret)
            page.fill('input[name="code"]', code)
            page.get_by_role("button", name="Verify & Activate MFA").click()
            page.wait_for_selector("text=MFA Activated", timeout=10_000)
            results["checks"].append("signup_email_mfa_flow_ok")  # type: ignore[attr-defined]

            # Approve Ada in isolated temp DB so we can test all 10 workspaces end-to-end
            approve_user_in_temp_db(db_path, "ada.e2e@flowos.local")

            # 7. Dashboard Overview + all 10 Workspaces
            page.goto("http://127.0.0.1:3100/app", wait_until="networkidle")
            page.wait_for_selector("text=Executive Overview", timeout=10_000)
            page.wait_for_timeout(800)
            page.screenshot(path=str(SHOTS / "09_dashboard_overview.png"), full_page=True)
            results["screenshots"].append("09_dashboard_overview.png")  # type: ignore[attr-defined]

            for ws_path, shot_name in [
                ("/app/quant", "10_workspace_quant.png"),
                ("/app/studio", "11_workspace_studio.png"),
                ("/app/validation", "12_workspace_validation.png"),
                ("/app/admin", "13_workspace_admin.png"),
            ]:
                response = page.goto(f"http://127.0.0.1:3100{ws_path}", wait_until="domcontentloaded")
                assert response and response.status == 200, ws_path
                page.wait_for_timeout(500)
                if ws_path == "/app/quant":
                    page.fill('input[placeholder="Core Small-Cap"]', "E2E Watchlist")
                    page.get_by_role("button", name="Save (russell)").click()
                    page.wait_for_selector("text=E2E Watchlist", timeout=10_000)
                page.screenshot(path=str(SHOTS / shot_name), full_page=True)
                results["screenshots"].append(shot_name)  # type: ignore[attr-defined]

            for extra in ["/app/experiments", "/app/data", "/app/risk", "/app/mlops", "/app/reports"]:
                response = page.goto(f"http://127.0.0.1:3100{extra}", wait_until="domcontentloaded")
                assert response and response.status == 200, extra
                page.get_by_role("heading", name={
                    "/app/experiments": "Experiment Intelligence",
                    "/app/data": "Data Intelligence",
                    "/app/risk": "Risk & Governance",
                    "/app/mlops": "MLOps Command Center",
                    "/app/reports": "Research Reports Center",
                }[extra], exact=True).wait_for(timeout=10_000)

            # Membership inquiry — actual SQLite state transition; no payment or entitlement change.
            response = page.goto("http://127.0.0.1:3100/app/membership", wait_until="domcontentloaded")
            assert response and response.status == 200
            page.get_by_role("heading", name="Membership & access", exact=True).wait_for()
            page.get_by_role("button", name="Enterprise For multidisciplinary research organizations.", exact=False).click()
            page.get_by_role("button", name="Yearly", exact=True).click()
            page.get_by_role("button", name="Submit inquiry", exact=True).click()
            page.get_by_text("Inquiry submitted for platform review.", exact=False).wait_for()
            page.get_by_role("button", name="Review", exact=True).wait_for()
            page.evaluate("window.scrollTo(0, 0)")
            page.wait_for_timeout(200)
            page.screenshot(path=str(SHOTS / "16_membership_inquiry.png"), full_page=True)
            results["screenshots"].append("16_membership_inquiry.png")
            page.get_by_role("button", name="Review", exact=True).click()
            page.get_by_text("Reviewed – discussion only", exact=True).wait_for()
            page.get_by_text("No subscription or permissions changed.", exact=False).wait_for()
            results["checks"].append("membership_inquiry_lifecycle_ok")
            page.goto("http://127.0.0.1:3100/pricing", wait_until="domcontentloaded")
            page.get_by_role("link", name="Manage organization inquiries").wait_for()
            page.get_by_role("button", name="Yearly", exact=True).click()
            page.get_by_role("link", name="Discuss enterprise", exact=True).click()
            page.wait_for_url("**/app/membership?**")
            page.get_by_role("heading", name="Membership & access", exact=True).wait_for()
            page.wait_for_function("Array.from(document.querySelectorAll('button[aria-pressed=true]')).some(b=>b.innerText.includes('Enterprise')) && Array.from(document.querySelectorAll('button[aria-pressed=true]')).some(b=>b.innerText.trim()==='Yearly')")
            results["checks"].append("authenticated_pricing_inquiry_prefill_ok")
            page.set_viewport_size({"width":390,"height":844})
            if page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1"):
                results["overflow_issues"].append("membership_390x844")
            page.set_viewport_size({"width":1440,"height":900})

            # 8. Dark mode toggle screenshot
            page.goto("http://127.0.0.1:3100/app", wait_until="networkidle")
            page.get_by_role("button", name="Switch to dark mode").click()
            page.wait_for_timeout(250)
            page.screenshot(path=str(SHOTS / "14_dashboard_dark_mode.png"), full_page=False)
            results["screenshots"].append("14_dashboard_dark_mode.png")  # type: ignore[attr-defined]

            # 9. Mobile dashboard zero-overflow check
            page.set_viewport_size({"width": 390, "height": 844})
            page.wait_for_timeout(250)
            if page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1"):
                results["overflow_issues"].append("dashboard_390x844")  # type: ignore[attr-defined]

            results["checks"].append("all_11_workspaces_ok")  # type: ignore[attr-defined]
            results["console_errors"] = console_errs
            results["page_errors"] = page_errors
            assert not page_errors, page_errors
            browser.close()
    finally:
        for proc in (web_proc, api_proc):
            if proc.poll() is None:
                proc.terminate()
                try:
                    proc.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    proc.kill()
        shutil.rmtree(tmp, ignore_errors=True)

    out_json = Path(os.environ.get("FLOWOS_E2E_RESULTS_FILE", str(ROOT / "tests/e2e/e2e_results.json")))
    out_json.write_text(json.dumps(results, indent=2), encoding="utf-8")
    print(json.dumps(results, indent=2))
    if results["overflow_issues"]:
        raise SystemExit(f"Overflow issues detected: {results['overflow_issues']}")


if __name__ == "__main__":
    main()
