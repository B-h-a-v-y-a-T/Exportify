"""
EXIM Swipe-to-Export Advanced Scoring Engine

Purpose: Generate explainable, data-grounded buyer scores for intelligent matching.

This scoring engine is compatible with:
- Operations Research optimization
- Stable Matching algorithms
- Real-time score recalculation
- Explainable AI requirements
- Hybrid News Integration (Rule-based + ML calibration)

Author: Data Science Team
Date: 2026-02-22
Version: 2.2 (Hybrid News Integration)
"""

import pandas as pd
import numpy as np
from typing import Dict, Tuple, Optional
import warnings
warnings.filterwarnings('ignore')

# Import hybrid news integration system
try:
    from hybrid_news_integration import HybridNewsIntegration
    HYBRID_AVAILABLE = True
except ImportError:
    HYBRID_AVAILABLE = False
    print("Warning: Hybrid news integration not available")


# =============================================================================
# MODULE 1: INDUSTRY-WISE NORMALIZATION
# =============================================================================

def normalize_within_industry(df: pd.DataFrame) -> pd.DataFrame:
    """
    Normalize key metrics within industry groups for fair comparison.
    
    Rationale: A $1M revenue in Textiles is different from $1M in Electronics.
    Industry-specific percentile ranking ensures fairness.
    
    Args:
        df: Input dataframe with Industry column
        
    Returns:
        DataFrame with normalized columns (_norm suffix)
    """
    df = df.copy()
    
    # Features to normalize by industry
    features_to_normalize = [
        'Intent_Score',
        'Behavior_Index', 
        'Avg_Order_Tons',
        'Revenue_Size_USD'
    ]
    
    print("\n" + "="*80)
    print("MODULE 1: INDUSTRY-WISE NORMALIZATION")
    print("="*80)
    
    for feature in features_to_normalize:
        if feature not in df.columns:
            print(f"Warning: {feature} not found in dataset. Skipping normalization.")
            continue
            
        # Calculate percentile rank within each industry (0-1 scale)
        df[f'{feature}_norm'] = df.groupby('Industry')[feature].rank(pct=True)
        
        # Handle edge case: if only one company in industry, set to 0.5
        df[f'{feature}_norm'] = df[f'{feature}_norm'].fillna(0.5)
        
        print(f"Normalized {feature} by industry (range: 0-1 percentile)")
    
    print(f"\nIndustries in dataset: {df['Industry'].nunique()}")
    print(f"Samples per industry:\n{df['Industry'].value_counts().to_dict()}")
    
    return df


# =============================================================================
# MODULE 2: TREND & MOMENTUM LOGIC
# =============================================================================

def compute_trend_index(df: pd.DataFrame) -> pd.DataFrame:
    """
    Create Trend_Index from growth and engagement signals.
    
    Components:
    - Hiring_Growth (expansion signal)
    - Engagement_Spike (active interest)
    - Funding_Event (capital injection)
    - SalesNav_ProfileVisits (research activity)
    
    Returns:
        DataFrame with Trend_Index (0-1 scale)
    """
    df = df.copy()
    
    trend_components = [
        'Hiring_Growth',
        'Engagement_Spike', 
        'Funding_Event',
        'SalesNav_ProfileVisits'
    ]
    
    # Check which components exist
    available_components = [c for c in trend_components if c in df.columns]
    
    if len(available_components) == 0:
        print("Warning: No trend components found. Setting Trend_Index to 0.5")
        df['Trend_Index'] = 0.5
        return df
    
    # Trend_Index = average of available binary signals
    df['Trend_Index'] = df[available_components].mean(axis=1)
    
    print(f"\nTrend_Index created from {len(available_components)} signals:")
    print(f"  Components: {', '.join(available_components)}")
    print(f"  Range: [{df['Trend_Index'].min():.2f}, {df['Trend_Index'].max():.2f}]")
    print(f"  Mean: {df['Trend_Index'].mean():.2f}")
    
    return df


def compute_momentum_consistency(df: pd.DataFrame) -> pd.DataFrame:
    """
    Compute Momentum_Consistency_Score to reward buyers with multiple 
    aligned positive signals.
    
    Logic:
    - If 3+ growth signals active → Boost (consistency bonus)
    - If 1-2 signals active → Neutral
    - If 0 signals → Penalty (no momentum)
    
    Formula:
    Momentum_Consistency = base_score + consistency_bonus
    
    Returns:
        DataFrame with Momentum_Consistency_Score (0-1 scale)
    """
    df = df.copy()
    
    momentum_signals = [
        'Hiring_Growth',
        'Engagement_Spike',
        'Funding_Event', 
        'SalesNav_ProfileVisits',
        'DecisionMaker_Change'  # New leadership can signal change
    ]
    
    # Count active signals
    available_signals = [s for s in momentum_signals if s in df.columns]
    df['Active_Signals_Count'] = df[available_signals].sum(axis=1)
    
    # Base: Trend_Index (already computed)
    if 'Trend_Index' not in df.columns:
        df = compute_trend_index(df)
    
    # Consistency bonus logic
    def calculate_consistency(row):
        count = row['Active_Signals_Count']
        trend = row['Trend_Index']
        
        # Strong momentum: 3+ signals
        if count >= 3:
            bonus = 0.15  # 15% boost for consistency
        # Moderate momentum: 1-2 signals  
        elif count >= 1:
            bonus = 0.0   # Neutral
        # No momentum
        else:
            bonus = -0.10  # 10% penalty for stagnation
        
        # Final score = base + bonus, clipped to [0, 1]
        return np.clip(trend + bonus, 0, 1)
    
    df['Momentum_Consistency_Score'] = df.apply(calculate_consistency, axis=1)
    
    print("\n" + "-"*80)
    print("MOMENTUM CONSISTENCY SCORING")
    print("-"*80)
    print(f"Active signals distribution:")
    print(df['Active_Signals_Count'].value_counts().sort_index().to_dict())
    print(f"\nMomentum_Consistency_Score range: [{df['Momentum_Consistency_Score'].min():.2f}, {df['Momentum_Consistency_Score'].max():.2f}]")
    print(f"Mean: {df['Momentum_Consistency_Score'].mean():.2f}")
    
    return df


