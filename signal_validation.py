"""
EXIM Buyer Matchmaking Signal Validation Pipeline

Purpose: Validate which features truly influence Response_Probability
to ensure scoring weights are data-driven and defensible.

This analysis informs:
- Intent Block weights
- Credibility Block weights
- Risk Adjustment factors
- Size Compatibility scoring

Author: Data Science Team
Date: 2026-02-21
"""

import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.preprocessing import LabelEncoder
from sklearn.model_selection import train_test_split
from typing import Dict, List, Tuple
import warnings
warnings.filterwarnings('ignore')


# =============================================================================
# FEATURE ENGINEERING FOR ANALYTICS
# =============================================================================

def engineer_composite_features(df: pd.DataFrame) -> pd.DataFrame:
    """
    Create composite indices for signal validation.
    
    These indices aggregate related signals to reduce dimensionality
    and improve interpretability.
    """
    df = df.copy()
    
    # Risk Index: Average of geopolitical/economic risk factors (0-1)
    risk_components = [
        'Tariff_News', 'StockMarket_Shock', 'War_Event',
        'Natural_Calamity', 'Currency_Fluctuation'
    ]
    df['Risk_Index'] = df[risk_components].mean(axis=1)
    
    # Behavior Index: Average of engagement signals (0-1)
    behavior_components = [
        'Engagement_Spike', 'SalesNav_ProfileVisits',
        'DecisionMaker_Change', 'Hiring_Growth', 'Funding_Event'
    ]
    df['Behavior_Index'] = df[behavior_components].mean(axis=1)
    
    # Credibility Base: Sum of reliability indicators (0-2)
    df['Credibility_Base'] = (
        df['Good_Payment_History'] + df['Prompt_Response']
    )
    
    print("Engineered composite features:")
    print(f"  - Risk_Index (range: {df['Risk_Index'].min():.2f} to {df['Risk_Index'].max():.2f})")
    print(f"  - Behavior_Index (range: {df['Behavior_Index'].min():.2f} to {df['Behavior_Index'].max():.2f})")
    print(f"  - Credibility_Base (range: {df['Credibility_Base'].min():.0f} to {df['Credibility_Base'].max():.0f})")
    
    return df


# =============================================================================
# MODULE 1: BASIC STATISTICAL SUMMARY
# =============================================================================

