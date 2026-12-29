# Bear vs Bull — Research Stage 2: Quantitative Methodology Research

Status: Stage 2 of 3 — revised and frozen after review. Research only. No code. No final model selected. No UI/UX files touched.
Date: 2026-12-29
Parent: `01-discovery-and-data.md`
Revisions in this version: corporate-action mathematics corrected with worked examples; predictive
and strategy evaluation split; point-in-time accounting rule fixed; transaction costs rechecked
against official NSE circulars; baseline and purge/embargo rules clarified; Bull/Bear weighting
marked provisional; compute estimate recomputed with a measured benchmark; five product decisions
frozen (§1.5).

## Scope and reading guide

This stage answers "how should each part of the analysis be done, and why". It does not pick a
final model. It does not promise any accuracy number.

**Four labels, kept separate throughout:**

- **Verified** — seen on a primary source (regulator, exchange, vendor page, peer-reviewed paper,
  library licence file).
- **Recommended** — engineering or research choice, with its reasoning stated.
- **Tentative** — plausible, not yet tested by us.
- **Unresolved** — needs more evidence, a legal opinion, or an experiment before a decision.

**Source types:** `[P]` = primary (official document, paper, licence, vendor page). `[S]` =
secondary (third-party summary, blog, or roundup). Secondary claims are never labelled Verified
unless we saw the primary text. A list is at the end.

Every methodology has a short card:

> **Purpose** · **Advantages** · **Limitations** · **Compute** · **Relevance to Bear vs Bull**

---

## 1. Status summary

### 1.1 Verified research (from primary sources in this stage)

| Fact | Source |
|---|---|
| STT on equity delivery: 0.1% on buy and 0.1% on sell, unchanged from 1 Apr 2026 | NSE circular 02/2026 [P1], NSE levies page [P2] |
| SEBI turnover fee: ₹10 per crore (0.0001%) on both sides | NSE levies page [P2] |
| SEBI RA Regulations cover method-agnostic research services; technical analysis not exempt; sector/index demand-supply analysis carved out | SEBI FAQ + Master Circular [P3][P4] |
| Research report definition covers written/electronic communication with opinion on securities that provides basis for an investment decision | SEBI RA Regs 2014 amended Oct 2026 [P5] |
| NSE bhavcopy PREVCLOSE is not corporate-action adjusted; bhavcopy carries an ex-date flag field | NSE data PDF [P6] |
| Bajaj Finance, ex-date 16 Jun 2025: 4:1 bonus plus ₹2→₹1 split gives adjustment factor 10; raw pre-ex close ₹9,331 → adjusted ₹933.10 (price ÷ 10, volume × 10) | NSE Clearing circular [P41], BSE notice [P42] |
| NSE cash market transaction charge ₹306.99 + IPFT ₹0.01 = ₹307 per crore, each side, from 1 Mar 2026 | NSE circular NSE/FA/73061 read directly [P40] |
| ProsusAI FinBERT weights: CC BY-NC-SA 4.0 (non-commercial, share-alike) | HF model card [P7] |
| IndicBERT: MIT. MuRIL-base: Apache-2.0. Several financial sentiment models: MIT or Apache-2.0 (listed §5.2) | Licence files/cards [P8][P9][P10] |
| XGBoost: Apache-2.0. LightGBM: MIT. SHAP: MIT. DiCE: MIT. MAPIE: BSD-3-Clause | Licence files [P11][P12][P13][P14][P15] |
| Technical trading rules (6,406 rules, 41 markets) lose once costs and out-of-sample tests apply; best rules do not persist | Peer-reviewed study [P16] |
| 93 technical indicators: none beat buy-and-hold on Sharpe after robustness checks | Peer-reviewed study [P17] |
| Technical indicators: severe multicollinearity (VIF > 5 for 35 of 39 indicators tested, in one study) | Peer-reviewed study [P18] |
| Large Chinese A-share study (1,707 stocks, 3.36 M samples): OHLC alone performs best; indicator groups add no systematic increment | Working paper [P19] |
| Modern neural nets are often miscalibrated; temperature/Platt scaling is an effective fix | ICML 2017 [P20] |
| Concept drift: distribution tests (KS, PSI, JS, Wasserstein) are standard monitoring tools; performance monitoring alone is not a good drift proxy in one study | Vendor docs [P21]; peer-reviewed [P22] |
| Indian entity-aware financial headline datasets exist (12,417 ET headlines, 2011–2015; SEntFiN 10,753 headlines) | IIMA paper + JAIST paper [P23][P24] |
| IndicFinNLP datasets (Hindi, Bengali, Telugu financial tasks) are CC BY-NC-SA 4.0 (non-commercial) | LREC 2024 paper [P25] |
| Tetlock (2007): media pessimism predicts short-term downward pressure and later reversion; returns feed back into news | Journal of Finance [P26] |
| Piotroski F-score: 9 binary fundamental signals; international evidence of return prediction in value stocks 2000–2018 | Paper + journal [P27][P28] |

### 1.2 Engineering recommendations (to review)

1. Indicator families and a measured redundancy filter before modelling (§3).
2. Point-in-time fundamentals, sector-relative percentiles, Piotroski-style baseline (§4).
3. NLP: FinBERT as benchmark only; prefer MIT/Apache models; hand-labelled Indian sample first (§5).
4. Model ladder: statistical baselines → Logistic Regression → RF → XGBoost/LightGBM. Deep
   learning only behind a gate (§6).
5. Fixed target set: cost-aware binary direction at 5/21/63 days, volatility, regime (§7).
6. Calibration on a validation window in every fold; conformal intervals for uncertainty (§8).
7. Drift monitoring with feature PSI/KS and rolling calibration error; retrain trigger (§9).
8. Walk-forward with purge and embargo; full leakage checklist; costs + slippage; regime breakdown
   (§10).
9. Risk: vol, drawdown, VaR/CVaR, Sharpe/Sortino, correlation, conflict flag (§11).
10. XAI: provenance + SHAP by family + templates + DiCE; LLM rewrites wording only (§12).

### 1.3 Tentative findings

- Liquidity floor and universe size (about 2,000–3,000 liquid names) is a working guess.
- Conformal interval coverage in finance series may slip if the calibration window is not
  exchangeable with the test window; must be measured, not assumed.
- Piotroski F-score has not been tested on Indian data by us.
- Sentiment-price divergence may not carry exploitable information; we will treat it as a
  question the product asks, not a feature it claims.
- A round-trip cost of about 0.22% in statutory charges plus spread (see §10.4) is our planning
  figure; slippage is unknown for each stock.

### 1.4 Unresolved questions (need more research or a decision from you)

1. Which index/benchmark is right for "bear vs bull" comparison: Nifty 50, Nifty 500, or sector
   index? (Recommended default: Nifty 500 as market, sector index for peer context.)
2. Do we have legal clearance to show stock-level bull/bear output publicly? (§2.4)
3. BSE data terms; NSE research-data policy application steps.
4. Which licensed news source do we use after exchange filings? Publisher terms unknown.
5. Is raw bhavcopy volume (shares) comparable across a split without extra work? (It is not;
   volume must also be adjusted by the same factors.)
6. Which exact drift thresholds trigger a retrain? Settle after first walk-forward runs.
7. Is Hindi/Hinglish text in scope for v1? (Recommended: English first.)
8. Which sector taxonomy? (Recommended: NSE/Nifty industry classification; exact mapping to check.)

### 1.5 Product decisions frozen with this review

| Decision | Value | Effect on this document |
|---|---|---|
| Broad-market benchmark | **Nifty 500** | B2 baseline (§6.1); market regime and relative strength use Nifty 500 |
| Sector comparison | **Relevant NSE sector indices** | Sector-relative percentiles (§4.2) and abnormal return (§5.5) use the NSE sector index |
| NLP language for V1 | **English only** | Hindi/Hinglish deferred; the design keeps a `language` field and one model slot per language, so multilingual support stays possible |
| Public stock-level Bull/Bear output | **Subject to legal review** | Prototype stays local; no public beta until cleared |
| News source | **Exchange announcements first; licensed news provider deferred** | Ingest order (§5.4); gold set built from permitted headlines only |