# =============================================================================
# MODULE 3: CREDIBILITY BLOCK
# =============================================================================

def compute_credibility_score(df: pd.DataFrame) -> pd.DataFrame:
    """
    Compute Credibility_Score based on payment reliability.
    
    Components:
    - Good_Payment_History (60% weight) - More critical
    - Prompt_Response (40% weight) - Important but secondary
    
    Formula:
    Credibility_Score = 0.6 * Good_Payment_History + 0.4 * Prompt_Response
    
    Range: [0, 1]
    
    Returns:
        DataFrame with Credibility_Score
    """
    df = df.copy()
    
    print("\n" + "="*80)
    print("MODULE 3: CREDIBILITY SCORING")
    print("="*80)
    
    # Check if components exist
    has_payment = 'Good_Payment_History' in df.columns
    has_response = 'Prompt_Response' in df.columns
    
    if has_payment and has_response:
        df['Credibility_Score'] = (
            0.6 * df['Good_Payment_History'] + 
            0.4 * df['Prompt_Response']
        )
    elif has_payment:
        df['Credibility_Score'] = df['Good_Payment_History']
        print("Warning: Using only Good_Payment_History for credibility")
    elif has_response:
        df['Credibility_Score'] = df['Prompt_Response']
        print("Warning: Using only Prompt_Response for credibility")
    else:
        df['Credibility_Score'] = 0.5
        print("Warning: No credibility components found. Setting to 0.5")
    
    print(f"\nCredibility_Score statistics:")
    print(f"  Range: [{df['Credibility_Score'].min():.2f}, {df['Credibility_Score'].max():.2f}]")
    print(f"  Mean: {df['Credibility_Score'].mean():.2f}")
    print(f"  Median: {df['Credibility_Score'].median():.2f}")
    
    # Distribution
    high_cred = (df['Credibility_Score'] >= 0.7).sum()
    medium_cred = ((df['Credibility_Score'] >= 0.4) & (df['Credibility_Score'] < 0.7)).sum()
    low_cred = (df['Credibility_Score'] < 0.4).sum()
    
    print(f"\nCredibility distribution:")
    print(f"  High (≥0.7): {high_cred} ({high_cred/len(df)*100:.1f}%)")
    print(f"  Medium (0.4-0.7): {medium_cred} ({medium_cred/len(df)*100:.1f}%)")
    print(f"  Low (<0.4): {low_cred} ({low_cred/len(df)*100:.1f}%)")
    
    return df


# =============================================================================
# MODULE 4: INTENT-EXECUTION ALIGNMENT
# =============================================================================

def compute_alignment_score(df: pd.DataFrame) -> pd.DataFrame:
    """
    Compute Intent-Execution Alignment Score.
    
    Logic: High intent with low credibility = Red flag
    
    Alignment_Score measures how well buyer's credibility supports their intent:
    - High intent + High credibility = 1.0 (Perfect alignment)
    - High intent + Low credibility = Penalty (Risky)
    - Low intent + High credibility = OK but missed opportunity
    
    Formula:
    Base_Alignment = Intent_normalized * Credibility_Score
    Penalty = if (Intent > 0.7 AND Credibility < 0.4) then -0.2
    
    Returns:
        DataFrame with Alignment_Score
    """
    df = df.copy()
    
    print("\n" + "="*80)
    print("MODULE 4: INTENT-EXECUTION ALIGNMENT")
    print("="*80)
    
    # Use normalized intent if available, otherwise raw
    if 'Intent_Score_norm' in df.columns:
        intent_col = 'Intent_Score_norm'
    elif 'Intent_Score' in df.columns:
        intent_col = 'Intent_Score'
        # Normalize to 0-1 if needed
        if df[intent_col].max() > 1:
            df['Intent_Score_norm'] = df[intent_col] / 100
            intent_col = 'Intent_Score_norm'
    else:
        print("Warning: No Intent_Score found. Setting Alignment to 0.5")
        df['Alignment_Score'] = 0.5
        return df
    
    # Ensure Credibility_Score exists
    if 'Credibility_Score' not in df.columns:
        df = compute_credibility_score(df)
    
    # Base alignment: multiplicative relationship
    df['Alignment_Base'] = df[intent_col] * df['Credibility_Score']
    
    # Identify misalignment: High intent but low credibility
    df['Misalignment_Flag'] = (
        (df[intent_col] > 0.7) & 
        (df['Credibility_Score'] < 0.4)
    ).astype(int)
    
    # Apply penalty for misalignment
    df['Alignment_Score'] = df['Alignment_Base'] - (0.2 * df['Misalignment_Flag'])
    df['Alignment_Score'] = df['Alignment_Score'].clip(0, 1)
    
    misaligned = df['Misalignment_Flag'].sum()
    print(f"\nAlignment analysis:")
    print(f"  Misaligned buyers (high intent, low credibility): {misaligned} ({misaligned/len(df)*100:.1f}%)")
    print(f"  Alignment_Score range: [{df['Alignment_Score'].min():.2f}, {df['Alignment_Score'].max():.2f}]")
    print(f"  Mean alignment: {df['Alignment_Score'].mean():.2f}")
    
    return df


