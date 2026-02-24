"""
EXIM ML Ranking Model

Purpose: Build an ML ranking model on top of rule-based scoring using XGBoost.

Target: Predict Response_Probability
Final Score: 0.7 * Rule_Based_Score + 0.3 * ML_Predicted_Probability

Author: ML Team
Date: 2026-02-21
Version: 1.0
"""

import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error, r2_score
import xgboost as xgb
from typing import Dict, Tuple, Optional
import warnings
import joblib
import os
warnings.filterwarnings('ignore')


class MLRankingModel:
    """
    XGBoost-based ranking model for buyer response probability prediction.
    """
    
    def __init__(self):
        self.model = None
        self.feature_columns = None
        self.feature_importance = None
        self.training_metrics = {}
        
    def prepare_features(self, df: pd.DataFrame) -> Tuple[pd.DataFrame, pd.Series]:
        """
        Prepare features for ML model.
        
        Args:
            df: Input dataframe with scored buyers
            
        Returns:
            Tuple of (X features, y target)
        """
        # Define feature columns (excluding target and IDs)
        exclude_cols = [
            'Buyer_ID', 'Record_ID', 'Date', 'Response_Probability',
            'Preferred_Channel',  # Categorical - would need encoding
            'Country', 'Industry', 'Certification'  # Will be one-hot encoded
        ]
        
        # Numeric features
        numeric_features = [
            'Avg_Order_Tons', 'Revenue_Size_USD', 'Team_Size',
            'Intent_Score', 'Good_Payment_History', 'Prompt_Response',
            'Hiring_Growth', 'Funding_Event', 'Engagement_Spike',
            'SalesNav_ProfileVisits', 'DecisionMaker_Change',
            'Tariff_News', 'StockMarket_Shock', 'War_Event',
            'Natural_Calamity', 'Currency_Fluctuation'
        ]
        
        # Engineered features from scoring engine
        engineered_features = [
            'Intent_Score_norm', 'Behavior_Index_norm', 
            'Avg_Order_Tons_norm', 'Revenue_Size_USD_norm',
            'Trend_Index', 'Momentum_Consistency_Score',
            'Credibility_Score', 'Alignment_Score',
            'Risk_Index', 'Volatility_Score',
            'Size_Compatibility_Score', 'Strategic_Fit_Score',
            'Intent_Block', 'Base_Score', 'Final_Score'
        ]
        
        # Select available features
        available_features = []
        for feat in numeric_features + engineered_features:
            if feat in df.columns:
                available_features.append(feat)
        
        # One-hot encode categorical features
        categorical_features = []
        for cat in ['Country', 'Industry', 'Certification']:
            if cat in df.columns:
                categorical_features.append(cat)
        
        if categorical_features:
            df_encoded = pd.get_dummies(df[available_features + categorical_features], 
                                       columns=categorical_features, 
                                       drop_first=True)
        else:
            df_encoded = df[available_features].copy()
        
        # Store feature columns
        self.feature_columns = df_encoded.columns.tolist()
        
        # Target variable
        if 'Response_Probability' not in df.columns:
            raise ValueError("Response_Probability column not found in dataset")
        
        y = df['Response_Probability'].copy()
        
        return df_encoded, y
    
    def train_model(
        self,
        df: pd.DataFrame,
        test_size: float = 0.2,
        random_state: int = 42,
        early_stopping_rounds: int = 50,
        verbose: bool = True
    ) -> Dict:
        """
        Train XGBoost model with early stopping.
        
        Args:
            df: Input dataframe with features and target
            test_size: Proportion of test set (default: 0.2)
            random_state: Random seed
            early_stopping_rounds: Early stopping patience
            verbose: Print training progress
            
        Returns:
            Dictionary with training metrics
        """
        if verbose:
            print("\n" + "="*80)
            print("ML RANKING MODEL: XGBoost Training")
            print("="*80)
        
        # Prepare features
        X, y = self.prepare_features(df)
        
        if verbose:
            print(f"\nDataset shape: {X.shape}")
            print(f"Number of features: {len(self.feature_columns)}")
            print(f"Target: Response_Probability")
            print(f"Target range: [{y.min():.3f}, {y.max():.3f}]")
        
        # Train-test split
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=test_size, random_state=random_state, shuffle=True
        )
        
        if verbose:
            print(f"\nTrain-test split: {test_size*100:.0f}% test")
            print(f"  Train samples: {len(X_train)}")
            print(f"  Test samples: {len(X_test)}")
        
        # XGBoost parameters
        params = {
            'objective': 'reg:squarederror',
            'eval_metric': 'rmse',
            'max_depth': 6,
            'learning_rate': 0.1,
            'n_estimators': 500,
            'subsample': 0.8,
            'colsample_bytree': 0.8,
            'min_child_weight': 3,
            'gamma': 0.1,
            'reg_alpha': 0.1,
            'reg_lambda': 1.0,
            'random_state': random_state,
            'verbosity': 0
        }
        
        if verbose:
            print(f"\nXGBoost Parameters:")
            for key, value in params.items():
                print(f"  {key}: {value}")
        
        # Train model with early stopping
        self.model = xgb.XGBRegressor(**params)
        
        # Note: In XGBoost 3.x+, early_stopping_rounds is set via set_params
        if early_stopping_rounds:
            try:
                # Try XGBoost 3.x+ approach
                self.model.set_params(early_stopping_rounds=early_stopping_rounds)
                self.model.fit(
                    X_train, y_train,
                    eval_set=[(X_train, y_train), (X_test, y_test)],
                    verbose=False
                )
            except:
                # Fallback for older XGBoost versions
                self.model.fit(
                    X_train, y_train,
                    eval_set=[(X_train, y_train), (X_test, y_test)],
                    verbose=False
                )
        else:
            self.model.fit(
                X_train, y_train,
                eval_set=[(X_train, y_train), (X_test, y_test)],
                verbose=False
            )
        
        if verbose:
            print(f"\nTraining completed!")
            print(f"Best iteration: {self.model.best_iteration}")
            print(f"Best RMSE: {self.model.best_score:.4f}")
        
        # Store metrics
        metrics = self.evaluate_model(X_train, y_train, X_test, y_test, verbose=verbose)
        self.training_metrics = metrics
        
        # Extract feature importance
        self.feature_importance = pd.DataFrame({
            'feature': self.feature_columns,
            'importance': self.model.feature_importances_
        }).sort_values('importance', ascending=False)
        
        if verbose:
            print("\n" + "-"*80)
            print("TOP 15 FEATURE IMPORTANCE")
            print("-"*80)
            print(self.feature_importance.head(15).to_string(index=False))
        
        return metrics
    
    def evaluate_model(
        self,
        X_train: pd.DataFrame,
        y_train: pd.Series,
        X_test: pd.DataFrame,
        y_test: pd.Series,
        verbose: bool = True
    ) -> Dict:
        """
        Evaluate model performance on train and test sets.
        
        Args:
            X_train: Training features
            y_train: Training target
            X_test: Test features
            y_test: Test target
            verbose: Print evaluation metrics
            
        Returns:
            Dictionary with evaluation metrics
        """
        # Predictions
        y_train_pred = self.model.predict(X_train)
        y_test_pred = self.model.predict(X_test)
        
        # Clip predictions to [0, 1] range
        y_train_pred = np.clip(y_train_pred, 0, 1)
        y_test_pred = np.clip(y_test_pred, 0, 1)
        
        # Calculate metrics
        metrics = {
            'train_rmse': np.sqrt(mean_squared_error(y_train, y_train_pred)),
            'test_rmse': np.sqrt(mean_squared_error(y_test, y_test_pred)),
            'train_r2': r2_score(y_train, y_train_pred),
            'test_r2': r2_score(y_test, y_test_pred),
            'train_samples': len(y_train),
            'test_samples': len(y_test)
        }
        
        if verbose:
            print("\n" + "="*80)
            print("MODEL EVALUATION METRICS")
            print("="*80)
            print(f"\nTrain Set:")
            print(f"  RMSE: {metrics['train_rmse']:.4f}")
            print(f"  R²:   {metrics['train_r2']:.4f}")
            print(f"\nTest Set:")
            print(f"  RMSE: {metrics['test_rmse']:.4f}")
            print(f"  R²:   {metrics['test_r2']:.4f}")
            
            # Overfitting check
            overfit = metrics['train_r2'] - metrics['test_r2']
            if overfit > 0.1:
                print(f"\n[!] Warning: Potential overfitting detected (R2 gap: {overfit:.4f})")
            else:
                print(f"\n[OK] Good generalization (R2 gap: {overfit:.4f})")
        
        return metrics
    
    def predict_scores(self, df: pd.DataFrame) -> pd.DataFrame:
        """
        Predict response probability for new buyers.
        
        Args:
            df: Input dataframe with features
            
        Returns:
            DataFrame with ML_Predicted_Probability column
        """
        if self.model is None:
            raise ValueError("Model not trained. Call train_model() first.")
        
        # Prepare features
        X, _ = self.prepare_features(df)
        
        # Ensure columns match training
        missing_cols = set(self.feature_columns) - set(X.columns)
        for col in missing_cols:
            X[col] = 0
        
        X = X[self.feature_columns]
        
        # Predict
        predictions = self.model.predict(X)
        predictions = np.clip(predictions, 0, 1)
        
        # Add to dataframe
        df_result = df.copy()
        df_result['ML_Predicted_Probability'] = predictions
        
        return df_result
    
    def compute_combined_score(
        self,
        df: pd.DataFrame,
        rule_weight: float = 0.7,
        ml_weight: float = 0.3
    ) -> pd.DataFrame:
        """
        Compute combined score from rule-based and ML predictions.
        
        Formula:
        Combined_Score = rule_weight * Final_Score + ml_weight * ML_Predicted_Probability
        
        Args:
            df: Input dataframe with Final_Score and ML_Predicted_Probability
            rule_weight: Weight for rule-based score (default: 0.7)
            ml_weight: Weight for ML prediction (default: 0.3)
            
        Returns:
            DataFrame with Combined_Score column
        """
        if 'Final_Score' not in df.columns:
            raise ValueError("Final_Score not found. Run scoring engine first.")
        
        if 'ML_Predicted_Probability' not in df.columns:
            raise ValueError("ML_Predicted_Probability not found. Run predict_scores() first.")
        
        # Normalize Final_Score to [0, 1] if needed
        final_score = df['Final_Score'].copy()
        if final_score.max() > 1:
            final_score = final_score / final_score.max()
        
        # Compute combined score
        df['Combined_Score'] = (
            rule_weight * final_score +
            ml_weight * df['ML_Predicted_Probability']
        )
        
        # Add score breakdown
        df['Rule_Based_Score'] = final_score
        df['Rule_Weight'] = rule_weight
        df['ML_Weight'] = ml_weight
        
        print("\n" + "="*80)
        print("COMBINED SCORING")
        print("="*80)
        print(f"Formula: {rule_weight} × Rule_Based + {ml_weight} × ML_Predicted")
        print(f"\nCombined_Score statistics:")
        print(f"  Range: [{df['Combined_Score'].min():.4f}, {df['Combined_Score'].max():.4f}]")
        print(f"  Mean: {df['Combined_Score'].mean():.4f}")
        print(f"  Median: {df['Combined_Score'].median():.4f}")
        
        return df
    
    def save_model(self, filepath: str = 'ml_ranking_model.pkl'):
        """
        Save trained model to disk.
        
        Args:
            filepath: Path to save model
        """
        if self.model is None:
            raise ValueError("No model to save. Train model first.")
        
        model_data = {
            'model': self.model,
            'feature_columns': self.feature_columns,
            'feature_importance': self.feature_importance,
            'training_metrics': self.training_metrics
        }
        
        joblib.dump(model_data, filepath)
        print(f"\n[OK] Model saved to: {filepath}")
    
    def load_model(self, filepath: str = 'ml_ranking_model.pkl'):
        """
        Load trained model from disk.
        
        Args:
            filepath: Path to model file
        """
        if not os.path.exists(filepath):
            raise FileNotFoundError(f"Model file not found: {filepath}")
        
        model_data = joblib.load(filepath)
        self.model = model_data['model']
        self.feature_columns = model_data['feature_columns']
        self.feature_importance = model_data['feature_importance']
        self.training_metrics = model_data['training_metrics']
        
        print(f"\n[OK] Model loaded from: {filepath}")