---

## 2. Data and compliance inputs (short; details in Stage 1)

### 2.1 Price data is not model-ready as downloaded

- **Verified:** bhavcopy's previous close is not adjusted for corporate actions; the file carries
  an ex-date flag field (e.g. XD). Splits, bonuses, rights, demergers change the price scale.
  [P6]
- **Recommended (corrected mathematics):** define the **share multiplier M** = shares after the
action ÷ shares before the action. Then, for every bar **before** the ex-date:
  - **Adjusted price = raw price ÷ M** (prices go down as share count goes up)
  - **Adjusted volume = raw volume × M**
  - Turnover (rupee value) does not change.
  Bars from the ex-date onward are left unchanged. For several actions with one ex-date, multiply
their M values: M_total = M1 × M2.
  - **Bonus A:B** (A new for every B held): share count × (A+B)/B. A 4:1 bonus → M = 5.
  - **Split / sub-division, face value F_old → F_new:** M = F_old / F_new. ₹10 → ₹1 → M = 10.
  - **Cash dividend D:** no change in share count (M = 1). Price-only adjustment: price before ex-date
    minus D (total-return view); volume is not adjusted. Dividends are a convention: state it.
- **Worked example 1 — bonus plus split (Bajaj Finance, ex-date 16 Jun 2025):** bonus 4:1 (M = 5)
  and face value ₹2 → ₹1 (M = 2), so M_total = 10. NSE Clearing's circular states the adjustment
  factor as 10. Raw close 13 Jun 2025 = ₹9,331 → adjusted close = ₹9,331 ÷ 10 = **₹933.10**. Raw
  close on 16 Jun 2025 ≈ ₹937.9 (unchanged by the action). Real move = 937.9 / 933.10 − 1 ≈
  **+0.5%**, not −90%. Raw volume on 13 Jun should be multiplied by 10 so it is comparable with
  16 Jun volume. [P41][P42]
- **Worked example 2 — split (Nestlé India, ex-date 5 Jan 2024):** 1 share of ₹10 split into 10
  shares of ₹1 → M = 10. Pre-ex price ≈ ₹27,150 → adjusted ≈ ₹2,715. Ex-date price ≈ ₹2,660, so the
  real move is about −2%, not −90%. Volume before the ex-date is multiplied by 10. [P43]
- **Validation rule (Recommended):** for each event, compare the adjusted last close before the
  ex-date with the raw first close on the ex-date. If the gap is large (e.g. > 15%), the factor
  is probably wrong or missing → raise a data-quality alert. Check every split and bonus event
  with this test before use.
- **Why it matters here:** an unadjusted series makes a 1:10 split look like a −90% crash. Every
  ATR, Bollinger band, return and label breaks. This is the single most common data error.
- **Limits:** rights issues need the subscription price; demergers need a value split; dividends
  are a convention. Record the method. Never mix raw and adjusted series in one feature.
- **Compute:** low. One pass over events per symbol.

### 2.2 Free access is not a redistribution licence

Short table (full detail in Stage 1):

| Use | Status |
|---|---|
| Local personal or student research on NSE public files | Recommended; research policy exists [P29] |
| Public website showing prices | Not allowed without NSE terms |
| Commercial product | Needs NSE/BSE licence; paid vendor personal plans forbid showing data to users |

### 2.3 SEBI: the substantive test

- **Verified:** SEBI's position is method-agnostic. Technical analysis is not exempt. Only
  technical analysis of sector or index demand-supply is carved out. [P3][P4]
- **Verified:** "research report" includes any written or electronic communication with an opinion
  on securities that provides a basis for an investment decision. [P5]
- **Recommended position:** renaming buy/sell to "bull case / bear case / evidence score" does
  **not** by itself remove the product from scope. Product rules: no buy/sell/hold, no target, no
  stop loss, no model portfolio, no personalised advice, no fees, visible disclaimer.
- **Unresolved:** whether a daily directional score on a named stock is a research analysis. Needs
  a lawyer. The list of questions is in Stage 1 §1.3 and §13 below.

---

## 3. Technical indicators: redundancy and incremental value

### 3.1 What the research says (Verified)

- **Rule profitability:** a 2023 study tested 6,406 rules in 23 developed and 18 emerging markets
  (including emerging market indices) up to 66 years. In-sample winners exist (more in emerging
  markets), but out-of-sample performance was not persistent, the effect fell over time, and it
  was very sensitive to moderate transaction costs. [P16]
- **Single-indicator predictiveness:** across 93 market indicators, only a handful survived
  sub-sample robustness, and none beat buy-and-hold on Sharpe or Jensen's alpha after risk and
  cost adjustments. [P17]
- **Multicollinearity is real:** in one study of 39 technical indicators, 35 had VIF above 5 and
  the condition number was huge. [P18]
- **Incremental value is small once raw price data is present:** a 2026 study on 1,707 Chinese
  A-share stocks (3.36 M stock-window samples, four model families) found OHLC-only inputs
  generally performed best, and adding technical-indicator groups did not systematically improve
  returns, Sharpe or alpha. The paper explicitly says this does **not** prove indicators are
  generally redundant. [P19] **Tentative** for NSE; we must measure it ourselves.
- **Positive nuance:** one distribution-forecast study found indicators gave little directional
  gain but made the **return distribution better calibrated**. [P18] That matches our product
  use: indicators as context and uncertainty inputs, not as a money signal.

### 3.2 Indicator inventory and families (Recommended)

| Family | Indicators | What they add beyond raw returns | Information overlap |
|---|---|---|---|
| Trend | SMA 20/50/200, EMA 12/26, MACD, ADX | Smoothed path, trend strength | MACD is a difference of two EMAs; SMA/EMA crossovers are functions of the same series |
| Momentum / oscillator | RSI(14), ROC(10), stochastic %K/%D, Williams %R | Bounded recent strength | All are functions of recent up/down closes; highly correlated with each other |
| Volatility / range | ATR(14), Bollinger width, realised vol(20) | Range and dispersion | Bollinger width is essentially rolling std; ATR and rolling vol overlap |
| Volume | Volume ratio (vs 20d median), OBV, delivery % | Participation | OBV is cumulative signed volume; correlated with momentum |
| Position | Distance to 52-week high/low, support/resistance | Where price sits in its range | Partly a long-window return |
| Relative | Stock return minus index return (1/5/21/63d) | Relative strength | A return difference; correlated with raw momentum |
| Not used on daily data | VWAP | — | It is an intraday average; on daily bhavcopy it is just another price average. Drop. |

### 3.3 Purpose: how we test redundancy and incremental value (Recommended)

This is the part the brief asks for. Indicators are **not** chosen by popularity. Each enters only
after it passes these steps on our data.

1. **Construction audit.** Write down the formula and inputs of each indicator. Mark which are
   pure functions of others (e.g. MACD = EMA12 − EMA26; Bollinger bands = SMA20 ± 2·std20). Those
   are known duplicates; keep only the parent or the child, not both.
2. **Correlation and VIF on a training window only.** Spearman correlation matrix; drop one of any
   pair with |ρ| ≥ 0.9 (threshold is a setting). Compute VIF for the remaining set.
3. **Family-level ablation (the incremental-value test).** Same folds, same labels, same model:
   - M0: no indicator features (raw returns + volatility + volume only)
   - M1: + one feature from each family
   - M2: + full family set
   - M3: + all indicators
   Report out-of-sample Brier, log loss, PR-AUC and top-decile spread for each. **A family stays
   only if it helps M1 or M2 over M0 by more than fold-to-fold noise.**
