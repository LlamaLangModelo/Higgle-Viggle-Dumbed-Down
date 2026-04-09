from fastapi import FastAPI, APIRouter, Depends, HTTPException, status, UploadFile, File
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import httpx
from models import (
    User, UserCreate, UserLogin, Token,
    FoodLog, FoodLogCreate,
    WearableData, WearableDataCreate,
    LabResult, LabResultCreate,
    HealthEvent, HealthEventCreate,
    AISummary, AISummaryCreate,
    RiskScores, DashboardSummary
)
from auth import (
    get_password_hash, verify_password, create_access_token, get_current_user_email
)
from calculations import HealthCalculations
from ai_service import AIHealthNarrativeService
from ocr_service import OCRService
from seed_data import generate_mock_wearable_data, generate_mock_food_logs, generate_mock_lab_results
import statistics

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Services
ai_service = AIHealthNarrativeService()
ocr_service = OCRService()
health_calc = HealthCalculations()

# Create the main app
app = FastAPI(title="MediLink API")

# Create API router with /api prefix
api_router = APIRouter(prefix="/api")

# ==================== AUTH ROUTES ====================

@api_router.post("/auth/register", response_model=Token)
async def register(user_data: UserCreate):
    """Register a new user."""
    
    # Check if user exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    # Create user
    user_dict = user_data.model_dump()
    user_dict["id"] = str(uuid.uuid4())
    user_dict["password_hash"] = get_password_hash(user_dict.pop("password"))
    user_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.users.insert_one(user_dict)
    
    # Create access token
    access_token = create_access_token(data={"sub": user_data.email})
    
    return {"access_token": access_token, "token_type": "bearer"}

@api_router.post("/auth/login", response_model=Token)
async def login(login_data: UserLogin):
    """Login user."""
    
    user = await db.users.find_one({"email": login_data.email})
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password"
        )
    
    if not verify_password(login_data.password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password"
        )
    
    access_token = create_access_token(data={"sub": login_data.email})
    
    return {"access_token": access_token, "token_type": "bearer"}

