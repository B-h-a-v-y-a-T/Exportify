import requests
import json
import sys

API_BASE = "http://localhost:5000/api"

def get_matches(exporter_id):
    print(f"Fetching matches for {exporter_id}...")
    try:
        response = requests.post(f"{API_BASE}/exporters/{exporter_id}/matches?top_n=5")
        response.raise_for_status()
        return response.json()
    except Exception as e:
        print(f"Error fetching matches for {exporter_id}: {e}")
        return None

def main():
    # 1. Get List of Exporters
    print("Getting exporters list...")
    try:
        r = requests.get(f"{API_BASE}/exporters")
        r.raise_for_status()
        exporters = r.json().get('exporters', [])
    except Exception as e:
        print(f"Failed to get exporters: {e}")
        sys.exit(1)

    if len(exporters) < 2:
        print("Not enough exporters to compare!")
        sys.exit(1)

    exp1 = exporters[0]
    exp2 = exporters[1]

    print(f"Exporter 1: {exp1['exporter_id']} ({exp1['company_name']} - {exp1['industry']})")
    print(f"Exporter 2: {exp2['exporter_id']} ({exp2['company_name']} - {exp2['industry']})")

    # 2. Get Matches
    matches1_data = get_matches(exp1['exporter_id'])
    matches2_data = get_matches(exp2['exporter_id'])

    if not matches1_data or not matches2_data:
        print("Failed to get matches.")
        sys.exit(1)

    matches1 = matches1_data.get('matches', [])
    matches2 = matches2_data.get('matches', [])

    # 3. Compare
    ids1 = [m['buyer_id'] for m in matches1]
    ids2 = [m['buyer_id'] for m in matches2]
    
    scores1 = [m['match_percentage'] for m in matches1]
    scores2 = [m['match_percentage'] for m in matches2]

    print(f"\nMatches for {exp1['exporter_id']}:")
    for i, m in enumerate(matches1):
        print(f"  {m['buyer_id']}: {m['match_percentage']}%")

    print(f"\nMatches for {exp2['exporter_id']}:")
    for i, m in enumerate(matches2):
        print(f"  {m['buyer_id']}: {m['match_percentage']}%")

    if ids1 == ids2:
        print("\n[FAIL] Buyer IDs are IDENTICAL!")
    else:
        print("\n[PASS] Buyer IDs are different.")

    if scores1 == scores2:
        print("\n[FAIL] Match scores are IDENTICAL!")
    else:
        print("\n[PASS] Match scores are different.")

if __name__ == "__main__":
    main()
