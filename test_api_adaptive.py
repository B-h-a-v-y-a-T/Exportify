"""
Test API: Verify industry-adaptive scoring is working correctly
"""

import requests
import json

API_BASE = "http://localhost:5000/api"

def test_exporter_matches():
    print("\n" + "="*80)
    print("Testing Industry-Adaptive API")
    print("="*80)
    
    # Get list of exporters
    print("\n1. Fetching exporters...")
    response = requests.get(f"{API_BASE}/exporters")
    if response.status_code != 200:
        print(f"ERROR: Failed to get exporters: {response.status_code}")
        print(response.text)
        return
    
    exporters_data = response.json()
    exporters = exporters_data.get('exporters', [])
    print(f"Found {len(exporters)} exporters")
    
    if len(exporters) < 2:
        print("ERROR: Need at least 2 exporters for comparison")
        return
    
    # Test matches for first two exporters
    for i in range(min(2, len(exporters))):
        exporter = exporters[i]
        exporter_id = exporter['exporter_id']
        print(f"\n{'='*80}")
        print(f"2.{i+1} Testing Exporter: {exporter_id}")
        print(f"     Company: {exporter['company_name']}")
        print(f"     Industry: {exporter['industry']}")
        print(f"{'='*80}")
        
        # Get matches
        response = requests.post(f"{API_BASE}/exporters/{exporter_id}/matches?top_n=10")
        if response.status_code != 200:
            print(f"ERROR: Failed to get matches: {response.status_code}")
            print(response.text)
            continue
        
        matches_data = response.json()
        matches = matches_data.get('matches', [])
        
        print(f"\nReceived {len(matches)} matches")
        print("\nTop 5 matches:")
        print(f"{'Rank':<6} {'Buyer ID':<15} {'Country':<15} {'Industry':<20} {'Match %':<10}")
        print("-" * 80)
        
        for rank, match in enumerate(matches[:5], 1):
            buyer_id = match['buyer_id']
            country = match['country']
            industry = match['industry']
            match_pct = match['match_percentage']
            
            print(f"{rank:<6} {buyer_id:<15} {country:<15} {industry:<20} {match_pct:<10.1f}%")
        
        # Verify sorting
        match_scores = [m['match_percentage'] for m in matches]
        is_sorted = all(match_scores[i] >= match_scores[i+1] for i in range(len(match_scores)-1))
        
        print(f"\n✓ Sorting check: {'PASSED' if is_sorted else 'FAILED'}")
        if not is_sorted:
            print("  ERROR: Matches are not sorted in descending order!")
            print(f"  Scores: {match_scores}")
        
        # Check for industry-adaptive fields
        if matches:
            first_match = matches[0]
            has_cert = 'certification' in first_match.get('compatibility', {})
            has_vol = 'volatility_adjustment' in first_match.get('compatibility', {})
            
            print(f"✓ Industry-adaptive fields:")
            print(f"  - Certification compatibility: {'✓' if has_cert else '✗'}")
            print(f"  - Volatility adjustment: {'✓' if has_vol else '✗'}")
            
            if has_cert or has_vol:
                comp = first_match['compatibility']
                print(f"\n  Sample compatibility scores:")
                print(f"    Industry: {comp.get('industry', 0):.3f}")
                print(f"    Geographic: {comp.get('geographic', 0):.3f}")
                print(f"    Capacity: {comp.get('capacity', 0):.3f}")
                if has_cert:
                    print(f"    Certification: {comp.get('certification', 0):.3f}")
                print(f"    Risk adj: {comp.get('risk_adjustment', 0):.4f}")
                if has_vol:
                    print(f"    Volatility adj: {comp.get('volatility_adjustment', 0):.4f}")
    
    print("\n" + "="*80)
    print("Test Complete")
    print("="*80 + "\n")

if __name__ == "__main__":
    test_exporter_matches()
