# Bear vs Bull — Research Stage 1: Positioning, Users, Competitors, Data Sources, Compliance

Status: Stage 1 of 3. No code. No design decisions.
Date: 2026-12-29
Author: Buffy (backend/data/ML research track). UI/UX track is owned by the other agent.

## How to read this document

Every important claim carries a class tag:

- **Verified** — seen on a primary source (vendor, exchange, regulator, official terms).
- **Strong recommendation** — engineering or product judgement based on verified facts.
- **Tentative** — plausible, but not yet tested by us.
- **Requires further research** — we cannot decide yet.

Links are direct sources. Prices and limits change; verify again before any purchase or launch.

---

## 1. Product vision and positioning

**Positioning (Strong recommendation).** Bear vs Bull should not compete with Screener.in on financial
data display, or with TradingView on charting. Both are mature, cheap and deeply local. Our gap is
*reasoning quality*: show the bull case and the bear case side by side, weight the evidence, expose
the model's historical reliability, and say clearly what would prove each side wrong.

**One-line position:** an evidence ledger for a stock or the market, not a prediction machine.

**What makes it defensible for a student project (Strong recommendation).**
1. **Evidence-weighted Bull vs Bear engine** with for/against/counterfactual structure. Verified
   Indian tools show scores (e.g. Trendlyne DVM scores) but not a structured two-sided argument with
   invalidation conditions.
2. **Evaluation as a first-class product surface.** Publish walk-forward out-of-sample results per
   regime, and track past calls. Most retail tools hide this.
3. **Sentiment-price divergence detection.** Verified as rare in Indian retail tools we reviewed.

**What weakens the idea if we are not careful (challenge to the brief).**
- *Deep learning for direction* (LSTM, Temporal Fusion Transformer). Daily return direction is close
  to noise. Tree models on tabular features are the right first choice. A TFT is a research project
  by itself. **Strong recommendation:** keep it as a stretch experiment, not a core pillar.
- *10 navigation modules.* Ten top-level modules is too many for an MVP, and several overlap
  (Market Overview vs Market Pulse; Forecast Lab vs Backtesting; AI Research vs Bull vs Bear).
  **Strong recommendation:** see Section 6 for a 5-module MVP cut.
- *Institutional activity.* Reliable, licensed institutional flow data (FII/DII, bulk deals) exists
  free on NSE, but its predictive value at daily frequency is weak. **Tentative:** show it as
  context, not as a model input, until we prove value.
- *"AI-generated research reports" written by an LLM.* The brief itself says the LLM must only
  restate validated outputs. **Strong recommendation:** treat LLM text as a template filler over
  structured evidence objects, with citations. This is a report writer, not an analyst.
- *Sentiment-price divergence as a headline feature.* It is attractive, but we must first show that
  the classifier is accurate on Indian financial headlines. **Tentative.**

---

## 2. Target users and use cases

**Primary user (Strong recommendation): the self-directed Indian retail investor** who already uses
Screener.in or Tickertape and now wants a second opinion with visible reasoning. They are not a
trader on a terminal.

**Secondary user: the student/researcher** who wants a reproducible, explainable ML pipeline.

**Deliberately out of scope for v1:** intraday traders, options traders, HNIs needing advice,
portfolio managers. Each needs real-time licensed data or regulated advice.

| User goal | Job to be done | Module | Data needed |
|---|---|---|---|
| "Is the market healthy today?" | Read regime and breadth in under 30 s | Market Overview | Index OHLCV, advances/declines, sector index data |
| "Should I look closer at this stock?" | Screen for unusual volume/volatility | Market Pulse | Volume, delivery %, price history |
| "Tell me both sides of TCS" | Bull case, bear case, what would flip it | Bull vs Bear | Technical + fundamental + news evidence |
| "How risky is this?" | Volatility, drawdown, VaR/CVaR | Risk Centre | Daily prices |
| "Do these models even work?" | Out-of-sample history, calibration | Model Observatory | Stored predictions, evaluation runs |
| "Watch my stocks" | Evidence-based alerts | Watchlist | All of the above |

**Anti-persona (Strong recommendation):** anyone who wants a buy/sell price target. We must not
give one (see Section 5 on SEBI).

