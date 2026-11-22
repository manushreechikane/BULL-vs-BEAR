"""BULL vs BEAR AI - Streamlit entry point.  Run:  streamlit run app.py"""
import streamlit as st

st.set_page_config(page_title="BULL vs BEAR AI", page_icon="⚖️", layout="wide", initial_sidebar_state="collapsed")

from config import settings  # noqa: E402
from data import data_processor  # noqa: E402
from data.sec_client import SECError  # noqa: E402
from database import db  # noqa: E402
from ui import dashboard, debate_room, landing, styles, verdict  # noqa: E402
from utils.validation import is_valid_ticker, normalize_ticker  # noqa: E402

styles.inject()
db.init_db()
S = st.session_state
for k, v in {"stage": "landing", "ticker": None, "bundle": None, "mode": "quick", "result": None, "arena": None}.items():
    S.setdefault(k, v)


@st.cache_data(ttl=900, show_spinner=False)
def cached_bundle(ticker: str):
    return data_processor.load_company_bundle(ticker)


def goto(stage):
    S.stage = stage
    st.rerun()


# ---------------- sidebar: status + history ----------------
with st.sidebar:
    st.markdown("### ⚖️ BULL vs BEAR AI")
    st.caption(("✅" if settings.anthropic_api_key() else "❌") + " Anthropic API key")
    st.caption(("✅" if settings.sec_user_agent_is_configured() else "⚠️ set SEC_USER_AGENT (name + email)") + " SEC User-Agent")
    st.caption(f"Model: {settings.model()}")
    st.markdown("#### Debate history")
    history = db.list_debates(15)
    if not history:
        st.caption("No debates yet.")
    for rec in history:
        if st.button(f"{rec.ticker} · {rec.winner} · {rec.bull_score}-{rec.bear_score}", key=f"h{rec.id}", use_container_width=True,
                     help=f"{rec.company_name} · {rec.created_at} · {rec.mode}"):
            res = db.get_debate(rec.id)
            if res:
                S.result, S.arena = res, debate_room.state_from_result(res)
                goto("verdict")

# ---------------- router ----------------
if S.stage == "landing":
    act = landing.render()
    if act:
        t = normalize_ticker(act[1])
        if not is_valid_ticker(t):
            st.error("Please enter a valid ticker symbol (letters only, e.g. NVDA, AAPL, BRK-B).")
        else:
            S.ticker, S.bundle = t, None
            goto("dashboard")

elif S.stage == "dashboard":
    if S.bundle is None or S.bundle["ticker"] != S.ticker:
        with st.status(f"Fetching SEC filings and market data for {S.ticker}…", expanded=True) as status:
            try:
                st.write("Resolving ticker → CIK, loading submissions, XBRL facts, latest 10-K text and market data")
                S.bundle = cached_bundle(S.ticker)
                status.update(label="Data loaded", state="complete", expanded=False)
            except data_processor.CompanyNotFound as exc:
                status.update(label="Ticker not found", state="error")
                st.error(str(exc))
            except SECError as exc:
                status.update(label="SEC request failed", state="error")
                st.error(f"{exc}")
            except Exception as exc:  # network etc.
                status.update(label="Data load failed", state="error")
                st.error(f"Unexpected error while loading data: {exc}")
        if S.bundle is None:
            if st.button("← Back"):
                goto("landing")
            st.stop()
    act = dashboard.render(S.bundle)
    if act:
        if act[0] == "back":
            goto("landing")
        S.mode = act[1]
        goto("debate")

elif S.stage == "debate":
    st.markdown(f'<h3 class="sg">LIVE DEBATE ROOM · {S.bundle["ticker"]} · {"QUICK" if S.mode == "quick" else "FULL"}</h3>', unsafe_allow_html=True)
    snapshot = data_processor.bundle_snapshot(S.bundle)
    result, state = debate_room.run_live(snapshot, data_processor.build_agent_context(S.bundle), S.mode)
    S.arena = state
    if result:
        db.save_debate(result)
        S.result = result
        goto("verdict")
    S.stage = "debate_error"  # avoid re-running paid API calls on the next rerun
    st.rerun()

elif S.stage == "debate_error":
    st.error(S.arena.get("error") or "The debate stopped unexpectedly.")
    debate_room.static_arena(S.arena)
    c1, c2 = st.columns(2)
    if c1.button("↻ RETRY DEBATE", type="primary"):
        goto("debate")
    if c2.button("← Back to dashboard"):
        goto("dashboard")

elif S.stage == "verdict":
    if verdict.render(S.result, S.arena) == "again":
        S.update(bundle=None, ticker=None, result=None, arena=None)
        goto("landing")
