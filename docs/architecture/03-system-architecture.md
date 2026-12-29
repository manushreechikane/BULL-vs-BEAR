# Bear vs Bull — Stage 3: System Architecture, Database, Security, Roadmap and Cost

Status: Stage 3 of 3 — FROZEN after review. Design only. No code. No UI/UX files touched.
Date: 2026-12-29 (frozen 2026-12-29)
Companion: `docs/architecture/04-api-contract.md` (next milestone before any code).
Parent documents: `docs/research/01-discovery-and-data.md`, `docs/research/02-quantitative-methodology.md`
Frozen product decisions from Stage 2: Nifty 500 broad-market benchmark; relevant NSE sector
indices; English-only NLP for V1; public stock-level Bull/Bear output subject to legal review;
exchange announcements first, licensed news provider deferred.

## How to read this document

Every item has a tier:

- **P — Prototype.** Required for the first working system on one laptop.
- **B — Public beta.** Required before any public (even free) website or paid use.
- **F — Future.** Advanced capability. Postpone until the prototype is proven and legal review is done.

The rule for every line: **no component without a named problem it solves.** If a tool does not
remove a specific pain in P or B, it is listed as F or left out.

---

## 1. Architecture principles

1. **Evidence first.** The database stores evidence items with source, timestamp and derivation.
   Model outputs are stored items too, stamped with a model version.
2. **Point-in-time by construction.** Every fact carries *when it was public*. Queries for a past
   date use only facts known on that date. Restatements are new versions, not edits.
3. **Batch, not real-time.** Data is end-of-day. One daily job after market close. No streaming
   feed, no websockets, no intraday. This removes most complexity and all real-time licensing.
4. **One database, one backend process.** PostgreSQL + FastAPI. Wide feature matrices go to
   Parquet files, not into the database.
5. **Boring technology.** Every extra service (cache, queue, model registry server, container
   orchestrator) must remove a named problem. None is needed for the prototype.
6. **Local until cleared.** The prototype runs on one laptop. Nothing is public before the legal
   review in Stage 2 §2.3.
7. **Small universe first.** The prototype covers **Nifty 500**. All of NSE comes later.

---

## 2. What to build and what to postpone

