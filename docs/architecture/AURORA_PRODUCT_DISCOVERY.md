# Aurora product discovery — website enhancement

## Scope
- Preserves the existing Aurora landing hero and all authentication, organization, MFA and protected research workspace behavior.
- Adds direct Home navigation, same-route scroll-to-top, active route styling, keyboard-closeable desktop disclosure menus, responsive mobile navigation, and a product-films destination.
- Adds a home-page film gallery and standalone `/films` route. Each film is 60 seconds, 1280×720, H.264/AAC, local MP4 with poster, native playback controls, accessible written transcript and download. Playback pauses the previously played film; no autoplay and no external media trackers.
- Adds guided illustrative research workflow, technical/commercial evaluation links and concise FAQs. All links are to existing authorized destinations.
- No paid entitlements, account security changes, market trading, external email delivery, public deployment, or performance certification are introduced.

## Product media
The two films are original explanatory motion graphics with generated editorial imagery, the existing Aurora brand artwork and an original instrumental score. The films use on-screen English text (no spoken narration); panels are illustrative, not live financial metrics. The storyboard is shared with the transcripts in `apps/website/src/lib/product-films.json`. The render script is in `scripts/media/render_product_films.py`; Pillow, NumPy, Open Sans fonts and FFmpeg are needed only for optional re-rendering. The private source score/continuation is not checked into Git. Final MP4s are committed so normal installation does not need media tools.

Film 1: `intelligence-in-focus.mp4` — book research, models, feature lineage and bounded inference.
Film 2: `confidence-by-design.mp4` — verified identity, MFA, organization access, monitoring and governance.

## Verification
- TypeScript + Next.js production build (58 routes generated).
- Existing six unit tests passed.
- Local HTTP 200 for Home, Pricing and Films; both posters and MP4s returned 206 on byte-range requests with correct MIME types.
- FFprobe verified 60.000 seconds, 1280×720, H.264 video and AAC audio for both files. Both decoded end-to-end; frame samples and rendered layouts reviewed.
- Added `tests/e2e/verify_product_discovery.py` for Home navigation, disclosures, two-film playback, transcript, guided workflow, FAQ and responsive widths. This environment does not have a working Chromium executable; interactive execution is pending on a machine with Playwright browsers installed. Do not treat HTTP checks as browser E2E evidence.

## Local verification
From the project root after pulling the update:
```powershell
npm run typecheck
npm run test:unit
npm run build
.\scripts\start_enterprise.ps1 -BuildWeb
```
Open http://127.0.0.1:3100 and http://127.0.0.1:3100/films.
With Python Playwright and its Chromium installed, run:
```powershell
python tests/e2e/verify_product_discovery.py
```

Governance: SHADOW_ONLY; local research; no production promotion or live execution, and independent validation remains pending.
