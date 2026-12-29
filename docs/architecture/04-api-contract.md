# Bear vs Bull — API Contract (prototype, v1.2 — for M2 confirmation)

Status: **v1.2 — published for M2 (states, freshness, absence, errors).** v1.0 was confirmed by
the UI/UX track on 2026-12-29 and closed milestone M1 (API agreement, P0a). v1.1 added the M2
state rules; v1.2 resolves three user review findings (no-trade sessions, 409 vs `data_status`,
fundamentals freshness) recorded as D-26, D-27 and D-28. Owner: backend/research track (Freebuff).
See `05-m2-state-review.md` for the reasoning.
Date: 2026-12-29
Parent: `03-system-architecture.md` §5. Source of truth for field names, meanings and absence rules.

Purpose of this document: the frontend and the backend must not invent data separately. Every
number on a screen must map to a field defined here, with a stated calculation and a stated reason
when the field can be absent.

---

## 1. Prototype scope for this contract

- Universe: **Nifty 500** (point-in-time membership). Any Nifty 500 member symbol can be queried.
- Data: end-of-day NSE bhavcopy, NSE corporate actions, NSE index and sector index prices,
  point-in-time fundamentals for the pilot sample (10–15 Nifty 50 companies first), exchange
  announcement headlines (manual gold set only at P).
- **Not in prototype:** automated news feed, sentiment scores in the API, accounts, server-side
  watchlist, alerts, intraday, numeric Bull/Bear score.
- Endpoints are read-only. No writes. No recommendation endpoints.

---

## 2. Conventions

### 2.1 Envelope (every endpoint except `/v1/health`)

```json
{
  "meta": {
    "as_of": "2026-12-28T10:00:00Z",
    "generated_at": "2026-12-28T13:05:00Z",
    "freshness_basis": "session",
    "expected_session": "2026-12-28",
    "loaded_session": "2026-12-28",
    "data_status": "fresh",
    "stale_reason": null,
    "sessions_missing": 0,
    "sources": [
      { "name": "NSE bhavcopy", "source_date": "2026-12-28", "url": "https://..." }
    ],
    "model_versions": ["xgb_dir_5d@1.0.0"],
    "disclaimer": "Educational research tool. Not investment advice. Not SEBI registered."
  },
  "data": {}
}
```

| Field | Meaning |
|---|---|
| `as_of` | Market data time the payload reflects (ISO 8601, UTC). For EOD data: the close of the last loaded session |
| `generated_at` | When the response was built |
| `freshness_basis` | `session` (default: all endpoints except fundamentals) or `disclosure` (`/v1/stocks/{symbol}/fundamentals`, §2.8) |
| `expected_session` | Session basis: latest trading session whose ingestion deadline (19:30 IST) has passed at `generated_at` (see §2.7). Disclosure basis: `null` |
| `loaded_session` | Session basis: latest validated **market** session behind this payload — the oldest latest-validated session among the market datasets this endpoint requires. It is never per symbol; a symbol that did not trade on that session does not change it. Disclosure basis: `null` |
| `data_status` | `fresh` = `loaded_session` = `expected_session` and all required datasets passed validation (or, on disclosure basis, the fundamentals check is current, §2.8). `stale` = a required dataset has no validated session for `expected_session` (`sessions_missing` ≥ 1), or a newer filing is not loaded / the weekly check is overdue on disclosure basis. `partial` = current, but some optional dataset or field is missing. **There is no `unavailable` value:** a dataset that was never loaded is HTTP 409 `data_unavailable`, an error response with no `meta` and no `data` (D-27; §2.5) |
| `stale_reason` | `null` unless `data_status` = `stale`: `ingestion_pending`, `ingestion_failed`, `validation_failed`, `source_unavailable`, `calendar_unavailable`, `disclosure_missing` (disclosure basis only) |
| `sessions_missing` | Session basis: number of trading sessions after `loaded_session` up to and including `expected_session` (0 when fresh). Disclosure basis: `0` |
| `disclosure` | Present only when `freshness_basis` = `disclosure`; absent on session basis. Latest loaded announcement, latest period, last refresh and expected refresh date (§2.8) |
| `sources` | Datasets used for this payload, with date and source URL |
| `model_versions` | Model IDs that produced any number in the payload (empty if none) |
| `disclaimer` | Fixed string, same on every response |

Panel-level freshness: panels on Market Overview and Stock Intelligence have separate data
sources. Each endpoint envelope carries its own `data_status`, so one stale panel never hides a
fresh one.

### 2.2 Units and naming

| Rule | Value |
|---|---|
| Timestamps | ISO 8601 UTC (`2026-12-28T10:00:00Z`) |
| Session dates | `YYYY-MM-DD` (IST trading session) |
| Probabilities and rates | decimal 0–1 (`0.56` = 56%) |
| Percentage changes / returns | **percent units** with `_pct` suffix (`1.24` = +1.24%, `-0.85` = −0.85%) |
| Prices | INR, rupee value (`1890.50`) |
| Quantities | shares (`124503`, `delivery_pct` = 0–1 decimal) |
| Ratios | decimal (`roe: 0.184` = 18.4%), unit shown in the `unit` field of ratio objects |
| `symbol` | NSE symbol, uppercase (`TCS`, `RELIANCE`, `BAJFINANCE`). Paths use `symbol`; response includes `isin` |

### 2.3 Enumerations (fixed; frontend maps to labels and colours)

| Enum | Values |
|---|---|
| `direction` | `pro` (bullish), `con` (bearish), `neutral` |
| `family` | `technical`, `fundamental`, `risk`, `market`, `news` (`news` is absent at prototype) |
| `regime_label` | `strong_bull`, `weak_bull`, `sideways`, `weak_bear`, `strong_bear`, `high_volatility`, `low_volatility`, `uncertain` |
| `regime_model_class` | `risk_on`, `choppy`, `risk_off` |
| `freshness_basis` | `session`, `disclosure` |
| `data_status` | `fresh`, `stale`, `partial` (definitions in §2.1). No `unavailable` value: dataset not loaded = HTTP 409 (D-27) |
| `stale_reason` | `ingestion_pending`, `ingestion_failed`, `validation_failed`, `source_unavailable`, `calendar_unavailable`, `disclosure_missing` |
| `trade_status` | `traded`, `no_trade` (D-26; §2.7) |
| `forecast_status` | `ok`, `unavailable` |
| `absence_reason` | `insufficient_history`, `model_not_accepted`, `not_in_prototype`, `not_in_pilot`, `data_missing`, `stale_data`, `source_not_available`, `not_validated`, `not_applicable_for_sector` |
| `event_type` | `results`, `dividend`, `split`, `bonus`, `board_meeting`, `order_win`, `capex`, `management_change`, `regulatory_action`, `rating_action`, `buyback`, `fund_raise`, `legal`, `other` |

### 2.4 Absence rule (important)

A field that cannot be computed is `null` and carries a reason from `absence_reason`. The backend
never returns 0, an empty string, or a forward-filled value in place of missing data. The frontend
shows its defined empty/partial state for that field.

Reason naming rules (v1.1, full audit in `05-m2-state-review.md` §3):
1. A value inside its own object carries a sibling `reason` in that object:
   `india_vix: { "value": null, "reason": "source_not_available" }`.
