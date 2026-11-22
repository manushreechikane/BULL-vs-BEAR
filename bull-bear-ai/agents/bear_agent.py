from agents.base import DebateAgent
from agents.prompts import BEAR_SYSTEM


class BearAgent(DebateAgent):
    role, name, label = "bear", "BEAR", "BEARISH ANALYST"
    icon, color, system = "🐻", "#FF4757", BEAR_SYSTEM
