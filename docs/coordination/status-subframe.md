# Status: Subframe (design and frontend)

Last updated: 2026-12-29
Owns: `docs/design/`, design tokens, component specs, UI/UX screens, `frontend/` (not started, not approved).

## Done
- Art-direction exploration (3 directions). The user then set the visual direction (D2).
- Screens in the Subframe project, canvas "Bear vs Bull — Screens":
  - Market Overview (NSE): regime, evidence, Nifty trend, indices, sectors, breadth, India VIX, watchlist, developments
  - Stock Intelligence — TCS: price chart, evidence, bull/bear case, forecast horizons, risk, technicals, fundamentals, news, explainability
  - Clickable links between the two screens
- Theme tokens and 3 components: SignalBadge, SidebarItem, PanelHeader.
- Handoff docs in `docs/design/`: tokens (`theme.css`), components, interaction spec, responsive approach, React + Tailwind source.

## In progress / next
- **Blocked on user approval of O1–O10** (`decisions.md`). Once approved, update both screens and the design docs to match API contract v0.1:
  - Replace the −100..+100 score with per-family counts and a "provisional" label (O1)
  - Remove scores, weights and score-length bars from evidence rows (O2)
  - Rename "Confidence" to "Uncertainty" (interval width) (O3)
  - Add empty, partial and label-only states: Developments, India VIX, regime probabilities (O5, O6, O9)
  - Reduce the sidebar to Overview, Stock Intelligence, Watchlist (O7)
  - Sector tile area by constituent count while weights are unavailable (O4)
- Fix Market Overview overflowing by 9px at 375px width.
- PNG exports in `docs/design/screens/`: waiting for the user to save them (no download tool available).

## Known gaps between the current designs and contract v0.1
The screens still show sample values the contract doesn't provide in the prototype: the market and stock evidence score, evidence weights, a numeric India VIX, regime probabilities, Developments items, the news sentiment panel, "Confidence" wording, the 30-day evidence trend, and stock risk fields such as "Next event". They stay until the user approves O1–O10.

## Requests to Freebuff
1. Confirm whether `/v1/market/evidence` (O8) will exist, so the market evidence panel has a source.
2. `uncertainty.label` values (`narrow` / `typical` / `wide`): please confirm the final set so the design can define a style for each.
3. Stock risk: is an upcoming-event field (next results date) planned? The design shows "Next event". If not, it will be removed.
4. `risk_conflict.reason`: please list the possible values so the banner copy can be written for each.

## Not touched
`docs/research/`, `docs/architecture/`, `backend/`, `ml/`, `data/`, `tests/`, `.freebuff/`.
