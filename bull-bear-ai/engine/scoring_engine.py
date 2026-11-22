"""Deterministic scoring: totals are recomputed from the Judge's per-category scores (capped at the
rubric maximums), so arithmetic errors by the model cannot change the outcome."""
from agents.schemas import WEIGHTS
from config import settings


def _total(j: dict, side: str):
    bd = j.get(f"{side}_breakdown") or {}
    if bd and all(k in bd for k in WEIGHTS):
        return sum(min(WEIGHTS[k], max(0, int(bd[k]))) for k in WEIGHTS), True
    return max(0, min(100, int(j.get(f"{side}_score", 0)))), False


def finalize(judge: dict, tie_margin: int = None) -> dict:
    margin = settings.TIE_MARGIN if tie_margin is None else tie_margin
    out = dict(judge)
    bull, b_ok = _total(judge, "bull")
    bear, r_ok = _total(judge, "bear")
    out["bull_score"], out["bear_score"] = bull, bear
    diff = bull - bear
    winner = "DRAW" if abs(diff) <= margin else ("BULL" if diff > 0 else "BEAR")
    note = []
    if not (b_ok and r_ok):
        note.append("Judge did not return a complete category breakdown; its stated totals were used.")
    if judge.get("winner") != winner:
        note.append(f"Judge named '{judge.get('winner')}' but the winner was recomputed from the scores "
                    f"(draw margin ±{margin}).")
    out["winner"], out["scoring_notes"] = winner, note
    out["weights"] = WEIGHTS
    return out
