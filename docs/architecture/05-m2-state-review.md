# Bear vs Bull — M2 Contract Review: states, freshness, absence, errors, forecast

Owner: backend/research track (Freebuff). Date: 2026-12-29.
Inputs: `04-api-contract.md` v1.0 (confirmed), `03-system-architecture.md` §3 and §6,
`docs/design/03-interaction-spec.md`.
Output: `04-api-contract.md` v1.2 (additive changes only; v1.2 fixes three user review findings).
This review closes the **Freebuff side of M2** after the v1.2 fixes. M2 stays open until Subframe
delivers the state designs and spec for both screens.

Three corrections from user review (2026-12-29, recorded as D-26, D-27, D-28):

| ID | Finding | Fix |
|---|---|---|
| D-26 | No-trade or suspended sessions: `loaded_session` was defined per symbol, so a valid no-trade session looked stale | `loaded_session` is the validated market session, never per symbol. A no-trade symbol stays `fresh` and carries `summary.price.trade_status` (`traded` / `no_trade`) + `last_traded_session` (§1.1 below) |
| D-27 | `data_status: "unavailable"` conflicted with HTTP 409 returning an error with no data envelope | `unavailable` is removed from `data_status`. A dataset never loaded is HTTP 409 `data_unavailable` only — an error with no `meta` and no `data` (§2 below) |
| D-28 | Daily session freshness would mark valid, unchanged quarterly fundamentals as stale | Fundamentals use `freshness_basis: "disclosure"` and `meta.disclosure`: stale only if a newer filing is not loaded or the weekly check is overdue (§1.2 below) |

What this review answers (the five original questions):

| # | Question | Verdict | Where fixed |
|---|---|---|---|
| 1 | How is the expected trading session defined (weekends, holidays, ingestion delays)? | Gap — `as_of` alone cannot tell fresh from stale | Contract §2.7, new `meta.expected_session`, `meta.loaded_session`, `meta.stale_reason` |
| 2 | Stale vs partial: distinct behaviour? | Gap — v1.0 grouped `stale` and `partial` in one UI row | Contract §2.1, §8; below §3 |
| 3 | Does every nullable field have a reason code? | Gaps — 9 fields had no reason code or used a code not in the enum | Contract §2.3, §2.4; audit table below §4 |
| 4 | Endpoint-level vs panel-level errors; retry rules? | Gap — error table had no level, no retry rule | Contract §2.5; below §5 |
| 5 | Forecast unavailable: model not accepted, short history, missing data? | Partial — reasons existed; precedence and UI per case were missing | Contract §5.8; below §6 |

---

## 1. Expected trading session and staleness (Q1)

All session logic uses the **Asia/Kolkata (IST)** calendar. Timestamps stay UTC.

**Calendar.** `ref.trading_calendar` holds one row per date: `trade_date`, `is_trading_day`,
`source` (NSE holiday master), `updated_at`. It must cover today and at least the next 30 days;
the P0 job loads the NSE holiday list for the current and next calendar year. Weekends are
non-trading days. Exchange holidays are the dates marked non-trading in this table — the API never
guesses holidays from a fixed list in code.

**Two times on a trading day D:**
- Close: 15:30 IST.
- Ingestion deadline: **19:30 IST** (the daily job starts at 18:30 IST and may take up to one
  hour, per architecture §3).

**Expected session at `generated_at` T:**
`expected_session(T)` = the latest trading day D in the calendar such that D 19:30 IST ≤ T.
- On a trading day before 19:30 IST: `expected_session` = the previous trading day.
- On a Saturday, Sunday or holiday: the previous trading day (for example, Friday).
- Holiday declared late (no bhavcopy file exists for D, NSE declares a holiday): ops marks D
  non-trading in the calendar, and `expected_session` becomes the previous trading day. Until
  that update, the data stays stale (reason below) — it is never called fresh.

