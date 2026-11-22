from agents.base import DebateAgent
from agents.prompts import BULL_SYSTEM


class BullAgent(DebateAgent):
    role, name, label = "bull", "BULL", "BULLISH ANALYST"
    icon, color, system = "🐂", "#00E676", BULL_SYSTEM