# =============================================================================
# MODULE 5: RISK ADJUSTMENT
# =============================================================================

def compute_risk_adjustment(df: pd.DataFrame) -> pd.DataFrame:
    """
    Compute Risk_Adjustment factor with size-based sensitivity.
    
    Logic: Large firms are more resilient to macro shocks.
    
    Risk_Sensitivity = f(Revenue_Size_USD)
    - Small firms: High sensitivity (1.0)
    - Medium firms: Moderate sensitivity (0.7)
    - Large firms: Low sensitivity (0.4)
    
    Final Risk_Adjustment = 1 - (Risk_Index * Risk_Sensitivity)
    
    Range: [0, 1] where 1 = no risk penalty
    
    Returns:
        DataFrame with Risk_Adjustment_Factor
    """
    df = df.copy()
    
    print("\n" + "="*80)
    print("MODULE 5: RISK ADJUSTMENT WITH SIZE SENSITIVITY")
    print("="*80)
    
    # Check for Risk_Index
    if 'Risk_Index' not in df.columns:
        print("Warning: Risk_Index not found. Setting Risk_Adjustment to 1.0")
        df['Risk_Adjustment_Factor'] = 1.0
        return df
    
    # Determine firm size category
    if 'Revenue_Size_USD' in df.columns:
        # Define size thresholds (can be adjusted based on industry standards)
        revenue_25 = df['Revenue_Size_USD'].quantile(0.25)
        revenue_75 = df['Revenue_Size_USD'].quantile(0.75)
        
        def get_risk_sensitivity(revenue):
            if revenue < revenue_25:
                return 1.0  # Small firms: 100% sensitivity to risk
            elif revenue < revenue_75:
                return 0.7  # Medium firms: 70% sensitivity
            else:
                return 0.4  # Large firms: 40% sensitivity
        
        df['Risk_Sensitivity'] = df['Revenue_Size_USD'].apply(get_risk_sensitivity)
        
        print(f"Size-based risk sensitivity:")
        print(f"  Small firms (<${revenue_25:,.0f}): 100% sensitive")
        print(f"  Medium firms (${revenue_25:,.0f}-${revenue_75:,.0f}): 70% sensitive")
        print(f"  Large firms (>${revenue_75:,.0f}): 40% sensitive")
    else:
        # No size info: uniform sensitivity
        df['Risk_Sensitivity'] = 0.8
        print("Warning: Revenue_Size_USD not found. Using uniform risk sensitivity (0.8)")
    
    # Calculate risk adjustment
    # Risk_Adjustment = 1 - (Risk_Index * Sensitivity)
    # High risk → lower adjustment factor → lower final score
    df['Risk_Adjustment_Factor'] = 1 - (df['Risk_Index'] * df['Risk_Sensitivity'])
    df['Risk_Adjustment_Factor'] = df['Risk_Adjustment_Factor'].clip(0, 1)
    
    print(f"\nRisk_Adjustment_Factor statistics:")
    print(f"  Range: [{df['Risk_Adjustment_Factor'].min():.2f}, {df['Risk_Adjustment_Factor'].max():.2f}]")
    print(f"  Mean: {df['Risk_Adjustment_Factor'].mean():.2f}")
    
    # How many buyers have significant risk?
    high_risk = (df['Risk_Adjustment_Factor'] < 0.8).sum()
    print(f"  High-risk buyers (adjustment < 0.8): {high_risk} ({high_risk/len(df)*100:.1f}%)")
    
    return df


# =============================================================================
# MODULE 6: VOLATILITY SCORE
# =============================================================================

def compute_volatility_score(df: pd.DataFrame) -> pd.DataFrame:
    """
    Compute Volatility_Score to penalize currency instability.
    
    Logic: Currency_Fluctuation = 1 indicates instability
    
    Volatility_Score = 1 - Currency_Fluctuation
    (Higher volatility → lower score)
    
    Range: [0, 1]
    
    Returns:
        DataFrame with Volatility_Score
    """
    df = df.copy()
    
    print("\n" + "="*80)
    print("MODULE 6: VOLATILITY SCORING")
    print("="*80)
    
    if 'Currency_Fluctuation' in df.columns:
        # Simple inversion: volatility present → lower score
        df['Volatility_Score'] = 1 - df['Currency_Fluctuation']
        
        volatile_buyers = df['Currency_Fluctuation'].sum()
        print(f"Buyers affected by currency volatility: {volatile_buyers} ({volatile_buyers/len(df)*100:.1f}%)")
        print(f"Volatility_Score mean: {df['Volatility_Score'].mean():.2f}")
    else:
        df['Volatility_Score'] = 1.0
        print("Warning: Currency_Fluctuation not found. Setting Volatility_Score to 1.0")
    
    return df


# =============================================================================
# MODULE 7: SIZE COMPATIBILITY
# =============================================================================