@api_router.get("/auth/me", response_model=User)
async def get_current_user(current_user_email: str = Depends(get_current_user_email)):
    """Get current user profile."""
    
    user = await db.users.find_one({"email": current_user_email}, {"_id": 0, "password_hash": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if isinstance(user.get("created_at"), str):
        user["created_at"] = datetime.fromisoformat(user["created_at"])
    
    return user

@api_router.put("/auth/me")
async def update_user_profile(
    updates: dict,
    current_user_email: str = Depends(get_current_user_email)
):
    """Update user profile (e.g., family history)."""
    
    allowed_fields = ["name", "family_history", "dob", "sex"]
    update_data = {k: v for k, v in updates.items() if k in allowed_fields}
    
    if not update_data:
        raise HTTPException(status_code=400, detail="No valid fields to update")
    
    await db.users.update_one(
        {"email": current_user_email},
        {"$set": update_data}
    )
    
    return {"message": "Profile updated successfully"}

# ==================== FOOD LOG ROUTES ====================

@api_router.post("/food-logs", response_model=FoodLog)
async def create_food_log(
    food_log: FoodLogCreate,
    current_user_email: str = Depends(get_current_user_email)
):
    """Create a new food log entry."""
    
    user = await db.users.find_one({"email": current_user_email})
    
    log_dict = food_log.model_dump()
    log_dict["id"] = str(uuid.uuid4())
    log_dict["user_id"] = user["id"]
    log_dict["timestamp"] = datetime.now(timezone.utc).isoformat()
    
    await db.food_logs.insert_one(log_dict)
    
    log_dict["timestamp"] = datetime.fromisoformat(log_dict["timestamp"])
    return log_dict

@api_router.get("/food-logs", response_model=List[FoodLog])
async def get_food_logs(
    days: int = 7,
    current_user_email: str = Depends(get_current_user_email)
):
    """Get food logs for the current user."""
    
    user = await db.users.find_one({"email": current_user_email})
    
    start_date = datetime.now(timezone.utc) - timedelta(days=days)
    
    logs = await db.food_logs.find(
        {
            "user_id": user["id"],
            "timestamp": {"$gte": start_date.isoformat()}
        },
        {"_id": 0}
    ).sort("timestamp", -1).to_list(1000)
    
    for log in logs:
        if isinstance(log.get("timestamp"), str):
            log["timestamp"] = datetime.fromisoformat(log["timestamp"])
    
    return logs

@api_router.get("/food-logs/search")
async def search_food(query: str):
    """Search food database (Open Food Facts)."""
    
    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"https://world.openfoodfacts.org/cgi/search.pl",
                params={
                    "search_terms": query,
                    "search_simple": 1,
                    "action": "process",
                    "json": 1,
                    "page_size": 10
                }
            )
        
        if response.status_code == 200:
            data = response.json()
            products = []
            
            for product in data.get("products", [])[:10]:
                nutriments = product.get("nutriments", {})
                products.append({
                    "name": product.get("product_name", "Unknown"),
                    "brand": product.get("brands", ""),
                    "calories": nutriments.get("energy-kcal_100g", 0),
                    "protein_g": nutriments.get("proteins_100g", 0),
                    "carbs_g": nutriments.get("carbohydrates_100g", 0),
                    "fat_g": nutriments.get("fat_100g", 0),
                    "fiber_g": nutriments.get("fiber_100g", 0),
                })
            
            return {"results": products}
        
        return {"results": []}
    
    except Exception as e:
        logging.error(f"Food search error: {e}")
        return {"results": []}

# ==================== WEARABLE DATA ROUTES ====================

@api_router.post("/wearable-data", response_model=WearableData)
async def create_wearable_data(
    data: WearableDataCreate,
    current_user_email: str = Depends(get_current_user_email)
):
    """Create wearable data entry (for manual input or API sync)."""
    
    user = await db.users.find_one({"email": current_user_email})
    
    data_dict = data.model_dump()
    data_dict["id"] = str(uuid.uuid4())
    data_dict["user_id"] = user["id"]
    data_dict["timestamp"] = datetime.now(timezone.utc).isoformat()
    
    await db.wearable_data.insert_one(data_dict)
    
    data_dict["timestamp"] = datetime.fromisoformat(data_dict["timestamp"])
    return data_dict

@api_router.get("/wearable-data", response_model=List[WearableData])
async def get_wearable_data(
    days: int = 90,
    current_user_email: str = Depends(get_current_user_email)
):
    """Get wearable data for the current user."""
    
    user = await db.users.find_one({"email": current_user_email})
    
    start_date = datetime.now(timezone.utc) - timedelta(days=days)
    
    data = await db.wearable_data.find(
        {
            "user_id": user["id"],
            "timestamp": {"$gte": start_date.isoformat()}
        },
        {"_id": 0}
    ).sort("timestamp", -1).to_list(1000)
    
    for item in data:
        if isinstance(item.get("timestamp"), str):
            item["timestamp"] = datetime.fromisoformat(item["timestamp"])
    
    return data

# ==================== LAB RESULTS ROUTES ====================

@api_router.post("/lab-results", response_model=LabResult)
async def upload_lab_result(
    file: Optional[UploadFile] = File(None),
    current_user_email: str = Depends(get_current_user_email)
):
    """Upload and parse lab report."""
    
    user = await db.users.find_one({"email": current_user_email})
    
    ocr_result = None
    file_url = None
    
    if file:
        # Read file content
        file_content = await file.read()
        
        # Parse with OCR service
        ocr_result = ocr_service.parse_lab_report(file_content, file.content_type)
        
        # In production, would upload to storage and get URL
        file_url = f"mock_storage_url/{file.filename}"
    
    lab_dict = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "upload_date": datetime.now(timezone.utc).isoformat(),
        "file_url": file_url,
        "ocr_raw_text": ocr_result.get("raw_text") if ocr_result else None,
        "parsed_biomarkers": ocr_result.get("parsed_biomarkers") if ocr_result else {}
    }
    
    await db.lab_results.insert_one(lab_dict)
    
    lab_dict["upload_date"] = datetime.fromisoformat(lab_dict["upload_date"])
    
    # Generate AI analysis for this lab upload
    try:
        # Get previous labs for comparison
        previous_labs = await db.lab_results.find(
            {"user_id": user["id"]},
            {"_id": 0}
        ).sort("upload_date", -1).limit(5).to_list(5)
        
        # Get recent wearable data context
        wearable_context = await db.wearable_data.find(
            {"user_id": user["id"]},
            {"_id": 0}
        ).sort("timestamp", -1).limit(30).to_list(30)
        
        ai_context = {
            "user_id": user["id"],
            "new_lab": lab_dict,
            "previous_labs": previous_labs[1:] if len(previous_labs) > 1 else [],
            "wearable_context": {
                "avg_hrv": statistics.mean([w.get("hrv_ms", 0) for w in wearable_context if w.get("hrv_ms")]) if wearable_context else 0,
                "avg_sleep": statistics.mean([w.get("sleep_total_min", 0) for w in wearable_context if w.get("sleep_total_min")]) if wearable_context else 0
            }
        }
        
        lab_analysis = await ai_service.generate_lab_analysis(ai_context)
        
        # Store AI summary
        await db.ai_summaries.insert_one({
            "id": str(uuid.uuid4()),
            "user_id": user["id"],
            "generated_at": datetime.now(timezone.utc).isoformat(),
            "trigger_type": "lab_upload",
            "summary_text": lab_analysis,
            "risk_flags": {}
        })
        
    except Exception as e:
        logging.error(f"AI analysis error: {e}")
    
    return lab_dict