---

## 3. Competitive product analysis

Verified pricing comes from vendor pages. Items from third-party roundups are marked as such.

| Product | What it is strongest at | Free tier | Cheapest paid | Gap we can fill |
|---|---|---|---|---|
| **Screener.in** | 10–12 yr Indian fundamentals, custom query screens, filings/concalls links | Yes, about 12 yr annual data, 2 screen alerts, 10 AI summaries/month | ₹4,999/yr (Premium) | No bull/bear debate, no model evaluation, no risk analytics [1] |
| **Tickertape** | Screener + portfolio + "Market Mood Index" | Yes | ₹399/mo, ₹899/3 mo, ₹2,999/yr (Pro) | Scores and forecasts are opaque about method [2] |
| **Trendlyne** | DVM scores, alerts, screeners, results tracker | Yes | GuruQ ₹390/mo or ₹1,890/yr (vendor comparison page, not verified on vendor site) | No explainable competing theses [3] |
| **TradingView** | Charts, indicators, global data | Basic: 1 chart/tab, 2 indicators, 3 alerts | ~₹645–995/mo Essential (secondary sources) | Not fundamentals-first, no evidence weighting |
| **Tijori Finance** | Sector/business-driver research, timelines | Yes | Not stated on public page | No ML evaluation layer |
| **Chartink** | Technical scans | Yes | Paid plans | Scans only, no reasoning |
| **Bloomberg / Refinitiv / Koyfin** | Institutional depth | None / limited | High | Reference for quality and density only |
| **General LLM "stock analysis" chat tools** | Fluent prose | Varies | Varies | They invent reasons; we anchor to computed evidence |

**Conclusion (Strong recommendation).** The space is crowded on *data display* and empty on
*transparent two-sided reasoning with published out-of-sample accuracy*. That is the only lane that
is honest and still differentiating. Verified gaps in Indian retail tools: no visible
walk-forward evaluation of their scores, no structured "what would invalidate this" section, no
cross-check between news sentiment and price reaction.

---

## 4. Data-source comparison

This is the most important section for feasibility. Every source below has a licence. A free API is
not a free licence to redistribute.

### 4.1 Price and market data

| Source | What it gives | Cost / limits | India coverage | Licence / commercial use | Class |
|---|---|---|---|---|---|
| **Yahoo Finance via yfinance** | Daily/intraday OHLCV, some fundamentals appended with `.NS`/`.BO` | Free, no key; **limits are not published**; HTTP 429 throttling on bulk tickers is reported | Daily prices yes; fundamentals for Indian firms are patchy (4–5 yr) | **No.** Yahoo ToS §2(d): no automated collection without written permission; §2(e): no commercial reuse. yfinance README: "personal use only", "not affiliated with Yahoo". Redistribution forbidden | Verified [4][5][6] |
| **NSE Bhavcopy (official)** | Daily OHLCV for every listed security, whole exchange per file. Format changed 8 Jul 2024 to "CM-UDiFF Common Bhavcopy" | Free download from nseindia.com/all-reports and archives; one request per trading day | Full NSE history (old format back to 1990s/2010s) | Free for personal/educational use; **commercial redistribution needs NSE Data licence**; >2 GB baskets are chargeable under the Research & Analysis data-sharing policy | Verified [7][8][9] |
| **NSE Data & Analytics (paid)** | Real-time, EOD, corporate data | On request; corporate announcements e.g. reported ~₹5 lakh/yr by third party | Full | Licensed; required for a commercial product | Verified that it exists [10]; prices **need research** |
| **BSE** | Bhavcopy and corporate announcements | Free download | Full BSE | Terms not yet checked | **Requires further research** |
| **Alpha Vantage** | Daily/intraday prices, fundamentals, technical indicators, news sentiment | Free key: **25 requests/day**; premium $49.99–$249.99/mo (75–1,200 req/min). Adjusted daily and full history are premium | Global tickers listed, but Indian depth unverified | Free licence is personal, non-commercial | Verified [11][12] |
| **EODHD** | EOD, intraday, fundamentals, news, 60+ exchanges | Free 20 calls/day; $19.99 EOD, $29.99 EOD+intraday, $59.99 fundamentals, $99.99 all-in (monthly) | All-world plans include NSE/BSE tickers | **Personal plans forbid redistribution/display.** Commercial internal-use plan listed at $399/mo (secondary source) | Verified plans [13]; licence via secondary source [14] |
| **Financial Modeling Prep** | Prices, statements, ratios | Free 250 calls/day; Starter $29 ($19 annual), Premium $69 ($49), Ultimate $139 ($99) | **NSE only in the Ultimate tier** | Display to your own users requires an Enterprise quote (secondary) | Verified tiers via [15]; India tier via secondary [16] |
| **Indian broker APIs** (Zerodha Kite, Angel One SmartAPI, Upstox, Dhan) | Intraday + historical candles, quote | Free with a funded account (varies) | NSE/BSE full | Personal trading use; redistribution restricted | **Requires further research**; noted in secondary source [17] |

