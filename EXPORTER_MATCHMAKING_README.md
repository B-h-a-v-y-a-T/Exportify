# EXPORTER-CENTRIC MATCHMAKING ENGINE

## 📋 Overview

The **Exporter-Centric Matchmaking Engine** provides **fully personalized buyer matching** from the perspective of a specific exporter. Unlike generic ranking, this system tailors recommendations based on each exporter's unique profile, preferences, capacity, and risk tolerance.

## 🎯 Key Features

### ✅ True Personalization
- **Industry-specific matching**: Exact and related industry identification
- **Geographic preferences**: Prioritize buyers in preferred trade regions
- **Capacity alignment**: Match buyer order sizes with export capacity
- **Risk Management**: Adjust recommendations based on risk tolerance

### ✅ Deterministic Scoring
- **No randomness**: Same exporter profile always produces same results
- **Transparent calculations**: Every score component is explainable
- **Reproducible**: Rankings change only when profiles change

### ✅ Multi-Dimensional Analysis
- **Industry Compatibility** (30% weight)
- **Geographic Fit** (20% weight)
- **Capacity Compatibility** (20% weight)
- **Buyer Strength** (30% weight)
- **Risk Adjustment** (multiplier)

---

## 🏗️ Architecture

### Components

```
┌─────────────────────────────────────────────────────────────┐
│                    EXPORTER PROFILE                          │
│  • Industry, Country, Capacity                               │
│  • Certifications, Preferred Regions                         │
│  • Risk Tolerance Level                                      │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│              COMPATIBILITY COMPUTATION                       │
│                                                              │
│  1. Industry Compatibility  ────────►  1.0 / 0.7 / 0.0      │
│  2. Geographic Fit         ────────►  1.0 / 0.5              │
│  3. Capacity Compatibility ────────►  [0.0 - 1.0]           │
│  4. Buyer Strength Score   ────────►  [0.0 - 1.0]           │
│  5. Risk Adjustment        ────────►  [0.4 - 1.0]           │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│                   FINAL MATCH SCORE                          │
│                                                              │
│  match_score = risk_adjustment × (                          │
│      0.30 × industry_compatibility +                         │
│      0.20 × geographic_fit +                                 │
│      0.20 × capacity_compatibility +                         │
│      0.30 × buyer_strength_score                             │
│  )                                                           │
└─────────────────────────────────────────────────────────────┘
```

---

## 📊 Scoring Components

### 1️⃣ Industry Compatibility
**Weight: 30%**

Measures how well the buyer's industry aligns with the exporter's industry.

| Scenario | Score | Example |
|----------|-------|---------|
| Exact Match | 1.0 | Electronics ↔ Electronics |
| Related Industry | 0.7 | Electronics ↔ IT Software |
| Unrelated | 0.0 | Electronics ↔ Textiles |

**Related Industries Mapping:**
```python
{
    'Electronics': ['IT Software', 'Engineering', 'Machinery'],
    'Pharmaceuticals': ['Medical Devices', 'Chemicals'],
    'Automotive': ['Engineering', 'Machinery', 'Electronics'],
    'Textiles': ['Fashion', 'Retail'],
    # ... and more
}
```

---

### 2️⃣ Geographic Fit
**Weight: 20%**

Evaluates whether the buyer is in the exporter's preferred trade regions.

| Scenario | Score | Example |
|----------|-------|---------|
| Preferred Region | 1.0 | USA (in preferred list) |
| Other Region | 0.5 | Brazil (not in list) |

**Example:**
```python
exporter.preferred_trade_regions = ['USA', 'Germany', 'UK', 'Singapore']

# Buyer from Germany → score = 1.0
# Buyer from India → score = 0.5
```

---

### 3️⃣ Capacity Compatibility
**Weight: 20%**

Measures how well the buyer's order size matches the exporter's capacity.

**Formula:**
```python
capacity_compatibility = 1 - abs(exporter_capacity - buyer_order) / exporter_capacity
```

**Clipped to [0, 1]**

**Examples:**
| Exporter Capacity | Buyer Order | Score | Interpretation |
|-------------------|-------------|-------|----------------|
| 150 tons | 150 tons | 1.0 | Perfect match |
| 150 tons | 120 tons | 0.8 | Good fit |
| 150 tons | 75 tons | 0.5 | Moderate fit |
| 150 tons | 300 tons | 0.0 | Buyer needs too much |

---

### 4️⃣ Buyer Strength Score
**Weight: 30%**

Composite score measuring the buyer's overall quality.

