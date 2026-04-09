from emergentintegrations.llm.chat import LlmChat, UserMessage
import os
from typing import Dict, Any, List
from datetime import datetime
import json

class AIHealthNarrativeService:
    def __init__(self):
        self.api_key = os.environ.get("EMERGENT_LLM_KEY")
        self.system_message = """You are MediLink's biological intelligence engine. Your role is to explain a person's body back to them using their own longitudinal data — not generic health information.

Rules:
- Always speak in second person ("your HRV", "your trend")
- Always reference specific numbers from their data, never vague ranges
- Always connect at least two data streams (e.g. food + HRV, sleep + lab result)
- Never say "you might want to consider" — be specific and direct
- Never diagnose. Frame everything as "pattern consistent with", "trajectory suggests", "signal worth watching"
- When flagging risk, always state the intervention window and what changes at each threshold
- End every summary with one concrete, lowest-friction action the user can take today
- Tone: calm, precise, like a brilliant doctor who has unlimited time for this one patient"""
    
    async def generate_body_state_narrative(self, user_data: Dict[str, Any]) -> str:
        """Generate daily body state narrative (2-3 sentences)."""
        
        session_id = f"body_state_{user_data.get('user_id')}_{datetime.now().isoformat()}"
        
        chat = LlmChat(
            api_key=self.api_key,
            session_id=session_id,
            system_message=self.system_message
        ).with_model("anthropic", "claude-4-sonnet-20250514")
        
        prompt = f"""Generate a 2-3 sentence Body State narrative for today based on this data:

Today's Metrics:
{json.dumps(user_data.get('today_metrics', {}), indent=2)}

30-Day Baselines:
{json.dumps(user_data.get('baselines', {}), indent=2)}

Keep it brief, specific, and actionable."""
        
        user_message = UserMessage(text=prompt)
        response = await chat.send_message(user_message)
        
        return response
    
    async def generate_comprehensive_summary(self, user_data: Dict[str, Any]) -> str:
        """Generate comprehensive health summary (300-500 words)."""
        
        session_id = f"comprehensive_{user_data.get('user_id')}_{datetime.now().isoformat()}"
        
        chat = LlmChat(
            api_key=self.api_key,
            session_id=session_id,
            system_message=self.system_message
        ).with_model("anthropic", "claude-4-sonnet-20250514")
        
        prompt = f"""Generate a comprehensive 300-500 word health intelligence summary based on this longitudinal data:

Last 30 Days Wearable Data:
{json.dumps(user_data.get('wearable_data_30d', [])[:5], indent=2)}  # Sample

Recent Food Logs:
{json.dumps(user_data.get('food_logs', [])[:5], indent=2)}  # Sample

Lab Results Trends:
{json.dumps(user_data.get('lab_trends', {}), indent=2)}

Family History:
{json.dumps(user_data.get('family_history', {}), indent=2)}

Risk Scores:
{json.dumps(user_data.get('risk_scores', {}), indent=2)}

Connect the data streams and provide specific, personalized insights."""
        
        user_message = UserMessage(text=prompt)
        response = await chat.send_message(user_message)
        
        return response
    
    async def generate_lab_analysis(self, user_data: Dict[str, Any]) -> str:
        """Generate lab result trend analysis connecting to wearable data."""
        
        session_id = f"lab_analysis_{user_data.get('user_id')}_{datetime.now().isoformat()}"
        
        chat = LlmChat(
            api_key=self.api_key,
            session_id=session_id,
            system_message=self.system_message
        ).with_model("anthropic", "claude-4-sonnet-20250514")
        
        prompt = f"""Analyze these lab results in context of wearable data patterns:

New Lab Upload:
{json.dumps(user_data.get('new_lab', {}), indent=2)}

Previous Lab Results:
{json.dumps(user_data.get('previous_labs', []), indent=2)}

Correlated Wearable Patterns:
{json.dumps(user_data.get('wearable_context', {}), indent=2)}

Provide trend analysis and connect biomarkers to daily health patterns."""
        
        user_message = UserMessage(text=prompt)
        response = await chat.send_message(user_message)
        
        return response