"""Extract financial metrics (with periods + accession numbers) from SEC XBRL companyfacts,
and pull Risk Factors / MD&A text from a filing. Missing metrics are marked unavailable."""
import re
from datetime import date
from html import unescape

USD, USD_SH = ("USD",), ("USD/shares",)

METRICS = [
    {"key": "revenue", "label": "Revenue", "kind": "duration", "unit": USD,
     "tags": ["RevenueFromContractWithCustomerExcludingAssessedTax", "Revenues", "SalesRevenueNet",
              "RevenueFromContractWithCustomerIncludingAssessedTax"]},
    {"key": "operating_income", "label": "Operating income", "kind": "duration", "unit": USD,
     "tags": ["OperatingIncomeLoss"]},
    {"key": "net_income", "label": "Net income", "kind": "duration", "unit": USD,
     "tags": ["NetIncomeLoss", "ProfitLoss", "NetIncomeLossAvailableToCommonStockholdersBasic"]},
    {"key": "eps_diluted", "label": "Diluted EPS", "kind": "duration", "unit": USD_SH,
     "tags": ["EarningsPerShareDiluted", "EarningsPerShareBasic"]},
    {"key": "operating_cash_flow", "label": "Operating cash flow", "kind": "duration", "unit": USD, "annual_only": True,
     "tags": ["NetCashProvidedByUsedInOperatingActivities",
              "NetCashProvidedByUsedInOperatingActivitiesContinuingOperations"]},
    {"key": "capex", "label": "Capital expenditure", "kind": "duration", "unit": USD, "annual_only": True,
     "tags": ["PaymentsToAcquirePropertyPlantAndEquipment", "PaymentsToAcquireProductiveAssets"]},
    {"key": "total_assets", "label": "Total assets", "kind": "instant", "unit": USD, "tags": ["Assets"]},
    {"key": "total_liabilities", "label": "Total liabilities", "kind": "instant", "unit": USD, "tags": ["Liabilities"]},
    {"key": "cash", "label": "Cash and cash equivalents", "kind": "instant", "unit": USD,
     "tags": ["CashAndCashEquivalentsAtCarryingValue",
              "CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalents"]},
    {"key": "long_term_debt", "label": "Long-term debt", "kind": "instant", "unit": USD,
     "tags": ["LongTermDebtNoncurrent", "LongTermDebt", "LongTermDebtAndCapitalLeaseObligations"]},
]


def _days(a: str, b: str) -> int:
    return (date.fromisoformat(b) - date.fromisoformat(a)).days


def _collect(facts: dict, tags, units):
    gaap = (facts.get("facts") or {}).get("us-gaap", {})
    out = []
    for pri, tag in enumerate(tags):
        node = gaap.get(tag)
        if not node:
            continue
        for unit, arr in (node.get("units") or {}).items():
            if unit not in units:
                continue
            for e in arr:
                if e.get("val") is None or not e.get("end") or not e.get("accn"):
                    continue
                d = dict(e)
                d.update(tag=tag, unit=unit, pri=pri)
                out.append(d)
    return out


def _best(pool):
    # latest period end -> preferred tag -> most recently filed
    return max(pool, key=lambda e: (e["end"], -e["pri"], e.get("filed", "")))


def _prior(pool, ref):
    tgt = date.fromisoformat(ref["end"])
    cands = []
    for e in pool:
        if e["tag"] != ref["tag"]:
            continue
        gap = (tgt - date.fromisoformat(e["end"])).days
        if not 330 <= gap <= 400:
            continue
        if ref.get("start") and e.get("start") and abs(_days(e["start"], e["end"]) - _days(ref["start"], ref["end"])) > 20:
            continue
        cands.append(e)
    return max(cands, key=lambda e: (e["end"], e.get("filed", ""))) if cands else None


def _pack(m, pool, scope):
    if not pool:
        return {"key": m["key"], "label": m["label"], "scope": scope, "available": False,
                "reason": "Not reported in SEC XBRL facts (tags tried: " + ", ".join(m["tags"]) + ")"}
    e = _best(pool)
    p = _prior(pool, e)
    yoy = None
    if p and p["val"] not in (0, None):
        yoy = (e["val"] - p["val"]) / abs(p["val"]) * 100
    return {"key": m["key"], "label": m["label"], "scope": scope, "available": True,
            "value": e["val"], "unit": e["unit"], "period_start": e.get("start"), "period_end": e["end"],
            "form": e.get("form"), "filed": e.get("filed"), "accession": e["accn"], "tag": e["tag"],
            "prior_value": p["val"] if p else None, "prior_period_end": p["end"] if p else None,
            "yoy_growth_pct": yoy}


