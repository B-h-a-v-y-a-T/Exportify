"""
Advanced Usage Examples for EXIM Data Pipeline

This script demonstrates various usage patterns and integration scenarios.
"""

import pandas as pd
import numpy as np
from exim_data_pipeline import EXIMDataPipeline
import pickle
from datetime import datetime, timedelta


# ============================================================================
# Example 1: Basic Usage with CSV Files
# ============================================================================

def example_basic_csv_processing():
    """Process data from CSV file."""
    print("\n" + "="*70)
    print("EXAMPLE 1: Basic CSV Processing")
    print("="*70)
    
    # Create sample CSV
    sample_data = create_sample_dataset(500)
    sample_data.to_csv('sample_buyers.csv', index=False)
    print("✓ Created sample_buyers.csv")
    
    # Load and process
    df = pd.read_csv('sample_buyers.csv')
    print(f"Loaded {len(df)} records")
    
    pipeline = EXIMDataPipeline(scale_scores=True)
    cleaned_df = pipeline.fit_transform(df)
    
    # Save output
    cleaned_df.to_csv('cleaned_buyers.csv', index=False)
    print(f"✓ Saved {len(cleaned_df)} cleaned records to cleaned_buyers.csv")
    
    return cleaned_df


# ============================================================================
# Example 2: Train-Test Split Workflow
# ============================================================================

def example_train_test_workflow():
    """Demonstrate proper train-test processing."""
    print("\n" + "="*70)
    print("EXAMPLE 2: Train-Test Split Workflow")
    print("="*70)
    
    # Create datasets
    train_data = create_sample_dataset(800)
    test_data = create_sample_dataset(200)
    
    print(f"Train size: {len(train_data)}")
    print(f"Test size: {len(test_data)}")
    
    # Initialize pipeline
    pipeline = EXIMDataPipeline(scale_scores=True)
    
    # Fit on training data ONLY
    print("\nFitting pipeline on training data...")
    pipeline.fit(train_data)
    
    # Transform both datasets
    print("Transforming training data...")
    train_cleaned = pipeline.transform(train_data)
    
    print("Transforming test data...")
    test_cleaned = pipeline.transform(test_data)
    
    print(f"\n✓ Train shape: {train_cleaned.shape}")
    print(f"✓ Test shape: {test_cleaned.shape}")
    
    # Save pipeline for production
    with open('trained_pipeline.pkl', 'wb') as f:
        pickle.dump(pipeline, f)
    print("✓ Pipeline saved to trained_pipeline.pkl")
    
    return train_cleaned, test_cleaned, pipeline


# ============================================================================
# Example 3: Real-time Single Record Processing
# ============================================================================

def example_realtime_processing():
    """Process single records in real-time (API scenario)."""
    print("\n" + "="*70)
    print("EXAMPLE 3: Real-time Single Record Processing")
    print("="*70)
    
    # Train pipeline
    train_data = create_sample_dataset(1000)
    pipeline = EXIMDataPipeline()
    pipeline.fit(train_data)
    
    # Simulate real-time records
    def process_incoming_buyer(buyer_dict, pipeline):
        """Process a single buyer record."""
        df = pd.DataFrame([buyer_dict])
        cleaned = pipeline.transform(df)
        return cleaned.iloc[0].to_dict()
    
    # Example records
    incoming_records = [
        {
            'Record_ID': 'REC_NEW_001',
            'Date': '2026-02-21',
            'Buyer_ID': 'BUY_9999',
            'Country': 'Japan',
            'Industry': 'Electronics',
            'Avg_Order_Tons': 75.5,
            'Revenue_Size_USD': 2500000,
            'Team_Size': 150,
            'Certification': 'ISO_9001',
            'Good_Payment_History': 1,
            'Prompt_Response': 1,
            'Hiring_Growth': 1,
            'Funding_Event': 0,
            'Engagement_Spike': 1,
            'SalesNav_ProfileVisits': 1,
            'DecisionMaker_Change': 0,
            'Intent_Score': 85.0,
            'Preferred_Channel': 'Email',
            'Response_Probability': 0.82,
            'Tariff_News': 0,
            'StockMarket_Shock': 0,
            'War_Event': 0,
            'Natural_Calamity': 0,
            'Currency_Fluctuation': 1,
        }
    ]
    
    print("\nProcessing incoming records...")
    for record in incoming_records:
        processed = process_incoming_buyer(record, pipeline)
        print(f"\nRecord: {record['Record_ID']}")
        print(f"  Risk Index: {processed.get('Risk_Index', 'N/A'):.3f}")
        print(f"  Behavior Index: {processed.get('Behavior_Index', 'N/A'):.3f}")
        print(f"  Credibility Base: {processed.get('Credibility_Base', 'N/A'):.3f}")
    
    print("\n✓ Real-time processing successful")


