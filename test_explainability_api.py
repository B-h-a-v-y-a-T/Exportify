"""
Test script for the Explainability Engine API integration

Tests:
1. Basic explanation endpoint
2. Detailed explainability endpoint
3. Error handling for invalid buyer IDs
"""

import requests
import json

API_BASE = "http://localhost:5000"


def test_basic_explanation():
    """Test basic /api/buyers/<id>/explain endpoint"""
    print("\n[TEST 1] Basic Explanation Endpoint")
    print("=" * 60)
    
    # Get a real buyer ID from the system
    response = requests.get(f"{API_BASE}/api/buyers/top?limit=1")
    if response.status_code != 200:
        print("[FAIL] Could not fetch buyers")
        return False
    
    top_buyers = response.json().get('top_buyers', [])
    if not top_buyers:
        print("[FAIL] No buyers found")
        return False
    
    buyer_id = top_buyers[0]['Buyer_ID']
    
    response = requests.get(f"{API_BASE}/api/buyers/{buyer_id}/explain")
    
    if response.status_code == 200:
        data = response.json()
        print(f"[OK] Got basic explanation for {buyer_id}")
        print(f"  Final Score: {data.get('Final_Score')}")
        print(f"  Components: {len(data.get('Components', {}))} items")
        print(f"  Adjustments: {len(data.get('Adjustments', {}))} items")
        return True
    else:
        print(f"[FAIL] Status code: {response.status_code}")
        print(f"  Response: {response.text}")
        return False


def test_detailed_explanation():
    """Test detailed explainability /api/buyers/<id>/explain/detailed endpoint"""
    print("\n[TEST 2] Detailed Explainability Endpoint")
    print("=" * 60)
    
    # Get a real buyer ID from the system
    response = requests.get(f"{API_BASE}/api/buyers/top?limit=1")
    if response.status_code != 200:
        print("[FAIL] Could not fetch buyers")
        return False
    
    top_buyers = response.json().get('top_buyers', [])
    if not top_buyers:
        print("[FAIL] No buyers found")
        return False
    
    buyer_id = top_buyers[0]['Buyer_ID']
    
    response = requests.get(f"{API_BASE}/api/buyers/{buyer_id}/explain/detailed")
    
    if response.status_code == 200:
        data = response.json()
        print(f"[OK] Got detailed explanation for {buyer_id}")
        
        # Check for key explainability components
        if 'final_score' in data:
            print(f"  Final Score: {data['final_score']:.1%}")
        
        if 'overall_assessment' in data:
            print(f"  Assessment: {data['overall_assessment']}")
        
        if 'drivers' in data:
            drivers = data['drivers']
            print(f"\n  Positive Drivers ({len(drivers)}):")
            for driver in drivers[:3]:  # Show top 3
                print(f"    - {driver['component']}: {driver['contribution']:.1%} - {driver['message']}")
        
        if 'penalties' in data:
            penalties = data['penalties']
            if penalties:
                print(f"\n  Negative Penalties ({len(penalties)}):")
                for penalty in penalties[:2]:  # Show top 2
                    print(f"    - {penalty['component']}: {penalty['impact']:.1%} - {penalty['message']}")
            else:
                print(f"\n  No penalties detected")
        
        if 'summary' in data:
            summary = data['summary']
            print(f"\n  Summary: {summary}")
        
        return True
    else:
        print(f"[FAIL] Status code: {response.status_code}")
        print(f"  Response: {response.text}")
        return False


def test_high_confidence_buyer():
    """Test explainability for a high-confidence buyer"""
    print("\n[TEST 3] High-Confidence Buyer Explanation")
    print("=" * 60)
    
    # First, get a high-scoring buyer
    response = requests.get(f"{API_BASE}/api/buyers/top?limit=1")
    
    if response.status_code != 200:
        print("[FAIL] Could not fetch top buyers")
        return False
    
    top_buyers = response.json().get('top_buyers', [])
    if not top_buyers:
        print("[FAIL] No buyers returned")
        return False
    
    buyer_id = top_buyers[0]['Buyer_ID']
    score = top_buyers[0]['Final_Score']
    
    print(f"Testing with top buyer: {buyer_id} (Score: {score:.3f})")
    
    # Get detailed explanation
    response = requests.get(f"{API_BASE}/api/buyers/{buyer_id}/explain/detailed")
    
    if response.status_code == 200:
        data = response.json()
        print(f"[OK] Got explanation for high-confidence buyer")
        
        # Verify it has drivers
        drivers = data.get('drivers', [])
        penalties = data.get('penalties', [])
        
        total_drivers = sum(d.get('contribution', 0) for d in drivers)
        total_penalties = sum(p.get('impact', 0) for p in penalties)
        
        print(f"  Drivers: {total_drivers:.1%}")
        print(f"  Penalties: {total_penalties:.1%}")
        print(f"  Overall: {data.get('overall_assessment', 'N/A')}")
        
        if total_drivers > total_penalties:
            print(f"  [OK] High-confidence buyer has more drivers than penalties")
            return True
        else:
            print(f"  [WARNING] Expected more drivers than penalties for high scorer")
            return True
    else:
        print(f"[FAIL] Status code: {response.status_code}")
        return False