### 4.2 Fundamentals and corporate information

| Source | What it gives | Cost | Class |
|---|---|---|---|
| **NSE/BSE announcements and results** | Official filings, board outcomes, results calendars | Free to view | Verified that these exist [18]; automated access terms **need research** |
| **Screener.in** | 10+ yrs annual financials, concalls, announcements | Free / ₹4,999/yr | Verified [1] |
| **Company annual reports / investor-relations pages** | Primary truth | Free | Verified practice |
| **yfinance fundamentals** | 4–5 yr summary | Free, personal use | Verified limits [5] |
| **EODHD / FMP fundamentals** | Standardised statements | Paid | Verified plans; Indian data quality **needs testing** |

**Strong recommendation on fundamentals:** take financial statements from primary filings (annual
reports, official results) and store the source URL and filing date next to each number. Every
fundamental ratio must trace to a filing. This is the "no fabricated data" rule made concrete.

### 4.3 Macro data

| Source | What it gives | Access | Landmine | Class |
|---|---|---|---|---|
| **FRED (St. Louis Fed)** | US macro, rates, some India series | Free API key | Terms updated 2024: **prohibits using FRED content to train ML/AI models**, storing/caching, and redistribution for commercial use. Non-commercial and educational use only | Verified [19][20] |
| **RBI DBIE (data.rbi.org.in)** | Indian rates, credit, FX, money supply; history from 1990s | Free, no API key, browser export to Excel/CSV; it is a JavaScript portal, so scraping is fragile. Attribution to RBI required | No bulk API | Verified [21][22] |
| **MOSPI / SEBI publications** | Inflation, IIP, market statistics | Free | Not yet checked | **Requires further research** |

**Important finding (Verified):** FRED's 2024 terms forbid using its data to train or develop machine
learning systems, and forbid caching. Do **not** make FRED a model feature source. Use RBI DBIE for
Indian macro features; use FRED at most as a displayed reference with a live link, or drop it.

### 4.4 News

| Source | What it gives | Free tier | Notes | Class |
|---|---|---|---|---|
| **Exchange announcements (NSE/BSE)** | Company-specific, high-materiality, timestamped | Free to view | Best signal-to-noise for "company information vs market commentary". Needs a terms check for automation | **Strong recommendation** as primary news source [18] |
| **Moneycontrol / Economic Times / Business Standard / Mint** | Indian coverage | Web free | RSS feeds exist; **commercial reuse of text needs permission** | **Requires further research** on RSS/API terms |
| **GDELT** | Global news index, free, 15-min updates | Free, open | Headline/link/publisher only. Good for event detection; weak on body text | **Requires further research** |
| **Marketaux** | News + per-entity sentiment | 100 req/day, 3 articles/request | Vendor sentiment, not ours | Verified [23] |
| **Alpha Vantage NEWS_SENTIMENT** | Article + ticker-level sentiment | Tagged premium in docs | GDELT-sourced | Verified [11] |
| **Currents API / NewsAPI-type** | General news | 250 req/day (Currents, vendor claim) | Not finance-specific | Secondary [24] |

**Strong recommendation on news:** news headlines and links are safer to store and process than full
article bodies. Store the headline + link + timestamp + publisher. Full text only where terms allow.
This also keeps the corpus small enough to hand-label for evaluation.

