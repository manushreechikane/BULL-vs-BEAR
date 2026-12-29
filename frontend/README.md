# Bear vs Bull — frontend prototype

Working Next.js frontend for the Bear vs Bull prototype (Market Overview, Stock Intelligence,
Watchlist). It follows the approved Subframe design and the API contract v1.2
(`docs/architecture/04-api-contract.md`).

> **Simulated data only.** Every number is generated mock data from a clearly separated mock layer.
> No live NSE feed is connected, no forecasting model is trained or validated, and nothing here is
> investment advice. The UI labels the data as simulated on every screen and in the footer.

## Prerequisites

- **Node.js 20 or newer** (recommended path), or **Bun 1.2+** if Node is not installed.
- No backend service, database or API key is needed: the app runs on the simulated data layer by
  default.
- Internet access is optional. Google Fonts are loaded from the web; the app falls back to system
  fonts when offline.

## Run locally

From the repository root:

```bash
cd frontend
npm install
npm run dev
```

Open <http://127.0.0.1:3000> in your browser.

With Bun instead of Node:

```bash
cd frontend
bun install
bun run dev
```

If Bun is installed but Node is not available on your PATH, let Bun run the Next.js CLI itself:

```bash
bun --bun run dev
```

Production check:

```bash
npm run build
npm start        # serves the built app on http://127.0.0.1:3000
npm run typecheck
```

## Pages and interactions

| Route | Page | Works |
|---|---|---|
| `/` | Market Overview | Regime label and components, horizon 1D/5D/1M (saved to `bvb.prefs.v1`), regime strip, market evidence counts and expandable rows, interactive Nifty 500 trend chart with range chips and hover/touch crosshair, indices, sector heatmap (click a tile to open the Sector view; Esc closes it), breadth, volatility, India VIX unavailable state, watchlist rows (click opens the stock), Developments unavailable state |
| `/stocks/TCS` (any of 40 simulated symbols, e.g. `/stocks/INFY`, `/stocks/RELIANCE`, `/stocks/SUNPHARMA`, `/stocks/YESBANK`) | Stock Intelligence | Price chart with 1M–5Y ranges, overlay toggles (SMA 50, SMA 200, Bollinger, Volume; saved in `bvb.prefs.v1`), hover/touch crosshair readout, event markers and past corporate events; expandable Bull/Bear evidence rows; family counts click-highlight matching rows; Show all / Show fewer; forecast horizons with unavailable reasons; risk panel; technicals; fundamentals (pilot sample; `not_in_pilot` elsewhere); explainability with family filter; invalidation rules; Add to / In watchlist button (`bvb.watchlist.v1`); no-trade/suspended symbol state (`YESBANK`, D-26) |
| `/watchlist` | Watchlist | Lists saved names from browser storage, opens a stock, removes a name, empty state |

Top bar on every page:

- **Search** — `/` focuses it; matches ticker, company name and ISIN in the simulated universe;
  arrow keys move; Enter or click opens Stock Intelligence; Esc clears.
- **Demo state** — switches the mock data scenario to exercise the contract states:
  `Fresh`, `Stale data`, `Partial data`, `API error` (market evidence, sectors and forecast return a
  simulated HTTP 500 with a Retry link; the rest of the page keeps working).
- **Simulated data, not live** badge and a persistent footer disclaimer.

## Data layer (mock now, backend later)

- `src/lib/api/types.ts` — contract v1.2 types (envelope, meta, states, reasons).
- `src/lib/api/client.ts` — `BvbApi` service interface. The UI only talks to this interface.
- `src/lib/api/mock.ts` — mock implementation. All values are simulated and labelled.
- `src/lib/api/http.ts` — real-backend implementation of the same interface (`/v1` endpoints).
- `src/lib/api/index.ts` — picks the implementation: mock by default, HTTP when
  `NEXT_PUBLIC_DATA_SOURCE=http` and `NEXT_PUBLIC_API_BASE_URL` are set (see `.env.example`).
- `src/lib/mock/` — seeded simulated universe and series generator.
- `src/lib/client/` — `useApi` hook, scenario context, browser storage (`bvb.watchlist.v1`,
  `bvb.prefs.v1`), formatting helpers.

To switch to the real backend later: start the backend, copy `.env.example` to `.env.local`, set
`NEXT_PUBLIC_DATA_SOURCE=http` and `NEXT_PUBLIC_API_BASE_URL`, and restart the dev server.

## Not in this increment

- No production ingestion, paid data subscriptions, authentication, deployment or CI.
- No trained forecasting model. Forecast and explainability values are simulated contract fields.
- The review branch `design/ui-ux-deliverables` and `main` are unchanged. This work is on
  `frontend/implementation`; no merge or PR yet.