2. A nullable scalar in a parent object carries `<field>_reason` in the same parent:
   `score: null, "score_reason": "not_validated"`.
3. A list with no items is `[]`, never `null`.
4. Exception: warm-up fields in `series` (`sma50`, `sma200`, `bb_upper`, `bb_lower`) are `null`
   until their window is filled (50, 200, 20 sessions) and carry no reason. The frontend hides
   that overlay line until its first non-null value.
5. Reason codes come only from `absence_reason`. No free-text reasons.

Example:

```json
"forecast": { "status": "unavailable", "reason": "model_not_accepted" }
```

### 2.5 Errors

```json
{ "error": { "code": "symbol_not_found", "message": "Symbol not in Nifty 500.", "detail": {}, "retryable": false } }
```

An error response carries no `data`. One failed request never blanks the page.

| HTTP | `code` | When | Level | `retryable` | Frontend behaviour |
|---|---|---|---|---|---|
| 400 | `bad_request` | Bad parameter (e.g. unknown `range`, horizon not in {5,21,63}) | Panel (client bug) | `false` | One-line panel error; no auto retry; fix the request |
| 404 | `symbol_not_found` | Symbol not in the prototype universe | Stock page | `false` | "Symbol is not in the Nifty 500 prototype universe"; search and navigation stay usable |
| 409 | `data_unavailable` | Dataset needed for this endpoint has never been loaded or validated. This is an **error response only**: no `data` envelope, no `meta`, no `data_status` value (D-27) | Panel | `false` until the dataset is ready | "Data for this panel is not ready yet" + manual retry link; `/v1/status/data` shows readiness |
| 500 | `internal_error` | Unexpected failure (logged) | Panel | `true` | Panel error + retry link. One automatic retry after 2 s, then manual only |
| 503 | `service_not_ready` | Daily job running or database not ready; sends `Retry-After` (seconds, default 60) | Global | `true` | Global banner. Follow `Retry-After`. Last successful data stays visible with its original timestamps, marked "last updated". Stop after 3 attempts, then manual reload |

Network error or timeout (10 s) is handled like 500. Retries: read-only GETs, so retries are safe.
Never retry 400 or 404; never auto-retry 409. Last-good data is kept in memory for the page session
and shown with its own `as_of`; it is never re-timestamped as fresh.

### 2.6 Copy rules that the contract enforces

- No field, label, or `template_lines` text contains buy, sell, hold, target price, stop loss,
  top picks, model portfolio, or recommendation language.
- No aggregate Bull/Bear score field exists in the prototype.
- No evidence item has a `score` or `weight` field.
- No "confidence" scalar exists. Uncertainty is the forecast interval (see §6).
- Every number in `template_lines` cites `evidence_ids`.

### 2.7 Freshness and staleness — session basis (v1.2)

Full rules and examples: `05-m2-state-review.md` §1–§2. Summary:

- `meta.freshness_basis = "session"` for every endpoint except fundamentals (§2.8).
- Session logic uses the Asia/Kolkata (IST) calendar. `ref.trading_calendar` (NSE holiday master)
  marks each date as trading or non-trading. Weekends are non-trading. The calendar must cover
  today and at least the next 30 days. Codes never guess holidays.
- Times on a trading day D: close 15:30 IST; daily job starts 18:30 IST; **ingestion deadline
  19:30 IST**.
- `expected_session` at `generated_at` T = latest trading day D with D 19:30 IST ≤ T.
- `loaded_session` = oldest latest-validated **market** session among the datasets the endpoint
  requires (NSE bhavcopy, index files, corporate actions). It is never per symbol.
- **No-trade or suspended sessions (D-26):** a symbol can be in the Nifty 500 master and have no
  trade row in the bhavcopy for `loaded_session` (suspended, not traded, or not yet listed).
  This does **not** make the payload stale. The market datasets are current, so
  `data_status` stays `fresh`. The symbol's own state is in `summary.price`:
  `trade_status: "traded"` if the symbol traded on `loaded_session`, or `"no_trade"` with
  `last_traded_session` set to its last traded session (older than `loaded_session`).
  Price-derived panels (technical, evidence, forecast, risk, prices) use traded sessions only;
  their items carry the last traded date in `as_of` / `source_date`. A no-trade session is never
  stored as zero price or zero volume, and no synthetic row is created. If the symbol has no
  validated price row at all: `trade_status: "no_trade"`, `last_traded_session: null`, price
  scalars null with `price_reason: "data_missing"`, and `data_status: "partial"`.
  A long suspension is shown as "last traded <date>", not as stale market data.
- `stale` means the payload is from an older session (banner). `partial` means current session,
  some fields or one optional dataset missing (inline field states, no banner). Never one state
  for both.
- `stale_reason` values on session basis: `ingestion_pending`, `ingestion_failed`,
  `validation_failed`, `source_unavailable`, `calendar_unavailable`.
- A late-declared exchange holiday is fixed in the calendar; until then the status stays `stale`
  with `stale_reason: source_unavailable`.
- `/v1/status/data` gives the same per-dataset view and drives the global data-status line.

### 2.8 Freshness — disclosure basis for fundamentals (v1.2, D-28)

`/v1/stocks/{symbol}/fundamentals` is driven by company filings, not by trading sessions. Daily
market freshness must not mark unchanged quarterly figures as stale.

- `meta.freshness_basis = "disclosure"`; `expected_session` and `loaded_session` are `null`;
  `sessions_missing` is `0`. The market cut is still `meta.as_of`: a disclosure is visible only
  if `announced_at <= as_of`.
- `meta.disclosure` is present:

```json
"disclosure": {
  "latest_announcement_loaded": "2026-10-17T11:40:00Z",
  "latest_period_loaded": "2026-09-30",
  "last_refreshed_at": "2026-12-26T02:10:00Z",
  "expected_refresh_by": "2027-01-02T00:00:00Z",
  "unloaded_filings": 0
}
```

- Quarterly figures do not age per session. A figure announced in October stays valid until a
  newer filing exists. There is no `sessions_missing` for fundamentals.
- `fresh`: `unloaded_filings` = 0 and `generated_at` ≤ `expected_refresh_by`. The fundamentals
  store is refreshed weekly (architecture §3); `expected_refresh_by` = `last_refreshed_at` +
  7 calendar days.
- `stale`: `unloaded_filings` > 0 → `stale_reason: "disclosure_missing"` (a filing that should
  be visible is not loaded). Or the weekly check is overdue (`generated_at` >
  `expected_refresh_by`) → `ingestion_pending` (check not run yet), `ingestion_failed` (last
  check failed), `source_unavailable` (filings source unreachable).
- `partial`: snapshot is current, but a ratio or the F-score that should exist for this company
  is missing or failed validation. A ratio that is `not_applicable_for_sector` (e.g. ROCE for a
  bank) is a permanent absence and does **not** make the payload `partial`.
- A pilot symbol with no loaded snapshot at all: HTTP 200, `data.status: "unavailable"`,
  `reason: "data_missing"` (not 409). `not_in_pilot` for a symbol outside the pilot sample.
  HTTP 409 `data_unavailable` only when the whole fundamentals dataset has never been loaded.