def run_basic_analytics(df: pd.DataFrame) -> Dict:
    """
    Generate comprehensive statistical summary of the dataset.
    
    Returns:
        Dictionary containing statistical summaries and data quality metrics
    """
    print("\n" + "="*80)
    print("MODULE 1: BASIC STATISTICAL SUMMARY")
    print("="*80)
    
    # Dataset overview
    print(f"\nDataset Shape: {df.shape[0]} records x {df.shape[1]} columns")
    print(f"Memory Usage: {df.memory_usage(deep=True).sum() / 1024**2:.2f} MB")
    
    # Identify column types
    numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
    categorical_cols = df.select_dtypes(include=['object']).columns.tolist()
    datetime_cols = df.select_dtypes(include=['datetime64']).columns.tolist()
    
    print(f"\nColumn Types:")
    print(f"  - Numeric: {len(numeric_cols)}")
    print(f"  - Categorical: {len(categorical_cols)}")
    print(f"  - Datetime: {len(datetime_cols)}")
    
    # Missing value report
    print("\n" + "-"*80)
    print("MISSING VALUE REPORT")
    print("-"*80)
    
    missing_stats = pd.DataFrame({
        'Column': df.columns,
        'Missing_Count': df.isnull().sum(),
        'Missing_Pct': (df.isnull().sum() / len(df) * 100).round(2)
    })
    missing_stats = missing_stats[missing_stats['Missing_Count'] > 0].sort_values(
        'Missing_Count', ascending=False
    )
    
    if len(missing_stats) > 0:
        print(missing_stats.to_string(index=False))
    else:
        print("No missing values detected!")
    
    # Descriptive statistics for numeric columns
    print("\n" + "-"*80)
    print("DESCRIPTIVE STATISTICS - NUMERIC FEATURES")
    print("-"*80)
    
    # Key numeric columns for analysis
    key_numeric = [
        'Avg_Order_Tons', 'Revenue_Size_USD', 'Team_Size',
        'Intent_Score', 'Response_Probability'
    ]
    
    if all(col in df.columns for col in key_numeric):
        desc_stats = df[key_numeric].describe().T
        desc_stats['cv'] = (desc_stats['std'] / desc_stats['mean']).round(2)
        print(desc_stats.to_string())
    
    # Binary feature distribution
    print("\n" + "-"*80)
    print("BINARY FEATURE DISTRIBUTION")
    print("-"*80)
    
    binary_cols = [
        'Good_Payment_History', 'Prompt_Response', 'Hiring_Growth',
        'Funding_Event', 'Engagement_Spike', 'SalesNav_ProfileVisits',
        'DecisionMaker_Change', 'Tariff_News', 'StockMarket_Shock',
        'War_Event', 'Natural_Calamity', 'Currency_Fluctuation'
    ]
    
    binary_stats = []
    for col in binary_cols:
        if col in df.columns:
            positive_rate = df[col].mean() * 100
            binary_stats.append({
                'Feature': col,
                'Positive_Rate_%': round(positive_rate, 2),
                'Count_1': df[col].sum(),
                'Count_0': (df[col] == 0).sum()
            })
    
    binary_df = pd.DataFrame(binary_stats).sort_values(
        'Positive_Rate_%', ascending=False
    )
    print(binary_df.to_string(index=False))
    
    # Categorical feature distribution
    if categorical_cols:
        print("\n" + "-"*80)
        print("CATEGORICAL FEATURE DISTRIBUTION")
        print("-"*80)
        
        for col in categorical_cols:
            if col not in ['Record_ID', 'Buyer_ID']:
                print(f"\n{col}:")
                value_counts = df[col].value_counts().head(10)
                for val, count in value_counts.items():
                    pct = count / len(df) * 100
                    print(f"  {val}: {count} ({pct:.1f}%)")
    
    return {
        'shape': df.shape,
        'missing_stats': missing_stats,
        'numeric_summary': df[key_numeric].describe() if all(col in df.columns for col in key_numeric) else None,
        'binary_stats': binary_df
    }


# =============================================================================
# MODULE 2: CORRELATION ANALYSIS
# =============================================================================

