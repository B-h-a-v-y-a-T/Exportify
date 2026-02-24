"""
Frontend Integration Test: Verify match data format for UI
"""

import requests
import json

API_BASE = "http://localhost:5000/api"

def test_frontend_data_format():
    print("\n" + "="*80)
    print("Testing Frontend Data Format")
    print("="*80)
    
    # Get exporters
    response = requests.get(f"{API_BASE}/exporters")
    exporters = response.json().get('exporters', [])
    
    if not exporters:
        print("ERROR: No exporters found")
        return
    
    exporter_id = exporters[0]['exporter_id']
    print(f"\nTesting with exporter: {exporter_id}")
    
    # Get matches
    response = requests.post(f"{API_BASE}/exporters/{exporter_id}/matches?top_n=3")
    data = response.json()
    
    if 'matches' not in data or not data['matches']:
        print("ERROR: No matches returned")
        return
    
    print(f"\nReceived {len(data['matches'])} matches")
    
    # Check first match structure
    match = data['matches'][0]
    print("\n" + "="*80)
    print("Sample Match Structure (what frontend receives):")
    print("="*80)
    print(json.dumps(match, indent=2))
    
    # Verify required fields for frontend
    print("\n" + "="*80)
    print("Frontend Required Fields Check:")
    print("="*80)
    
    required_fields = {
        'buyer_id': 'Buyer identifier',
        'match_percentage': 'Match score for display',
        'country': 'Buyer country',
        'industry': 'Buyer industry',
        'compatibility': {
            'industry': 'Industry compatibility score',
            'geographic': 'Geography fit score',
            'capacity': 'Capacity match score',
            'certification': 'Certification match score',
            'risk_adjustment': 'Risk adjustment factor',
            'volatility_adjustment': 'Volatility adjustment factor'
        }
    }
    
    def check_fields(data, fields, prefix=""):
        all_present = True
        for key, desc in fields.items():
            full_key = f"{prefix}{key}"
            if isinstance(desc, dict):
                if key in data and isinstance(data[key], dict):
                    nested_result = check_fields(data[key], desc, f"{full_key}.")
                    all_present = all_present and nested_result
                else:
                    print(f"  ✗ {full_key}: MISSING (nested object)")
                    all_present = False
            else:
                if key in data:
                    value = data[key]
                    print(f"  ✓ {full_key}: {value} - {desc}")
                else:
                    print(f"  ✗ {full_key}: MISSING - {desc}")
                    all_present = False
        return all_present
    
    all_present = check_fields(match, required_fields)
    
    print("\n" + "="*80)
    if all_present:
        print("✓ ALL REQUIRED FIELDS PRESENT - Frontend should work correctly")
    else:
        print("✗ SOME FIELDS MISSING - Frontend may have display issues")
    print("="*80)
    
    # Test sorting
    print("\nMatch Scores (should be descending):")
    for i, match in enumerate(data['matches'], 1):
        print(f"  {i}. {match['buyer_id']}: {match['match_percentage']:.1f}%")
    
    scores = [m['match_percentage'] for m in data['matches']]
    is_sorted = all(scores[i] >= scores[i+1] for i in range(len(scores)-1))
    print(f"\n✓ Sorting: {'CORRECT' if is_sorted else 'INCORRECT'}")
    
    print("\n" + "="*80 + "\n")

if __name__ == "__main__":
    test_frontend_data_format()
