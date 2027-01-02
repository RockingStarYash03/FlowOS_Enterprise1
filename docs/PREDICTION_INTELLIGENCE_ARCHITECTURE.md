# Prediction Intelligence Center — Technical Architecture

## End-to-End Data & Security Flow

```mermaid
flowchart LR
  UI["/app/predictions\nSpectrum Aurora UI"] -->|"Same-origin Cookie + CSRF"| BFF["Next.js 16 BFF\n127.0.0.1:3100"]
  BFF --> EntAPI["Enterprise FastAPI\n127.0.0.1:8144\n(routes_predictions.py)"]
  EntAPI --> HistDB[("Enterprise SQLite\nprediction_research_history\n(Org-Scoped)")]
  EntAPI -->|"Server-side Scoped Tokens\n(read / infer)"| V4["FlowOS V4 Phase 22 API\n127.0.0.1:8044"]
  V4 --> Ret["HistoricalFeatureRetriever\n(phase22/feature_retrieval.py)"]
  Ret --> Panel[("ds_phase8_book_research_panel\npanel-267ffc707f1d4c9c8a453e84fabdf679\n55 SHA-256 Verified Shards")]
  Ret --> OHLCV[("features_{book}.parquet\nStrictly date <= session_date")]
  V4 --> Eng["ResearchInferenceEngine\nSHA-256 Verified Artifact Cache"]
  Eng --> SHAP["Exact TreeSHAP (XGBoost)\nor Linear Terms (Logistic)"]
```

## Key Scientific & Compatibility Decisions

1. **Exact Training Dataset Fidelity (Zero Silent Substitution):**
   - Probe verification showed `cand-p25a-46556d24b14d` diverges by `max_abs_diff = 0.0172` on `fs_phase9_legacy_price_9` compared to `panel-267ffc707f1d4c9c8a453e84fabdf679` (`ds_phase8_book_research_panel`) due to Phase 25A benchmark remediation.
   - Therefore, automatic feature retrieval for all `phase9-2023` and `phase9-frozen-2023` models reads **exclusively** from `panel-267ffc707f1d4c9c8a453e84fabdf679` with per-shard SHA-256 validation.
2. **Eligible vs Blocked Persisted Models (`23` total):**
   - **19 eligible** (`18` `RESEARCH_ONLY` + `1` **`SHADOW_ONLY` frozen Russell XGBoost**, SHA-256 `6bf933481910528bb5f7e7855af1e9a29fe1b0f67ae81fe7df79d56490de9495`).
   - **3 blocked** (`lightgbm_vendor_challenger` using `fs_phase9_legacy_full_20` unverified DM/HMS vendor fields — `governance_eligible=0`).
   - **2 blocked** (`legacy_proxy` — `ARCHIVED`).
3. **Genuine Universe & Metadata Honesty:**
   - `russell`: `208` tickers (`341,265` rows, `100%` OHLCV overlap)
   - `growth`: `828` tickers (`1,499,117` rows, `100%` OHLCV overlap)
   - `value`: `704` tickers (`1,297,826` rows, `100%` OHLCV overlap)
   - Legal company names are unavailable in `meta_dim_security.parquet` (`sector`, `anchor`, `confidence_tier` only), so `company_name` is returned honestly as `null`.
4. **Strict Causal & Local Attribution Guarantees:**
   - Trailing OHLCV chart queries enforce `date <= session_date` at retrieval time.
   - Local feature contributions are returned **only** where exact math is supported (`XGBOOST_TREE_SHAP_PRED_CONTRIBS` with additive margin sum check, or `LOGISTIC_LINEAR_TERMS`). Other families explicitly report unavailable.
   - Non-finite / missing / weekend / mismatched book observations fail closed (`404` / `422`).
5. **Security & Isolation:**
   - Browser never receives V4 tokens, DB credentials, or host filesystem paths.
   - Enterprise replay history writes exclusively to `prediction_research_history` (org-scoped, `003_prediction_history.sql`), completely separate from the immutable V4 prospective capture ledger.
   - Governance locks remain non-overridable (`SHADOW_ONLY`, `production_eligible=false`, `live_weight=0.0`, `pit_certified=false`).