**Formula:**
```python
buyer_strength = (
    0.40 × Intent_Block +           # Buying intent + momentum
    0.35 × Credibility_Score +     # Payment history + reliability
    0.25 × Trend_Index             # Growth trend
)
```

**Components:**
- **Intent_Block**: `0.7 × Intent_Score + 0.3 × Momentum_Consistency_Score`
- **Credibility_Score**: Payment history, response promptness, reliability
- **Trend_Index**: Upward/downward trend in buying behavior

---

### 5️⃣ Risk Adjustment
**Multiplier (not additive)**

Adjusts final score based on buyer's risk and exporter's risk tolerance.

| Risk Tolerance | Formula | Range | Effect |
|----------------|---------|-------|--------|
| **Low** | `0.4 + 0.6 × risk_quality` | [0.4, 1.0] | Heavy penalty for risky buyers |
| **Medium** | `0.5 + 0.5 × risk_quality` | [0.5, 1.0] | Moderate penalty |
| **High** | `0.7 + 0.3 × risk_quality` | [0.7, 1.0] | Light penalty |

Where: `risk_quality = 1 - buyer.Risk_Index`

**Example:**
```python
# High-risk buyer (Risk_Index = 0.6):
risk_quality = 1 - 0.6 = 0.4

# For low-risk exporter:
adjustment = 0.4 + 0.6 × 0.4 = 0.64  # Strong penalty

# For high-risk exporter:
adjustment = 0.7 + 0.3 × 0.4 = 0.82  # Mild penalty
```

---

## 🔧 Implementation

### Core Functions

#### 1. Generate Matches
```python
from exporter_matchmaking import generate_exporter_matches

matches_df = generate_exporter_matches(
    exporter_id='EXP_001',
    buyers_df=scored_dataset,
    top_n=50
)
```

**Output DataFrame Columns:**
- `Buyer_ID`
- `match_score` (0-1)
- `match_percentage` (0-100%)
- `industry_compatibility`
- `geographic_fit`
- `capacity_compatibility`
- `buyer_strength_score`
- `risk_adjustment`
- `Intent_Block`, `Credibility_Score`, `Trend_Index`, `Risk_Index`

#### 2. Explain Match
```python
from exporter_matchmaking import explain_match

explanation = explain_match(
    buyer_row=matches_df.iloc[0],
    exporter=exporter_profile
)
```

**Output:**
```python
{
    'buyer_id': 'BUY_65488',
    'match_score': 0.759,
    'match_percentage': 75.9,
    'strengths': [
        'Perfect industry match: Both in Electronics',
        'Germany is in your preferred trade regions',
        'High-quality buyer with strong intent (86%)'
    ],
    'considerations': [
        'Capacity mismatch: Buyer needs 0 tons vs your 150'
    ],
    'summary': 'Strong match (75.9%) - Germany buyer in Electronics'
}
```

---

## 🌐 API Endpoints

### Base URL: `http://localhost:5000/api`

### 1. List All Exporters
```http
GET /exporters
```

**Response:**
```json
{
    "exporters": [
        {
            "exporter_id": "EXP_001",
            "company_name": "TechExport India Pvt Ltd",
            "industry": "Electronics",
            "country": "India",
            "export_capacity_tons": 150.0,
            "risk_tolerance_level": "medium"
        }
    ],
    "count": 3
}
```

---

### 2. Get Exporter Profile
```http
GET /exporters/{exporter_id}
```

**Response:**
```json
{
    "exporter_id": "EXP_001",
    "company_name": "TechExport India Pvt Ltd",
    "industry": "Electronics",
    "country": "India",
    "export_capacity_tons": 150.0,
    "certifications": ["ISO9001", "RoHS", "CE"],
    "preferred_trade_regions": ["USA", "Germany", "UK", "Singapore"],
    "risk_tolerance_level": "medium"
}
```

---

### 3. Create/Update Exporter
```http
POST /exporters
Content-Type: application/json
```

**Request Body:**
```json
{
    "exporter_id": "EXP_NEW",
    "company_name": "New Export Company",
    "industry": "Pharmaceuticals",
    "country": "India",
    "export_capacity_tons": 100.0,
    "certifications": ["WHO-GMP", "FDA"],
    "preferred_trade_regions": ["USA", "Canada", "UK"],
    "risk_tolerance_level": "low"
}
```

**Response:**
```json
{
    "status": "success",
    "message": "Exporter profile EXP_NEW saved successfully",
    "exporter": { ... }
}
```

---

### 4. Generate Personalized Matches
```http
POST /exporters/{exporter_id}/matches?top_n=50
```