| Component | Tier | Why it is needed | If postponed |
|---|---|---|---|
| NSE bhavcopy ingestion (daily files, archives) | P | Source of record for prices | Nothing works |
| Security master + symbol/ISIN map | P | One identity per company across renames and splits | History breaks at renames |
| Corporate action ingestion + adjustment engine + factor validation | P | Raw prices jump at splits/bonuses (Stage 2 §2.1) | Every indicator and label is wrong |
| Index prices (Nifty 500, NSE sector indices) | P | Benchmark, relative strength, regime | No market context |
| Data validation + file manifest (hash, as_of, status) | P | "Never fabricate, never silently substitute" | Silent bad data |
| PostgreSQL (plain, no extensions) | P | Durable, relational, point-in-time SQL, concurrent reads | — |
| Feature builder (indicators, returns, volatility, volume, relative strength) | P | Technical evidence + model inputs | — |
| Label builder (5/21/63-day cost-aware direction, volatility) | P | Walk-forward evaluation | No evaluation |
| Walk-forward harness (purge/embargo, regime split, metrics) | P | The core proof of reliability | No honest claims |
| Baselines B0–B2c + Logistic Regression, RF, XGBoost, LightGBM | P | Required model ladder (Stage 2 §6) | — |
| Calibration (Platt/isotonic on validation window) + conformal intervals | P | Honest probabilities and uncertainty | Misleading numbers |
| Risk engine (vol, drawdown, VaR/CVaR, Sharpe/Sortino, correlation) | P | Risk Centre + conflict flag | No risk view |
| Evidence builder + provisional Bull/Bear summary (grouped items, no score) | P | Signature feature, in honest form | No product identity |
| Read-only FastAPI service | P | One contract for the frontend | Frontend reads DB directly (bad coupling) |
| API contract agreed with UI/UX agent (`04-api-contract.md`) | P (milestone P0a, before code) | One agreed data shape for frontend and backend | Mismatches found only at integration |
| Watchlist + preference storage in browser `localStorage` | P | Watchlist and chart/horizon prefs without accounts (frozen) | Auth and user tables for no reason |
| Explainability: SHAP + fixed text templates | P | "Why" with no hallucination | Unexplained scores |
| Point-in-time fundamentals (pilot: Nifty 50 goal, start with a 10–15 company cross-sector sample, 5–10 yr) | P (pilot, staged) | Fundamental evidence across sectors | Technical-only product |
| Core tests: adjustment validation, leakage guard, ingestion checks | P | Prevent the two worst errors | Trust breaks |
| Exchange announcement headlines (manual capture for gold set) | P (manual) | Real announcement-like labels | NLP has no evaluation set |
| Sentiment model (English, permissive licence) + gold set of 500–1,000 headlines | B | Trained/validated news evidence | Prototype shows event types only |
| Automated exchange announcement ingestion | B | Daily news stream without a paid provider | Manual only |
| Drift monitors (PSI/KS, calibration drift, data lag) | B | Model Observatory honesty | Stale model goes unnoticed |
| Hosting, HTTPS, backups with restore test, monitoring, rate limits | B | Public access | — |
| Auth and accounts | B | Only if watchlists are saved server-side | Use browser-local watchlist at P |
| News provider / licensed feed | B or F (deferred) | Broader coverage | Exchange announcements only |
| Redis cache, TimescaleDB, MLflow, Kubernetes | F | Not needed: one user at P, ~3–15 M price rows, experiments tracked in tables + config hashes | — |
| LSTM / TFT | F | Only after the deep-learning gate (Stage 2 §6) | — |
| Hindi / Hinglish NLP | F | V1 is English-only (frozen) | — |
| LLM-written narrative reports | F | Templates are enough; LLM adds legal and factual risk | — |
| Alerts / notifications | F | Needs auth, scheduling, messaging | — |
| Intraday data, VWAP features | F | Needs licensed data | — |
| Personalised portfolio advice | F (and legal review) | Drifts into SEBI Investment Adviser scope | — |

**Tier totals:** P = 24 small items, all on one machine. B = 6 items, mostly operations and one
NLP step. F = 8 items, explicitly out of scope.

### 2.1 Review decisions frozen into this tier plan

| Decision | Frozen value | Effect on this plan |
|---|---|---|
| Prototype universe | **Nifty 500 only, point-in-time membership** | `ref.index_members` is mandatory; no "current constituents" shortcut in features or backtests |
| Pilot fundamentals | **Nifty 50 target; build first on a cross-sector sample of 10–15 companies; expand to 50 only after the pipeline passes validation** (5–10 yr where reliable point-in-time records exist) | P1 deliverable is the 10–15 company sample and its validation tests |
| Watchlist and prefs | **Browser-local (`localStorage`)** | No accounts, no server-side watchlist. Horizon choice and chart overlays also persist in the browser |
| Timeline | 14–18 weeks is a planning estimate, not a deadline; a failed exit gate is fixed before moving on | Roadmap includes a 1-week contract milestone (P0a) |
| Cost | Prototype: ₹0 new software/hosting. Beta: ₹3,000–8,000/month is a **provisional hosting estimate only**, not spending approval | No paid data, no paid hosting, no public launch until licensing and legal costs are known |
| API contract | **Required milestone before code.** Backend and UI/UX agent agree the contract first (§5, `04-api-contract.md`) | New row in the component table and phase P0a |
| Bull/Bear score | **Grouped evidence counts only. No numeric score in the prototype** | UI must drop the −100 to +100 score until the weighting method is validated |
| Evidence rows | Direction, family, source, timestamp, plain reason. **No model weight, no invented score** | UI must drop score and model-weight fields from the row |
| Forecast fields | Probability, interval, uncertainty, reliability are separate fields with stated definitions and absence rules | Contract in `04-api-contract.md` §6 |
| Sectors and Developments | **Views, not new top-level modules.** Sectors: a view opened from Market Overview (small sector endpoint). Developments: filtered evidence items; at prototype the feed is empty with a stated reason | No silent prototype scope expansion |