4. **Permutation importance and SHAP by family** to check whether a family that "helps" is really
   adding new information or just the same feature in disguise.
5. **Pre-register the set.** After the test, record the chosen set as final for the first build. No
   re-selecting after seeing the test results.

**Leakage rules:** indicators use data up to and including day t only. Swing highs/lows require a
confirmation lag of k bars. Parameters (14, 20, 50, 200, 2) are conventions fixed in advance, not
tuned on the test window.

**Methodology card — technical indicators**
- *Purpose:* describe the current technical state of a stock in human terms and as candidate model
  features.
- *Advantages:* cheap, explainable, stable to compute, widely understood by users.
- *Limitations:* derived from the same OHLCV inputs; weak standalone predictive evidence after
  costs; multicollinear; convention parameters are not magic numbers.
- *Compute:* very low (a few seconds per thousand symbols in vectorised pandas).
- *Relevance:* the evidence panel of Bull vs Bear; the "technical evidence" bullets. Copy must say
  "state", not "signal".

---

## 4. Fundamental analysis methodology

### 4.1 Ratio set by purpose (Recommended)

| Purpose | Ratios | Horizon of relevance |
|---|---|---|
| Growth | Revenue YoY, PAT/EPS YoY, 3-yr CAGR | Medium–long |
| Profitability | Operating margin, ROE, ROCE | Medium–long |
| Balance sheet | Net debt/EBITDA, D/E, interest coverage, current ratio | Risk-stability |
| Cash quality | CFO/EBITDA, CFO/PAT, accruals ratio, FCF | Warning signals |
| Valuation | P/E, P/B, EV/EBITDA, earnings yield | Medium–long |
| Consistency | 5–10 yr revenue/margin volatility | Quality of evidence |

### 4.2 Sector-specific handling (Recommended)

The same ratio is not comparable across sectors. The product must never rank a bank against an IT
firm on the same axis.

| Sector | Metrics that matter | Metrics to avoid or flag | Why |
|---|---|---|---|
| Banks | P/B, ROE, net interest margin, gross/net NPA, capital adequacy, credit cost | ROCE, EV/EBITDA, gross margin | Debt and deposits are the raw material; EBITDA is not defined meaningfully |
| NBFCs | AUM growth, spread, cost-to-income, GNPA, ALM, D/E | EV/EBITDA | Similar; funding structure dominates |
| IT services | USD revenue growth, EBIT margin, deal wins, attrition, cash conversion | Debt ratios (usually tiny) | Asset-light, currency-driven |
| FMCG | Volume growth vs price growth, margins, distribution reach | EV/EBITDA vs banks (no peer set) | Volume is the real growth signal |
| Cyclicals (metals, cement, autos) | P/B and EV/EBITDA on mid-cycle earnings, capacity use, leverage | Trailing P/E alone | Peak earnings make P/E look low at the top of a cycle |
| Real estate | Pre-sales, collections, net debt, inventory | P/E on lumpy earnings | Revenue recognition is lumpy |
| PSU / utilities | Regulated returns, asset base, dividend, receivables | Price momentum alone | Regulated cash flows |
| Pharma | US vs India growth, R&D, regulatory filings | Single-quarter margins | Regulation and product mix dominate |

**Recommended rule:** each fundamental ratio is shown as (a) percentile within sector peers, and
(b) percentile within its own 5-year history. A ratio is "good" only in context.

### 4.3 Point-in-time discipline (Recommended, non-negotiable)

1. Every number enters the database with the **filing/announcement date**, not the period end.
2. Consolidated statements preferred; never mix consolidated and standalone.
3. **Point-in-time accounting (corrected):** at any historical date t, use the **latest value that
   was publicly available as of t** — that is, the most recent disclosure with an announcement
   date on or before t — even if a later filing restates it. Store every version with its own
   announcement date (period end, announced date, value, version). Backtests reconstruct the
   "as known at t" value by taking the latest version with announced date ≤ t. A restated number
   must not be used before its restatement was published, and the old number must not be kept
   after the restatement was published.
4. Missing is missing (banks have no ROCE). Never impute silently; mark "not applicable".
5. TTM is built from reported quarters; do not interpolate.
6. Peer percentiles use only peers whose data was filed by time t.

### 4.4 Fundamental score baseline

- **Verified:** Piotroski's F-score uses nine binary accounting signals from three groups
  (profitability, leverage/liquidity, operating efficiency). [P27]
- **Verified:** a 2020 international study (2000–2018) found the F-score remained a predictor of
  later returns and profitability in international markets. [P28]
- **Tentative** for India; the original study is on US value stocks. Must be tested with Indian
  point-in-time data, sector controls and costs before it appears as an "evidence item".
- **Recommended:** start with a transparent, modifiable F-score-style checklist as the first
  "fundamental evidence" engine. It is explainable and gives a baseline any ML model must beat.

**Methodology card — fundamental scoring**
- *Purpose:* judge business quality, financial strength and valuation with numbers that trace to a
  filing.
- *Advantages:* real information not in prices; explains long-horizon thesis; auditable.
- *Limitations:* lagging (quarterly); slow to collect; sector-dependent; restatement and
  classification traps; few independent observations for long horizons.
- *Compute:* low once ingested; the cost is data collection and validation, not CPU.
- *Relevance:* bull/bear evidence on medium and long horizons; risk flags (leverage, cash
  conversion); valuation context.

---

## 5. Financial NLP: models, Indian languages, licences

### 5.1 FinBERT: suitable or not?

- **Verified:** `ProsusAI/finbert` weights are CC BY-NC-SA 4.0: **non-commercial**, share-alike.
  Trained with Financial PhraseBank (CC BY-NC-SA 3.0) and Reuters TRC2. The code is Apache-2.0, but
  that does not cover the weights. [P7]
- **Verified:** `yiyanghkust/finbert-tone` shows **no licence** on its model page. We cannot
  assume the repository's Apache-2.0 code licence covers the weights.
- **Recommended conclusion:** FinBERT is a **research benchmark only**. Do not build on it for a
  product path. Also note: FinBERT is English, trained on analyst-report sentences, not on Indian
  exchange filings. Its accuracy on our domain is unmeasured.

### 5.2 Licence-checked alternatives (Verified from model cards/licence files)

| Model | Base | Language | Licence | Note |
|---|---|---|---|---|
| arsentev-ai/finbert-alternative-financial-sentiment | DeBERTa-v3-xsmall | English | MIT [P10] | Independent benchmark numbers are the author's; re-test |
| iPwnds/finsentiment-distilbert | DistilBERT | English | Apache-2.0 | Small, CPU friendly |
| empiriolabsai/finance-sentiment | — | 15 languages incl. Hindi | Apache-2.0 | Check Hindi quality ourselves |
| permissive-models multilingual financial sentiment base/small | mmBERT | 8 languages | Apache-2.0 | New, low usage — treat as tentative |
| google/muril-base-cased | BERT | 17 Indian languages + transliterations | Apache-2.0 [P9] | Needs fine-tuning for financial task |
| ai4bharat/indic-bert | ALBERT | 12 Indian languages | MIT [P8] | Small; good general Indic baseline |
| ProsusAI/finbert | BERT | English | CC BY-NC-SA 4.0 [P7] | Benchmark only |
| yiyanghkust/finbert-tone | BERT | English | Unspecified | Do not use without author permission |

**Caution (Recommended):** a permissive model licence is necessary but not sufficient. We must
also check the training data licences and measure accuracy on Indian headlines ourselves.

### 5.3 Indian financial resources (Verified existence; quality to test)