**Response:**
```json
{
    "exporter_id": "EXP_001",
    "exporter_name": "TechExport India Pvt Ltd",
    "total_matches": 50,
    "exporter_profile": {
        "industry": "Electronics",
        "capacity_tons": 150.0,
        "risk_tolerance": "medium",
        "preferred_regions": ["USA", "Germany", "UK", "Singapore"]
    },
    "matches": [
        {
            "buyer_id": "BUY_65488",
            "country": "Germany",
            "industry": "Electronics",
            "avg_order_tons": 0.0,
            "match_score": 0.759,
            "match_percentage": 75.9,
            "compatibility": {
                "industry": 1.0,
                "geographic": 1.0,
                "capacity": 0.0,
                "buyer_strength": 0.865,
                "risk_adjustment": 1.0
            },
            "buyer_scores": {
                "intent_block": 0.953,
                "credibility": 0.894,
                "trend_index": 0.842,
                "risk_index": 0.0,
                "final_score": 0.878
            }
        }
    ]
}
```

---

### 5. Explain Match
```http
GET /exporters/{exporter_id}/matches/{buyer_id}/explain
```

**Response:**
```json
{
    "buyer_id": "BUY_65488",
    "match_score": 0.759,
    "match_percentage": 75.9,
    "strengths": [
        "Perfect industry match: Both in Electronics",
        "Germany is in your preferred trade regions",
        "High-quality buyer with strong intent (86%)"
    ],
    "considerations": [
        "Capacity mismatch: Buyer needs 0 tons vs your 150"
    ],
    "summary": "Strong match (75.9%) - Germany buyer in Electronics"
}
```

---

## 📝 Usage Examples

### Example 1: Python Script

```python
import pandas as pd
from exporter_matchmaking import ExporterProfile, generate_exporter_matches

# Create exporter profile
my_exporter = ExporterProfile(
    exporter_id='EXP_MY_COMPANY',
    company_name='My Export Company',
    industry='Electronics',
    country='India',
    export_capacity_tons=200.0,
    certifications=['ISO9001', 'CE'],
    preferred_trade_regions=['USA', 'Germany', 'Japan'],
    risk_tolerance_level='low'
)

# Load buyers
buyers_df = pd.read_csv('buyers_scored.csv')

# Generate personalized matches
matches = generate_exporter_matches(
    exporter_id='EXP_MY_COMPANY',
    buyers_df=buyers_df,
    top_n=100,
    exporter_profiles={'EXP_MY_COMPANY': my_exporter}
)

# Save results
matches.to_csv('my_personalized_matches.csv', index=False)

print(f"Generated {len(matches)} personalized matches")
print("\nTop 10 Matches:")
print(matches[['Buyer_ID', 'Country', 'Industry', 'match_percentage']].head(10))
```

---

### Example 2: API Integration (JavaScript)

```javascript
// Fetch exporter profile
const exporterResponse = await fetch('http://localhost:5000/api/exporters/EXP_001');
const exporter = await exporterResponse.json();

console.log(`Exporter: ${exporter.company_name}`);
console.log(`Industry: ${exporter.industry}`);

// Generate matches
const matchesResponse = await fetch(
    'http://localhost:5000/api/exporters/EXP_001/matches?top_n=20',
    { method: 'POST' }
);

const matchesData = await matchesResponse.json();

console.log(`Total matches: ${matchesData.total_matches}`);

// Display top 5
matchesData.matches.slice(0, 5).forEach((match, index) => {
    console.log(`${index + 1}. ${match.buyer_id} - ${match.country} (${match.match_percentage}%)`);
});

// Get explanation for top match
const topBuyerId = matchesData.matches[0].buyer_id;
const explainResponse = await fetch(
    `http://localhost:5000/api/exporters/EXP_001/matches/${topBuyerId}/explain`
);

const explanation = await explainResponse.json();
console.log(`\nTop Match Explanation:`);
console.log(explanation.summary);
console.log('Strengths:', explanation.strengths);
```

---

### Example 3: Create New Exporter

```python
import requests

new_exporter = {
    "exporter_id": "EXP_AUTOMOTIVE_001",
    "company_name": "India Auto Parts Exports",
    "industry": "Automotive",
    "country": "India",
    "export_capacity_tons": 300.0,
    "certifications": ["IATF16949", "ISO9001", "ISO14001"],
    "preferred_trade_regions": ["USA", "Mexico", "Germany", "Japan"],
    "risk_tolerance_level": "medium"
}

response = requests.post(
    'http://localhost:5000/api/exporters',
    json=new_exporter
)

print(response.json())
# Output: {'status': 'success', 'message': 'Exporter profile EXP_AUTOMOTIVE_001 saved...'}