- UI: a stale fundamentals panel uses the same panel-level banner pattern, worded for filings
  ("Newer filing not yet loaded" or "Fundamentals check overdue · last checked <date>").
  Unchanged quarterly figures with a current check show no banner, whatever the trading date.
  A `partial` fundamentals payload follows the partial rule (inline field states, no banner).

---

## 3. Mismatch resolutions (answer to the review)

| # | UI spec | Backend contract | Frontend change needed |
|---|---|---|---|
| A | Bull/Bear weighted score −100 to +100 | No score; `bull-bear` returns counts per family + items + `label: "provisional"` | Replace the score figure with for/against/neutral counts per family; header reads "Evidence summary (provisional)" |
| B | Evidence row: score, bar length from score, model weight, 30-day trend | Item has `direction`, `family`, `title`, `detail`, `source`, `as_of`, `factor_tag`. No `score`, no `weight` | Remove score number and model-weight line. A direction badge and the plain reason stay. Optional later: factual 30-day change in counts per family (no score) |
| C | Probability, interval, confidence, reliability shown separately | Exact fields in §6; "confidence" not returned; uncertainty = interval width | Label the four blocks exactly as in §6; show `uncertainty` (interval width) where the spec said "confidence" |
| D | Sectors module; Developments | `/v1/market/sectors`, `/v1/market/sectors/{sector_id}`, `/v1/market/developments`, `/v1/stocks/{symbol}/evidence?family=news` | Sectors = a view opened from Market Overview (not new nav). Developments = feed from one endpoint; at prototype returns `not_available_in_prototype` and shows its empty state |

---

## 4. Market endpoints

### 4.1 `GET /v1/market/overview?horizon=1|5|21`

`horizon` in trading sessions (UI 1D → 1, 5D → 5, 1M → 21). Default 5. Invalid value → 400.

```json
{
  "meta": { ... },
  "data": {
    "horizon_sessions": 5,
    "benchmark": {
      "index_id": "NIFTY500", "name": "Nifty 500",
      "level": 22890.45, "as_of": "2026-12-28T10:00:00Z",
      "change_1d_pct": 0.42, "change_5d_pct": 1.10, "change_21d_pct": -0.85
    },
    "regime": {
      "as_of": "2026-12-28T10:00:00Z",
      "label": "weak_bull",
      "method": "rule",
      "rule_version": "regime_rule_v1",
      "components": {
        "trend": { "state": "above_200dma", "benchmark_above_200dma_days": 41 },
        "volatility": { "realised_vol_20d_pct": 11.8, "percentile_3y": 0.34 },
        "breadth": { "pct_above_50dma": 0.58 }
      },
      "probabilities": null,
      "probabilities_reason": "model_not_accepted"
    },
    "regime_history": [
      { "trade_date": "2026-12-24", "label": "weak_bull", "probability": null,
        "probability_reason": "model_not_accepted" }
    ],
    "breadth": {
      "universe_size": 500, "advancers": 312, "decliners": 171, "unchanged": 17,
      "pct_above_50dma": 0.58, "pct_above_200dma": 0.63
    },
    "indices": [
      { "index_id": "NIFTY50", "name": "Nifty 50", "level": 26110.20,
        "change_1d_pct": 0.35, "change_5d_pct": 0.95, "change_21d_pct": -0.40 }
    ],
    "india_vix": { "value": null, "reason": "source_not_available" },
    "evidence_summary": [
      { "family": "market", "pro_count": 4, "con_count": 2, "neutral_count": 1,
        "latest_as_of": "2026-12-28T10:00:00Z" }
    ],
    "developments": { "status": "not_available_in_prototype", "items": [] }
  }
}
```

Definitions:
- `regime.label` — ex-ante rule from Stage 2 §10.3, computed with data up to t only.
- `regime.probabilities` — `{ "risk_on": p, "choppy": p, "risk_off": p }` only if a regime model
  passed Track A. Otherwise `null` with a reason. `regime_history[].probability` follows the same rule
  and carries `probability_reason`.
- `india_vix` — needs an NSE VIX source that is not yet verified; stays `null` with
  `source_not_available` until the ingestion check passes. The panel shows its partial state.
- No aggregate market Bull/Bear score field.

### 4.2 `GET /v1/market/benchmark/prices?index=NIFTY500&range=1m|3m|6m|1y|5y`

Series for the Nifty trend chart (regime strip + moving averages).

```json
"data": {
  "index_id": "NIFTY500",
  "range": "1y",
  "series": [
    { "trade_date": "2026-01-02", "close": 22100.10, "sma50": null, "sma200": null,
      "regime_label": "sideways" }
  ],
  "regime_history": [ { "trade_date": "2026-01-02", "label": "sideways" } ]
}
```

`series` includes a warm-up lookback (200 sessions) before `range` so `sma50`/`sma200` are valid
from the first visible bar. Before warm-up ends, `sma50`/`sma200`/`bb_upper`/`bb_lower` are `null`
without a reason (absence rule 4). The frontend hides that line until its first non-null value.

### 4.3 `GET /v1/market/sectors?period=1d|5d|21d|63d`

Sector heatmap on Market Overview. `period` default `1d`.

```json
"data": {
  "period": "1d",
  "as_of": "2026-12-28T10:00:00Z",
  "sectors": [
    { "sector_id": "NIFTY_BANK", "name": "Nifty Bank", "index_symbol": "NIFTY BANK",
      "change_pct": 0.64, "constituents_count": 12,
      "advancers": 8, "decliners": 4,
      "weight_pct": null, "weight_reason": "source_not_available" }
  ]
}
```

- `change_pct` = sector index return over `period` (percent).
- `weight_pct` = index weight in Nifty 500. Free-float weights are not in the prototype data
  sources; stays `null` with `source_not_available` until a licenced/official source is loaded.
  **Frontend:** tile area must fall back to `constituents_count` while `weight_pct` is null.

### 4.4 `GET /v1/market/sectors/{sector_id}`

Sector view opened from a heatmap tile. Built only from data already loaded (index prices,
membership, evidence).

```json
"data": {
  "sector_id": "NIFTY_BANK", "name": "Nifty Bank", "index_symbol": "NIFTY BANK",
  "as_of": "2026-12-28T10:00:00Z",
  "index": { "level": 57210.4, "change_1d_pct": 0.64, "change_5d_pct": 1.2, "change_21d_pct": 0.9 },
  "breadth": { "constituents_count": 12, "advancers": 8, "decliners": 4, "unchanged": 0 },
  "top_contributors": [ { "symbol": "HDFCBANK", "name": "HDFC Bank", "change_1d_pct": 1.1,
                          "weight_pct": null, "weight_reason": "source_not_available" } ],
  "top_detractors": [ { "symbol": "AXISBANK", "name": "Axis Bank", "change_1d_pct": -0.8,
                        "weight_pct": null, "weight_reason": "source_not_available" } ],
  "evidence_summary": [ { "family": "technical", "pro_count": 5, "con_count": 3, "neutral_count": 2 } ],
  "constituents": [
    { "symbol": "HDFCBANK", "name": "HDFC Bank", "close": 1890.5, "change_1d_pct": 1.1,
      "pro_count": 3, "con_count": 1, "neutral_count": 2 }
  ]
}
```

