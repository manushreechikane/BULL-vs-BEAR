import json
from datetime import datetime, timezone

from config import settings


class TranscriptManager:
    def __init__(self, ticker: str, mode: str):
        self.ticker, self.mode = ticker, mode
        self.created_at = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
        self.entries = []

    def add(self, round_no, round_key, round_title, agent, content, seconds):
        self.entries.append({"round": round_no, "round_key": round_key, "round_title": round_title, "agent": agent,
                             "content": content, "seconds": round(seconds, 1),
                             "ts": datetime.now(timezone.utc).strftime("%H:%M:%S")})

    def save(self, result: dict):
        stamp = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
        path = settings.TRANSCRIPT_DIR / f"{self.ticker}_{stamp}.json"
        path.write_text(json.dumps(result, indent=2, default=str), encoding="utf-8")
        return path
