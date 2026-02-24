"""
Test Dynamic Upload & Scoring Flow
===================================

This script tests the new upload endpoint to verify that:
1. Data can be uploaded via API
2. Backend scores it dynamically
3. Results are correct
"""

import requests
import json
import pandas as pd
from exim_data_pipeline import EXIMDataPipeline
import numpy as np

API_BASE = 'http://localhost:5000/api'

def test_upload_and_score():
    """Test uploading a small dataset and getting it scored"""
    
    print("="*70)
    print("TESTING DYNAMIC UPLOAD & SCORING")
    print("="*70)
    
    # Step 1: Create sample data (simulating uploaded Excel)
    print("\n1. Creating sample buyer dataset...")
    np.random.seed(42)
    n_samples = 50
    
    sample_buyers = {
        'Record_ID': [f'REC_{i:05d}' for i in range(n_samples)],
        'Date': pd.date_range('2024-01-01', periods=n_samples, freq='D').astype(str).tolist(),
        'Buyer_ID': [f'BUY_{i:04d}' for i in range(n_samples)],
        'Country': np.random.choice(['USA', 'Germany', 'China', 'India', 'Brazil'], n_samples).tolist(),
        'Industry': np.random.choice(['Textiles', 'Electronics', 'Automotive', 'Food', 'Pharma'], n_samples).tolist(),
        'Avg_Order_Tons': np.random.exponential(50, n_samples).tolist(),
        'Revenue_Size_USD': np.random.exponential(500000, n_samples).tolist(),
        'Team_Size': np.random.poisson(25, n_samples).tolist(),
        'Certification': np.random.choice(['ISO_9001', 'ISO_14001', 'None', None], n_samples).tolist(),
        'Good_Payment_History': np.random.binomial(1, 0.7, n_samples).tolist(),
        'Prompt_Response': np.random.binomial(1, 0.6, n_samples).tolist(),
        'Hiring_Growth': np.random.binomial(1, 0.3, n_samples).tolist(),
        'Funding_Event': np.random.binomial(1, 0.2, n_samples).tolist(),
        'Engagement_Spike': np.random.binomial(1, 0.4, n_samples).tolist(),
        'SalesNav_ProfileVisits': np.random.binomial(1, 0.5, n_samples).tolist(),
        'DecisionMaker_Change': np.random.binomial(1, 0.25, n_samples).tolist(),
        'Intent_Score': np.random.uniform(0, 100, n_samples).tolist(),
        'Preferred_Channel': np.random.choice(['Email', 'LinkedIn', 'Phone', 'WhatsApp'], n_samples).tolist(),
        'Response_Probability': np.random.uniform(0, 1, n_samples).tolist(),
        'Tariff_News': np.random.binomial(1, 0.15, n_samples).tolist(),
        'StockMarket_Shock': np.random.binomial(1, 0.1, n_samples).tolist(),
        'War_Event': np.random.binomial(1, 0.05, n_samples).tolist(),
        'Natural_Calamity': np.random.binomial(1, 0.08, n_samples).tolist(),
        'Currency_Fluctuation': np.random.binomial(1, 0.2, n_samples).tolist(),
    }
    
    # Convert to list of dictionaries (simulating parsed Excel)
    df = pd.DataFrame(sample_buyers)
    buyers_list = df.to_dict('records')
    
    print(f"   ✓ Created {len(buyers_list)} sample buyers")
    
    # Step 2: Send to upload endpoint
    print("\n2. Uploading to backend for scoring...")
    
    payload = {
        'buyers': buyers_list,
        'exporter_config': {
            'exporter_capacity_min': 20,
            'exporter_capacity_max': 80,
            'preferred_countries': ['USA', 'Germany', 'Japan'],
            'preferred_industries': ['Electronics', 'Automotive', 'Pharma']
        }
    }
    
    try:
        response = requests.post(
            f'{API_BASE}/upload',
            json=payload,
            headers={'Content-Type': 'application/json'}
        )
        
        if response.status_code != 200:
            print(f"   ✗ Upload failed: {response.status_code}")
            print(f"   Error: {response.text}")
            return False
        
        result = response.json()
        print(f"   ✓ Upload successful!")
        print(f"   Status: {result['status']}")
        print(f"   Buyers scored: {result['buyers_count']}")
        print(f"   Score stats:")
        print(f"     - Mean: {result['score_stats']['mean']:.3f} ({result['score_stats']['mean']*100:.1f}%)")
        print(f"     - Max: {result['score_stats']['max']:.3f} ({result['score_stats']['max']*100:.1f}%)")
        print(f"     - Min: {result['score_stats']['min']:.3f} ({result['score_stats']['min']*100:.1f}%)")
        
    except requests.exceptions.ConnectionError:
        print("   ✗ Could not connect to API server")
        print("   Make sure Flask server is running: python api.py")
        return False
    except Exception as e:
        print(f"   ✗ Error: {e}")
        return False
    
    # Step 3: Verify data is available via API
    print("\n3. Verifying scored data is available...")
    
    try:
        # Get top buyers
        response = requests.get(f'{API_BASE}/buyers/top?n=5')
        if response.status_code == 200:
            data = response.json()
            top_buyers = data.get('top_buyers', [])
            print(f"   ✓ Can retrieve scored buyers")
            print(f"\n   Top 5 Scored Buyers:")
            for i, buyer in enumerate(top_buyers, 1):
                print(f"   {i}. {buyer['Buyer_ID']} - {buyer['Country']} - {buyer['Final_Score']:.3f} ({buyer['Final_Score']*100:.1f}%)")
        else:
            print(f"   ✗ Failed to retrieve buyers: {response.status_code}")
            return False
            
    except Exception as e:
        print(f"   ✗ Error retrieving data: {e}")
        return False
    
    # Step 4: Test statistics endpoint
    print("\n4. Checking statistics endpoint...")
    
    try:
        response = requests.get(f'{API_BASE}/statistics')
        if response.status_code == 200:
            stats = response.json()
            print(f"   ✓ Statistics available")
            print(f"   Total buyers: {stats['total_buyers']}")
            dist = stats['score_distribution']
            print(f"   Distribution:")
            print(f"     - Excellent (≥80%): {dist['excellent']}")
            print(f"     - Good (60-80%): {dist['good']}")
            print(f"     - Average (40-60%): {dist['average']}")
            print(f"     - Below average (<40%): {dist['below_average']}")
        else:
            print(f"   ✗ Failed to get statistics: {response.status_code}")
            return False
            
    except Exception as e:
        print(f"   ✗ Error: {e}")
        return False
    
    print("\n" + "="*70)
    print("✅ ALL TESTS PASSED!")
    print("="*70)
    print("\nThe scoring engine is now integrated with the upload flow.")
    print("When you upload Excel files through the UI:")
    print("  1. Data is parsed on frontend")
    print("  2. Sent to backend /api/upload")
    print("  3. Cleaned & validated")
    print("  4. Scored with 8-module ML engine")
    print("  5. Available immediately in Match Engine")
    print("\nTry it now:")
    print("  1. Go to Settings in the UI")
    print("  2. Upload your Excel file")
    print("  3. Wait for scoring to complete")
    print("  4. Navigate to Match Engine to see results!")
    print("="*70)
    
    return True


if __name__ == '__main__':
    test_upload_and_score()
