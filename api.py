"""
EXIM Swipe-to-Export FastAPI API

This API serves as a bridge between the Python scoring engine and React frontend.
It provides RESTful endpoints for:
- Fetching scored buyers
- Real-time score explanations
- Match recommendations
"""

from fastapi import FastAPI, HTTPException, Query, Body, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
import pandas as pd
import numpy as np
from sqlalchemy.orm import Session
import io
from scoring_engine import compute_final_score, compute_final_score_with_hybrid, explain_score
from exim_data_pipeline import main as load_pipeline_data
from exporter_matchmaking import (
    ExporterProfile,
    generate_exporter_matches,
    explain_match,
    load_exporter_profiles,
    save_exporter_profile,
    generate_exporters_from_dataset,
    load_real_exporters_from_excel
)
import os
from datetime import datetime

# Import database and auth
try:
    from database import get_db, UserFile
    from auth import get_current_user
    AUTH_AVAILABLE = True
except ImportError:
    AUTH_AVAILABLE = False
    print("⚠️ Auth/Database not available - file persistence disabled")

# Import hybrid news integration
try:
    from hybrid_news_integration import HybridNewsIntegration, create_default_signals
    from load_global_news_signals import load_global_news_signals
    HYBRID_AVAILABLE = True
except ImportError:
    HYBRID_AVAILABLE = False
    print("⚠️ Hybrid news integration not available")

app = FastAPI(
    title="EXIM Scoring API",
    description="API for EXIM buyer scoring and matching",
    version="2.1"
)

# Configure CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",  # Vite dev server
        "http://127.0.0.1:5173",
        "http://localhost:5174",  # Alternate Vite port
        "http://127.0.0.1:5174",
        "http://localhost:3000",  # Common React port
        "*"                       # Allow others for now, but explicit origins are better for credentials
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global cache for scored dataset
scored_dataset = None
last_updated = None
ml_model = None
use_ml_scoring = False

# Global cache for exporter profiles
exporter_profiles = None

# Global hybrid news integration system
hybrid_news_system = None
use_hybrid_scoring = False


# Startup event to initialize scoring engine
@app.on_event("startup")
async def startup_event():
    """Initialize scoring engine when API starts"""
    print("\n" + "="*80)
    print("EXIM SCORING API - STARTUP")
    print("="*80)
    initialize_scoring()
    print("="*80 + "\n")


# Pydantic models for request/response
class ExporterConfig(BaseModel):
    exporter_capacity_min: int = 20
    exporter_capacity_max: int = 80
    preferred_countries: List[str] = ['USA', 'Germany', 'Japan']
    preferred_industries: List[str] = ['Electronics', 'Automotive', 'Pharma']


class UploadRequest(BaseModel):
    buyers: List[Dict[str, Any]]
    exporter_config: Optional[ExporterConfig] = None


# Exporter matchmaking models
class ExporterProfileRequest(BaseModel):
    exporter_id: str = Field(..., description="Unique exporter ID")
    company_name: str = Field(..., description="Company name")
    industry: str = Field(..., description="Primary industry/sector")
    country: str = Field(..., description="Country of origin")
    export_capacity_tons: float = Field(..., gt=0, description="Export capacity in tons")
    certifications: List[str] = Field(default=[], description="List of certifications")
    preferred_trade_regions: List[str] = Field(default=[], description="Preferred countries for export")
    risk_tolerance_level: str = Field(default="medium", description="Risk tolerance: low, medium, or high")


class MatchRequest(BaseModel):
    exporter_id: str = Field(..., description="Exporter ID to generate matches for")
    top_n: int = Field(default=50, ge=1, le=500, description="Number of top matches to return")


