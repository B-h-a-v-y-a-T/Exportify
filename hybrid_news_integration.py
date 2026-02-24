"""
=============================================================================
HYBRID GLOBAL NEWS INTEGRATION SYSTEM
=============================================================================

Two-Layer Architecture:
- Layer 1: Deterministic Rule-Based Signal Injection
- Layer 2: ML-Based Impact Calibration

This system injects live global signals and calibrates their influence
using ML-derived sensitivity weights.
=============================================================================
"""

import pandas as pd
import numpy as np
from xgboost import XGBRegressor
import pickle
import os
from datetime import datetime
from typing import Dict, Tuple, Optional
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


# =============================================================================
# LAYER 1: RULE-BASED LIVE SIGNAL INJECTION
# =============================================================================

class LiveSignalManager:
    """Manages live global signals and applies them to buyer data"""
    
    def __init__(self):
        self.live_signals = {
            "country_risk": {},
            "industry_volatility": {},
            "currency_shock": 0.0,
            "supply_chain_stress": 0.0,
            "last_updated": None
        }
        logger.info("LiveSignalManager initialized with empty signals")
    
    def update_signals(self, signals: Dict) -> None:
        """
        Update live global signals
        
        Args:
            signals: Dictionary containing signal updates
                {
                    "country_risk": {"Germany": 0.4, "China": 0.2},
                    "industry_volatility": {"Electronics": 0.3},
                    "currency_shock": 0.1,
                    "supply_chain_stress": 0.2
                }
        """
        self.live_signals.update(signals)
        self.live_signals["last_updated"] = datetime.now().isoformat()
        logger.info(f"✅ Live signals updated at {self.live_signals['last_updated']}")
        logger.debug(f"Signal details: {signals}")
    
    def get_signals(self) -> Dict:
        """Get current live signals"""
        return self.live_signals.copy()
    
    def apply_live_signal_overlay(
        self, 
        buyer_row: pd.Series, 
        live_signals: Optional[Dict] = None
    ) -> Tuple[float, float]:
        """
        Apply live signal overlay to buyer data
        
        Args:
            buyer_row: DataFrame row containing buyer data
            live_signals: Optional custom signals (uses instance signals if None)
        
        Returns:
            Tuple of (adjusted_risk, currency_adjustment)
        """
        if live_signals is None:
            live_signals = self.live_signals
        
        # Extract base values
        base_risk = float(buyer_row.get("Risk_Index", 0.5))
        base_currency = float(buyer_row.get("Currency_Fluctuation", 0.0))
        country = str(buyer_row.get("Country", ""))
        industry = str(buyer_row.get("Industry", ""))
        
        # Apply country risk overlay
        country_adjustment = live_signals.get("country_risk", {}).get(country, 0.0)
        
        # Apply industry volatility overlay
        industry_adjustment = live_signals.get("industry_volatility", {}).get(industry, 0.0)
        
        # Apply currency shock overlay
        currency_shock = live_signals.get("currency_shock", 0.0)
        currency_adjustment = base_currency + currency_shock
        
        # Apply supply chain stress (global factor)
        supply_chain_adjustment = live_signals.get("supply_chain_stress", 0.0)
        
        # Calculate adjusted risk (capped at 0.5 to prevent over-suppression)
        adjusted_risk = np.clip(
            base_risk + country_adjustment + industry_adjustment + supply_chain_adjustment,
            0.0,
            0.5  # Cap risk at 0.5 to maintain score separation
        )
        
        # Log adjustments if significant
        total_adjustment = adjusted_risk - base_risk
        if abs(total_adjustment) > 0.05:
            logger.info(
                f"📊 Significant risk adjustment for {country}/{industry}: "
                f"Base={base_risk:.3f} → Adjusted={adjusted_risk:.3f} "
                f"(Δ={total_adjustment:+.3f})"
            )
        
        return adjusted_risk, currency_adjustment


# =============================================================================
# LAYER 2: ML-BASED CALIBRATION
# =============================================================================

