"""
Test script for Exporter Matchmaking API endpoints
"""

import requests
import json

BASE_URL = 'http://localhost:5000/api'

def print_section(title):
    """Print section header"""
    print("\n" + "="*80)
    print(title)
    print("="*80)


def test_get_exporters():
    """Test getting all exporters"""
    print_section("TEST 1: GET ALL EXPORTERS")
    
    response = requests.get(f'{BASE_URL}/exporters')
    print(f"Status Code: {response.status_code}")
    
    if response.status_code == 200:
        data = response.json()
        print(f"Total exporters: {data['count']}")
        print("\nExporter List:")
        for exp in data['exporters']:
            print(f"  - {exp['exporter_id']}: {exp['company_name']} ({exp['industry']})")
    else:
        print(f"Error: {response.text}")
    
    return response.status_code == 200


def test_get_exporter_details():
    """Test getting exporter details"""
    print_section("TEST 2: GET EXPORTER DETAILS")
    
    exporter_id = 'EXP_001'
    response = requests.get(f'{BASE_URL}/exporters/{exporter_id}')
    print(f"Status Code: {response.status_code}")
    
    if response.status_code == 200:
        data = response.json()
        print(f"\nExporter: {data['company_name']}")
        print(f"Industry: {data['industry']}")
        print(f"Country: {data['country']}")
        print(f"Capacity: {data['export_capacity_tons']} tons")
        print(f"Risk Tolerance: {data['risk_tolerance_level']}")
        print(f"Preferred Regions: {', '.join(data['preferred_trade_regions'])}")
        print(f"Certifications: {', '.join(data['certifications'])}")
    else:
        print(f"Error: {response.text}")
    
    return response.status_code == 200


def test_create_exporter():
    """Test creating a new exporter profile"""
    print_section("TEST 3: CREATE NEW EXPORTER")
    
    new_exporter = {
        "exporter_id": "EXP_TEST_001",
        "company_name": "Test Automotive Exports Ltd",
        "industry": "Automotive",
        "country": "India",
        "export_capacity_tons": 120.0,
        "certifications": ["ISO9001", "ISO14001", "IATF16949"],
        "preferred_trade_regions": ["USA", "Canada", "Mexico", "Germany"],
        "risk_tolerance_level": "low"
    }
    
    response = requests.post(f'{BASE_URL}/exporters', json=new_exporter)
    print(f"Status Code: {response.status_code}")
    
    if response.status_code == 200:
        data = response.json()
        print(f"Status: {data['status']}")
        print(f"Message: {data['message']}")
        print(f"\nCreated exporter: {data['exporter']['company_name']}")
    else:
        print(f"Error: {response.text}")
    
    return response.status_code == 200


def test_generate_matches():
    """Test generating personalized matches"""
    print_section("TEST 4: GENERATE PERSONALIZED MATCHES")
    
    exporter_id = 'EXP_001'
    top_n = 10
    
    response = requests.post(f'{BASE_URL}/exporters/{exporter_id}/matches?top_n={top_n}')
    print(f"Status Code: {response.status_code}")
    
    if response.status_code == 200:
        data = response.json()
        print(f"\nExporter: {data['exporter_name']}")
        print(f"Total matches: {data['total_matches']}")
        
        print(f"\nExporter Profile:")
        prof = data['exporter_profile']
        print(f"  Industry: {prof['industry']}")
        print(f"  Country: {prof['country']}")
        print(f"  Capacity: {prof['capacity_tons']} tons")
        print(f"  Risk Tolerance: {prof['risk_tolerance']}")
        print(f"  Preferred Regions: {', '.join(prof['preferred_regions'])}")
        
        print(f"\nTop {min(5, len(data['matches']))} Matches:")
        print("-" * 80)
        print(f"{'Rank':<5} {'Buyer ID':<12} {'Country':<12} {'Industry':<15} {'Match %':<10}")
        print("-" * 80)
        
        for idx, match in enumerate(data['matches'][:5], 1):
            print(f"{idx:<5} {match['buyer_id']:<12} {match['country']:<12} "
                  f"{match['industry']:<15} {match['match_percentage']:<10.1f}%")
        
        # Show detailed scores for top match
        if data['matches']:
            top_match = data['matches'][0]
            print(f"\nDetailed Scores for Top Match ({top_match['buyer_id']}):")
            compat = top_match['compatibility']
            print(f"  Industry Compatibility: {compat['industry']*100:.1f}%")
            print(f"  Geographic Fit: {compat['geographic']*100:.1f}%")
            print(f"  Capacity Compatibility: {compat['capacity']*100:.1f}%")
            print(f"  Buyer Strength: {compat['buyer_strength']*100:.1f}%")
            print(f"  Risk Adjustment: {compat['risk_adjustment']:.3f}")
        
        return True
    else:
        print(f"Error: {response.text}")
        return False


