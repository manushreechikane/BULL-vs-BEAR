"""Central configuration. Secrets are read lazily from env vars / .env / Streamlit secrets."""
import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

CACHE_DIR = BASE_DIR / ".cache"
STORAGE_DIR = BASE_DIR / "storage"
TRANSCRIPT_DIR = STORAGE_DIR / "transcripts"
DB_PATH = STORAGE_DIR / "debates.db"
for _d in (CACHE_DIR, STORAGE_DIR, TRANSCRIPT_DIR):
    _d.mkdir(parents=True, exist_ok=True)

DEFAULT_UA = "BullBearAI/1.0 (educational project; set SEC_USER_AGENT in .env)"
TIE_MARGIN = 2            # score difference <= this is declared a DRAW
SEC_MIN_INTERVAL = 0.15   # seconds between SEC requests (SEC limit is 10 req/s)


def _get(name: str, default: str = "") -> str:
    val = os.getenv(name)
    if val:
        return val
    try:
        import streamlit as st
        return str(st.secrets.get(name, default))
    except Exception:
        return default


def anthropic_api_key() -> str:
    return _get("ANTHROPIC_API_KEY")


def model() -> str:
    return _get("ANTHROPIC_MODEL", "claude-sonnet-5-5")


def sec_user_agent() -> str:
    return _get("SEC_USER_AGENT", DEFAULT_UA)


def sec_user_agent_is_configured() -> bool:
    ua = sec_user_agent()
    return ua != DEFAULT_UA and "@" in ua