def initialize_scoring():
    """
    Initialize or refresh the scoring dataset with optional ML model
    """
    global scored_dataset, last_updated, ml_model, use_ml_scoring, exporter_profiles, hybrid_news_system
    
    try:
        # Try loading existing scored CSV
        if os.path.exists('buyers_scored.csv'):
            print("Loading existing scored dataset...")
            scored_dataset = pd.read_csv('buyers_scored.csv')
            print(f"Loaded {len(scored_dataset)} scored buyers from CSV")
        else:
            print("Generating new scored dataset...")
            # Load data from pipeline
            cleaned_df, _ = load_pipeline_data()
            
            # Configure exporter preferences
            exporter_config = {
                'exporter_capacity_min': 20,
                'exporter_capacity_max': 80,
                'preferred_countries': ['USA', 'Germany', 'Japan'],
                'preferred_industries': ['Electronics', 'Automotive', 'Pharma']
            }
            
            # Compute scores
            scored_dataset = compute_final_score(cleaned_df, **exporter_config)
            
            # Save to CSV
            scored_dataset.to_csv('buyers_scored.csv', index=False)
            print(f"Generated and saved {len(scored_dataset)} scored buyers")
        
        # Load real exporter profiles from Excel file
        # Try multiple possible locations for the Excel file
        possible_paths = [
            'EXIM_DatasetAlgo_Hackathon.xlsx',  # Current directory
            r'C:\Users\Kushal\Downloads\EXIM_DatasetAlgo_Hackathon.xlsx',
            r'C:\Users\bhavy\Downloads\EXIM_DatasetAlgo_Hackathon.xlsx'  # Original path
        ]
        
        excel_path = None
        for path in possible_paths:
            if os.path.exists(path):
                excel_path = path
                break
        
        if excel_path:
            print(f"Loading real exporters from: {excel_path}")
            exporter_profiles = load_real_exporters_from_excel(
                excel_path=excel_path,
                buyers_df=scored_dataset,
                top_n=10  # Load top 10 real exporters
            )
            print(f"Loaded {len(exporter_profiles)} real exporter profiles")
        else:
            print("Excel file not found in any of the expected locations")
            print("Falling back to generating dynamic exporters from buyer dataset")
            exporter_profiles = generate_exporters_from_dataset(scored_dataset, top_n=3)
            print(f"Generated {len(exporter_profiles)} dynamic exporter profiles")
        
        # Initialize hybrid news integration with REAL signals from dataset
        if HYBRID_AVAILABLE:
            try:
                print("\n🌐 Loading REAL global news signals from dataset...")
                hybrid_news_system = HybridNewsIntegration()
                real_signals = load_global_news_signals()
                hybrid_news_system.update_live_signals(real_signals)
                print(f"✅ Loaded real global news signals covering {real_signals.get('events_analyzed', 0)} events")
                print(f"   Date range: {real_signals.get('date_range', 'N/A')}")
            except Exception as e:
                print(f"⚠️ Could not load real news signals: {e}")
                print("   Falling back to default signals")
                hybrid_news_system = HybridNewsIntegration()
                hybrid_news_system.update_live_signals(create_default_signals())
        
        # Try loading ML model
        try:
            from ml_ranking_model import MLRankingModel
            ml_model = MLRankingModel()
            
            if os.path.exists('ml_ranking_model.pkl'):
                print("Loading pre-trained ML model...")
                ml_model.load_model('ml_ranking_model.pkl')
                use_ml_scoring = True
                print("[OK] ML model loaded successfully")
                
                # Apply ML predictions if not already present
                if 'ML_Predicted_Probability' not in scored_dataset.columns:
                    print("Applying ML predictions to dataset...")
                    scored_dataset = ml_model.predict_scores(scored_dataset)
                    scored_dataset = ml_model.compute_combined_score(scored_dataset)
                    scored_dataset.to_csv('buyers_scored.csv', index=False)
                    print("[OK] ML predictions added to dataset")
            else:
                print("No pre-trained ML model found. Run ml_ranking_model.py to train.")
                use_ml_scoring = False
        except Exception as ml_error:
            print(f"ML model not available: {ml_error}")
            use_ml_scoring = False
        
        from datetime import datetime
        last_updated = datetime.now().isoformat()
        
        return True
    except Exception as e:
        print(f"Error initializing scoring: {e}")
        return False


@app.get('/api/health')
async def health_check():
    """Health check endpoint"""
    return {
        'status': 'healthy',
        'service': 'EXIM Scoring API',
        'version': '2.1',
        'ml_enabled': use_ml_scoring,
        'buyers_loaded': len(scored_dataset) if scored_dataset is not None else 0,
        'last_updated': last_updated
    }


@app.get('/api/buyers')
async def get_buyers(
    limit: int = Query(50, description="Number of buyers to return"),
    min_score: Optional[float] = Query(None, description="Minimum final score (0-1)"),
    country: Optional[str] = Query(None, description="Filter by country"),
    industry: Optional[str] = Query(None, description="Filter by industry"),
    sort: str = Query('Final_Score', description="Sort by field")
):
    """
    Get all scored buyers with optional filtering
    """
    if scored_dataset is None:
        raise HTTPException(status_code=500, detail='Dataset not initialized')
    
    df = scored_dataset.copy()
    
    # Apply filters
    if min_score:
        df = df[df['Final_Score'] >= min_score]
    
    if country:
        df = df[df['Country'] == country]
    
    if industry:
        df = df[df['Industry'] == industry]
    
    # Sort
    if sort in df.columns:
        df = df.sort_values(by=sort, ascending=False)
    
    # Limit
    df = df.head(limit)
    
    # Convert to JSON-friendly format
    buyers = []
    for _, row in df.iterrows():
        buyer = {
            'Buyer_ID': row['Buyer_ID'],
            'Country': row['Country'],
            'Industry': row['Industry'],
            'Final_Score': round(float(row['Final_Score']), 3),
            'Base_Score': round(float(row['Base_Score']), 3),
            'Intent_Block': round(float(row['Intent_Block']), 3),
            'Credibility_Score': round(float(row['Credibility_Score']), 3),
            'Alignment_Score': round(float(row['Alignment_Score']), 3),
            'Size_Compatibility_Score': round(float(row['Size_Compatibility_Score']), 3),
            'Strategic_Fit_Score': round(float(row['Strategic_Fit_Score']), 3),
            'Risk_Adjustment_Factor': round(float(row['Risk_Adjustment_Factor']), 3),
            'Volatility_Score': round(float(row['Volatility_Score']), 3),
            'Avg_Order_Tons': round(float(row['Avg_Order_Tons']), 2),
            'Revenue_Size_USD': int(row['Revenue_Size_USD']),
            'Team_Size': int(row['Team_Size']),
            'Good_Payment_History': int(row['Good_Payment_History']),
            'Prompt_Response': int(row['Prompt_Response']),
            'Intent_Score': round(float(row['Intent_Score']), 2)
        }
        
        # Add ML predictions if available
        if use_ml_scoring and 'Combined_Score' in row:
            buyer['ML_Predicted_Probability'] = round(float(row['ML_Predicted_Probability']), 3)
            buyer['Combined_Score'] = round(float(row['Combined_Score']), 3)
        
        buyers.append(buyer)
    
    return {
        'buyers': buyers,
        'count': len(buyers),
        'total': len(scored_dataset)
    }


