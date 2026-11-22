"""Sequential multi-round debate. Each agent turn is a separate API call; the generator yields
events so the UI can show REAL generation status (no fake thinking delays)."""
import time
from typing import Iterator

from agents.base import AgentError
from agents.bear_agent import BearAgent
from agents.bull_agent import BullAgent
from agents.judge_agent import JudgeAgent
from config import settings
from engine import scoring_engine
from engine.transcript_manager import TranscriptManager

ROUNDS_FULL = [("opening", "ROUND 1 — OPENING STATEMENTS"), ("evidence", "ROUND 2 — FINANCIAL EVIDENCE"),
               ("cross", "ROUND 3 — CROSS-EXAMINATION"), ("closing", "ROUND 4 — FINAL DEFENSE")]
ROUNDS_QUICK = ROUNDS_FULL[:3]
JUDGE_TITLE = "ROUND 5 — JUDGMENT"
DISCLAIMER = ("This AI-generated debate is for educational and informational purposes only. It does not constitute "
              "financial advice or a recommendation to buy or sell securities. AI analysis may contain errors. Always "
              "verify information against original SEC filings and consult a qualified financial professional.")


def rounds_for(mode: str):
    return ROUNDS_QUICK if mode == "quick" else ROUNDS_FULL


def assemble(role: str, entries: list) -> dict:
    parts = {e["round_key"]: e["content"] for e in entries if e["agent"] == role.upper()}
    op, ev, cr, cl = (parts.get(k, {}) for k in ("opening", "evidence", "cross", "closing"))
    conf = None
    for e in entries:
        if e["agent"] == role.upper():
            conf = e["content"].get("overall_confidence", conf)
    hk = "financial_highlights" if role == "bull" else "financial_risks"
    ck = "counterarguments_to_bear" if role == "bull" else "counterarguments_to_bull"
    return {"opening_statement": op.get("opening_statement", ""), "core_thesis": op.get("core_thesis", ""),
            "key_arguments": ev.get("key_arguments", []), hk: ev.get(hk, []), ck: cr.get("counterarguments", []),
            "closing_statement": cl.get("closing_statement") or op.get("core_thesis", ""),
            "response_to_strongest_counterargument": cl.get("response_to_strongest_counterargument", ""),
            "overall_confidence": conf}


def run_debate(ctx: dict, mode: str, llm, snapshot: dict) -> Iterator[dict]:
    bull, bear, judge = BullAgent(llm), BearAgent(llm), JudgeAgent(llm)
    tm = TranscriptManager(snapshot["ticker"], mode)
    rounds = rounds_for(mode)
    for n, (key, title) in enumerate(rounds, 1):
        yield {"type": "round_start", "round": n, "key": key, "title": title}
        for agent in (bull, bear):
            yield {"type": "agent_start", "agent": agent.name, "round": n, "key": key, "title": title}
            t0 = time.time()
            try:
                data = agent.speak(key, mode, ctx, tm.entries)
            except AgentError as exc:
                yield {"type": "error", "message": f"{agent.name} failed in {title}: {exc}"}
                return
            tm.add(n, key, title, agent.name, data, time.time() - t0)
            yield {"type": "agent_done", "agent": agent.name, "round": n, "key": key, "title": title, "data": data}
    yield {"type": "judge_start", "title": JUDGE_TITLE}
    try:
        judged = scoring_engine.finalize(judge.evaluate(mode, ctx, tm.entries))
    except AgentError as exc:
        yield {"type": "error", "message": f"Judge failed: {exc}"}
        return
    result = {"ticker": snapshot["ticker"], "company_name": snapshot["company_name"], "mode": mode,
              "created_at": tm.created_at, "model": settings.model(),
              "company": snapshot, "bull": assemble("bull", tm.entries), "bear": assemble("bear", tm.entries),
              "judge": judged, "transcript": tm.entries, "disclaimer": DISCLAIMER}
    try:
        result["transcript_file"] = str(tm.save(result))
    except OSError:
        result["transcript_file"] = None
    yield {"type": "judge_done", "data": judged}
    yield {"type": "complete", "result": result}