**Build order (frozen):** freeze research + architecture → agree API contract → review full
prototype design (every screen has a data source and empty/loading/stale states) → implement
(ingest + corporate-action validation first) → integrate endpoints as they become ready.

---

## 3. System view

```
 NSE public files            Exchange announcements (manual at P)
 (bhavcopy, master, CA,               |
  index, Nifty 500 members)           |
        |                             |
        v                             v
 [Ingest job: Python, daily 18:30 IST] --> raw files on disk + manifest (hash, as_of, status)
        |
        v
 [Validate -> normalise -> adjust prices & volumes -> load]
        |
        +--> PostgreSQL: prices, actions, factors, master, fundamentals (PIT), evidence, predictions
        |                                        |
        v                                        v
 [Feature + label builder] --> Parquet features (float32, by date)
        |                                        |
        v                                        v
 [Walk-forward harness: B0-B6, calibration, conformal, metrics] --> eval tables + model registry
        |
        v
 [Evidence builder: technical, fundamental, risk, market, news] --> evidence.items
        |
        v
 [FastAPI, read-only, /v1]  <----  Frontend (owned by UI/UX agent)
```

**Daily job order (after close):**
1. Fetch NSE bhavcopy for the day, index files, master changes, corporate actions.
2. Validate: row count vs previous day, nulls, zero/negative prices, duplicates, factor test.
3. Load raw; compute adjustment factors for new events; refresh adjusted view.
4. Compute features, labels (for elapsed horizons), predictions for Nifty 500, risk metrics.
5. Rebuild evidence items and the provisional Bull/Bear summary.
6. Update `ops.job_runs` and data-status row.
7. Decide status: **fresh**, **stale**, or **partial**. Never publish a partial day as complete.

**Failure rule:** if a step fails, the job marks the day failed, the API reports stale data, and
old values stay visible with their real timestamps. No silent fill.

**Weekly:** fundamentals refresh for the pilot set; evaluation report refresh.
**Monthly:** walk-forward retrain, drift report, model registry entry.

**No extra services needed at P:** one Python environment, one Postgres instance, one API
process. Docker Compose for Postgres is optional, not required.

---

## 4. Database design

### 4.1 Storage rules

- All timestamps in UTC, with a separate `trade_date` (IST) and `as_of` (market data time).
- Raw data is append-only. Corrections are new rows with a reason, never in-place edits.
- Every loaded file leaves a `sha256` and source URL in `ops.data_files`.
- Prices are stored **raw**; adjusted prices are a derived query/materialised view. Formulas in
  Stage 2 §2.1 (price ÷ M, volume × M).
- Fundamentals are **bitemporal**: `period_end` (what the number is about) and `announced_at`
  (when the market could know it). "As known at t" = the latest version with `announced_at <= t`.
- Wide numeric feature matrices live in **Parquet**, keyed by `(security_id, trade_date)`, with a
  manifest row (version, date range, row count, hash). Everything else lives in Postgres.

**Why PostgreSQL and not SQLite/DuckDB:** concurrent reads from the API while the batch writes,
enforced constraints, point-in-time SQL, and a portable skill for the beta host.
**Why not TimescaleDB yet:** Nifty 500 × 6,000 sessions ≈ 3 M price rows; all NSE ≈ 15 M. Plain
Postgres with yearly partitions handles this. Reconsider only if intraday data is added (F).

### 4.2 Prototype tables (20 tables, 9 schemas)