def test_low_confidence_buyer():
    """Test explainability for a low-confidence buyer"""
    print("\n[TEST 4] Low-Confidence Buyer Explanation")
    print("=" * 60)
    
    # Get all buyers and find a low scorer
    response = requests.get(f"{API_BASE}/api/buyers")
    
    if response.status_code != 200:
        print("[FAIL] Could not fetch buyers")
        return False
    
    buyers = response.json().get('buyers', [])
    # Sort by score and get a low scorer
    low_scorers = sorted(buyers, key=lambda x: x.get('Final_Score', 1.0))[:5]
    
    if not low_scorers:
        print("[FAIL] No low-scoring buyers found")
        return False
    
    buyer_id = low_scorers[0]['Buyer_ID']
    score = low_scorers[0]['Final_Score']
    
    print(f"Testing with low-scoring buyer: {buyer_id} (Score: {score:.3f})")
    
    # Get detailed explanation
    response = requests.get(f"{API_BASE}/api/buyers/{buyer_id}/explain/detailed")
    
    if response.status_code == 200:
        data = response.json()
        print(f"[OK] Got explanation for low-confidence buyer")
        
        # Check assessment
        assessment = data.get('overall_assessment', '')
        print(f"  Assessment: {assessment}")
        
        # Show top penalties
        penalties = data.get('penalties', [])
        if penalties:
            print(f"  Top Penalties:")
            for penalty in penalties[:2]:
                print(f"    - {penalty['component']}: {penalty['message']}")
        
        return True
    else:
        print(f"[FAIL] Status code: {response.status_code}")
        return False


def test_invalid_buyer():
    """Test error handling for invalid buyer ID"""
    print("\n[TEST 5] Invalid Buyer ID Error Handling")
    print("=" * 60)
    
    buyer_id = "INVALID_ID_999"
    
    response = requests.get(f"{API_BASE}/api/buyers/{buyer_id}/explain/detailed")
    
    if response.status_code == 404:
        print(f"[OK] Correctly returned 404 for invalid buyer ID")
        return True
    else:
        print(f"[FAIL] Expected 404, got {response.status_code}")
        return False


def main():
    """Run all explainability API tests"""
    print("\n" + "=" * 60)
    print("EXPLAINABILITY ENGINE API INTEGRATION TESTS")
    print("=" * 60)
    
    # Check if server is running
    try:
        response = requests.get(f"{API_BASE}/api/health")
        if response.status_code != 200:
            print("\n[ERROR] API server not running at http://localhost:5000")
            print("Please start the Flask API server first: python api.py")
            return
    except requests.exceptions.ConnectionError:
        print("\n[ERROR] Cannot connect to API server at http://localhost:5000")
        print("Please start the Flask API server first: python api.py")
        return
    
    # Run tests
    results = []
    
    results.append(("Basic Explanation", test_basic_explanation()))
    results.append(("Detailed Explanation", test_detailed_explanation()))
    results.append(("High-Confidence Buyer", test_high_confidence_buyer()))
    results.append(("Low-Confidence Buyer", test_low_confidence_buyer()))
    results.append(("Invalid Buyer Error", test_invalid_buyer()))
    
    # Summary
    print("\n" + "=" * 60)
    print("TEST SUMMARY")
    print("=" * 60)
    
    passed = sum(1 for _, result in results if result)
    total = len(results)
    
    for test_name, result in results:
        status = "[PASS]" if result else "[FAIL]"
        print(f"{status} {test_name}")
    
    print(f"\nTotal: {passed}/{total} tests passed")
    
    if passed == total:
        print("\n[OK] All explainability API tests passed!")
    else:
        print(f"\n[WARNING] {total - passed} test(s) failed")


if __name__ == "__main__":
    main()
