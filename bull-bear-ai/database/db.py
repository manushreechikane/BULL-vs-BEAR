"""SQLite debate history. Stores the full result JSON (incl. transcript) so any past debate can be reopened."""
import json
import sqlite3
from contextlib import closing

from config import settings
from database.models import DebateRecord

_SCHEMA = """CREATE TABLE IF NOT EXISTS debates (
  id INTEGER PRIMARY KEY AUTOINCREMENT, ticker TEXT NOT NULL, company_name TEXT, created_at TEXT,
  mode TEXT, bull_score INTEGER, bear_score INTEGER, winner TEXT, result_json TEXT NOT NULL)"""


def _conn(path=None):
    return sqlite3.connect(str(path or settings.DB_PATH))


def init_db(path=None):
    with closing(_conn(path)) as c:
        c.execute(_SCHEMA)
        c.commit()


def save_debate(result: dict, path=None) -> int:
    j = result["judge"]
    with closing(_conn(path)) as c:
        cur = c.execute(
            "INSERT INTO debates (ticker,company_name,created_at,mode,bull_score,bear_score,winner,result_json) "
            "VALUES (?,?,?,?,?,?,?,?)",
            (result["ticker"], result["company_name"], result["created_at"], result["mode"], j["bull_score"],
             j["bear_score"], j["winner"], json.dumps(result, default=str)))
        c.commit()
        return cur.lastrowid


def list_debates(limit=20, path=None):
    with closing(_conn(path)) as c:
        rows = c.execute("SELECT id,ticker,company_name,created_at,mode,bull_score,bear_score,winner "
                         "FROM debates ORDER BY id DESC LIMIT ?", (limit,)).fetchall()
    return [DebateRecord(*r) for r in rows]


def get_debate(debate_id: int, path=None):
    with closing(_conn(path)) as c:
        row = c.execute("SELECT result_json FROM debates WHERE id=?", (debate_id,)).fetchone()
    return json.loads(row[0]) if row else None


def delete_debate(debate_id: int, path=None):
    with closing(_conn(path)) as c:
        c.execute("DELETE FROM debates WHERE id=?", (debate_id,))
        c.commit()
