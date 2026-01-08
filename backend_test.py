#!/usr/bin/env python3
"""
MedGuide AI Backend API Testing Suite
Tests all backend endpoints with real data scenarios
"""

import requests
import json
import time
import uuid
from datetime import datetime

# Configuration
BASE_URL = "https://medguide-ai-3.preview.emergentagent.com/api"
TEST_USER_ID = f"test_user_{uuid.uuid4().hex[:8]}"

class Colors:
    GREEN = '\033[92m'
    RED = '\033[91m'
    YELLOW = '\033[93m'
    BLUE = '\033[94m'
    ENDC = '\033[0m'
    BOLD = '\033[1m'

def print_test_header(test_name):
    print(f"\n{Colors.BLUE}{Colors.BOLD}{'='*60}{Colors.ENDC}")
    print(f"{Colors.BLUE}{Colors.BOLD}Testing: {test_name}{Colors.ENDC}")
    print(f"{Colors.BLUE}{Colors.BOLD}{'='*60}{Colors.ENDC}")

def print_success(message):
    print(f"{Colors.GREEN}✅ {message}{Colors.ENDC}")

def print_error(message):
    print(f"{Colors.RED}❌ {message}{Colors.ENDC}")

def print_warning(message):
    print(f"{Colors.YELLOW}⚠️  {message}{Colors.ENDC}")

def print_info(message):
    print(f"{Colors.BLUE}ℹ️  {message}{Colors.ENDC}")

