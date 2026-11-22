import pandas as pd
import plotly.graph_objects as go
import streamlit as st

from config import settings
from utils.helpers import compact, esc, fmt_money, fmt_num, fmt_pct, safe_url

LAYOUT = dict(template="plotly_dark", paper_bgcolor="rgba(0,0,0,0)", plot_bgcolor="rgba(0,0,0,0)",
              font=dict(family="Inter", color="#94A3B8"), margin=dict(l=10, r=10, t=30, b=10), height=360)


def _card(label, value, sub="", url=None, cls=""):
    link = f' · <a href="{esc(safe_url(url))}" target="_blank" rel="noopener">source ↗</a>' if safe_url(url) else ""
    return compact(f'<div class="mc"><div class="l">{esc(label)}</div><div class="v {cls}">{esc(value)}</div>'
                   f'<div class="s">{esc(sub)}{link}</div></div>')


def _metric(bundle, scope, key):
    m = bundle["sec"]["metrics"][scope][key]
    if not m["available"]:
        return "Unavailable", "not reported in SEC XBRL facts", None
    src = next((s for s in bundle["sources"] if s["accession"] == m["accession"]), None)
    return m, f'{m["form"]} · period ended {m["period_end"]}', (src or {}).get("url")


def _price_chart(hist: pd.DataFrame, ticker: str):
    close = hist["Close"]
    fig = go.Figure()
    fig.add_trace(go.Scatter(x=hist.index, y=close, name=ticker, line=dict(color="#38BDF8", width=2),
                             fill="tozeroy", fillcolor="rgba(56,189,248,.07)"))
    fig.add_trace(go.Scatter(x=hist.index, y=close.rolling(50).mean(), name="50-day MA", line=dict(color="#A78BFA", width=1)))
    fig.add_trace(go.Scatter(x=hist.index, y=close.rolling(200).mean(), name="200-day MA", line=dict(color="#f5c542", width=1)))
    end = hist.index[-1]
    fig.update_xaxes(range=[end - pd.Timedelta(days=365), end], gridcolor="rgba(148,163,184,.08)",
                     rangeselector=dict(bgcolor="#101622", buttons=[
                         dict(count=1, label="1M", step="month", stepmode="backward"),
                         dict(count=6, label="6M", step="month", stepmode="backward"),
                         dict(count=1, label="1Y", step="year", stepmode="backward"),
                         dict(count=3, label="3Y", step="year", stepmode="backward"),
                         dict(step="all", label="5Y")]))
    fig.update_yaxes(gridcolor="rgba(148,163,184,.08)", autorange=True)
    fig.update_layout(**LAYOUT, title="Price history (daily close)", legend=dict(orientation="h", y=1.12))
    return fig


def _perf_chart(perf: dict):
    keys = list(perf)
    vals = [perf[k] for k in keys]
    fig = go.Figure(go.Bar(x=keys, y=vals, marker_color=["#00E676" if v >= 0 else "#FF4757" for v in vals],
                           text=[f"{v:+.1f}%" for v in vals], textposition="outside"))
    fig.update_layout(**LAYOUT, title="Historical performance (price return)")
    fig.update_yaxes(gridcolor="rgba(148,163,184,.08)", ticksuffix="%")
    return fig


def _range_bar(mk):
    lo, hi, px = mk.get("low_52w"), mk.get("high_52w"), mk.get("price")
    if None in (lo, hi, px) or hi == lo:
        return
    pos = max(0, min(100, (px - lo) / (hi - lo) * 100))
    st.markdown(compact(f'<div class="glass"><b class="sg">52-week range</b><div class="rng"><i style="left:{pos:.1f}%"></i></div>'
                        f'<div class="rng-l"><span>{lo:,.2f}</span><span>Now {px:,.2f} ({pos:.0f}% of range)</span><span>{hi:,.2f}</span></div></div>'),
                unsafe_allow_html=True)