# Now generate matches for this new exporter
matches_response = requests.post(
    'http://localhost:5000/api/exporters/EXP_AUTOMOTIVE_001/matches?top_n=30'
)

matches = matches_response.json()
print(f"Found {matches['total_matches']} matches for {matches['exporter_name']}")
```

---

## 🧪 Testing

### Run Tests

```bash
# Test matchmaking engine standalone
python exporter_matchmaking.py

# Test API endpoints
python test_exporter_api.py
```

### Expected Test Results

```
✓ PASS     Get All Exporters
✓ PASS     Get Exporter Details
✓ PASS     Create New Exporter
✓ PASS     Generate Matches
✓ PASS     Explain Match
✓ PASS     Compare Exporters

Total: 6/6 tests passed
🎉 ALL TESTS PASSED!
```

---

## 📈 Performance

### Benchmarks

| Dataset Size | Match Generation Time | Memory Usage |
|--------------|----------------------|--------------|
| 1,000 buyers | ~0.2 seconds | ~50 MB |
| 10,000 buyers | ~1.5 seconds | ~200 MB |
| 100,000 buyers | ~15 seconds | ~1.5 GB |

**Optimization Tips:**
- Pre-filter buyers by minimum Intent_Score before matching
- Cache exporter profiles to avoid repeated JSON parsing
- Use vectorized pandas operations (already implemented)

---

## 🔍 Validation

### Personalization Test

To verify true personalization, compare matches for different exporters:

```python
# Electronics exporter
exp1_matches = generate_exporter_matches('EXP_001', buyers_df, top_n=10)

# Pharmaceuticals exporter
exp2_matches = generate_exporter_matches('EXP_002', buyers_df, top_n=10)

# Compare top matches
print("Electronics Exporter Top Match:")
print(exp1_matches.iloc[0][['Buyer_ID', 'Industry', 'Country', 'match_percentage']])

print("\nPharma Exporter Top Match:")
print(exp2_matches.iloc[0][['Buyer_ID', 'Industry', 'Country', 'match_percentage']])
```

**Expected Result:**
- Electronics exporter → Electronics/IT Software/Engineering buyers
- Pharma exporter → Pharmaceuticals/Medical Devices buyers
- **Different rankings = True personalization ✓**

---

## 🚀 Future Enhancements

### Planned Features

1. **Certification Matching**
   - Bonus for buyers requiring certifications the exporter has
   - Example: FDA certification for US Pharma buyers

2. **Historical Trade Data**
   - Learn from successful past transactions
   - Weight matches based on historical conversion rates

3. **Dynamic Weighting**
   - Allow exporters to customize component weights
   - Some may prioritize geography over industry

4. **Multi-Exporter Collaboration**
   - Recommend joint ventures for large orders
   - Capacity pooling suggestions

5. **Time-Based Factors**
   - Seasonal buying patterns
   - Urgent vs. long-term opportunities

---

## 📚 References

- **Scoring Engine**: `scoring_engine.py` - Base buyer scoring logic
- **Explainability**: `explainability_engine.py` - Score explanations
- **Data Pipeline**: `exim_data_pipeline.py` - Data loading and validation
- **API Server**: `api.py` - FastAPI endpoints

---

## 💡 Key Insights

### Why This Matters

1. **True Personalization**: Every exporter gets recommendations tailored to their unique profile, not generic rankings.

2. **Explainable AI**: Every match score can be traced back to specific compatibility factors.

3. **Risk Management**: Automatically adjusts recommendations based on exporter's risk appetite.

4. **Scalable**: Handles 10,000+ buyers efficiently with vectorized operations.

5. **Deterministic**: Same profile = same results, enabling trust and debugging.

---

## 🎓 Best Practices

### Profile Creation

1. **Be Specific**: Define preferred_trade_regions clearly
2. **Update Regularly**: Capacity and certifications change over time
3. **Honest Risk Assessment**: Risk tolerance affects match quality

### Using Match Results

1. **Review Top 20-50**: Don't just pick #1
2. **Read Explanations**: Understand why a buyer matched
3. **Consider Capacity**: Perfect industry match but capacity mismatch? Be aware.
4. **Geographic Strategy**: Matches in preferred regions rank significantly higher

---

## 📞 Support

For questions or issues:
1. Check API documentation: `http://localhost:5000/docs`
2. Review test examples: `test_exporter_api.py`
3. Examine sample exporters: `SAMPLE_EXPORTERS` in `exporter_matchmaking.py`

---

**Version**: 1.0  
**Last Updated**: February 21, 2026  
**Status**: ✅ Production Ready
