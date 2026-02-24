"""
Quick test script to verify the EXIM Scoring API is working
"""

import requests
import json

API_BASE = 'http://localhost:5000/api'

def test_health():
    """Test health endpoint"""
    print("Testing /api/health...")
    try:
        response = requests.get(f'{API_BASE}/health', timeout=5)
        if response.status_code == 200:
            data = response.json()
            print(f"✓ API is healthy!")
            print(f"  Service: {data['service']}")
            print(f"  Version: {data['version']}")
            print(f"  Buyers loaded: {data['buyers_loaded']}")
            return True
        else:
            print(f"✗ API returned status {response.status_code}")
            return False
    except requests.exceptions.ConnectionError:
        print("✗ Cannot connect to API. Is it running on port 5000?")
        return False
    except Exception as e:
        print(f"✗ Error: {e}")
        return False

def test_top_buyers():
    """Test top buyers endpoint"""
    print("\nTesting /api/buyers/top...")
    try:
        response = requests.get(f'{API_BASE}/buyers/top?n=5', timeout=5)
        if response.status_code == 200:
            data = response.json()
            print(f"✓ Retrieved {data['count']} top buyers")
            for i, buyer in enumerate(data['top_buyers'][:3], 1):
                print(f"  {i}. {buyer['Buyer_ID']} - {buyer['Country']} - Score: {buyer['Final_Score']}")
            return True
        else:
            print(f"✗ API returned status {response.status_code}")
            return False
    except Exception as e:
        print(f"✗ Error: {e}")
        return False

def test_buyer_details():
    """Test buyer details endpoint"""
    print("\nTesting /api/buyers/<id>...")
    try:
        # Get top buyer first
        response = requests.get(f'{API_BASE}/buyers/top?n=1', timeout=5)
        if response.status_code == 200:
            top_buyer_id = response.json()['top_buyers'][0]['Buyer_ID']
            
            # Get details
            response = requests.get(f'{API_BASE}/buyers/{top_buyer_id}', timeout=5)
            if response.status_code == 200:
                data = response.json()
                print(f"✓ Retrieved details for {data['Buyer_ID']}")
                print(f"  Country: {data['Country']}")
                print(f"  Industry: {data['Industry']}")
                print(f"  Final Score: {data['Final_Score']}")
                print(f"  Components: Intent={data['components']['Intent_Block']}, "
                      f"Credibility={data['components']['Credibility_Score']}")
                return True
        print(f"✗ API returned status {response.status_code}")
        return False
    except Exception as e:
        print(f"✗ Error: {e}")
        return False

def test_statistics():
    """Test statistics endpoint"""
    print("\nTesting /api/statistics...")
    try:
        response = requests.get(f'{API_BASE}/statistics', timeout=5)
        if response.status_code == 200:
            data = response.json()
            print(f"✓ Retrieved statistics")
            print(f"  Total buyers: {data['total_buyers']}")
            print(f"  Mean score: {data['score_statistics']['mean']}")
            print(f"  Score distribution:")
            for level, count in data['score_distribution'].items():
                print(f"    {level}: {count}")
            return True
        else:
            print(f"✗ API returned status {response.status_code}")
            return False
    except Exception as e:
        print(f"✗ Error: {e}")
        return False

if __name__ == '__main__':
    print("="*60)
    print("EXIM SCORING API - Quick Test Suite")
    print("="*60)
    
    tests = [
        test_health,
        test_top_buyers,
        test_buyer_details,
        test_statistics
    ]
    
    passed = 0
    for test in tests:
        if test():
            passed += 1
        print()
    
    print("="*60)
    print(f"Results: {passed}/{len(tests)} tests passed")
    print("="*60)
    
    if passed == len(tests):
        print("✓ All tests passed! API is working correctly.")
        print("\nNext steps:")
        print("1. Keep API running (python api.py)")
        print("2. Start frontend (npm run dev)")
        print("3. Navigate to http://localhost:5173")
    else:
        print("✗ Some tests failed. Check the API server.")