@app.get('/api/buyers/top')
async def get_top_buyers(n: int = Query(10, description="Number of top buyers")):
    """
    Get top N buyers by score
    """
    if scored_dataset is None:
        raise HTTPException(status_code=500, detail='Dataset not initialized')
    top_buyers = scored_dataset.nlargest(n, 'Final_Score')
    
    buyers = []
    for _, row in top_buyers.iterrows():
        buyer = {
            'Buyer_ID': row['Buyer_ID'],
            'Country': row['Country'],
            'Industry': row['Industry'],
            'Final_Score': round(float(row['Final_Score']), 3),
            'Intent_Block': round(float(row['Intent_Block']), 3),
            'Credibility_Score': round(float(row['Credibility_Score']), 3),
            'Avg_Order_Tons': round(float(row['Avg_Order_Tons']), 2),
            'Revenue_Size_USD': int(row['Revenue_Size_USD'])
        }
        buyers.append(buyer)
    
    return {
        'top_buyers': buyers,
        'count': len(buyers)
    }


@app.get('/api/buyers/{buyer_id}')
async def get_buyer_details(buyer_id: str):
    """
    Get detailed information for a specific buyer
    """
    if scored_dataset is None:
        raise HTTPException(status_code=500, detail='Dataset not initialized')
    
    buyer_data = scored_dataset[scored_dataset['Buyer_ID'] == buyer_id]
    
    if buyer_data.empty:
        raise HTTPException(status_code=404, detail=f'Buyer {buyer_id} not found')
    
    row = buyer_data.iloc[0]
    
    buyer = {
        'Buyer_ID': row['Buyer_ID'],
        'Country': row['Country'],
        'Industry': row['Industry'],
        'Final_Score': round(float(row['Final_Score']), 3),
        'Base_Score': round(float(row['Base_Score']), 3),
        'components': {
            'Intent_Block': round(float(row['Intent_Block']), 3),
            'Credibility_Score': round(float(row['Credibility_Score']), 3),
            'Alignment_Score': round(float(row['Alignment_Score']), 3),
            'Size_Compatibility_Score': round(float(row['Size_Compatibility_Score']), 3),
            'Strategic_Fit_Score': round(float(row['Strategic_Fit_Score']), 3)
        },
        'adjustments': {
            'Risk_Adjustment_Factor': round(float(row['Risk_Adjustment_Factor']), 3),
            'Volatility_Score': round(float(row['Volatility_Score']), 3)
        },
        'details': {
            'Avg_Order_Tons': round(float(row['Avg_Order_Tons']), 2),
            'Revenue_Size_USD': int(row['Revenue_Size_USD']),
            'Team_Size': int(row['Team_Size']),
            'Good_Payment_History': bool(row['Good_Payment_History']),
            'Prompt_Response': bool(row['Prompt_Response']),
            'Intent_Score': round(float(row['Intent_Score']), 2)
        },
        'signals': {
            'Hiring_Growth': bool(row['Hiring_Growth']),
            'Funding_Event': bool(row['Funding_Event']),
            'Engagement_Spike': bool(row['Engagement_Spike']),
            'SalesNav_ProfileVisits': bool(row['SalesNav_ProfileVisits']),
            'DecisionMaker_Change': bool(row['DecisionMaker_Change'])
        }
    }
    
    return buyer


@app.get('/api/buyers/{buyer_id}/explain')
async def explain_buyer_score(buyer_id: str):
    """
    Get detailed explanation of a buyer's score (basic)
    """
    if scored_dataset is None:
        raise HTTPException(status_code=500, detail='Dataset not initialized')
    
    explanation = explain_score(scored_dataset, buyer_id)
    
    if 'error' in explanation:
        raise HTTPException(status_code=404, detail=explanation['error'])
    
    return explanation


@app.get('/api/buyers/{buyer_id}/explain/detailed')
async def explain_buyer_score_detailed(buyer_id: str):
    """
    Get comprehensive deterministic explanation using explainability engine
    """
    if scored_dataset is None:
        raise HTTPException(status_code=500, detail='Dataset not initialized')
    
    from scoring_engine import explain_score_detailed
    
    explanation = explain_score_detailed(scored_dataset, buyer_id)
    
    if 'error' in explanation:
        raise HTTPException(status_code=404, detail=explanation['error'])
    
    return explanation