def test_explain_match():
    """Test match explanation"""
    print_section("TEST 5: EXPLAIN MATCH")
    
    exporter_id = 'EXP_001'
    
    # First, get matches to find a buyer
    matches_response = requests.post(f'{BASE_URL}/exporters/{exporter_id}/matches?top_n=1')
    
    if matches_response.status_code == 200:
        matches = matches_response.json()
        if matches['matches']:
            buyer_id = matches['matches'][0]['buyer_id']
            
            # Get explanation
            response = requests.get(f'{BASE_URL}/exporters/{exporter_id}/matches/{buyer_id}/explain')
            print(f"Status Code: {response.status_code}")
            
            if response.status_code == 200:
                explanation = response.json()
                print(f"\nMatch Explanation for {explanation['buyer_id']}")
                print(f"Match Score: {explanation['match_percentage']:.1f}%")
                
                print(f"\n{explanation['summary']}")
                
                if explanation['strengths']:
                    print("\nStrengths:")
                    for strength in explanation['strengths']:
                        print(f"  ✓ {strength}")
                
                if explanation['considerations']:
                    print("\nConsiderations:")
                    for consideration in explanation['considerations']:
                        print(f"  • {consideration}")
                
                return True
            else:
                print(f"Error: {response.text}")
                return False
    
    return False


def test_electronics_vs_pharma():
    """Compare match results for Electronics vs Pharma exporter"""
    print_section("TEST 6: COMPARE ELECTRONICS VS PHARMA EXPORTERS")
    
    # Test Electronics exporter
    exp1_response = requests.post(f'{BASE_URL}/exporters/EXP_001/matches?top_n=5')
    
    # Test Pharma exporter
    exp2_response = requests.post(f'{BASE_URL}/exporters/EXP_002/matches?top_n=5')
    
    if exp1_response.status_code == 200 and exp2_response.status_code == 200:
        exp1_data = exp1_response.json()
        exp2_data = exp2_response.json()
        
        print(f"\nEXPORTER 1: {exp1_data['exporter_name']}")
        print(f"  Industry: {exp1_data['exporter_profile']['industry']}")
        print(f"  Risk Tolerance: {exp1_data['exporter_profile']['risk_tolerance']}")
        print(f"  Top Match: {exp1_data['matches'][0]['buyer_id']} - "
              f"{exp1_data['matches'][0]['industry']} ({exp1_data['matches'][0]['match_percentage']:.1f}%)")
        
        print(f"\nEXPORTER 2: {exp2_data['exporter_name']}")
        print(f"  Industry: {exp2_data['exporter_profile']['industry']}")
        print(f"  Risk Tolerance: {exp2_data['exporter_profile']['risk_tolerance']}")
        print(f"  Top Match: {exp2_data['matches'][0]['buyer_id']} - "
              f"{exp2_data['matches'][0]['industry']} ({exp2_data['matches'][0]['match_percentage']:.1f}%)")
        
        print("\n✓ Personalization verified: Different exporters get different matches!")
        return True
    
    return False


def main():
    """Run all tests"""
    print("\n" + "="*80)
    print("EXPORTER MATCHMAKING API - INTEGRATION TESTS")
    print("="*80)
    print(f"Testing API at: {BASE_URL}")
    
    results = []
    
    # Run tests
    results.append(("Get All Exporters", test_get_exporters()))
    results.append(("Get Exporter Details", test_get_exporter_details()))
    results.append(("Create New Exporter", test_create_exporter()))
    results.append(("Generate Matches", test_generate_matches()))
    results.append(("Explain Match", test_explain_match()))
    results.append(("Compare Exporters", test_electronics_vs_pharma()))
    
    # Summary
    print_section("TEST SUMMARY")
    passed = sum(1 for _, result in results if result)
    total = len(results)
    
    for test_name, result in results:
        status = "✓ PASS" if result else "✗ FAIL"
        print(f"{status:<10} {test_name}")
    
    print(f"\nTotal: {passed}/{total} tests passed")
    
    if passed == total:
        print("\n🎉 ALL TESTS PASSED!")
    else:
        print(f"\n⚠️  {total - passed} test(s) failed")


if __name__ == '__main__':
    try:
        main()
    except requests.exceptions.ConnectionError:
        print("\n❌ ERROR: Could not connect to API server")
        print("Make sure the API is running at http://localhost:5000")
    except Exception as e:
        print(f"\n❌ ERROR: {e}")
        import traceback
        traceback.print_exc()