def render(bundle: dict):
    """Returns ('debate', mode) / ('back', None) / None."""
    mk, t = bundle.get("market"), bundle["ticker"]
    if st.button("← New ticker"):
        return "back", None
    chg = (mk or {}).get("change_pct")
    cls = "up" if (chg or 0) >= 0 else "dn"
    price = f'{mk["price"]:,.2f} {mk["currency"]}' if mk else "Unavailable"
    st.markdown(compact(f'''<div class="glass" style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:1rem;align-items:center">
        <div><div class="kicker">{esc(bundle.get("exchange") or "EXCHANGE N/A")} · {esc(bundle.get("sector") or "SECTOR N/A")} · CIK {bundle["cik"]:010d}</div>
        <h2 style="margin:.2rem 0">{esc(bundle["company_name"])} <span class="mono" style="color:var(--accent)">{esc(t)}</span></h2></div>
        <div style="text-align:right"><div class="mono" style="font-size:1.8rem">{esc(price)}</div>
        <div class="mono {cls}">{fmt_pct(chg, 2, True)} today</div>
        <div class="note">Market cap {fmt_money((mk or {}).get("market_cap"))} · as of {esc((mk or {}).get("as_of", "n/a"))}</div></div></div>'''),
        unsafe_allow_html=True)
    if mk:
        st.caption(f'{mk["note"]} Fetched {mk["fetched_at"]}.')
    for w in bundle["warnings"]:
        st.warning(w)

    st.markdown("#### Key financial metrics")
    specs = [("Revenue", "annual", "revenue"), ("Net income", "annual", "net_income"),
             ("Operating cash flow", "annual", "operating_cash_flow"), ("Long-term debt", "balance_latest", "long_term_debt")]
    cols = st.columns(6)
    for c, (label, scope, key) in zip(cols, specs):
        m, sub, url = _metric(bundle, scope, key)
        val = "Unavailable" if isinstance(m, str) else fmt_money(m["value"], m["unit"])
        c.markdown(_card(label, val, sub, url), unsafe_allow_html=True)
    nm = next((d for d in bundle["sec"]["derived"] if d["key"] == "net_margin"), None)
    cols[4].markdown(_card("Profit margin", fmt_pct(nm["value"]) if nm else "Unavailable",
                           f'computed · period ended {nm["period_end"]}' if nm else "needs revenue + net income"), unsafe_allow_html=True)
    cols[5].markdown(_card("P/E ratio", fmt_num((mk or {}).get("pe_ratio")), "trailing · yfinance"), unsafe_allow_html=True)

    if mk:
        c1, c2 = st.columns([3, 2])
        c1.plotly_chart(_price_chart(mk["history"], t), use_container_width=True)
        c2.plotly_chart(_perf_chart(mk["perf_pct"]), use_container_width=True)
        _range_bar(mk)
        st.caption(f'Beta: {fmt_num(mk.get("beta"))}')

    st.markdown("#### SEC filings")
    fcols = st.columns(3)
    for i, f in enumerate(bundle["sec"]["filings"]):
        fcols[i % 3].markdown(compact(
            f'<div class="fc"><span class="chip">{esc(f["form"])}</span><span class="mono">{esc(f["source_id"])}</span><br>'
            f'<span class="note">Filed {esc(f["filed"])} · Period {esc(f["report_date"] or "n/a")}'
            f'{" · Items " + esc(f["items"]) if f.get("items") else ""}</span><br>'
            f'<a href="{esc(f["url"])}" target="_blank" rel="noopener">Open on SEC.gov ↗</a></div>'), unsafe_allow_html=True)

    with st.expander("All extracted SEC metrics (with periods, accession numbers and links)"):
        rows = []
        for r in bundle["sec"]["rows"]:
            src = next((s for s in bundle["sources"] if s["accession"] == r.get("accession")), None) if r["available"] else None
            rows.append({"Metric": r["label"], "Scope": r["scope"],
                         "Value": fmt_money(r["value"], r["unit"]) if r["available"] else "Unavailable",
                         "Period end": r.get("period_end"), "Form": r.get("form"), "Filed": r.get("filed"),
                         "Accession": r.get("accession"), "YoY %": None if not r["available"] or r.get("yoy_growth_pct") is None else round(r["yoy_growth_pct"], 1),
                         "Link": (src or {}).get("url")})
        st.dataframe(pd.DataFrame(rows), use_container_width=True, hide_index=True,
                     column_config={"Link": st.column_config.LinkColumn("Link", display_text="SEC ↗")})
        st.caption("Computed ratios (margins, FCF, growth) are derived from these values and labelled as computed.")

    st.markdown("---")
    c1, c2 = st.columns([2, 1])
    mode = c1.radio("Debate speed", ["Quick debate (3 rounds)", "Full debate (4 rounds + judgment)"], horizontal=True)
    has_key = bool(settings.anthropic_api_key())
    if not has_key:
        st.error("ANTHROPIC_API_KEY is not set. Add it to .env (see .env.example) and restart.")
    if c2.button("INITIATE AI DEBATE", type="primary", use_container_width=True, disabled=not has_key):
        return "debate", "quick" if mode.startswith("Quick") else "full"
    return None