| Resource | What it gives | Licence / note |
|---|---|---|
| IIM-A "Buy, Sell or Hold" dataset | 12,417 Economic Times headlines (2011–2015), entity-level sentiment, >1,000 Indian entities and >5,000 alias phrases | Academic dataset; terms to check [P23] |
| SEntFiN 1.0 | 10,753 headlines with entity-sentiment annotation (multi-entity conflicts included) | Public dataset [P24] |
| IndicFinNLP (LREC 2024) | 9 datasets in Hindi, Bengali, Telugu: exaggerated numerals, sustainability, ESG themes | **CC BY-NC-SA 4.0 (non-commercial)** [P25] |
| LIC IPO tweet corpus (2025) | Multilingual, code-mixed (English, Hindi, Telugu, etc.) IPO tweets with sentiment | Research corpus [P30] |
| IndicGLUE IndicSentiment benchmark | General (non-financial) Indic sentiment; MuRIL best of tested models (72.4 avg accuracy vs XLM-R 69.7, mBERT 54.7) | Primary benchmark paper [P31] |
| FLAME dataset | 145,637 headlines, 10 languages incl. Hindi, "local investor perspective" labels | Community dataset; licence and quality to check [P32] |
| kdave Indian Financial News | 26,000 Indian-market rows, labels produced by an LLM plug-in | **Weak labels**; not ground truth. Do not use as evaluation set [P33] |

**Important gap (Unresolved):** there is no large, licence-clean, recent, hand-labelled **Indian
financial news** sentiment dataset that we have verified. The best path is to build our own small
gold set (about 500–1,000 headlines) from permitted sources, with two annotators and reported
agreement.

### 5.4 Pipeline (Recommended)

1. **Source order:** exchange announcements first (company-specific, timestamped, high
   materiality). Store headline + link + timestamp. Full text only if terms allow.
2. **Company matching:** entity dictionary from the security master + alias list (old names, brand
   names, group firms). Entity-aware, not article-level: one article can be good for one company
   and bad for another. [P23][P24]
3. **Event classification:** fixed taxonomy mapped to filing categories (results, dividend/bonus/
   split, board meeting, order win, capex, management change, regulatory action, rating action,
   buyback, fund raise, legal). Start with the filing category as a rule; add a text classifier
   only after the gold set exists.
4. **Sentiment:** per headline, per company. Store model ID + version + score.
5. **Materiality:** event type weight × surprise (only if an estimate exists) × size × freshness.
   A rating note is not an earnings miss.
6. **Indian languages:** English first. Hindi/Hinglish next, using MuRIL or IndicBERT after
   fine-tuning on a labelled sample. Code-mixed text is the hardest class; do not report
   performance without a code-mixed test set.

**Methodology card — sentiment classification**
- *Purpose:* turn text into a dated, company-specific, typed evidence item.
- *Advantages:* captures information not in prices; event types give structure; cheap at daily
  volume.
- *Limitations:* headline ambiguity; domain shift from US analyst sentences to Indian filings;
  label scarcity; licence constraints; news can be a reaction to price (feedback), not a cause.
- *Compute:* CPU inference for a small transformer is milliseconds per headline; fine-tuning a
  small model fits a free GPU notebook. Two strong models for benchmarking are not needed; one
  small model plus one baseline (lexicon) is enough.
- *Relevance:* the "AI news" evidence items; divergence question; event timeline.

### 5.5 Sentiment-price divergence: a question, not a claim

- **Verified context:** Tetlock (2007) found high media pessimism predicted short-term downward
  pressure followed by reversion, and that low returns led to high pessimism. [P26] So sentiment
  can follow price.
- **Recommended definition:** for a typed event at time t, compare news polarity with the
  event-day abnormal return (stock minus sector index). Divergence = opposite signs, or a strong
  signal with no price move.
- **Recommended output:** show the divergence and a short list of candidate explanations, each
  with data (e.g. "price already up 25% in 60 days", "sector fell 1.8% that day"). Never state a
  cause that is not evidenced.
- **Evaluation (Tentative):** event study — average abnormal return and hit rate around each
  event type; compare divergence days vs non-divergence days over the next 5/21 days, with sample
  size and confidence intervals. If no difference appears, report that.

**Methodology card — divergence analysis**
- *Purpose:* catch cases where the news says one thing and the market does another, and explain
  the tension instead of hiding it.
- *Advantages:* genuinely useful to users; shows reasoning, not a verdict.
- *Limitations:* needs accurate entity + event + polarity + abnormal return; small samples;
  causality is not identifiable.
- *Compute:* low (a join of two tables).
- *Relevance:* signature Bull vs Bear "conflicting evidence" panel; also a risk flag.

---

## 6. Baselines and ML model comparison

### 6.1 The ladder (Recommended)

| Step | Model | Why it is here |
|---|---|---|
| B0 | Class-prior model: predicts the training-window base rate for every row; no features | The Brier and log-loss bar every model must beat |
| B1 | Random walk: zero return (last price) for return tasks; yesterday's sign for direction | The classical finance null hypothesis |
| B1b | Historical mean: predicts the training-window average return | Second trivial return baseline |
| B2 | Nifty 500 buy-and-hold (product decision) | Market benchmark for regime and strategy comparisons |
| B2b | Equal-weight liquid universe | The "average stock" benchmark; separates stock selection from market drift |
| B2c | 12-1 momentum: long the top momentum decile, equal weight | Standard simple strategy; the "can a naive rule do this?" check |
| B3 | Logistic Regression (L2, standardised) | Linear, naturally well-behaved probabilities |
| B4 | Random Forest (defaults then modest tuning) | Nonlinear, interaction-aware, robust |
| B5 | XGBoost | Regularised boosting, strong on tabular data |
| B6 | LightGBM | Faster sibling of B5; check it is not just speed |
| B7 | LSTM | Only behind the gate (§6.3) |
| B8 | Temporal Fusion Transformer | Only behind the gate |

**Licences (Verified):** XGBoost Apache-2.0 [P11]; LightGBM MIT [P12]; scikit-learn, PyTorch are
permissive open source.

### 6.2 Fair-comparison protocol (Recommended)

- Same folds, features, labels, horizon, cost model, universe, and random seeds (multiple seeds
  for stochastic models).
- Hyper-parameters chosen **inside the training window only** (small fixed grid or nested
  validation). No tuning on the test window.
- Score on: log loss, Brier, PR-AUC, ROC-AUC, calibration, top-decile spread, and strategy
  metrics net of costs. Accuracy is reported with the base rate beside it.
- Report per-fold and per-regime results, not one pooled number.
- Run the same calibration method on every model, or show raw and calibrated side by side.
- A model is compared to the ladder **before** any feature is added for it.

**Methodology cards — model classes**

**Logistic Regression**
- *Purpose:* linear, interpretable probability baseline.
- *Advantages:* fast, stable, few assumptions to overfit, coefficients readable, good calibration.
- *Limitations:* no interactions or nonlinearity unless engineered; needs careful scaling and
  missing-value handling; collinear features split coefficients.
- *Compute:* seconds on the whole panel.
- *Relevance:* the transparency baseline; explains which features push the probability.

**Random Forest**
- *Purpose:* non-linear benchmark with interactions, low tuning.
- *Advantages:* robust to scaling and outliers; handles mixed features; feature importance by
  permutation; hard to overfit badly with defaults.
- *Limitations:* less accurate than boosting on tabular data; probabilities need calibration
  (leaf vote fractions are often coarse); large model size; extrapolates poorly (does not predict
  unseen levels).
- *Compute:* minutes on 10+ million rows, multi-core CPU.
- *Relevance:* simple strong model for the first forecasting model.

**XGBoost**
- *Purpose:* regularised gradient-boosted trees.
- *Advantages:* strong tabular accuracy; built-in regularisation, early stopping, missing-value
  handling; TreeSHAP works well.
- *Limitations:* many hyper-parameters; overfits if labels are noisy and features are many; needs
  calibration; less stable feature attribution under correlated features.
- *Compute:* minutes per fold on CPU; GPU optional and not needed.
- *Relevance:* candidate forecasting model; explainability via TreeSHAP.

