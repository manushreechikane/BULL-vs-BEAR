import json

import streamlit as st
import streamlit.components.v1 as components

from engine.debate_engine import DISCLAIMER
from ui import debate_room
from utils import export_report
from utils.helpers import compact, esc

COUNTER = """<html><body style="margin:0;background:transparent;font-family:'Space Grotesk',sans-serif;color:#F8FAFC">
<div style="display:flex;gap:56px;justify-content:center;align-items:flex-end;height:170px">
<div style="text-align:center"><div style="color:#00E676;letter-spacing:.25em;font-size:12px">BULL</div><div id="b" style="font-size:70px;font-weight:700;color:#00E676;text-shadow:0 0 22px #00E676">0</div><div style="color:#94A3B8">/ 100</div></div>
<div style="text-align:center"><div style="color:#FF4757;letter-spacing:.25em;font-size:12px">BEAR</div><div id="r" style="font-size:70px;font-weight:700;color:#FF4757;text-shadow:0 0 22px #FF4757">0</div><div style="color:#94A3B8">/ 100</div></div></div>
<script>function c(id,to){var t0=null;function s(t){if(!t0)t0=t;var p=Math.min((t-t0)/1800,1);document.getElementById(id).textContent=Math.round(to*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(s)}requestAnimationFrame(s)}
c('b',__B__);c('r',__R__);</script></body></html>"""


def _top_args(side, n=2):
    return sorted(side["key_arguments"], key=lambda a: -a["confidence"])[:n]


def render(result, state):
    """Returns 'again' when the user wants to debate another stock."""
    j, w = result["judge"], result["judge"]["winner"]
    cls = {"BULL": "bull", "BEAR": "bear"}.get(w, "draw")
    icon = {"BULL": "🐂", "BEAR": "🐻"}.get(w, "⚖️")
    title = {"BULL": "BULL WINS", "BEAR": "BEAR WINS"}.get(w, "DRAW")
    st.markdown(compact(f'<div class="reveal {cls}"><div class="spot"></div><div class="rv-kicker">THE JUDGE HAS SPOKEN.</div>'
                        f'<div class="rv-icon">{icon}</div><div class="rv-title">{title}</div>'
                        f'<div class="rv-sub">{esc(result["company_name"])} ({esc(result["ticker"])}) · strongest argument in this debate — not a prediction of future performance</div></div>'),
                unsafe_allow_html=True)
    components.html(COUNTER.replace("__B__", str(j["bull_score"])).replace("__R__", str(j["bear_score"])), height=185)
    for n in j.get("scoring_notes", []):
        st.caption(f"ℹ️ {n}")

    st.markdown(compact(f'<div class="jbox"><h4>⚖️ Judge\'s verdict</h4><p><b>{esc(j["final_verdict"])}</b></p>'
                        f'<h4>Reasoning</h4><p>{esc(j["reasoning"])}</p><h4>Evidence comparison</h4><p>{esc(j["evidence_comparison"])}</p></div>'),
                unsafe_allow_html=True)

    winner_side = {"BULL": "bull", "BEAR": "bear"}.get(w)
    left, right = ("bull", "bear") if winner_side != "bear" else ("bear", "bull")
    c1, c2 = st.columns(2)
    for col, side in ((c1, left), (c2, right)):
        tag = "WINNING ARGUMENTS" if side == winner_side else ("LOSING ARGUMENTS" if winner_side else f"{side.upper()} ARGUMENTS")
        col.markdown(f'<div class="pl" style="margin:1rem 0 .2rem">{side.upper()} · {tag} · strongest evidence</div>', unsafe_allow_html=True)
        col.markdown(f'<div class="panel {side}" style="min-height:0">' + compact("".join(debate_room.arg_card(a, i) for i, a in enumerate(_top_args(result[side])))) + "</div>", unsafe_allow_html=True)
        col.markdown(compact(f'<div class="glass" style="margin-top:.6rem"><b class="sg">Judge on {side.upper()}</b>'
                             f'<p class="note" style="font-size:.88rem">{esc(j[side + "_feedback"])}</p>'
                             f'<p class="note"><b>Strongest:</b> {esc(j["strongest_" + side + "_argument"])}</p></div>'), unsafe_allow_html=True)

    c1, c2 = st.columns(2)
    c1.markdown("**Key risks to verify**\n\n" + "\n".join(f"- {r.replace('$', chr(92) + '$')}" for r in j["key_risks"] or ["None listed"]))
    c2.markdown("**Uncertainties & limitations**\n\n" + "\n".join(f"- {r.replace('$', chr(92) + '$')}" for r in j["limitations"] or ["None listed"]))

    if j["round_by_round"]:
        st.markdown("**Round-by-round performance (Judge)**")
        st.dataframe([{"Round": r["round"], "Bull": r["bull"], "Bear": r["bear"], "Note": r["note"]} for r in j["round_by_round"]],
                     hide_index=True, use_container_width=True)

    st.markdown(f'<div class="disc">⚠️ {esc(DISCLAIMER)}</div>', unsafe_allow_html=True)
    with st.expander("Full debate transcript"):
        debate_room.static_arena(state)

    a, b, c = st.columns(3)
    try:
        a.download_button("⬇ DOWNLOAD PDF REPORT", export_report.build_pdf(result), f'{result["ticker"]}_bull_vs_bear.pdf', "application/pdf", use_container_width=True)
    except Exception as exc:
        a.error(f"PDF export failed: {exc}")
    b.download_button("⬇ TRANSCRIPT (JSON)", json.dumps(result, indent=2, default=str), f'{result["ticker"]}_debate.json', "application/json", use_container_width=True)
    if c.button("DEBATE ANOTHER STOCK", type="primary", use_container_width=True):
        return "again"