def compute_size_compatibility(
    df: pd.DataFrame,
    exporter_min_capacity: float = 10,
    exporter_max_capacity: float = 100,
    optimal_utilization: float = 0.7
) -> pd.DataFrame:
    """
    Compute Size_Compatibility score between buyer order size and exporter capacity.
    
    Logic:
    - Buyer order too small → Low utilization → Lower score
    - Buyer order too large → Can't fulfill → Lower score
    - Buyer order in sweet spot (50-80% of capacity) → High score
    
    Formula:
    Utilization = Avg_Order_Tons / exporter_max_capacity
    Score based on proximity to optimal_utilization
    
    Args:
        df: Input dataframe
        exporter_min_capacity: Minimum order size exporter can handle
        exporter_max_capacity: Maximum order size exporter can handle
        optimal_utilization: Target utilization rate (default 70%)
        
    Returns:
        DataFrame with Size_Compatibility_Score
    """
    df = df.copy()
    
    print("\n" + "="*80)
    print("MODULE 7: SIZE COMPATIBILITY")
    print("="*80)
    print(f"Exporter capacity: {exporter_min_capacity} - {exporter_max_capacity} tons")
    print(f"Optimal utilization: {optimal_utilization*100:.0f}%")
    
    if 'Avg_Order_Tons' not in df.columns:
        print("Warning: Avg_Order_Tons not found. Setting Size_Compatibility to 0.5")
        df['Size_Compatibility_Score'] = 0.5
        return df
    
    # Calculate utilization rate
    df['Utilization_Rate'] = df['Avg_Order_Tons'] / exporter_max_capacity
    
    # Compatibility scoring function
    def calculate_compatibility(utilization):
        # Below minimum threshold
        if utilization < (exporter_min_capacity / exporter_max_capacity):
            # Too small
            return 0.3 + 0.4 * (utilization / (exporter_min_capacity / exporter_max_capacity))
        
        # Above optimal range (overload)
        elif utilization > 1.0:
            # Too large - exponential penalty
            return max(0.2, 1.0 - (utilization - 1.0) * 2)
        
        # Within acceptable range: score based on distance from optimal
        else:
            distance = abs(utilization - optimal_utilization)
            # Perfect match at optimal_utilization = 1.0
            # Decreases as distance increases
            score = 1.0 - (distance * 1.2)
            return max(0.4, score)  # Floor at 0.4 for reasonable matches
    
    df['Size_Compatibility_Score'] = df['Utilization_Rate'].apply(calculate_compatibility)
    df['Size_Compatibility_Score'] = df['Size_Compatibility_Score'].clip(0, 1)
    
    print(f"\nSize compatibility statistics:")
    print(f"  Mean utilization: {df['Utilization_Rate'].mean():.2%}")
    print(f"  Buyers below min capacity: {(df['Avg_Order_Tons'] < exporter_min_capacity).sum()}")
    print(f"  Buyers above max capacity: {(df['Avg_Order_Tons'] > exporter_max_capacity).sum()}")
    print(f"  Compatibility score range: [{df['Size_Compatibility_Score'].min():.2f}, {df['Size_Compatibility_Score'].max():.2f}]")
    print(f"  Mean compatibility: {df['Size_Compatibility_Score'].mean():.2f}")
    
    return df


# =============================================================================
# MODULE 8: STRATEGIC FIT
# =============================================================================

def compute_strategic_fit(
    df: pd.DataFrame,
    preferred_countries: list = None,
    preferred_industries: list = None
) -> pd.DataFrame:
    """
    Compute Strategic_Fit based on geography and industry preferences.
    
    Logic:
    - Preferred country match → +0.5 points
    - Preferred industry match → +0.5 points
    - Both match → 1.0
    - Neither match → Base score based on trade relationship
    
    Args:
        df: Input dataframe
        preferred_countries: List of preferred buyer countries
        preferred_industries: List of preferred industries
        
    Returns:
        DataFrame with Strategic_Fit_Score
    """
    df = df.copy()
    
    print("\n" + "="*80)
    print("MODULE 8: STRATEGIC FIT")
    print("="*80)
    
    # Default preferences if not specified
    if preferred_countries is None:
        # Use top 3 most common countries as preferred
        preferred_countries = df['Country'].value_counts().head(3).index.tolist()
    
    if preferred_industries is None:
        # Use top 3 most common industries as preferred
        preferred_industries = df['Industry'].value_counts().head(3).index.tolist()
    
    print(f"Preferred countries: {preferred_countries}")
    print(f"Preferred industries: {preferred_industries}")
    
    # Initialize base score
    df['Strategic_Fit_Score'] = 0.3  # Base score for any buyer
    
    # Country match bonus
    if 'Country' in df.columns:
        df['Country_Match'] = df['Country'].isin(preferred_countries).astype(int)
        df['Strategic_Fit_Score'] += 0.35 * df['Country_Match']
        
        country_matches = df['Country_Match'].sum()
        print(f"\nCountry matches: {country_matches} ({country_matches/len(df)*100:.1f}%)")
    
    # Industry match bonus
    if 'Industry' in df.columns:
        df['Industry_Match'] = df['Industry'].isin(preferred_industries).astype(int)
        df['Strategic_Fit_Score'] += 0.35 * df['Industry_Match']
        
        industry_matches = df['Industry_Match'].sum()
        print(f"Industry matches: {industry_matches} ({industry_matches/len(df)*100:.1f}%)")
    
    df['Strategic_Fit_Score'] = df['Strategic_Fit_Score'].clip(0, 1)
    
    print(f"\nStrategic_Fit_Score statistics:")
    print(f"  Range: [{df['Strategic_Fit_Score'].min():.2f}, {df['Strategic_Fit_Score'].max():.2f}]")
    print(f"  Mean: {df['Strategic_Fit_Score'].mean():.2f}")
    
    return df