def run_correlation_analysis(df: pd.DataFrame) -> Dict:
    """
    Analyze correlations between features and target variables.
    
    Focus on:
    - Response_Probability (primary target)
    - Intent_Score (secondary signal)
    
    Returns:
        Dictionary with correlation matrices and top correlates
    """
    print("\n" + "="*80)
    print("MODULE 2: CORRELATION ANALYSIS")
    print("="*80)
    
    # Select numeric columns for correlation
    numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
    
    # Exclude ID columns
    exclude_cols = ['Record_ID', 'Buyer_ID']
    numeric_cols = [col for col in numeric_cols if col not in exclude_cols]
    
    # Compute correlation matrix
    corr_matrix = df[numeric_cols].corr()
    
    # Extract correlations with Response_Probability
    if 'Response_Probability' in numeric_cols:
        print("\n" + "-"*80)
        print("CORRELATIONS WITH RESPONSE_PROBABILITY (PRIMARY TARGET)")
        print("-"*80)
        
        response_corr = corr_matrix['Response_Probability'].drop('Response_Probability')
        response_corr = response_corr.sort_values(ascending=False)
        
        print("\nTop Positive Correlations:")
        for feature, corr_val in response_corr.head(10).items():
            print(f"  {feature:.<40} {corr_val:>7.4f}")
        
        print("\nTop Negative Correlations:")
        for feature, corr_val in response_corr.tail(5).items():
            print(f"  {feature:.<40} {corr_val:>7.4f}")
        
        # Identify strong signals (|corr| > 0.3)
        strong_signals = response_corr[abs(response_corr) > 0.3]
        if len(strong_signals) > 0:
            print(f"\nStrong Signals (|correlation| > 0.3): {len(strong_signals)}")
            for feature, corr_val in strong_signals.items():
                print(f"  {feature}: {corr_val:.4f}")
        else:
            print("\nNo features with |correlation| > 0.3 detected.")
    else:
        print("\nWARNING: Response_Probability not found in dataset")
        response_corr = None
    
    # Extract correlations with Intent_Score
    if 'Intent_Score' in numeric_cols:
        print("\n" + "-"*80)
        print("CORRELATIONS WITH INTENT_SCORE (SECONDARY SIGNAL)")
        print("-"*80)
        
        intent_corr = corr_matrix['Intent_Score'].drop('Intent_Score')
        intent_corr = intent_corr.sort_values(ascending=False)
        
        print("\nTop Correlations with Intent_Score:")
        for feature, corr_val in intent_corr.head(10).items():
            print(f"  {feature:.<40} {corr_val:>7.4f}")
    else:
        intent_corr = None
    
    # Composite feature correlations
    composite_features = ['Risk_Index', 'Behavior_Index', 'Credibility_Base']
    if all(feat in df.columns for feat in composite_features):
        print("\n" + "-"*80)
        print("COMPOSITE FEATURE CORRELATIONS")
        print("-"*80)
        
        for comp_feat in composite_features:
            if 'Response_Probability' in df.columns:
                corr_val = df[[comp_feat, 'Response_Probability']].corr().iloc[0, 1]
                print(f"  {comp_feat} <-> Response_Probability: {corr_val:.4f}")
    
    # Cross-correlations between composite features
    print("\n" + "-"*80)
    print("COMPOSITE FEATURE INTERCORRELATIONS")
    print("-"*80)
    
    if all(feat in df.columns for feat in composite_features):
        comp_corr = df[composite_features].corr()
        print(comp_corr.to_string())
    
    return {
        'correlation_matrix': corr_matrix,
        'response_correlations': response_corr,
        'intent_correlations': intent_corr
    }


# =============================================================================
# MODULE 3: FEATURE IMPORTANCE MODELING
# =============================================================================

def prepare_features_for_modeling(df: pd.DataFrame) -> Tuple[pd.DataFrame, pd.Series, List[str]]:
    """
    Prepare features for RandomForest modeling.
    
    - Exclude ID columns and Date
    - Encode categorical variables
    - Target: Response_Probability
    
    Returns:
        X (features), y (target), feature_names
    """
    df = df.copy()
    
    # Exclude non-predictive columns
    exclude_cols = ['Record_ID', 'Buyer_ID', 'Date', 'Response_Probability']
    feature_cols = [col for col in df.columns if col not in exclude_cols]
    
    # Separate categorical and numeric
    X = df[feature_cols].copy()
    y = df['Response_Probability'].copy()
    
    # Encode categorical variables
    categorical_cols = X.select_dtypes(include=['object']).columns.tolist()
    
    encoders = {}
    for col in categorical_cols:
        le = LabelEncoder()
        X[col] = X[col].fillna('Unknown')
        X[col] = le.fit_transform(X[col].astype(str))
        encoders[col] = le
    
    # Fill missing values in numeric columns
    numeric_cols = X.select_dtypes(include=[np.number]).columns.tolist()
    for col in numeric_cols:
        X[col] = X[col].fillna(X[col].median())
    
    feature_names = X.columns.tolist()
    
    return X, y, feature_names