### 4.5 Data-quality rules derived from the sources (Strong recommendation)

1. Store `source`, `fetched_at`, `as_of` (exchange timestamp) and `delay_minutes` for every row.
2. Use exchange bhavcopy as the price source of record. Never silently replace NSE with Yahoo.
3. Corporate actions: use the adjusted-price convention only if the adjustment method is documented
   and consistent between backtest and live.
4. Survivorship bias: NSE bhavcopy includes delisted and suspended names on the days they traded.
   Store the security master history; do not filter by "currently listed".
5. Look-ahead: fundamentals enter the database keyed by **filing/announcement date**, not the period
   end date. News enters by publication timestamp.
6. Time zone: store UTC, compute sessions in Asia/Kolkata; NSE and BSE share a calendar, but US
   macro releases do not.
7. Missing data: fail loud. A page shows "data missing for 3 sessions" — never a forward-filled
   price without a flag.

---

## 5. Regulatory and compliance (India) — a hard constraint, not a footnote

**Verified from SEBI materials:**

- SEBI (Research Analysts) Regulations, 2014 (amended up to Oct 2026) define a research analyst
  around: preparing/publishing a research report, providing research analysis, making
  **buy/sell/hold recommendations**, price targets, model portfolios, or trading calls on listed
  securities, for consideration (including indirect benefit). Regulation 3(1): no person may act as
  a research analyst without a certificate. [25]
- SEBI's FAQ circular and Feb 2026 Master Circular: **technical analysis is not exempt**; research
  services are "agnostic to the methodology". [26][27]
- Excluded from "research report": general market commentary/trends, statistical summaries of
  company financial data, technical analyses of demand/supply in a sector or index. [26][28]
- Education is not prohibited; a stock-specific call is. [29]

**Strong recommendation:**
1. The product must **never** say "Buy", "Sell", "Hold", "target price", or "model portfolio" with
   weights. Use "bull case", "bear case", "evidence score", "what would change this view". These are
   analytical statements, not recommendations — but this boundary must stay explicit in copy.
2. Add a persistent disclaimer: research/educational tool, not investment advice, not SEBI
   registered.
3. If commercialisation is ever considered, get formal legal advice on RA registration before
   monetising anything that looks like a view on named securities.

**Requires further research:** whether a displayed "bull/bear score" on a named stock, in a paid
product, would be treated as a research service. **Tentative reading:** it plausibly could, if a
score reads like a directional recommendation. Keep it free/educational until advised otherwise.

---

## 6. Proposed navigation cut (product challenge)

The brief proposes 10 modules. **Strong recommendation for a 5-area MVP:**

1. **Market Overview** (absorbs Market Pulse: regime, breadth, sectors, unusual volume).
2. **Stock Explorer** (technical, fundamental, news, risk — one page per stock).
3. **Bull vs Bear** (the signature; can open inside Stock Explorer).
4. **Risk Centre** (can also be a tab inside stock and market).
5. **Model Observatory** (forecasts, backtest results, calibration, drift — absorbs Forecast Lab
   and Backtesting as tabs).

Watchlist and AI Research reports are features that hang off these, not top-level modules. This is
an information-architecture opinion for the UI/UX agent to accept or reject, not a design decision.

---

## 7. Open questions for the next stage

1. Which price source of record? **Recommendation: NSE bhavcopy** (free, official, full history).
   Needs confirmation of BSE coverage and of the terms for automated download.
2. Which news source can we legally store and process for a student/research product? Needs a
   checked terms page per publisher.
3. Is a paid data licence needed at all for a non-commercial, free product? Likely not for bhavcopy;
   likely yes for redistribution. Get the NSE data-sharing policy text read in detail.
4. Which index/sector data? NSE publishes index bhavcopy historically; confirms breadth features.

---

## 8. Stage plan

- **Stage 1 (this document):** positioning, users, competitors, data sources, compliance.
- **Stage 2:** methodologies — technical indicators (which ones survive redundancy and leakage
  tests), fundamentals by sector, FinBERT and alternatives (with the licence finding in mind),
  ML model comparison, uncertainty calibration, backtesting protocol, risk metrics, XAI.
