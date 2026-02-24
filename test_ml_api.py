"""
Test script for ML-integrated API endpoints

This script tests:
1. Health endpoint with ML status
2. Buyers endpoint with Combined_Score
3. ML metrics endpoint
4. Top buyers comparison (rule-based vs combined)
"""

import requests
import json

API_BASE_URL = "http://localhost:5000/api"

def test_health():
    """Test health endpoint"""
    print("\n" + "="*80)
    print("TEST 1: Health Check with ML Status")
    print("="*80)
    
    response = requests.get(f"{API_BASE_URL}/health")
    data = response.json()
    
    print(f"Status: {response.status_code}")
    print(f"Service: {data['service']}")
    print(f"Version: {data['version']}")
    print(f"ML Enabled: {data['ml_enabled']}")
    print(f"Buyers Loaded: {data['buyers_loaded']}")
    print(f"Last Updated: {data['last_updated']}")
    
    assert response.status_code == 200
    assert data['ml_enabled'] == True, "ML model should be enabled"
    print("\n[PASS] Health check passed with ML enabled")


def test_buyers_with_ml():
    """Test buyers endpoint with ML scores"""
    print("\n" + "="*80)
    print("TEST 2: Fetch Buyers with ML Predictions")
    print("="*80)
    
    response = requests.get(f"{API_BASE_URL}/buyers?limit=5")
    data = response.json()
    
    print(f"Status: {response.status_code}")
    print(f"Count: {data['count']}")
    print(f"Total: {data['total']}")
    
    print("\nSample buyer data:")
    for buyer in data['buyers'][:3]:
        print(f"\n  Buyer ID: {buyer['Buyer_ID']}")
        print(f"    Country: {buyer['Country']}")
        print(f"    Industry: {buyer['Industry']}")
        print(f"    Final Score: {buyer['Final_Score']}")
        if 'ML_Predicted_Probability' in buyer:
            print(f"    ML Predicted: {buyer['ML_Predicted_Probability']}")
            print(f"    Combined Score: {buyer['Combined_Score']}")
    
    assert response.status_code == 200
    assert 'buyers' in data
    
    # Check if ML scores are present
    first_buyer = data['buyers'][0]
    has_ml_scores = 'ML_Predicted_Probability' in first_buyer and 'Combined_Score' in first_buyer
    
    if has_ml_scores:
        print("\n[PASS] ML predictions present in buyer data")
    else:
        print("\n[INFO] ML predictions not present - manual prediction needed")


def test_ml_metrics():
    """Test ML metrics endpoint"""
    print("\n" + "="*80)
    print("TEST 3: ML Model Metrics")
    print("="*80)
    
    response = requests.get(f"{API_BASE_URL}/ml/metrics")
    
    if response.status_code == 404:
        print("ML metrics endpoint not found or disabled")
        return
    
    data = response.json()
    
    print(f"Status: {response.status_code}")
    print(f"Model Type: {data['model_type']}")
    print(f"Target: {data['target']}")
    print(f"Status: {data['status']}")
    
    print("\nTraining Metrics:")
    metrics = data['training_metrics']
    print(f"  Train RMSE: {metrics['train_rmse']:.4f}")
    print(f"  Test RMSE: {metrics['test_rmse']:.4f}")
    print(f"  Train R²: {metrics['train_r2']:.4f}")
    print(f"  Test R²: {metrics['test_r2']:.4f}")
    
    print("\nTop 5 Feature Importance:")
    for feat in data['feature_importance_top_10'][:5]:
        print(f"  {feat['feature']}: {feat['importance']:.4f}")
    
    print("\nCombined Scoring Formula:")
    combo = data['combined_scoring']
    print(f"  {combo['formula']}")
    
    assert response.status_code == 200
    print("\n[PASS] ML metrics retrieved successfully")


def test_top_buyers_comparison():
    """Compare top buyers rankings"""
    print("\n" + "="*80)
    print("TEST 4: Top Buyers Comparison")
    print("="*80)
    
    response = requests.get(f"{API_BASE_URL}/buyers/top?n=10")
    data = response.json()
    
    print(f"Status: {response.status_code}")
    print(f"\nTop 10 Buyers:")
    print(f"{'Buyer ID':<12} {'Country':<10} {'Industry':<15} {'Final Score':<12} {'ML Pred':<10} {'Combined':<10}")
    print("-"*80)
    
    for buyer in data['top_buyers']:
        buyer_id = buyer['Buyer_ID']
        country = buyer['Country']
        industry = buyer['Industry']
        final_score = buyer['Final_Score']
        
        # Get full buyer details to check for ML scores
        detail_response = requests.get(f"{API_BASE_URL}/buyers/{buyer_id}")
        if detail_response.status_code == 200:
            full_buyer = detail_response.json()
            ml_pred = full_buyer.get('ML_Predicted_Probability', 'N/A')
            combined = full_buyer.get('Combined_Score', 'N/A')
        else:
            ml_pred = 'N/A'
            combined = 'N/A'
        
        print(f"{buyer_id:<12} {country:<10} {industry:<15} {final_score:<12.4f} {str(ml_pred):<10} {str(combined):<10}")
    
    assert response.status_code == 200
    print("\n[PASS] Top buyers comparison completed")


def main():
    """Run all tests"""
    print("="*80)
    print("ML-INTEGRATED API TEST SUITE")
    print("="*80)
    print(f"Testing API at: {API_BASE_URL}")
    
    try:
        test_health()
        test_buyers_with_ml()
        test_ml_metrics()
        test_top_buyers_comparison()
        
        print("\n" + "="*80)
        print("[SUCCESS] All tests completed!")
        print("="*80)
        
    except requests.exceptions.ConnectionError:
        print("\n[ERROR] Cannot connect to API. Is it running on port 5000?")
    except AssertionError as e:
        print(f"\n[FAIL] Test failed: {e}")
    except Exception as e:
        print(f"\n[ERROR] Unexpected error: {e}")
        import traceback
        traceback.print_exc()


if __name__ == "__main__":
    main()
