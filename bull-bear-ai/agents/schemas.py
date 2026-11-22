"""Validation / sanitisation of agent JSON. Any source id not in the verified registry is flagged UNVERIFIED."""
import re

SRC_RE = re.compile(r"\b(S\d+|MKT)\b")
WEIGHTS = {"financial_accuracy": 25, "evidence_quality": 20, "argument_strength": 20,
           "risk_analysis": 15, "counterargument_handling": 10, "logical_consistency": 10}


def _s(v, n=1200):
    return str(v).strip()[:n] if v is not None else ""


def _int(v, lo=0, hi=100, default=50):
    try:
        x = int(round(float(v)))
    except (TypeError, ValueError):
        return default
    return max(lo, min(hi, x))


def _list(v, n=6, maxlen=400):
    return [_s(x, maxlen) for x in v[:n]] if isinstance(v, list) else []


def resolve_ref(ref, sources: dict) -> dict:
    m = SRC_RE.search(_s(ref, 200))
    sid = m.group(1) if m else None
    if sid and sid in sources:
        s = sources[sid]
        return {"source_id": sid, "verified": True, "url": s["url"], "label": s["label"]}
    return {"source_id": "UNVERIFIED", "verified": False, "url": None, "label": _s(ref, 120) or "no source given"}


def _arg(a, sources):
    if not isinstance(a, dict):
        raise ValueError("argument is not an object")
    src = resolve_ref(a.get("filing_reference"), sources)
    return {"title": _s(a.get("title"), 200), "argument": _s(a.get("argument"), 1200),
            "evidence": _s(a.get("evidence"), 600), "filing_reference": src["label"], "source": src,
            "confidence": _int(a.get("confidence"))}


def clean_opening(d, role, sources, mode):
    if not isinstance(d, dict) or not d.get("opening_statement"):
        raise ValueError("missing opening_statement")
    return {"opening_statement": _s(d["opening_statement"], 1800), "core_thesis": _s(d.get("core_thesis"), 600),
            "overall_confidence": _int(d.get("overall_confidence"))}


def clean_evidence(d, role, sources, mode):
    args = d.get("key_arguments") if isinstance(d, dict) else None
    if not isinstance(args, list) or not args:
        raise ValueError("missing key_arguments")
    key = "financial_highlights" if role == "bull" else "financial_risks"
    return {"key_arguments": [_arg(a, sources) for a in args[:5]], key: _list(d.get(key)),
            "overall_confidence": _int(d.get("overall_confidence"))}


def clean_cross(d, role, sources, mode):
    items = d.get("counterarguments") if isinstance(d, dict) else None
    if not isinstance(items, list) or not items:
        raise ValueError("missing counterarguments")
    out = []
    for c in items[:4]:
        if not isinstance(c, dict):
            raise ValueError("counterargument is not an object")
        src = resolve_ref(c.get("filing_reference"), sources)
        out.append({"target_argument": _s(c.get("target_argument"), 200), "weakness": _s(c.get("weakness"), 1000),
                    "evidence": _s(c.get("evidence"), 600), "filing_reference": src["label"], "source": src})
    return {"counterarguments": out, "overall_confidence": _int(d.get("overall_confidence"))}


def clean_closing(d, role, sources, mode):
    if not isinstance(d, dict) or not d.get("closing_statement"):
        raise ValueError("missing closing_statement")
    return {"closing_statement": _s(d["closing_statement"], 1500),
            "response_to_strongest_counterargument": _s(d.get("response_to_strongest_counterargument"), 1200),
            "overall_confidence": _int(d.get("overall_confidence"))}


CLEANERS = {"opening": clean_opening, "evidence": clean_evidence, "cross": clean_cross, "closing": clean_closing}


def _breakdown(b):
    if not isinstance(b, dict) or not all(k in b for k in WEIGHTS):
        return {}
    return {k: _int(b[k], 0, w, 0) for k, w in WEIGHTS.items()}


def clean_judge(d, sources=None):
    if not isinstance(d, dict) or not d.get("final_verdict"):
        raise ValueError("missing final_verdict")
    rounds = []
    for r in (d.get("round_by_round") or [])[:6]:
        if isinstance(r, dict):
            rounds.append({"round": _s(r.get("round"), 80), "bull": _int(r.get("bull")), "bear": _int(r.get("bear")),
                           "note": _s(r.get("note"), 300)})
    return {"bull_breakdown": _breakdown(d.get("bull_breakdown")), "bear_breakdown": _breakdown(d.get("bear_breakdown")),
            "bull_score": _int(d.get("bull_score")), "bear_score": _int(d.get("bear_score")),
            "bull_feedback": _s(d.get("bull_feedback"), 1500), "bear_feedback": _s(d.get("bear_feedback"), 1500),
            "strongest_bull_argument": _s(d.get("strongest_bull_argument"), 800),
            "strongest_bear_argument": _s(d.get("strongest_bear_argument"), 800),
            "evidence_comparison": _s(d.get("evidence_comparison"), 1500),
            "winner": _s(d.get("winner"), 10).upper(), "final_verdict": _s(d.get("final_verdict"), 1500),
            "reasoning": _s(d.get("reasoning"), 3000), "round_by_round": rounds,
            "key_risks": _list(d.get("key_risks"), 6), "limitations": _list(d.get("limitations"), 6)}