`top_contributors`/`top_detractors` are ranked by `change_1d_pct` while `weight_pct` is null
(the contract does not call them "contribution" to index points until weights exist).

### 4.5 `GET /v1/market/developments?limit=50&since=&family=news`

Market-level Developments feed.

```json
"data": {
  "status": "not_available_in_prototype",
  "reason": "not_in_prototype",
  "items": [],
  "note": "Exchange announcement ingestion and sentiment run before public beta."
}
```

Item shape when available (B):

```json
{
  "item_id": "ev_...",
  "published_at": "2026-12-28T09:15:00Z",
  "event_type": "results",
  "family": "news",
  "direction": "neutral",
  "direction_note": "model_score_below_threshold | no_sentiment_model_in_prototype",
  "title": "Board approves Q2 results",
  "publisher": "NSE announcement",
  "url": "https://...",
  "symbols": ["TCS"],
  "factor_tag": "news_results",
  "sentiment": null,
  "sentiment_reason": "not_in_prototype"
}
```

### 4.6 `GET /v1/market/evidence?family=&horizon=1|5|21`

Market-level evidence items for the Market Overview evidence panel (answers Subframe request 1 and
contract §12 q11). Same item shape as stock evidence (§5.6), with `factor_tag` for hover-highlight
with Developments.

```json
"data": {
  "horizon_sessions": 5,
  "as_of": "2026-12-28T10:00:00Z",
  "counts": [
    { "family": "market", "pro_count": 4, "con_count": 2, "neutral_count": 1 }
  ],
  "items": [
    {
      "evidence_id": "ev_mkt_breadth_20261228",
      "family": "market",
      "factor_tag": "mkt_breadth",
      "direction": "pro",
      "title": "58% of Nifty 500 stocks above 50-day average",
      "detail": "Breadth is positive on the prototype rule (above 50%).",
      "value": 0.58, "unit": "ratio",
      "as_of": "2026-12-28T10:00:00Z",
      "computed_at": "2026-12-28T13:00:00Z",
      "source": {
        "name": "NSE bhavcopy (adjusted) + Nifty 500 membership (point-in-time)",
        "url": "https://...",
        "source_date": "2026-12-28",
        "fetched_at": "2026-12-28T12:45:00Z",
        "transformation": "close: adjusted_dividend_split_v1; 50-session SMA; universe = NIFTY500_PIT"
      },
      "expandable": { "provenance_note": "Rule and inputs available in evidence detail",
                      "change_30d": null, "change_30d_reason": "not_in_prototype" }
    }
  ]
}
```

Same rules as stock evidence: no `score`, no `weight`; direction is a rule result stated in
`detail`. `counts` matches `evidence_summary` in `/v1/market/overview` (§4.1).

---

## 5. Stock endpoints

### 5.1 `GET /v1/search?q=`

Matches symbol, company name, and ISIN. Case-insensitive; prefix matches first.

```json
"data": { "query": "tcs", "results": [ { "symbol": "TCS", "name": "Tata Consultancy Services Ltd",
  "isin": "INE467B01029", "sector_id": "NIFTY_IT" } ] }
```

Empty query → `results: []`; no error.

### 5.2 `GET /v1/stocks/{symbol}/summary`

```json
"data": {
  "symbol": "TCS", "isin": "INE467B01029", "name": "Tata Consultancy Services Ltd",
  "sector": { "sector_id": "NIFTY_IT", "name": "Nifty IT" },
  "as_of": "2026-12-28T10:00:00Z",
  "price": {
    "close": 4120.5, "change_1d_pct": 0.52, "change_5d_pct": 1.4, "change_21d_pct": 3.1,
    "volume": 2130044, "delivery_pct": 0.41, "delivery_pct_reason": null,
    "trade_status": "traded", "last_traded_session": "2026-12-28",
    "price_reason": null, "adjusted_basis": "price_adjusted"
  },
  "evidence_summary": [
    { "family": "technical", "pro_count": 5, "con_count": 3, "neutral_count": 2 },
    { "family": "fundamental", "pro_count": 4, "con_count": 1, "neutral_count": 1 },
    { "family": "risk", "pro_count": 1, "con_count": 2, "neutral_count": 0 },
    { "family": "market", "pro_count": 2, "con_count": 1, "neutral_count": 0 }
  ],
  "risk_conflict": { "active": false, "reasons": [] }
}
```

All price changes are dividends/splits-adjusted. `risk_conflict.active` = strong bullish evidence
AND risk in top decile (Stage 2 §11). Shown as a separate banner, never inside evidence counts.
`delivery_pct` is `null` with `delivery_pct_reason: "data_missing"` when the delivery file is
missing for `loaded_session`. `sector` is `null` with `sector_reason: "source_not_available"` only
if the master has no sector mapping.

**No-trade sessions (D-26):** `trade_status` is `traded` when `last_traded_session` =
`meta.loaded_session`, and `no_trade` when the symbol did not trade on `loaded_session` (suspended,
not traded, not yet listed). The payload stays `fresh` because the market datasets are current.
For a suspended symbol, `price` values are its last traded session (not zero), `last_traded_session`
is older than `meta.loaded_session`, and `price.as_of` = close of `last_traded_session`. A symbol
with no validated price row at all returns `trade_status: "no_trade"`, `last_traded_session: null`,
price scalars `null`, `price_reason: "data_missing"`, and `meta.data_status: "partial"`.

### 5.3 `GET /v1/stocks/{symbol}/prices?range=1m|3m|6m|1y|5y`

Price chart series + overlays + event markers.

```json
"data": {
  "symbol": "TCS", "range": "1y", "adjusted_basis": "price_adjusted",
  "series": [
    { "trade_date": "2025-12-01", "open": 3980.0, "high": 4022.0, "low": 3961.5,
      "close": 4001.0, "volume": 1500221, "sma50": 3975.2, "sma200": 3890.4,
      "bb_upper": 4110.2, "bb_lower": 3840.1 }
  ],
  "events": [
    { "trade_date": "2026-01-12", "event_type": "results", "title": "Q3 results",
      "source_url": "https://..." }
  ]
}
```

Warm-up lookback before `range` so overlays are valid from the first visible bar. Overlay values
are computed by the backend from adjusted prices (not by the frontend) so charts and indicators
agree. Event markers come from corporate actions and (at B) announcements. A no-trade session has
no row in `series`: the chart shows the last traded session (`summary.price.last_traded_session`),
never a zero-volume or filled row (D-26).

### 5.4 `GET /v1/stocks/{symbol}/technical`

Values only, grouped by family. Not signals, not scores.