# ============================================================================
# Example 4: Batch Processing Large Datasets
# ============================================================================

def example_batch_processing():
    """Process large datasets in batches."""
    print("\n" + "="*70)
    print("EXAMPLE 4: Batch Processing")
    print("="*70)
    
    # Create large dataset
    large_data = create_sample_dataset(5000)
    large_data.to_csv('large_dataset.csv', index=False)
    
    # Train pipeline on subset
    sample = large_data.sample(n=1000, random_state=42)
    pipeline = EXIMDataPipeline()
    pipeline.fit(sample)
    
    # Process in batches
    batch_size = 1000
    results = []
    
    print(f"\nProcessing {len(large_data)} records in batches of {batch_size}...")
    
    for i in range(0, len(large_data), batch_size):
        batch = large_data.iloc[i:i+batch_size]
        cleaned_batch = pipeline.transform(batch)
        results.append(cleaned_batch)
        print(f"  Processed batch {i//batch_size + 1}: {len(cleaned_batch)} records")
    
    # Combine results
    final_result = pd.concat(results, ignore_index=True)
    final_result.to_csv('large_dataset_cleaned.csv', index=False)
    
    print(f"\n✓ Processed total: {len(final_result)} records")
    print(f"✓ Saved to large_dataset_cleaned.csv")
    
    return final_result


# ============================================================================
# Example 5: Scoring Engine Integration
# ============================================================================

def example_scoring_engine():
    """Integrate with matchmaking scoring engine."""
    print("\n" + "="*70)
    print("EXAMPLE 5: Scoring Engine Integration")
    print("="*70)
    
    # Process data
    data = create_sample_dataset(100)
    pipeline = EXIMDataPipeline(scale_scores=True)
    cleaned = pipeline.fit_transform(data)
    
    # Define scoring function
    def calculate_matchmaking_score(row):
        """
        Calculate buyer matchmaking score using cleaned features.
        
        Score Components:
        - 30% Behavior Index (engagement signals)
        - 30% Credibility Base (reliability)
        - 20% Intent Score (normalized)
        - 20% Inverse Risk (stability)
        """
        behavior_score = row['Behavior_Index'] * 0.30
        credibility_score = row['Credibility_Base'] * 0.30
        
        # Normalize Intent_Score if not already scaled
        if 'Intent_Score_scaled' in row:
            intent_normalized = (row['Intent_Score_scaled'] + 3) / 6  # Roughly 0-1
        else:
            intent_normalized = row['Intent_Score'] / 100
        intent_score = intent_normalized * 0.20
        
        # Inverse risk (lower risk = higher score)
        risk_score = (1 - row['Risk_Index']) * 0.20
        
        total_score = behavior_score + credibility_score + intent_score + risk_score
        return round(total_score * 100, 2)  # Scale to 0-100
    
    # Apply scoring
    cleaned['Matchmaking_Score'] = cleaned.apply(calculate_matchmaking_score, axis=1)
    
    # Show top buyers
    top_buyers = cleaned.nlargest(10, 'Matchmaking_Score')[
        ['Buyer_ID', 'Country', 'Industry', 'Matchmaking_Score', 
         'Risk_Index', 'Behavior_Index', 'Credibility_Base']
    ]
    
    print("\nTop 10 Buyers by Matchmaking Score:")
    print(top_buyers.to_string(index=False))
    
    # Score distribution
    print(f"\nScore Statistics:")
    print(f"  Mean: {cleaned['Matchmaking_Score'].mean():.2f}")
    print(f"  Median: {cleaned['Matchmaking_Score'].median():.2f}")
    print(f"  Std Dev: {cleaned['Matchmaking_Score'].std():.2f}")
    print(f"  Min: {cleaned['Matchmaking_Score'].min():.2f}")
    print(f"  Max: {cleaned['Matchmaking_Score'].max():.2f}")
    
    return cleaned


