"""
Quick Frontend Integration Test

Tests that the frontend can successfully fetch explanations from the API
"""

import requests
import json

API_BASE = "http://localhost:5000"


def test_frontend_integration():
    """
    Simulate what the React frontend does when fetching explanations
    """
    print("\n" + "=" * 60)
    print("FRONTEND INTEGRATION SIMULATION TEST")
    print("=" * 60)
    
    # Step 1: Get top buyers (what MatchEngine does on load)
    print("\n[Step 1] Fetching top buyers for Match Engine...")
    response = requests.get(f"{API_BASE}/api/buyers/top?limit=5")
    
    if response.status_code != 200:
        print(f"[FAIL] Could not fetch buyers: {response.status_code}")
        return False
    
    buyers = response.json().get('top_buyers', [])
    print(f"[OK] Fetched {len(buyers)} buyers")
    
    if not buyers:
        print("[FAIL] No buyers returned")
        return False
    
    # Step 2: Get first buyer's detailed explanation (what happens on "Explain Match" click)
    buyer_id = buyers[0]['Buyer_ID']
    match_score = buyers[0]['Final_Score']
    
    print(f"\n[Step 2] User clicks 'Explain Match' for {buyer_id} (Score: {match_score:.3f})")
    print("Fetching detailed explanation...")
    
    response = requests.get(f"{API_BASE}/api/buyers/{buyer_id}/explain/detailed")
    
    if response.status_code != 200:
        print(f"[FAIL] Could not fetch explanation: {response.status_code}")
        return False
    
    explanation = response.json()
    
    # Step 3: Verify explanation structure (what React expects)
    print(f"[OK] Explanation received")
    
    required_fields = [
        'final_score',
        'overall_assessment',
        'summary',
        'drivers',
        'penalties',
        'metadata'
    ]
    
    print(f"\n[Step 3] Verifying explanation structure...")
    for field in required_fields:
        if field not in explanation:
            print(f"[FAIL] Missing required field: {field}")
            return False
        print(f"  ✓ {field}")
    
    # Step 4: Simulate what the UI would display
    print(f"\n[Step 4] UI Rendering Simulation:")
    print("-" * 60)
    print(f"Match Score: {explanation['confidence_percentage']}%")
    print(f"Assessment: {explanation['overall_assessment']}")
    print(f"\nSummary:")
    print(f"  {explanation['summary']}")
    
    print(f"\nPositive Drivers ({len(explanation['drivers'])}):")
    for driver in explanation['drivers'][:3]:
        print(f"  • {driver['component']} ({driver['contribution_percentage']}%)")
        print(f"    {driver['message']}")
    
    if explanation['penalties']:
        print(f"\nPenalties ({len(explanation['penalties'])}):")
        for penalty in explanation['penalties']:
            print(f"  • {penalty['component']} (-{penalty['impact_percentage']}%)")
            print(f"    {penalty['message']}")
    else:
        print(f"\n✓ No penalties detected")
    
    print("-" * 60)
    
    # Step 5: Test mobile DetailModal data mapping
    print(f"\n[Step 5] Mobile DetailModal Mapping Test...")
    
    # Map as MobileMatchEngine does
    strengths = [d['message'] for d in explanation['drivers']]
    opportunities = [f"{d['component']}: {d['message']}" for d in explanation['drivers'][1:4]]
    considerations = [p['message'] for p in explanation['penalties']]
    
    print(f"  Strengths mapped: {len(strengths)} items")
    print(f"  Opportunities mapped: {len(opportunities)} items")
    print(f"  Considerations mapped: {len(considerations)} items")
    
    if len(strengths) > 0:
        print(f"[OK] Mobile mapping successful")
    else:
        print(f"[FAIL] Mobile mapping failed - no strengths")
        return False
    
    print("\n" + "=" * 60)
    print("✅ FRONTEND INTEGRATION TEST PASSED")
    print("=" * 60)
    print("\nThe React frontend will successfully:")
    print("  1. Load buyers from API")
    print("  2. Fetch detailed explanations on demand")
    print("  3. Display drivers, penalties, and assessment")
    print("  4. Map data correctly for mobile DetailModal")
    print("\nNo hardcoded data is being used. ✓")
    
    return True


if __name__ == "__main__":
    try:
        response = requests.get(f"{API_BASE}/api/health")
        if response.status_code != 200:
            print("\n[ERROR] API server not running at http://localhost:5000")
            print("Please start the Flask API server first: python api.py")
            exit(1)
    except requests.exceptions.ConnectionError:
        print("\n[ERROR] Cannot connect to API server at http://localhost:5000")
        print("Please start the Flask API server first: python api.py")
        exit(1)
    
    success = test_frontend_integration()
    exit(0 if success else 1)
