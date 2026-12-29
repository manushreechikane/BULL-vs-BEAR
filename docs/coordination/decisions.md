# Bear vs Bull — Decision Log

Approved decisions only. A decision is added here **after the user approves it**.
Neither agent changes an approved decision on its own. To change one: propose it to the user,
get approval, then add a new row with a new ID that marks the old row as replaced.

Format: ID · date · decision · source · status.

## Product and methodology

| ID | Date | Decision | Source | Status |
|---|---|---|---|---|
| D-01 | 2026-12-29 | Research Stage 1 direction approved (evidence-first positioning, no buy/sell language, data licence rules, SEBI caution) | User review | Approved |
| D-02 | 2026-12-29 | Stage 2 methodology approved, with corrections | User review | Approved |
| D-03 | 2026-12-29 | Stage 2 corrections frozen: adjusted price = raw ÷ M, volume = raw × M; predictive and strategy evaluation are two separate tracks; point-in-time uses latest value public as of t; costs from official dated NSE circulars; baseline and purge/embargo rules clarified; Bull/Bear weights provisional; compute estimate corrected | User review | **Frozen** |
| D-04 | 2026-12-29 | Prototype universe: **Nifty 500 only**, with point-in-time membership. No expansion to all NSE stocks yet | User | Approved |
| D-05 | 2026-12-29 | Broad-market benchmark: **Nifty 500** | User | Approved |
| D-06 | 2026-12-29 | Sector comparison: **relevant NSE sector indices** | User | Approved |
| D-07 | 2026-12-29 | Pilot fundamentals: **Nifty 50 goal**; start with a **10–15 company cross-sector sample**; expand to 50 only after the pipeline passes validation; 5–10 years where reliable point-in-time records exist | User | Approved |
| D-08 | 2026-12-29 | NLP: **English only in V1**; architecture keeps multilingual support possible | User | Approved |
| D-09 | 2026-12-29 | News: **exchange announcements first**; licensed news provider selection deferred | User | Approved |
| D-10 | 2026-12-29 | Public stock-level Bull/Bear output: **subject to legal review** before any public release | User | Approved |

## Architecture and scope

| ID | Date | Decision | Source | Status |
|---|---|---|---|---|
| D-11 | 2026-12-29 | Stage 3 architecture approved with changes: local prototype, PostgreSQL, FastAPI, Parquet for wide features, three tiers (P / B / F), postpone unnecessary infrastructure | User review | **Frozen** |
| D-12 | 2026-12-29 | Watchlist and chart/horizon preferences: **browser-local storage**. No accounts in the prototype | User | Approved |
| D-13 | 2026-12-29 | Timeline: 14–18 weeks is a planning estimate, not a deadline. A failed exit gate is fixed before moving on. Contract milestone adds 1 week (planning estimate now 15–19 weeks) | User | Approved |
| D-14 | 2026-12-29 | Cost: prototype ₹0 new software/hosting. Beta ₹3,000–8,000/month is a **provisional hosting estimate only**, not spending approval. No public launch or paid data until legal and licensing costs are known | User | Approved |
| D-15 | 2026-12-29 | API contract agreed with the UI/UX agent **before integration**; required milestone (P0a) | User | Approved |
| D-16 | 2026-12-29 | Build order: freeze research + architecture → agree API contract → review full prototype design → implement (ingestion + corporate-action validation first) → integrate progressively | User | Approved |

## API contract resolutions (proposed in `04-api-contract.md` v0.1; confirmations pending)

| ID | Date | Decision | Source | Status |
|---|---|---|---|---|
| D-17 | 2026-12-29 | Bull/Bear: **grouped evidence counts only**. No numeric score until the weighting method is validated | User | Approved (contract §3A) |
| D-18 | 2026-12-29 | Evidence rows: show direction, family, source, timestamp. **No invented weight or score** | User | Approved (contract §3B) |
| D-19 | 2026-12-29 | Forecast: probability of positive return after costs, forecast interval, confidence/uncertainty, and historical reliability are shown separately. Contract uses uncertainty (interval width); no "confidence" number | User | Approved (contract §3C) |
| D-20 | 2026-12-29 | Sectors and Developments are **views**, not new top-level modules | User | Approved (contract §3D) |
| D-22 | 2026-12-29 | Subframe's answers to the 12 contract questions (`04-api-contract.md` §12) approved: (1) no −100..+100 score, per-family counts labelled "provisional"; (2) evidence rows without score, weight or score-length bars; the 30-day change is dropped for now; (3) forecast blocks are Probability, Interval, Uncertainty (interval width) and Historical reliability, with no "confidence" wording; (4) Sectors is a view opened from the heatmap, and tile area uses `constituents_count` while `weight_pct` is null; (5) Developments wired to `/v1/market/developments` with an empty state in the prototype; (6) horizon 1D=1, 5D=5, 1M=21; preferences in `bvb.prefs.v1`; (7) India VIX uses the partial state; (8) chart overlays drawn from API `series`, never recomputed; (9) watchlist in `bvb.watchlist.v1`, no server; (10) search per `/v1/search`, Enter/click opens Stock Intelligence; (11) dedicated `/v1/market/evidence` endpoint, same item shape as stock evidence; (12) primary nav is Overview, Stock Intelligence, Watchlist. Also: regime probabilities shown only if a regime model passes Track A, otherwise the rule label alone | User ("Approve all O1–O10") | Approved |
| D-26 | 2026-12-29 | No-trade or suspended sessions: `loaded_session` is the validated **market** session, never per symbol. A symbol that did not trade on `expected_session` stays `fresh` and carries `summary.price.trade_status` (`traded` / `no_trade`) and `last_traded_session`. No synthetic zero-volume row; no stale flag for suspension | User review of M2 contract (finding 1) | Approved (contract v1.2 §2.7, §5.2) |
| D-27 | 2026-12-29 | `data_status` has three values only: `fresh`, `stale`, `partial`. `unavailable` is removed. A dataset that was never loaded is HTTP 409 `data_unavailable`: an error response with no `meta` and no `data`, and no `data_status` value | User review of M2 contract (finding 2) | Approved (contract v1.2 §2.1, §2.5, §8) |
| D-28 | 2026-12-29 | Fundamentals use disclosure-based freshness (`meta.freshness_basis: "disclosure"`, `meta.disclosure`). Quarterly figures are stale only when a newer filing is not loaded (`disclosure_missing`) or the weekly check is overdue — never because a trading session passed. `not_applicable_for_sector` is not partial | User review of M2 contract (finding 3) | Approved (contract v1.2 §2.8, §5.5) |

