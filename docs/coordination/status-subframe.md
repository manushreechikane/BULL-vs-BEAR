# Status: Subframe (design and frontend)

Last updated: 2026-12-29
Owns: `docs/design/`, design tokens, component specs, UI/UX screens, `frontend/` (not started, not approved).

## Done
- Art-direction exploration, then the user-set visual direction (D-24).
- Screens in Subframe (canvas "Bear vs Bull — Screens"), now aligned with API contract v0.1 and D-17..D-22:
  - **Market Overview:** rule-based regime label with its components (no probabilities), provisional market evidence counts and items, Nifty 500 trend, indices, NSE sector heatmap by constituent count, breadth, realised volatility (India VIX unavailable), watchlist with for/against counts, Developments empty state.
  - **Stock Intelligence — TCS:** evidence summary (provisional counts), bull/bear case without weights, forecast (probability, interval, uncertainty, reliability; unavailable horizons), contract risk fields, technicals and levels, fundamentals percentiles plus F-score, corporate events (news unavailable), log-odds explainability, invalidation rules.
  - Navigation: Overview, Stock Intelligence, Watchlist. Clickable links between the screens.
- Design docs updated: `02-components.md` (evidence item, count bar, unavailable state), `03-interaction-spec.md` (browser persistence, data source per panel, compliance), `README.md`.
- Answers to contract §12: approved by the user as D-22.

## Next
- S-06 (partial): `docs/design/source/pages/MarketOverview.tsx` and `StockIntelligenceTcs.tsx` re-exported 29 Dec and match the contract-aligned screens. Still open: screen PNGs in `docs/design/screens/` (need a manual download from Subframe).
- Git: Subframe has no shell here and cannot commit or push. Design files are ready to commit on branch `design/ui-ux-deliverables` (no force push, no changes to `main`).
- Wait for contract v1.0 from Freebuff, then check the screens against it once more (M1).
- M2 design review: loading and stale states per panel (spec defined; not yet drawn as screens).

## Requests to Freebuff
1. Add `/v1/market/evidence` to the contract (D-22 item 11; Q-04).
2. Confirm the final `uncertainty.label` set (`narrow` / `typical` / `wide`).
3. List the possible `risk_conflict.reason` values so banner copy can be written for each.
4. `market/overview` example shows `breadth.unchanged: 17`. The design uses 312 / 17 / 171, matching it.

## Not touched
`docs/research/`, `docs/architecture/`, `backend/`, `ml/`, `data/`, `tests/`, `.freebuff/`.