```json
"data": {
  "symbol": "TCS", "as_of": "2026-12-28T10:00:00Z",
  "families": {
    "trend": [
      { "key": "sma_50", "label": "SMA 50", "value": 4088.2, "unit": "INR", "window": 50,
        "as_of": "2026-12-28T10:00:00Z", "source": "computed_from_nse_bhavcopy" }
    ],
    "momentum": [ { "key": "rsi_14", "value": 61.4, "unit": "index", "window": 14 } ],
    "volatility": [ { "key": "atr_14", "value": 58.2, "unit": "INR", "window": 14 } ],
    "volume": [ { "key": "volume_ratio_20", "value": 1.12, "unit": "ratio", "window": 20 } ],
    "position": [ { "key": "dist_52w_high_pct", "value": -3.4, "unit": "pct", "window": 252 } ],
    "relative": [ { "key": "excess_return_21d_pct", "value": 0.6, "unit": "pct",
                    "benchmark": "NIFTY500", "window": 21 } ]
  },
  "levels": {
    "support": [ { "price": 4020.0, "confirmed_on": "2026-11-18", "method": "swing_low_k3" } ],
    "resistance": [ { "price": 4210.0, "confirmed_on": "2026-12-02", "method": "swing_high_k3" } ]
  }
}
```

`levels` may be `null` with `levels_reason: "insufficient_history"` when history is short or swing
confirmation is not yet complete. Any indicator `value` that cannot be computed is `null` with
`value_reason: "insufficient_history"` or `"data_missing"`. Indicator set follows Stage 2 §3.2
(VWAP not included).

### 5.5 `GET /v1/stocks/{symbol}/fundamentals`

Only for the pilot sample. Non-pilot symbols return `status: "not_in_pilot"`.

```json
"data": {
  "symbol": "TCS", "status": "ok", "reason": null,
  "basis": "consolidated",
  "ratios": [
    { "key": "roe", "label": "Return on equity", "value": 0.512, "unit": "ratio",
      "period_end": "2026-03-31", "period_type": "FY", "announced_at": "2026-04-12T11:30:00Z",
      "source": { "name": "FY26 annual report", "url": "https://...", "fetched_at": "..." },
      "sector_percentile": 0.92, "sector_peer_count": 38,
      "own_history_percentile": 0.78 }
  ],
  "facts": [
    { "line_item": "revenue", "value": 255000000000, "unit": "INR",
      "period_start": "2025-04-01", "period_end": "2026-03-31", "period_type": "FY",
      "announced_at": "2026-04-12T11:30:00Z", "version": 1 }
  ],
  "f_score": { "value": 7, "max": 9, "signals": [ { "key": "roa_positive", "met": true } ] }
}
```

**Freshness (D-28, §2.8):** this endpoint uses `meta.freshness_basis: "disclosure"` and the
`meta.disclosure` object. Quarterly figures are not stale because trading sessions moved on; they
are stale only when a newer filing is not loaded (`disclosure_missing`) or the weekly check is
overdue. Example meta for this endpoint:

```json
"meta": {
  "as_of": "2026-12-28T10:00:00Z", "generated_at": "2026-12-28T13:05:00Z",
  "freshness_basis": "disclosure", "expected_session": null, "loaded_session": null,
  "data_status": "fresh", "stale_reason": null, "sessions_missing": 0,
  "disclosure": { "latest_announcement_loaded": "2026-10-17T11:40:00Z",
    "latest_period_loaded": "2026-09-30", "last_refreshed_at": "2026-12-26T02:10:00Z",
    "expected_refresh_by": "2027-01-02T00:00:00Z", "unloaded_filings": 0 },
  "sources": [], "model_versions": [], "disclaimer": "..."
}
```

`status`: `ok` | `not_in_pilot` (symbol outside the pilot sample) | `unavailable` (pilot symbol,
no snapshot loaded yet). `reason` is `null` when `status` is `ok`; otherwise one code:
`not_in_pilot`, `data_missing`.

Point-in-time rule: the response is "as known at `meta.as_of`" — the latest disclosure with
`announced_at <= as_of`. `sector_percentile`, `sector_peer_count` and `own_history_percentile`
are `null` with `percentile_reason: "insufficient_history"` when peer or history counts are too
small. Sectors without a metric (e.g. ROCE for a bank) return
`value: null, reason: "not_applicable_for_sector"` on the ratio. `f_score` is `null` with
`f_score_reason: "insufficient_history"` or `"data_missing"` when it cannot be computed.

### 5.6 `GET /v1/stocks/{symbol}/evidence?family=&direction=`

Evidence ledger for the stock. All filters optional.

```json
"data": {
  "symbol": "TCS", "as_of": "2026-12-28T10:00:00Z",
  "counts": [
    { "family": "technical", "pro_count": 5, "con_count": 3, "neutral_count": 2 }
  ],
  "items": [
    {
      "evidence_id": "ev_tech_rsi14_20261228_TCS",
      "family": "technical",
      "factor_tag": "tech_momentum",
      "direction": "con",
      "title": "RSI(14) = 72.4",
      "detail": "Above its 70 convention. Momentum is extended by this measure.",
      "value": 72.4, "unit": "index",
      "as_of": "2026-12-28T10:00:00Z",
      "computed_at": "2026-12-28T13:00:00Z",
      "source": {
        "name": "NSE bhavcopy (adjusted)",
        "url": "https://...",
        "source_date": "2026-12-28",
        "fetched_at": "2026-12-28T12:45:00Z",
        "transformation": "close: adjusted_dividend_split_v1; RSI window 14"
      },
      "expandable": {
        "provenance_note": "Formula and inputs available in evidence detail",
        "change_30d": null,
        "change_30d_reason": "not_in_prototype"
      }
    }
  ]
}
```

Notes:
- No `score`, no `weight`, no `impact` field exists. Bar length driven by a score is not supported.
- `factor_tag` groups related items (used for hover-highlight between market evidence and developments).
- `direction` for technical/fundamental items is a rule result with the rule stated in `detail`
  (e.g. "RSI above 70 convention → con for momentum family"), not a model weight.
- `change_30d` (count change per family over 30 sessions) is a possible later factual addition. It
  is not in the prototype; the field exists to reserve the name.

### 5.7 `GET /v1/stocks/{symbol}/bull-bear`

Grouped evidence summary. No numeric score.

```json
"data": {
  "symbol": "TCS", "as_of": "2026-12-28T10:00:00Z",
  "label": "provisional",
  "method_note": "Evidence summary only. Numeric weighting is not validated and is not shown.",
  "score": null,
  "score_reason": "not_validated",
  "families": [
    { "family": "technical", "pro_count": 5, "con_count": 3, "neutral_count": 2,
      "items": [ { "evidence_id": "ev_...", "direction": "pro", "title": "..." } ] },
    { "family": "fundamental", "pro_count": 4, "con_count": 1, "neutral_count": 1, "items": [] },
    { "family": "risk", "pro_count": 1, "con_count": 2, "neutral_count": 0, "items": [] },
    { "family": "market", "pro_count": 2, "con_count": 1, "neutral_count": 0, "items": [] }
  ],
  "invalidation": [
    { "condition": "close_below_sma_200", "text": "A close below the 200-session average would remove the trend support.", "evidence_ids": ["ev_tech_sma200_..."] },
    { "condition": "earnings_revision_negative", "text": "A negative earnings revision would weaken the fundamental support.", "evidence_ids": [] }
  ],
  "news_family": { "status": "not_available_in_prototype", "reason": "not_in_prototype" }
}
```

`invalidation` items are generated from defined rules with data; items without data are marked
`"evidence_ids": []` and shown as "watching" rather than as a computed claim.