**LightGBM**
- *Purpose:* fast gradient boosting; test whether it matches XGBoost.
- *Advantages:* very fast on large panels; low memory; leaf-wise growth.
- *Limitations:* small-data overfitting with leaf-wise growth; same calibration need; similar
  results to XGBoost are common.
- *Compute:* fastest of the boosting family on CPU.
- *Relevance:* practical choice on large universes; keep only if it adds speed or accuracy over XGB.

**LSTM / TFT — deep learning gate**
- *Purpose:* test whether sequence memory or attention adds value beyond tree models.
- *Advantages:* can model long dependencies and multi-horizon paths; TFT has variable-selection
  and attention weights for interpretability. [P34]
- *Limitations:* data-hungry; single-stock histories (~3,000 rows) are too small; sensitive to
  seeds and window length; costly to tune; leakage easy (normalisation, look-ahead windows);
  explanations weaker than TreeSHAP for tabular data.
- *Gate (all must pass):* GBDT has plateaued; dense panel (hundreds of stocks × thousands of
  days); clear out-of-sample gain over GBDT on the same folds, bigger than fold noise, net of
  costs; calibrated; reproducible.
- *Compute:* GPU needed for serious experiments; CPU too slow. Defer.
- *Relevance:* possible later research chapter (LSTM for market-level volatility; TFT for
  multi-horizon), not a v1 pillar.

---

## 7. Prediction targets and forecast horizons

### 7.1 Target definitions (Recommended; fix before any run)

| Target | Definition | Horizon | Role |
|---|---|---|---|
| Cost-aware direction | P(forward return > round-trip cost threshold) | 5, 21, 63 trading days | Main probability output |
| Big move | P(|forward return| > k × ATR%) | 5, 21 days | Risk/opportunity flag |
| Volatility | Forecast realised vol or ATR | 5, 21 days | Risk engine and uncertainty |
| Regime | P(risk-off / choppy / trend) | 1–21 days | Market Pulse |
| Anomaly | Unusual volume or volatility | 1 day | Detection |
| Return distribution | Median and quantiles of forward return | 5, 21, 63 days | Report with interval only |

**Recommended details:**
- Compute forward returns on adjusted close. For direction, subtract the round-trip cost
  assumption from the forward return before the >0 test, or use a cost-based threshold.
- Horizons in trading days; convert to weeks/months only in the UI.
- Label overlap at horizon h creates leakage near fold boundaries → purge and embargo (§10).
- Long horizon capped at 63 days for v1: 10–15 years of daily data gives too few independent
  252-day windows. **Tentative.**
- Do not use raw price change as "expected return". Report the median/quantile and the interval.

### 7.2 Five separate outputs (Recommended)

| Output | What it is | Example |
|---|---|---|
| Probability of positive return | Calibrated classifier probability | P = 0.56 |
| Expected return | Model of return size, or median/binned | not a point promise |
| Forecast uncertainty | Conformal interval or quantile band | 21d: [−6%, +9%] |
| Classification confidence | Distance from 0.5 and interval width | low/medium/high |
| Historical reliability | Out-of-sample hit rate + calibration for this regime | "Precision fell in high-vol" |

Never merge these into one number. Never call the probability "confidence".

---

## 8. Probability calibration and uncertainty

### 8.1 Calibration

- **Verified:** modern neural networks are often miscalibrated; temperature scaling (a one-param
  Platt scaling variant) is simple and effective post-hoc. [P20] Platt scaling and isotonic are
  the two standard methods in scikit-learn's calibration module. [P35]
- **Verified caveat:** Brier score decomposes into reliability, resolution and uncertainty. A
  lower Brier alone does not prove better calibration. [P35]
- **Recommended procedure:**
  1. Fit the model on the training window.
  2. Fit the calibrator on a separate validation window (not train, not test).
  3. Platt/sigmoid for small folds; isotonic only with large folds.
  4. Re-fit in every walk-forward step.
  5. Report Brier, log loss, reliability curve with bin counts, ECE as secondary.
  6. Show historical reliability for the current regime next to the prediction.
- **Why:** the product says "56% of similar setups went up". That sentence is only honest if the
  probabilities are calibrated out of sample.

**Methodology card — calibration**
- *Purpose:* make model probabilities mean what they say.
- *Advantages:* cheap; improves honesty and comparability; reveals overconfidence.
- *Limitations:* needs held-out data; can make scores worse if the validation window is
  unrepresentative; does not add information; reliability curves need enough samples per bin.
- *Compute:* negligible.
- *Relevance:* every probability shown in Forecast Lab and Bull vs Bear.

### 8.2 Uncertainty beyond probabilities

- **Conformal prediction (MAPIE, BSD-3-Clause [P15]):** gives prediction intervals/sets with a
  coverage guarantee under exchangeability. Report empirical coverage on test windows.
- **Quantile regression / quantile GBM** for return and volatility intervals.
- **Bootstrap ensemble** (optional) for parameter uncertainty.
- **Warning (Recommended):** financial series are not exchangeable across regime shifts, so
  conformal coverage can degrade out of sample. Check per regime; do not claim coverage you have
  not measured.