def run_feature_importance(df: pd.DataFrame, n_estimators: int = 100) -> Dict:
    """
    Train RandomForest to extract feature importances.
    
    This is NOT for prediction - it's for signal validation.
    
    Args:
        df: Input dataframe
        n_estimators: Number of trees in RandomForest
        
    Returns:
        Dictionary with feature importances and model metrics
    """
    print("\n" + "="*80)
    print("MODULE 3: FEATURE IMPORTANCE MODELING")
    print("="*80)
    
    # Prepare features
    print("\nPreparing features for modeling...")
    X, y, feature_names = prepare_features_for_modeling(df)
    
    print(f"  Features: {X.shape[1]}")
    print(f"  Samples: {X.shape[0]}")
    print(f"  Target Range: [{y.min():.3f}, {y.max():.3f}]")
    
    # Split for validation (not for deployment, just for signal validation)
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )
    
    print(f"\nTrain samples: {len(X_train)}")
    print(f"Test samples: {len(X_test)}")
    
    # Train RandomForestRegressor
    print(f"\nTraining RandomForestRegressor (n_estimators={n_estimators})...")
    
    rf_model = RandomForestRegressor(
        n_estimators=n_estimators,
        max_depth=10,
        min_samples_split=10,
        min_samples_leaf=5,
        random_state=42,
        n_jobs=-1
    )
    
    rf_model.fit(X_train, y_train)
    
    # Model performance (for validation only)
    train_score = rf_model.score(X_train, y_train)
    test_score = rf_model.score(X_test, y_test)
    
    print(f"\nModel R² Scores:")
    print(f"  Train R²: {train_score:.4f}")
    print(f"  Test R²:  {test_score:.4f}")
    print(f"  Overfit:  {(train_score - test_score):.4f}")
    
    # Extract feature importances
    importances = rf_model.feature_importances_
    
    # Create feature importance dataframe
    feature_importance_df = pd.DataFrame({
        'Feature': feature_names,
        'Importance': importances
    }).sort_values('Importance', ascending=False)
    
    # Display top features
    print("\n" + "-"*80)
    print("FEATURE IMPORTANCE RANKING (TOP 15)")
    print("-"*80)
    
    top_n = min(15, len(feature_importance_df))
    for i, row in feature_importance_df.head(top_n).iterrows():
        bar_length = int(row['Importance'] * 50)
        bar = '#' * bar_length
        print(f"{row['Feature']:.<40} {row['Importance']:>7.4f} {bar}")
    
    # Calculate cumulative importance
    feature_importance_df['Cumulative_Importance'] = feature_importance_df['Importance'].cumsum()
    
    # How many features explain 80% of variance?
    features_80pct = (feature_importance_df['Cumulative_Importance'] <= 0.80).sum()
    
    print(f"\n\nFeatures explaining 80% of importance: {features_80pct}")
    print(f"Total features: {len(feature_importance_df)}")
    print(f"Concentration: {features_80pct}/{len(feature_importance_df)} ({features_80pct/len(feature_importance_df)*100:.1f}%)")
    
    return {
        'feature_importance': feature_importance_df,
        'model': rf_model,
        'train_score': train_score,
        'test_score': test_score,
        'feature_names': feature_names
    }


# =============================================================================
# MODULE 4: INTEGRATED SIGNAL ANALYSIS
# =============================================================================

