"""SEC EDGAR client: ticker->CIK, submissions, XBRL company facts and filing documents.

Fair-access: descriptive User-Agent (SEC_USER_AGENT), throttled requests (<10/s),
on-disk caching, retry/backoff, stale-cache fallback.
"""
import hashlib
import json
import threading
import time
from collections import defaultdict

import requests

from config import settings


class SECError(Exception):
    pass


TTL_TICKERS, TTL_SUBS, TTL_FACTS, TTL_DOC = 24 * 3600, 3 * 3600, 12 * 3600, 7 * 24 * 3600
FORM_LIMITS = {"10-K": 2, "10-Q": 3, "8-K": 5}
TICKERS_URL = "https://www.sec.gov/files/company_tickers.json"


class SECClient:
    _lock = threading.Lock()
    _last_call = 0.0

    def __init__(self):
        self.headers = {"User-Agent": settings.sec_user_agent()}

    # ---- transport -------------------------------------------------
    def _throttle(self):
        with SECClient._lock:
            wait = settings.SEC_MIN_INTERVAL - (time.monotonic() - SECClient._last_call)
            if wait > 0:
                time.sleep(wait)
            SECClient._last_call = time.monotonic()

    def _get(self, url: str, ttl: int, as_json: bool = True):
        path = settings.CACHE_DIR / (hashlib.sha1(url.encode()).hexdigest() + ".cache")
        have_cache = path.exists()
        if have_cache and time.time() - path.stat().st_mtime < ttl:
            txt = path.read_text(encoding="utf-8")
            return json.loads(txt) if as_json else txt
        last_err = "unknown error"
        for attempt in range(4):
            self._throttle()
            try:
                r = requests.get(url, headers=self.headers, timeout=30)
            except requests.RequestException as exc:
                last_err = str(exc)
                time.sleep(1.5 * (attempt + 1))
                continue
            if r.status_code == 200:
                txt = r.content.decode("utf-8", errors="replace")
                tmp = path.with_suffix(".tmp")
                tmp.write_text(txt, encoding="utf-8")
                tmp.replace(path)
                return json.loads(txt) if as_json else txt
            if r.status_code == 404:
                raise SECError(f"Not found at SEC: {url}")
            if r.status_code == 403:
                last_err = "HTTP 403 (SEC blocked the request - set a proper SEC_USER_AGENT with contact email)"
                break
            last_err = f"HTTP {r.status_code}"
            time.sleep(2 * (attempt + 1))
        if have_cache:  # stale data is better than none; caller sees fetched_at via cache age
            txt = path.read_text(encoding="utf-8")
            return json.loads(txt) if as_json else txt
        raise SECError(f"SEC request failed: {last_err}")

    # ---- endpoints -------------------------------------------------
    def lookup(self, ticker: str):
        data = self._get(TICKERS_URL, TTL_TICKERS)
        for row in data.values():
            if str(row.get("ticker", "")).upper() == ticker.upper():
                return {"cik": int(row["cik_str"]), "ticker": row["ticker"], "title": row["title"]}
        return None

    def submissions(self, cik: int) -> dict:
        return self._get(f"https://data.sec.gov/submissions/CIK{cik:010d}.json", TTL_SUBS)

    def company_facts(self, cik: int) -> dict:
        return self._get(f"https://data.sec.gov/api/xbrl/companyfacts/CIK{cik:010d}.json", TTL_FACTS)

    def document_text(self, url: str) -> str:
        return self._get(url, TTL_DOC, as_json=False)

    # ---- helpers ---------------------------------------------------
    @staticmethod
    def filing_index_url(cik: int, accession: str) -> str:
        return f"https://www.sec.gov/Archives/edgar/data/{int(cik)}/{accession.replace('-', '')}/"

    @staticmethod
    def filing_doc_url(cik: int, accession: str, doc: str) -> str:
        return f"https://www.sec.gov/Archives/edgar/data/{int(cik)}/{accession.replace('-', '')}/{doc}"

    def recent_filings(self, subs: dict, cik: int, limits=None) -> list:
        limits = limits or FORM_LIMITS
        r = (subs.get("filings") or {}).get("recent") or {}
        n = len(r.get("accessionNumber", []))
        counts, out = defaultdict(int), []
        for i in range(n):
            form = r["form"][i]
            if form in limits and counts[form] < limits[form]:
                acc, doc = r["accessionNumber"][i], r["primaryDocument"][i]
                out.append({
                    "form": form,
                    "filed": r["filingDate"][i],
                    "report_date": (r.get("reportDate") or [""] * n)[i] or None,
                    "accession": acc,
                    "items": (r.get("items") or [""] * n)[i] or None,
                    "url": self.filing_doc_url(cik, acc, doc) if doc else self.filing_index_url(cik, acc),
                    "index_url": self.filing_index_url(cik, acc),
                })
                counts[form] += 1
        return out