**Methodology card — conformal intervals**
- *Purpose:* an honest range around a forecast.
- *Advantages:* distribution-free, checkable coverage, easy to explain ("90% of such intervals
  held").
- *Limitations:* exchangeability assumption; wider intervals in volatile regimes; depends on the
  calibration window; not a probability of direction.
- *Compute:* low.
- *Relevance:* "forecast uncertainty" and "confidence" on screen.

---

## 9. Model drift and monitoring (new)

- **Verified (vendor docs + papers):** common drift tests are two-sample KS, PSI, Jensen-Shannon,
  Wasserstein and chi-square, comparing production inputs to training or recent data; drift can
  be measured on features, predictions, or (when labels arrive) performance. [P21]
- **Verified (peer-reviewed):** one medical-imaging study found monitoring model performance alone
  is not a good proxy for detecting data drift, and that drift-detection sensitivity depends on
  sample size and the feature. [P22] Do not rely on a single check.
- **Recommended monitoring set (to be built later, MVP = monthly report):**
  1. **Data completeness:** missing sessions, late files, stale timestamps.
  2. **Feature drift:** PSI / KS for each model feature (monthly vs training window). Alert at a
     pre-set threshold; investigate, do not auto-retrain.
  3. **Prediction drift:** distribution of probability outputs vs reference.
  4. **Calibration drift:** rolling Brier and reliability over the last k predictions as labels
     arrive.
  5. **Performance drift:** rolling PR-AUC and hit rate vs walk-forward baseline, per regime.
  6. **Label/definition drift:** index constituents, sector map, symbol changes.
  7. **Retrain policy:** scheduled walk-forward retrain, plus a manual check when two or more
     monitors breach.
- **Why it matters:** a model trained on a low-volatility regime will be wrong in a crash. The
  product should show "model's recent accuracy is degrading" rather than hide it.

**Methodology card — drift monitoring**
- *Purpose:* know when the model's world has changed.
- *Advantages:* protects trust; cheap; gives a data-backed "model health" panel.
- *Limitations:* unlabelled drift is not the same as accuracy loss; thresholds are empirical;
  regime change and data bug look similar.
- *Compute:* low (daily/monthly statistics over a few hundred features).
- *Relevance:* Model Observatory; the "historical reliability" field in every forecast.

---

## 10. Backtesting and walk-forward validation

### 10.1 Validation protocol (Recommended)

```
|-- train (expanding or 4-yr rolling) --|-- purge h --|-- embargo e --|== test (6–12 mo) ==|
                                                                   roll forward, repeat
```

- **Walk-forward** is the primary protocol: train on the past only, test on the next unseen block.
- **Purge** h bars before the test block (h = label horizon), because labels built before the test
  block reach into it. **Embargo** e bars after the test block to cut serial-correlation leakage.
  [P36][P37]
- **Combinatorial purged CV (CPCV)** optional second check: many train/test combinations give a
  distribution of out-of-sample Sharpe and support Deflated Sharpe / PBO. It may train on future
  groups, so it is **not** a substitute for walk-forward. [P38][P39]
- Minimum history: 10 years → around 10–20 folds. Report every fold.

**How purge and embargo apply in chronological walk-forward (clarified):**
For a fold with test block [a, b] (b = last test day) and label horizon h:
1. **No test row is ever in training.** Training uses only rows before a.
2. **Purge at the train/test boundary:** a training row dated t uses a label over [t, t+h]. If
   t + h ≥ a, that label shares prices with the test block. So the last h bars before a are removed
   from training. This is the purge; it applies in every fold, expanding or rolling.
3. **Embargo:** returns are serially correlated and features have long lookbacks (e.g. a 200-day
   average). So the first e bars after b are kept out of the next training set. With contiguous
   test blocks the next fold starts at b + 1, and its purge gap of h bars already drops those
   bars; the embargo adds protection only when e > h. Use one gap = max(h, e) after each test
   block. Do not count purge and embargo as additive.
4. **CPCV** holds out non-adjacent groups and may train on later data. It needs purge and embargo
   on **both** sides of every test group. It is an overfitting check, not a walk-forward result.

### 10.2 Leakage, survivorship and bias checklist

| Problem | Control |
|---|---|
| Look-ahead | Features only from data available at t; no centred windows; no full-sample scaling |
| Label overlap | Purge (horizon) + embargo |
| Fundamentals before filing | Point-in-time by announcement date |
| News before publication | Publication timestamp in IST → UTC; use first publish time |
| Survivorship bias | Point-in-time universe from daily bhavcopy; keep delisted/suspended names; symbol change map |
| Corporate actions | Adjusted prices and volumes from official events; one layout only |
| Today's index membership | Point-in-time constituents or liquidity filter |
| Hyper-parameter tuning on test | Tune inside train/validation |
| Multiple testing / data snooping | Pre-register feature sets; report number of trials; Deflated Sharpe / PBO |
| Cost-free backtest | Costs, taxes, slippage on every trade |
| Dropped samples | Report coverage of the final sample vs the raw universe |

### 10.3 Regime-specific evaluation (Recommended)

- Define regime **ex-ante** (using data up to t only): simple rule first — index trend (above/below
  200-day average), realised volatility percentile, breadth (share of stocks above 50-day
  average). A full-sample HMM fit in evaluation leaks; avoid.
- Report every metric by regime with day counts and base rates.
- Accept that a model may fail in one regime. Show it.

### 10.4 Transaction costs and slippage (Recommended; rechecked against official schedules)

Costs are kept in three separate groups. Do not mix a verified rate with an assumed one.

**Group A — verified official charges (delivery equity, NSE, from primary documents):**

| Charge | Rate | Side | Effective | Source |
|---|---|---|---|---|
| STT | 0.1% of value | Buy and sell | 1 Apr 2026 (unchanged) | NSE circular NSE/FATAX/73524 [P1] |
| NSE transaction charge + IPFT | ₹306.99 + ₹0.01 = ₹307 per crore (0.00307%) | Both | 1 Mar 2026 | NSE circular NSE/FA/73061, read directly [P40] |
| SEBI turnover fee | ₹10 per crore (0.0001%) | Both | current | NSE levies page [P2] |

**Group A2 — official rate, seen only via secondary sources (confirm before use):**

| Charge | Rate | Side | Notes |
|---|---|---|---|
| Stamp duty | 0.015% | Buy only | Indian Stamp Act as amended (Finance Act 2019), collected by clearing corporation [S1] |
| BSE transaction charge | ₹375 per crore (0.00375%) | Both | Applies only if BSE trades are modelled [S3] |
| GST | 18% on brokerage + exchange charge + SEBI fee (not on STT or stamp duty) | Both | [S1] |

**Group B — broker-dependent (not fixed rates):**
- Brokerage: ₹0–₹20 per order at discount brokers; percentage at full-service brokers.
- DP charge: flat amount per scrip per sell day; varies by broker/depository.
- Rounding: STT is rounded to the nearest rupee on the contract note.

**Group C — assumed slippage (not verified, must be tested):**
- Assumed round-trip slippage: 5–10 bps for liquid large caps; higher for mid/small caps and
  high-turnover strategies. Run sensitivity at 0, 10 and 25 bps on the strategy track only
  (§10.5). Replace the assumption with measured spread/impact when data allows.

**Round-trip arithmetic with verified charges only (excludes Group B and C):**
STT 0.200% + stamp 0.015% + NSE charge 0.00614% (₹307 × 2 per crore) + SEBI fee 0.0002% +
GST on (0.00614% + 0.0002%) ≈ 0.0011% → **≈ 0.222% of trade value**. Before brokerage, DP charge
and slippage. This is the number used in the cost-aware label threshold (§7.1).

**Recommended model:**
- Keep a dated cost table in the repo; apply the rates that were in force on the trade date.
- Cost-aware classification threshold = verified charges + assumed slippage, with slippage varied.
- Report strategy results gross and net. A result that only works gross is reported as failing.
- (Unresolved: DP charge by broker; BSE charge official text not yet read.)

### 10.5 Acceptance criteria — predictive model and trading strategy are separate (Recommended)

A good forecast can fail as a strategy (turnover, costs, timing). A profitable-looking strategy can
rest on a weak model. So evaluation has **two separate tracks**, fixed before the test run.

**Track A — predictive model quality.** Decides whether a forecast may be shown at all.
1. **Beats the base rate (B0)** on Brier and log loss in every out-of-sample fold. (Random walk B1 and historical mean B1b are reported alongside.)
2. **Calibrated:** reliability curve inside sampling bands; ECE under a stated tolerance;
   conformal coverage near nominal.
3. **Robust:** no single fold or regime drives the result; per-regime table shown.
4. **No leakage audit failures.**
5. **Reproducible:** fixed seeds, pinned data snapshot with hash, committed config.
6. **Explainable:** top features stable across folds; SHAP works.
7. **Provenance complete** for every feature.

**Track B — strategy quality.** Reported in Model Observatory / Backtesting, never used to reject a
forecast model that passed Track A.
1. Paper strategy from the model's own signals (entry rule, holding period = horizon, equal weight,
   no look-ahead), net of Group A + Group C costs.
2. Compared with Nifty 500 buy-and-hold (B2), equal-weight liquid universe (B2b) and 12-1 momentum (B2c).
3. Metrics: Sharpe, Sortino, MaxDD, CAGR, win rate, profit factor, turnover, Deflated Sharpe / PBO when many trials.
4. Outcomes: (a) beats benchmarks net of costs → report; (b) does not → report "no economic edge
   found after costs" and the forecast is shown as context/risk information only. Both are valid,
   publishable results.

**Rule:** v1 does not offer a trading strategy. Track B exists to check whether the evidence has
economic value, and the result is shown honestly.

**What we will not do:** set a target accuracy like "70%". Daily direction is close to a coin
toss. A calibrated "base rate 53%, model adds 3 points on high-confidence days" is the honest
shape of a good result.

---

## 11. Risk methodology

| Metric | Purpose | Limit |
|---|---|---|
| Historical volatility (annualised) | Overall risk level | Backward-looking |
| Realised vol (20d) | Current conditions | Noisy on short windows |
| Max drawdown | Worst peak-to-trough loss | Depends on sample; one number hides path |
| VaR 95/99 (historical simulation) | Loss threshold on worst days | Not a worst case; ignores beyond sample |
| CVaR (expected shortfall) | Average loss beyond VaR | Needs enough tail observations |
| Sharpe ratio | Return per unit of total risk | Assumes normality; unstable on short samples |
| Sortino ratio | Return per unit of downside risk | Needs a target return definition |
| Beta / correlation to index | Systematic and concentration risk | Correlations rise in crashes |
| Concentration (HHI) / turnover | Watchlist/portfolio structure | Only meaningful for a set |

