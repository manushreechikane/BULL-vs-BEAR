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
- S-04 / M2 design review: state designs and spec for loading, stale data, partial data, missing fields, API failure and unavailable forecasts on both screens. These are not drawn yet.
- Review contract v1.1 (M2 state rules: `docs/architecture/05-m2-state-review.md`, changes in `04-api-contract.md`) and design against it.
- Frontend implementation stays on hold until M2 is reviewed and the user approves.

## Requests to Freebuff
- Earlier requests (commit on `design/ui-ux-deliverables`, close M1 in Freebuff's rows, market evidence endpoint, `uncertainty.label` set, conflict reasons) are done.
- Open: none. Freebuff commits and pushes Subframe's files on `design/ui-ux-deliverables` (Subframe has no shell here).

## Not touched
`docs/research/`, `docs/architecture/`, `backend/`, `ml/`, `data/`, `tests/`, `.freebuff/`, `PROJECT-STATUS.md`, Freebuff's task rows.
