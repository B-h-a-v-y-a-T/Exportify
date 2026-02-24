# Explainability Engine Integration Guide

## Overview

The **Explainability Engine** provides deterministic, transparent explanations for buyer match confidence scores in the EXIM Swipe-to-Export platform. It translates complex mathematical scoring into human-readable insights that help users understand why a buyer received a particular match score.

## Architecture

### Core Components

1. **explainability_engine.py** (600+ lines)
   - Standalone module that generates comprehensive match explanations
   - Deterministic threshold-based message generation
   - Separates positive drivers from negative penalties
   - Outputs structured JSON for UI consumption

2. **scoring_engine.py** Updates
   - Added `explain_score_detailed()` function that integrates with explainability engine
   - Enhanced `explain_score()` with proper JSON serialization
   - Version upgraded to 2.1 (Advanced Scoring + Explainability)

3. **api.py** New Endpoint
   - `/api/buyers/<id>/explain/detailed` - Comprehensive explainability
   - `/api/buyers/<id>/explain` - Basic score breakdown (existing)

## Explainability Components

### Input Score Components

The explainability engine analyzes these scoring components:

```python
score_components = {
    'intent_block': float,        # 0.0 - 1.0 (Weighted: 40%)
    'credibility_block': float,   # 0.0 - 1.0 (Weighted: 25%)
    'size_compatibility': float,  # 0.0 - 1.0 (Weighted: 15%)
    'strategic_fit': float,       # 0.0 - 1.0 (Weighted: 15%)
    'risk_multiplier': float,     # 0.6 - 1.0 (Adjustment: 5%)
    'volatility_score': float,    # 0.0 - 1.0 (Penalty)
    'final_score': float          # 0.0 - 1.0 (After all adjustments)
}
```

### Output Structure

```json
{
  "final_score": 0.891,
  "confidence_percentage": 89,
  "base_score": 0.824,
  "overall_assessment": "Excellent Match",
  "summary": "This buyer shows strong alignment across multiple dimensions...",
  
  "drivers": [
    {
      "component": "High Buyer Intent",
      "contribution": 0.431,
      "contribution_percentage": 43.1,
      "impact": "positive",
      "message": "Strong buyer purchase intent detected with multiple..."
    }
  ],
  
  "penalties": [
    {
      "component": "Market Risk Exposure",
      "impact": 0.043,
      "impact_percentage": 4.3,
      "severity": "negative",
      "message": "Moderate macro-economic exposure detected..."
    }
  ],
  
  "score_breakdown": {
    "Intent_Block": {"raw_contribution": 0.40, "weighted_contribution": 0.431},
    "Credibility": {"raw_contribution": 0.25, "weighted_contribution": 0.250},
    "Size_Compatibility": {"raw_contribution": 0.15, "weighted_contribution": 0.000},
    "Strategic_Fit": {"raw_contribution": 0.15, "weighted_contribution": 0.097}
  },
  
  "metadata": {
    "explainability_version": "1.0",
    "explanation_type": "deterministic_threshold",
    "total_drivers": 3,
    "total_penalties": 1
  },
  
  "buyer_context": {
    "Buyer_ID": "BUY_68173",
    "Industry": "Electronics",
    "Country": "Australia",
    "Avg_Order_Tons": 0.0,
    "Revenue_Size_USD": "$35,361,316",
    "Team_Size": 5316
  }
}
```

## Message Generation Logic

### Deterministic Threshold-Based Messages

Each component has threshold-based message templates:

#### Intent Block (40% weight)
- **>0.75**: "Strong buyer purchase intent detected with multiple engagement signals"
- **0.5-0.75**: "Moderate buyer intent with some positive engagement indicators"
- **<0.5**: "Limited buyer intent signals detected"

#### Credibility (25% weight)
- **>0.75**: "Excellent payment reliability and strong responsiveness history"
- **0.5-0.75**: "Adequate credibility with reasonable payment track record"
- **<0.5**: "Limited credibility history; requires verification"

#### Size Compatibility (15% weight)
- **>0.75**: "Excellent order volume compatibility with your capacity"
- **0.5-0.75**: "Moderate volume match; workable with adjustments"
- **<0.5**: "Order volume mismatch detected"

#### Strategic Fit (15% weight)
- **>0.75**: "Excellent strategic alignment with significant market overlap"
- **0.5-0.75**: "Moderate strategic alignment with partial market overlap"
- **<0.5**: "Limited strategic alignment"