**Loaded session.** `meta.loaded_session` = the oldest "latest validated session" among the
datasets that the endpoint requires. The daily job marks a session validated only after the
validation gates in architecture §6 pass (row count, duplicates, price sanity, adjustment factor
test). For stock endpoints the check is per symbol: `loaded_session` is the latest session on
which that symbol traded and passed validation. A symbol that did not trade on
`expected_session` (suspension, no trade) is **not** stale; `summary.price.last_traded_session`
gives its last traded date.

**`sessions_missing`** = number of trading sessions after `loaded_session` up to and including
`expected_session`. 0 when `loaded_session` = `expected_session`.

### `meta.data_status` (replaces the v1.0 definitions)

| `data_status` | Definition | `stale_reason` |
|---|---|---|
| `fresh` | `loaded_session` = `expected_session` and every dataset required by this payload passed validation for that session | `null` |
| `stale` | A required dataset has no validated session for `expected_session` (`sessions_missing` ≥ 1). Data shown is from `loaded_session` | One code from `stale_reason` |
| `partial` | `loaded_session` = `expected_session`, but one or more optional datasets or individual fields for that session failed validation or are absent | `null` |

There is no `unavailable` value in `data_status` (D-27; see §2). When no validated session exists for a
required dataset, the endpoint returns HTTP 409 `data_unavailable` — an error with no `meta` and no
`data`. `/v1/status/data` gives the per-dataset readiness for the retry link.

`meta.stale_reason` (enum, `null` when `data_status` is `fresh` or `partial`):

| Code | When |
|---|---|
| `ingestion_pending` | Past 19:30 IST, the daily job has not finished for `expected_session` |
| `ingestion_failed` | The daily job for `expected_session` ended with a failed status |
| `validation_failed` | The file was fetched but failed a quality gate; the day is not published |
| `source_unavailable` | The exchange file (bhavcopy, index or corporate action) was not available by the deadline, and the day is not marked a holiday |
| `calendar_unavailable` | The trading calendar does not cover `expected_session` (should not happen while the 30-day rule holds); `expected_session` is `null` |
| `disclosure_missing` | Disclosure basis only (fundamentals): a filing that should be visible is not loaded (§1.2) |

**`loaded_session` is always a market session** — the oldest latest-validated session among the
endpoint's market datasets. It is never per symbol. A stock that did not trade on that session is
handled separately (D-26, §1.1) and stays `fresh`.

### Example timeline

| Time (IST) | Situation | `expected_session` | `loaded_session` | `data_status` |
|---|---|---|---|---|
| Wed 16:00 | During the session / after close, before deadline | Tue | Tue | `fresh` |
| Wed 20:00 | Job passed | Wed | Wed | `fresh` |
| Wed 20:00 | Job failed | Wed | Tue | `stale`, `ingestion_failed`, `sessions_missing: 1` |
| Wed 19:40 | Job still running | Wed | Tue | `stale`, `ingestion_pending`; 503 `service_not_ready` while the job holds the write lock |
| Sat 11:00 | Weekend | Fri | Fri | `fresh` |
| Mon (holiday) 20:00 | Calendar marks Mon non-trading | Fri | Fri | `fresh` |
| Tue 20:00 | Monday declared a holiday late and not yet in the calendar | Mon | Fri | `stale`, `source_unavailable` until fixed |

`/v1/status/data` gives the same per-dataset view (last date, lag in sessions, open issues) and is
the source for the global data-status line in the UI.

**Where it shows.** Every session-basis response carries `freshness_basis: "session"`,
`expected_session`, `loaded_session`, `sessions_missing`, `stale_reason`. A panel uses only its own
endpoint's `meta`. Panels never share one status: `/v1/market/overview` can be stale while
`/v1/market/sectors` is fresh.

### 1.1 No-trade or suspended sessions (D-26)

A Nifty 500 member can have no trade row in the bhavcopy for `loaded_session`: suspended from
trading, no trade that day, or not yet listed. This is normal and is **not** stale market data.

- Market datasets (bhavcopy, index, corporate actions) cover `expected_session` and passed
  validation → `meta.data_status: "fresh"`, `loaded_session` = `expected_session`.