@api_router.get("/lab-results", response_model=List[LabResult])
async def get_lab_results(
    current_user_email: str = Depends(get_current_user_email)
):
    """Get all lab results for the current user."""
    
    user = await db.users.find_one({"email": current_user_email})
    
    labs = await db.lab_results.find(
        {"user_id": user["id"]},
        {"_id": 0}
    ).sort("upload_date", -1).to_list(1000)
    
    for lab in labs:
        if isinstance(lab.get("upload_date"), str):
            lab["upload_date"] = datetime.fromisoformat(lab["upload_date"])
    
    return labs

# ==================== AI SUMMARY ROUTES ====================

@api_router.post("/ai-summaries", response_model=AISummary)
async def generate_ai_summary(
    request: AISummaryCreate,
    current_user_email: str = Depends(get_current_user_email)
):
    """Generate AI health summary on-demand."""
    
    user = await db.users.find_one({"email": current_user_email})
    
    # Gather comprehensive user data
    wearable_data = await db.wearable_data.find(
        {"user_id": user["id"]},
        {"_id": 0}
    ).sort("timestamp", -1).limit(30).to_list(30)
    
    food_logs = await db.food_logs.find(
        {"user_id": user["id"]},
        {"_id": 0}
    ).sort("timestamp", -1).limit(20).to_list(20)
    
    labs = await db.lab_results.find(
        {"user_id": user["id"]},
        {"_id": 0}
    ).sort("upload_date", -1).limit(3).to_list(3)
    
    # Get risk scores
    risk_scores = await db.risk_scores.find_one(
        {"user_id": user["id"]},
        {"_id": 0},
        sort=[("calculated_at", -1)]
    )
    
    ai_context = {
        "user_id": user["id"],
        "wearable_data_30d": wearable_data,
        "food_logs": food_logs,
        "lab_trends": {
            "latest": labs[0].get("parsed_biomarkers") if labs else {},
            "previous": labs[1].get("parsed_biomarkers") if len(labs) > 1 else {}
        },
        "family_history": user.get("family_history", {}),
        "risk_scores": risk_scores if risk_scores else {}
    }
    
    # Generate summary based on trigger type
    if request.trigger_type == "on_demand":
        summary_text = await ai_service.generate_comprehensive_summary(ai_context)
    else:
        summary_text = await ai_service.generate_body_state_narrative(ai_context)
    
    summary_dict = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "trigger_type": request.trigger_type,
        "summary_text": summary_text,
        "risk_flags": {}
    }
    
    await db.ai_summaries.insert_one(summary_dict)
    
    summary_dict["generated_at"] = datetime.fromisoformat(summary_dict["generated_at"])
    return summary_dict