### 5.8 `GET /v1/stocks/{symbol}/forecast?horizons=5,21,63`

One object per horizon. Default all three. Invalid horizon → 400.

```json
"data": {
  "symbol": "TCS",
  "as_of": "2026-12-28T10:00:00Z",
  "cost_threshold_pct": 0.25,
  "cost_threshold_note": "Round-trip verified charges 0.222% + assumed slippage, rounded.",
  "forecasts": [
    {
      "horizon_days": 21,
      "status": "ok",
      "reason": null,
      "probability": {
        "p_positive_after_cost": 0.57,
        "target": "P(forward adjusted return over 21 sessions > cost_threshold_pct)",
        "calibrated": true,
        "calibration_method": "platt_on_validation_window",
        "base_rate_train": 0.54,
        "model_id": "xgb_dir_21d@1.0.0",
        "model_acceptance": "track_a_passed",
        "as_of": "2026-12-28T10:00:00Z"
      },
      "interval": {
        "low_pct": -6.2,
        "high_pct": 8.4,
        "coverage": 0.9,
        "method": "split_conformal",
        "calibration_n": 1240,
        "basis": "forward_adjusted_return_pct"
      },
      "uncertainty": {
        "band_width_pct": 14.6,
        "label_rule": "band_width_pct / median_band_width_train",
        "label": "wide",
        "note": "Uncertainty is the 90% prediction-interval width. Not a probability."
      },
      "historical_reliability": {
        "slice_id": "xgb_dir_21d@1.0.0|regime:weak_bull|horizon:21",
        "regime": "weak_bull",
        "n_predictions": 186,
        "period_start": "2024-06-03",
        "period_end": "2025-11-28",
        "base_rate": 0.54,
        "hit_rate": 0.58,
        "brier": 0.241,
        "reliability_curve_ref": "/v1/models/xgb_dir_21d@1.0.0/performance#horizon-21-regime-weak_bull"
      }
    },
    { "horizon_days": 5, "status": "unavailable", "reason": "model_not_accepted" },
    { "horizon_days": 63, "status": "unavailable", "reason": "insufficient_history" }
  ]
}
```

**Field definitions (Mismatch C):**

| Field | Meaning | How computed | Can be absent? |
|---|---|---|---|
| `p_positive_after_cost` | Calibrated probability that the forward return over the horizon beats the round-trip cost threshold | Classifier output, calibrated on a validation window per fold | Yes: whole forecast `unavailable` with reason |
| `interval` | 90% prediction interval for the forward return, in percent, with empirical coverage | Split conformal on the most recent calibration window | Yes: `interval: null` + `interval_reason` |
| `uncertainty` | Width of the interval; a label `narrow/typical/wide` from the training-window distribution of widths | `high_pct − low_pct`, divided by median training width | Yes: `uncertainty: null` + `uncertainty_reason` (same code as `interval_reason`) |
| `historical_reliability` | Out-of-sample record for this model + horizon + current regime: n, base rate, hit rate, Brier, link to the curve | Walk-forward test folds | Yes: `null` + `reliability_reason` (`insufficient_history` when n < 100, or `data_missing`) |
| ~~confidence~~ | Not returned as a number | — | — |

Rules:
- If Track A fails for that horizon, or the product has no accepted model for that horizon, the
  horizon is `unavailable` with reason `model_not_accepted`. The frontend shows the defined empty
  state, not a placeholder value.
- Reason precedence for one horizon (first match wins): `model_not_accepted` →
  `insufficient_history` (symbol has fewer than 252 adjusted sessions, or reliability slice
  n < 100) → `stale_data` → `data_missing` → `source_not_available`.
- The horizon object is omitted in full when `status` is `unavailable`: only `horizon_days`,
  `status`, `reason` are present. No nested placeholder objects.
- Partial blocks: a horizon can be `ok` with `interval` null (`interval_reason`) and/or
  `historical_reliability` null (`reliability_reason`); `probability` stays visible. If
  `probability` cannot be computed, the whole horizon is `unavailable`.
- UI rules (full table in `05-m2-state-review.md` §5): retry link only for `data_missing` (and
  under the stale banner for `stale_data`); no retry for `model_not_accepted`,
  `insufficient_history`, `source_not_available`. If all requested horizons are unavailable, the
  panel shows one empty state, not one error per horizon.
- `p_positive_after_cost` is never displayed next to the label "confidence" or "accuracy".
- `hit_rate` is the share of predictions where the predicted direction matched the outcome; shown
  with `base_rate` and `n` together.

### 5.9 `GET /v1/stocks/{symbol}/risk`

```json
"data": {
  "symbol": "TCS", "as_of": "2026-12-28T10:00:00Z",
  "volatility_annualised_pct": 18.4,
  "vol_20d_annualised_pct": 15.1,
  "max_drawdown": { "pct": -22.6, "peak_date": "2025-09-17", "trough_date": "2026-03-02", "window_years": 5 },
  "var": { "level": 0.95, "horizon_days": 1, "method": "historical_simulation",
           "lookback_days": 750, "value_pct": -2.3 },
  "cvar": { "level": 0.95, "horizon_days": 1, "method": "historical_simulation",
            "lookback_days": 750, "value_pct": -3.6 },
  "sharpe": { "window_years": 3, "value": 0.82, "risk_free_note": "risk_free = 0 in prototype" },
  "sortino": { "window_years": 3, "value": 1.14 },
  "beta": { "benchmark": "NIFTY500", "window_years": 3, "value": 0.86 },
  "conflict_flag": { "active": false, "reasons": [] },
  "next_event": null,
  "next_event_reason": "not_in_prototype"
}
```

`var.value_pct` and `cvar.value_pct` are losses in percent (negative numbers). Risk-free rate is
0 in the prototype (documented). When history is too short, any of `volatility_annualised_pct`,
`vol_20d_annualised_pct`, `max_drawdown`, `var`, `cvar`, `sharpe`, `sortino`, `beta` is `null`
with a sibling `<field>_reason: "insufficient_history"` in the same object (e.g.
`max_drawdown: null, max_drawdown_reason: "insufficient_history"`). `conflict_flag` and
`conflict_flag.active` are never null.

**Enums for the banner (answers Subframe requests 2 and 4):**
- `conflict_flag.reasons` (list, empty when `active` is false): `volatility_top_decile`,
  `cvar_top_decile`, `drawdown_top_decile`. `active` is true when strong bullish evidence and at
  least one reason holds. The banner is separate from evidence counts.
- `uncertainty.label` (§5.8): `narrow` | `typical` | `wide` (final set).
- `next_event` (answers Subframe request 3): **not in the prototype.** The field exists as `null`
  with `next_event_reason: "not_in_prototype"`. A point-in-time results calendar is not a
  prototype data source. Remove "Next event" from the prototype design, or show the partial state.

```json
"conflict_flag": { "active": true, "reasons": ["volatility_top_decile"] },
"next_event": null,
"next_event_reason": "not_in_prototype"
```

### 5.10 `GET /v1/stocks/{symbol}/explain`

