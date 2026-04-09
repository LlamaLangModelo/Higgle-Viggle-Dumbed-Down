from datetime import datetime, timedelta, timezone
from typing import Optional, Dict, Any, List
import statistics
import math

class HealthCalculations:
    @staticmethod
    def calculate_personal_baseline(values: List[float], window_days: int = 30) -> Dict[str, float]:
        """Calculate mean and standard deviation for a metric."""
        if not values or len(values) == 0:
            return {"mean": 0, "std": 0, "count": 0}
        
        mean = statistics.mean(values)
        std = statistics.stdev(values) if len(values) > 1 else 0
        
        return {
            "mean": round(mean, 2),
            "std": round(std, 2),
            "count": len(values)
        }
    
    @staticmethod
    def calculate_deviation_from_baseline(current_value: float, baseline_mean: float) -> Dict[str, Any]:
        """Calculate percentage deviation from baseline."""
        if baseline_mean == 0:
            return {"deviation_pct": 0, "status": "no_baseline"}
        
        deviation_pct = ((current_value - baseline_mean) / baseline_mean) * 100
        
        return {
            "deviation_pct": round(deviation_pct, 1),
            "status": "above" if deviation_pct > 0 else "below" if deviation_pct < 0 else "at_baseline"
        }
    
    @staticmethod
    def calculate_framingham_score(age: int, sex: str, total_cholesterol: float, 
                                   hdl: float, systolic_bp: float, 
                                   is_smoker: bool = False, has_diabetes: bool = False) -> float:
        """Calculate 10-year cardiovascular disease risk using Framingham Risk Score."""
        # Simplified Framingham calculation
        # This is a basic implementation - production would use complete algorithm
        
        points = 0
        
        # Age points
        if sex == "male":
            if age >= 70: points += 11
            elif age >= 60: points += 8
            elif age >= 50: points += 6
            elif age >= 40: points += 4
            else: points += 0
        else:  # female
            if age >= 70: points += 12
            elif age >= 60: points += 9
            elif age >= 50: points += 7
            elif age >= 40: points += 4
            else: points += 0
        
        # Cholesterol points
        if total_cholesterol >= 280: points += 3
        elif total_cholesterol >= 240: points += 2
        elif total_cholesterol >= 200: points += 1
        
        # HDL points (protective)
        if hdl >= 60: points -= 1
        elif hdl < 40: points += 2
        
        # Blood pressure points
        if systolic_bp >= 160: points += 2
        elif systolic_bp >= 140: points += 1
        
        # Risk factors
        if is_smoker: points += 2
        if has_diabetes: points += 2
        
        # Convert points to risk percentage (simplified)
        # Real Framingham uses lookup tables
        risk_pct = min(max(points * 2.5, 1), 99)
        
        return round(risk_pct, 1)
    
    @staticmethod
    def calculate_diabetes_trajectory(glucose_readings: List[Dict[str, Any]], 
                                     hba1c_readings: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Calculate diabetes risk trajectory from glucose and HbA1c trends."""
        if not glucose_readings and not hba1c_readings:
            return {
                "risk_level": "unknown",
                "trend": "insufficient_data",
                "years_to_threshold": None
            }
        
        # Check most recent values
        risk_level = "low"
        trend = "stable"
        
        if glucose_readings:
            latest_glucose = glucose_readings[-1].get("value", 0)
            if latest_glucose >= 126:
                risk_level = "high"
            elif latest_glucose >= 100:
                risk_level = "moderate"
        
        if hba1c_readings:
            latest_hba1c = hba1c_readings[-1].get("value", 0)
            if latest_hba1c >= 6.5:
                risk_level = "high"
            elif latest_hba1c >= 5.7:
                risk_level = "moderate"
        
        # Calculate trend if we have multiple readings
        if len(glucose_readings) >= 2:
            recent_avg = statistics.mean([r["value"] for r in glucose_readings[-3:]])
            older_avg = statistics.mean([r["value"] for r in glucose_readings[:3]])
            
            if recent_avg > older_avg * 1.1:
                trend = "increasing"
            elif recent_avg < older_avg * 0.9:
                trend = "decreasing"
        
        # Estimate years to threshold (simplified)
        years_to_threshold = None
        if risk_level == "moderate" and trend == "increasing":
            years_to_threshold = 3.5
        elif risk_level == "moderate":
            years_to_threshold = 7.0
        
        return {
            "risk_level": risk_level,
            "trend": trend,
            "years_to_threshold": years_to_threshold
        }
    
    @staticmethod
    def calculate_recovery_score(hrv_vs_baseline: float, sleep_debt: int, 
                                hours_since_exercise: Optional[int] = None) -> float:
        """Calculate recovery score (0-100) based on HRV, sleep, and activity."""
        score = 50  # Start at neutral
        
        # HRV component (±30 points)
        if hrv_vs_baseline > 10:
            score += 30
        elif hrv_vs_baseline > 0:
            score += 15
        elif hrv_vs_baseline > -10:
            score -= 10
        else:
            score -= 30
        
        # Sleep debt component (±20 points)
        if sleep_debt <= 0:
            score += 20
        elif sleep_debt <= 60:
            score += 10
        elif sleep_debt <= 120:
            score -= 5
        else:
            score -= 20
        
        # Exercise recovery (if applicable)
        if hours_since_exercise:
            if hours_since_exercise < 12:
                score -= 10
            elif hours_since_exercise > 48:
                score += 10
        
        return max(0, min(100, round(score, 1)))
    
    @staticmethod
    def calculate_sleep_debt(sleep_logs: List[Dict[str, Any]], target_hours: float = 7.5) -> int:
        """Calculate accumulated sleep debt in minutes over the last 7 days."""
        if not sleep_logs:
            return 0
        
        target_minutes = target_hours * 60
        total_debt = 0
        
        for log in sleep_logs[-7:]:  # Last 7 days
            actual_minutes = log.get("sleep_total_min", 0)
            debt = max(0, target_minutes - actual_minutes)
            total_debt += debt
        
        return int(total_debt)
    
    @staticmethod
    def calculate_autoimmune_signal(tsh_trend: List[float], crp_trend: List[float], 
                                   hrv_trend: List[float]) -> Dict[str, Any]:
        """Calculate autoimmune signal score from various biomarkers."""
        signal_score = 0
        flags = []
        
        # TSH trend (thyroid)
        if tsh_trend:
            latest_tsh = tsh_trend[-1]
            if latest_tsh > 4.5 or latest_tsh < 0.4:
                signal_score += 2
                flags.append("tsh_abnormal")
        
        # CRP trend (inflammation)
        if crp_trend:
            latest_crp = crp_trend[-1]
            if latest_crp > 3.0:
                signal_score += 2
                flags.append("high_inflammation")
            
            # Check if CRP is trending up
            if len(crp_trend) >= 2:
                if crp_trend[-1] > crp_trend[-2] * 1.5:
                    signal_score += 1
                    flags.append("inflammation_increasing")
        
        # HRV trend (autonomic dysfunction)
        if hrv_trend and len(hrv_trend) >= 2:
            recent_hrv = statistics.mean(hrv_trend[-7:])
            older_hrv = statistics.mean(hrv_trend[:7])
            
            if recent_hrv < older_hrv * 0.85:
                signal_score += 1
                flags.append("hrv_declining")
        
        # Determine risk level
        if signal_score >= 4:
            risk_level = "high"
        elif signal_score >= 2:
            risk_level = "moderate"
        else:
            risk_level = "low"
        
        return {
            "signal_score": signal_score,
            "risk_level": risk_level,
            "flags": flags
        }