@api_router.get("/ai-summaries", response_model=List[AISummary])
async def get_ai_summaries(
    limit: int = 10,
    current_user_email: str = Depends(get_current_user_email)
):
    """Get AI summaries for the current user."""
    
    user = await db.users.find_one({"email": current_user_email})
    
    summaries = await db.ai_summaries.find(
        {"user_id": user["id"]},
        {"_id": 0}
    ).sort("generated_at", -1).limit(limit).to_list(limit)
    
    for summary in summaries:
        if isinstance(summary.get("generated_at"), str):
            summary["generated_at"] = datetime.fromisoformat(summary["generated_at"])
    
    return summaries

# ==================== DASHBOARD ROUTE ====================

@api_router.get("/dashboard", response_model=DashboardSummary)
async def get_dashboard(
    current_user_email: str = Depends(get_current_user_email)
):
    """Get dashboard summary with today's body state and key metrics."""
    
    user = await db.users.find_one({"email": current_user_email})
    
    # Get today's wearable data
    today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    today_data = await db.wearable_data.find_one(
        {
            "user_id": user["id"],
            "timestamp": {"$gte": today_start.isoformat()}
        },
        {"_id": 0},
        sort=[("timestamp", -1)]
    )
    
    # Get 30-day baseline
    thirty_days_ago = datetime.now(timezone.utc) - timedelta(days=30)
    baseline_data = await db.wearable_data.find(
        {
            "user_id": user["id"],
            "timestamp": {"$gte": thirty_days_ago.isoformat()}
        },
        {"_id": 0}
    ).to_list(1000)
    
    # Calculate baselines
    hrv_values = [d.get("hrv_ms") for d in baseline_data if d.get("hrv_ms")]
    hrv_baseline = health_calc.calculate_personal_baseline(hrv_values) if hrv_values else {"mean": 0}
    
    sleep_values = [d.get("sleep_total_min") for d in baseline_data if d.get("sleep_total_min")]
    sleep_baseline = health_calc.calculate_personal_baseline(sleep_values) if sleep_values else {"mean": 0}
    
    # Calculate HRV deviation
    current_hrv = today_data.get("hrv_ms", 0) if today_data else 0
    hrv_deviation = health_calc.calculate_deviation_from_baseline(
        current_hrv, hrv_baseline["mean"]
    ) if hrv_baseline["mean"] > 0 else {"deviation_pct": 0}
    
    # Calculate recovery score
    sleep_logs = [{"sleep_total_min": d.get("sleep_total_min", 0)} for d in baseline_data[-7:]]
    sleep_debt = health_calc.calculate_sleep_debt(sleep_logs)
    
    recovery_score = health_calc.calculate_recovery_score(
        hrv_deviation["deviation_pct"],
        sleep_debt
    )
    
    # Days since last lab
    last_lab = await db.lab_results.find_one(
        {"user_id": user["id"]},
        {"_id": 0},
        sort=[("upload_date", -1)]
    )
    
    days_since_last_lab = None
    if last_lab:
        lab_date = datetime.fromisoformat(last_lab["upload_date"]) if isinstance(last_lab["upload_date"], str) else last_lab["upload_date"]
        days_since_last_lab = (datetime.now(timezone.utc) - lab_date).days
    
    # Get or generate today's AI body state narrative
    today_summary = await db.ai_summaries.find_one(
        {
            "user_id": user["id"],
            "trigger_type": "daily",
            "generated_at": {"$gte": today_start.isoformat()}
        },
        {"_id": 0}
    )
    
    if not today_summary:
        # Generate new daily summary
        ai_context = {
            "user_id": user["id"],
            "today_metrics": today_data or {},
            "baselines": {
                "hrv": hrv_baseline,
                "sleep": sleep_baseline
            }
        }
        
        try:
            body_state = await ai_service.generate_body_state_narrative(ai_context)
        except Exception as e:
            logging.error(f"AI generation error: {e}")
            body_state = "Your health data is being analyzed. Check back soon for personalized insights."
    else:
        body_state = today_summary["summary_text"]
    
    return DashboardSummary(
        body_state_narrative=body_state,
        hrv_vs_baseline={
            "current": current_hrv,
            "baseline_mean": hrv_baseline["mean"],
            "deviation_pct": hrv_deviation["deviation_pct"]
        },
        sleep_quality={
            "last_night_min": today_data.get("sleep_total_min", 0) if today_data else 0,
            "baseline_mean": sleep_baseline["mean"],
            "deep_sleep_min": today_data.get("sleep_deep_min", 0) if today_data else 0,
            "rem_sleep_min": today_data.get("sleep_rem_min", 0) if today_data else 0
        },
        recovery_score=recovery_score,
        days_since_last_lab=days_since_last_lab,
        metric_tiles={
            "steps": today_data.get("steps", 0) if today_data else 0,
            "resting_hr": today_data.get("resting_hr", 0) if today_data else 0,
            "spo2": today_data.get("spo2_pct", 0) if today_data else 0
        }
    )

