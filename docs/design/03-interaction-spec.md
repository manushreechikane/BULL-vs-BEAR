# Interaction specification

These specs apply to both screens (Market Overview and Stock Intelligence). The designs are static, so this file defines the behaviour they imply.

## Global
- **Search** (top bar): `/` focuses it. It matches ticker, company name and ISIN. Arrow keys move through results, Enter opens Stock Intelligence. Esc clears the field and blurs it.
- **Data freshness**: the top bar always shows the as-of time ("as of close, Mon 28 Dec 2026"). Data is end-of-day from NSE bhavcopy. If sessions are missing, show "Data missing for N sessions" in the affected panel. Never forward-fill silently.
- **Focus**: every interactive element shows a 2px `focus` outline with a 2px offset. Tab order runs sidebar → top bar → panels in reading order, and each panel goes header actions → rows.
- **Hover**: rows and tiles use `surface-raised`. Hover only previews; nothing commits on hover.
- **Loading**: skeleton bars in `surface-raised` at the final size, so the layout doesn't shift. No spinners inside panels.
- **Empty / error**: each panel handles its own state with one line of text and a retry link, so one failing panel never blanks the page.

## Market Overview
| Element | Action | Result |
|---|---|---|
| Horizon control 1D / 5D / 1M | Click | Recomputes the regime probability, evidence rows and regime strip for that horizon. 5D is the default. The choice persists per user |
| Evidence row | Click / Enter | Expands inline to show source, model weight, 30-day trend and a "View detail" link. Only one row is open at a time. Esc collapses it |
| Evidence row | Hover | Highlights the matching items in Developments (same factor tag) |
| Regime strip cell | Hover | Tooltip: date, regime, probability that day |
| Trend chart | Hover / drag | The crosshair snaps to the nearest session and the readout strip updates. Dragging selects a range and zooms; double-click resets |
| Trend chart range 1M–5Y | Click | Changes the window. Regime shading and moving averages recompute |
| Sector tile | Hover | Shows sector name, change, weight, advancers/decliners |
| Sector tile | Click | Opens the sector view (Sectors module) |
| Watchlist row | Click / Enter | Opens Stock Intelligence for that stock |
| Development item | Click | Opens the source in a side sheet with the headline, publisher, time and the evidence it affects |

## Stock Intelligence
| Element | Action | Result |
|---|---|---|
| Price chart range | Click | 1M / 3M / 6M / 1Y / 5Y. 1Y is the default |
| Overlay chips | Toggle | SMA 50, SMA 200, Bollinger, Volume. State persists per user |
| Price chart | Hover | Crosshair with OHLC + volume readout. Event markers (results, dividends) show their filing on hover |
| Evidence family bar | Click | Scrolls to the matching items in the bull case or bear case and highlights them |
| Evidence item | Click | Expands the provenance: source URL, as-of, fetch time, transformation |
| Forecast horizon row | Hover | Shows the calibration slice for that horizon (reliability curve, n) |
| Explainability contribution | Click | Filters the plain-language explanation and the evidence list to that family |
| Watchlist button | Click | Adds or removes the stock. The button label toggles to "In watchlist" |

## Prototype links (Subframe)
- Market Overview → TCS watchlist row → Stock Intelligence — TCS.
- Stock Intelligence → sidebar "Overview" → Market Overview.

## Compliance rules for UI copy (from `docs/research`)
- Never use buy / sell / hold, target price, stop loss, top picks, or model portfolios.
- The bull vs bear score is a **weighted share of evidence (−100 to +100)** and must never be shown as a probability.
- Show these separately: probability of positive return (after costs), forecast interval, confidence, and historical reliability (with base rate and n).
- The risk conflict ("bullish evidence, unusually high risk") is a separate banner. It is never folded into the score.
- Every number shows provenance on demand. A figure without a source is a bug.
- A persistent footer disclaimer: educational research tool, not investment advice, not SEBI registered.
- Generated text comes from templates that cite evidence IDs. An LLM may only reword it, never add numbers or causes.

## Motion
- Row expand/collapse: 160ms ease-out on height and opacity.
- Value updates on horizon change: 200ms cross-fade on figures; bars animate their width over 240ms.
- Respect `prefers-reduced-motion`: switch to instant changes.
