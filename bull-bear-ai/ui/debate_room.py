"""Live debate room: split-screen Bull vs Bear with a centre VS/progress column.
State is rendered into st.empty() placeholders as real engine events arrive."""
import streamlit as st

from agents.base import ClaudeLLM
from engine import debate_engine
from utils.helpers import compact, esc, safe_url

AG = {"BULL": {"icon": "🐂", "label": "BULLISH ANALYST", "cls": "bull", "color": "#00E676"},
      "BEAR": {"icon": "🐻", "label": "BEARISH ANALYST", "cls": "bear", "color": "#FF4757"}}


def new_state(mode, rounds=None):
    return {"mode": mode, "rounds": rounds or debate_engine.rounds_for(mode), "active": None, "round_label": "READY",
            "blocks": {"BULL": [], "BEAR": []}, "conf": {"BULL": None, "BEAR": None}, "status": {"BULL": "WAITING", "BEAR": "WAITING"},
            "steps_done": 0, "pending": "", "judge": None, "error": None}


def state_from_result(result):
    keys = []
    for e in result["transcript"]:
        if e["round_key"] not in [k for k, _ in keys]:
            keys.append((e["round_key"], e["round_title"]))
    s = new_state(result["mode"], keys)
    for e in result["transcript"]:
        s["blocks"][e["agent"]].append({"round_key": e["round_key"], "title": e["round_title"], "data": e["content"]})
        s["conf"][e["agent"]] = e["content"].get("overall_confidence")
        s["status"][e["agent"]] = "DONE"
    s["steps_done"], s["judge"], s["round_label"] = len(result["transcript"]) + 1, result["judge"], "DEBATE COMPLETE"
    return s


def src_chip(src):
    if src and src.get("verified") and safe_url(src.get("url")):
        return (f'<a class="src ok" href="{esc(src["url"])}" target="_blank" rel="noopener">'
                f'📄 {esc(src["source_id"])} · {esc(src["label"][:46])} ↗</a>')
    return '<span class="src bad">⚠ UNVERIFIED SOURCE</span>'


def arg_card(a, i=0):
    return (f'<div class="arg" style="animation-delay:{i * .12:.2f}s"><div class="arg-t">{esc(a["title"])}</div>'
            f'<div class="arg-b">{esc(a["argument"])}</div><div class="evid mono">{esc(a["evidence"])}</div>'
            f'<div class="arg-f">{src_chip(a.get("source"))}<span class="conf mono">CONF {a["confidence"]}%</span></div></div>')


def _block(b):
    k, d = b["round_key"], b["data"]
    out = f'<div class="rhead">{esc(b["title"])}</div>'
    if k == "opening":
        out += f'<div class="speech">{esc(d["opening_statement"])}</div><div class="thesis">THESIS · {esc(d["core_thesis"])}</div>'
    elif k == "evidence":
        out += "".join(arg_card(a, i) for i, a in enumerate(d["key_arguments"]))
        pts = d.get("financial_highlights") or d.get("financial_risks") or []
        if pts:
            out += '<ul class="pts">' + "".join(f"<li>{esc(p)}</li>" for p in pts) + "</ul>"
    elif k == "cross":
        for i, c in enumerate(d["counterarguments"]):
            out += (f'<div class="arg x" style="animation-delay:{i * .12:.2f}s"><div class="arg-t">⚔ Target: {esc(c["target_argument"])}</div>'
                    f'<div class="arg-b">{esc(c["weakness"])}</div><div class="evid mono">{esc(c["evidence"])}</div>'
                    f'<div class="arg-f">{src_chip(c.get("source"))}</div></div>')
    else:
        out += f'<div class="speech">{esc(d["closing_statement"])}</div>'
        if d.get("response_to_strongest_counterargument"):
            out += f'<div class="thesis">RESPONSE · {esc(d["response_to_strongest_counterargument"])}</div>'
    return out


def render_panel(state, role):
    m, active = AG[role], state["active"] == role
    dim = state["active"] in ("BULL", "BEAR") and not active
    conf = state["conf"][role]
    status = "SPEAKING" if active else state["status"][role]
    body = "".join(_block(b) for b in state["blocks"][role])
    if active:
        body += f'<div class="typing"><b></b><b></b><b></b><span>{esc(state["pending"])}</span></div>'
    meter = f'<div class="meter"><i style="width:{conf or 0}%"></i></div>'
    return compact(
        f'<div class="panel {m["cls"]}{" active" if active else ""}{" dim" if dim else ""}">'
        f'<div class="ph"><div class="pav{" on" if active else ""}">{m["icon"]}</div><div>'
        f'<div class="pn">{role}</div><div class="pl">{m["label"]}</div>'
        f'<div class="pl"><span class="dot{" on" if active else ""}"></span>{status}</div></div></div>'
        f'<div class="pl">CONFIDENCE · {conf if conf is not None else "—"}{"%" if conf is not None else ""}</div>{meter}{body}</div>')