# ==================== RISK INTELLIGENCE ROUTES ====================

@api_router.get("/risk-scores", response_model=RiskScores)
async def get_risk_scores(
    current_user_email: str = Depends(get_current_user_email)
):
    """Calculate and return current risk scores."""
    
    user = await db.users.find_one({"email": current_user_email})
    
    # Get latest lab results
    labs = await db.lab_results.find(
        {"user_id": user["id"]},
        {"_id": 0}
    ).sort("upload_date", -1).limit(10).to_list(10)
    
    # Get wearable data
    wearable_data = await db.wearable_data.find(
        {"user_id": user["id"]},
        {"_id": 0}
    ).sort("timestamp", -1).limit(90).to_list(90)
    
    # Calculate diabetes risk
    glucose_readings = []
    hba1c_readings = []
    
    for lab in labs:
        biomarkers = lab.get("parsed_biomarkers", {})
        if biomarkers.get("fasting_glucose"):
            glucose_readings.append({
                "value": biomarkers["fasting_glucose"],
                "date": lab["upload_date"]
            })
        if biomarkers.get("hba1c"):
            hba1c_readings.append({
                "value": biomarkers["hba1c"],
                "date": lab["upload_date"]
            })
    
    diabetes_trajectory = health_calc.calculate_diabetes_trajectory(
        glucose_readings, hba1c_readings
    )
    
    # Calculate Framingham CVD risk
    cvd_risk = 0
    if labs:
        latest_biomarkers = labs[0].get("parsed_biomarkers", {})
        age = (datetime.now(timezone.utc).year - int(user["dob"][:4])) if user.get("dob") else 30
        
        if latest_biomarkers.get("total_cholesterol") and latest_biomarkers.get("hdl"):
            avg_bp = statistics.mean([w.get("bp_systolic", 120) for w in wearable_data if w.get("bp_systolic")]) if wearable_data else 120
            
            cvd_risk = health_calc.calculate_framingham_score(
                age=age,
                sex=user.get("sex", "male"),
                total_cholesterol=latest_biomarkers.get("total_cholesterol", 180),
                hdl=latest_biomarkers.get("hdl", 50),
                systolic_bp=avg_bp,
                is_smoker=False,
                has_diabetes=(diabetes_trajectory["risk_level"] == "high")
            )
    
    # Calculate autoimmune signal
    tsh_values = [lab.get("parsed_biomarkers", {}).get("tsh", 0) for lab in labs if lab.get("parsed_biomarkers", {}).get("tsh")]
    crp_values = [lab.get("parsed_biomarkers", {}).get("hscrp", 0) for lab in labs if lab.get("parsed_biomarkers", {}).get("hscrp")]
    hrv_values = [w.get("hrv_ms", 0) for w in wearable_data if w.get("hrv_ms")]
    
    autoimmune_signal = health_calc.calculate_autoimmune_signal(
        tsh_values, crp_values, hrv_values
    )
    
    risk_scores_dict = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "calculated_at": datetime.now(timezone.utc),
        "diabetes_risk_pct": diabetes_trajectory.get("years_to_threshold"),
        "cvd_framingham_10yr_pct": cvd_risk,
        "autoimmune_signal_score": autoimmune_signal["signal_score"],
        "neuro_signal_score": 0.0,  # Simplified for MVP
        "cancer_watch_flags": user.get("family_history", {})
    }
    
    # Store risk scores
    await db.risk_scores.insert_one({
        **risk_scores_dict,
        "calculated_at": risk_scores_dict["calculated_at"].isoformat()
    })
    
    return risk_scores_dict

