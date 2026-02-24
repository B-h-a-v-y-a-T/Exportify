"""
Quick test to verify global news signals are having meaningful impact
"""

import pandas as pd
import warnings
warnings.filterwarnings('ignore')

from load_global_news_signals import load_global_news_signals
from hybrid_news_integration import HybridNewsIntegration, create_default_signals
from scoring_engine import compute_final_score_with_hybrid

print("="*80)
print("GLOBAL NEWS SIGNAL IMPACT TEST")
print("="*80)

# Load dataset
df = pd.read_csv("buyers_scored.csv")
print(f"\n✅ Loaded {len(df)} buyers")

# Take a sample
sample = df.head(100).copy()
print(f"   Testing with {len(sample)} buyer sample")

# Initialize hybrid system
hybrid_system = HybridNewsIntegration()

# Test 1: No signals (baseline)
print("\n📊 Test 1: NO SIGNALS (Baseline)")
baseline_signals = create_default_signals()
hybrid_system.update_live_signals(baseline_signals)
baseline_df, _ = compute_final_score_with_hybrid(
    sample.copy(),
    hybrid_system=hybrid_system,
    live_signals=baseline_signals
)
baseline_mean = baseline_df['Final_Score'].mean()
print(f"   Mean Score: {baseline_mean:.4f}")
print(f"   Score Range: {baseline_df['Final_Score'].min():.4f} - {baseline_df['Final_Score'].max():.4f}")

# Test 2: Real signals from dataset
print("\n📰 Test 2: REAL DATASET SIGNALS")
real_signals = load_global_news_signals()
print(f"   Loaded: {real_signals['events_analyzed']} events from {real_signals['date_range']}")
print(f"   Countries: {len(real_signals['country_risk'])}, Industries: {len(real_signals['industry_volatility'])}")
print(f"   Supply chain stress: {real_signals['supply_chain_stress']:.3f}")

hybrid_system.update_live_signals(real_signals)
real_df, _ = compute_final_score_with_hybrid(
    sample.copy(),
    hybrid_system=hybrid_system,
    live_signals=real_signals
)
real_mean = real_df['Final_Score'].mean()
delta = real_mean - baseline_mean
pct_change = (delta / baseline_mean * 100) if baseline_mean > 0 else 0

print(f"\n   Mean Score: {real_mean:.4f}")
print(f"   Score Range: {real_df['Final_Score'].min():.4f} - {real_df['Final_Score'].max():.4f}")
print(f"   Delta vs Baseline: {delta:+.4f} ({pct_change:+.2f}%)")

# Show buyers with biggest impact
real_df['Score_Change'] = real_df['Final_Score'] - baseline_df['Final_Score']
real_df['Score_Change_Pct'] = (real_df['Score_Change'] / baseline_df['Final_Score'] * 100).fillna(0)

most_affected = real_df.nlargest(5, 'Score_Change_Pct')[['Buyer_ID', 'Country', 'Industry', 'Final_Score', 'Score_Change_Pct']]

print("\n📉 Top 5 Most Affected Buyers (% change):")
for idx, row in most_affected.iterrows():
    print(f"   {row['Buyer_ID']:12s} | {row['Country']:12s} | {row['Industry']:20s} | Score: {row['Final_Score']:.2f} | Change: {row['Score_Change_Pct']:+.1f}%")

# Show buyers with least impact (most resilient)
least_affected = real_df.nsmallest(5, 'Score_Change_Pct')[['Buyer_ID', 'Country', 'Industry', 'Final_Score', 'Score_Change_Pct']]

print("\n📈 Top 5 Most Resilient Buyers (% change):")
for idx, row in least_affected.iterrows():
    print(f"   {row['Buyer_ID']:12s} | {row['Country']:12s} | {row['Industry']:20s} | Score: {row['Final_Score']:.2f} | Change: {row['Score_Change_Pct']:+.1f}%")

# Statistics
affected_count = (abs(real_df['Score_Change_Pct']) > 5).sum()
print(f"\n📊 Impact Statistics:")
print(f"   Buyers with >5% score change: {affected_count}/{len(real_df)} ({affected_count/len(real_df)*100:.1f}%)")
print(f"   Average absolute change: {abs(real_df['Score_Change_Pct']).mean():.2f}%")
print(f"   Max positive impact: {real_df['Score_Change_Pct'].max():+.2f}%")
print(f"   Max negative impact: {real_df['Score_Change_Pct'].min():+.2f}%")

print("\n" + "="*80)
print("✅ SIGNAL IMPACT TEST COMPLETE")
print("="*80)

if abs(pct_change) > 1:
    print("\n✅ SUCCESS: Global news signals are having meaningful impact!")
    print(f"   Overall score change: {pct_change:+.2f}%")
else:
    print("\n⚠️  WARNING: Impact may be too small")
    print(f"   Overall score change: {pct_change:+.2f}%")