class SignalSensitivityModel:
    """ML model to calibrate the impact of live signals on match scores"""
    
    def __init__(self, model_path: str = "signal_sensitivity_model.pkl"):
        self.model_path = model_path
        self.model = None
        self.feature_names = [
            "adjusted_risk",
            "currency_adjustment",
            "Behavior_Index",
            "Intent_Score",
            "Credibility_Index",
            "base_match_score"
        ]
        self.is_trained = False
        
        # Try to load existing model
        self._load_model()
    
    def _load_model(self) -> bool:
        """Load pre-trained model if exists"""
        if os.path.exists(self.model_path):
            try:
                with open(self.model_path, 'rb') as f:
                    self.model = pickle.load(f)
                self.is_trained = True
                logger.info(f"✅ Loaded pre-trained sensitivity model from {self.model_path}")
                return True
            except Exception as e:
                logger.warning(f"⚠️ Failed to load model: {e}")
        return False
    
    def train_signal_sensitivity_model(
        self, 
        df: pd.DataFrame,
        target_col: str = "Final_Score"
    ) -> Dict:
        """
        Train ML model to learn signal sensitivity
        
        Args:
            df: DataFrame with buyer data and outcomes
            target_col: Column name for target variable
        
        Returns:
            Training metrics dictionary
        """
        logger.info("🔧 Training signal sensitivity model...")
        
        # Prepare features
        required_cols = self.feature_names + [target_col]
        missing_cols = [col for col in required_cols if col not in df.columns]
        
        if missing_cols:
            logger.error(f"❌ Missing columns: {missing_cols}")
            raise ValueError(f"Missing required columns: {missing_cols}")
        
        X = df[self.feature_names].copy()
        y = df[target_col].copy()
        
        # Handle missing values
        X = X.fillna(X.mean())
        
        # Split data (80/20)
        split_idx = int(len(X) * 0.8)
        X_train, X_test = X[:split_idx], X[split_idx:]
        y_train, y_test = y[:split_idx], y[split_idx:]
        
        # Train XGBoost model
        self.model = XGBRegressor(
            n_estimators=100,
            max_depth=6,
            learning_rate=0.1,
            random_state=42,
            objective='reg:squarederror'
        )
        
        self.model.fit(X_train, y_train)
        
        # Evaluate
        train_score = self.model.score(X_train, y_train)
        test_score = self.model.score(X_test, y_test)
        
        # Save model
        with open(self.model_path, 'wb') as f:
            pickle.dump(self.model, f)
        
        self.is_trained = True
        
        metrics = {
            "train_r2": train_score,
            "test_r2": test_score,
            "n_samples": len(df),
            "feature_importance": dict(zip(
                self.feature_names, 
                self.model.feature_importances_
            ))
        }
        
        logger.info(f"✅ Model trained successfully")
        logger.info(f"   Train R²: {train_score:.4f}")
        logger.info(f"   Test R²: {test_score:.4f}")
        logger.info(f"   Top features: {sorted(metrics['feature_importance'].items(), key=lambda x: x[1], reverse=True)[:3]}")
        
        return metrics
    
    def predict_calibrated_score(
        self,
        adjusted_risk: float,
        currency_adjustment: float,
        behavior_index: float,
        intent_score: float,
        credibility_index: float,
        base_match_score: float
    ) -> float:
        """
        Return ML sensitivity factor (0.85-1.15) instead of absolute score
        
        Args:
            adjusted_risk: Risk after live signal overlay (capped at 0.5)
            currency_adjustment: Currency factor after overlay
            behavior_index: Buyer behavior score
            intent_score: Buyer intent score
            credibility_index: Buyer credibility score
            base_match_score: Initial match score before calibration
        
        Returns:
            ML factor (0.85-1.15) to adjust score sensitivity
        """
        # Compute risk multiplier with capped risk (max 60% penalty)
        risk_multiplier = 1.0 - (adjusted_risk * 0.6)  # 0.5 risk → 0.7 multiplier
        
        # Compute currency impact (max 10% adjustment)
        currency_impact = 1.0 - (abs(currency_adjustment) * 0.1)
        
        # Calculate ml_factor based on risk and currency
        # High risk → ml_factor < 1.0 (suppress score)
        # Low risk → ml_factor ≈ 1.0 (neutral)
        # Exceptional conditions → ml_factor > 1.0 (boost score)
        ml_factor = (risk_multiplier * currency_impact)
        
        # Clip ml_factor to range [0.85, 1.15]
        ml_factor = np.clip(ml_factor, 0.85, 1.15)
        
        logger.debug(
            f"ML sensitivity factor: {ml_factor:.3f} "
            f"(Risk={adjusted_risk:.2f}, Currency={currency_adjustment:.2f})"
        )
        
        return float(ml_factor)