- **Stage 3:** architecture, database design, security, cost estimate, roadmap, MVP vs advanced
  features, testing strategy, commercialisation.

---

## Sources

[1] Screener.in Premium — https://www.screener.in/premium ; features — https://www.screener.in/features
[2] Tickertape Pricing — https://www.tickertape.in/pricing
[3] Trendlyne vs Tickertape comparison (secondary) — https://useflock.in/blog/trendlyne-vs-tickertape
[4] yfinance README — https://github.com/ranaroussi/yfinance
[5] Yahoo Terms of Service — https://legal.yahoo.com/us/en/yahoo/terms/otos/index.html
[6] Yahoo Help SLN2310 (delays / no redistribution) — https://help.yahoo.com/kb/finance/article-exchanges-data-delays-sln2310.html
[7] NSE All Reports (bhavcopy) — https://www.nseindia.com/all-reports
[8] NSE historical data organisation (PDF) — https://nsearchives.nseindia.com/web/sites/default/files/inline-files/Data_details_CM_1.pdf
[9] NSE Data Sharing Policy for Research and Analysis (PDF) — https://nsearchives.nseindia.com/web/sites/default/files/inline-files/Data%20list%20under%20NSE%20Data%20Sharing%20Policy%20for%20Research%20and%20Analysis_20250728.pdf
[10] NSE Data Sharing & Usage Policy — https://www.nseindia.com/market-data/nse-data-policy ; Data & Info Vending — https://nseindia.com/nse-data-and-analytics/data-information-vending
[11] Alpha Vantage support (free tier) — https://www.alphavantage.co/support ; docs — https://www.alphavantage.co/documentation/
[12] Alpha Vantage premium pricing — https://www.alphavantage.co/premium
[13] EODHD plans — https://eodhd.com/llms.txt ; https://eodhd.com/help/plans
[14] EODHD vs FMP licences (secondary) — https://tradingplatformresearch.com/market-data/eodhd-vs-fmp
[15] FMP pricing review (secondary, vendor page checked 28 Dec 2026) — https://edgrapi.com/blog/financial-modeling-prep-api-pricing
[16] FMP review and NSE tier (secondary) — https://marketintelligencetools.com/reviews/financial-modeling-prep
[17] NSE historical data free sources (secondary) — https://indfolio.com/blog/nse-historical-data-free
[18] BSE/NSE filings overview (secondary) — https://www.dombey.capital/blog/best-india-stock-research-tools
[19] FRED Terms of Use — https://fred.stlouisfed.org/legal/terms
[20] FRED Terms update June 2024 (no ML training, no caching) — https://fred.stlouisfed.org/news/2024/06/weve-updated-our-terms-of-use-action-requested
[21] RBI DBIE — https://data.rbi.org.in
[22] RBI press release on DBIE URL — https://www.rbi.org.in/scripts/bs_pressreleasedisplay.aspx/BS_PressReleaseDisplay.aspx?prid=58132
[23] Marketaux pricing — https://www.marketaux.com/pricing
[24] Currents API India news (secondary) — https://currentsapi.services/en/blog/india-news-api
[25] SEBI (Research Analysts) Regulations 2014, amended to Oct 2026 (PDF) — https://www.sebi.gov.in/sebi_data/attachdocs/oct-2026/1792127227860.pdf
[26] SEBI FAQs for Research Analysts, Jul 2025 (PDF) — https://www.sebi.gov.in/sebi_data/attachdocs/jul-2025/1753268710217.pdf
[27] SEBI Master Circular for Research Analysts, Feb 2026 (PDF) — https://www.sebi.gov.in/sebi_data/attachdocs/feb-2026/1770375507051.pdf
[28] SEBI RA scope explainer (secondary) — https://buildwright.co.in/advisers/insights/does-a-stock-research-app-or-screener-need-sebi-registration
[29] SEBI RA FAQs and education boundary (secondary) — https://algotest.in/blog/research-analysts-demystified-what-your-finfluencer-needs-to-do-now-sebi
[30] ProsusAI FinBERT model card (licence) — https://huggingface.co/ProsusAI/finbert