def analyze_signals(df: pd.DataFrame) -> Dict:
    """
    Comprehensive signal validation pipeline.
    
    Orchestrates all analysis modules and synthesizes insights.
    
    Returns:
        Dictionary containing all analysis results and key insights
    """
    print("\n" + "="*80)
    print("EXIM BUYER MATCHMAKING - SIGNAL VALIDATION PIPELINE")
    print("="*80)
    print(f"Analysis Date: 2026-02-21")
    print(f"Purpose: Validate features driving Response_Probability")
    print(f"Dataset: {len(df)} records")
    print("="*80)
    
    # Engineer composite features first
    print("\n" + "="*80)
    print("FEATURE ENGINEERING")
    print("="*80)
    df = engineer_composite_features(df)
    
    # Run all analysis modules
    basic_stats = run_basic_analytics(df)
    corr_results = run_correlation_analysis(df)
    importance_results = run_feature_importance(df)
    
    # Synthesize insights
    print("\n" + "="*80)
    print("MODULE 4: SIGNAL VALIDATION SYNTHESIS")
    print("="*80)
    
    print("\n" + "-"*80)
    print("KEY INSIGHTS - DRIVERS OF RESPONSE_PROBABILITY")
    print("-"*80)
    
    # Get top features by importance
    top_importance = importance_results['feature_importance'].head(10)
    
    # Get top features by correlation
    if corr_results['response_correlations'] is not None:
        top_corr_positive = corr_results['response_correlations'].head(10)
        top_corr_abs = corr_results['response_correlations'].abs().sort_values(ascending=False).head(10)
    
    print("\n1. TOP 10 FEATURES BY IMPORTANCE (RandomForest):")
    for i, row in top_importance.iterrows():
        print(f"   {row['Feature']:.<45} {row['Importance']:>7.4f}")
    
    if corr_results['response_correlations'] is not None:
        print("\n2. TOP 10 FEATURES BY ABSOLUTE CORRELATION:")
        for feature, corr_val in top_corr_abs.items():
            direction = "+" if corr_results['response_correlations'][feature] > 0 else "-"
            print(f"   {feature:.<45} {corr_val:>7.4f} {direction}")
    
    # Identify consensus features (high in both importance and correlation)
    print("\n" + "-"*80)
    print("CONSENSUS SIGNALS (High importance AND high correlation)")
    print("-"*80)
    
    if corr_results['response_correlations'] is not None:
        top_importance_features = set(top_importance['Feature'].head(10))
        top_corr_features = set(top_corr_abs.head(10).index)
        
        consensus_features = top_importance_features.intersection(top_corr_features)
        
        if consensus_features:
            print("\nFeatures appearing in both Top 10 lists:")
            for feature in consensus_features:
                imp = importance_results['feature_importance'][
                    importance_results['feature_importance']['Feature'] == feature
                ]['Importance'].values[0]
                corr = corr_results['response_correlations'][feature]
                print(f"   {feature:.<45}")
                print(f"      Importance: {imp:.4f} | Correlation: {corr:+.4f}")
        else:
            print("\nNo features appear in both Top 10 lists.")
            print("This suggests importance and correlation capture different aspects.")
    
    # Scoring recommendations
    print("\n" + "-"*80)
    print("RECOMMENDATIONS FOR SCORING BLOCK WEIGHTS")
    print("-"*80)
    
    print("\nBased on feature importance and correlation analysis:")
    
    # Intent Block
    intent_features = ['Intent_Score', 'Behavior_Index', 'Engagement_Spike', 
                       'SalesNav_ProfileVisits']
    intent_importance = importance_results['feature_importance'][
        importance_results['feature_importance']['Feature'].isin(intent_features)
    ]['Importance'].sum()
    
    print(f"\n1. INTENT BLOCK (combined importance: {intent_importance:.4f})")
    for feat in intent_features:
        if feat in importance_results['feature_importance']['Feature'].values:
            imp = importance_results['feature_importance'][
                importance_results['feature_importance']['Feature'] == feat
            ]['Importance'].values[0]
            print(f"   - {feat}: {imp:.4f}")
    
    # Credibility Block
    cred_features = ['Good_Payment_History', 'Prompt_Response', 'Credibility_Base']
    cred_importance = importance_results['feature_importance'][
        importance_results['feature_importance']['Feature'].isin(cred_features)
    ]['Importance'].sum()
    
    print(f"\n2. CREDIBILITY BLOCK (combined importance: {cred_importance:.4f})")
    for feat in cred_features:
        if feat in importance_results['feature_importance']['Feature'].values:
            imp = importance_results['feature_importance'][
                importance_results['feature_importance']['Feature'] == feat
            ]['Importance'].values[0]
            print(f"   - {feat}: {imp:.4f}")
    
    # Risk Adjustment
    risk_features = ['Risk_Index', 'Tariff_News', 'StockMarket_Shock', 
                     'War_Event', 'Currency_Fluctuation']
    risk_importance = importance_results['feature_importance'][
        importance_results['feature_importance']['Feature'].isin(risk_features)
    ]['Importance'].sum()
    
    print(f"\n3. RISK ADJUSTMENT (combined importance: {risk_importance:.4f})")
    for feat in risk_features:
        if feat in importance_results['feature_importance']['Feature'].values:
            imp = importance_results['feature_importance'][
                importance_results['feature_importance']['Feature'] == feat
            ]['Importance'].values[0]
            print(f"   - {feat}: {imp:.4f}")
    
    # Size/Financial
    size_features = ['Avg_Order_Tons', 'Revenue_Size_USD', 'Team_Size']
    size_importance = importance_results['feature_importance'][
        importance_results['feature_importance']['Feature'].isin(size_features)
    ]['Importance'].sum()
    
    print(f"\n4. SIZE/FINANCIAL (combined importance: {size_importance:.4f})")
    for feat in size_features:
        if feat in importance_results['feature_importance']['Feature'].values:
            imp = importance_results['feature_importance'][
                importance_results['feature_importance']['Feature'] == feat
            ]['Importance'].values[0]
            print(f"   - {feat}: {imp:.4f}")
    
    # Final summary
    print("\n" + "="*80)
    print("SIGNAL VALIDATION COMPLETE")
    print("="*80)
    print("\nKey Takeaways:")
    print(f"  - Total features analyzed: {len(importance_results['feature_importance'])}")
    print(f"  - Model R² (test): {importance_results['test_score']:.4f}")
    print(f"  - Top feature importance: {top_importance.iloc[0]['Importance']:.4f}")
    print(f"  - Top 10 features explain: {top_importance.head(10)['Importance'].sum()*100:.1f}% of variance")
    
    print("\nThese insights should inform:")
    print("  [OK] Scoring block weight allocation")
    print("  [OK] Feature selection for production model")
    print("  [OK] Data collection priorities")
    print("  [OK] A/B test design")
    
    return {
        'basic_stats': basic_stats,
        'correlation_results': corr_results,
        'importance_results': importance_results,
        'engineered_df': df
    }