# =============================================================================
# MODULE 9: INTENT BLOCK
# =============================================================================

def compute_intent_block(df: pd.DataFrame) -> pd.DataFrame:
    """
    Compute Intent_Block combining intent signals with momentum.
    
    Components:
    - Normalized Intent_Score (70% weight)
    - Momentum_Consistency_Score (30% weight)
    
    Formula:
    Intent_Block = 0.7 * Intent_Score_norm + 0.3 * Momentum_Consistency_Score
    
    Returns:
        DataFrame with Intent_Block
    """
    df = df.copy()
    
    print("\n" + "="*80)
    print("MODULE 9: INTENT BLOCK COMPOSITION")
    print("="*80)
    
    # Ensure momentum is computed
    if 'Momentum_Consistency_Score' not in df.columns:
        df = compute_trend_index(df)
        df = compute_momentum_consistency(df)
    
    # Use normalized intent
    if 'Intent_Score_norm' in df.columns:
        intent_col = 'Intent_Score_norm'
    elif 'Intent_Score' in df.columns:
        intent_col = 'Intent_Score'
        if df[intent_col].max() > 1:
            df['Intent_Score_norm'] = df[intent_col] / 100
            intent_col = 'Intent_Score_norm'
    else:
        print("Warning: No Intent_Score found. Using Momentum_Consistency as Intent_Block")
        df['Intent_Block'] = df['Momentum_Consistency_Score']
        return df
    
    # Weighted combination
    df['Intent_Block'] = (
        0.7 * df[intent_col] + 
        0.3 * df['Momentum_Consistency_Score']
    )
    
    print(f"Intent_Block composition:")
    print(f"  70% Intent_Score_norm (mean: {df[intent_col].mean():.2f})")
    print(f"  30% Momentum_Consistency (mean: {df['Momentum_Consistency_Score'].mean():.2f})")
    print(f"\nIntent_Block range: [{df['Intent_Block'].min():.2f}, {df['Intent_Block'].max():.2f}]")
    print(f"Intent_Block mean: {df['Intent_Block'].mean():.2f}")
    
    return df


# =============================================================================
# MODULE 10: FINAL SCORE COMPUTATION
# =============================================================================

def compute_final_score(
    df: pd.DataFrame,
    weights: Dict[str, float] = None,
    exporter_capacity_min: float = 10,
    exporter_capacity_max: float = 100,
    preferred_countries: list = None,
    preferred_industries: list = None
) -> pd.DataFrame:
    """
    Compute final buyer matchmaking score.
    
    Architecture:
    Final_Score = Risk_Adjustment_Factor * Volatility_Score * 
                  (
                      w1 * Intent_Block +
                      w2 * Alignment_Score +
                      w3 * Credibility_Score +
                      w4 * Size_Compatibility_Score +
                      w5 * Strategic_Fit_Score
                  )
    
    Default weights (data-driven from signal validation):
        Intent_Block: 0.40 (40%)
        Alignment: 0.25 (25%)
        Credibility: 0.20 (20%)
        Size_Compatibility: 0.10 (10%)
        Strategic_Fit: 0.05 (5%)
    
    Args:
        df: Input dataframe
        weights: Custom weight dictionary (optional)
        exporter_capacity_min: Minimum order capacity
        exporter_capacity_max: Maximum order capacity
        preferred_countries: List of preferred countries
        preferred_industries: List of preferred industries
        
    Returns:
        DataFrame with Final_Score and all intermediate components
    """
    df = df.copy()
    
    print("\n" + "="*80)
    print("COMPUTING FINAL MATCHMAKING SCORE")
    print("="*80)
    
    # Default weights based on signal validation analysis
    # Updated: Removed Alignment, increased Intent/Size/Strategic for better separation
    if weights is None:
        weights = {
            'Intent_Block': 0.45,
            'Credibility_Score': 0.20,
            'Size_Compatibility_Score': 0.15,
            'Strategic_Fit_Score': 0.20
        }
    
    # Validate weights sum to 1.0
    weight_sum = sum(weights.values())
    if abs(weight_sum - 1.0) > 0.01:
        print(f"Warning: Weights sum to {weight_sum:.2f}, normalizing to 1.0")
        weights = {k: v/weight_sum for k, v in weights.items()}
    
    print("\nScore component weights:")
    for component, weight in weights.items():
        print(f"  {component}: {weight:.1%}")
    
    # Ensure all components are computed
    print("\nComputing all score components...")
    
    # 1. Industry normalization
    df = normalize_within_industry(df)
    
    # 2. Trend and momentum
    df = compute_trend_index(df)
    df = compute_momentum_consistency(df)
    
    # 3. Intent block
    df = compute_intent_block(df)
    
    # 4. Credibility
    df = compute_credibility_score(df)
    
    # 5. Alignment
    df = compute_alignment_score(df)
    
    # 6. Risk adjustment
    df = compute_risk_adjustment(df)
    
    # 7. Volatility
    df = compute_volatility_score(df)
    
    # 8. Size compatibility
    df = compute_size_compatibility(
        df,
        exporter_min_capacity=exporter_capacity_min,
        exporter_max_capacity=exporter_capacity_max
    )
    
    # 9. Strategic fit
    df = compute_strategic_fit(
        df,
        preferred_countries=preferred_countries,
        preferred_industries=preferred_industries
    )
    
    # Compute base score (weighted sum of components)
    # Updated: Removed Alignment_Score for cleaner component structure
    df['Base_Score'] = (
        weights['Intent_Block'] * df['Intent_Block'] +
        weights['Credibility_Score'] * df['Credibility_Score'] +
        weights['Size_Compatibility_Score'] * df['Size_Compatibility_Score'] +
        weights['Strategic_Fit_Score'] * df['Strategic_Fit_Score']
    )
    
    # Apply risk and volatility adjustments (multiplicative)
    df['Score_After_Risk'] = (
        df['Base_Score'] * 
        df['Risk_Adjustment_Factor'] * 
        df['Volatility_Score']
    )
    
    # Apply logistic stretching for better score separation (prevents compression)
    def stretch_score(score):
        """Logistic stretching to improve score distribution"""
        return 1.0 / (1.0 + np.exp(-5.0 * (score - 0.5)))
    
    df['Final_Score'] = df['Score_After_Risk'].apply(stretch_score)
    
    # Ensure final score is in [0, 1]
    df['Final_Score'] = df['Final_Score'].clip(0, 1)
    
    print("\n" + "="*80)
    print("FINAL SCORE STATISTICS")
    print("="*80)
    print(f"\nBase_Score (before risk adjustment):")
    print(f"  Mean: {df['Base_Score'].mean():.3f}")
    print(f"  Std: {df['Base_Score'].std():.3f}")
    print(f"  Range: [{df['Base_Score'].min():.3f}, {df['Base_Score'].max():.3f}]")
    
    print(f"\nFinal_Score (after risk/volatility adjustment):")
    print(f"  Mean: {df['Final_Score'].mean():.3f}")
    print(f"  Std: {df['Final_Score'].std():.3f}")
    print(f"  Range: [{df['Final_Score'].min():.3f}, {df['Final_Score'].max():.3f}]")
    
    # Score distribution
    print(f"\nScore distribution:")
    print(f"  Excellent (≥0.8): {(df['Final_Score'] >= 0.8).sum()} ({(df['Final_Score'] >= 0.8).sum()/len(df)*100:.1f}%)")
    print(f"  Good (0.6-0.8): {((df['Final_Score'] >= 0.6) & (df['Final_Score'] < 0.8)).sum()} ({((df['Final_Score'] >= 0.6) & (df['Final_Score'] < 0.8)).sum()/len(df)*100:.1f}%)")
    print(f"  Average (0.4-0.6): {((df['Final_Score'] >= 0.4) & (df['Final_Score'] < 0.6)).sum()} ({((df['Final_Score'] >= 0.4) & (df['Final_Score'] < 0.6)).sum()/len(df)*100:.1f}%)")
    print(f"  Below average (<0.4): {(df['Final_Score'] < 0.4).sum()} ({(df['Final_Score'] < 0.4).sum()/len(df)*100:.1f}%)")
    
    return df