```json
"data": {
  "symbol": "TCS", "as_of": "2026-12-28T10:00:00Z",
  "model_id": "xgb_dir_21d@1.0.0",
  "method": "tree_shap",
  "baseline_note": "Explains the model output, not the market.",
  "top_features": [
    { "key": "excess_return_21d_pct", "label": "21-day return vs Nifty 500", "family": "market",
      "value": 0.6, "contribution": 0.041 },
    { "key": "rsi_14", "label": "RSI(14)", "family": "technical", "value": 72.4, "contribution": -0.022 }
  ],
  "family_contributions": [
    { "family": "market", "contribution": 0.041 }, { "family": "technical", "contribution": -0.022 }
  ],
  "template_lines": [
    { "text": "21-session excess return vs Nifty 500 is +0.6%, a positive contributor for this horizon.",
      "evidence_ids": ["ev_mkt_relstrength_TCS_20261228"] }
  ]
}
```

`contribution` is on the model's log-odds scale (positive = pushes toward the positive class).
`template_lines` come from fixed templates; no LLM. When no accepted model exists, the response is
`status: "unavailable", reason: "model_not_accepted", model_id: null, top_features: [],
family_contributions: [], template_lines: []` (lists are `[]`, never `null`). `status` is `ok`
otherwise.

---

## 6. Model endpoints

### 6.1 `GET /v1/models`

```json
"data": {
  "models": [
    { "model_id": "xgb_dir_21d@1.0.0", "family": "xgboost", "target": "direction_after_cost",
      "horizon_days": 21, "status": "accepted", "trained_at": "2026-12-01T00:00:00Z",
      "track_a": { "passed": true, "brier": 0.241, "log_loss": 0.681, "base_rate_brier": 0.248 },
      "track_b": { "status": "no_economic_edge", "note": "Net of costs, not better than Nifty 500 buy-and-hold." }
    }
  ]
}
```

`status`: `accepted` | `rejected` | `candidate`. `track_b.status`: `beats_benchmark` |
`no_economic_edge` | `not_evaluated`. Track B never changes Track A acceptance.

### 6.2 `GET /v1/models/{model_id}/performance`

```json
"data": {
  "model_id": "xgb_dir_21d@1.0.0",
  "universe": "NIFTY500_PIT", "data_snapshot_hash": "sha256:...",
  "cost_assumption": { "verified_charges_pct": 0.222, "slippage_pct": 0.05, "total_round_trip_pct": 0.27 },
  "folds": [ { "fold_id": 4, "train_start": "2018-01-01", "train_end": "2023-12-29",
               "test_start": "2024-01-02", "test_end": "2024-12-31",
               "purge_sessions": 21, "embargo_sessions": 21 } ],
  "metrics": [
    { "fold_id": 4, "horizon_days": 21, "slice": "all", "metric": "brier", "value": 0.241, "n": 12100 }
  ],
  "calibration_curve": { "bins": [ { "p_mean": 0.52, "observed": 0.50, "n": 1200 } ] },
  "regime_slices": [ { "regime": "weak_bull", "n": 186, "base_rate": 0.54, "hit_rate": 0.58, "brier": 0.241 } ]
}
```

---

## 7. Client-side storage contract (no backend)

Watchlist and preferences live in browser storage. No API calls.

| Key | Value |
|---|---|
| `bvb.watchlist.v1` | JSON array of NSE symbols, order preserved: `["TCS","HDFCBANK","RELIANCE"]` |
| `bvb.prefs.v1` | `{ "marketHorizon": "5D", "chartRange": "1Y", "overlays": { "sma50": true, "sma200": true, "bollinger": false, "volume": true } }` |

Rules: unknown symbols are dropped and the user is told. Storage unavailable (private mode) →
in-memory fallback with a one-line note. No personal data. No server sync.

---

## 8. States the contract supports (v1.1: stale and partial are separate)

| State | Source | UI behaviour |
|---|---|---|
| Loading | request in flight | Skeleton at final size (per design) |
| Fresh | `meta.data_status = "fresh"` | Normal render with `as_of` |
| Stale (session basis) | `meta.data_status = "stale"`, `freshness_basis = "session"` | **Panel-level stale banner**: "Stale data · showing close of `<loaded_session>` · `<sessions_missing>` session(s) missing". Values from the older session keep their `as_of`. Top bar shows `loaded_session`. No auto retry; "Check again" link allowed |
| Stale (disclosure basis) | `meta.data_status = "stale"`, `freshness_basis = "disclosure"` | Panel-level stale banner worded for filings: "Newer filing not yet loaded" (`disclosure_missing`) or "Fundamentals check overdue · last checked `<last_refreshed_at>`". No session wording |
| Partial | `meta.data_status = "partial"` | **No stale banner.** Panel renders for the current session. Each missing field shows its one-line state with reason. Quiet panel-header note: "Some data missing for `<expected_session>`". Retry link only for `data_missing`. A permanent `not_applicable_for_sector` absence is not partial |
| No trade | `meta.data_status = "fresh"`, `summary.price.trade_status = "no_trade"` | Not stale and no stale banner. Price values are from `last_traded_session`; show "Last traded `<date>`" where provenance is shown. No synthetic zero-volume row |
| Field absent | `null` + reason (absence rule §2.4) | One-line state with the reason. No placeholder numbers. Retry link only for `data_missing` (and `stale_data` under the stale banner) |
| Not in prototype | `reason: "not_in_prototype"` | Defined empty state, no placeholder numbers |
| Not in pilot | `reason: "not_in_pilot"` | Fundamentals panel shows the pilot scope note |
| Forecast unavailable | `forecast_status = "unavailable"` + reason (§5.8) | Per-horizon reason; one panel empty state when all requested horizons are unavailable |
| Dataset not loaded | HTTP 409 `data_unavailable` error envelope, no `meta`/`data` (not a `data_status`) | Panel shows "Data for this panel is not ready yet" + manual retry link; `/v1/status/data` shows readiness |
| Error | error envelope + HTTP code (§2.5) | Panel-level error with retry; never a blank page. 404 = stock page message |
| Service not ready | 503 + `Retry-After` | Global banner; follow `Retry-After`; last data stays with its timestamps |
| Network / timeout | no response in 10 s | Same as 500: one automatic retry, then panel error + retry link |

---

## 9. Data quality gates behind the contract (backend)

- No payload served when the required dataset has not passed validation for the day.
- Adjustment factors validated per event before prices are marked `fresh`.
- Every evidence item carries source + as-of + fetch time + transformation.
- Point-in-time fundamentals only (latest disclosure with `announced_at <= as_of`).
- Nifty 500 membership is point-in-time for history and backtests.

---

## 10. Prototype availability of each endpoint

