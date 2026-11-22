"""LLM transport (Anthropic Claude), JSON parsing/retry, and the shared agent base class."""
import json
import re
import time

from agents import prompts, schemas
from config import settings


class AgentError(Exception):
    pass


class ClaudeLLM:
    """Thin wrapper around the Anthropic Messages API with retry/backoff."""

    def __init__(self):
        key = settings.anthropic_api_key()
        if not key:
            raise AgentError("ANTHROPIC_API_KEY is not set. Add it to .env or Streamlit secrets.")
        import anthropic
        self._a = anthropic
        self.client = anthropic.Anthropic(api_key=key, max_retries=0, timeout=120)

    def complete(self, system: str, user: str, max_tokens: int):
        a, delay, err = self._a, 3, None
        for _ in range(4):
            try:
                resp = self.client.messages.create(model=settings.model(), max_tokens=max_tokens, system=system,
                                                   messages=[{"role": "user", "content": user}])
                text = "".join(b.text for b in resp.content if getattr(b, "type", "") == "text")
                return text, resp.stop_reason
            except a.AuthenticationError as e:
                raise AgentError("Anthropic rejected the API key.") from e
            except a.BadRequestError as e:
                raise AgentError(f"Anthropic rejected the request: {e}") from e
            except (a.RateLimitError, a.APIConnectionError) as e:
                err = e
            except a.APIStatusError as e:
                if e.status_code >= 500:
                    err = e
                else:
                    raise AgentError(f"Anthropic API error {e.status_code}: {e.message}") from e
            time.sleep(delay)
            delay *= 2
        raise AgentError(f"Anthropic API unavailable after retries: {err}")


def parse_json(text: str) -> dict:
    t = re.sub(r"^```(?:json)?\s*|\s*```$", "", text.strip())
    i, j = t.find("{"), t.rfind("}")
    if i == -1 or j <= i:
        raise ValueError("no JSON object found")
    return json.loads(t[i:j + 1])


def ask_json(llm, system, user, max_tokens, validator):
    last, prompt, tokens = None, user, max_tokens
    for _ in range(3):
        text, stop = llm.complete(system, prompt, tokens)
        try:
            return validator(parse_json(text))
        except (ValueError, KeyError, TypeError) as e:
            last = e
            if stop == "max_tokens":
                tokens = int(tokens * 1.6)
            prompt = (user + f"\n\nYour previous reply was rejected ({e}). Reply again with ONLY one valid JSON "
                      "object matching the schema - no markdown fences, no commentary. Keep it concise.")
    raise AgentError(f"Model returned malformed output after retries: {last}")


TOKENS = {"opening": 1200, "evidence": 3500, "cross": 2500, "closing": 1800}


class DebateAgent:
    role = name = label = icon = color = system = ""

    def __init__(self, llm):
        self.llm = llm

    def speak(self, round_key, mode, ctx, transcript):
        user = prompts.build_user_prompt(self.role, round_key, mode, ctx, transcript)
        clean = lambda d: schemas.CLEANERS[round_key](d, self.role, ctx["sources_by_id"], mode)
        return ask_json(self.llm, self.system, user, TOKENS[round_key], clean)
