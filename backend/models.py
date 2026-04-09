from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import Optional, List, Dict, Any
from datetime import datetime
from enum import Enum

class SexEnum(str, Enum):
    MALE = "male"
    FEMALE = "female"
    OTHER = "other"

class MealTypeEnum(str, Enum):
    BREAKFAST = "breakfast"
    LUNCH = "lunch"
    DINNER = "dinner"
    SNACK = "snack"

class TriggerTypeEnum(str, Enum):
    DAILY = "daily"
    WEEKLY = "weekly"
    ON_DEMAND = "on_demand"
    LAB_UPLOAD = "lab_upload"

class EventTypeEnum(str, Enum):
    ILLNESS = "illness"
    MEDICATION_CHANGE = "medication_change"
    STRESS_EVENT = "stress_event"
    OTHER = "other"

# User Models
class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str
    dob: str
    sex: SexEnum
    family_history: Optional[Dict[str, Any]] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    email: EmailStr
    dob: str
    sex: SexEnum
    family_history: Optional[Dict[str, Any]] = None
    created_at: datetime

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None

# Food Log Models
class FoodLogCreate(BaseModel):
    meal_description: str
    meal_type: MealTypeEnum
    calories: Optional[float] = None
    protein_g: Optional[float] = None
    carbs_g: Optional[float] = None
    fat_g: Optional[float] = None
    fiber_g: Optional[float] = None
    glycemic_index: Optional[float] = None
    glycemic_load: Optional[float] = None

class FoodLog(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    timestamp: datetime
    meal_description: str
    meal_type: str
    calories: Optional[float] = None
    protein_g: Optional[float] = None
    carbs_g: Optional[float] = None
    fat_g: Optional[float] = None
    fiber_g: Optional[float] = None
    glycemic_index: Optional[float] = None
    glycemic_load: Optional[float] = None

# Wearable Data Models
class WearableDataCreate(BaseModel):
    source: str
    hrv_ms: Optional[float] = None
    resting_hr: Optional[float] = None
    vo2_max: Optional[float] = None
    sleep_total_min: Optional[int] = None
    sleep_deep_min: Optional[int] = None
    sleep_rem_min: Optional[int] = None
    sleep_interruptions: Optional[int] = None
    spo2_pct: Optional[float] = None
    steps: Optional[int] = None
    bp_systolic: Optional[float] = None
    bp_diastolic: Optional[float] = None
    mood_score: Optional[int] = Field(None, ge=1, le=10)

class WearableData(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    timestamp: datetime
    source: str
    hrv_ms: Optional[float] = None
    resting_hr: Optional[float] = None
    vo2_max: Optional[float] = None
    sleep_total_min: Optional[int] = None
    sleep_deep_min: Optional[int] = None
    sleep_rem_min: Optional[int] = None
    sleep_interruptions: Optional[int] = None
    spo2_pct: Optional[float] = None
    steps: Optional[int] = None
    bp_systolic: Optional[float] = None
    bp_diastolic: Optional[float] = None
    mood_score: Optional[int] = None

# Lab Results Models
class LabResultCreate(BaseModel):
    file_url: Optional[str] = None
    ocr_raw_text: Optional[str] = None
    parsed_biomarkers: Optional[Dict[str, Any]] = None

class LabResult(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    upload_date: datetime
    file_url: Optional[str] = None
    ocr_raw_text: Optional[str] = None
    parsed_biomarkers: Optional[Dict[str, Any]] = None

# Health Events Models
class HealthEventCreate(BaseModel):
    event_type: EventTypeEnum
    notes: Optional[str] = None

class HealthEvent(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    timestamp: datetime
    event_type: str
    notes: Optional[str] = None

# AI Summary Models
class AISummaryCreate(BaseModel):
    trigger_type: TriggerTypeEnum

class AISummary(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    generated_at: datetime
    trigger_type: str
    summary_text: str
    risk_flags: Optional[Dict[str, Any]] = None

# Risk Scores Models
class RiskScores(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    calculated_at: datetime
    diabetes_risk_pct: Optional[float] = None
    cvd_framingham_10yr_pct: Optional[float] = None
    autoimmune_signal_score: Optional[float] = None
    neuro_signal_score: Optional[float] = None
    cancer_watch_flags: Optional[Dict[str, Any]] = None

# Dashboard Summary Models
class DashboardSummary(BaseModel):
    body_state_narrative: str
    hrv_vs_baseline: Optional[Dict[str, Any]] = None
    sleep_quality: Optional[Dict[str, Any]] = None
    recovery_score: Optional[float] = None
    days_since_last_lab: Optional[int] = None
    metric_tiles: Dict[str, Any]

# Baseline Model
class Baseline(BaseModel):
    metric: str
    mean: float
    std: float
    window_days: int
    calculated_at: datetime