# 🚀 QUICK START GUIDE - EXIM Scoring Engine

## ⚡ Get Running in 3 Minutes

### Prerequisites
- Python 3.8+ installed
- Node.js 16+ installed
- Git installed

---

## 🏃 Step 1: Verify You're on the Right Branch

```powershell
git branch
```
**Expected output**: `* compiled1`

If not on compiled1:
```powershell
git checkout compiled1
```

---

## 🏃 Step 2: Install Python Dependencies

```powershell
pip install -r requirements.txt
```

This installs:
- pandas, numpy, scikit-learn (data processing)
- flask, flask-cors (API server)

---

## 🏃 Step 3: Install Node Dependencies (if not done)

```powershell
npm install
```

This installs React and all frontend dependencies.

---

## 🏃 Step 4: Start the API Server

**Open Terminal 1**:
```powershell
python api.py
```

**Wait for**:
```
[OK] Scoring engine initialized successfully
[OK] Loaded 1000 scored buyers
API running at: http://localhost:5000
```

**✅ Keep this terminal running!**

---

## 🏃 Step 5: Start the Frontend

**Open Terminal 2**:
```powershell
npm run dev
```

**Wait for**:
```
VITE ready in XXX ms
➜  Local:   http://localhost:5173/
```

**✅ Keep this terminal running too!**

---

## 🏃 Step 6: Open Your Browser

Navigate to: **http://localhost:5173**

You should see the EXIM Swipe-to-Export application!

---

## 🎯 What to Try

### 1. **Match Engine**
- Click "**Match Engine (Desktop)**" in the sidebar
- See real scored buyers loaded from the API
- Press **Left Arrow** to decline
- Press **Right Arrow** to accept
- Press **Up Arrow** to add to watchlist

### 2. **Scoring Intelligence**
- Click "**Scoring Intelligence**" in the sidebar
- View scoring model performance
- See accuracy metrics
- Explore scoring factors

### 3. **Overview Dashboard**
- Click "**Overview**" in the sidebar
- See live KPI metrics
- Watch signal feed updates
- View AI confidence widget

### 4. **Test the API Directly**
**Open Terminal 3**:
```powershell
python test_api.py
```

**Expected output**:
```
============================================================
EXIM SCORING API - Quick Test Suite
============================================================
Testing /api/health...
✓ API is healthy!
...
============================================================
Results: 4/4 tests passed
============================================================
```

---

## 🔍 Verify Everything Works

### Test 1: API Health Check
Open in browser: http://localhost:5000/api/health

**Should see**:
```json
{
  "status": "healthy",
  "service": "EXIM Scoring API",
  "version": "2.0",
  "buyers_loaded": 1000
}
```

### Test 2: Top Buyers
Open in browser: http://localhost:5000/api/buyers/top?n=3

**Should see**: JSON with 3 top-scored buyers

### Test 3: Frontend Loading
Open: http://localhost:5173

**Should see**: 
- Professional dark UI with cyan accents
- Sidebar with navigation
- Dashboard with KPI cards

---

## 🎨 Key Features to Explore

### 1. **Real-Time Scoring**
Every buyer displayed has:
- Final_Score (0-100%)
- Intent_Block component
- Credibility_Score
- Alignment_Score
- Size_Compatibility
- Strategic_Fit

### 2. **Score Explanations**
Click on any buyer to see:
- Component breakdown
- Weight contributions
- Risk adjustments
- Raw buyer details

### 3. **Intelligent Matching**
The Match Engine shows:
- AI-powered match confidence
- Growth trends (6-month)
- Compatibility circles
- Intent signals (hot/warm/cold)

---

## 📊 Sample Data

The system comes with **1,000 pre-scored buyers**:
- Top score: **91.8%** (BUY_0378, Germany, Textiles)
- Mean score: **38.4%**
- 33 excellent matches (≥80%)
- 172 good matches (60-80%)

---

## 🛠️ Customization

### Change Exporter Preferences

Edit `api.py` line 33:
```python
exporter_config = {
    'exporter_capacity_min': 20,      # Your min order size
    'exporter_capacity_max': 80,      # Your max order size
    'preferred_countries': ['USA', 'Germany', 'Japan'],
    'preferred_industries': ['Electronics', 'Automotive', 'Pharma']
}
```

Then restart the API server.

### Adjust Score Weights

Edit `scoring_engine.py` line 665:
```python
weights = {
    'Intent_Block': 0.40,              # 40%
    'Alignment_Score': 0.25,           # 25%
    'Credibility_Score': 0.20,         # 20%
    'Size_Compatibility_Score': 0.10,  # 10%
    'Strategic_Fit_Score': 0.05        # 5%
}
```

Then refresh scores via API: `POST http://localhost:5000/api/refresh`

---

## 🚨 Troubleshooting

### API Won't Start
```powershell
# Check if Flask is installed
pip show flask

# Reinstall if needed
pip install flask flask-cors
```

### Frontend Shows No Data
1. Check API is running: http://localhost:5000/api/health
2. Check browser console (F12) for errors
3. Look for CORS errors (API must be on port 5000)

### Port Already in Use
```powershell
# Kill process on port 5000 (Windows)
netstat -ano | findstr :5000
taskkill /PID <PID> /F

# Or use different port in api.py:
app.run(debug=True, port=5001, host='0.0.0.0')
```

### Buyers Not Loading in Match Engine
1. Verify API test passes: `python test_api.py`
2. Check `buyers_scored.csv` exists
3. Look for JavaScript errors in browser console

---

## 📚 More Information

- **Full Documentation**: [`API_INTEGRATION_GUIDE.md`](API_INTEGRATION_GUIDE.md)
- **Implementation Details**: [`IMPLEMENTATION_SUMMARY.md`](IMPLEMENTATION_SUMMARY.md)
- **Scoring Engine Details**: [`scoring_engine.py`](scoring_engine.py)
- **Data Pipeline**: [`README.md`](README.md)

---

## 🎯 What You Get

✅ **Advanced Scoring Engine** with 8 modules
✅ **1,000 pre-scored buyers** ready to use
✅ **REST API** for Python-React integration
✅ **Professional UI** with swipe interface
✅ **Complete documentation** with examples
✅ **Automated tests** for quality assurance

---

## ✨ Quick Commands Cheat Sheet

```powershell
# Start API
python api.py

# Start Frontend
npm run dev

# Test API
python test_api.py

# Run scoring engine standalone
python scoring_engine.py

# Check what's running
netstat -ano | findstr :5000
netstat -ano | findstr :5173
```

---

## 🎉 You're All Set!

The EXIM Advanced Scoring Engine is now running with:
- ✅ Real-time buyer scoring
- ✅ Intelligent matching
- ✅ Explainable AI
- ✅ Production-ready code

**Happy matching! 🚀**

---

*Need help? Check the documentation files or review the inline code comments.*