| Schema.table | Purpose | Key columns |
|---|---|---|
| `ops.data_files` | File manifest | file_id, source, dataset, url, as_of, fetched_at, sha256, status |
| `ops.job_runs` | Job log | job, started_at, ended_at, status, rows, error |
| `ops.data_quality_issues` | Failed checks | check, trade_date, security_id, detail, severity |
| `ops.drift_metrics` (B) | Drift results | trade_date, feature, metric, value, threshold, flagged |
| `ref.securities` | Company identity | security_id, isin, name, listing_date, delisting_date |
| `ref.symbol_map` | Symbol history | security_id, symbol, series, valid_from, valid_to |
| `ref.index_members` | Point-in-time index membership | index_id, security_id, valid_from, valid_to |
| `ref.sectors` | Sector index map | security_id, sector_index_id, valid_from, valid_to |
| `market.prices_daily` | Raw prices | (security_id, trade_date, series), o/h/l/prev_close/close, volume, turnover, delivery_qty, source file |
| `market.corporate_actions` | Events | action_id, security_id, ex_date, type, ratio_num, ratio_den, amount, raw_text, source |
| `market.adjustment_factors` | Derived factors | security_id, ex_date, price_divisor (M), volume_multiplier (M), source actions |
| `market.index_prices` | Benchmark & sector prices | (index_id, trade_date), o/h/l/close |
| `fund.disclosures` | Filing versions | disclosure_id, security_id, period_end, announced_at, type, url, version |
| `fund.facts` | PIT line items | fact_id, disclosure_id, line_item, value, unit, basis, period_start, period_end, period_type |
| `text.items` (B) | Announcements/news | item_id, published_at, source, category, title, url, language, security tags |
| `text.labels` (B) | Gold set | item_id, annotator, polarity, event_type, materiality, note |
| `evidence.items` | Evidence ledger | evidence_id, security_id, as_of_date, family, direction, title, value, unit, source_ref, computed_at |
| `model.registry` | Models | model_id, family, version, config_hash, data_snapshot_hash, trained_at, status |
| `model.predictions` | Outputs | model_id, security_id, as_of_date, horizon_days, target, prob, lo, hi, featureset_version |
| `model.calibrators` | Per-fold calibrator | fold_id, model_id, method, params |
| `eval.folds` | Fold definition | fold_id, train_start, train_end, test_start, test_end, purge_h, embargo_e |
| `eval.metrics` | Results | fold_id, model_id, horizon, slice (all/regime), metric, value, n |
| `evidence.bull_bear` | Provisional summary | security_id, as_of_date, family, for_count, against_count, neutral_count, label="provisional" |

(Those marked B are created before beta; at P the NLP columns exist only as schema placeholders.)

### 4.3 Indexes and volumes

- `market.prices_daily`: PK `(security_id, trade_date, series)`; index on `(trade_date)`; yearly
  partitions (B or when rows exceed ~5 M).
- `model.predictions`: index `(security_id, as_of_date)`.
- `evidence.items`: index `(security_id, as_of_date, family)`.
- Expected size at P: prices for Nifty 500 × ~20 years ≈ 3 M rows (< 1 GB); predictions small;
  features in Parquet a few hundred MB. Full NSE later: ~15 M price rows, 2–5 GB.

### 4.4 Point-in-time fundamentals view (illustration, not implementation)

For a date t, per company and line item: take the row with the greatest `announced_at <= t`
(breaking ties by version). This is the only acceptable way to read `fund.facts` in a backtest.

---

## 5. API contract (prototype, read-only, `/v1`)

The full field-level contract is `04-api-contract.md`. This section lists the endpoints and the
four UI/backend mismatches resolved with the UI/UX agent.

**Mismatch resolutions (frozen):**

| # | UI spec said | Backend says | Resolution for the prototype |
|---|---|---|---|
| A | Bull/Bear score as weighted share, −100 to +100 | Grouped evidence counts, no validated weights | **Counts only. No numeric score.** UI shows for/against/neutral counts per family and the item lists, labelled "evidence summary (provisional)" |
| B | Evidence row shows a score, bar length, model weight, 30-day trend | No validated weighting formula | **No score, no model weight, no bar length from score.** Show direction, family, plain reason, source, as-of. A factual 30-day count change may be added later; it is optional |
| C | Four forecast numbers shown separately | Fields not yet defined | **Contract defines each field, its calculation and absence reason:** `probability`, `interval`, `uncertainty`, `historical_reliability` (`04-api-contract.md` §6). No "confidence" scalar |
| D | Sectors module; Developments | Not in the endpoint list | **Sectors = view from `/v1/market/sectors` + `/v1/market/sectors/{sector_id}` (small, P). Developments = view from `/v1/market/developments` and `/v1/stocks/{symbol}/evidence?family=news`; at P the feed returns `status: "not_available_in_prototype"` and the UI shows its empty state** |