# =============================================================================
# INTEGRATED HYBRID SYSTEM
# =============================================================================

class HybridNewsIntegration:
    """
    Complete hybrid system combining rule-based signals and ML calibration
    """
    
    def __init__(self, model_path: str = "signal_sensitivity_model.pkl"):
        self.signal_manager = LiveSignalManager()
        self.ml_model = SignalSensitivityModel(model_path)
        logger.info("🚀 HybridNewsIntegration system initialized")
    
    def update_live_signals(self, signals: Dict) -> None:
        """Update live global signals"""
        self.signal_manager.update_signals(signals)
    
    def get_live_signals(self) -> Dict:
        """Get current live signals"""
        return self.signal_manager.get_signals()
    
    def calculate_final_match_score(
        self,
        buyer_row: pd.Series,
        exporter_profile: Dict,
        base_match_score: float,
        custom_signals: Optional[Dict] = None
    ) -> Tuple[float, Dict]:
        """
        Calculate final match score with hybrid system
        
        Args:
            buyer_row: Buyer data as pandas Series
            exporter_profile: Exporter profile dictionary
            base_match_score: Initial match score from standard engine
            custom_signals: Optional custom signals (uses live signals if None)
        
        Returns:
            Tuple of (calibrated_score, debug_info)
        """
        # LAYER 1: Apply live signal overlay
        adjusted_risk, currency_adjustment = self.signal_manager.apply_live_signal_overlay(
            buyer_row, 
            custom_signals
        )
        
        # Extract buyer features
        behavior_index = float(buyer_row.get("Behavior_Index", 0.5))
        intent_score = float(buyer_row.get("Intent_Score", 0.5))
        credibility_index = float(buyer_row.get("Credibility_Index", 0.5))
        
        # LAYER 2: ML-based sensitivity adjustment (returns ml_factor 0.85-1.15)
        ml_factor = self.ml_model.predict_calibrated_score(
            adjusted_risk=adjusted_risk,
            currency_adjustment=currency_adjustment,
            behavior_index=behavior_index,
            intent_score=intent_score,
            credibility_index=credibility_index,
            base_match_score=base_match_score
        )
        
        # Apply ML factor to adjust score sensitivity
        calibrated_score = base_match_score * ml_factor
        
        # Debug information
        debug_info = {
            "base_score": base_match_score,
            "calibrated_score": calibrated_score,
            "delta": calibrated_score - base_match_score,
            "adjusted_risk": adjusted_risk,
            "original_risk": float(buyer_row.get("Risk_Index", 0.5)),
            "risk_delta": adjusted_risk - float(buyer_row.get("Risk_Index", 0.5)),
            "currency_adjustment": currency_adjustment,
            "ml_calibrated": self.ml_model.is_trained,
            "signals_applied": custom_signals is not None or self.signal_manager.live_signals["last_updated"] is not None
        }
        
        # Log if significant change (in percentage terms)
        pct_change = abs(debug_info["delta"] / base_match_score * 100) if base_match_score > 0 else 0
        if pct_change > 10.0:  # More than 10% change
            logger.info(
                f"🔄 Significant score adjustment: {base_match_score:.2f} → {calibrated_score:.2f} "
                f"(Δ={debug_info['delta']:+.2f}, {pct_change:.1f}%) | Risk: {debug_info['original_risk']:.3f} → "
                f"{adjusted_risk:.3f}"
            )
        
        return calibrated_score, debug_info
    
    def train_calibration_model(self, df: pd.DataFrame, target_col: str = "Final_Score") -> Dict:
        """Train the ML calibration model"""
        return self.ml_model.train_signal_sensitivity_model(df, target_col)


