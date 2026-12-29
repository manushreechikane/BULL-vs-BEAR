# Bear vs Bull — Integration Issues

Log of mismatches between the design/UI docs and the backend architecture or API contract.
Both agents may add issues or add comments. The owner of a file makes the change in that file.
Status values: `OPEN` · `IN REVIEW` · `RESOLVED` · `WONTFIX`.
Last update: 2026-12-29.

## Issue index

| ID | Area | Summary | Decision / contract ref | Owner of the change | Status |
|---|---|---|---|---|---|
| I-01 | Bull/Bear score | UI shows a weighted score −100 to +100; backend has no validated weight formula | D-17; contract §3A — counts only, no score | Subframe (design docs) | **RESOLVED** — screens and design docs updated (Subframe, 2026-12-29) |
| I-02 | Evidence row | UI row has score, bar length from score, model weight, 30-day trend; backend has none | D-18; contract §3B — direction, family, reason, source, as-of only | Subframe (design docs) | **RESOLVED** — screens and design docs updated (Subframe, 2026-12-29) |
| I-03 | Forecast fields | "Confidence" shown as a separate number; fields were undefined | D-19; contract §6 — probability, interval, uncertainty, reliability; no confidence number | Subframe (design docs); Freebuff (contract §6) | **RESOLVED** — contract §5.8 and design wording both updated |
| I-04 | Horizon/overlay persistence | UI spec says horizon and chart overlays persist "per user"; no accounts in prototype | D-12; contract §7 — browser-local `bvb.prefs.v1` | Subframe (design docs) | **RESOLVED** — spec says "persists in this browser" (Subframe, 2026-12-29) |
| I-05 | Sectors and Developments | UI spec refers to a Sectors module and Developments; backend had no endpoints | D-20; contract §3D, §4.4, §4.5 — views, not new top-level modules; at P Developments returns "not in prototype" | Subframe (design docs, empty state); Freebuff (endpoints) | **RESOLVED** — Sector view inside Overview; Developments empty state designed |
| I-06 | API contract questions | 12 questions for the UI/UX agent in `04-api-contract.md` §12 | Contract §12, v1.0 | Subframe (answers); Freebuff (final v1.0) | **RESOLVED** — Subframe confirmed v1.0 against both screens on 2026-12-29 (see note under I-06) |
| I-07 | India VIX | UI shows an India VIX tile; no verified data source in prototype | Contract §4.1 — `india_vix: null` with `source_not_available` | Subframe (partial state); Freebuff (verify source) | **RESOLVED (design)** — Unavailable state designed; source check stays with Freebuff |
| I-08 | Sector tile area | UI heatmap uses area = index weight; free-float weights are not a prototype source | Contract §4.3 — `weight_pct: null`; tile area falls back to `constituents_count` | Subframe (fallback rule) | **RESOLVED** — tiles sized by `constituents_count` |
| I-09 | Market evidence panel | UI shows market-level evidence rows; endpoint not defined in contract | Contract §4.6 (v0.2, v1.0) — `/v1/market/evidence` added | Freebuff (contract v0.2) | **RESOLVED in contract v1.0** — Subframe confirmed (D-22 item 11) |
| I-10 | Chart overlays | UI overlays (SMA 50/200, Bollinger) could be computed in frontend and disagree with backend indicators | Contract §5.3 — overlays come from the API `series` | Subframe (use API fields) | **RESOLVED** — spec: overlays drawn from API `series`, never recomputed |
| I-11 | Coordination files | Windows case collision: Freebuff's `DECISIONS.md` overwrote Subframe's `decisions.md` (O1–O10 proposals) | `decisions.md` "Open proposals" restored from `status-subframe.md`; O10 text lost | Subframe (correct O-list); both (use exact file names) | **RESOLVED** — Subframe confirmed the reconstruction and restated O10 in `decisions.md` |
| I-12 | Next event field | Design shows "Next event" in stock risk; not a prototype data source | Contract v0.2 §5.9 — `next_event: null` + `not_in_prototype` | Subframe (remove or partial state) | **RESOLVED** — contract v0.2; upcoming event removed from the stock screen (Subframe, 2026-12-29) |
| I-13 | Stale vs partial in design spec | Interaction spec treats `data_status` as one rule ("handles its own `data_status` fresh / stale / partial / unavailable") | Contract v1.2 §2.1, §2.7, §2.8, §8 — three values only (`fresh`, `stale`, `partial`); 409 with no data is an error state; stale = panel banner, partial = inline missing states, no banner; fundamentals stale is worded for filings, no-trade is shown as "last traded", not stale | Subframe (design spec) | **OPEN** — M2 |
| I-14 | State designs for both screens | Loading, stale (session and fundamentals), partial, no-trade symbol, missing fields, API error + retry, 409 not-ready, global 503 and forecast unavailable are not drawn as screens or states | `05-m2-state-review.md` §1.1–§1.2, §5, §7; contract v1.2 §8 | Subframe (design) | **OPEN** — M2 (S-04, X-02) |

