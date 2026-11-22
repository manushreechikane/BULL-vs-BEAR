# ⚖️ BULL vs BEAR AI — The Ultimate AI Investment Showdown

A Streamlit app where three independent Claude agents — **BULL**, **BEAR** and **THE JUDGE** — debate a public
company using **real SEC EDGAR filings / XBRL facts** and **yfinance** market data, then the Judge scores both sides
on a fixed rubric and declares who argued best.

> Educational only. Not financial advice. The "winner" is the strongest *argument in that debate*, not a prediction of returns.

## Features
- Ticker → CIK → latest 10-K / 10-Q / 8-K with clickable SEC links, accession numbers, reporting periods
- XBRL metrics: revenue, net income, operating income, EPS, assets, liabilities, cash, operating cash flow, capex, long-term debt (missing ⇒ marked *Unavailable*, never invented)
- Latest 10-K **Risk Factors + MD&A text** passed to agents (treated as untrusted data, prompt-injection defanged)
- yfinance dashboard: price chart + MAs, period returns, 52-week range, P/E, beta, timestamps and delay disclaimer
- Debate engine: Opening → Evidence → Cross-examination → Final defense → Judgment (one API call per agent per round; Quick = 3 rounds, Full = 4)
- **Source verification:** agents may cite only registered source ids (S1…, MKT). Anything else is flagged `⚠ UNVERIFIED`; valid ids link to the real SEC document
- Judge scores 6 rubric categories (25/20/20/15/10/10); totals and winner are **recomputed in code** from the category scores
- Live split-screen debate room (real generation status, glowing active speaker, animated meters/cards), cinematic verdict reveal
- SQLite history, PDF report export, JSON transcript download (also auto-saved in `storage/transcripts/`)

## Setup
```bash
git clone https://github.com/manushreechikane/BULL-vs-BEAR.git && cd BULL-vs-BEAR
python -m venv .venv && source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                    # then edit .env
streamlit run app.py
```
`.env` needs `ANTHROPIC_API_KEY` and a `SEC_USER_AGENT` with your name + email (SEC fair-access policy).
Optional: `ANTHROPIC_MODEL` (default `claude-sonnet-5-5`). Python 3.11+ recommended.

### Deploy on Streamlit Community Cloud
Push to GitHub → New app → `app.py` → *Advanced settings → Secrets*:
```toml
ANTHROPIC_API_KEY = "..."
SEC_USER_AGENT = "BullBearAI Your Name you@example.com"
```

## Tests
`python tests/test_pipeline.py` — offline tests (extractor, scoring, fake-LLM debate, DB, PDF); no network or API key needed.

## Architecture
```
app.py                 router: landing → dashboard → debate → verdict (+ history sidebar)
config/settings.py     env / Streamlit-secrets config
data/                  sec_client (EDGAR, cache, throttle) · financial_extractor · market_data · data_processor (source registry + agent context)
agents/                prompts · schemas (validation + citation check) · base (Claude + JSON retry) · bull/bear/judge
engine/                debate_engine (round generator) · scoring_engine · transcript_manager
database/              SQLite history
ui/                    styles · landing · dashboard · debate_room · verdict
utils/                 validation · helpers · export_report (PDF)
```

## Known limitations (be honest in your demo)
- **Live network paths (SEC, yfinance, Claude) could not be exercised in the build sandbox** (no internet); only offline tests ran. Run it locally and report any issue.
- Source verification checks that a cited **source id exists**, not that every number in the prose is correct — the Judge is instructed to check figures, but an LLM can still miss errors. Always verify against the linked filings.
- Section extraction from 10-K HTML is best-effort (regex); if it fails, structured XBRL data is still used.
- XBRL tag choice varies by company; some metrics (e.g. Total liabilities) may be unavailable. Foreign filers (20-F/IFRS) have no US-GAAP facts.
- yfinance is an unofficial Yahoo wrapper: may be delayed, rate-limited or change without notice.
- Characters are emoji + CSS animation (no Lottie files bundled). Company comparison (optional feature) is not implemented.
- Interacting with the page mid-debate triggers a Streamlit rerun and restarts the debate (and its API calls).
