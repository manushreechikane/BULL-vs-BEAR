import streamlit as st

from utils.helpers import compact

STEPS = [("1 · Fetch real data", "Ticker → CIK → SEC EDGAR filings (10-K, 10-Q, 8-K) and XBRL facts, plus yfinance market data."),
         ("2 · Bull vs Bear", "Two independent Claude agents argue opposite sides, citing only verified filing sources."),
         ("3 · Cross-examination", "Each analyst attacks the other's weakest arguments, then delivers a final defense."),
         ("4 · The Judge", "A third agent checks the evidence, scores both sides on a fixed rubric and declares a winner.")]


def render():
    """Returns ('start', raw_ticker) when the user submits a ticker, else None."""
    st.markdown(compact("""
    <div class="hero"><div class="kicker">AI INVESTMENT SHOWDOWN</div>
    <h1 class="hero-h">THE MARKET HAS<br>TWO SIDES.</h1>
    <p class="hero-s">Two AI analysts. One company. One ultimate verdict.</p>
    <div class="duel">
      <div class="fighter bull"><div class="av">🐂</div><div class="fl">BULLISH ANALYST</div></div>
      <div class="vs">VS</div>
      <div class="fighter bear"><div class="av">🐻</div><div class="fl">BEARISH ANALYST</div></div>
    </div></div>"""), unsafe_allow_html=True)
    _, mid, _ = st.columns([1.2, 2, 1.2])
    action = None
    with mid:
        with st.form("ticker_form", border=False):
            raw = st.text_input("Ticker", placeholder="Enter stock ticker (e.g. NVDA)", label_visibility="collapsed")
            a, b = st.columns(2)
            go = a.form_submit_button("START THE SHOWDOWN", type="primary", use_container_width=True)
            how = b.form_submit_button("EXPLORE HOW IT WORKS", use_container_width=True)
        if go:
            action = ("start", raw)
        if how:
            st.session_state["show_how"] = True
    if st.session_state.get("show_how"):
        st.markdown("<br>", unsafe_allow_html=True)
        cols = st.columns(4)
        for c, (t, d) in zip(cols, STEPS):
            c.markdown(compact(f'<div class="step"><b>{t}</b><p>{d}</p></div>'), unsafe_allow_html=True)
    return action
