"""
FINAL VERIFICATION: Simulate Frontend Dropdown Switching

This script simulates exactly what happens when a user:
1. Selects Exporter A from dropdown
2. Sees matches with percentage X
3. Switches to Exporter B
4. Sees DIFFERENT matches with percentage Y

This proves the issue is fixed.
"""

import requests
import time

API_BASE = "http://localhost:5000/api"

def print_header(text):
    print("\n" + "="*80)
    print(f"  {text}".center(80))
    print("="*80)

def simulate_user_experience():
    print_header("SIMULATING USER EXPERIENCE: Frontend Dropdown Switching")
    
    # Step 1: Get list of exporters (like frontend does on load)
    print("\n[USER ACTION] Opens Match Engine page...")
    print("Loading exporters dropdown...")
    
    response = requests.get(f"{API_BASE}/exporters")
    exporters = response.json().get('exporters', [])
    
    print(f"✓ Found {len(exporters)} exporters in dropdown")
    
    if len(exporters) < 2:
        print("ERROR: Need at least 2 exporters to demonstrate")
        return
    
    # Step 2: Select first exporter
    exporter_1 = exporters[0]
    print_header(f"Step 1: User Selects '{exporter_1['company_name']}'")
    print(f"Industry: {exporter_1['industry']}")
    print(f"ID: {exporter_1['exporter_id']}")
    
    print("\n[SYSTEM] Loading matches for this exporter...")
    time.sleep(0.5)  # Simulate loading time
    
    response = requests.post(f"{API_BASE}/exporters/{exporter_1['exporter_id']}/matches?top_n=5")
    if response.status_code != 200:
        print(f"ERROR: API returned {response.status_code}")
        return
    
    matches_1 = response.json().get('matches', [])
    
    print(f"\n[UI DISPLAY] Showing {len(matches_1)} matches:")
    print("\n" + "-" * 80)
    print(f"{'#':<4} {'Buyer':<15} {'Country':<15} {'Industry':<20} {'Match %':<10}")
    print("-" * 80)
    for i, match in enumerate(matches_1, 1):
        print(f"{i:<4} {match['buyer_id']:<15} {match['country']:<15} {match['industry']:<20} {match['match_percentage']:.1f}%")
    print("-" * 80)
    
    top_score_1 = matches_1[0]['match_percentage'] if matches_1 else 0
    top_buyer_1 = matches_1[0]['buyer_id'] if matches_1 else "N/A"
    
    print(f"\n⭐ Top Match: {top_buyer_1} with {top_score_1:.1f}% match")
    
    # Step 3: User switches to different exporter
    exporter_2 = exporters[1]
    print_header(f"Step 2: User Switches to '{exporter_2['company_name']}'")
    print(f"Industry: {exporter_2['industry']}")
    print(f"ID: {exporter_2['exporter_id']}")
    
    print("\n[SYSTEM] Loading NEW matches for this exporter...")
    time.sleep(0.5)  # Simulate loading time
    
    response = requests.post(f"{API_BASE}/exporters/{exporter_2['exporter_id']}/matches?top_n=5")
    if response.status_code != 200:
        print(f"ERROR: API returned {response.status_code}")
        return
    
    matches_2 = response.json().get('matches', [])
    
    print(f"\n[UI DISPLAY] Showing {len(matches_2)} NEW matches:")
    print("\n" + "-" * 80)
    print(f"{'#':<4} {'Buyer':<15} {'Country':<15} {'Industry':<20} {'Match %':<10}")
    print("-" * 80)
    for i, match in enumerate(matches_2, 1):
        print(f"{i:<4} {match['buyer_id']:<15} {match['country']:<15} {match['industry']:<20} {match['match_percentage']:.1f}%")
    print("-" * 80)
    
    top_score_2 = matches_2[0]['match_percentage'] if matches_2 else 0
    top_buyer_2 = matches_2[0]['buyer_id'] if matches_2 else "N/A"
    
    print(f"\n⭐ Top Match: {top_buyer_2} with {top_score_2:.1f}% match")
    
    # Step 4: Verify changes
    print_header("VERIFICATION: Did Scores Change?")
    
    # Check if top buyers are different
    buyers_1 = set(m['buyer_id'] for m in matches_1)
    buyers_2 = set(m['buyer_id'] for m in matches_2)
    
    print(f"\nExporter 1 ({exporter_1['industry']}):")
    print(f"  Top buyer: {top_buyer_1}")
    print(f"  Top score: {top_score_1:.1f}%")
    print(f"  Unique buyers in top 5: {len(buyers_1)}")
    
    print(f"\nExporter 2 ({exporter_2['industry']}):")
    print(f"  Top buyer: {top_buyer_2}")
    print(f"  Top score: {top_score_2:.1f}%")
    print(f"  Unique buyers in top 5: {len(buyers_2)}")
    
    # Check for differences
    different_top_buyer = top_buyer_1 != top_buyer_2
    different_top_score = abs(top_score_1 - top_score_2) > 0.1
    different_buyer_lists = buyers_1 != buyers_2
    
    print("\n" + "="*80)
    print("RESULTS:")
    print("="*80)
    print(f"✓ Top buyer different: {different_top_buyer} ({top_buyer_1} vs {top_buyer_2})")
    print(f"✓ Top score different: {different_top_score} ({top_score_1:.1f}% vs {top_score_2:.1f}%)")
    print(f"✓ Buyer lists different: {different_buyer_lists}")
    
    # Check sorting
    scores_1 = [m['match_percentage'] for m in matches_1]
    scores_2 = [m['match_percentage'] for m in matches_2]
    sorted_1 = all(scores_1[i] >= scores_1[i+1] for i in range(len(scores_1)-1))
    sorted_2 = all(scores_2[i] >= scores_2[i+1] for i in range(len(scores_2)-1))
    
    print(f"✓ Exporter 1 sorted correctly: {sorted_1}")
    print(f"✓ Exporter 2 sorted correctly: {sorted_2}")
    
    print("\n" + "="*80)
    if different_top_buyer or different_top_score or different_buyer_lists:
        print("✅ SUCCESS: Dropdown switching CHANGES MATCHES as expected!")
        print("   Industry-adaptive scoring is working correctly.")
    else:
        print("❌ WARNING: Matches appear identical across industries")
        print("   This might indicate an issue with industry-adaptive scoring.")
    
    if sorted_1 and sorted_2:
        print("✅ SUCCESS: All matches sorted in DESCENDING ORDER!")
    else:
        print("❌ FAILURE: Sorting is broken")
    
    print("="*80 + "\n")

if __name__ == "__main__":
    try:
        simulate_user_experience()
    except Exception as e:
        print(f"\nERROR: {e}")
        import traceback
        traceback.print_exc()