# =============================================================================
# CONVENIENCE FUNCTIONS
# =============================================================================

def train_model(df: pd.DataFrame, **kwargs) -> MLRankingModel:
    """
    Convenience function to train ML model.
    
    Args:
        df: Input dataframe with features and target
        **kwargs: Additional parameters for train_model()
        
    Returns:
        Trained MLRankingModel instance
    """
    model = MLRankingModel()
    model.train_model(df, **kwargs)
    return model


def predict_scores(model: MLRankingModel, df: pd.DataFrame) -> pd.DataFrame:
    """
    Convenience function to predict scores.
    
    Args:
        model: Trained MLRankingModel instance
        df: Input dataframe
        
    Returns:
        DataFrame with predictions
    """
    return model.predict_scores(df)


def evaluate_model(model: MLRankingModel, df: pd.DataFrame) -> Dict:
    """
    Convenience function to evaluate model.
    
    Args:
        model: Trained MLRankingModel instance
        df: Input dataframe
        
    Returns:
        Dictionary with metrics
    """
    X, y = model.prepare_features(df)
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )
    return model.evaluate_model(X_train, y_train, X_test, y_test)


# =============================================================================
# MAIN EXECUTION
# =============================================================================

def main():
    """
    Demonstration of ML ranking model.
    """
    print("="*80)
    print("EXIM ML RANKING MODEL - XGBoost")
    print("="*80)
    print("Version: 1.0")
    print("Date: 2026-02-21")
    print("="*80)
    
    # Load scored dataset
    try:
        from scoring_engine import main as run_scoring_engine
        print("\nRunning scoring engine to generate features...")
        scored_df = run_scoring_engine()
    except Exception as e:
        print(f"Error loading scoring engine: {e}")
        print("Attempting to load pre-scored dataset...")
        scored_df = pd.read_csv('buyers_scored.csv')
    
    print(f"\nDataset loaded: {len(scored_df)} buyers")
    
    # Check if Response_Probability exists
    if 'Response_Probability' not in scored_df.columns:
        print("\n[!] Warning: Response_Probability not found in dataset.")
        print("Generating synthetic Response_Probability for demonstration...")
        
        # Create synthetic target based on Final_Score + noise
        np.random.seed(42)
        scored_df['Response_Probability'] = np.clip(
            scored_df['Final_Score'] * 0.8 + np.random.normal(0, 0.1, len(scored_df)),
            0, 1
        )
    
    # Initialize and train model
    ml_model = MLRankingModel()
    
    print("\n" + "="*80)
    print("PHASE 1: MODEL TRAINING")
    print("="*80)
    
    metrics = ml_model.train_model(
        scored_df,
        test_size=0.2,
        random_state=42,
        early_stopping_rounds=50,
        verbose=True
    )
    
    # Predict on full dataset
    print("\n" + "="*80)
    print("PHASE 2: GENERATING PREDICTIONS")
    print("="*80)
    
    scored_df = ml_model.predict_scores(scored_df)
    print(f"\n[OK] Predictions generated for {len(scored_df)} buyers")
    
    # Compute combined score
    print("\n" + "="*80)
    print("PHASE 3: COMBINED SCORING")
    print("="*80)
    
    scored_df = ml_model.compute_combined_score(
        scored_df,
        rule_weight=0.7,
        ml_weight=0.3
    )
    
    # Display top 10 buyers by combined score
    print("\n" + "="*80)
    print("TOP 10 BUYERS - COMBINED SCORE")
    print("="*80)
    
    top_buyers = scored_df.nlargest(10, 'Combined_Score')[[
        'Buyer_ID', 'Country', 'Industry',
        'Final_Score', 'ML_Predicted_Probability', 'Combined_Score'
    ]].round(4)
    
    print(top_buyers.to_string(index=False))
    
    # Compare with rule-based top 10
    print("\n" + "-"*80)
    print("COMPARISON: Rule-Based vs ML vs Combined Rankings")
    print("-"*80)
    
    rule_top_10 = set(scored_df.nlargest(10, 'Final_Score')['Buyer_ID'])
    ml_top_10 = set(scored_df.nlargest(10, 'ML_Predicted_Probability')['Buyer_ID'])
    combined_top_10 = set(scored_df.nlargest(10, 'Combined_Score')['Buyer_ID'])
    
    print(f"\nOverlap between rankings:")
    print(f"  Rule-based & Combined: {len(rule_top_10 & combined_top_10)}/10")
    print(f"  ML & Combined: {len(ml_top_10 & combined_top_10)}/10")
    print(f"  Rule-based & ML: {len(rule_top_10 & ml_top_10)}/10")
    
    # Save model
    ml_model.save_model('ml_ranking_model.pkl')
    
    # Export results
    output_file = 'buyers_ml_scored.csv'
    scored_df.to_csv(output_file, index=False)
    print(f"\n[OK] ML-scored dataset exported to: {output_file}")
    
    print("\n" + "="*80)
    print("[OK] ML RANKING MODEL COMPLETE")
    print("="*80)
    
    return scored_df, ml_model


if __name__ == "__main__":
    scored_df, ml_model = main()