- The symbol's state is in `summary.price`:
  - `trade_status: "traded"` when the symbol traded on `loaded_session`;
    `last_traded_session` = `loaded_session`.
  - `trade_status: "no_trade"` when it did not trade on `loaded_session`;
    `last_traded_session` = its last traded session (older than `loaded_session`). Price values
    are the last traded session's values (the last close), not zero. `price.as_of` = close of
    `last_traded_session`.
- No synthetic row is stored or returned: no zero price, no zero volume, no forward-filled close.
  Price charts end at `last_traded_session`. Price-derived panels (technical, evidence, forecast,
  risk) use traded sessions only and carry that date in `as_of` / `source_date`.
- If a required window has too few traded sessions (long suspension), the field or model is absent
  with `insufficient_history`, as for any short-history case.
- If the symbol has no validated price row at all: `trade_status: "no_trade"`,
  `last_traded_session: null`, price scalars null with `price_reason: "data_missing"`, and
  `meta.data_status: "partial"` (market data is current, this symbol has none).
- A long suspension shows "Last traded <date>" where provenance is shown. It does not raise a
  stale banner.

Example (Wed 20:00 IST, market fresh, symbol suspended since Tue):

| Field | Value |
|---|---|
| `meta.expected_session` / `meta.loaded_session` | `2026-12-30` / `2026-12-30` |
| `meta.data_status` / `stale_reason` | `fresh` / `null` |
| `data.price.trade_status` | `no_trade` |
| `data.price.last_traded_session` | `2026-12-29` |

### 1.2 Fundamentals: disclosure basis (D-28)

Quarterly fundamentals are driven by company filings, not trading sessions. They must not turn
stale when a day passes.

- `meta.freshness_basis: "disclosure"`; `expected_session` and `loaded_session` are `null`;
  `sessions_missing` is `0`. `meta.as_of` is still the market cut: a filing is visible only if
  `announced_at <= as_of`.
- `meta.disclosure`: `latest_announcement_loaded`, `latest_period_loaded`, `last_refreshed_at`,
  `expected_refresh_by`, `unloaded_filings`.
- The fundamentals store is refreshed weekly. `expected_refresh_by` = `last_refreshed_at` +
  7 calendar days.
- `fresh`: `unloaded_filings` = 0 and `generated_at` ≤ `expected_refresh_by`. An October result
  stays valid in December and January until a newer filing exists.
- `stale`: `unloaded_filings` > 0 → `disclosure_missing` (a newer filing is not loaded yet); or
  `generated_at` > `expected_refresh_by` → `ingestion_pending`, `ingestion_failed` or
  `source_unavailable` for the weekly check.
- `partial`: a ratio or the F-score that should exist for this company is missing or failed
  validation. A `not_applicable_for_sector` ratio (e.g. ROCE for a bank) is permanent and does
  not make the payload partial.
- Pilot symbol with no snapshot yet: HTTP 200, `data.status: "unavailable"`,
  `reason: "data_missing"`. Outside the pilot sample: `not_in_pilot`. Whole dataset never loaded:
  HTTP 409 `data_unavailable`.