# =============================================================================
# UTILITY: EXPORT RESULTS
# =============================================================================

def export_signal_validation_report(results: Dict, output_path: str = 'signal_validation_report.csv'):
    """
    Export feature importance and correlation results to CSV.
    
    Args:
        results: Output from analyze_signals()
        output_path: Path to save report
    """
    importance_df = results['importance_results']['feature_importance'].copy()
    
    # Add correlation if available
    if results['correlation_results']['response_correlations'] is not None:
        corr_series = results['correlation_results']['response_correlations']
        importance_df['Correlation'] = importance_df['Feature'].map(corr_series)
    
    # Add absolute correlation
    if 'Correlation' in importance_df.columns:
        importance_df['Abs_Correlation'] = importance_df['Correlation'].abs()
    
    # Rank features
    importance_df['Importance_Rank'] = range(1, len(importance_df) + 1)
    
    if 'Abs_Correlation' in importance_df.columns:
        # Handle NaN values before ranking
        importance_df['Correlation_Rank'] = importance_df['Abs_Correlation'].rank(
            ascending=False, method='min', na_option='bottom'
        )
        # Only convert non-NaN values to int
        importance_df['Correlation_Rank'] = importance_df['Correlation_Rank'].apply(
            lambda x: int(x) if pd.notna(x) else None
        )
    
    # Save to CSV
    importance_df.to_csv(output_path, index=False)
    print(f"\n[OK] Signal validation report exported to: {output_path}")
    
    return importance_df


# =============================================================================
# MAIN EXECUTION
# =============================================================================

