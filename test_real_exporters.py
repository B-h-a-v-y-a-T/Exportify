"""
Comprehensive test for real exporter integration
Tests both backend API and data structure
"""

import requests
import json

BASE_URL = "http://localhost:5000"

def test_exporters_list():
    """Test GET /api/exporters"""
    print("\n" + "="*80)
    print("TEST 1: Get Exporters List")
    print("="*80)
    
    response = requests.get(f"{BASE_URL}/api/exporters")
    assert response.status_code == 200, f"Expected 200, got {response.status_code}"
    
    data = response.json()
    print(f"\nTotal exporters: {data['count']}")
    
    for exp in data['exporters']:
        print(f"\n  ID: {exp['exporter_id']}")
        print(f"  Company: {exp['company_name']}")
        print(f"  Industry: {exp['industry']}")
        print(f"  Country: {exp['country']}")
        print(f"  Capacity: {exp['export_capacity_tons']} tons")
    
    # Verify all exporters have real IDs (not generic templates)
    for exp in data['exporters']:
        assert exp['exporter_id'].startswith('EXP_'), "Exporter ID should start with EXP_"
        assert not exp['company_name'].startswith('Electronics Global'), \
            "Should not use generic company names"
        assert 'Export Corporation' in exp['company_name'], \
            "Company name should include 'Export Corporation'"
        assert exp['country'] == 'India', "All exporters should be from India"
    
    print("\n✓ All exporters have real data!")
    return data['exporters'][0]['exporter_id']  # Return first exporter ID for next test


def test_exporter_profile(exporter_id):
    """Test GET /api/exporters/{id}"""
    print("\n" + "="*80)
    print(f"TEST 2: Get Exporter Profile ({exporter_id})")
    print("="*80)
    
    response = requests.get(f"{BASE_URL}/api/exporters/{exporter_id}")
    assert response.status_code == 200, f"Expected 200, got {response.status_code}"
    
    profile = response.json()
    
    print(f"\n  Exporter ID: {profile['exporter_id']}")
    print(f"  Company: {profile['company_name']}")
    print(f"  Industry: {profile['industry']}")
    print(f"  Country: {profile['country']}")
    print(f"  Capacity: {profile['export_capacity_tons']} tons")
    print(f"  Certifications: {profile['certifications']}")
    print(f"  Preferred Regions: {profile['preferred_trade_regions']}")
    print(f"  Risk Level: {profile['risk_tolerance_level']}")
    
    # Verify profile has all required fields
    required_fields = [
        'exporter_id', 'company_name', 'industry', 'country',
        'export_capacity_tons', 'certifications', 'preferred_trade_regions',
        'risk_tolerance_level'
    ]
    for field in required_fields:
        assert field in profile, f"Missing required field: {field}"
    
    # Verify certifications are from real data
    assert len(profile['certifications']) > 0, "Should have at least one certification"
    
    # Verify preferred regions are derived from buyer data
    assert len(profile['preferred_trade_regions']) > 0, "Should have preferred regions"
    
    print("\n✓ Profile has all required fields with real data!")
    return exporter_id


def test_exporter_matches(exporter_id):
    """Test POST /api/exporters/{id}/matches"""
    print("\n" + "="*80)
    print(f"TEST 3: Get Exporter Matches ({exporter_id})")
    print("="*80)
    
    response = requests.post(
        f"{BASE_URL}/api/exporters/{exporter_id}/matches",
        json={"top_n": 5}
    )
    assert response.status_code == 200, f"Expected 200, got {response.status_code}"
    
    data = response.json()
    
    print(f"\n  Exporter: {data['exporter_name']}")
    print(f"  Total Matches: {data['total_matches']}")
    print(f"\n  Top 5 Matches:")
    
    for i, match in enumerate(data['matches'][:5], 1):
        print(f"\n    {i}. {match['buyer_id']}")
        print(f"       Country: {match['country']}")
        print(f"       Industry: {match['industry']}")
        print(f"       Match Score: {match['match_percentage']}%")
        print(f"       Industry Compat: {match['compatibility']['industry']}")
        print(f"       Geographic Fit: {match['compatibility']['geographic']}")
    
    # Verify matches are relevant
    assert data['total_matches'] > 0, "Should have at least some matches"
    assert len(data['matches']) > 0, "Should return match results"
    
    print("\n✓ Matchmaking works with real exporter data!")
    return data['matches'][0]['buyer_id']


def test_match_explanation(exporter_id, buyer_id):
    """Test GET /api/exporters/{id}/matches/{buyer_id}/explain"""
    print("\n" + "="*80)
    print(f"TEST 4: Get Match Explanation")
    print(f"  Exporter: {exporter_id}")
    print(f"  Buyer: {buyer_id}")
    print("="*80)
    
    response = requests.get(
        f"{BASE_URL}/api/exporters/{exporter_id}/matches/{buyer_id}/explain"
    )
    assert response.status_code == 200, f"Expected 200, got {response.status_code}"
    
    explanation = response.json()
    
    print(f"\n  Match Score: {explanation['match_score']}")
    print(f"  Match Percentage: {explanation['match_percentage']}%")
    print(f"\n  Breakdown:")
    for factor, score in explanation['breakdown'].items():
        print(f"    {factor}: {score}")
    
    print(f"\n  Summary: {explanation['summary']}")
    
    # Verify explanation has all fields
    required_fields = ['match_score', 'match_percentage', 'breakdown', 'summary']
    for field in required_fields:
        assert field in explanation, f"Missing field: {field}"
    
    print("\n✓ Match explanation works!")


def run_all_tests():
    """Run all integration tests"""
    print("\n" + "#"*80)
    print("# REAL EXPORTER INTEGRATION TEST SUITE")
    print("#"*80)
    
    try:
        # Test 1: Get exporters list
        exporter_id = test_exporters_list()
        
        # Test 2: Get exporter profile
        exporter_id = test_exporter_profile(exporter_id)
        
        # Test 3: Get exporter matches
        buyer_id = test_exporter_matches(exporter_id)
        
        # Test 4: Get match explanation
        test_match_explanation(exporter_id, buyer_id)
        
        # All tests passed!
        print("\n" + "#"*80)
        print("# ✓ ALL TESTS PASSED!")
        print("# Real exporter data is fully integrated and functional")
        print("#"*80 + "\n")
        
        return True
        
    except AssertionError as e:
        print(f"\n✗ TEST FAILED: {e}\n")
        return False
    except Exception as e:
        print(f"\n✗ ERROR: {e}\n")
        return False


if __name__ == "__main__":
    success = run_all_tests()
    exit(0 if success else 1)
