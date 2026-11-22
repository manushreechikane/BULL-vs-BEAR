from agents import prompts, schemas
from agents.base import ask_json


class JudgeAgent:
    name, label, icon, color = "THE JUDGE", "INDEPENDENT AI JUDGE", "⚖️", "#A78BFA"

    def __init__(self, llm):
        self.llm = llm

    def evaluate(self, mode, ctx, transcript) -> dict:
        user = prompts.build_judge_prompt(mode, ctx, transcript)
        return ask_json(self.llm, prompts.JUDGE_SYSTEM, user, 5000,
                        lambda d: schemas.clean_judge(d, ctx["sources_by_id"]))