Every response includes a `meta` block: `as_of`, `generated_at`, `data_status`
(fresh/stale/partial/unavailable), `sessions_missing`, `sources`, `model_versions`, `disclaimer`.
No endpoint returns "buy", "sell", "hold", "target price" or "recommendation".

| Endpoint | Returns | Notes |
|---|---|---|
| `GET /v1/health` | Service and DB status | For the local run and monitoring |
| `GET /v1/status/data` | Per dataset: last date, lag in sessions, open issues | Drives stale-data banners |
| `GET /v1/market/overview` | Nifty 500 regime (label + rule components), breadth, sector table | Ex-ante regime rule from Stage 2 §10.3 |
| `GET /v1/stocks/{symbol}/summary` | Latest price, key state, evidence counts by family | First screen |
| `GET /v1/stocks/{symbol}/technical` | Indicator values by family with period labels | State, not signal |
| `GET /v1/stocks/{symbol}/fundamentals` | Ratios with sector-relative percentile, own-history percentile, filing dates | Pilot set only at P |
| `GET /v1/stocks/{symbol}/evidence` | Dated evidence items with provenance | Core list |
| `GET /v1/stocks/{symbol}/bull-bear` | For/against/neutral items grouped by family; invalidation conditions; "provisional" label | No numeric score yet (Stage 2 §12.6) |
| `GET /v1/stocks/{symbol}/forecast` | Calibrated probability (5/21/63d), conformal interval, regime reliability slice, model_id | Five concepts kept separate |
| `GET /v1/stocks/{symbol}/risk` | Vol, drawdown, VaR/CVaR, Sharpe/Sortino, beta, conflict flag | — |
| `GET /v1/stocks/{symbol}/explain` | Top SHAP contributors by family + template lines | No LLM at P |
| `GET /v1/models` | Registry + latest Track A/Track B results | Model Observatory |
| `GET /v1/models/{id}/performance` | Per-fold, per-regime metrics, calibration curve data | Honest reporting |

**Contract ownership:** this is the backend proposal. The UI/UX agent should confirm field needs
before the API is frozen. Changes after freezing need a version bump.

---

## 6. Security and reliability

**Prototype (P):**
- Runs on one computer, bound to 127.0.0.1. No accounts, no personal data.
- Secrets in a local `.env` file, never committed.
- Ingestion validation gates: row count vs previous session, duplicate keys, price/volume sanity,
  negative or zero prices, factor test (adjusted pre-ex close vs ex-date close within 15%).
- Job failure = explicit failed status; API shows stale data with the last real timestamp.
- Weekly `pg_dump` backup; restore tested once before beta prep.
- Only permissive open-source dependencies (MIT/Apache/BSD), recorded in a licence list.

**Public beta (B), only after legal clearance:**
- HTTPS, domain, small cloud VM; firewall allows only 80/443.
- If accounts exist: hashed passwords (Argon2/bcrypt), session expiry, minimal stored data,
  privacy note. No PAN, no broker credentials, no financial data of users.
- Rate limits on the API; CORS allowlist for the frontend origin.
- Least-privilege DB user for the API (read-only role); batch uses a separate role.
- Daily backups with one tested restore; uptime check; error log review.
- Stale-data banner mandatory on every screen that shows a price or forecast.
- Audit trail: which model version produced each stored prediction; disclaimer on every page.
- **Legal gates (all must pass before public beta):** written SEBI/legal opinion on stock-level
  output; NSE/BSE terms for displaying prices; licence check of every model and data file; no
  banned recommendation words in UI text.
- Not needed at B: penetration test, SOC2-style controls, 24×7 on-call. Revisit only for a paid
  product (F).

---

## 7. Development roadmap (prototype first)

