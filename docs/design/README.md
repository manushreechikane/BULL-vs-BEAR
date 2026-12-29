# Bear vs Bull: design

Owner: UI/UX track. This folder covers design only. Research lives in `docs/research/` and is owned by the research track; it is not edited here.

## Where the designs live
The editable source is the Subframe project "bear vs bull", canvas **Bear vs Bull — Screens**:
- **Market Overview**: rule-based market regime label, market evidence (provisional counts, no score), Nifty 500 trend, indices, NSE sector heatmap, breadth, volatility (India VIX shown as unavailable), watchlist, Developments (empty state in the prototype).
- **Stock Intelligence — TCS**: price chart, evidence summary (provisional counts by family, no score), bull case vs bear case, forecast horizons (probability, interval, uncertainty and historical reliability kept separate), risk, technicals, fundamentals, corporate events, explainability. News and sentiment show an unavailable state in the prototype.

Both screens map every figure to a field in API contract v1.0 (`docs/architecture/04-api-contract.md`, owned by the backend track). Fields the contract doesn't provide are not shown.

The canvas "Market Overview — Directions" holds the three early art-direction explorations. The final look evolved from direction 1.

Subframe exports React + Tailwind. There is no native Figma file.

## Design principles
1. **Verdict, then evidence, then data.** Each screen answers "what does the model think and why" in its top band. Everything below backs that up.
2. **Evidence, not instructions.** Two-sided arguments, signed contributions, and "what would change this view". The UI never uses buy/sell language (SEBI, see research §1).
3. **Keep different numbers apart.** Evidence counts (provisional, never a score), the probability, the interval, the uncertainty and the track record are each labelled for what they are. Data the prototype lacks shows an unavailable state, never a placeholder.
4. **Provenance everywhere.** Every evidence item names its source and as-of time.
5. **Colour carries direction only.** Emerald and red appear only for bull/bear signals, always next to a sign or a word.
6. **Dense, not cluttered.** Panels are separated by surface tone instead of borders, and figures use a monospaced face so columns line up.

## Files
| File | Contents |
|---|---|
| `01-design-tokens.md` | Colour, type, shape, spacing, breakpoints, with usage rules |
| `theme.css` | Tailwind v4 token export |
| `02-components.md` | Component APIs and repeated patterns |
| `03-interaction-spec.md` | Behaviour, states, prototype links, compliance rules for copy, motion |
| `04-responsive.md` | Breakpoints and what gives way first as the screen narrows |
| `source/pages/MarketOverview.tsx` | Screen 1 as React + Tailwind (static design reference) |
| `source/pages/StockIntelligenceTcs.tsx` | Screen 2 as React + Tailwind (static design reference) |
| `source/components/*.tsx` | SignalBadge, SidebarItem, PanelHeader |
| `source/utils.ts` | `twClassNames` helper used by the components |
| `screens/` | PNG exports of both screens (desktop 1440, mobile 375) |

**The `.tsx` files are static design references, not working screens.** They hold hard-coded sample data, with no state, data fetching, routing or tests, and they have not been built or run. Pages import components from `@/ui/components/...`; point that alias at `source/components` (or move the files) before using them. Frontend implementation starts only after explicit approval.

## Open items
- Collapsed sidebar rail for 768–1100px.
- Sector, Risk centre and Model observatory screens.
- Legal review of evidence and forecast wording (research §1.3) before any public release.
- Market cap and 52-week low/high were removed from the stock header because contract v1.0 has no such fields. They can come back if the backend track adds them.