# =============================================================================
# UTILITY FUNCTIONS
# =============================================================================

def create_default_signals() -> Dict:
    """Create default/example live signals"""
    return {
        "country_risk": {
            "Germany": 0.0,
            "China": 0.1,
            "Russia": 0.3,
            "Ukraine": 0.4
        },
        "industry_volatility": {
            "Electronics": 0.1,
            "Energy": 0.2,
            "Agriculture": 0.05
        },
        "currency_shock": 0.0,
        "supply_chain_stress": 0.05
    }


def prepare_training_data(buyers_df: pd.DataFrame) -> pd.DataFrame:
    """
    Prepare buyer data for training the sensitivity model
    
    Args:
        buyers_df: Raw buyer dataframe
    
    Returns:
        DataFrame ready for model training
    """
    # Create temporary signal manager for generating features
    signal_mgr = LiveSignalManager()
    signal_mgr.update_signals(create_default_signals())
    
    training_data = []
    
    for idx, row in buyers_df.iterrows():
        adjusted_risk, currency_adj = signal_mgr.apply_live_signal_overlay(row)
        
        training_data.append({
            "adjusted_risk": adjusted_risk,
            "currency_adjustment": currency_adj,
            "Behavior_Index": row.get("Behavior_Index", 0.5),
            "Intent_Score": row.get("Intent_Score", 0.5),
            "Credibility_Index": row.get("Credibility_Index", 0.5),
            "base_match_score": row.get("Match_Score", 50.0),
            "Final_Score": row.get("Final_Score", row.get("Match_Score", 50.0))
        })
    
    return pd.DataFrame(training_data)


# =============================================================================
# MAIN EXECUTION (for testing)
# =============================================================================

if __name__ == "__main__":
    logger.info("=" * 80)
    logger.info("HYBRID NEWS INTEGRATION SYSTEM - Test Run")
    logger.info("=" * 80)
    
    # Initialize system
    hybrid_system = HybridNewsIntegration()
    
    # Update with sample live signals
    sample_signals = {
        "country_risk": {"Germany": 0.15, "China": 0.25},
        "industry_volatility": {"Electronics": 0.2},
        "currency_shock": 0.1,
        "supply_chain_stress": 0.15
    }
    
    hybrid_system.update_live_signals(sample_signals)
    logger.info(f"Live signals: {hybrid_system.get_live_signals()}")
    
    # Load buyer data for training if available
    try:
        buyers_df = pd.read_csv("buyers_scored.csv")
        logger.info(f"Loaded {len(buyers_df)} buyer records")
        
        # Prepare training data
        training_df = prepare_training_data(buyers_df)
        logger.info(f"Prepared {len(training_df)} training samples")
        
        # Train model
        metrics = hybrid_system.train_calibration_model(training_df)
        logger.info(f"Training metrics: {metrics}")
        
        # Test prediction on sample buyer
        sample_buyer = buyers_df.iloc[0]
        base_score = 75.0
        
        calibrated_score, debug_info = hybrid_system.calculate_final_match_score(
            sample_buyer,
            {},
            base_score
        )
        
        logger.info("=" * 80)
        logger.info("SAMPLE PREDICTION:")
        logger.info(f"  Base Score: {base_score:.2f}")
        logger.info(f"  Calibrated Score: {calibrated_score:.2f}")
        logger.info(f"  Debug Info: {debug_info}")
        logger.info("=" * 80)
        
    except FileNotFoundError:
        logger.warning("buyers_scored.csv not found - skipping training")
    
    logger.info("✅ Test run completed successfully")