Assumption: one developer, part-time study load. Calendar ~15–19 weeks including the 1-week
contract milestone (14–18 weeks was the earlier estimate). Each phase has an exit gate; if a gate
fails, fix it before moving on.

| Phase | Time | Deliverable | Exit gate |
|---|---|---|---|
| P0a Contract + design review | 1 wk | API contract agreed with UI/UX agent (`04-api-contract.md`); every screen mapped to an endpoint and its empty/loading/stale state | Both sides confirm; no screen depends on a field not in the contract |
| P0 Foundations | 2 wk | Repo layout; Postgres schema; ingestion of bhavcopy, master, CA, index for Nifty 500 (point-in-time membership); adjustment engine + validation tests on the Bajaj Finance and Nestlé events | Any stock's adjusted history rebuilds from raw; factor test passes; data-quality report clean |
| P1 Features, labels, pilot fundamentals | 2–3 wk | Indicator families, redundancy stats, returns/vol/volume/relative features; labels (5/21/63d); PIT fundamentals for a 10–15 company cross-sector Nifty 50 sample (expand to 50 after validation); Piotroski-style baseline | Leakage checklist passes; feature manifest with hash; fundamentals trace to filing dates |
| P2 Harness + model ladder | 3 wk | Fold builder (purge/embargo), B0–B6, calibration, conformal intervals, per-regime metrics, Track A and Track B reports | A full rerun reproduces the same numbers; Track A result stated honestly |
| P3 Risk + evidence + Bull/Bear | 2 wk | Risk metrics; evidence items with provenance; grouped Bull/Bear summary; invalidation rules | 100% of evidence has source + timestamp; no banned words; score marked provisional |
| P4 API + integration | 2 wk | FastAPI `/v1` endpoints; data status; empty/partial states; frontend wired to it | App runs locally end to end for Nifty 500 |
| P5 NLP gold set + explainability | 2–3 wk | 500–1,000 English announcement headlines labelled; one permissive-licence model + lexicon baseline; SHAP + templates | Agreement and macro-F1 reported; no FinBERT weights in the product path |
| P6 Hardening + docs | 1–2 wk | Tests, reproducibility pack (hashes, seeds, config), evaluation report, README | Definition of done (§9) complete |

**Public beta prep (separate, after review and legal clearance):**
legal opinion → NSE/BSE display terms → hosting + HTTPS + backups → auth (if needed) →
automated announcements → drift monitors + monitoring → sentiment model on the gold set →
security checklist. Time: 3–5 weeks plus waiting time for external reviews.

**Future backlog (F):** licensed news provider, LSTM/TFT experiments, Hindi/Hinglish NLP,
intraday data, alerts, saved server-side watchlists, LLM report rewrite under grounding rules,
portfolio personalisation (legal first), TimescaleDB/Redis/MLflow only if a measured need appears.

---

## 8. Cost estimate (INR; ranges are estimates, verify with vendors before spending)

**Prototype (P):**
- Data: **₹0** (NSE public files, free, local/educational use).
- Software: **₹0** (Python, PostgreSQL, scikit-learn, XGBoost, LightGBM, SHAP, FastAPI — all
  MIT/Apache/BSD).
- Compute: own laptop (16 GB RAM is enough with the batch design in Stage 2 §14).
- Main cost: developer time.