**Conflict flag (Recommended):** raise a separate banner when evidence is strongly bullish **and**
risk is in the top decile (volatility, CVaR, or drawdown vs own history and peers). Do not merge
it into the score. The brief asks for situations where bullish evidence exists but risk is very
high — this is that situation, visible.

**Methodology card — risk metrics**
- *Purpose:* quantify what can go wrong, separately from direction.
- *Advantages:* simple, standard, explainable; VaR/CVaR are industry standard.
- *Limitations:* historical estimates miss regime change; need enough data; not a guarantee.
- *Compute:* low (vectorised rolling statistics).
- *Relevance:* Risk Centre; conflict flags; Forecast Lab intervals.

---

## 12. Explainable AI

1. **Provenance (mandatory).** Every fact carries source, URL, as-of time, fetch time and
   transformation. A number with no provenance is a bug.
2. **SHAP (MIT [P13])** for feature attribution: TreeSHAP per prediction, global summary, and
   contributions **aggregated by evidence family** to avoid saying "RSI and stochastic both drive
   this" when they are one signal. SHAP explains the model, not the market; correlated features
   split credit.
3. **Templates** for plain-language statements: "RSI(14) = 72, above its 70 convention". Numbers
   only from data.
4. **Counterfactuals — DiCE (MIT [P14]):** "what would flip this call?" with realistic
   constraints. A counterfactual is not a forecast.
5. **Calibration and reliability panels** for the model behind the evidence.
6. **Bull/Bear evidence weights — PROVISIONAL.** The working idea is weight = reliability ×
   freshness × materiality, summed per evidence family (to avoid double-counting correlated
   indicators). This formula is **not validated** and must not be shown as a numeric score yet.
   It must first be tested for: (a) whether reliability and materiality can be estimated without
   circularity; (b) whether freshness weights improve out-of-sample usefulness; (c) whether
   family aggregation removes double-counting (check weight sensitivity to correlated indicators).
   Until then, show the evidence items grouped by family with for/against counts, and label it
   "evidence summary (provisional)". The score is never called a probability.
7. **LLM grounding (hard rule):** the LLM never computes a number, a cause, or an event. Pipeline:
   structured evidence object (IDs) → deterministic template → optional LLM wording rewrite →
   automatic check that every number and claim maps to an evidence ID. On failure, show the
   template. Log model ID and prompt version.

**Methodology card — XAI stack**
- *Purpose:* make every conclusion traceable and challengeable.
- *Advantages:* SHAP is mature and licence-clean; templates cannot hallucinate; provenance
  enables audit.
- *Limitations:* attribution ≠ causation; correlated features split credit; counterfactuals can
  be unrealistic; explanations add developer work.
- *Compute:* TreeSHAP is fast; DiCE is moderate; templates are free.
- *Relevance:* the core promise of the product — "why bullish, and why that could be wrong".

---

## 13. Evaluation metrics

| Layer | Metrics | Note |
|---|---|---|
| Classification | Accuracy, precision, recall, F1, ROC-AUC, PR-AUC, confusion matrix | Always beside the base rate |
| Probability | Brier, log loss, reliability curve, ECE (secondary), conformal coverage | Primary proof |
| Ranking | Information coefficient (Spearman), top-decile spread | Stock ranking use |
| Strategy (paper) | Sharpe, Sortino, MaxDD, CAGR, win rate, profit factor, turnover, net of costs | Include deflated Sharpe/PBO if many trials |
| Stability | Per-fold spread, per-regime table, drift monitors | Honesty about failure modes |
| Explanation sanity | Feature-family share stability; provenance completeness | Quality gate |

Rule: no headline accuracy without base rate, sample size, period and cost assumption.

---

## 14. Data and compute requirements

| Item | Requirement | Class |
|---|---|---|
| Prices | 10+ yrs daily bhavcopy for a liquidity-filtered universe of ~2,000–3,000 names | Recommended |
| Index and sectors | Nifty 500, sector indices, point-in-time constituents | Recommended |
| Master | ISIN/symbol map, symbol changes, delistings | Recommended |
| Corporate actions | Official NSE events; BSE to check | Recommended |
| Fundamentals | Point-in-time from filings; start with one sector to prove the pipeline | Recommended |
| News | Exchange announcements first; gold set of 500–1,000 hand-labelled headlines | Recommended |
| Macro (optional) | RBI DBIE (browser export; no API) | Tentative |
| ML compute | Batch per fold, liquidity universe 500–1,500 names, float32 features: fits 16 GB RAM; CPU fine (LR/RF/XGB/LGBM). Not a single 15 M × 150 dense matrix | Tentative (arithmetic verified; real benchmark after feature builder) |
| NLP compute | CPU inference (English headlines); small encoder fine-tuning on a free GPU notebook | Tentative |
| Deep learning | GPU required; deferred | Tentative |
| Storage | Postgres raw ~2–5 GB; derived features as Parquet ~1–3 GB compressed | Tentative |
| Cost | ₹0 for MVP data and compute; paid feeds (EODHD $19.99/mo EOD, all-world) only if intraday is needed | Verified plan prices, Stage 1 |

**Memory arithmetic, recomputed (corrects the earlier 15 M rows × 150 features in 16 GB claim):**
- 15,000,000 rows × 150 features × 8 bytes (float64) = **18 GB** → does not fit 16 GB.
- Same, float32 (4 bytes) = **9 GB** → fits only alone; a copy or a sort goes over.
- 500 stocks × 5,000 days = 2.5 M rows × 150 × 4 bytes = **1.5 GB**.
- One 8-year training window of 500 stocks (~1 M rows × 150 × 4) = **600 MB**.
- LightGBM/XGBoost internal binned dataset (about 1 byte per value): 15 M × 150 ≈ **2.25 GB**.
- **Measured on the project computer** (4 CPU cores, Python 3.15): a plain raw float32 array of
  700,000 rows × 150 = **0.42 GB**, allocated in **0.32 s**. A full dense float64 matrix of 15 M ×
  150 was not allocated (it would not fit). pandas was not installed on that machine, so the
  DataFrame overhead (index, per-column blocks, copies — typically ×1.5–2 on top) is an estimate,
  not a measurement.
- **Recommended batch design:** never build one 15 M × 150 matrix. Filter to a liquidity universe
  (500–1,500 names); for each walk-forward fold load only the training window and only the
  needed columns; convert to float32; store features as Parquet partitioned by date; let the
  booster bin features once per fold. With this design 16 GB is enough for 500–1,000 names × 150
  features. A full ~2,500-name universe at 150 features needs ~32 GB or smaller batches.

---

## 15. Decision summary (for approval)

1. **Data of record:** NSE bhavcopy, raw stored, adjusted from official corporate-action events.
   Free for local/educational use only; redistribution needs written terms.
2. **Compliance:** renaming does not exempt us. Evidence + counters, no instructions, no fees,
   disclaimer; lawyer review before any public or paid use.
3. **Indicators:** context and explanation; measured with ablation, correlation/VIF and family
   tests before any enters a model. Drop VWAP on daily data.
4. **Fundamentals:** point-in-time, sector-relative percentiles, sector-specific metrics,
   Piotroski-style baseline.
5. **NLP:** FinBERT benchmark only. Use licence-checked MIT/Apache models. Exchange filings first.
   Build our own small Indian gold set. Divergence is a question with evidence, not a claim.
6. **ML:** baselines → LR → RF → XGBoost/LightGBM. Deep learning only behind the gate. No final
   model selected.
7. **Targets:** cost-aware direction at 5/21/63 days, volatility, regime. Five output concepts
   kept separate.