#=============================================================================
# MODULE 11: HYBRID NEWS INTEGRATION WRAPPER
# =============================================================================

def compute_final_score_with_hybrid(
    df: pd.DataFrame,
    weights: Dict[str, float] = None,
    exporter_capacity_min: float = 10,
    exporter_capacity_max: float = 100,
    preferred_countries: list = None,
    preferred_industries: list = None,
    live_signals: Optional[Dict] = None,
    hybrid_system: Optional[object] = None
) -> Tuple[pd.DataFrame, Optional[object]]:
    """
    Enhanced scoring with Hybrid News Integration (Layer 1 + Layer 2).
    
    This wrapper applies:
    1. Standard scoring engine (all modules)
    2. Layer 1: Rule-based live signal overlay
    3. Layer 2: ML-based calibration
    
    Args:
        df: Input dataframe
        weights: Score component weights
        exporter_capacity_min: Minimum capacity
        exporter_capacity_max: Maximum capacity
        preferred_countries: Preferred countries list
        preferred_industries: Preferred industries list
        live_signals: Live global signals dictionary
        hybrid_system: HybridNewsIntegration instance (creates if None)
    
    Returns:
        Tuple of (scored_dataframe, hybrid_system_instance)
    """
    print("\n" + "="*80)
    print("🌐 HYBRID NEWS-INTEGRATED SCORING ENGINE")
    print("="*80)
    
    # Step 1: Compute standard scores
    df = compute_final_score(
        df=df,
        weights=weights,
        exporter_capacity_min=exporter_capacity_min,
        exporter_capacity_max=exporter_capacity_max,
        preferred_countries=preferred_countries,
        preferred_industries=preferred_industries
    )
    
    # Store standard score before hybrid adjustment
    df['Standard_Score'] = df['Final_Score'].copy()
    
    # Step 2: Apply hybrid news integration
    if not HYBRID_AVAILABLE:
        print("\n⚠️ Hybrid news integration not available (missing xgboost)")
        print("   Install: pip install xgboost")
        print("   Returning standard scores only")
        return df, None
    
    print("\n" + "="*80)
    print("APPLYING HYBRID NEWS CALIBRATION")
    print("="*80)
    
    # Initialize hybrid system
    if hybrid_system is None:
        hybrid_system = HybridNewsIntegration()
        if live_signals:
            hybrid_system.update_live_signals(live_signals)
            print(f"✅ Live signals updated: {list(live_signals.keys())}")
    
    # Apply calibration to each buyer
    calibrated_scores = []
    hybrid_debug_info = []
    
    for idx, row in df.iterrows():
        # Convert score to 0-100 scale for ML model
        base_score_pct = row['Standard_Score'] * 100
        
        calibrated_score, debug_info = hybrid_system.calculate_final_match_score(
            buyer_row=row,
            exporter_profile={},
            base_match_score=base_score_pct,
            custom_signals=live_signals
        )
        
        # Convert back to 0-1 scale
        calibrated_scores.append(calibrated_score / 100)
        hybrid_debug_info.append(debug_info)
    
    df['Final_Score'] = calibrated_scores
    df['Hybrid_Delta'] = df['Final_Score'] - df['Standard_Score']
    df['Adjusted_Risk'] = [info['adjusted_risk'] for info in hybrid_debug_info]
    df['Risk_Delta'] = [info['risk_delta'] for info in hybrid_debug_info]
    
    print(f"\n✅ Hybrid calibration applied to {len(df)} buyers")
    print(f"   Average delta: {df['Hybrid_Delta'].mean():+.4f}")
    print(f"   Max positive adjustment: {df['Hybrid_Delta'].max():+.4f}")
    print(f"   Max negative adjustment: {df['Hybrid_Delta'].min():+.4f}")
    print(f"   Significant changes (|Δ| > 0.05): {(df['Hybrid_Delta'].abs() > 0.05).sum()}")
    
    # Updated score distribution
    print(f"\nFinal Score Distribution (after hybrid):")
    print(f"  Excellent (≥0.8): {(df['Final_Score'] >= 0.8).sum()} ({(df['Final_Score'] >= 0.8).sum()/len(df)*100:.1f}%)")
    print(f"  Good (0.6-0.8): {((df['Final_Score'] >= 0.6) & (df['Final_Score'] < 0.8)).sum()} ({((df['Final_Score'] >= 0.6) & (df['Final_Score'] < 0.8)).sum()/len(df)*100:.1f}%)")
    print(f"  Average (0.4-0.6): {((df['Final_Score'] >= 0.4) & (df['Final_Score'] < 0.6)).sum()} ({((df['Final_Score'] >= 0.4) & (df['Final_Score'] < 0.6)).sum()/len(df)*100:.1f}%)")
    print(f"  Below average (<0.4): {(df['Final_Score'] < 0.4).sum()} ({(df['Final_Score'] < 0.4).sum()/len(df)*100:.1f}%)")
    
    return df, hybrid_system


