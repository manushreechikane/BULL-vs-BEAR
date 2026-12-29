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
| Horizon control 1D / 5D / 1M | Click | Requests `/v1/market/overview?horizon=1\|5\|21` and refreshes the regime label, components, evidence and regime strip. 5D is the default. The choice persists in this browser (`bvb.prefs.v1`) |
| Regime probabilities | n/a | Shown only when `regime.probabilities` is present. Otherwise the panel shows the rule label, its three components, and the note "Regime probabilities are not shown. No regime model has passed validation yet." |
| Evidence item | Click / Enter | Expands inline to show source, as-of, method and a "View formula and inputs" link. Only one item is open at a time. Esc collapses it. No score or weight is shown |
| Evidence row | Hover | Highlights the matching items in Developments (same factor tag) |
| Regime strip cell | Hover | Tooltip: date, regime, probability that day |
| Trend chart | Hover / drag | The crosshair snaps to the nearest session and the readout strip updates. Dragging selects a range and zooms; double-click resets |
| Trend chart range 1M–5Y | Click | Changes the window. Regime shading and moving averages recompute |
| Sector tile | Hover | Shows sector name, change, weight, advancers/decliners |
| Sector tile | Click | Opens the Sector view inside Overview (`/v1/market/sectors/{sector_id}`). It is not a primary navigation item |
| India VIX | n/a | Partial state while `india_vix` is null: "Not available yet · source not verified". The panel shows Nifty 500 realised volatility instead |
| Watchlist row | Click / Enter | Opens Stock Intelligence for that stock. The watchlist is stored in this browser (`bvb.watchlist.v1`) |
| Developments | n/a | Prototype: empty state ("Developments are not available in the prototype"). Beta: each item opens a side sheet with headline, publisher, time and the evidence it affects |

## Stock Intelligence
| Element | Action | Result |
|---|---|---|
| Price chart range | Click | 1M / 3M / 6M / 1Y / 5Y. 1Y is the default |
| Overlay chips | Toggle | SMA 50, SMA 200, Bollinger, Volume. Values come from the API `series` and are never recomputed in the frontend. State persists in this browser (`bvb.prefs.v1`) |
| Price chart | Hover | Crosshair with OHLC + volume readout. Event markers (results, dividends) show their filing on hover |
| Evidence family count bar | Click | Scrolls to the matching items in the bull case or bear case and highlights them |
| Evidence item | Click | Expands the provenance: source URL, as-of, fetch time, transformation |
| Forecast horizon row | Hover | Shows the reliability slice for that horizon (n, base rate, hit rate, Brier, link to the curve). A horizon with `status: unavailable` shows its reason instead of numbers |
| Explainability contribution | Click | Filters the plain-language explanation and the evidence list to that family. Contributions are in log-odds, aggregated by family |
| "What would change this view" | n/a | Lists `invalidation` rules. Items with evidence say "Computed"; items without data say "Watching". No predicted effect on the probability is shown |
| Watchlist button | Click | Adds or removes the stock. The button label toggles to "In watchlist" |

## Navigation (D-22)
Primary navigation: **Overview, Stock Intelligence, Watchlist.** Sectors and Developments are views inside Overview.

## Prototype links (Subframe)
- Market Overview → TCS watchlist row, or sidebar "Stock Intelligence" → Stock Intelligence — TCS.
- Stock Intelligence → sidebar "Overview" → Market Overview.

## Data source per panel
Every panel maps to an endpoint in `docs/architecture/04-api-contract.md` and handles its own `data_status` (fresh / stale / partial / unavailable).

| Panel | Endpoint |
|---|---|
| Regime, breadth, indices, India VIX | `/v1/market/overview` |
| Market evidence | `/v1/market/evidence` |
| Market trend chart | `/v1/market/benchmark/prices?index=NIFTY500` |
| Sector heatmap / sector view | `/v1/market/sectors`, `/v1/market/sectors/{id}` |
| Developments | `/v1/market/developments` (empty in prototype) |
| Stock header, risk conflict | `/v1/stocks/{symbol}/summary` |
| Price chart, overlays, events | `/v1/stocks/{symbol}/prices` |
| Evidence summary, bull/bear case, invalidation | `/v1/stocks/{symbol}/bull-bear`, `/evidence` |
| Forecast horizons | `/v1/stocks/{symbol}/forecast` |
| Risk | `/v1/stocks/{symbol}/risk` |
| Technical indicators | `/v1/stocks/{symbol}/technical` |
| Fundamentals | `/v1/stocks/{symbol}/fundamentals` (pilot sample only) |
| Explainability | `/v1/stocks/{symbol}/explain` |
| Search | `/v1/search` |
| Watchlist, preferences | browser storage `bvb.watchlist.v1`, `bvb.prefs.v1` |

## Compliance rules for UI copy (from `docs/research`)
- Never use buy / sell / hold, target price, stop loss, top picks, or model portfolios.
- **No numeric bull vs bear score** (D-17). Evidence is shown as per-family for / against / neutral counts, labelled "provisional".
- **No score or weight on evidence items** (D-18).
- Show these separately: probability of positive return (after the cost threshold), the 90% interval, uncertainty (interval width: narrow / typical / wide), and historical reliability (n, base rate, hit rate). **Never use the word "confidence"** (D-19).
- Data the prototype doesn't have (India VIX, regime probabilities, news, Developments, unaccepted forecast horizons) uses the unavailable state with its reason. Never show placeholder numbers.
- The risk conflict ("bullish evidence, unusually high risk") is a separate banner. It is never folded into the score.
- Every number shows provenance on demand. A figure without a source is a bug.
- A persistent footer disclaimer: educational research tool, not investment advice, not SEBI registered.
- Generated text comes from templates that cite evidence IDs. An LLM may only reword it, never add numbers or causes.

## Motion
- Row expand/collapse: 160ms ease-out on height and opacity.
- Value updates on horizon change: 200ms cross-fade on figures; bars animate their width over 240ms.
- Respect `prefers-reduced-motion`: switch to instant changes.