**Public beta (B) — monthly estimates, to be quoted:**
- Domain: ~₹800–1,200 per year.
- Small cloud VM (2 vCPU, 8 GB RAM, ~100 GB SSD): ~₹1,200–3,500 per month (estimate).
- Managed PostgreSQL (small) or Postgres on the same VM: ~₹0–4,000 per month (estimate).
- Backups + object storage: ~₹200–500 per month.
- TLS: free (Let's Encrypt). Uptime/error monitoring: free tier.
- **Running total: roughly ₹3,000–8,000 per month** plus domain (estimate).
- **Unknown, must be quoted:** legal review (one-time); NSE/BSE display licence (could be
  significant and is a launch gate); licensed news API (deferred).

**Future (F) — only when a need is measured:**
- GPU rental for deep learning experiments: ~₹50–150 per hour (estimate).
- Paid market data: $19.99–$99 per month (verified plan prices from Stage 1).
- Larger storage/VM: modest.

**Cost rule:** no paid service before the legal gate passes; no paid data while the free NSE
bhavcopy covers the need.

---

## 9. Prototype definition of done

1. Nifty 500 daily history from NSE bhavcopy, raw stored, adjusted, validated; factor tests pass.
2. Point-in-time fundamentals for the pilot sample (10–15 Nifty 50 companies across sectors,
expandable to 50), each number linked to a filing and date.
3. Walk-forward harness with purge/embargo and regime split; baselines B0–B2c plus LR/RF/XGB/LGBM;
   calibration and conformal intervals; Track A and Track B reported separately.
4. Risk metrics and conflict flag.
5. Evidence items with provenance; grouped Bull/Bear summary with invalidation conditions and a
   "provisional" label; no banned words.
6. API and UI run locally for Nifty 500; every screen shows `as_of` and data status.
7. English gold set labelled; one permissive-licence sentiment model benchmarked.
8. SHAP + templates for explanations; no LLM-written claims.
9. Reproducible rerun; tests for adjustment, leakage guard and ingestion; licence list complete.
10. Honest evaluation report: base rates, sample sizes, costs, per-regime results.

---

## 10. Main risks and mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| NSE file formats or URLs change | Ingestion stops | Versioned parsers; manifest; "stale" status not fake data |
| Corporate action factor error | All history wrong for one stock | Factor validation test; manual review list for large gaps |
| Leakage in features or fundamentals | Fake performance | Leakage checklist tests; point-in-time views only |
| Scope creep to all 10 proposed modules | Never finishes | Fixed P list; F backlog; 5-area navigation cut (Stage 1 §6) |
| Legal block on public output | No public beta | Prototype local; no banned words; evidence-only design; legal review early |
| Model licence problem (e.g. FinBERT) | Rework | Licence-checked list; permissive models only |
| Single developer time | Delay | Small universe (Nifty 500); pilot fundamentals; weekly exit gates |
| Overstating accuracy | Trust loss | Two-track evaluation; no accuracy promises; show base rate and sample size |
| Data staleness in the UI | Wrong decisions | Mandatory `as_of` and data-status fields in every API response |

---

## 11. Decision summary

**Build now (P):** ingestion and adjustment for Nifty 500 + Nifty 500 index and NSE sector
indices; Postgres; features, labels, walk-forward harness; B0–B6; calibration and conformal
intervals; risk engine; evidence ledger and provisional Bull/Bear summary; SHAP + templates;
FastAPI; pilot point-in-time fundamentals; a hand-labelled English announcement gold set.

**Build before public beta (B):** legal clearance; NSE/BSE display terms; hosting, HTTPS,
backups, monitoring, rate limits; announcement ingestion automation; sentiment model on the gold
set; drift monitoring; security checklist.

**Leave for later (F):** LLM-written reports, Hindi/Hinglish NLP, LSTM/TFT, intraday data and
VWAP, licensed news provider, alerts, server-side accounts, portfolio personalisation, Redis,
TimescaleDB, MLflow, Kubernetes.

**Frozen after review:**
1. Prototype universe: Nifty 500, point-in-time membership.
2. Pilot fundamentals: Nifty 50 goal; start with a 10–15 company cross-sector sample; expand
after pipeline validation.
3. Watchlist and chart/horizon preferences: browser-local storage. No accounts.
4. Timeline: 15–19 weeks planning estimate with exit gates. No gate is skipped to save time.
5. Cost: prototype ₹0; beta hosting estimate only; no spending or public launch before legal and
licensing costs are known.
6. API contract: required milestone P0a before any code. Mismatches A–D resolved in
`04-api-contract.md`.

**Next step:** the UI/UX agent confirms the contract questions in `04-api-contract.md` §12.
After that, the full prototype design review runs, then Phase P0 (ingestion and corporate-action
validation) starts. Stage 2 and Stage 3 are frozen.