8. **Calibration/uncertainty:** calibrator on a validation window per fold; conformal intervals;
   measured coverage.
9. **Drift:** feature/prediction/calibration/performance monitors; retrain on schedule plus
   breach review.
10. **Evaluation:** walk-forward with purge/embargo; leakage checklist; real costs + slippage;
    regime breakdown; acceptance criteria on two separate tracks (forecast quality, strategy
    quality), without accuracy promises.
11. **Risk/XAI:** Vol/drawdown/VaR/CVaR/Sharpe/Sortino; conflict flag; provenance + SHAP by
    family + templates + DiCE; LLM rewrites wording only.
12. **Cost:** ₹0 MVP.

Awaiting review and approval before Stage 3 or implementation.

---

## References

`[P]` primary, `[S]` secondary.

**Data, costs, compliance**
[P1] NSE circular NSE/FATAX/73524, 31 Mar 2026 (STT rates w.e.f. 1 Apr 2026) — https://nsearchives.nseindia.com/content/circulars/FATAX73524.pdf
[P2] NSE — SEBI turnover fees, STT and other levies — https://www.nseindia.com/invest/first-time-investor-sebi-turnover-fees-stt-other-levies
[P3] SEBI FAQs for Research Analysts, Jul 2025 — https://www.sebi.gov.in/sebi_data/attachdocs/jul-2025/1753268710217.pdf
[P4] SEBI Master Circular for Research Analysts, Feb 2026 — https://www.sebi.gov.in/sebi_data/attachdocs/feb-2026/1770375507051.pdf
[P5] SEBI (Research Analysts) Regulations, 2014, amended Oct 2026 — https://www.sebi.gov.in/sebi_data/attachdocs/oct-2026/1792127227860.pdf
[P6] NSE historical data organisation (PDF) — https://nsearchives.nseindia.com/web/sites/default/files/inline-files/Data_details_CM_1.pdf
[P29] NSE data list under the Research & Analysis policy (PDF) — https://nsearchives.nseindia.com/web/sites/default/files/inline-files/Data%20list%20under%20NSE%20Data%20Sharing%20Policy%20for%20Research%20and%20Analysis_20250728.pdf
[S1] NSE charge breakdown with circular references (secondary) — https://stockmarket360.in/round-trip-charges-calculator

**Technical analysis / fundamentals**
[P16] The predictive ability of technical trading rules (2023) — https://link.springer.com/article/10.1007/s11408-023-00433-2
[P17] Technical market indicators: An overview (2014) — https://www.sciencedirect.com/science/article/pii/S2214635014000495
[P18] Are technical indicators helpful to investors in China's stock market? (2021/2022) — https://www.tandfonline.com/doi/full/10.1080/1331677X.2021.1974921
[P19] Do candlestick charts suffice? Incremental value of technical indicators (2026 preprint/journal) — https://arxiv.org/html/2611.30584 ; journal listing — https://www.sciencedirect.com/science/article/pii/S1059056026011238
[P27] Piotroski, Value Investing (2000) PDF — https://www.anderson.ucla.edu/documents/areas/prg/asam/2019/F-Score.pdf
[P28] Piotroski's FSCORE: international evidence (2020) — https://link.springer.com/article/10.1057/s41260-020-00157-2
(Prior stage also: Technical trading revisited (2012) — https://www.sciencedirect.com/science/article/pii/S0304405X1200116X)

**NLP, datasets, licences**
[P7] ProsusAI/finbert model card (CC BY-NC-SA 4.0) — https://huggingface.co/ProsusAI/finbert
[P8] ai4bharat/indic-bert (MIT) — https://huggingface.co/ai4bharat/indic-bert
[P9] google/muril-base-cased (Apache-2.0) — https://huggingface.co/google/muril-base-cased
[P10] arsentev-ai/finbert-alternative-financial-sentiment (MIT) — https://huggingface.co/arsentev-ai/finbert-alternative-financial-sentiment
[P23] IIM-A, Buy, Sell or Hold: Entity-Aware Classification of Business News (2019) — https://iima.ac.in/sites/default/files/rnpfiles/18844866432019-04-02.pdf
[P24] SEntFiN 1.0 (JASIST 2022) — https://asistdl.onlinelibrary.wiley.com/doi/10.1002/asi.24634
[P25] IndicFinNLP (LREC 2024, CC BY-NC-SA 4.0) — https://aclanthology.org/2024.lrec-main.789
[P26] Tetlock (2007) — https://onlinelibrary.wiley.com/doi/full/10.1111/j.1540-6261.2007.01232.x
[P30] Multilingual financial tweets (LIC IPO corpus, 2025) — https://www.mecs-press.org/ijieeb/ijieeb-v17-n2/IJIEEB-V17-N2-2.pdf
[P31] IndicSentiment benchmark (ACL 2023) — https://aclanthology.org/2023.acl-long.693.pdf
[P32] FLAME multilingual financial sentiment dataset (community) — https://huggingface.co/datasets/Kenpache/multilingual-financial-sentiment-v2
[P33] kdave/Indian_Financial_News (LLM-labelled; weak) — https://huggingface.co/datasets/kdave/Indian_Financial_News

**ML libraries / calibration / validation / drift / XAI**
[P11] XGBoost licence (Apache-2.0) — https://github.com/dmlc/xgboost
[P12] LightGBM licence (MIT) — https://github.com/lightgbm-org/LightGBM/blob/main/LICENSE
[P13] SHAP (MIT) — https://github.com/shap/shap
[P14] DiCE (MIT) — https://github.com/interpretml/DiCE
[P15] MAPIE (BSD-3-Clause) — https://github.com/scikit-learn-contrib/MAPIE
[P20] Guo et al. (2017) On Calibration of Modern Neural Networks — https://proceedings.mlr.press/v70/guo17a.html
[P21] Microsoft Azure ML model monitoring — drift metrics list — https://learn.microsoft.com/en-us/azure-machine-learning/concept-model-monitoring?view=azureml-api-2
[P22] Empirical data drift detection experiments (Nature Communications 2024) — https://www.nature.com/articles/s41467-024-46142-w
[P34] Lim et al. (2021) Temporal Fusion Transformers — https://arxiv.org/abs/1912.09363
[P35] scikit-learn Probability calibration — https://scikit-learn.org/stable/modules/calibration.html
[P36] Purged/embargoed cross-validation (secondary summary) — https://blog.quantinsti.com/cross-validation-embargo-purging-combinatorial/
[P37] Purged cross-validation concepts — https://python.financial/concepts/purged-cross-validation
[P38] Combinatorial purged cross-validation — https://python.financial/concepts/combinatorial-purged-cross-validation
[P40] NSE circular NSE/FA/73061, 27 Feb 2026 (transaction charges, cash ₹307/crore each side from 1 Mar 2026) — https://nsearchives.nseindia.com/content/circulars/FA73061.pdf
[P41] NSE Clearing circular (Bajaj Finance adjustment factor 10, ex-date 16 Jun 2025) — https://www.archive.nseclearing.in/content/circulars/CMPT68485.pdf
[P42] BSE notice 20250609-52 (Bajaj Finance: subdivision ₹2→₹1 and 4:1 bonus, ex-date 16 Jun 2025) — https://www.bseindia.com/markets/MarketInfo/DispNewNoticesCirculars.aspx?page=20250609-52
[P43] Nestlé India record-date announcement (1 share ₹10 into 10 shares ₹1, 5 Jan 2024) — https://www.nestle.in/media/specialannouncements/fixation-record-date-sub-division-split-equity-shares-company
[S3] BSE cash transaction charge ₹375/crore (secondary; BSE circular cited) — https://www.oquilia.com/markets-lab/true-cost-calculator
[P39] Purged CV implementation with DSR/PBO — https://github.com/eslazarev/purged-cross-validation