def render_center(state):
    total = len(state["rounds"]) * 2 + 1
    pct = min(100, int(state["steps_done"] / total * 100))
    on = state["active"] is not None
    judge_line = ""
    if state["active"] == "JUDGE":
        judge_line = '<div class="typing" style="justify-content:center;--c:var(--judge)"><b></b><b></b><b></b><span>Judge evaluating…</span></div>'
    return compact(f'<div class="center"><div class="cvs{" on" if on else ""}">VS</div><div class="rl">{esc(state["round_label"])}</div>'
                   f'<div class="prog"><i style="width:{pct}%"></i></div><div class="pl">{pct}% COMPLETE</div>{judge_line}'
                   f'<div style="margin-top:1rem;font-size:2rem">⚖️</div><div class="pl">INDEPENDENT AI JUDGE</div></div>')


def render_scoreboard(state):
    j = state["judge"]
    if j:
        rows = "".join(f'<div class="sbr"><div class="sbl" style="color:{c}">{n}</div><div class="sbt"><i style="width:{v}%;background:{c}"></i></div>'
                       f'<div class="sbv" style="color:{c}">{v}/100</div></div>'
                       for n, v, c in (("BULL", j["bull_score"], "#00E676"), ("BEAR", j["bear_score"], "#FF4757")))
        rr = "".join(f'<div class="pl" style="margin-top:.4rem">{esc(r["round"])} — Bull {r["bull"]} · Bear {r["bear"]}</div>' for r in j["round_by_round"])
        return compact(f'<div class="glass sb"><b class="sg">⚖️ JUDGE SCOREBOARD</b>{rows}{rr}</div>')
    rows = "".join(f'<div class="sbr"><div class="sbl" style="color:{AG[r]["color"]}">{r}</div><div class="sbt"><i style="width:{state["conf"][r] or 0}%;background:{AG[r]["color"]}"></i></div>'
                   f'<div class="sbv" style="color:{AG[r]["color"]}">{state["conf"][r] if state["conf"][r] is not None else "—"}</div></div>' for r in AG)
    return compact(f'<div class="glass sb"><b class="sg">LIVE SCOREBOARD</b><div class="note">Analyst self-reported confidence. Official scores come only from the Judge.</div>{rows}</div>')


def static_arena(state):
    l, m, r = st.columns([5, 2, 5])
    l.markdown(render_panel(state, "BULL"), unsafe_allow_html=True)
    m.markdown(render_center(state), unsafe_allow_html=True)
    r.markdown(render_panel(state, "BEAR"), unsafe_allow_html=True)
    st.markdown(render_scoreboard(state), unsafe_allow_html=True)


def run_live(snapshot, ctx, mode):
    """Runs the debate, updating placeholders per real API event. Returns (result|None, state)."""
    state = new_state(mode)
    l, m, r = st.columns([5, 2, 5])
    pl, pm, pr, ps = l.empty(), m.empty(), r.empty(), st.empty()

    def draw():
        pl.markdown(render_panel(state, "BULL"), unsafe_allow_html=True)
        pm.markdown(render_center(state), unsafe_allow_html=True)
        pr.markdown(render_panel(state, "BEAR"), unsafe_allow_html=True)
        ps.markdown(render_scoreboard(state), unsafe_allow_html=True)

    draw()
    try:
        llm = ClaudeLLM()
    except Exception as exc:
        state["error"] = str(exc)
        return None, state
    result = None
    for ev in debate_engine.run_debate(ctx, mode, llm, snapshot):
        t = ev["type"]
        if t == "round_start":
            state["round_label"] = ev["title"]
        elif t == "agent_start":
            state["active"], state["pending"] = ev["agent"], f'{ev["agent"]} is generating {ev["title"].split("— ")[-1].lower()} via Claude…'
            state["status"][ev["agent"]] = "SPEAKING"
        elif t == "agent_done":
            a = ev["agent"]
            state["blocks"][a].append({"round_key": ev["key"], "title": ev["title"], "data": ev["data"]})
            state["conf"][a] = ev["data"].get("overall_confidence")
            state["status"][a], state["steps_done"], state["active"] = "STANDBY", state["steps_done"] + 1, None
        elif t == "judge_start":
            state["active"], state["round_label"] = "JUDGE", ev["title"]
        elif t == "judge_done":
            state["judge"], state["active"], state["steps_done"] = ev["data"], None, state["steps_done"] + 1
            state["status"] = {"BULL": "DONE", "BEAR": "DONE"}
        elif t == "error":
            state["error"], state["active"] = ev["message"], None
        elif t == "complete":
            result = ev["result"]
        draw()
    return result, state