def main():
    """
    Run signal validation pipeline on sample EXIM data.
    """
    # Import data generation from existing pipeline
    try:
        from exim_data_pipeline import main as generate_sample_data
        print("Loading sample data from exim_data_pipeline...")
        cleaned_df, _ = generate_sample_data()
        
        # We need the original uncleaned data for this analysis
        # So let's generate fresh data
        print("\nGenerating fresh sample data for signal validation...")
        
    except ImportError:
        print("Could not import from exim_data_pipeline. Generating standalone data...")
    
    # Generate sample data
    np.random.seed(42)
    n_samples = 2000
    
    sample_data = {
        'Record_ID': [f'REC_{i:05d}' for i in range(n_samples)],
        'Date': pd.date_range('2024-01-01', periods=n_samples, freq='6H'),
        'Buyer_ID': [f'BUY_{i:04d}' for i in range(n_samples)],
        'Country': np.random.choice(['USA', 'Germany', 'China', 'India', 'Brazil', 'Japan'], n_samples),
        'Industry': np.random.choice(['Textiles', 'Electronics', 'Automotive', 'Food', 'Pharma'], n_samples),
        'Avg_Order_Tons': np.random.exponential(50, n_samples),
        'Revenue_Size_USD': np.random.exponential(500000, n_samples),
        'Team_Size': np.random.poisson(25, n_samples),
        'Certification': np.random.choice(['ISO_9001', 'ISO_14001', 'None'], n_samples),
        'Good_Payment_History': np.random.binomial(1, 0.7, n_samples),
        'Prompt_Response': np.random.binomial(1, 0.6, n_samples),
        'Hiring_Growth': np.random.binomial(1, 0.3, n_samples),
        'Funding_Event': np.random.binomial(1, 0.2, n_samples),
        'Engagement_Spike': np.random.binomial(1, 0.4, n_samples),
        'SalesNav_ProfileVisits': np.random.binomial(1, 0.5, n_samples),
        'DecisionMaker_Change': np.random.binomial(1, 0.25, n_samples),
        'Intent_Score': np.random.uniform(0, 100, n_samples),
        'Preferred_Channel': np.random.choice(['Email', 'LinkedIn', 'Phone', 'WhatsApp'], n_samples),
        'Tariff_News': np.random.binomial(1, 0.15, n_samples),
        'StockMarket_Shock': np.random.binomial(1, 0.1, n_samples),
        'War_Event': np.random.binomial(1, 0.05, n_samples),
        'Natural_Calamity': np.random.binomial(1, 0.08, n_samples),
        'Currency_Fluctuation': np.random.binomial(1, 0.2, n_samples),
    }
    
    df = pd.DataFrame(sample_data)
    
    # Create Response_Probability with realistic dependencies
    # Intent_Score is the strongest driver
    df['Response_Probability'] = (
        0.4 * (df['Intent_Score'] / 100) +  # Intent is dominant
        0.2 * df['Good_Payment_History'] +   # Credibility matters
        0.15 * df['Prompt_Response'] +
        0.1 * df['Engagement_Spike'] +
        0.05 * df['SalesNav_ProfileVisits'] +
        0.05 * df['Hiring_Growth'] +
        0.05 * df['Funding_Event'] +
        -0.05 * df['Tariff_News'] +           # Risk reduces probability
        -0.03 * df['War_Event'] +
        np.random.normal(0, 0.1, n_samples)   # Random noise
    )
    
    # Clip to [0, 1]
    df['Response_Probability'] = df['Response_Probability'].clip(0, 1)
    
    print(f"\nGenerated {len(df)} sample records")
    print(f"Response_Probability range: [{df['Response_Probability'].min():.3f}, {df['Response_Probability'].max():.3f}]")
    print(f"Response_Probability mean: {df['Response_Probability'].mean():.3f}")
    
    # Run signal validation
    results = analyze_signals(df)
    
    # Export report
    export_signal_validation_report(results)
    
    print("\n" + "="*80)
    print("[OK] Signal Validation Pipeline Complete!")
    print("="*80)
    
    return results


if __name__ == "__main__":
    results = main()
