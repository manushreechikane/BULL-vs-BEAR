import html
from datetime import datetime, timezone

_ALLOWED_URLS = ("https://www.sec.gov/", "https://data.sec.gov/", "https://finance.yahoo.com/")


def esc(v) -> str:
    """HTML-escape; also neutralises '$' so Streamlit's markdown never treats it as LaTeX."""
    s = "" if v is None else str(v)
    return html.escape(s).replace("\n", " ").replace("$", "&#36;")


def compact(markup: str) -> str:
    """Collapse multi-line HTML to one line so markdown doesn't split the block."""
    return "".join(line.strip() for line in markup.splitlines())


def safe_url(url):
    return url if isinstance(url, str) and url.startswith(_ALLOWED_URLS) else None


def utc_now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")


def fmt_money(v, unit="USD") -> str:
    if v is None:
        return "N/A"
    if unit == "USD/shares":
        return f"${v:,.2f}"
    a, sign = abs(v), "-" if v < 0 else ""
    for div, suf in ((1e12, "T"), (1e9, "B"), (1e6, "M")):
        if a >= div:
            return f"{sign}${a / div:,.2f}{suf}"
    return f"{sign}${a:,.0f}"


def fmt_pct(v, d=1, plus=False) -> str:
    if v is None:
        return "N/A"
    return f"{v:+.{d}f}%" if plus else f"{v:.{d}f}%"


def fmt_num(v, d=2) -> str:
    return "N/A" if v is None else f"{v:,.{d}f}"
