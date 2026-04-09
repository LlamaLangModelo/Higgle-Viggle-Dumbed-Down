"""Seed data generator for MediLink demo."""
import random
from datetime import datetime, timedelta, timezone
import uuid


def generate_mock_wearable_data(user_id: str, days: int = 90):
    """Generate realistic mock wearable data for the given number of days."""
    data = []
    base_hrv = random.uniform(38, 55)
    base_resting_hr = random.uniform(58, 72)
    base_vo2_max = random.uniform(35, 48)
    base_spo2 = random.uniform(96, 99)
    base_sleep = random.randint(360, 480)

    for i in range(days):
        timestamp = datetime.now(timezone.utc) - timedelta(days=days - i - 1)

        # Add realistic daily variation
        hrv = round(base_hrv + random.gauss(0, 8), 1)
        resting_hr = round(base_resting_hr + random.gauss(0, 4), 1)
        vo2_max = round(base_vo2_max + random.gauss(0, 1.5), 1)
        sleep_total = max(180, int(base_sleep + random.gauss(0, 45)))
        sleep_deep = max(30, int(sleep_total * random.uniform(0.15, 0.25)))
        sleep_rem = max(30, int(sleep_total * random.uniform(0.18, 0.28)))
        sleep_interruptions = random.randint(0, 5)
        spo2 = min(100, round(base_spo2 + random.gauss(0, 0.8), 1))
        steps = max(500, int(random.gauss(7500, 3000)))
        bp_systolic = round(random.gauss(118, 8), 0)
        bp_diastolic = round(random.gauss(76, 5), 0)
        mood = max(1, min(10, int(random.gauss(6.5, 1.5))))

        # Add gradual trends (simulate slight decline or improvement)
        trend_factor = i / days
        hrv += trend_factor * random.uniform(-3, 2)
        resting_hr += trend_factor * random.uniform(-1, 2)

        data.append({
            "id": str(uuid.uuid4()),
            "user_id": user_id,
            "timestamp": timestamp.isoformat(),
            "source": "mock_device",
            "hrv_ms": max(10, round(hrv, 1)),
            "resting_hr": max(40, round(resting_hr, 1)),
            "vo2_max": max(20, round(vo2_max, 1)),
            "sleep_total_min": sleep_total,
            "sleep_deep_min": sleep_deep,
            "sleep_rem_min": sleep_rem,
            "sleep_interruptions": sleep_interruptions,
            "spo2_pct": max(90, min(100, spo2)),
            "steps": steps,
            "bp_systolic": max(90, bp_systolic),
            "bp_diastolic": max(55, bp_diastolic),
            "mood_score": mood
        })

    return data


def generate_mock_food_logs(user_id: str, days: int = 14):
    """Generate realistic mock food logs."""
    meals = [
        {"desc": "Oatmeal with berries and honey", "type": "breakfast", "cal": 350, "p": 12, "c": 55, "f": 8, "fi": 6},
        {"desc": "Greek yogurt with granola", "type": "breakfast", "cal": 280, "p": 18, "c": 35, "f": 9, "fi": 3},
        {"desc": "Scrambled eggs with toast", "type": "breakfast", "cal": 420, "p": 22, "c": 30, "f": 24, "fi": 2},
        {"desc": "Grilled chicken salad", "type": "lunch", "cal": 450, "p": 38, "c": 20, "f": 22, "fi": 5},
        {"desc": "Turkey sandwich on whole wheat", "type": "lunch", "cal": 520, "p": 28, "c": 45, "f": 18, "fi": 6},
        {"desc": "Brown rice bowl with salmon", "type": "lunch", "cal": 580, "p": 35, "c": 55, "f": 20, "fi": 4},
        {"desc": "Grilled salmon with vegetables", "type": "dinner", "cal": 520, "p": 42, "c": 25, "f": 22, "fi": 7},
        {"desc": "Pasta with marinara and chicken", "type": "dinner", "cal": 650, "p": 35, "c": 70, "f": 18, "fi": 5},
        {"desc": "Stir-fry with tofu and brown rice", "type": "dinner", "cal": 480, "p": 22, "c": 55, "f": 16, "fi": 8},
        {"desc": "Mixed nuts and dried fruit", "type": "snack", "cal": 210, "p": 6, "c": 18, "f": 14, "fi": 3},
        {"desc": "Apple with almond butter", "type": "snack", "cal": 250, "p": 7, "c": 28, "f": 14, "fi": 5},
    ]

    data = []
    for i in range(days):
        timestamp_base = datetime.now(timezone.utc) - timedelta(days=days - i - 1)
        daily_meals = random.sample(meals, random.randint(2, 4))

        for meal in daily_meals:
            hour = {"breakfast": 8, "lunch": 12, "dinner": 19, "snack": 15}.get(meal["type"], 12)
            timestamp = timestamp_base.replace(hour=hour, minute=random.randint(0, 59))

            data.append({
                "id": str(uuid.uuid4()),
                "user_id": user_id,
                "timestamp": timestamp.isoformat(),
                "meal_description": meal["desc"],
                "meal_type": meal["type"],
                "calories": meal["cal"] + random.randint(-30, 30),
                "protein_g": meal["p"] + random.randint(-3, 3),
                "carbs_g": meal["c"] + random.randint(-5, 5),
                "fat_g": meal["f"] + random.randint(-3, 3),
                "fiber_g": meal["fi"] + random.randint(-1, 1),
                "glycemic_index": random.randint(30, 75),
                "glycemic_load": random.randint(5, 25)
            })

    return data


def generate_mock_lab_results(user_id: str):
    """Generate mock lab results at different time points."""
    results = []

    for months_ago in [6, 3, 0]:
        timestamp = datetime.now(timezone.utc) - timedelta(days=months_ago * 30)

        # Simulate slight trends
        glucose_base = 92 + months_ago * 0.5
        hba1c_base = 5.3 + months_ago * 0.02

        results.append({
            "id": str(uuid.uuid4()),
            "user_id": user_id,
            "upload_date": timestamp.isoformat(),
            "file_url": None,
            "ocr_raw_text": "Mock lab report",
            "parsed_biomarkers": {
                "fasting_glucose": round(glucose_base + random.gauss(0, 3), 1),
                "hba1c": round(hba1c_base + random.gauss(0, 0.1), 1),
                "ldl": round(105 + random.gauss(0, 10), 1),
                "hdl": round(55 + random.gauss(0, 5), 1),
                "triglycerides": round(95 + random.gauss(0, 15), 1),
                "total_cholesterol": round(180 + random.gauss(0, 12), 1),
                "hscrp": round(1.0 + random.gauss(0, 0.4), 2),
                "tsh": round(2.1 + random.gauss(0, 0.5), 2),
                "vitamin_d": round(42 + random.gauss(0, 8), 1),
                "ferritin": round(80 + random.gauss(0, 15), 1),
            }
        })

    return results