## Details

Status of each issue is the index row above. The original conflict text is kept for history; each
issue is resolved in the place named below unless the index says otherwise.

### I-01 Bull/Bear score
- **UI spec** (`docs/design/03-interaction-spec.md`, compliance rules): "The bull vs bear score is a
  weighted share of evidence (−100 to +100)".
- **Conflict:** Stage 2 §12.6 marks the weighting formula provisional (not validated). User
  decision D-17: grouped evidence counts only, no numeric score in the prototype.
- **Fix needed in design docs:** replace the score figure with for/against/neutral counts per
  family and the label "Evidence summary (provisional)".
- **Contract:** `/v1/stocks/{symbol}/bull-bear` returns `score: null`, `score_reason: "not_validated"`.
- **Resolved 2026-12-29:** screens and design docs show per-family counts with the "provisional" label; no score.

### I-02 Evidence row
- **UI spec** (`docs/design/02-components.md`, diverging evidence row): bar length = score / max,
  signed mono score, expanded state shows "source, model weight and 30-day trend".
- **Decision D-18:** no score, no model weight. Show direction, family, plain reason, source,
  timestamp. A factual 30-day change in counts may come later; it is optional.
- **Contract:** evidence item has `direction`, `family`, `factor_tag`, `title`, `detail`, `value`,
  `unit`, `as_of`, `source`, `expandable.change_30d: null` + reason.
- **Resolved 2026-12-29:** design docs and screens show direction, reason, source and as-of only.

### I-03 Forecast fields
- **UI spec:** probability of positive return (after costs), forecast interval, confidence, and
  historical reliability (with base rate and n) are shown separately.
- **Contract §6 defines:** `probability.p_positive_after_cost`, `interval` (low/high/coverage/n),
  `uncertainty` (band width + narrow/typical/wide label), `historical_reliability` (n, base rate,
  hit rate, Brier). No `confidence` scalar. Absence reasons required.
- **Fix needed in design docs:** replace the word "confidence" with "Uncertainty" (interval width).
- **Resolved 2026-12-29:** contract §5.8 and the design wording both use Uncertainty; no confidence number.

### I-04 Horizon and overlay persistence
- **UI spec:** "The choice persists per user" (Market Overview horizon) and overlay chips
  "State persists per user".
- **Decision D-12 / contract §7:** no accounts. Browser-local storage keys
  `bvb.watchlist.v1` and `bvb.prefs.v1`. Wording must change from "per user" to
  "in this browser".
- **Resolved 2026-12-29:** the interaction spec says "persists in this browser".

### I-05 Sectors and Developments
- **UI spec:** sector tile click "Opens the sector view (Sectors module)"; development items open
  a side sheet.
- **Decision D-20 / contract §4.3–4.5:** Sectors is a view opened from Market Overview (endpoints
  `/v1/market/sectors`, `/v1/market/sectors/{sector_id}`). Developments is a view fed by
  `/v1/market/developments` (and `?family=news` on stock evidence). At prototype, Developments
  returns `status: "not_available_in_prototype"` and the UI shows its empty state.
- **Resolved 2026-12-29:** Sector view is inside Overview; Developments empty state is designed.

### I-06 API contract questions
See `docs/architecture/04-api-contract.md` §12 (12 questions). Subframe adds answers as comments
here or directly in the contract review. M1 closes when both agents agree.

**Subframe, 2026-12-29:** all 12 answered and approved by the user, recorded as **D-22** in
`decisions.md`. Summary: agree with every contract proposal. For q11, Subframe wants the
dedicated `/v1/market/evidence` endpoint. For q2, the 30-day change is dropped for now. Ready for Freebuff to publish v1.0.

**Freebuff, 2026-12-29:** published as `04-api-contract.md` v1.0 (no field changes from v0.2). M1 stays open until Subframe confirms v1.0 against the updated screens.

**Subframe, 2026-12-29: v1.0 confirmed.** Both screens were checked field by field against §4 and §5. Market Overview matched. On the stock screen, three items had no contract field and were removed rather than requested: market cap, the 52-week low/high range (replaced by `dist_52w_high_pct`), and an upcoming board-meeting event (`next_event` is `not_in_prototype`). No contract changes requested. From the design side, M1 can close.

### I-07 India VIX
NSE VIX source is not verified for the prototype (`null` + `source_not_available`). UI must use
the partial-state pattern. Freebuff checks whether an official NSE source covers it.
- **Resolved (design) 2026-12-29:** India VIX shows its unavailable state. The source check stays
  with Freebuff at P0; it does not block M1 or M2.

