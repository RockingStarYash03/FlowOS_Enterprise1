# 5-Minute Stakeholder Demo Guide — Prediction Intelligence

## Verified Primary Historical Replay Example

- **Book:** `Russell 2000`
- **Instrument:** `CDP` (Sector: Real Estate / Benchmark ETF: `XLRE`)
- **Session Date:** `2023-12-29` (last verified Phase 8/9 panel session)
- **Model:** `flowos_v4/russell/xgboost_price @ phase9-frozen-2023` (Frozen Shadow Artifact)
- **Artifact SHA-256:** `6bf933481910528bb5f7e7855af1e9a29fe1b0f67ae81fe7df79d56490de9495`
- **Feature Schema:** `fs_phase9_legacy_price_9` (auto-retrieved `9/9` finite values, zero manual JSON)

## Walkthrough Steps

1. **Sign In & MFA:** Open `http://127.0.0.1:3100/auth/signin`, verify password and TOTP authenticator MFA.
2. **Executive Overview (`/app`):** Show live backend connectivity badge (`Backend connected`), registered models (`32`), datasets, and independent validation progress (`0 / 120` mature).
3. **Open Prediction Intelligence (`/app/predictions`):** Click the sidebar link right beneath Executive Overview.
4. **Select Stock & Model:** Keep `Russell 2000` selected, pick `CDP`, latest valid session `2023-12-29`, and `★ xgboost_price (phase9-frozen-2023) — Frozen Shadow`. Point out the automatic green **`9/9 Ready`** badge and universe PIT disclosure.
5. **Run Live Model Replay:** Click **`Analyze Stock`**. Walk stakeholders through:
   - Radial **Probability Gauge** + target definition (`CLOSE_TO_CLOSE_EX_DIVIDEND_PROXY`, `20` sessions vs `XLRE`).
   - Plain-language **Research Interpretation** (calibrated research probability, NOT expected profit or trading advice).
   - **Causal Price & Volume Chart** ending strictly at `2023-12-29` (hover bars for OHLCV tooltips).
   - **Exact TreeSHAP Local Contributions** with additive margin sum check (`base + Σ contribs == booster margin`).
   - **Model Intelligence & SHA-256 Provenance** + **Governance Panel** (`SHADOW_ONLY`, `PIT: false`, `Official Ledger Modified: false`).
6. **Bonus Capabilities (Optional):**
   - Switch to **Compare Models** to compare `xgboost_price` vs `logistic_price` vs `catboost_price` on the exact same `CDP @ 2023-12-29` observation.
   - Switch to **Org History** to show the isolated enterprise replay log or export **JSON / CSV**.
   - Open **Technical ML Studio (`/app/studio`)** to confirm full backward compatibility for power users.

## Limitations to State Transparently

- All historical replays (`2016-02-01` → `2023-12-29`) are **retrospective development research**, not independent forward proof.
- Legal company names are not present in local metadata snapshots (`sector`, `anchor`, and `benchmark_etf` are shown honestly).
- Unverified vendor DM/HMS models remain quarantined (`governance_eligible=false`) and cannot be run in Prediction Intelligence.
- Point-in-time certification remains `false` pending external data (`ACQ-01..04`).
