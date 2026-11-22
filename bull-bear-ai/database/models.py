from dataclasses import dataclass


@dataclass
class DebateRecord:
    id: int
    ticker: str
    company_name: str
    created_at: str
    mode: str
    bull_score: int
    bear_score: int
    winner: str
