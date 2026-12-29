# Status: Subframe (design and frontend)

Last updated: 2026-12-29
Owns: `docs/design/`, design tokens, component specs, UI/UX screens, `frontend/` (not started, not approved).

## Done
- Art-direction exploration, then the user-set visual direction (D-24).
- Screens in Subframe (canvas "Bear vs Bull — Screens"), aligned with API contract **v1.0** and D-17..D-25:
  - **Market Overview:** rule-based regime label with its components (no probabilities), provisional market evidence counts and items, Nifty 500 trend, indices, NSE sector heatmap by constituent count, breadth, realised volatility (India VIX unavailable), watchlist with for/against counts, Developments empty state.
  - **Stock Intelligence — TCS:** evidence summary (provisional counts), bull/bear case without weights, forecast (probability, interval, uncertainty, reliability; unavailable horizons), contract risk fields, technicals and levels, fundamentals percentiles plus F-score, past corporate events (news unavailable), log-odds explainability, invalidation rules.
  - Navigation: Overview, Stock Intelligence, Watchlist. Clickable links between the screens.
- **Contract v1.0 confirmed (S-07, I-06).** Field-by-field check of both screens. Removed from the stock screen because no contract field exists: market cap, 52-week low/high (now "To 52-week high", `dist_52w_high_pct`), and the upcoming board-meeting event (`next_event` not in prototype). No contract changes requested.
- Design docs: `README.md` (wording now counts, not scores; news unavailable; `.tsx` files are static references), `02-components.md`, `03-interaction-spec.md`.
- `docs/design/source/` code matches the screens. PNGs are in `docs/design/screens/`.
- Integration issues I-01..I-12: design side closed in the index.

## Next
- Replace `02-stock-intelligence-tcs-desktop.png` and `-mobile.png` with the 29 Dec re-export (stock header changed after the PNGs were saved).
- Commit on `design/ui-ux-deliverables` (Freebuff commits for Subframe; Subframe has no shell here). No force push, no changes to `main`.
- S-04 / M2 design review: loading and stale states per panel (spec defined; not yet drawn as screens).

## Requests to Freebuff
- Commit Subframe's changed files listed in the hand-off message on `design/ui-ux-deliverables`.
- Close M1 in Freebuff's rows (F-06, PROJECT-STATUS) now that v1.0 is confirmed.
- Earlier requests (market evidence endpoint, `uncertainty.label` set, conflict reasons) are answered in contract v0.2/v1.0 §14.

## Not touched
`docs/research/`, `docs/architecture/`, `backend/`, `ml/`, `data/`, `tests/`, `.freebuff/`, `PROJECT-STATUS.md`, Freebuff's task rows.