## Design and frontend

| ID | Date | Decision | Source | Status |
|---|---|---|---|---|
| D-23 | 2026-12-29 | Market: India (NSE), ₹, IST, end-of-day NSE bhavcopy. Screens use Nifty indices and NSE stocks | User | Approved |
| D-24 | 2026-12-29 | Visual direction: deep charcoal surfaces, restrained emerald (bull) and red (bear) accents, dense research-terminal layout. Tokens in `docs/design/theme.css` | User | Approved |
| D-25 | 2026-12-29 | Persistent footer disclaimer on every screen: educational research tool, not investment advice, not SEBI registered | User (with D-01) | Approved |

## Ownership

| ID | Date | Decision | Source | Status |
|---|---|---|---|---|
| D-21 | 2026-12-29 | Freebuff owns `docs/research/`, `docs/architecture/`, API contract, `backend/`, `ml/`. Subframe owns `docs/design/`, design docs, UI/UX screens, `frontend/`. `docs/coordination/` is shared. Each agent updates only its own status. Neither changes approved decisions alone | User | Approved |

## Open (not yet decided)

| ID | Topic | Waiting on |
|---|---|---|
| Q-01 | ~~UI/UX agent confirmation of the 12 API contract questions~~: **resolved by D-22** (2026-12-29). Contract v1.0 published by Freebuff; **confirmed by Subframe 2026-12-29** (no field changes; see INTEGRATION-ISSUES I-06) | Subframe |
| Q-02 | Legal review: SEBI scope for public stock-level Bull/Bear output; NSE/BSE display terms | User / external counsel |
| Q-03 | Beta hosting budget approval (only after legal and licensing costs are known) | User |
| Q-04 | Market-level evidence panel: own endpoint or built from market components (contract §12 q11) | Subframe + Freebuff — answered in contract v0.2: `/v1/market/evidence` will exist |

## Open proposals — design changes (from Subframe, awaiting user approval)

> **Recovery note (Freebuff, 2026-12-29):** these proposals were in Subframe's original
> `decisions.md`. A filename case collision on Windows (`DECISIONS.md` vs `decisions.md` = same
> file) overwrote that file when Freebuff wrote its decision log. The list below is reconstructed
> from `status-subframe.md` and must be corrected by Subframe if any wording is wrong.
> O1–O3 are already covered by approved decisions D-17 to D-19; Subframe still needs to update
> `docs/design/` to match.

| ID | Proposal | Status |
|---|---|---|
| O1 | Replace the −100..+100 score with per-family counts and a "provisional" label | Covered by D-17; design doc update pending |
| O2 | Remove scores, weights and score-length bars from evidence rows | Covered by D-18; design doc update pending |
| O3 | Rename "Confidence" to "Uncertainty" (interval width) | Covered by D-19; design doc update pending |
| O4 | Sector tile area by constituent count while weights are unavailable | **Approved, D-22 (4)** |
| O5 | Empty state for Developments (not in prototype) | **Approved, D-22 (5)** |
| O6 | Partial state for India VIX (source not available) | **Approved, D-22 (7)** |
| O7 | Reduce the sidebar to Overview, Stock Intelligence, Watchlist | **Approved, D-22 (12)** |
| O8 | Market evidence panel needs a source: `/v1/market/evidence` | **Approved, D-22 (11)**. Freebuff adds it to the contract (v0.2 §4.6) |
| O9 | Label-only state for regime probabilities when no regime model is accepted | **Approved, D-22** |
| O10 | Horizon 1D=1, 5D=5, 1M=21 sessions; preferences and watchlist stored in the browser (`bvb.prefs.v1`, `bvb.watchlist.v1`) | **Approved, D-22 (6, 9)**; consistent with D-12 |

> Subframe, 2026-12-29: the user approved O1–O10 ("Approve all O1–O10"). The reconstruction above is correct; O10 is restated. Design and screen updates are in progress (TASK-BOARD S-03).
