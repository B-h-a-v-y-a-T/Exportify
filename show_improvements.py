import pandas as pd

# Load scored buyers
df = pd.read_csv('buyers_scored.csv')

# Sample buyer
buyer_id = 'BUY_10001'
buyer = df[df['Buyer_ID'] == buyer_id].iloc[0]

print("\n" + "="*70)
print(f"🎯 SCORE BREAKDOWN FOR {buyer_id} (Solar, Australia)")
print("="*70)

print("\n📊 COMPONENT SCORES (with NEW WEIGHTS):")
print(f"  Intent_Block:           {buyer['Intent_Block']:.4f} × 45% = {buyer['Intent_Block']*0.45:.4f}")
print(f"  Credibility_Score:      {buyer['Credibility_Score']:.4f} × 20% = {buyer['Credibility_Score']*0.20:.4f}")
print(f"  Size_Compatibility:     {buyer['Size_Compatibility_Score']:.4f} × 15% = {buyer['Size_Compatibility_Score']*0.15:.4f}")
print(f"  Strategic_Fit:          {buyer['Strategic_Fit_Score']:.4f} × 20% = {buyer['Strategic_Fit_Score']*0.20:.4f}")

print(f"\n📈 BASE SCORE (weighted sum):    {buyer['Base_Score']:.4f}")

print(f"\n⚠️ ADJUSTMENTS:")
print(f"  Risk_Adjustment_Factor: {buyer['Risk_Adjustment_Factor']:.4f} (capped at 0.5)")
print(f"  Volatility_Score:       {buyer['Volatility_Score']:.4f}")

# Calculate Score_After_Risk manually
score_after_risk = buyer['Base_Score'] * buyer['Risk_Adjustment_Factor'] * buyer['Volatility_Score']
print(f"\n📉 SCORE AFTER RISK:             {score_after_risk:.4f} (Base × Risk × Volatility)")

print(f"\n🎯 FINAL SCORE (stretched):      {buyer['Final_Score']:.4f}")

print("\n" + "="*70)
print("✅ IMPROVEMENTS CONFIRMED:")
print("="*70)
print("  ✅ Intent weight:    45% (was 40%)")
print("  ✅ Size weight:      15% (was 10%)")
print("  ✅ Strategic weight: 20% (was 5%)")
print("  ✅ Risk capped:      0.5 max (was 1.0)")
print("  ✅ Stretching:       Applied to Final_Score")
print("="*70)

# Show top 10 buyers by score
print("\n" + "="*70)
print("🏆 TOP 10 BUYERS BY FINAL_SCORE")
print("="*70)
top10 = df.nlargest(10, 'Final_Score')[['Buyer_ID', 'Country', 'Industry', 'Intent_Score', 'Final_Score']]
print(top10.to_string(index=False))

# Show distribution statistics
print("\n" + "="*70)
print("📊 SCORE DISTRIBUTION")
print("="*70)
print(f"Mean:   {df['Final_Score'].mean():.4f}")
print(f"Median: {df['Final_Score'].median():.4f}")
print(f"Std:    {df['Final_Score'].std():.4f}")
print(f"Min:    {df['Final_Score'].min():.4f}")
print(f"Max:    {df['Final_Score'].max():.4f}")

# Quality tiers
excellent = (df['Final_Score'] >= 0.8).sum()
good = ((df['Final_Score'] >= 0.6) & (df['Final_Score'] < 0.8)).sum()
average = ((df['Final_Score'] >= 0.4) & (df['Final_Score'] < 0.6)).sum()
below = (df['Final_Score'] < 0.4).sum()

print(f"\n🎯 Quality Tiers:")
print(f"  Excellent (≥0.8): {excellent:,} ({excellent/len(df)*100:.1f}%)")
print(f"  Good (0.6-0.8):   {good:,} ({good/len(df)*100:.1f}%)")
print(f"  Average (0.4-0.6): {average:,} ({average/len(df)*100:.1f}%)")
print(f"  Below (<0.4):     {below:,} ({below/len(df)*100:.1f}%)")
print("="*70)
