"""Market data via yfinance (Yahoo Finance). NOT an official exchange feed; may be delayed."""
import math
from datetime import datetime, timezone

PERIODS = {"1M": 21, "3M": 63, "6M": 126, "1Y": 252, "3Y": 756, "5Y": 1260}
DATA_NOTE = ("Market data from Yahoo Finance via yfinance. It may be delayed or incomplete and is "
             "not an official exchange feed or guaranteed real-time data.")


class MarketDataError(Exception):
    pass


def _f(v):
    try:
        x = float(v)
        return None if math.isnan(x) or math.isinf(x) else x
    except (TypeError, ValueError):
        return None


def get_market_data(ticker: str) -> dict:
    import yfinance as yf
    t = yf.Ticker(ticker)
    try:
        hist = t.history(period="5y", interval="1d")
    except Exception as exc:  # network / yfinance errors
        raise MarketDataError(f"yfinance request failed: {exc}") from exc
    if hist is None or hist.empty:
        raise MarketDataError(f"No price history returned for {ticker}.")
    if getattr(hist.index, "tz", None) is not None:
        hist.index = hist.index.tz_localize(None)
    close = hist["Close"].dropna()
    last = _f(close.iloc[-1])
    prev = _f(close.iloc[-2]) if len(close) > 1 else None
    info = {}
    try:
        info = t.info or {}
    except Exception:
        info = {}
    yr = hist.tail(252)
    perf = {}
    for label, n in PERIODS.items():
        if len(close) > n:
            perf[label] = (last / float(close.iloc[-1 - n]) - 1) * 100
    return {
        "price": last,
        "previous_close": prev,
        "change_pct": ((last / prev - 1) * 100) if last and prev else None,
        "market_cap": _f(info.get("marketCap")),
        "pe_ratio": _f(info.get("trailingPE")),
        "beta": _f(info.get("beta")),
        "high_52w": _f(yr["High"].max()),
        "low_52w": _f(yr["Low"].min()),
        "currency": info.get("currency", "USD"),
        "name": info.get("longName") or info.get("shortName"),
        "sector": info.get("sector"),
        "exchange": info.get("fullExchangeName") or info.get("exchange"),
        "perf_pct": perf,
        "as_of": str(close.index[-1].date()),
        "fetched_at": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
        "note": DATA_NOTE,
        "history": hist,
    }
