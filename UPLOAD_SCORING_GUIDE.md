# 📤 Dynamic Dataset Upload & Scoring Guide

## Overview

The scoring engine now works **dynamically** with your uploaded datasets! When you upload your Excel file through the UI, the backend automatically:
1. Parses your data
2. Cleans it through the data pipeline
3. Scores it using all 8 advanced scoring modules
4. Makes it available for matchmaking in real-time

---

## 🔄 How It Works

### Upload Flow

```
User Uploads Excel → Parse Data → Send to Backend API
                                         ↓
                                    Clean & Validate
                                         ↓
                                    Score with ML Engine
                                    (8 modules applied)
                                         ↓
                                    Save & Cache Results
                                         ↓
                                    Refresh Match Engine
```

### Backend Processing (Automatic)

When you upload data, the backend applies:

1. **Data Validation** - Ensures all required columns exist
2. **Type Enforcement** - Converts data to correct formats
3. **Missing Value Handling** - Imputes or removes bad data
4. **Feature Engineering** - Creates derived features (Risk_Index, Behavior_Index, etc.)
5. **Industry Normalization** - Adjusts scores by industry benchmarks
6. **Scoring Algorithm** - Applies all 8 scoring components:
   - Intent Analysis (40% weight)
   - Alignment Score (25% weight)
   - Credibility (20% weight)
   - Size Compatibility (10% weight)
   - Strategic Fit (5% weight)
   - Risk Adjustment (multiplier)
   - Volatility Score (multiplier)
   - Momentum & Trends

---

## 📋 Step-by-Step Usage

### 1. Access Settings Page

Navigate to **Settings** from the sidebar (gear icon at bottom)

### 2. Upload Your Dataset

In the **Dataset Upload** section:
- Click the upload area or drag & drop your Excel file
- Accepts `.xlsx` and `.xls` formats
- Expected file: `EXIM_DatasetAlgo_Hackathon.xlsx`

### 3. Wait for Processing

You'll see two stages:
1. **"Parsing Excel file..."** - Reading and validating your file (2-5 seconds)
2. **"Scoring buyers with ML engine..."** - Running the 8-module scoring system (5-15 seconds depending on dataset size)

### 4. View Results

Upon success, you'll see:
```
✓ Successfully scored 1000 buyers
Score range: 12.3% - 89.5% | Mean: 42.7%
```

### 5. Use Scored Data

Navigate to **Match Engine** to see your uploaded buyers with their calculated scores!

---

## 📊 Required Dataset Format

Your Excel file should contain these columns:

### Essential Columns
- `Record_ID` - Unique record identifier
- `Date` - Timestamp of record
- `Buyer_ID` - Unique buyer identifier
- `Country` - Buyer's country
- `Industry` - Buyer's industry sector

### Financial Metrics
- `Avg_Order_Tons` - Average order size
- `Revenue_Size_USD` - Company revenue
- `Team_Size` - Number of employees

### Behavioral Signals
- `Good_Payment_History` (0/1)
- `Prompt_Response` (0/1)
- `Hiring_Growth` (0/1)
- `Funding_Event` (0/1)
- `Engagement_Spike` (0/1)
- `SalesNav_ProfileVisits` (0/1)
- `DecisionMaker_Change` (0/1)

### Intent & Preference
- `Intent_Score` (0-100)
- `Preferred_Channel` (Email/LinkedIn/Phone/WhatsApp)
- `Response_Probability` (0-1)

### External Factors
- `Tariff_News` (0/1)
- `StockMarket_Shock` (0/1)
- `War_Event` (0/1)
- `Natural_Calamity` (0/1)
- `Currency_Fluctuation` (0/1)

### Optional
- `Certification` (ISO certifications)

---

## 🔧 Technical Details

### API Endpoint: POST `/api/upload`

**Request Body:**
```json
{
  "buyers": [
    {
      "Record_ID": "REC_00001",
      "Buyer_ID": "BUY_0001",
      "Country": "USA",
      "Industry": "Electronics",
      ...
    }
  ],
  "exporter_config": {
    "exporter_capacity_min": 20,
    "exporter_capacity_max": 80,
    "preferred_countries": ["USA", "Germany", "Japan"],
    "preferred_industries": ["Electronics", "Automotive"]
  }
}
```

**Response:**
```json
{
  "status": "success",
  "message": "Dataset uploaded and scored successfully",
  "buyers_count": 1000,
  "score_stats": {
    "mean": 0.427,
    "max": 0.895,
    "min": 0.123
  },
  "last_updated": "2026-02-21T10:30:00"
}
```

### Frontend Integration

**Upload Handler:**
```javascript
import { uploadAndScoreDataset } from './services/scoringApiService'

// After parsing Excel
const result = await uploadAndScoreDataset(buyers, exporterConfig)

if (result.status === 'success') {
  console.log(`Scored ${result.buyers_count} buyers`)
  // Match Engine automatically refreshes
}
```