# ==================== SEED DATA ROUTES ====================

@api_router.post("/seed-data")
async def seed_demo_data(
    current_user_email: str = Depends(get_current_user_email)
):
    """Seed demo data for the current user (wearable, food, labs)."""
    
    user = await db.users.find_one({"email": current_user_email})
    user_id = user["id"]
    
    # Clear existing data
    await db.wearable_data.delete_many({"user_id": user_id})
    await db.food_logs.delete_many({"user_id": user_id})
    await db.lab_results.delete_many({"user_id": user_id})
    await db.ai_summaries.delete_many({"user_id": user_id})
    await db.risk_scores.delete_many({"user_id": user_id})
    
    # Generate mock data
    wearable_data = generate_mock_wearable_data(user_id, days=90)
    food_logs = generate_mock_food_logs(user_id, days=14)
    lab_results = generate_mock_lab_results(user_id)
    
    # Insert into database
    if wearable_data:
        await db.wearable_data.insert_many(wearable_data)
    if food_logs:
        await db.food_logs.insert_many(food_logs)
    if lab_results:
        await db.lab_results.insert_many(lab_results)
    
    return {
        "message": "Demo data seeded successfully",
        "wearable_records": len(wearable_data),
        "food_logs": len(food_logs),
        "lab_results": len(lab_results)
    }

# ==================== WEARABLE CONNECTION ROUTES ====================

@api_router.get("/wearable/providers")
async def get_wearable_providers():
    """Get available wearable data providers."""
    return {
        "providers": [
            {
                "id": "google_fit",
                "name": "Google Fit",
                "description": "Sync data from Google Fit (Android / Web)",
                "status": "available",
                "auth_type": "oauth2",
                "metrics": ["steps", "heart_rate", "sleep", "blood_pressure", "spo2"]
            },
            {
                "id": "apple_health",
                "name": "Apple Health",
                "description": "Sync data from Apple HealthKit (iOS)",
                "status": "available",
                "auth_type": "oauth2",
                "metrics": ["steps", "heart_rate", "hrv", "sleep", "vo2_max", "spo2"]
            },
            {
                "id": "fitbit",
                "name": "Fitbit",
                "description": "Sync data from Fitbit devices",
                "status": "coming_soon",
                "auth_type": "oauth2",
                "metrics": ["steps", "heart_rate", "sleep", "spo2"]
            },
            {
                "id": "mock",
                "name": "Demo Data",
                "description": "Generate realistic mock wearable data for testing",
                "status": "available",
                "auth_type": "none",
                "metrics": ["all"]
            }
        ]
    }