def extract_metrics(facts: dict) -> dict:
    annual, quarterly, latest_bs = {}, {}, {}
    for m in METRICS:
        cands = _collect(facts, m["tags"], m["unit"])
        is10k = lambda e: str(e.get("form", "")).startswith("10-K")
        if m["kind"] == "duration":
            ann = [e for e in cands if e.get("start") and is10k(e) and 340 <= _days(e["start"], e["end"]) <= 380]
            annual[m["key"]] = _pack(m, ann, "Annual (10-K)")
            if not m.get("annual_only"):
                q = [e for e in cands if e.get("start") and e.get("form") == "10-Q" and 80 <= _days(e["start"], e["end"]) <= 100]
                quarterly[m["key"]] = _pack(m, q, "Quarter (10-Q)")
        else:
            ann = [e for e in cands if not e.get("start") and is10k(e)]
            annual[m["key"]] = _pack(m, ann, "Annual (10-K)")
            lat = [e for e in cands if not e.get("start") and str(e.get("form", "")).startswith(("10-K", "10-Q"))]
            latest_bs[m["key"]] = _pack(m, lat, "Latest balance sheet")
    return {"annual": annual, "quarterly": quarterly, "balance_latest": latest_bs}


def derive_metrics(annual: dict) -> list:
    """Ratios computed (not reported) from extracted annual values. Clearly labelled as computed."""
    g = lambda k: annual.get(k) if annual.get(k, {}).get("available") else None
    rev, ni, op, ocf, cap = g("revenue"), g("net_income"), g("operating_income"), g("operating_cash_flow"), g("capex")
    out = []

    def add(key, label, value, unit, formula, parts):
        out.append({"key": key, "label": label, "value": value, "unit": unit, "formula": formula,
                    "period_end": parts[0]["period_end"], "accessions": sorted({p["accession"] for p in parts}),
                    "computed": True})

    if rev and ni and rev["period_end"] == ni["period_end"] and rev["value"]:
        add("net_margin", "Net profit margin", ni["value"] / rev["value"] * 100, "%", "Net income / Revenue", [rev, ni])
    if rev and op and rev["period_end"] == op["period_end"] and rev["value"]:
        add("operating_margin", "Operating margin", op["value"] / rev["value"] * 100, "%", "Operating income / Revenue", [rev, op])
    if ocf and cap and ocf["period_end"] == cap["period_end"]:
        add("free_cash_flow", "Free cash flow", ocf["value"] - cap["value"], "USD", "Operating cash flow - Capex", [ocf, cap])
    if rev and rev.get("yoy_growth_pct") is not None:
        add("revenue_growth_yoy", "Revenue growth (YoY)", rev["yoy_growth_pct"], "%", "(Revenue - prior-year Revenue) / prior-year Revenue", [rev])
    if ni and ni.get("yoy_growth_pct") is not None:
        add("net_income_growth_yoy", "Net income growth (YoY)", ni["yoy_growth_pct"], "%", "(NI - prior-year NI) / |prior-year NI|", [ni])
    return out


# ---------------- filing text ----------------
def html_to_text(raw: str) -> str:
    raw = re.sub(r"(?is)<ix:header>.*?</ix:header>", " ", raw)
    raw = re.sub(r"(?is)<(script|style|head)[^>]*>.*?</\1>", " ", raw)
    raw = re.sub(r"(?i)<br\s*/?>|</p>|</div>|</tr>|</li>", "\n", raw)
    text = unescape(re.sub(r"(?s)<[^>]+>", " ", raw))
    text = re.sub(r"[ \t\xa0]+", " ", text)
    return re.sub(r"\n\s*\n+", "\n", text)


def _section(text: str, start_pat: str, end_pat: str, max_chars: int) -> str:
    """Best-effort: last heading match that has a closing heading and a sensible length
    (earlier matches are usually the table of contents or cross-references)."""
    best = ""
    for m in re.finditer(start_pat, text, re.I):
        e = re.search(end_pat, text[m.end():], re.I)
        if not e:
            continue
        seg = text[m.start(): m.end() + e.start()]
        if len(seg) > 3000:
            best = seg
    return re.sub(r"\s+", " ", best)[:max_chars].strip()


def extract_filing_sections(raw_html: str, max_chars: int = 5000) -> dict:
    text = html_to_text(raw_html)
    return {
        "risk_factors": _section(text, r"item\s*1a\.?\s*[\-\u2013\u2014:]?\s*risk\s+factors",
                                 r"item\s*1b\.?\s*[\-\u2013\u2014:]?\s*unresolved", max_chars),
        "mdna": _section(text, r"item\s*7\.?\s*[\-\u2013\u2014:]?\s*management.{0,3}s\s+discussion",
                         r"item\s*7a\.?", max_chars),
    }