| Endpoint | Tier | Can be absent at P? |
|---|---|---|
| `/v1/health`, `/v1/status/data` | P | No |
| `/v1/market/overview` | P | `regime.probabilities` may be null; `india_vix` null |
| `/v1/market/benchmark/prices` | P | No |
| `/v1/market/sectors`, `/v1/market/sectors/{sector_id}` | P | `weight_pct` null |
| `/v1/market/evidence` | P | No (added in v0.2) |
| `/v1/market/developments` | P (empty) / B (items) | Returns `not_available_in_prototype` |
| `/v1/search` | P | `[]` for no match |
| `/v1/stocks/{symbol}/summary`, `/prices`, `/technical` | P | Levels nullable |
| `/v1/stocks/{symbol}/fundamentals` | P (pilot sample) | `not_in_pilot` elsewhere |
| `/v1/stocks/{symbol}/evidence`, `/bull-bear` | P (no news family) | News family absent |
| `/v1/stocks/{symbol}/forecast` | P | `unavailable` + reason if not accepted |
| `/v1/stocks/{symbol}/risk` | P | Nulls if history short |
| `/v1/stocks/{symbol}/explain` | P | Null if no accepted model |
| `/v1/models`, `/v1/models/{id}/performance` | P | No |

---

## 11. Versioning

- Base path `/v1`. Additive fields are allowed without a version bump only if optional and
  documented here. Renaming or removing a field, or changing its meaning, needs `/v2`.
- Every model has its own `model_id@version`; `meta.model_versions` lists what produced a payload.
- This file is the source of truth. UI/UX docs that disagree with it are out of date until
  both sides update this file together.

---

## 12. Questions for the UI/UX agent — answered (D-22)

Resolved in v1.0: the user approved Subframe's answers to all 12 questions (D-22). Question 2:
the 30-day change is dropped for now. Question 11: `/v1/market/evidence` is confirmed. The
questions stay here as the record.

1. **Bull/Bear score:** confirm removal of the −100 to +100 score; the panel shows family counts
   and items with the "provisional" label. (Mismatch A)
2. **Evidence row:** confirm removal of score, bar length from score, and model-weight line.
   Keep direction badge, reason, source, as-of. Is the 30-day change field needed later, or can it
   be dropped completely? (Mismatch B)
3. **Forecast blocks:** confirm the four blocks are Probability, Interval, Uncertainty, Historical
   reliability (n, base rate, hit rate), with "confidence" wording removed. (Mismatch C)
4. **Sectors:** confirm Sectors is a view opened from the Market Overview heatmap (no new
   primary nav), using the two sector endpoints. Confirm tiles use `constituents_count` for area
   while `weight_pct` is null. (Mismatch D)
5. **Developments:** confirm the panel is wired to `/v1/market/developments` and shows its
   defined empty state at prototype (no sentiment, no news items).
6. **Horizon mapping:** confirm 1D = 1, 5D = 5, 1M = 21 sessions; selected horizon and overlay
   state persist in `bvb.prefs.v1` (browser-local), not per user.
7. **VIX tile:** confirm the India VIX tile uses the partial-state pattern while the source is
   unverified (`null` + `source_not_available`).
8. **Chart overlays:** confirm SMA/Bollinger values come from the API `series` (not computed in
   the frontend), so charts and technical values agree.
9. **Watchlist storage:** confirm `bvb.watchlist.v1` (array of symbols) with no server endpoint.
10. **Search:** confirm `/v1/search` returns symbol, name, ISIN, sector and the UI opens Stock
    Intelligence on Enter/click; `/` focus and keyboard behaviour stay as in the interaction spec.
11. **Market evidence rows:** the Market Overview evidence panel uses `/v1/market/evidence`
    (confirmed in v0.2, §4.6). Same item shape as stock evidence, with `factor_tag` for
    hover-highlight with Developments.
12. **Navigation names:** confirm the prototype primary nav is Overview, Stock Intelligence,
    Watchlist (Sectors and Developments are views inside Overview; Risk Centre, Forecast Lab,
    Backtesting and Model Observatory are not primary prototype screens — Model performance data
    exists in the API for a small observatory view if the UI wants one).

---

## 13. Change log

- v0.1 (2026-12-29): first proposal for agreement with UI/UX track. Encodes review decisions:
  no Bull/Bear score, no evidence weight, four separate forecast fields, Sectors and Developments
  as views, browser-local watchlist.
- v0.2 (2026-12-29): added `/v1/market/evidence` (§4.6); `conflict_flag.reasons` enum;
  `next_event` = null with `not_in_prototype`; confirmed `uncertainty.label` = narrow/typical/wide;
  added §14 answers to Subframe's requests.
- v1.0 (2026-12-29): §12 answers approved as D-22 and merged into the contract; published for
  confirmation by the UI/UX track. No field changes from v0.2. Confirmed by the UI/UX track the
  same day (I-06); M1 closed.
- v1.1 (2026-12-29): M2 state review (`05-m2-state-review.md`). Additive only. `meta` adds
  `expected_session`, `loaded_session`, `stale_reason`; `data_status` definitions split `stale`
  from `partial`; new §2.7 freshness and staleness rules (trading calendar, 19:30 IST deadline);
  absence-reason naming rules and named reason fields for every nullable field; enum adds
  `not_validated`, `not_applicable_for_sector` (`absence_reason`) and `stale_reason`; error
  `retryable` field plus endpoint/panel/global levels and retry rules; §5.8 forecast reason
  precedence and partial-block rules; §5.2 `last_traded_session`; §8 state table rewritten.
- v1.2 (2026-12-29): three user review findings fixed (D-26, D-27, D-28). (1) `loaded_session`
  is the validated market session, never per symbol; no-trade/suspended sessions use
  `summary.price.trade_status` (`traded` | `no_trade`) + `last_traded_session` and stay `fresh`
  (§2.7, §5.2). (2) `data_status` drops `unavailable`; a dataset never loaded is HTTP 409
  `data_unavailable` only, with no `meta` or `data` (§2.1, §2.5, §8). (3) Fundamentals use
  `freshness_basis: "disclosure"` and `meta.disclosure`: quarterly figures are stale only when a
  newer filing is not loaded (`disclosure_missing`) or the weekly check is overdue — never because
  a trading session passed (§2.8, §5.5). New enums: `freshness_basis`, `trade_status`,
  `stale_reason` adds `disclosure_missing`.

---

## 14. Answers to Subframe's requests (`docs/coordination/status-subframe.md`)

1. **`/v1/market/evidence` (O8):** yes, it will exist. Added in v0.2 §4.6. Same item shape as stock
   evidence with `factor_tag`; `counts` match `/v1/market/overview` `evidence_summary`.
2. **`uncertainty.label` set:** `narrow` | `typical` | `wide`. Two values can be styled as neutral;
   `wide` carries the caution tone. The label comes from `band_width_pct` divided by the median
   band width in the training window (thresholds are stated in the response).
3. **Upcoming-event field ("Next event"):** not in the prototype. `next_event` returns `null`
   with `next_event_reason: "not_in_prototype"`. A point-in-time results calendar is not a
   prototype data source. Please remove the field from the prototype screens or use the partial
   state.
4. **`risk_conflict` / `conflict_flag` reasons:** `volatility_top_decile`, `cvar_top_decile`,
   `drawdown_top_decile`. `active` is true only with strong bullish evidence and at least one
   reason. One banner line per reason; no need for separate copy for combinations.
5. **O1–O10 recovery:** Subframe's proposal list in `decisions.md` was overwritten by a filename
   case collision (see `INTEGRATION-ISSUES.md` I-11). It is reconstructed under "Open proposals"
   in `decisions.md`. Subframe should correct O10 (text lost) and any wording.
