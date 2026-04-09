#!/usr/bin/env python3
"""
MediLink Backend API Testing Suite
Tests all backend endpoints for the health intelligence platform.
"""

import requests
import sys
import json
import time
from datetime import datetime
from typing import Dict, Any, Optional

class MediLinkAPITester:
    def __init__(self, base_url: str = "https://temporal-biology-1.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []
        
        # Test credentials
        self.test_email = "demo@medilink.com"
        self.test_password = "demo1234"

    def log_test(self, name: str, success: bool, details: str = "", response_data: Any = None):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name}: PASSED")
        else:
            print(f"❌ {name}: FAILED - {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details,
            "response_data": response_data
        })

    def make_request(self, method: str, endpoint: str, data: Any = None, files: Any = None, timeout: int = 30) -> tuple[bool, Any, int]:
        """Make HTTP request with error handling"""
        url = f"{self.base_url}/api/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        if self.token:
            headers['Authorization'] = f'Bearer {self.token}'
        
        if files:
            # Remove Content-Type for file uploads
            headers.pop('Content-Type', None)
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=timeout)
            elif method == 'POST':
                if files:
                    response = requests.post(url, headers=headers, files=files, timeout=timeout)
                else:
                    response = requests.post(url, headers=headers, json=data, timeout=timeout)
            elif method == 'PUT':
                response = requests.put(url, headers=headers, json=data, timeout=timeout)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=timeout)
            else:
                return False, f"Unsupported method: {method}", 0
            
            try:
                response_data = response.json()
            except:
                response_data = response.text
            
            return response.status_code in [200, 201], response_data, response.status_code
            
        except requests.exceptions.Timeout:
            return False, "Request timeout", 0
        except requests.exceptions.ConnectionError:
            return False, "Connection error", 0
        except Exception as e:
            return False, f"Request error: {str(e)}", 0

    def test_auth_endpoints(self):
        """Test authentication endpoints"""
        print("\n🔐 Testing Authentication Endpoints...")
        
        # Test login with demo user
        success, response, status = self.make_request('POST', 'auth/login', {
            "email": self.test_email,
            "password": self.test_password
        })
        
        if success and isinstance(response, dict) and 'access_token' in response:
            self.token = response['access_token']
            self.log_test("Login", True, f"Status: {status}")
        else:
            self.log_test("Login", False, f"Status: {status}, Response: {response}")
            return False
        
        # Test get current user
        success, response, status = self.make_request('GET', 'auth/me')
        if success and isinstance(response, dict) and 'email' in response:
            self.user_id = response.get('id')
            self.log_test("Get Current User", True, f"User: {response.get('name')}")
        else:
            self.log_test("Get Current User", False, f"Status: {status}, Response: {response}")
        
        # Test update profile
        success, response, status = self.make_request('PUT', 'auth/me', {
            "family_history": {"diabetes": True, "heart_disease": False}
        })
        self.log_test("Update Profile", success, f"Status: {status}")
        
        return True

    def test_seed_data(self):
        """Test seeding demo data"""
        print("\n🌱 Testing Seed Data...")
        
        success, response, status = self.make_request('POST', 'seed-data', timeout=60)
        if success and isinstance(response, dict):
            details = f"Wearable: {response.get('wearable_records', 0)}, Food: {response.get('food_logs', 0)}, Labs: {response.get('lab_results', 0)}"
            self.log_test("Seed Demo Data", True, details)
        else:
            self.log_test("Seed Demo Data", False, f"Status: {status}, Response: {response}")

    def test_dashboard_endpoint(self):
        """Test dashboard endpoint (includes AI generation)"""
        print("\n📊 Testing Dashboard (AI Generation - may take 5-15 seconds)...")
        
        success, response, status = self.make_request('GET', 'dashboard', timeout=60)
        if success and isinstance(response, dict):
            has_narrative = bool(response.get('body_state_narrative'))
            has_metrics = bool(response.get('metric_tiles'))
            details = f"Narrative: {has_narrative}, Metrics: {has_metrics}"
            self.log_test("Dashboard", True, details)
        else:
            self.log_test("Dashboard", False, f"Status: {status}, Response: {response}")

    def test_food_log_endpoints(self):
        """Test food logging endpoints"""
        print("\n🍽️ Testing Food Log Endpoints...")
        
        # Test food search
        success, response, status = self.make_request('GET', 'food-logs/search?query=chicken')
        if success and isinstance(response, dict) and 'results' in response:
            self.log_test("Food Search", True, f"Found {len(response['results'])} results")
        else:
            self.log_test("Food Search", False, f"Status: {status}, Response: {response}")
        
        # Test create food log
        success, response, status = self.make_request('POST', 'food-logs', {
            "meal_description": "Grilled chicken with vegetables",
            "meal_type": "lunch",
            "calories": 450,
            "protein_g": 35,
            "carbs_g": 20,
            "fat_g": 15,
            "fiber_g": 5
        })
        food_log_id = None
        if success and isinstance(response, dict) and 'id' in response:
            food_log_id = response['id']
            self.log_test("Create Food Log", True, f"ID: {food_log_id}")
        else:
            self.log_test("Create Food Log", False, f"Status: {status}, Response: {response}")
        
        # Test get food logs
        success, response, status = self.make_request('GET', 'food-logs?days=7')
        if success and isinstance(response, list):
            self.log_test("Get Food Logs", True, f"Found {len(response)} logs")
        else:
            self.log_test("Get Food Logs", False, f"Status: {status}, Response: {response}")

    def test_wearable_data_endpoints(self):
        """Test wearable data endpoints"""
        print("\n⌚ Testing Wearable Data Endpoints...")
        
        # Test create wearable data
        success, response, status = self.make_request('POST', 'wearable-data', {
            "source": "test_device",
            "hrv_ms": 45.5,
            "resting_hr": 65,
            "sleep_total_min": 420,
            "steps": 8500,
            "spo2_pct": 98.2
        })
        if success and isinstance(response, dict) and 'id' in response:
            self.log_test("Create Wearable Data", True, f"ID: {response['id']}")
        else:
            self.log_test("Create Wearable Data", False, f"Status: {status}, Response: {response}")
        
        # Test get wearable data
        success, response, status = self.make_request('GET', 'wearable-data?days=90')
        if success and isinstance(response, list):
            self.log_test("Get Wearable Data", True, f"Found {len(response)} records")
        else:
            self.log_test("Get Wearable Data", False, f"Status: {status}, Response: {response}")

    def test_lab_results_endpoints(self):
        """Test lab results endpoints"""
        print("\n🧪 Testing Lab Results Endpoints...")
        
        # Test upload lab result (without file for now)
        success, response, status = self.make_request('POST', 'lab-results')
        if success and isinstance(response, dict) and 'id' in response:
            self.log_test("Upload Lab Result", True, f"ID: {response['id']}")
        else:
            self.log_test("Upload Lab Result", False, f"Status: {status}, Response: {response}")
        
        # Test get lab results
        success, response, status = self.make_request('GET', 'lab-results')
        if success and isinstance(response, list):
            self.log_test("Get Lab Results", True, f"Found {len(response)} results")
        else:
            self.log_test("Get Lab Results", False, f"Status: {status}, Response: {response}")

    def test_ai_summary_endpoints(self):
        """Test AI summary endpoints"""
        print("\n🤖 Testing AI Summary Endpoints (AI generation - may take 10+ seconds)...")
        
        # Test generate AI summary
        success, response, status = self.make_request('POST', 'ai-summaries', {
            "trigger_type": "on_demand"
        }, timeout=60)
        if success and isinstance(response, dict) and 'summary_text' in response:
            summary_length = len(response['summary_text'])
            self.log_test("Generate AI Summary", True, f"Generated {summary_length} chars")
        else:
            self.log_test("Generate AI Summary", False, f"Status: {status}, Response: {response}")
        
        # Test get AI summaries
        success, response, status = self.make_request('GET', 'ai-summaries?limit=3')
        if success and isinstance(response, list):
            self.log_test("Get AI Summaries", True, f"Found {len(response)} summaries")
        else:
            self.log_test("Get AI Summaries", False, f"Status: {status}, Response: {response}")

    def test_risk_scores_endpoint(self):
        """Test risk scores endpoint"""
        print("\n🛡️ Testing Risk Scores Endpoint...")
        
        success, response, status = self.make_request('GET', 'risk-scores')
        if success and isinstance(response, dict):
            has_diabetes = response.get('diabetes_risk_pct') is not None
            has_cvd = response.get('cvd_framingham_10yr_pct') is not None
            details = f"Diabetes: {has_diabetes}, CVD: {has_cvd}"
            self.log_test("Get Risk Scores", True, details)
        else:
            self.log_test("Get Risk Scores", False, f"Status: {status}, Response: {response}")

    def test_wearable_provider_endpoints(self):
        """Test wearable provider endpoints"""
        print("\n📱 Testing Wearable Provider Endpoints...")
        
        # Test get providers
        success, response, status = self.make_request('GET', 'wearable/providers')
        if success and isinstance(response, dict) and 'providers' in response:
            provider_count = len(response['providers'])
            self.log_test("Get Wearable Providers", True, f"Found {provider_count} providers")
        else:
            self.log_test("Get Wearable Providers", False, f"Status: {status}, Response: {response}")
        
        # Test connect mock provider
        success, response, status = self.make_request('POST', 'wearable/connect/mock')
        if success and isinstance(response, dict):
            records_synced = response.get('records_synced', 0)
            self.log_test("Connect Mock Wearable", True, f"Synced {records_synced} records")
        else:
            self.log_test("Connect Mock Wearable", False, f"Status: {status}, Response: {response}")
        
        # Test get connections
        success, response, status = self.make_request('GET', 'wearable/connections')
        if success and isinstance(response, dict) and 'connections' in response:
            connection_count = len(response['connections'])
            self.log_test("Get Wearable Connections", True, f"Found {connection_count} connections")
        else:
            self.log_test("Get Wearable Connections", False, f"Status: {status}, Response: {response}")

    def run_all_tests(self):
        """Run comprehensive backend API tests"""
        print("🚀 Starting MediLink Backend API Tests")
        print(f"Testing against: {self.base_url}")
        print("=" * 60)
        
        start_time = time.time()
        
        # Run tests in logical order
        if not self.test_auth_endpoints():
            print("❌ Authentication failed - stopping tests")
            return False
        
        self.test_seed_data()
        self.test_dashboard_endpoint()
        self.test_food_log_endpoints()
        self.test_wearable_data_endpoints()
        self.test_lab_results_endpoints()
        self.test_ai_summary_endpoints()
        self.test_risk_scores_endpoint()
        self.test_wearable_provider_endpoints()
        
        # Print summary
        end_time = time.time()
        duration = end_time - start_time
        
        print("\n" + "=" * 60)
        print(f"📊 Test Summary:")
        print(f"   Tests Run: {self.tests_run}")
        print(f"   Tests Passed: {self.tests_passed}")
        print(f"   Tests Failed: {self.tests_run - self.tests_passed}")
        print(f"   Success Rate: {(self.tests_passed/self.tests_run)*100:.1f}%")
        print(f"   Duration: {duration:.1f} seconds")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return True
        else:
            print("⚠️  Some tests failed - check details above")
            return False

def main():
    """Main test runner"""
    tester = MediLinkAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())