@app.get('/api/statistics')
async def get_statistics():
    """
    Get overall statistics about the scored dataset
    """
    if scored_dataset is None:
        raise HTTPException(status_code=500, detail='Dataset not initialized')
    
    stats = {
        'total_buyers': len(scored_dataset),
        'score_statistics': {
            'mean': round(float(scored_dataset['Final_Score'].mean()), 3),
            'median': round(float(scored_dataset['Final_Score'].median()), 3),
            'std': round(float(scored_dataset['Final_Score'].std()), 3),
            'min': round(float(scored_dataset['Final_Score'].min()), 3),
            'max': round(float(scored_dataset['Final_Score'].max()), 3)
        },
        'score_distribution': {
            'excellent': int((scored_dataset['Final_Score'] >= 0.8).sum()),
            'good': int(((scored_dataset['Final_Score'] >= 0.6) & (scored_dataset['Final_Score'] < 0.8)).sum()),
            'average': int(((scored_dataset['Final_Score'] >= 0.4) & (scored_dataset['Final_Score'] < 0.6)).sum()),
            'below_average': int((scored_dataset['Final_Score'] < 0.4).sum())
        },
        'countries': scored_dataset['Country'].value_counts().head(5).to_dict(),
        'industries': scored_dataset['Industry'].value_counts().to_dict()
    }
    
    return stats


@app.post('/api/refresh')
async def refresh_scores():
    """
    Trigger a refresh of the scoring dataset
    """
    success = initialize_scoring()
    
    if success:
        return {
            'status': 'success',
            'message': 'Scoring dataset refreshed',
            'buyers_count': len(scored_dataset),
            'last_updated': last_updated
        }
    else:
        raise HTTPException(status_code=500, detail='Failed to refresh scoring dataset')


