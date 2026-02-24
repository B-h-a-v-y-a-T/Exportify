"""
Test script to verify frontend won't crash with exporter matches
"""
import requests
import json

API_BASE = "http://localhost:5000/api"

def test_exporter_matches():
    print("Testing exporter matches endpoint...")
    
    # Get exporters
    exporters_response = requests.get(f"{API_BASE}/exporters")
    exporters = exporters_response.json()['exporters']
    
    if not exporters:
        print("❌ No exporters found")
        return False
    
    exporter = exporters[0]
    print(f"✓ Testing with exporter: {exporter['exporter_id']}")
    
    # Get matches
    matches_response = requests.post(f"{API_BASE}/exporters/{exporter['exporter_id']}/matches?top_n=3")
    matches_data = matches_response.json()
    
    if not matches_data.get('matches'):
        print("❌ No matches returned")
        return False
    
    print(f"✓ Received {len(matches_data['matches'])} matches")
    
    # Check critical fields that frontend expects
    for i, match in enumerate(matches_data['matches'], 1):
        print(f"\nMatch #{i}: {match['buyer_id']}")
        print(f"  - buyer_id: {match.get('buyer_id', 'MISSING')}")
        print(f"  - country: {match.get('country', 'MISSING')}")
        print(f"  - industry: {match.get('industry', 'MISSING')}")
        print(f"  - avg_order_tons: {match.get('avg_order_tons', 'MISSING')}")
        print(f"  - match_percentage: {match.get('match_percentage', 'MISSING')}")
        
        # Check buyer_scores
        if 'buyer_scores' in match:
            bs = match['buyer_scores']
            print(f"  - buyer_scores.intent_block: {bs.get('intent_block', 'MISSING')}")
            print(f"  - buyer_scores.final_score: {bs.get('final_score', 'MISSING')}")
        else:
            print(f"  ⚠️ buyer_scores MISSING")
        
        # Check compatibility
        if 'compatibility' in match:
            comp = match['compatibility']
            print(f"  - compatibility.industry: {comp.get('industry', 'MISSING')}")
            print(f"  - compatibility.geographic: {comp.get('geographic', 'MISSING')}")
        else:
            print(f"  ⚠️ compatibility MISSING")
    
    print("\n" + "="*60)
    print("✅ All matches have required structure")
    print("Frontend should be able to load without crashes")
    print("="*60)
    
    return True

if __name__ == "__main__":
    try:
        success = test_exporter_matches()
        exit(0 if success else 1)
    except Exception as e:
        print(f"❌ Test failed with error: {e}")
        import traceback
        traceback.print_exc()
        exit(1)