#### Risk Multiplier (5% weight)
- **<0.8**: "Significant macro-economic exposure in volatile markets"
- **0.8-0.9**: "Moderate macro-economic exposure detected"
- **>0.9**: No penalty message (minimal risk)

#### Volatility Penalty
- **>0.15**: "Significant order volatility; unpredictable demand patterns"
- **0.05-0.15**: "Moderate demand volatility observed"
- **<0.05**: No penalty message (stable orders)

## Overall Assessment Categories

Based on final score:
- **>0.80**: "Excellent Match" (Highly recommended buyer)
- **0.65-0.80**: "Strong Match" (Recommended buyer)
- **0.50-0.65**: "Good Match" (Viable buyer with some considerations)
- **<0.50**: "Limited Match" (Requires careful evaluation)

## API Usage Examples

### Get Detailed Explanation

```bash
curl http://localhost:5000/api/buyers/BUY_68173/explain/detailed
```

**Response:**
```json
{
  "final_score": 0.891,
  "overall_assessment": "Excellent Match",
  "drivers": [
    {
      "component": "High Buyer Intent",
      "contribution": 0.431,
      "message": "Strong buyer purchase intent detected..."
    }
  ],
  "penalties": [],
  "summary": "This buyer shows strong alignment..."
}
```

### Get Basic Explanation

```bash
curl http://localhost:5000/api/buyers/BUY_68173/explain
```

**Response:**
```json
{
  "Buyer_ID": "BUY_68173",
  "Final_Score": 0.891,
  "Components": {
    "Intent_Block": 0.431,
    "Credibility_Score": 0.250,
    "Size_Compatibility_Score": 0.000,
    "Strategic_Fit_Score": 0.097
  },
  "Adjustments": {
    "Risk_Adjustment_Factor": 0.950,
    "Volatility_Score": 0.020
  }
}
```

## Python Integration

### Standalone Usage

```python
from explainability_engine import generate_explainability

score_components = {
    'intent_block': 0.82,
    'credibility_block': 0.78,
    'size_compatibility': 0.64,
    'strategic_fit': 0.71,
    'risk_multiplier': 0.92,
    'volatility_score': 0.06,
    'final_score': 0.75
}

explanation = generate_explainability(score_components)
print(explanation['overall_assessment'])  # "Excellent Match"
```

### Via Scoring Engine

```python
from scoring_engine import explain_score_detailed
import pandas as pd

# Load scored buyers
df = pd.read_csv('buyers_scored.csv')

# Get detailed explanation
explanation = explain_score_detailed(df, 'BUY_68173')
print(explanation['summary'])
```

## Frontend Integration

### Display Explanation in UI

```javascript
// Fetch explanation for a buyer
const response = await fetch(
  `http://localhost:5000/api/buyers/${buyerId}/explain/detailed`
);
const explanation = await response.json();

// Display overall assessment
<div className="assessment">
  <h3>{explanation.overall_assessment}</h3>
  <p className="score">{explanation.confidence_percentage}% Match</p>
  <p className="summary">{explanation.summary}</p>
</div>

// Display positive drivers
<div className="drivers">
  <h4>Why This Match Works:</h4>
  {explanation.drivers.map(driver => (
    <div className="driver-card" key={driver.component}>
      <div className="component-name">{driver.component}</div>
      <div className="contribution">{driver.contribution_percentage}%</div>
      <div className="message">{driver.message}</div>
    </div>
  ))}
</div>

// Display penalties (if any)
{explanation.penalties.length > 0 && (
  <div className="penalties">
    <h4>Considerations:</h4>
    {explanation.penalties.map(penalty => (
      <div className="penalty-card" key={penalty.component}>
        <div className="component-name">{penalty.component}</div>
        <div className="impact">-{penalty.impact_percentage}%</div>
        <div className="message">{penalty.message}</div>
      </div>
    ))}
  </div>
)}
```

## Testing

### Run Comprehensive Tests

```bash
# Start the API server first
python api.py