@app.post('/api/upload')
async def upload_and_score(
    data: UploadRequest,
    current_user = Depends(get_current_user) if AUTH_AVAILABLE else None,
    db: Session = Depends(get_db) if AUTH_AVAILABLE else None
):
    """
    Accept uploaded buyer data and score it dynamically.
    If authenticated, saves file to database for persistence.
    """
    global scored_dataset, last_updated
    
    try:
        if not data.buyers or len(data.buyers) == 0:
            raise HTTPException(status_code=400, detail='Empty buyer dataset')
        
        print(f"\nReceived {len(data.buyers)} buyers for scoring...")
        
        # Convert to DataFrame
        df = pd.DataFrame(data.buyers)
        
        # Add missing columns with defaults if not present
        if 'Record_ID' not in df.columns:
            df['Record_ID'] = [f"REC_{i+1:05d}" for i in range(len(df))]
        
        if 'Date' not in df.columns:
            df['Date'] = datetime.now().strftime('%Y-%m-%d')
        
        if 'Response_Probability' not in df.columns:
            # Default to 0.5 or derive from Intent_Score if available
            df['Response_Probability'] = df.get('Intent_Score', 50.0) / 100.0
        
        if 'Preferred_Channel' not in df.columns:
            df['Preferred_Channel'] = 'Email'  # Default channel
        
        print(f"Dataset shape after adding defaults: {df.shape}")
        print(f"Columns: {list(df.columns)}")
        
        # Load and clean through pipeline
        from exim_data_pipeline import EXIMDataPipeline
        pipeline = EXIMDataPipeline(scale_scores=True)
        cleaned_df = pipeline.fit_transform(df)
        
        print(f"Cleaned data shape: {cleaned_df.shape}")
        
        # Get exporter config from request or use defaults
        exporter_config_dict = data.exporter_config.dict() if data.exporter_config else {
            'exporter_capacity_min': 20,
            'exporter_capacity_max': 80,
            'preferred_countries': ['USA', 'Germany', 'Japan'],
            'preferred_industries': ['Electronics', 'Automotive', 'Pharma']
        }
        
        # Score the uploaded data
        scored_dataset = compute_final_score(cleaned_df, **exporter_config_dict)
        
        # Save to CSV for persistence
        scored_dataset.to_csv('buyers_scored.csv', index=False)
        
        last_updated = datetime.now().isoformat()
        
        print(f"[OK] Scored {len(scored_dataset)} uploaded buyers")
        print(f"[OK] Score range: {scored_dataset['Final_Score'].min():.3f} - {scored_dataset['Final_Score'].max():.3f}")
        
        # Save to database if user is authenticated
        file_id = None
        if AUTH_AVAILABLE and current_user and db:
            try:
                # Convert DataFrame to CSV bytes for storage
                csv_buffer = io.StringIO()
                scored_dataset.to_csv(csv_buffer, index=False)
                file_data = csv_buffer.getvalue().encode('utf-8')
                
                # Check if user already has a file - replace if exists
                existing_file = db.query(UserFile).filter(
                    UserFile.user_id == current_user.id
                ).first()
                
                score_stats = {
                    'mean': round(float(scored_dataset['Final_Score'].mean()), 3),
                    'max': round(float(scored_dataset['Final_Score'].max()), 3),
                    'min': round(float(scored_dataset['Final_Score'].min()), 3)
                }
                
                if existing_file:
                    # Update existing file
                    existing_file.file_name = "buyers_dataset.csv"
                    existing_file.file_type = "csv"
                    existing_file.file_size = len(file_data)
                    existing_file.file_data = file_data
                    existing_file.buyers_count = len(scored_dataset)
                    existing_file.score_stats = score_stats
                    existing_file.updated_at = datetime.now()
                    file_id = existing_file.id
                    print(f"[OK] Updated existing file for user {current_user.email}")
                else:
                    # Create new file entry
                    new_file = UserFile(
                        user_id=current_user.id,
                        file_name="buyers_dataset.csv",
                        file_type="csv",
                        file_size=len(file_data),
                        file_data=file_data,
                        buyers_count=len(scored_dataset),
                        score_stats=score_stats
                    )
                    db.add(new_file)
                    db.flush()
                    file_id = new_file.id
                    print(f"[OK] Saved new file for user {current_user.email}")
                
                db.commit()
            except Exception as db_error:
                print(f"[WARN] Failed to save to database: {db_error}")
                db.rollback()
        
        return {
            'status': 'success',
            'message': 'Dataset uploaded and scored successfully',
            'buyers_count': len(scored_dataset),
            'score_stats': {
                'mean': round(float(scored_dataset['Final_Score'].mean()), 3),
                'max': round(float(scored_dataset['Final_Score'].max()), 3),
                'min': round(float(scored_dataset['Final_Score'].min()), 3)
            },
            'last_updated': last_updated,
            'file_id': file_id,
            'persisted': file_id is not None
        }
        
    except Exception as e:
        print(f"Error processing upload: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


# ── File Management Endpoints (Authenticated) ────────────────────────────────

@app.get('/api/user-files')
async def get_user_files(
    current_user = Depends(get_current_user) if AUTH_AVAILABLE else None,
    db: Session = Depends(get_db) if AUTH_AVAILABLE else None
):
    """
    Get all uploaded files for the authenticated user
    """
    if not AUTH_AVAILABLE or not current_user or not db:
        raise HTTPException(status_code=401, detail='Authentication required')
    
    files = db.query(UserFile).filter(
        UserFile.user_id == current_user.id
    ).order_by(UserFile.updated_at.desc()).all()
    
    return {
        'status': 'success',
        'files': [
            {
                'id': f.id,
                'file_name': f.file_name,
                'file_type': f.file_type,
                'file_size': f.file_size,
                'buyers_count': f.buyers_count,
                'score_stats': f.score_stats,
                'upload_date': f.upload_date.isoformat(),
                'updated_at': f.updated_at.isoformat()
            }
            for f in files
        ]
    }


@app.get('/api/user-files/{file_id}')
async def get_user_file(
    file_id: int,
    current_user = Depends(get_current_user) if AUTH_AVAILABLE else None,
    db: Session = Depends(get_db) if AUTH_AVAILABLE else None
):
    """
    Get metadata for a specific file (no file data in response)
    """
    if not AUTH_AVAILABLE or not current_user or not db:
        raise HTTPException(status_code=401, detail='Authentication required')
    
    user_file = db.query(UserFile).filter(
        UserFile.id == file_id,
        UserFile.user_id == current_user.id
    ).first()
    
    if not user_file:
        raise HTTPException(status_code=404, detail='File not found')
    
    return {
        'status': 'success',
        'file': {
            'id': user_file.id,
            'file_name': user_file.file_name,
            'file_type': user_file.file_type,
            'file_size': user_file.file_size,
            'buyers_count': user_file.buyers_count,
            'score_stats': user_file.score_stats,
            'upload_date': user_file.upload_date.isoformat(),
            'updated_at': user_file.updated_at.isoformat()
        }
    }


@app.post('/api/user-files/latest/load')
async def load_latest_user_file(
    current_user = Depends(get_current_user) if AUTH_AVAILABLE else None,
    db: Session = Depends(get_db) if AUTH_AVAILABLE else None
):
    """
    Load the user's latest uploaded file into the scoring engine
    """
    global scored_dataset, last_updated
    
    if not AUTH_AVAILABLE or not current_user or not db:
        raise HTTPException(status_code=401, detail='Authentication required')
    
    user_file = db.query(UserFile).filter(
        UserFile.user_id == current_user.id
    ).order_by(UserFile.updated_at.desc()).first()
    
    if not user_file:
        raise HTTPException(status_code=404, detail='No files found for this user')
    
    try:
        # Load file data from blob
        csv_data = user_file.file_data.decode('utf-8')
        scored_dataset = pd.read_csv(io.StringIO(csv_data))
        last_updated = user_file.updated_at.isoformat()
        
        print(f"[OK] Loaded file for user {current_user.email}: {user_file.buyers_count} buyers")
        
        return {
            'status': 'success',
            'message': 'File loaded successfully',
            'file_id': user_file.id,
            'buyers_count': len(scored_dataset),
            'score_stats': user_file.score_stats,
            'last_updated': last_updated
        }
    except Exception as e:
        print(f"Error loading file: {e}")
        raise HTTPException(status_code=500, detail=f'Failed to load file: {str(e)}')


@app.delete('/api/user-files/{file_id}')
async def delete_user_file(
    file_id: int,
    current_user = Depends(get_current_user) if AUTH_AVAILABLE else None,
    db: Session = Depends(get_db) if AUTH_AVAILABLE else None
):
    """
    Delete a user's uploaded file
    """
    if not AUTH_AVAILABLE or not current_user or not db:
        raise HTTPException(status_code=401, detail='Authentication required')
    
    user_file = db.query(UserFile).filter(
        UserFile.id == file_id,
        UserFile.user_id == current_user.id
    ).first()
    
    if not user_file:
        raise HTTPException(status_code=404, detail='File not found')
    
    db.delete(user_file)
    db.commit()
    
    return {
        'status': 'success',
        'message': 'File deleted successfully'
    }


@app.get('/api/ml/metrics')
async def get_ml_metrics():
    """
    Get ML model performance metrics
    """
    if not use_ml_scoring or ml_model is None:
        raise HTTPException(status_code=404, detail='ML model not available')
    
    metrics = {
        'model_type': 'XGBoost Regressor',
        'target': 'Response_Probability',
        'status': 'active',
        'training_metrics': ml_model.training_metrics,
        'feature_importance_top_10': ml_model.feature_importance.head(10).to_dict('records') if ml_model.feature_importance is not None else [],
        'combined_scoring': {
            'rule_weight': 0.7,
            'ml_weight': 0.3,
            'formula': '0.7 × Rule_Based + 0.3 × ML_Predicted'
        }
    }
    
    return metrics


@app.post('/api/ml/retrain')
async def retrain_ml_model():
    """
    Retrain ML model on current dataset
    """
    global ml_model, use_ml_scoring, scored_dataset
    
    if scored_dataset is None:
        raise HTTPException(status_code=400, detail='No dataset available')
    
    try:
        from ml_ranking_model import MLRankingModel
        
        print("\n[ML] Retraining model on current dataset...")
        
        ml_model = MLRankingModel()
        metrics = ml_model.train_model(scored_dataset, verbose=True)
        
        # Apply predictions
        scored_dataset = ml_model.predict_scores(scored_dataset)
        scored_dataset = ml_model.compute_combined_score(scored_dataset)
        
        # Save model and dataset
        ml_model.save_model('ml_ranking_model.pkl')
        scored_dataset.to_csv('buyers_scored.csv', index=False)
        
        use_ml_scoring = True
        
        print("[OK] ML model retrained successfully")
        
        return {
            'status': 'success',
            'message': 'ML model retrained successfully',
            'metrics': metrics
        }
        
    except Exception as e:
        print(f"[ERROR] Failed to retrain ML model: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


# =============================================================================
# EXPORTER-CENTRIC MATCHMAKING ENDPOINTS
# =============================================================================

@app.get('/api/exporters')
async def get_all_exporters():
    """
    Get list of all exporter profiles
    """
    global exporter_profiles
    
    if exporter_profiles is None:
        raise HTTPException(status_code=500, detail='Exporter profiles not loaded')
    
    return {
        'exporters': [
            {
                'exporter_id': exp.exporter_id,
                'company_name': exp.company_name,
                'industry': exp.industry,
                'country': exp.country,
                'export_capacity_tons': exp.export_capacity_tons,
                'risk_tolerance_level': exp.risk_tolerance_level
            }
            for exp in exporter_profiles.values()
        ],
        'count': len(exporter_profiles)
    }


@app.get('/api/exporters/{exporter_id}')
async def get_exporter_profile(exporter_id: str):
    """
    Get detailed profile for specific exporter
    """
    global exporter_profiles
    
    if exporter_profiles is None:
        raise HTTPException(status_code=500, detail='Exporter profiles not loaded')
    
    if exporter_id not in exporter_profiles:
        raise HTTPException(status_code=404, detail=f'Exporter {exporter_id} not found')
    
    exporter = exporter_profiles[exporter_id]
    
    return {
        'exporter_id': exporter.exporter_id,
        'company_name': exporter.company_name,
        'industry': exporter.industry,
        'country': exporter.country,
        'export_capacity_tons': exporter.export_capacity_tons,
        'certifications': list(exporter.certifications),
        'preferred_trade_regions': list(exporter.preferred_trade_regions),
        'risk_tolerance_level': exporter.risk_tolerance_level
    }


@app.post('/api/exporters')
async def create_or_update_exporter(profile: ExporterProfileRequest):
    """
    Create or update an exporter profile
    """
    global exporter_profiles
    
    if exporter_profiles is None:
        exporter_profiles = {}
    
    try:
        # Create ExporterProfile object
        new_profile = ExporterProfile(
            exporter_id=profile.exporter_id,
            company_name=profile.company_name,
            industry=profile.industry,
            country=profile.country,
            export_capacity_tons=profile.export_capacity_tons,
            certifications=profile.certifications,
            preferred_trade_regions=profile.preferred_trade_regions,
            risk_tolerance_level=profile.risk_tolerance_level
        )
        
        # Add to cache
        exporter_profiles[profile.exporter_id] = new_profile
        
        # Save to file
        save_exporter_profile(new_profile)
        
        return {
            'status': 'success',
            'message': f'Exporter profile {profile.exporter_id} saved successfully',
            'exporter': new_profile.to_dict()
        }
        
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post('/api/exporters/{exporter_id}/matches')
async def generate_matches_for_exporter(
    exporter_id: str,
    top_n: int = Query(default=50, ge=1, le=500)
):
    """
    Generate personalized buyer matches for specific exporter
    
    This endpoint computes match scores based on:
    - Industry compatibility
    - Geographic preferences
    - Capacity fit
    - Buyer strength
    - Exporter's risk tolerance
    """
    global exporter_profiles, scored_dataset
    
    if scored_dataset is None:
        raise HTTPException(status_code=500, detail='Buyer dataset not available')
    
    if exporter_profiles is None:
        raise HTTPException(status_code=500, detail='Exporter profiles not loaded')
    
    if exporter_id not in exporter_profiles:
        raise HTTPException(
            status_code=404,
            detail=f'Exporter {exporter_id} not found. Available: {list(exporter_profiles.keys())}'
        )
    
    try:
        # Generate matches
        matches_df = generate_exporter_matches(
            exporter_id=exporter_id,
            buyers_df=scored_dataset,
            top_n=top_n,
            exporter_profiles=exporter_profiles
        )
        
        # Replace NaN with 0 to avoid JSON serialization issues
        matches_df = matches_df.fillna(0)
        
        # Convert to JSON-serializable format
        matches_list = []
        for _, row in matches_df.iterrows():
            match = {
                'buyer_id': row['Buyer_ID'],
                'country': row['Country'],
                'industry': row['Industry'],
                'avg_order_tons': float(row['Avg_Order_Tons']),
                'match_score': float(row['match_score']),
                'match_percentage': float(row['match_percentage']),
                'compatibility': {
                    'industry': float(row['industry_compatibility']),
                    'geographic': float(row['geographic_fit']),
                    'capacity': float(row['capacity_compatibility']),
                    'buyer_strength': float(row['buyer_strength_score']),
                    'certification': float(row.get('certification_compatibility', 0.0)),
                    'risk_adjustment': float(row['risk_adjustment']),
                    'volatility_adjustment': float(row.get('volatility_adjustment', 1.0))
                },
                'buyer_scores': {
                    'intent_block': float(row['Intent_Block']),
                    'credibility': float(row['Credibility_Score']),
                    'trend_index': float(row['Trend_Index']),
                    'risk_index': float(row['Risk_Index']),
                    'final_score': float(row['Final_Score']),
                    'currency_fluctuation': float(row.get('Currency_Fluctuation', 0.0)),
                    'certification': row.get('Certification', '')
                }
            }
            matches_list.append(match)
        
        exporter = exporter_profiles[exporter_id]
        
        return {
            'exporter_id': exporter_id,
            'exporter_name': exporter.company_name,
            'total_matches': len(matches_list),
            'matches': matches_list,
            'exporter_profile': {
                'industry': exporter.industry,
                'country': exporter.country,
                'capacity_tons': exporter.export_capacity_tons,
                'risk_tolerance': exporter.risk_tolerance_level,
                'preferred_regions': list(exporter.preferred_trade_regions)
            }
        }
        
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


@app.get('/api/exporters/{exporter_id}/matches/{buyer_id}/explain')
async def explain_match_detail(exporter_id: str, buyer_id: str):
    """
    Get detailed explanation for why a specific buyer matches an exporter
    """
    global exporter_profiles, scored_dataset
    
    if scored_dataset is None:
        raise HTTPException(status_code=500, detail='Buyer dataset not available')
    
    if exporter_profiles is None or exporter_id not in exporter_profiles:
        raise HTTPException(status_code=404, detail=f'Exporter {exporter_id} not found')
    
    # Find buyer in scored dataset
    buyer_row = scored_dataset[scored_dataset['Buyer_ID'] == buyer_id]
    if buyer_row.empty:
        raise HTTPException(status_code=404, detail=f'Buyer {buyer_id} not found')
    
    try:
        # Generate single match for this buyer
        matches_df = generate_exporter_matches(
            exporter_id=exporter_id,
            buyers_df=buyer_row,
            top_n=1,
            exporter_profiles=exporter_profiles
        )
        
        if matches_df.empty:
            raise HTTPException(status_code=404, detail='Match calculation failed')
        
        # Get explanation
        exporter = exporter_profiles[exporter_id]
        explanation = explain_match(matches_df.iloc[0], exporter)
        
        return explanation
        
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


# =============================================================================
# HYBRID NEWS INTEGRATION ENDPOINTS
# =============================================================================

@app.get('/api/hybrid/status')
async def get_hybrid_status():
    """Get current hybrid news integration status"""
    try:
        return {
            "available": HYBRID_AVAILABLE,
            "enabled": use_hybrid_scoring,
            "system_initialized": hybrid_news_system is not None,
            "model_trained": hybrid_news_system.ml_model.is_trained if hybrid_news_system else False,
            "last_signal_update": hybrid_news_system.signal_manager.live_signals.get("last_updated") if hybrid_news_system else None
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get('/api/live-signals')
async def get_live_signals():
    """Get current live global signals"""
    global hybrid_news_system
    
    if not HYBRID_AVAILABLE:
        raise HTTPException(status_code=501, detail="Hybrid news integration not available")
    
    try:
        if hybrid_news_system is None:
            hybrid_news_system = HybridNewsIntegration()
            # Initialize with default signals
            hybrid_news_system.update_live_signals(create_default_signals())
        
        signals = hybrid_news_system.get_live_signals()
        return {
            "success": True,
            "signals": signals
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post('/api/live-signals')
async def update_live_signals(signals: Dict[str, Any] = Body(...)):
    """
    Update live global signals
    
    Example payload:
    {
        "country_risk": {"Germany": 0.15, "China": 0.25},
        "industry_volatility": {"Electronics": 0.2},
        "currency_shock": 0.1,
        "supply_chain_stress": 0.15
    }
    """
    global hybrid_news_system, scored_dataset, use_hybrid_scoring
    
    if not HYBRID_AVAILABLE:
        raise HTTPException(status_code=501, detail="Hybrid news integration not available")
    
    try:
        if hybrid_news_system is None:
            hybrid_news_system = HybridNewsIntegration()
        
        # Update signals
        hybrid_news_system.update_live_signals(signals)
        
        # Enable hybrid scoring
        use_hybrid_scoring = True
        
        # Re-score if dataset is loaded
        if scored_dataset is not None:
            print("♻️ Re-scoring dataset with new live signals...")
            scored_df, hybrid_news_system = compute_final_score_with_hybrid(
                df=scored_dataset.copy(),
                hybrid_system=hybrid_news_system,
                live_signals=signals
            )
            scored_dataset = scored_df
        
        return {
            "success": True,
            "message": "Live signals updated successfully",
            "signals": hybrid_news_system.get_live_signals(),
            "dataset_rescored": scored_dataset is not None
        }
    except Exception as e:
        print(f"Error updating live signals: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post('/api/hybrid/train')
async def train_hybrid_model():
    """Train the ML sensitivity calibration model"""
    global hybrid_news_system
    
    if not HYBRID_AVAILABLE:
        raise HTTPException(status_code=501, detail="Hybrid news integration not available")
    
    try:
        # Load buyer data
        if scored_dataset is None:
            raise HTTPException(status_code=400, detail="No scored dataset available. Load data first.")
        
        if hybrid_news_system is None:
            hybrid_news_system = HybridNewsIntegration()
        
        # Prepare training data
        from hybrid_news_integration import prepare_training_data
        training_df = prepare_training_data(scored_dataset)
        
        # Train model
        metrics = hybrid_news_system.train_calibration_model(training_df, target_col="Final_Score")
        
        return {
            "success": True,
            "message": "Model trained successfully",
            "metrics": metrics
        }
    except Exception as e:
        print(f"Error training hybrid model: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post('/api/hybrid/enable')
async def enable_hybrid_scoring(enabled: bool = Body(..., embed=True)):
    """Enable or disable hybrid scoring"""
    global use_hybrid_scoring, hybrid_news_system
    
    if not HYBRID_AVAILABLE:
        raise HTTPException(status_code=501, detail="Hybrid news integration not available")
    
    try:
        if enabled and hybrid_news_system is None:
            hybrid_news_system = HybridNewsIntegration()
            hybrid_news_system.update_live_signals(create_default_signals())
        
        use_hybrid_scoring = enabled
        
        return {
            "success": True,
            "hybrid_scoring_enabled": use_hybrid_scoring,
            "message": f"Hybrid scoring {'enabled' if enabled else 'disabled'}"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == '__main__':
    import uvicorn
    
    print("="*80)
    print("EXIM SCORING API SERVER (FastAPI)")
    print("="*80)
    print("Initializing scoring engine...")
    
    if initialize_scoring():
        print("\n[OK] Scoring engine initialized successfully")
        print(f"[OK] Loaded {len(scored_dataset)} scored buyers")
        print(f"[OK] Loaded {len(exporter_profiles)} exporter profiles")
        if use_ml_scoring:
            print("[OK] ML model enabled - Combined scoring active")
        else:
            print("[INFO] ML model not available - Using rule-based scoring only")
        print("\nStarting FastAPI server with Uvicorn...")
        print("API running at: http://localhost:5000")
        print("\nAvailable endpoints:")
        print("  GET  /api/health")
        print("  GET  /api/buyers")
        print("  GET  /api/buyers/top")
        print("  GET  /api/buyers/{buyer_id}")
        print("  GET  /api/buyers/{buyer_id}/explain")
        print("  GET  /api/buyers/{buyer_id}/explain/detailed")
        print("  GET  /api/statistics")
        print("  GET  /api/ml/metrics                - ML model performance")
        print("  POST /api/refresh")
        print("  POST /api/upload                    - Upload & score your dataset")
        print("  POST /api/ml/retrain                - Retrain ML model")
        print("")
        print("  >> EXPORTER MATCHMAKING ENDPOINTS:")
        print("  GET  /api/exporters                 - List all exporter profiles")
        print("  GET  /api/exporters/{id}            - Get exporter profile details")
        print("  POST /api/exporters                 - Create/update exporter profile")
        print("  POST /api/exporters/{id}/matches    - Generate personalized matches")
        print("  GET  /api/exporters/{id}/matches/{buyer_id}/explain - Explain match")
        print("\nAPI Docs available at: http://localhost:5000/docs")
        print("\n" + "="*80)
        
        uvicorn.run(app, host="0.0.0.0", port=5000)
    else:
        print("\n[ERROR] Failed to initialize scoring engine")
        print("Please check the data pipeline and scoring engine")