def test_health_check():
    """Test the health check endpoint"""
    print_test_header("Health Check API")
    
    try:
        response = requests.get(f"{BASE_URL}/", timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            expected_message = "MedGuide AI API is running"
            expected_version = "1.0.0"
            
            if data.get("message") == expected_message and data.get("version") == expected_version:
                print_success("Health check passed - API is running correctly")
                return True
            else:
                print_error(f"Health check failed - Unexpected response: {data}")
                return False
        else:
            print_error(f"Health check failed - Status code: {response.status_code}")
            return False
            
    except Exception as e:
        print_error(f"Health check failed - Connection error: {str(e)}")
        return False

def test_medicine_info_api():
    """Test medicine information API with multiple medicines and languages"""
    print_test_header("Medicine Information API")
    
    test_cases = [
        {"medicine": "Paracetamol", "language": "english"},
        {"medicine": "Aspirin", "language": "english"},
        {"medicine": "Ibuprofen", "language": "english"},
        {"medicine": "Paracetamol", "language": "hindi"}
    ]
    
    results = []
    
    for case in test_cases:
        print_info(f"Testing {case['medicine']} in {case['language']}")
        
        try:
            payload = {
                "medicine_name": case['medicine'],
                "language": case['language'],
                "user_id": TEST_USER_ID
            }
            
            response = requests.post(f"{BASE_URL}/medicine-info", json=payload, timeout=30)
            
            if response.status_code == 200:
                data = response.json()
                
                # Check response structure
                if data.get("success") and data.get("medicine_name") and data.get("data"):
                    medicine_data = data["data"]
                    
                    # Check if it's a proper JSON response (not raw_response fallback)
                    if "raw_response" not in medicine_data:
                        # Validate expected sections in medicine info
                        expected_sections = ["basic_information", "how_to_take", "dosage_information", 
                                           "who_can_take_this", "side_effects_warnings", "important_safety_note"]
                        
                        has_sections = any(section.lower().replace(" ", "_").replace("&", "") in str(medicine_data).lower() 
                                         for section in expected_sections)
                        
                        if has_sections:
                            print_success(f"{case['medicine']} ({case['language']}) - Comprehensive info received")
                            
                            # Check for safety disclaimers
                            response_str = str(medicine_data).lower()
                            if "educational purposes" in response_str or "consult" in response_str:
                                print_success("Safety disclaimer included")
                            else:
                                print_warning("Safety disclaimer may be missing")
                                
                            results.append(True)
                        else:
                            print_error(f"{case['medicine']} - Missing expected sections in response")
                            results.append(False)
                    else:
                        print_error(f"{case['medicine']} - LLM returned raw response (JSON parsing failed)")
                        print_error(f"Raw response: {medicine_data.get('raw_response', '')[:200]}...")
                        results.append(False)
                else:
                    print_error(f"{case['medicine']} - Invalid response structure: {data}")
                    results.append(False)
            else:
                print_error(f"{case['medicine']} - HTTP {response.status_code}: {response.text}")
                results.append(False)
                
        except Exception as e:
            print_error(f"{case['medicine']} - Request failed: {str(e)}")
            results.append(False)
        
        time.sleep(1)  # Rate limiting
    
    success_rate = sum(results) / len(results) * 100
    print_info(f"Medicine API Success Rate: {success_rate:.1f}% ({sum(results)}/{len(results)})")
    
    return all(results)

def test_symptom_analysis_api():
    """Test symptom analysis API with different symptoms"""
    print_test_header("Symptom Analysis API")
    
    test_cases = [
        {
            "symptoms": "headache and fever",
            "age_group": "adult",
            "gender": "male",
            "language": "english"
        },
        {
            "symptoms": "stomach pain",
            "age_group": "adult", 
            "gender": "female",
            "language": "english"
        },
        {
            "symptoms": "cold and cough",
            "age_group": "child",
            "gender": "male",
            "language": "english"
        },
        {
            "symptoms": "सिरदर्द और बुखार",  # Hindi symptoms
            "age_group": "adult",
            "gender": "male", 
            "language": "hindi"
        }
    ]
    
    results = []
    paracetamol_first_choice_count = 0
    
    for case in test_cases:
        print_info(f"Testing symptoms: {case['symptoms']} ({case['language']})")
        
        try:
            payload = {
                "symptoms": case['symptoms'],
                "age_group": case['age_group'],
                "gender": case['gender'],
                "language": case['language'],
                "user_id": TEST_USER_ID
            }
            
            response = requests.post(f"{BASE_URL}/symptom-analysis", json=payload, timeout=30)
            
            if response.status_code == 200:
                data = response.json()
                
                if data.get("success") and data.get("symptoms") and data.get("data"):
                    analysis_data = data["data"]
                    
                    # Check if it's a proper JSON response (not raw_response fallback)
                    if "raw_response" not in analysis_data:
                        # Check for expected structure
                        expected_keys = ["symptom_analysis", "recommended_medicines"]
                        has_structure = any(key in analysis_data for key in expected_keys)
                        
                        if has_structure:
                            print_success(f"Symptom analysis received for: {case['symptoms']}")
                            
                            # Check Paracetamol positioning (should NOT be first choice)
                            medicines = analysis_data.get("recommended_medicines", [])
                            if medicines:
                                first_medicine = medicines[0] if isinstance(medicines, list) else {}
                                first_medicine_name = str(first_medicine.get("medicine_name", "")).lower()
                                
                                if "paracetamol" in first_medicine_name:
                                    paracetamol_first_choice_count += 1
                                    print_warning(f"Paracetamol recommended as first choice - should be avoided")
                                else:
                                    print_success("Paracetamol not recommended as first choice - good safety practice")
                                
                                # Check for urgency level
                                urgency = analysis_data.get("symptom_analysis", {}).get("urgency_level")
                                if urgency:
                                    print_success(f"Urgency level provided: {urgency}")
                                
                            # Check for safety disclaimers
                            response_str = str(analysis_data).lower()
                            if "not a diagnosis" in response_str or "consult" in response_str:
                                print_success("Medical disclaimer included")
                            else:
                                print_warning("Medical disclaimer may be missing")
                                
                            results.append(True)
                        else:
                            print_error(f"Missing expected structure in symptom analysis")
                            results.append(False)
                    else:
                        print_error(f"LLM returned raw response (JSON parsing failed)")
                        print_error(f"Raw response: {analysis_data.get('raw_response', '')[:200]}...")
                        results.append(False)
                else:
                    print_error(f"Invalid response structure: {data}")
                    results.append(False)
            else:
                print_error(f"HTTP {response.status_code}: {response.text}")
                results.append(False)
                
        except Exception as e:
            print_error(f"Request failed: {str(e)}")
            results.append(False)
        
        time.sleep(1)  # Rate limiting
    
    success_rate = sum(results) / len(results) * 100
    print_info(f"Symptom Analysis Success Rate: {success_rate:.1f}% ({sum(results)}/{len(results)})")
    
    if paracetamol_first_choice_count > 0:
        print_warning(f"Paracetamol was recommended as first choice {paracetamol_first_choice_count} times - safety concern")
    
    return all(results)

def test_history_api():
    """Test history management API"""
    print_test_header("History Management API")
    
    try:
        # First, make sure we have some history by calling medicine info
        print_info("Creating history entries...")
        
        # Add a medicine search to history
        medicine_payload = {
            "medicine_name": "Aspirin",
            "language": "english",
            "user_id": TEST_USER_ID
        }
        requests.post(f"{BASE_URL}/medicine-info", json=medicine_payload, timeout=20)
        
        # Add a symptom search to history  
        symptom_payload = {
            "symptoms": "headache",
            "age_group": "adult",
            "gender": "male",
            "language": "english",
            "user_id": TEST_USER_ID
        }
        requests.post(f"{BASE_URL}/symptom-analysis", json=symptom_payload, timeout=20)
        
        time.sleep(2)  # Allow time for database writes
        
        # Now test history retrieval
        print_info("Retrieving history...")
        response = requests.get(f"{BASE_URL}/history/{TEST_USER_ID}?limit=20", timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            
            if data.get("success") and "history" in data:
                history_items = data["history"]
                
                if len(history_items) >= 2:
                    print_success(f"History retrieved successfully - {len(history_items)} items found")
                    
                    # Check for both medicine and symptom searches
                    query_types = [item.get("query_type") for item in history_items]
                    if "medicine" in query_types and "symptom" in query_types:
                        print_success("Both medicine and symptom searches found in history")
                    else:
                        print_warning(f"Only found query types: {set(query_types)}")
                    
                    # Check history item structure
                    sample_item = history_items[0]
                    required_fields = ["id", "user_id", "query_type", "query", "response", "timestamp"]
                    missing_fields = [field for field in required_fields if field not in sample_item]
                    
                    if not missing_fields:
                        print_success("History items have correct structure")
                        return True
                    else:
                        print_error(f"History items missing fields: {missing_fields}")
                        return False
                else:
                    print_error(f"Expected at least 2 history items, got {len(history_items)}")
                    return False
            else:
                print_error(f"Invalid history response structure: {data}")
                return False
        else:
            print_error(f"History API failed - HTTP {response.status_code}: {response.text}")
            return False
            
    except Exception as e:
        print_error(f"History API test failed: {str(e)}")
        return False

def test_bookmarks_api():
    """Test bookmarks API (add, get, delete)"""
    print_test_header("Bookmarks API")
    
    try:
        # Test 1: Add a bookmark
        print_info("Adding bookmark...")
        bookmark_payload = {
            "user_id": TEST_USER_ID,
            "medicine_name": "Aspirin",
            "medicine_info": {
                "category": "pain reliever",
                "common_uses": "headache, fever, pain relief"
            }
        }
        
        add_response = requests.post(f"{BASE_URL}/bookmark", json=bookmark_payload, timeout=10)
        
        if add_response.status_code != 200:
            print_error(f"Add bookmark failed - HTTP {add_response.status_code}: {add_response.text}")
            return False
        
        add_data = add_response.json()
        if not add_data.get("success"):
            print_error(f"Add bookmark failed: {add_data}")
            return False
        
        bookmark_id = add_data.get("bookmark_id")
        if not bookmark_id:
            print_error("No bookmark_id returned")
            return False
        
        print_success(f"Bookmark added successfully - ID: {bookmark_id}")
        
        # Test 2: Get bookmarks
        print_info("Retrieving bookmarks...")
        get_response = requests.get(f"{BASE_URL}/bookmarks/{TEST_USER_ID}", timeout=10)
        
        if get_response.status_code != 200:
            print_error(f"Get bookmarks failed - HTTP {get_response.status_code}: {get_response.text}")
            return False
        
        get_data = get_response.json()
        if not get_data.get("success"):
            print_error(f"Get bookmarks failed: {get_data}")
            return False
        
        bookmarks = get_data.get("bookmarks", [])
        if len(bookmarks) == 0:
            print_error("No bookmarks found after adding one")
            return False
        
        # Find our bookmark
        our_bookmark = None
        for bookmark in bookmarks:
            if bookmark.get("id") == bookmark_id:
                our_bookmark = bookmark
                break
        
        if not our_bookmark:
            print_error(f"Added bookmark not found in list")
            return False
        
        print_success(f"Bookmarks retrieved successfully - {len(bookmarks)} found")
        
        # Verify bookmark structure
        required_fields = ["id", "user_id", "medicine_name", "medicine_info", "timestamp"]
        missing_fields = [field for field in required_fields if field not in our_bookmark]
        
        if missing_fields:
            print_error(f"Bookmark missing fields: {missing_fields}")
            return False
        
        print_success("Bookmark has correct structure")
        
        # Test 3: Delete bookmark
        print_info("Deleting bookmark...")
        delete_response = requests.delete(f"{BASE_URL}/bookmark/{bookmark_id}?user_id={TEST_USER_ID}", timeout=10)
        
        if delete_response.status_code != 200:
            print_error(f"Delete bookmark failed - HTTP {delete_response.status_code}: {delete_response.text}")
            return False
        
        delete_data = delete_response.json()
        if not delete_data.get("success"):
            print_error(f"Delete bookmark failed: {delete_data}")
            return False
        
        print_success("Bookmark deleted successfully")
        
        # Verify deletion
        verify_response = requests.get(f"{BASE_URL}/bookmarks/{TEST_USER_ID}", timeout=10)
        if verify_response.status_code == 200:
            verify_data = verify_response.json()
            remaining_bookmarks = verify_data.get("bookmarks", [])
            
            # Check if our bookmark is gone
            still_exists = any(b.get("id") == bookmark_id for b in remaining_bookmarks)
            if still_exists:
                print_error("Bookmark still exists after deletion")
                return False
            else:
                print_success("Bookmark deletion verified")
        
        return True
        
    except Exception as e:
        print_error(f"Bookmarks API test failed: {str(e)}")
        return False

def test_llm_integration():
    """Test LLM integration by checking response quality"""
    print_test_header("LLM Integration Quality Check")
    
    try:
        # Test with a simple medicine request
        payload = {
            "medicine_name": "Ibuprofen",
            "language": "english",
            "user_id": TEST_USER_ID
        }
        
        response = requests.post(f"{BASE_URL}/medicine-info", json=payload, timeout=30)
        
        if response.status_code == 200:
            data = response.json()
            
            if data.get("success") and data.get("data"):
                medicine_data = data["data"]
                
                # Check if we got a proper LLM response (not error or fallback)
                if "raw_response" in medicine_data:
                    print_error("LLM returned raw response - JSON parsing failed")
                    print_error(f"Raw response: {medicine_data['raw_response'][:300]}...")
                    return False
                
                # Check response quality indicators
                response_str = str(medicine_data).lower()
                
                quality_indicators = [
                    ("dosage information", "dosage" in response_str or "dose" in response_str),
                    ("side effects", "side effect" in response_str or "adverse" in response_str),
                    ("safety warnings", "warning" in response_str or "caution" in response_str),
                    ("medical disclaimer", "consult" in response_str or "doctor" in response_str),
                ]
                
                passed_checks = 0
                for indicator, check in quality_indicators:
                    if check:
                        print_success(f"✓ {indicator} present")
                        passed_checks += 1
                    else:
                        print_warning(f"✗ {indicator} missing or unclear")
                
                if passed_checks >= 3:
                    print_success(f"LLM integration working well - {passed_checks}/4 quality checks passed")
                    return True
                else:
                    print_error(f"LLM integration poor quality - only {passed_checks}/4 checks passed")
                    return False
            else:
                print_error("Invalid response from LLM integration")
                return False
        else:
            print_error(f"LLM integration test failed - HTTP {response.status_code}")
            return False
            
    except Exception as e:
        print_error(f"LLM integration test failed: {str(e)}")
        return False

def run_all_tests():
    """Run all backend API tests"""
    print(f"{Colors.BOLD}{Colors.BLUE}")
    print("=" * 80)
    print("           MEDGUIDE AI BACKEND API TESTING SUITE")
    print("=" * 80)
    print(f"{Colors.ENDC}")
    
    print_info(f"Testing against: {BASE_URL}")
    print_info(f"Test User ID: {TEST_USER_ID}")
    print_info(f"Test started at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    
    tests = [
        ("Health Check", test_health_check),
        ("Medicine Information API", test_medicine_info_api),
        ("Symptom Analysis API", test_symptom_analysis_api),
        ("History Management API", test_history_api),
        ("Bookmarks API", test_bookmarks_api),
        ("LLM Integration Quality", test_llm_integration),
    ]
    
    results = {}
    
    for test_name, test_func in tests:
        try:
            result = test_func()
            results[test_name] = result
        except Exception as e:
            print_error(f"Test '{test_name}' crashed: {str(e)}")
            results[test_name] = False
    
    # Summary
    print(f"\n{Colors.BOLD}{Colors.BLUE}{'='*80}{Colors.ENDC}")
    print(f"{Colors.BOLD}{Colors.BLUE}                           TEST SUMMARY{Colors.ENDC}")
    print(f"{Colors.BOLD}{Colors.BLUE}{'='*80}{Colors.ENDC}")
    
    passed = sum(results.values())
    total = len(results)
    
    for test_name, result in results.items():
        status = "PASS" if result else "FAIL"
        color = Colors.GREEN if result else Colors.RED
        print(f"{color}{status:>6}{Colors.ENDC} | {test_name}")
    
    print(f"\n{Colors.BOLD}Overall Result: {passed}/{total} tests passed{Colors.ENDC}")
    
    if passed == total:
        print(f"{Colors.GREEN}{Colors.BOLD}🎉 ALL TESTS PASSED! Backend APIs are working correctly.{Colors.ENDC}")
    else:
        print(f"{Colors.RED}{Colors.BOLD}❌ {total - passed} test(s) failed. Backend needs attention.{Colors.ENDC}")
    
    return results

if __name__ == "__main__":
    results = run_all_tests()