# =============================================================================
# UTILITY: SCORE EXPLANATION
# =============================================================================

def explain_score(df: pd.DataFrame, buyer_id: str) -> Dict:
    """
    Generate detailed explanation for a buyer's score.
    
    Args:
        df: Scored dataframe
        buyer_id: Buyer_ID to explain
        
    Returns:
        Dictionary with score breakdown
    """
    if buyer_id not in df['Buyer_ID'].values:
        return {"error": f"Buyer {buyer_id} not found"}
    
    buyer = df[df['Buyer_ID'] == buyer_id].iloc[0]
    
    # Convert all values to native Python types for JSON serialization
    explanation = {
        'Buyer_ID': buyer_id,
        'Final_Score': round(float(buyer['Final_Score']), 3),
        'Components': {
            'Intent_Block': round(float(buyer['Intent_Block']), 3),
            'Alignment_Score': round(float(buyer['Alignment_Score']), 3),
            'Credibility_Score': round(float(buyer['Credibility_Score']), 3),
            'Size_Compatibility_Score': round(float(buyer['Size_Compatibility_Score']), 3),
            'Strategic_Fit_Score': round(float(buyer['Strategic_Fit_Score']), 3)
        },
        'Adjustments': {
            'Risk_Adjustment_Factor': round(float(buyer['Risk_Adjustment_Factor']), 3),
            'Volatility_Score': round(float(buyer['Volatility_Score']), 3)
        },
        'Details': {
            'Industry': str(buyer['Industry']),
            'Country': str(buyer['Country']),
            'Avg_Order_Tons': round(float(buyer['Avg_Order_Tons']), 2),
            'Revenue_Size_USD': f"${int(buyer['Revenue_Size_USD']):,.0f}",
            'Team_Size': int(buyer['Team_Size'])
        }
    }
    
    return explanation


def explain_score_detailed(df: pd.DataFrame, buyer_id: str) -> Dict:
    """
    Generate comprehensive, deterministic explanation using explainability engine.
    
    Args:
        df: Scored dataframe
        buyer_id: Buyer_ID to explain
        
    Returns:
        Dictionary with comprehensive explanation including drivers and penalties
    """
    if buyer_id not in df['Buyer_ID'].values:
        return {"error": f"Buyer {buyer_id} not found"}
    
    buyer = df[df['Buyer_ID'] == buyer_id].iloc[0]
    
    # Import explainability engine
    try:
        from explainability_engine import generate_explainability
        
        # Prepare score components
        score_components = {
            'intent_block': float(buyer['Intent_Block']),
            'credibility_block': float(buyer['Credibility_Score']),
            'size_compatibility': float(buyer['Size_Compatibility_Score']),
            'strategic_fit': float(buyer['Strategic_Fit_Score']),
            'risk_multiplier': float(buyer['Risk_Adjustment_Factor']),
            'volatility_score': float(buyer['Volatility_Score']),
            'final_score': float(buyer['Final_Score'])
        }
        
        # Generate detailed explanation
        explanation = generate_explainability(score_components)
        
        # Add buyer context
        explanation['buyer_context'] = {
            'Buyer_ID': buyer_id,
            'Industry': buyer['Industry'],
            'Country': buyer['Country'],
            'Avg_Order_Tons': round(float(buyer['Avg_Order_Tons']), 2),
            'Revenue_Size_USD': f"${float(buyer['Revenue_Size_USD']):,.0f}",
            'Team_Size': int(buyer['Team_Size'])
        }
        
        return explanation
        
    except ImportError:
        # Fallback to basic explanation if explainability engine not available
        return explain_score(df, buyer_id)