# Run explainability API tests (in another terminal)
python test_explainability_api.py
```

**Test Coverage:**
- ✅ Basic explanation endpoint
- ✅ Detailed explainability endpoint
- ✅ High-confidence buyer explanations
- ✅ Low-confidence buyer explanations
- ✅ Error handling for invalid buyer IDs

### Expected Test Results

```
============================================================
TEST SUMMARY
============================================================
[PASS] Basic Explanation
[PASS] Detailed Explanation
[PASS] High-Confidence Buyer
[PASS] Low-Confidence Buyer
[PASS] Invalid Buyer Error

Total: 5/5 tests passed

[OK] All explainability API tests passed!
```

## Mathematical Foundation

### Score Calculation Before Risk Adjustment

```
Base_Score = (Intent_Block × 0.40) + 
             (Credibility × 0.25) + 
             (Size_Compatibility × 0.15) + 
             (Strategic_Fit × 0.15) + 
             (Risk_Adjustment × 0.05)
```

### Final Score After Penalties

```
Final_Score = Base_Score × Risk_Multiplier - Volatility_Penalty
```

### Contribution Percentage Calculation

```
Contribution_% = (Component_Score × Component_Weight / Final_Score) × 100
```

Example:
- Intent_Block = 0.82, Weight = 0.40, Final_Score = 0.75
- Contribution = (0.82 × 0.40 / 0.75) × 100 = 43.7%

## Benefits

### For End Users
1. **Transparency**: Clear understanding of why a buyer matches
2. **Trust**: Deterministic, rule-based explanations build confidence
3. **Actionability**: Specific messages guide decision-making
4. **Context**: Industry and country context provided

### For Developers
1. **Maintainability**: Threshold-based logic is easy to update
2. **Testability**: Deterministic output enables comprehensive testing
3. **Extensibility**: Easy to add new components or adjust thresholds
4. **Debugging**: Detailed breakdown aids troubleshooting

### For Business
1. **Compliance**: Explainable AI meets regulatory requirements
2. **Adoption**: Users trust what they understand
3. **Training**: Clear explanations reduce onboarding time
4. **Feedback**: Users can provide informed feedback on match quality

## Version History

- **v1.0** (2026-02-21): Initial explainability engine release
  - Deterministic threshold-based message generation
  - Separation of drivers and penalties
  - API integration with `/explain/detailed` endpoint
  - Comprehensive test suite
  - JSON serialization fixes for numpy types

## Future Enhancements

### Planned Features
1. **Multi-language Support**: Generate explanations in multiple languages
2. **Custom Thresholds**: Allow admin users to configure message thresholds
3. **Trend Analysis**: Include historical score changes in explanations
4. **Comparative Analysis**: "Why Buyer A scores higher than Buyer B"
5. **Action Recommendations**: Suggest actions to improve match quality
6. **Confidence Intervals**: Add statistical uncertainty measures

### Integration Opportunities
1. **Email Notifications**: Send explanation summaries to users
2. **PDF Reports**: Generate downloadable match reports
3. **Analytics Dashboard**: Aggregate explanation insights
4. **A/B Testing**: Test different explanation formats
5. **User Feedback Loop**: Collect feedback on explanation quality

## Troubleshooting

### Issue: JSON Serialization Error

**Symptom:** `TypeError: Object of type int64 is not JSON serializable`

**Solution:** Use explicit type conversion in scoring_engine.py:
```python
'Revenue_Size_USD': f"${int(buyer['Revenue_Size_USD']):,.0f}"
'Team_Size': int(buyer['Team_Size'])
```

### Issue: Explanation Not Matching Score

**Symptom:** Contribution percentages don't sum to 100%

**Cause:** Risk multiplier and volatility adjustments occur after base scoring

**Solution:** Explanation correctly separates:
- **Drivers**: Base score components (before adjustments)
- **Penalties**: Risk multiplier and volatility impacts

### Issue: No Penalties Shown for Low-Scoring Buyers

**Symptom:** Expected penalties but none in output

**Cause:** Low scores may result from weak drivers, not penalties

**Diagnosis:** Check `drivers` array - low contribution values indicate weak alignment

## Contact & Support

For questions or issues with the explainability engine:
- Review [test_explainability_api.py](test_explainability_api.py) for usage examples
- Check [explainability_engine.py](explainability_engine.py) for implementation details
- Refer to [scoring_engine.py](scoring_engine.py) for scoring logic

---

**Document Version:** 1.0  
**Last Updated:** 2026-02-21  
**Compatibility:** Python 3.8+, Flask 2.0+, pandas 1.3+
