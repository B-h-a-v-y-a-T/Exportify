"""
Training Script for Hybrid News Integration System

This script trains the ML sensitivity calibration model using historical buyer data.
"""

import pandas as pd
import numpy as np
from hybrid_news_integration import HybridNewsIntegration, prepare_training_data, create_default_signals
import logging

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


def main():
    logger.info("=" * 80)
    logger.info("TRAINING HYBRID NEWS INTEGRATION ML MODEL")
    logger.info("=" * 80)
    
    # Load buyer data
    try:
        buyers_df = pd.read_csv("buyers_scored.csv")
        logger.info(f"✅ Loaded {len(buyers_df)} buyer records")
    except FileNotFoundError:
        logger.error("❌ buyers_scored.csv not found!")
        return
    
    # Check required columns
    required_cols = [
        "Risk_Index", "Behavior_Index", "Intent_Score", 
        "Credibility_Index", "Country", "Industry"
    ]
    missing_cols = [col for col in required_cols if col not in buyers_df.columns]
    
    if missing_cols:
        logger.warning(f"⚠️ Missing columns: {missing_cols}")
        logger.info("Creating synthetic columns for missing data...")
        
        for col in missing_cols:
            if col == "Country":
                buyers_df["Country"] = np.random.choice(
                    ["USA", "Germany", "China", "India", "Japan"], 
                    len(buyers_df)
                )
            elif col == "Industry":
                buyers_df["Industry"] = np.random.choice(
                    ["Electronics", "Textiles", "Machinery", "Agriculture"], 
                    len(buyers_df)
                )
            else:
                buyers_df[col] = np.random.uniform(0.3, 0.9, len(buyers_df))
    
    # Add Final_Score if missing (use Match_Score or create synthetic)
    if "Final_Score" not in buyers_df.columns:
        if "Match_Score" in buyers_df.columns:
            buyers_df["Final_Score"] = buyers_df["Match_Score"]
        else:
            # Create synthetic final score based on components
            buyers_df["Final_Score"] = (
                buyers_df.get("Intent_Score", 0.5) * 40 +
                buyers_df.get("Credibility_Index", 0.5) * 30 +
                buyers_df.get("Behavior_Index", 0.5) * 20 +
                (1 - buyers_df.get("Risk_Index", 0.5)) * 10
            )
        logger.info("Created Final_Score column")
    
    # Initialize hybrid system
    hybrid_system = HybridNewsIntegration()
    
    # Prepare training data with signal overlays
    logger.info("Preparing training data with signal overlays...")
    training_df = prepare_training_data(buyers_df)
    logger.info(f"✅ Prepared {len(training_df)} training samples")
    
    # Display data statistics
    logger.info("\n" + "=" * 80)
    logger.info("TRAINING DATA STATISTICS:")
    logger.info("=" * 80)
    logger.info("\n" + str(training_df.describe()))
    
    # Train the model
    logger.info("\n" + "=" * 80)
    logger.info("TRAINING MODEL...")
    logger.info("=" * 80)
    
    metrics = hybrid_system.train_calibration_model(training_df, target_col="Final_Score")
    
    # Display results
    logger.info("\n" + "=" * 80)
    logger.info("TRAINING RESULTS:")
    logger.info("=" * 80)
    logger.info(f"  Train R²: {metrics['train_r2']:.4f}")
    logger.info(f"  Test R²: {metrics['test_r2']:.4f}")
    logger.info(f"  Samples: {metrics['n_samples']}")
    
    logger.info("\n  Feature Importance:")
    sorted_features = sorted(
        metrics['feature_importance'].items(), 
        key=lambda x: x[1], 
        reverse=True
    )
    for feature, importance in sorted_features:
        logger.info(f"    {feature:25s}: {importance:.4f}")
    
    # Test predictions on sample data
    logger.info("\n" + "=" * 80)
    logger.info("TESTING PREDICTIONS:")
    logger.info("=" * 80)
    
    # Set live signals for testing
    test_signals = {
        "country_risk": {"China": 0.2, "Germany": 0.1},
        "industry_volatility": {"Electronics": 0.15},
        "currency_shock": 0.05,
        "supply_chain_stress": 0.1
    }
    hybrid_system.update_live_signals(test_signals)
    
    # Test on first 5 buyers
    for i in range(min(5, len(buyers_df))):
        buyer = buyers_df.iloc[i]
        base_score = 75.0  # Mock base score
        
        calibrated_score, debug_info = hybrid_system.calculate_final_match_score(
            buyer,
            {},
            base_score
        )
        
        logger.info(
            f"\n  Buyer {i+1} ({buyer.get('Country', 'N/A')}/{buyer.get('Industry', 'N/A')}):"
        )
        logger.info(f"    Base Score:       {base_score:.2f}")
        logger.info(f"    Calibrated Score: {calibrated_score:.2f}")
        logger.info(f"    Delta:            {debug_info['delta']:+.2f}")
        logger.info(f"    Risk Adjustment:  {debug_info['original_risk']:.3f} → {debug_info['adjusted_risk']:.3f}")
    
    logger.info("\n" + "=" * 80)
    logger.info("✅ TRAINING COMPLETED SUCCESSFULLY")
    logger.info("=" * 80)
    logger.info("Model saved to: signal_sensitivity_model.pkl")
    logger.info("Ready for integration with scoring engine and API")


if __name__ == "__main__":
    main()