**Match Engine Reload:**
```javascript
// EnhancedMatchEngine listens for dataset changes
useEffect(() => {
  const loadBuyers = async () => {
    const scoredMatches = await loadMatches(50)
    setBuyers(scoredMatches)
  }
  loadBuyers()
}, [dataset]) // Reloads when upload completes
```

---

## 🎯 Scoring Algorithm Applied

### Final Score Formula

```
Final_Score = Risk_Adjustment × Volatility_Score × (
  0.40 × Intent_Block +
  0.25 × Alignment_Score +
  0.20 × Credibility_Score +
  0.10 × Size_Compatibility +
  0.05 × Strategic_Fit
)
```

### Your Exporter Preferences

Default configuration (customizable in code):
```python
exporter_config = {
    'exporter_capacity_min': 20,      # Min order tons
    'exporter_capacity_max': 80,      # Max order tons
    'preferred_countries': ['USA', 'Germany', 'Japan'],
    'preferred_industries': ['Electronics', 'Automotive', 'Pharma']
}
```

---

## 🚀 Performance

| Dataset Size | Parse Time | Scoring Time | Total Time |
|--------------|------------|--------------|------------|
| 100 buyers   | ~1s        | ~2s          | ~3s        |
| 500 buyers   | ~2s        | ~5s          | ~7s        |
| 1,000 buyers | ~3s        | ~8s          | ~11s       |
| 5,000 buyers | ~8s        | ~25s         | ~33s       |

*Times are approximate and depend on system specifications*

---

## ✅ Validation & Error Handling

The system automatically handles:

✓ **Missing columns** - Shows error with missing field names
✓ **Invalid data types** - Auto-converts where possible
✓ **Duplicate records** - Removes duplicates by Record_ID
✓ **Missing values** - Imputes using median/mode/forward-fill
✓ **Outliers** - Caps extreme values
✓ **Empty file** - Rejects with error message
✓ **Wrong format** - Validates Excel file type

---

## 🔄 Re-uploading Data

To score a **new dataset**:

1. Navigate to Settings
2. Click the **X** button on the current upload (if exists)
3. Upload your new Excel file
4. Wait for processing
5. Navigate back to Match Engine to see new scored buyers

The new dataset **completely replaces** the previous one.

---

## 📝 Example Dataset Structure

```csv
Record_ID,Date,Buyer_ID,Country,Industry,Avg_Order_Tons,Revenue_Size_USD,Team_Size,Intent_Score,...
REC_00001,2024-01-15,BUY_0001,USA,Electronics,45.2,1500000,25,87,...
REC_00002,2024-01-16,BUY_0002,Germany,Automotive,62.8,3200000,42,73,...
REC_00003,2024-01-16,BUY_0003,India,Textiles,28.5,950000,18,56,...
```

---

## 🐛 Troubleshooting

### Upload Fails
- **Check file format**: Must be `.xlsx` or `.xls`
- **Verify columns**: All required columns must exist
- **Check API**: Ensure Flask server is running on port 5000

### Scores Look Wrong
- **Check data quality**: Missing values affect scores
- **Review preferences**: Adjust exporter_config to match your business
- **Verify Intent_Score**: Should be 0-100 range

### Match Engine Shows Old Data
- **Hard refresh**: Press Ctrl+Shift+R (Windows) or Cmd+Shift+R (Mac)
- **Check console**: Look for "Loaded buyers from scoring API" message
- **Restart servers**: Stop and restart both API and frontend

---

## 🔗 Related Files

- **Backend**: [api.py](api.py) - Upload endpoint at line 305
- **Frontend**: [DatasetUploader.jsx](src/components/DatasetUploader.jsx) - Upload UI
- **API Service**: [scoringApiService.js](src/services/scoringApiService.js) - Upload function
- **Excel Parser**: [excelLoader.js](src/services/excelLoader.js) - File parsing
- **Scoring Engine**: [scoring_engine.py](scoring_engine.py) - All 8 modules
- **Data Pipeline**: [exim_data_pipeline.py](exim_data_pipeline.py) - Cleaning & validation

---

## 🎉 Quick Test

To verify everything works:

1. Start backend: `python api.py`
2. Start frontend: `npm run dev`
3. Open browser to frontend URL (check terminal for port)
4. Go to Settings → Upload a test Excel file
5. Wait for "Successfully scored X buyers"
6. Go to Match Engine → See your scored buyers!

---

## 📞 Need Help?

- Check console logs in browser DevTools (F12)
- Check Flask API terminal output
- Review [API_INTEGRATION_GUIDE.md](API_INTEGRATION_GUIDE.md) for API details
- Review [IMPLEMENTATION_SUMMARY.md](IMPLEMENTATION_SUMMARY.md) for scoring algorithm