- UI for a stale fundamentals panel: same panel-level banner pattern, worded for filings ("Newer
  filing not yet loaded" / "Fundamentals check overdue · last checked <date>"). No session or
  "close of" wording. `partial` follows the normal inline field states.

---

## 2. Partial vs stale (Q2)

They are different failures and get different UI behaviour.

| | `stale` | `partial` |
|---|---|---|
| What is wrong | The whole payload is from an older session (or, for fundamentals, a filing is missing or the check is overdue) | Payload is for the current session; some fields or one optional dataset are missing |
| What the user sees | **Panel-level stale banner** (persistent, above the panel): "Stale data · showing close of <loaded_session> · <N> session(s) missing". Values are the older session and keep their own `as_of` | **No stale banner.** The panel renders normally for the current session. The affected field shows its one-line missing state with the reason. A quiet panel-header note: "Some data missing for <expected_session>" |
| Does the top bar as-of change? | Yes: shows `loaded_session` | No: shows `expected_session` |
| Placeholder numbers | Never | Never; only the missing field is replaced by its state |
| Retry link | No auto retry. The banner clears on the next successful refresh; a manual "Check again" link is allowed | Retry link only when the reason is `data_missing` (the next ingestion can fill it). Not for `source_not_available`, `not_in_prototype`, `not_in_pilot` |
| Forecast panel | Numbers from `loaded_session` are shown only under the stale banner, with their `as_of` | Available horizons show; each missing block shows its reason |

`stale_data` as an `absence_reason` is reserved for a field built on a dataset that is older than
the payload's own `loaded_session` (for example, an index series that lags the price dataset). It
is not a substitute for `data_status = "stale"`. Fundamentals never use `stale_data` for old
quarterly figures; they use `freshness_basis: "disclosure"` (§1.2).

**Dataset not loaded = HTTP 409, not a state (D-27).** A dataset that was never loaded or validated
for this endpoint returns the error envelope with `code: "data_unavailable"` (HTTP 409,
`retryable: false`). It has no `meta` and no `data`, so there is no `data_status` value for it. The
panel shows its error state with a manual retry link; `/v1/status/data` shows when the dataset is
ready. `data_status` has only three values: `fresh`, `stale`, `partial`.

---

## 3. Absence reason audit (Q3)

**Rules in v1.1** (contract §2.4):
1. A value that has its own object carries a sibling `reason` inside that object:
   `india_vix: { "value": null, "reason": "source_not_available" }`.
2. A nullable scalar in a parent object carries `<field>_reason` in the same parent:
   `score: null, score_reason: "not_validated"`.
3. A list with no items is `[]`, never `null` (`results`, `items`, `top_features` are never null).
4. **One documented exception:** deterministic warm-up fields in `series` (`sma50`, `sma200`,
   `bb_upper`, `bb_lower`) are `null` until their window is filled (50, 200, 20 sessions). They
   carry no reason. The frontend hides that overlay line until its first non-null value.
5. Every reason code comes from `absence_reason`. No free-text reasons.

**Enum changes:** `absence_reason` adds `not_validated` (the Bull/Bear score field) and
`not_applicable_for_sector` (a ratio a sector does not report, e.g. ROCE for a bank). Both were
already used in example payloads in v1.0 but missing from the enum.

**Audit of every nullable field** (all now have a named reason field in the contract):

| Field | Reason field (new fields in bold) | Codes |
|---|---|---|
| `regime.probabilities` | `probabilities_reason` | `model_not_accepted`, `insufficient_history` |
| `regime_history[].probability` | **`probability_reason`** | `model_not_accepted`, `insufficient_history` |
| `india_vix.value` | `reason` (in object) | `source_not_available`, `data_missing` |
| `sectors[].weight_pct`, `top_contributors[]/top_detractors[].weight_pct` | `weight_reason` | `source_not_available` |
| `developments` (status) | `reason` | `not_in_prototype` |
| developments item `sentiment` | `sentiment_reason` | `not_in_prototype` |
| `technical.families.*[].value` | **`value_reason`** | `insufficient_history`, `data_missing` |
| `technical.levels` | **`levels_reason`** | `insufficient_history` |
| `fundamentals` (status) | `reason` | `not_in_pilot`, `data_missing` (null when ok). Freshness of the fundamentals payload is on disclosure basis: `meta.stale_reason` `disclosure_missing`, `ingestion_pending`, `ingestion_failed`, `source_unavailable` (§1.2) |
| `fundamentals.ratios[].value` | **`reason`** (per ratio, in object) | `not_applicable_for_sector`, `data_missing` |
| `fundamentals.ratios[].sector_percentile`, `sector_peer_count`, `own_history_percentile` | **`percentile_reason`** | `insufficient_history` |
| `fundamentals.f_score` | **`f_score_reason`** | `insufficient_history`, `data_missing` |
| `bull-bear.score` | `score_reason` | `not_validated` |
| `bull-bear.news_family` | `reason` | `not_in_prototype` |
| `evidence.expandable.change_30d` | `change_30d_reason` | `not_in_prototype` |
| `forecast.forecasts[].status = unavailable` | `reason` | §6 precedence |
| `forecast.interval` | **`interval_reason`** | `model_not_accepted`, `insufficient_history`, `data_missing`, `stale_data` |
| `forecast.uncertainty` | **`uncertainty_reason`** | same as `interval` |
| `forecast.historical_reliability` | **`reliability_reason`** | `insufficient_history` (n < 100), `data_missing` |
| `risk.volatility_annualised_pct`, `vol_20d_annualised_pct`, `max_drawdown`, `var`, `cvar`, `sharpe`, `sortino`, `beta` | **`<field>_reason`** | `insufficient_history` |
| `risk.next_event` | `next_event_reason` | `not_in_prototype` |
| `explain` (status) | **`status`/`reason`** | `model_not_accepted`, `data_missing` |
| `summary.price.last_traded_session` | null only when the symbol has no validated price row (`trade_status: "no_trade"`, `price_reason: "data_missing"`) | — |
| `summary.price.trade_status` | never null (`traded` / `no_trade`) | — |
| `summary.price.delivery_pct` | **`delivery_pct_reason`** | `data_missing` |
| `summary.sector` | **`sector_reason`** | `source_not_available` |
| `series[].sma50/sma200/bb_upper/bb_lower` | none (warm-up exception, rule 4) | — |

Fixed in v1.1: the bold fields, the two missing enum values, rules 1–5.

---

## 4. API errors: endpoint vs panel, retries (Q4)

**Error object** (adds `retryable`):

```json
{ "error": { "code": "internal_error", "message": "Unexpected failure.", "detail": {}, "retryable": true } }
```

An error response carries no `data`. One failed request never blanks the page.

| HTTP / code | Level | `retryable` | Frontend behaviour |
|---|---|---|---|
| 400 `bad_request` | Panel (usually a client bug) | `false` | One-line panel error; no auto retry; the request must be fixed |
| 404 `symbol_not_found` | Stock page | `false` | "Symbol is not in the Nifty 500 prototype universe"; keep search and navigation usable |
| 409 `data_unavailable` (dataset never loaded; no `meta`, no `data`) | Panel | `false` until the dataset is ready | One-line "Data for this panel is not ready yet" + manual retry link; `/v1/status/data` shows when the dataset is ready |
| 500 `internal_error` | Panel | `true` | Panel error + retry link. One automatic retry after 2 s, then manual only |
| 503 `service_not_ready` | Global | `true` | Global banner (daily job running or database not ready). Follow the `Retry-After` header (default 60 s). Last successful data stays visible with its original timestamps, marked "last updated" |
| Network error or timeout (10 s) | Same as 500 | `true` | One automatic retry after 2 s, then the panel error + retry link |
| `/v1/health`, `/v1/status/data` failures | Global | `true` | Same as 503 |

Rules:
- Every endpoint is a read-only `GET`, so a retry is always safe.
- Never retry 400 or 404. Never retry 409 automatically.
- Automatic retries: at most one for 500/timeout; for 503, follow `Retry-After` and stop after 3
  attempts, then show the manual reload.
- Last-good data is cached in memory for the page session and shown with its own `as_of`; it is
  never re-timestamped as fresh.
- On retry success, the panel replaces its error state; on failure, the error stays in that panel
  only.

---

## 5. Forecast unavailable (Q5)

**Reason precedence** for one horizon (first match wins):

1. `model_not_accepted` — no model for that horizon passed Track A (failed, rejected, or still a
   candidate). This is the normal prototype state for some horizons.
2. `insufficient_history` — model accepted, but the symbol has fewer than **252 adjusted trading
   sessions** (one year of features and warm-up), or the reliability slice has n < 100.
3. `stale_data` — the model's required inputs are older than the payload's `loaded_session`.
4. `data_missing` — a required dataset for the loaded session is absent for this symbol.
5. `source_not_available` — an input the model needs has no prototype source.

**UI behaviour per case** (to be designed by Subframe against these rules):

| Case | The horizon cell shows | Retry link | If all requested horizons are unavailable |
|---|---|---|---|
| `model_not_accepted` | "Not available · no validated model for this horizon" + the model status if known | No | One panel empty state: "Forecasts are not available in the prototype yet" — not three repeated errors |
| `insufficient_history` | "Not available · not enough price history" | No | One panel empty state with the same reason |
| `stale_data` | The panel carries the stale banner; a stored forecast is shown only with its old `as_of`; otherwise the cell shows "Not refreshed · data is stale" | Yes, only under the stale rule | Panel stale state |
| `data_missing` | "Not available · data missing for <loaded_session>" | Yes (next ingestion can fill it) | One panel state with the same reason |
| `source_not_available` | "Not available · source not in the prototype" | No | One panel empty state |

**Partial forecast blocks.** A forecast can be `ok` with one block missing:
- `probability` absent → the whole horizon is `unavailable` (precedence above).
- `interval` null with `interval_reason` → the Interval block shows the reason. `uncertainty`
  follows `interval` (`uncertainty_reason` = same code). Probability stays visible.
- `historical_reliability` null with `reliability_reason` → the Reliability block shows
  "Reliability record too short (n < 100)" or the data reason. Probability and interval stay
  visible.
- A missing block never hides a block that is present. No block ever shows 0, a dash, an empty bar
  or a placeholder number.

**Never:** the word "confidence", an accuracy number, or a forward-filled input. A stale forecast
is either shown under the stale banner with its `as_of`, or not shown.

---

## 6. Changes in `04-api-contract.md` v1.1 and v1.2

v1.1 (additive):
- `meta`: `expected_session`, `loaded_session`, `stale_reason`; new definitions for `data_status`.
- New §2.7 (freshness and staleness algorithm).
- `absence_reason` adds `not_validated`, `not_applicable_for_sector`; new `stale_reason` enum;
  named reason fields from the §3 audit.
- Errors: `retryable` field; level and retry rules.
- §5.8: forecast reason precedence and partial-block rules.
- §8: separate rows for `stale` and `partial`.
- `summary.price.last_traded_session` added.

v1.2 (fixes D-26, D-27, D-28; still no field renamed or removed):
- D-26: `loaded_session` is the validated market session, never per symbol. §5.2 adds
  `summary.price.trade_status` (`traded` | `no_trade`) and `price_reason`; no-trade rules in §2.7
  and §5.2; prices chart note in §5.3.
- D-27: `data_status` drops `unavailable` (`fresh`, `stale`, `partial` only). HTTP 409
  `data_unavailable` is the single representation of "dataset never loaded", as an error with no
  `meta` or `data` (§2.1, §2.5, §8).
- D-28: new `meta.freshness_basis` (`session` | `disclosure`) and `meta.disclosure` object; new
  §2.8 for fundamentals freshness; §5.5 status codes aligned (`not_in_pilot`, `data_missing` only);
  `stale_reason` adds `disclosure_missing`. `expected_session`/`loaded_session` are `null` on
  disclosure basis.
- New enums: `freshness_basis`, `trade_status`. §8 state table adds disclosure stale and no-trade
  rows, and the 409 row is an error, not a state.

---

## 7. Open for M2 (not closed by this review)

- **Subframe (S-04, X-02):** state designs and spec for both screens against this review:
  loading, stale banner, partial/missing fields, API error + retry, global 503 banner, forecast
  unavailable per case. `03-interaction-spec.md` still says one rule for stale and partial
  ("handles its own `data_status` fresh / stale / partial / unavailable") — it needs the split.
- **Subframe:** confirm contract v1.1 (no breaking change) or raise issues in
  `INTEGRATION-ISSUES.md`.
- **User:** confirm the two working parameters if acceptable: ingestion deadline 19:30 IST and
  minimum history 252 sessions. Both come from the frozen architecture (18:30 IST job) and
  methodology; they do not change a frozen decision.
- **Decisions recorded:** D-26 (no-trade sessions), D-27 (409 is an error, not a `data_status`),
  D-28 (fundamentals disclosure freshness) in `docs/coordination/decisions.md`.
- **Not started:** frontend implementation. It needs M2 reviewed and user approval.