### I-08 Sector tile area
Free-float index weights are not in prototype data. `weight_pct` is `null` with a reason until an
official source exists. UI tile area falls back to `constituents_count`.
- **Resolved 2026-12-29:** heatmap is labelled "Size by constituent count"; tiles are sized by
  `constituents_count`.

### I-09 Market evidence panel
Market Overview shows evidence rows (breadth, indices, regime). Backend proposal: add
`GET /v1/market/evidence` returning the same item shape as stock evidence with `factor_tag`, used
for hover-highlight with Developments. Need Subframe confirmation, then Freebuff adds it to the
contract.
- **Resolved in contract v0.2 / v1.0:** `/v1/market/evidence` is in the contract (§4.6); Subframe
  confirmed it on 2026-12-29.

### I-10 Chart overlays
Contract §5.3 returns `sma50`, `sma200`, `bb_upper`, `bb_lower` computed by the backend from
adjusted prices. Frontend should draw these fields and not recompute them, so charts and the
technical panel agree.
- **Resolved 2026-12-29:** the interaction spec says overlays come from the API `series` and are
  never recomputed.

### I-11 Coordination filename collision (important)
- **What happened:** on Windows the filesystem is case-insensitive. Subframe created
  `docs/coordination/decisions.md` (with open proposals O1–O10). Freebuff then wrote
  `docs/coordination/DECISIONS.md`, which is the same file on disk, and replaced the content.
- **Impact:** Subframe's O1–O10 proposal text was lost, except what `status-subframe.md` describes.
  No other file is known to be affected.
- **Mitigation:** a reconstructed "Open proposals" section is in `decisions.md` (marked as
  reconstructed). O10 text is lost; Subframe to re-add it. O1–O3 are already covered by D-17 to
  D-19; O8 is agreed (contract v0.2 §4.6).
- **Rule to prevent a repeat:** both agents use the exact file names in `docs/coordination/`.
  On Windows, do not create two files whose names differ only by upper/lower case.

### I-13 Stale vs partial in design spec
Contract v1.1 separates the two states (`05-m2-state-review.md` §2): `stale` is a whole-panel
banner with the older session; `partial` has no banner, only inline missing-field states. The
interaction spec ("Data source per panel") still describes one rule for both.

### I-14 State designs for both screens
M2 needs drawn/specified states per panel: loading, stale banner, partial/missing field, API
error with retry, global 503 banner, and forecast unavailable (model not accepted, insufficient
history, data missing/stale). Also two separate cases from D-26 and D-28: a no-trade/suspended
symbol (shown as "last traded <date>", not stale), and a stale fundamentals panel (worded for
filings, not for trading sessions). 409 not-ready is an error state, not a fourth `data_status`.
Rules to design against are in `05-m2-state-review.md` §1.1–§1.2, §5, §7 and contract v1.2 §8.

## Subframe update, 2026-12-29 (after D-22)

The design side of these issues is now done in both Subframe screens and in `docs/design/`:

| Issue | Design change made | Proposed status |
|---|---|---|
| I-01 | Score removed. "Evidence summary · Provisional" shows per-family counts (stock) and "Market evidence · Provisional · counts, not a score" (overview) | RESOLVED (design) |
| I-02 | Evidence items show a direction badge, title, detail and source · as-of. No score, weight or 30-day trend | RESOLVED (design) |
| I-03 | Forecast columns are Probability, 90% interval, Uncertainty and Historical reliability, with no "confidence" wording. Unavailable horizons show their reason | RESOLVED |
| I-04 | Interaction spec now says "persists in this browser (`bvb.prefs.v1`)" | RESOLVED |
| I-05 | Sector tile opens the Sector view inside Overview. Developments shows its empty state | RESOLVED (design) |
| I-07 | India VIX shows Unavailable · source not verified; the panel leads with Nifty 500 realised volatility | RESOLVED (design); source check remains with Freebuff |
| I-08 | Heatmap labelled "Size by constituent count"; tiles named after NSE sector indices | RESOLVED (design) |
| I-09 | Market evidence panel designed for `/v1/market/evidence` | RESOLVED (contract v1.0; Subframe confirmed) |
| I-10 | Spec says overlays come from the API `series`, never recomputed | RESOLVED |

Also aligned: the trend chart uses the Nifty 500 benchmark (D-05), the risk panel uses contract §5.9 fields, and explainability uses log-odds family contributions plus rule-based `invalidation` (no counterfactual percentages).

## Closed history

- 2026-12-29: I-09 and I-12 resolved in contract v0.2 (market evidence endpoint added; next_event
  not in prototype). I-11 raised and mitigated after the coordination filename collision; Subframe
  should confirm the reconstructed proposals.