# =============================================================================
# MAIN EXECUTION
# =============================================================================

def main():
    """
    Demonstration of the scoring engine.
    """
    print("="*80)
    print("EXIM SWIPE-TO-EXPORT ADVANCED SCORING ENGINE")
    print("="*80)
    print("Version: 2.0")
    print("Date: 2026-02-21")
    print("="*80)
    
    # Load or generate sample data
    try:
        from exim_data_pipeline import main as generate_data
        print("\nLoading data from exim_data_pipeline...")
        cleaned_df, _ = generate_data()
    except ImportError:
        print("\nGenerating sample data...")
        # Generate sample data
        np.random.seed(42)
        n_samples = 500
        
        sample_data = {
            'Buyer_ID': [f'BUY_{i:04d}' for i in range(n_samples)],
            'Country': np.random.choice(['USA', 'Germany', 'China', 'India', 'Brazil', 'Japan'], n_samples),
            'Industry': np.random.choice(['Textiles', 'Electronics', 'Automotive', 'Food', 'Pharma'], n_samples),
            'Avg_Order_Tons': np.random.exponential(50, n_samples),
            'Revenue_Size_USD': np.random.exponential(500000, n_samples),
            'Team_Size': np.random.poisson(25, n_samples),
            'Intent_Score': np.random.uniform(0, 100, n_samples),
            'Good_Payment_History': np.random.binomial(1, 0.7, n_samples),
            'Prompt_Response': np.random.binomial(1, 0.6, n_samples),
            'Hiring_Growth': np.random.binomial(1, 0.3, n_samples),
            'Funding_Event': np.random.binomial(1, 0.2, n_samples),
            'Engagement_Spike': np.random.binomial(1, 0.4, n_samples),
            'SalesNav_ProfileVisits': np.random.binomial(1, 0.5, n_samples),
            'DecisionMaker_Change': np.random.binomial(1, 0.25, n_samples),
            'Currency_Fluctuation': np.random.binomial(1, 0.2, n_samples),
        }
        
        # Create Risk_Index
        risk_components = ['Currency_Fluctuation']
        cleaned_df = pd.DataFrame(sample_data)
        
        # Add risk components
        cleaned_df['Tariff_News'] = np.random.binomial(1, 0.15, n_samples)
        cleaned_df['War_Event'] = np.random.binomial(1, 0.05, n_samples)
        cleaned_df['Risk_Index'] = (
            cleaned_df['Currency_Fluctuation'] + 
            cleaned_df['Tariff_News'] + 
            cleaned_df['War_Event']
        ) / 3
        
        # Add Behavior_Index
        cleaned_df['Behavior_Index'] = cleaned_df[[
            'Engagement_Spike', 'SalesNav_ProfileVisits', 
            'DecisionMaker_Change', 'Hiring_Growth', 'Funding_Event'
        ]].mean(axis=1)
    
    print(f"\nDataset loaded: {len(cleaned_df)} buyers")
    
    # Configure exporter preferences
    exporter_config = {
        'exporter_capacity_min': 20,
        'exporter_capacity_max': 80,
        'preferred_countries': ['USA', 'Germany', 'Japan'],
        'preferred_industries': ['Electronics', 'Automotive', 'Pharma']
    }
    
    print("\nExporter configuration:")
    for key, value in exporter_config.items():
        print(f"  {key}: {value}")
    
    # Compute final scores
    scored_df = compute_final_score(cleaned_df, **exporter_config)
    
    # Display top 10 buyers
    print("\n" + "="*80)
    print("TOP 10 RECOMMENDED BUYERS")
    print("="*80)
    
    top_buyers = scored_df.nlargest(10, 'Final_Score')[[
        'Buyer_ID', 'Country', 'Industry', 
        'Final_Score', 'Base_Score',
        'Intent_Block', 'Credibility_Score', 'Alignment_Score'
    ]]
    
    print(top_buyers.to_string(index=False))
    
    # Explain top buyer score
    print("\n" + "="*80)
    print("SCORE EXPLANATION - TOP BUYER")
    print("="*80)
    
    top_buyer_id = scored_df.nlargest(1, 'Final_Score')['Buyer_ID'].values[0]
    explanation = explain_score(scored_df, top_buyer_id)
    
    print(f"\nBuyer: {explanation['Buyer_ID']}")
    print(f"Final Score: {explanation['Final_Score']}")
    print(f"\nScore Components:")
    for component, score in explanation['Components'].items():
        print(f"  {component}: {score}")
    print(f"\nAdjustments:")
    for adj, value in explanation['Adjustments'].items():
        print(f"  {adj}: {value}")
    print(f"\nBuyer Details:")
    for detail, value in explanation['Details'].items():
        print(f"  {detail}: {value}")
    
    # Export scored dataset
    output_file = 'buyers_scored.csv'
    scored_df.to_csv(output_file, index=False)
    print(f"\n[OK] Scored dataset exported to: {output_file}")
    
    print("\n" + "="*80)
    print("[OK] SCORING ENGINE COMPLETE")
    print("="*80)
    
    return scored_df


if __name__ == "__main__":
    scored_df = main()
