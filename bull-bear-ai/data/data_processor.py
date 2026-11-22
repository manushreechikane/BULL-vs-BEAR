"""Builds the verified data bundle (SEC + market) and the JSON context handed to the AI agents.

Every SEC-derived datum carries a source id (S1, S2, ...) that maps to a real EDGAR URL.
Agents may only cite these ids; anything else is flagged UNVERIFIED by agents/schemas.py.
"""
from data import financial_extractor as fx
from data.market_data import MarketDataError, get_market_data
from data.sec_client import SECClient, SECError
from utils.helpers import utc_now


class CompanyNotFound(Exception):
    pass


class SourceRegistry:
    def __init__(self):
        self.items, self.by_acc = [], {}

    def add(self, accession, form, filed, period, url):
        if accession in self.by_acc:
            return self.by_acc[accession]
        sid = f"S{len(self.items) + 1}"
        self.items.append({"id": sid, "accession": accession, "form": form, "filed": filed,
                           "period": period, "url": url,
                           "label": f"{form} filed {filed} (accession {accession})"})
        self.by_acc[accession] = sid
        return sid


def load_company_bundle(ticker: str) -> dict:
    sec = SECClient()
    entry = sec.lookup(ticker)
    if not entry:
        raise CompanyNotFound(f"'{ticker}' was not found in the SEC ticker list.")
    cik, warnings = entry["cik"], []

    market = None
    try:
        market = get_market_data(ticker)
    except MarketDataError as exc:
        warnings.append(str(exc))

    subs = sec.submissions(cik)
    filings = sec.recent_filings(subs, cik)
    reg = SourceRegistry()
    for f in filings:
        f["source_id"] = reg.add(f["accession"], f["form"], f["filed"], f["report_date"], f["url"])

    facts = {}
    try:
        facts = sec.company_facts(cik)
    except SECError as exc:
        warnings.append(f"XBRL company facts unavailable: {exc}")
    metrics = fx.extract_metrics(facts)
    if facts and not (facts.get("facts") or {}).get("us-gaap"):
        warnings.append("No US-GAAP XBRL facts found (foreign private issuers file under IFRS / 20-F); metrics unavailable.")

    rows = []
    for scope in ("annual", "quarterly", "balance_latest"):
        for m in metrics[scope].values():
            row = dict(m)
            if m["available"]:
                url = next((f["url"] for f in filings if f["accession"] == m["accession"]),
                           SECClient.filing_index_url(cik, m["accession"]))
                row["source_id"] = reg.add(m["accession"], m.get("form") or "XBRL", m.get("filed"), m["period_end"], url)
            rows.append(row)
    derived = fx.derive_metrics(metrics["annual"])
    for d in derived:
        d["source_ids"] = [reg.by_acc[a] for a in d["accessions"] if a in reg.by_acc]

    excerpts = []
    k = next((f for f in filings if f["form"] == "10-K"), None)
    if k:
        try:
            secs = fx.extract_filing_sections(sec.document_text(k["url"]))
            for key, name in (("risk_factors", "Item 1A Risk Factors"), ("mdna", "Item 7 MD&A")):
                if secs.get(key):
                    excerpts.append({"source_id": k["source_id"], "section": name, "text": secs[key]})
            if not excerpts:
                warnings.append("Could not locate Risk Factors / MD&A text in the latest 10-K (structured data still used).")
        except SECError as exc:
            warnings.append(f"Latest 10-K text unavailable: {exc}")

    sources = list(reg.items)
    sources.append({"id": "MKT", "accession": None, "form": "MARKET", "filed": None, "period": None,
                    "url": f"https://finance.yahoo.com/quote/{ticker}",
                    "label": "Yahoo Finance via yfinance (market data; not an official exchange feed)"})
    return {
        "ticker": ticker, "cik": cik, "company_name": (market or {}).get("name") or entry["title"],
        "sector": (market or {}).get("sector"), "exchange": (market or {}).get("exchange"),
        "fetched_at": utc_now(), "market": market, "warnings": warnings,
        "sec": {"filings": filings, "metrics": metrics, "rows": rows, "derived": derived, "excerpts": excerpts},
        "sources": sources,
    }


def _compact_row(r):
    if not r.get("available"):
        return {"metric": r["label"], "scope": r["scope"], "available": False}
    return {"metric": r["label"], "scope": r["scope"], "value": r["value"], "unit": r["unit"],
            "period_start": r.get("period_start"), "period_end": r["period_end"], "form": r.get("form"),
            "filed": r.get("filed"), "source_id": r.get("source_id"), "prior_year_value": r.get("prior_value"),
            "yoy_growth_pct": None if r.get("yoy_growth_pct") is None else round(r["yoy_growth_pct"], 2)}


def build_agent_context(bundle: dict) -> dict:
    mk = bundle.get("market") or {}
    market = {k: mk.get(k) for k in ("price", "previous_close", "change_pct", "market_cap", "pe_ratio", "beta",
                                      "high_52w", "low_52w", "currency", "as_of", "perf_pct")}
    market.update(source_id="MKT", note=mk.get("note", "Market data unavailable"))
    company_data = {
        "company": {"name": bundle["company_name"], "ticker": bundle["ticker"], "sector": bundle.get("sector"),
                    "exchange": bundle.get("exchange")},
        "market_data": market,
        "sec_metrics": [_compact_row(r) for r in bundle["sec"]["rows"]],
        "computed_metrics": [{"metric": d["label"], "value": round(d["value"], 2), "unit": d["unit"],
                              "formula": d["formula"], "period_end": d["period_end"], "source_ids": d["source_ids"]}
                             for d in bundle["sec"]["derived"]],
        "recent_filings": [{"source_id": f["source_id"], "form": f["form"], "filed": f["filed"],
                            "report_date": f["report_date"], "items": f.get("items")} for f in bundle["sec"]["filings"]],
        "available_sources": [{"id": s["id"], "label": s["label"]} for s in bundle["sources"]],
    }
    return {"company_data": company_data, "excerpts": bundle["sec"]["excerpts"],
            "sources_by_id": {s["id"]: s for s in bundle["sources"]}}


def bundle_snapshot(bundle: dict) -> dict:
    """JSON-safe snapshot (no DataFrames) stored with each saved debate / PDF."""
    mk = {k: v for k, v in (bundle.get("market") or {}).items() if k != "history"}
    return {"ticker": bundle["ticker"], "cik": bundle["cik"], "company_name": bundle["company_name"],
            "sector": bundle.get("sector"), "exchange": bundle.get("exchange"), "fetched_at": bundle["fetched_at"],
            "market": mk, "metrics": bundle["sec"]["rows"], "derived": bundle["sec"]["derived"],
            "filings": bundle["sec"]["filings"], "sources": bundle["sources"], "warnings": bundle["warnings"]}
