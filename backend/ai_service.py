"""
AI Health Narrative Service for MediLink.

Supports two modes:
  1. Emergent LLM Key (EMERGENT_LLM_KEY) — works on Emergent platform via emergentintegrations
  2. Standard Anthropic SDK (ANTHROPIC_API_KEY) — works locally with your own Claude API key

Set one of these in /app/backend/.env:
  - EMERGENT_LLM_KEY=sk-emergent-...   (Emergent platform)
  - ANTHROPIC_API_KEY=sk-ant-...        (local / self-hosted)
"""
import os
import json
from typing import Dict, Any
from datetime import datetime

SYSTEM_MESSAGE = """You are MediLink's biological intelligence engine. Your role is to explain a person's body back to them using their own longitudinal data — not generic health information.

Rules:
- Always speak in second person ("your HRV", "your trend")
- Always reference specific numbers from their data, never vague ranges
- Always connect at least two data streams (e.g. food + HRV, sleep + lab result)
- Never say "you might want to consider" — be specific and direct
- Never diagnose. Frame everything as "pattern consistent with", "trajectory suggests", "signal worth watching"
- When flagging risk, always state the intervention window and what changes at each threshold
- End every summary with one concrete, lowest-friction action the user can take today
- Tone: calm, precise, like a brilliant doctor who has unlimited time for this one patient"""


def _get_mode():
    """Detect which API mode to use based on available env vars."""
    if os.environ.get("EMERGENT_LLM_KEY"):
        return "emergent"
    if os.environ.get("ANTHROPIC_API_KEY"):
        return "anthropic"
    return None


class AIHealthNarrativeService:
    def __init__(self):
        self.mode = _get_mode()

    # ------------------------------------------------------------------ #
    #  Internal: call the correct backend
    # ------------------------------------------------------------------ #
    async def _call_llm(self, prompt: str) -> str:
        if self.mode == "emergent":
            return await self._call_emergent(prompt)
        elif self.mode == "anthropic":
            return await self._call_anthropic(prompt)
        else:
            return ("Your health data is being analyzed. "
                    "Configure EMERGENT_LLM_KEY or ANTHROPIC_API_KEY in .env to enable AI narratives.")

    async def _call_emergent(self, prompt: str) -> str:
        """Call Claude via Emergent integrations library (platform only)."""
        from emergentintegrations.llm.chat import LlmChat, UserMessage

        session_id = f"medilink_{datetime.now().isoformat()}"
        chat = LlmChat(
            api_key=os.environ["EMERGENT_LLM_KEY"],
            session_id=session_id,
            system_message=SYSTEM_MESSAGE,
        ).with_model("anthropic", "claude-4-sonnet-20250514")

        response = await chat.send_message(UserMessage(text=prompt))
        return response

    async def _call_anthropic(self, prompt: str) -> str:
        """Call Claude via the official Anthropic Python SDK (works locally)."""
        import anthropic

        client = anthropic.AsyncAnthropic(api_key=os.environ["ANTHROPIC_API_KEY"])
        message = await client.messages.create(
            model="claude-sonnet-4-20250514",
            max_tokens=1024,
            system=SYSTEM_MESSAGE,
            messages=[{"role": "user", "content": prompt}],
        )
        return message.content[0].text

    # ------------------------------------------------------------------ #
    #  Public API (unchanged from the rest of the app)
    # ------------------------------------------------------------------ #
    async def generate_body_state_narrative(self, user_data: Dict[str, Any]) -> str:
        prompt = (
            "Generate a 2-3 sentence Body State narrative for today based on this data:\n\n"
            f"Today's Metrics:\n{json.dumps(user_data.get('today_metrics', {}), indent=2)}\n\n"
            f"30-Day Baselines:\n{json.dumps(user_data.get('baselines', {}), indent=2)}\n\n"
            "Keep it brief, specific, and actionable."
        )
        return await self._call_llm(prompt)

    async def generate_comprehensive_summary(self, user_data: Dict[str, Any]) -> str:
        prompt = (
            "Generate a comprehensive 300-500 word health intelligence summary based on this longitudinal data:\n\n"
            f"Last 30 Days Wearable Data (sample):\n{json.dumps(user_data.get('wearable_data_30d', [])[:5], indent=2)}\n\n"
            f"Recent Food Logs (sample):\n{json.dumps(user_data.get('food_logs', [])[:5], indent=2)}\n\n"
            f"Lab Results Trends:\n{json.dumps(user_data.get('lab_trends', {}), indent=2)}\n\n"
            f"Family History:\n{json.dumps(user_data.get('family_history', {}), indent=2)}\n\n"
            f"Risk Scores:\n{json.dumps(user_data.get('risk_scores', {}), indent=2)}\n\n"
            "Connect the data streams and provide specific, personalized insights."
        )
        return await self._call_llm(prompt)

    async def generate_lab_analysis(self, user_data: Dict[str, Any]) -> str:
        prompt = (
            "Analyze these lab results in context of wearable data patterns:\n\n"
            f"New Lab Upload:\n{json.dumps(user_data.get('new_lab', {}), indent=2)}\n\n"
            f"Previous Lab Results:\n{json.dumps(user_data.get('previous_labs', []), indent=2)}\n\n"
            f"Correlated Wearable Patterns:\n{json.dumps(user_data.get('wearable_context', {}), indent=2)}\n\n"
            "Provide trend analysis and connect biomarkers to daily health patterns."
        )
        return await self._call_llm(prompt)
