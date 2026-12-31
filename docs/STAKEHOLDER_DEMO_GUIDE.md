# Stakeholder Demo Guide (5-Minute Walkthrough)

1. **Launch Locally:** Run `.\scripts\start_enterprise.ps1` and open `http://127.0.0.1:3100`.
2. **Corporate Website (Light Spectrum):** Showcase the hero (*"Intelligence, research and trust. In one system."*), hover the **Platform / Research / Enterprise** mega menus, switch the interactive preview tabs, check `/status`, and submit a local inquiry on `/request-demo`.
3. **Mandatory MFA Onboarding:** Open `/auth/signup`, create an account, retrieve the genuine verification link from `/auth/dev-mailbox`, verify email, generate a live TOTP QR code on `/auth/mfa/enroll`, scan with any authenticator app (or test recovery codes), and show that new accounts land on `/auth/access-pending` rather than auto-unlocking research data.
4. **Enterprise Dashboard:** Approve the user (via seeded Platform Admin or `scripts/seed_demo.py`), open `/app`, demonstrate `Ctrl+K` Command Palette, org switcher, Quantitative Intelligence watchlists, ML Studio TanStack Table, Validation Center `0/120` progress ring (`2026-12-28` preserved missed), Reports Center preview, and Enterprise Admin tabs.
5. **Governance Assurance:** Emphasize `SHADOW_ONLY`, `live_weight=0.0`, `pit_certified=false`, and that even `platform_admin` gets HTTP `403 GOVERNANCE_LOCKED` on model promotion, live trading, or sealed outcomes.
6. **Optional Dark Mode:** Toggle Sun/Moon icon in top bar to show persisted secondary dark appearance while light Spectrum remains default.