# ============================================================================
# Example 6: Time-Series Analysis
# ============================================================================

def example_time_series_analysis():
    """Analyze trends using time features."""
    print("\n" + "="*70)
    print("EXAMPLE 6: Time-Series Analysis")
    print("="*70)
    
    # Create time-spanning dataset
    data = create_sample_dataset(1000)
    pipeline = EXIMDataPipeline()
    cleaned = pipeline.fit_transform(data)
    
    # Analyze by quarter
    quarterly_stats = cleaned.groupby(['Year', 'Quarter']).agg({
        'Risk_Index': 'mean',
        'Behavior_Index': 'mean',
        'Credibility_Base': 'mean',
        'Revenue_Size_USD': 'mean',
        'Buyer_ID': 'count'
    }).round(3)
    
    quarterly_stats.rename(columns={'Buyer_ID': 'Count'}, inplace=True)
    
    print("\nQuarterly Trends:")
    print(quarterly_stats)
    
    # Analyze by country
    country_stats = cleaned.groupby('Country').agg({
        'Risk_Index': 'mean',
        'Behavior_Index': 'mean',
        'Credibility_Base': 'mean',
        'Buyer_ID': 'count'
    }).round(3).sort_values('Behavior_Index', ascending=False)
    
    print("\nCountry-wise Statistics:")
    print(country_stats)
    
    return cleaned


# ============================================================================
# Example 7: Data Quality Monitoring
# ============================================================================

def example_data_quality_monitoring():
    """Monitor data quality and detect anomalies."""
    print("\n" + "="*70)
    print("EXAMPLE 7: Data Quality Monitoring")
    print("="*70)
    
    # Process data
    data = create_sample_dataset(1000)
    pipeline = EXIMDataPipeline()
    pipeline.fit(data)
    
    # Simulate new data with quality issues
    new_data = create_sample_dataset(100)
    
    # Add anomalies
    new_data.loc[0:5, 'Revenue_Size_USD'] = new_data['Revenue_Size_USD'] * 100  # Outliers
    new_data.loc[10:15, 'Avg_Order_Tons'] = np.nan  # Missing values
    
    print("\nOriginal data quality:")
    print(f"  Missing values: {new_data.isnull().sum().sum()}")
    print(f"  Revenue mean: ${new_data['Revenue_Size_USD'].mean():,.2f}")
    
    # Process with pipeline
    cleaned = pipeline.transform(new_data)
    
    print("\nAfter pipeline processing:")
    print(f"  Missing values: {cleaned.isnull().sum().sum()}")
    print(f"  Revenue mean (scaled): {cleaned['Revenue_Size_USD_scaled'].mean():.3f}")
    
    # Check for data drift
    original_risk_mean = data['Tariff_News'].mean()
    new_risk_mean = new_data['Tariff_News'].mean()
    
    print("\nData Drift Detection:")
    print(f"  Original Tariff_News rate: {original_risk_mean:.3f}")
    print(f"  New Tariff_News rate: {new_risk_mean:.3f}")
    
    if abs(new_risk_mean - original_risk_mean) > 0.1:
        print("  ⚠ WARNING: Significant drift detected!")
    else:
        print("  ✓ No significant drift")
    
    return cleaned


# ============================================================================
# Example 8: Export for Different Systems
# ============================================================================

def example_export_formats():
    """Export cleaned data in various formats."""
    print("\n" + "="*70)
    print("EXAMPLE 8: Export in Multiple Formats")
    print("="*70)
    
    # Process data
    data = create_sample_dataset(200)
    pipeline = EXIMDataPipeline()
    cleaned = pipeline.fit_transform(data)
    
    # Export as CSV
    cleaned.to_csv('export_buyers.csv', index=False)
    print("✓ Exported to CSV: export_buyers.csv")
    
    # Export as JSON
    cleaned.to_json('export_buyers.json', orient='records', indent=2)
    print("✓ Exported to JSON: export_buyers.json")
    
    # Export as Parquet (efficient for large data)
    cleaned.to_parquet('export_buyers.parquet', index=False)
    print("✓ Exported to Parquet: export_buyers.parquet")
    
    # Export summary statistics
    summary = {
        'total_records': len(cleaned),
        'date_range': {
            'start': str(cleaned['Date'].min()),
            'end': str(cleaned['Date'].max())
        },
        'countries': cleaned['Country'].nunique(),
        'industries': cleaned['Industry'].nunique(),
        'avg_risk_index': float(cleaned['Risk_Index'].mean()),
        'avg_behavior_index': float(cleaned['Behavior_Index'].mean()),
        'avg_credibility': float(cleaned['Credibility_Base'].mean()),
    }
    
    import json
    with open('export_summary.json', 'w') as f:
        json.dump(summary, f, indent=2)
    print("✓ Exported summary: export_summary.json")
    
    print(f"\nExport Summary:")
    for key, value in summary.items():
        print(f"  {key}: {value}")