@api_router.post("/wearable/connect/{provider_id}")
async def connect_wearable(
    provider_id: str,
    current_user_email: str = Depends(get_current_user_email)
):
    """Initiate wearable connection. For mock, seeds data immediately."""
    
    user = await db.users.find_one({"email": current_user_email})
    
    if provider_id == "mock":
        # Generate and store mock data
        wearable_data = generate_mock_wearable_data(user["id"], days=90)
        if wearable_data:
            await db.wearable_data.insert_many(wearable_data)
        
        # Store connection record
        await db.wearable_connections.update_one(
            {"user_id": user["id"], "provider": "mock"},
            {"$set": {
                "user_id": user["id"],
                "provider": "mock",
                "status": "connected",
                "connected_at": datetime.now(timezone.utc).isoformat(),
                "last_sync": datetime.now(timezone.utc).isoformat()
            }},
            upsert=True
        )
        
        return {
            "status": "connected",
            "provider": "mock",
            "records_synced": len(wearable_data),
            "message": "Demo wearable data loaded successfully"
        }
    
    elif provider_id == "google_fit":
        # In production: redirect to Google OAuth
        # For now, return the OAuth URL structure
        google_client_id = os.environ.get("GOOGLE_CLIENT_ID", "")
        redirect_uri = os.environ.get("GOOGLE_REDIRECT_URI", "")
        
        if not google_client_id:
            return {
                "status": "requires_setup",
                "provider": "google_fit",
                "message": "Google Fit requires OAuth setup. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in environment.",
                "setup_url": "https://console.cloud.google.com/apis/credentials",
                "scopes_needed": [
                    "https://www.googleapis.com/auth/fitness.activity.read",
                    "https://www.googleapis.com/auth/fitness.body.read",
                    "https://www.googleapis.com/auth/fitness.sleep.read",
                    "https://www.googleapis.com/auth/fitness.heart_rate.read",
                    "https://www.googleapis.com/auth/fitness.blood_pressure.read",
                    "https://www.googleapis.com/auth/fitness.oxygen_saturation.read"
                ]
            }
        
        auth_url = (
            f"https://accounts.google.com/o/oauth2/auth?"
            f"client_id={google_client_id}&"
            f"redirect_uri={redirect_uri}&"
            f"response_type=code&"
            f"scope=https://www.googleapis.com/auth/fitness.activity.read "
            f"https://www.googleapis.com/auth/fitness.body.read "
            f"https://www.googleapis.com/auth/fitness.sleep.read "
            f"https://www.googleapis.com/auth/fitness.heart_rate.read "
            f"https://www.googleapis.com/auth/fitness.blood_pressure.read "
            f"https://www.googleapis.com/auth/fitness.oxygen_saturation.read&"
            f"access_type=offline"
        )
        
        return {
            "status": "redirect",
            "provider": "google_fit",
            "auth_url": auth_url,
            "message": "Redirect user to auth_url to authorize Google Fit access"
        }
    
    elif provider_id == "apple_health":
        return {
            "status": "requires_setup",
            "provider": "apple_health",
            "message": "Apple HealthKit requires iOS app with HealthKit entitlement. Data can be exported and uploaded manually.",
            "manual_upload_supported": True
        }
    
    else:
        raise HTTPException(status_code=400, detail=f"Unknown provider: {provider_id}")

@api_router.get("/wearable/connections")
async def get_wearable_connections(
    current_user_email: str = Depends(get_current_user_email)
):
    """Get current wearable connections for the user."""
    
    user = await db.users.find_one({"email": current_user_email})
    
    connections = await db.wearable_connections.find(
        {"user_id": user["id"]},
        {"_id": 0}
    ).to_list(10)
    
    return {"connections": connections}

@api_router.post("/wearable/disconnect/{provider_id}")
async def disconnect_wearable(
    provider_id: str,
    current_user_email: str = Depends(get_current_user_email)
):
    """Disconnect a wearable provider."""
    
    user = await db.users.find_one({"email": current_user_email})
    
    await db.wearable_connections.delete_one({
        "user_id": user["id"],
        "provider": provider_id
    })
    
    return {"status": "disconnected", "provider": provider_id}

# ==================== HEALTH EVENTS ROUTES ====================

@api_router.post("/health-events")
async def create_health_event(
    event: HealthEventCreate,
    current_user_email: str = Depends(get_current_user_email)
):
    """Create a health event entry."""
    
    user = await db.users.find_one({"email": current_user_email})
    
    event_dict = event.model_dump()
    event_dict["id"] = str(uuid.uuid4())
    event_dict["user_id"] = user["id"]
    event_dict["timestamp"] = datetime.now(timezone.utc).isoformat()
    event_dict["event_type"] = event_dict["event_type"].value if hasattr(event_dict["event_type"], 'value') else event_dict["event_type"]
    
    await db.health_events.insert_one(event_dict)
    
    event_dict["timestamp"] = datetime.fromisoformat(event_dict["timestamp"])
    return event_dict

@api_router.get("/health-events")
async def get_health_events(
    days: int = 30,
    current_user_email: str = Depends(get_current_user_email)
):
    """Get health events for the current user."""
    
    user = await db.users.find_one({"email": current_user_email})
    
    start_date = datetime.now(timezone.utc) - timedelta(days=days)
    
    events = await db.health_events.find(
        {
            "user_id": user["id"],
            "timestamp": {"$gte": start_date.isoformat()}
        },
        {"_id": 0}
    ).sort("timestamp", -1).to_list(100)
    
    return events

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
