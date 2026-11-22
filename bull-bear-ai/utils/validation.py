import re

_TICKER_RE = re.compile(r"^[A-Z]{1,6}(-[A-Z]{1,2})?$")


def normalize_ticker(raw: str) -> str:
    return (raw or "").strip().upper().replace(".", "-")


def is_valid_ticker(ticker: str) -> bool:
    return bool(_TICKER_RE.match(ticker or ""))
