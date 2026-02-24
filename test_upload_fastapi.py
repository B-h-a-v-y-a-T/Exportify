"""
Quick test for FastAPI upload endpoint
"""
import requests
import json

# Test health endpoint
print("Testing /api/health...")
response = requests.get('http://localhost:5000/api/health')
print(f"Status: {response.status_code}")
print(f"Response: {response.json()}\n")

# Test upload endpoint with minimal data
print("Testing /api/upload...")
test_data = {
    "buyers": [
        {
            "Buyer_ID": "TEST_001",
            "Country": "USA",
            "Industry": "Electronics",
            "Avg_Order_Tons": 50.0,
            "Revenue_Size_USD": 5000000,
            "Team_Size": 25,
            "Good_Payment_History": 1,
            "Prompt_Response": 1,
            "Intent_Score": 85.0,
            "Hiring_Growth": 1,
            "Funding_Event": 0,
            "Engagement_Spike": 1,
            "SalesNav_ProfileVisits": 1,
            "DecisionMaker_Change": 0,
            "Tariff_News": 0,
            "StockMarket_Shock": 0,
            "War_Event": 0,
            "Natural_Calamity": 0,
            "Currency_Fluctuation": 0,
            "Certification": "ISO 9001"
        }
    ]
}

try:
    response = requests.post(
        'http://localhost:5000/api/upload',
        json=test_data,
        headers={'Content-Type': 'application/json'},
        timeout=30
    )
    print(f"Status: {response.status_code}")
    print(f"Response: {json.dumps(response.json(), indent=2)}")
except Exception as e:
    print(f"Error: {e}")