# ============================================================================
# Helper Functions
# ============================================================================

def create_sample_dataset(n_samples: int) -> pd.DataFrame:
    """Create sample EXIM dataset for testing."""
    np.random.seed(42)
    
    # Generate date range
    start_date = datetime(2024, 1, 1)
    dates = [start_date + timedelta(days=np.random.randint(0, 730)) for _ in range(n_samples)]
    
    data = {
        'Record_ID': [f'REC_{i:06d}' for i in range(n_samples)],
        'Date': dates,
        'Buyer_ID': [f'BUY_{i:05d}' for i in range(n_samples)],
        'Country': np.random.choice(['USA', 'Germany', 'China', 'India', 'Brazil', 'Japan', 'UK'], n_samples),
        'Industry': np.random.choice(['Textiles', 'Electronics', 'Automotive', 'Food', 'Pharma', 'Chemicals'], n_samples),
        'Avg_Order_Tons': np.random.exponential(50, n_samples),
        'Revenue_Size_USD': np.random.exponential(500000, n_samples),
        'Team_Size': np.random.poisson(30, n_samples),
        'Certification': np.random.choice(['ISO_9001', 'ISO_14001', 'ISO_27001', 'None', np.nan], n_samples),
        'Good_Payment_History': np.random.binomial(1, 0.7, n_samples),
        'Prompt_Response': np.random.binomial(1, 0.65, n_samples),
        'Hiring_Growth': np.random.binomial(1, 0.35, n_samples),
        'Funding_Event': np.random.binomial(1, 0.25, n_samples),
        'Engagement_Spike': np.random.binomial(1, 0.45, n_samples),
        'SalesNav_ProfileVisits': np.random.binomial(1, 0.55, n_samples),
        'DecisionMaker_Change': np.random.binomial(1, 0.28, n_samples),
        'Intent_Score': np.random.uniform(0, 100, n_samples),
        'Preferred_Channel': np.random.choice(['Email', 'LinkedIn', 'Phone', 'WhatsApp', np.nan], n_samples),
        'Response_Probability': np.random.uniform(0, 1, n_samples),
        'Tariff_News': np.random.binomial(1, 0.18, n_samples),
        'StockMarket_Shock': np.random.binomial(1, 0.12, n_samples),
        'War_Event': np.random.binomial(1, 0.06, n_samples),
        'Natural_Calamity': np.random.binomial(1, 0.09, n_samples),
        'Currency_Fluctuation': np.random.binomial(1, 0.22, n_samples),
    }
    
    return pd.DataFrame(data)


# ============================================================================
# Main Execution
# ============================================================================

def main():
    """Run all examples."""
    print("\n" + "="*70)
    print("EXIM DATA PIPELINE - ADVANCED EXAMPLES")
    print("="*70)
    
    examples = [
        ("Basic CSV Processing", example_basic_csv_processing),
        ("Train-Test Workflow", example_train_test_workflow),
        ("Real-time Processing", example_realtime_processing),
        ("Batch Processing", example_batch_processing),
        ("Scoring Engine", example_scoring_engine),
        ("Time-Series Analysis", example_time_series_analysis),
        ("Data Quality Monitoring", example_data_quality_monitoring),
        ("Export Formats", example_export_formats),
    ]
    
    print("\nAvailable examples:")
    for i, (name, _) in enumerate(examples, 1):
        print(f"  {i}. {name}")
    
    print("\nRunning all examples...\n")
    
    for name, func in examples:
        try:
            func()
        except Exception as e:
            print(f"\n✗ Error in {name}: {e}")
    
    print("\n" + "="*70)
    print("ALL EXAMPLES COMPLETED")
    print("="*70)


if __name__ == "__main__":
    main()
