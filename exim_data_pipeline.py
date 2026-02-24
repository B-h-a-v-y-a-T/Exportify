"""
EXIM Buyer Matchmaking Data Cleaning and Preprocessing Pipeline

This module provides industrial-grade data cleaning and preprocessing
for the Swipe-to-Export intelligent matchmaking system.

Author: Data Engineering Team
Date: 2026-02-21
"""

import pandas as pd
import numpy as np
from sklearn.preprocessing import StandardScaler, LabelEncoder
from typing import Dict, List, Tuple, Optional
import warnings
warnings.filterwarnings('ignore')


class DataValidator:
    """Handles data validation including type enforcement and duplicate removal."""
    
    def __init__(self):
        self.expected_columns = [
            'Record_ID', 'Date', 'Buyer_ID', 'Country', 'Industry',
            'Avg_Order_Tons', 'Revenue_Size_USD', 'Team_Size',
            'Certification', 'Good_Payment_History', 'Prompt_Response',
            'Hiring_Growth', 'Funding_Event', 'Engagement_Spike',
            'SalesNav_ProfileVisits', 'DecisionMaker_Change',
            'Intent_Score', 'Preferred_Channel', 'Response_Probability',
            'Tariff_News', 'StockMarket_Shock', 'War_Event',
            'Natural_Calamity', 'Currency_Fluctuation'
        ]
        
        self.numeric_columns = [
            'Avg_Order_Tons', 'Revenue_Size_USD', 'Team_Size',
            'Intent_Score', 'Response_Probability'
        ]
        
        self.binary_columns = [
            'Good_Payment_History', 'Prompt_Response', 'Hiring_Growth',
            'Funding_Event', 'Engagement_Spike', 'SalesNav_ProfileVisits',
            'DecisionMaker_Change', 'Tariff_News', 'StockMarket_Shock',
            'War_Event', 'Natural_Calamity', 'Currency_Fluctuation'
        ]
        
        self.categorical_columns = [
            'Country', 'Industry', 'Certification', 'Preferred_Channel'
        ]
    
    def validate_columns(self, df: pd.DataFrame) -> pd.DataFrame:
        """Ensure all expected columns are present."""
        missing_cols = set(self.expected_columns) - set(df.columns)
        if missing_cols:
            raise ValueError(f"Missing required columns: {missing_cols}")
        return df[self.expected_columns]
    
    def enforce_data_types(self, df: pd.DataFrame) -> pd.DataFrame:
        """Enforce correct data types for all columns."""
        df = df.copy()
        
        # Convert Date column
        df['Date'] = pd.to_datetime(df['Date'], errors='coerce')
        
        # Convert numeric columns
        for col in self.numeric_columns:
            df[col] = pd.to_numeric(df[col], errors='coerce')
        
        # Convert binary columns to int (0/1)
        for col in self.binary_columns:
            df[col] = pd.to_numeric(df[col], errors='coerce')
            df[col] = df[col].fillna(0).astype(int).clip(0, 1)
        
        # Ensure categorical columns are strings
        for col in self.categorical_columns:
            df[col] = df[col].astype(str)
        
        # Ensure ID columns are appropriate type
        df['Record_ID'] = df['Record_ID'].astype(str)
        df['Buyer_ID'] = df['Buyer_ID'].astype(str)
        
        return df
    
    def remove_duplicates(self, df: pd.DataFrame) -> pd.DataFrame:
        """Remove duplicate Record_IDs, keeping the first occurrence."""
        initial_count = len(df)
        df = df.drop_duplicates(subset=['Record_ID'], keep='first')
        removed_count = initial_count - len(df)
        
        if removed_count > 0:
            print(f"Removed {removed_count} duplicate records")
        
        return df
    
    def validate(self, df: pd.DataFrame) -> pd.DataFrame:
        """Execute full validation pipeline."""
        print("Starting data validation...")
        df = self.validate_columns(df)
        df = self.enforce_data_types(df)
        df = self.remove_duplicates(df)
        print(f"Validation complete. Dataset shape: {df.shape}")
        return df


class MissingValueHandler:
    """Handles missing values with different strategies for different column types."""
    
    def __init__(self, validator: DataValidator):
        self.validator = validator
        self.imputation_values = {}
    
    def handle_missing_values(self, df: pd.DataFrame, fit: bool = True) -> pd.DataFrame:
        """Apply missing value strategy based on column type."""
        df = df.copy()
        
        # Handle numeric columns with median imputation
        for col in self.validator.numeric_columns:
            if fit:
                self.imputation_values[col] = df[col].median()
            if col in df.columns:
                df[col] = df[col].fillna(self.imputation_values.get(col, 0))
        
        # Handle binary columns with mode
        for col in self.validator.binary_columns:
            if fit:
                mode_val = df[col].mode()
                self.imputation_values[col] = mode_val[0] if len(mode_val) > 0 else 0
            if col in df.columns:
                df[col] = df[col].fillna(self.imputation_values.get(col, 0))
        
        # Handle Certification with "No_Certification"
        if 'Certification' in df.columns:
            df['Certification'] = df['Certification'].replace('nan', 'No_Certification')
            df['Certification'] = df['Certification'].fillna('No_Certification')
        
        # Handle Preferred_Channel with "Unknown"
        if 'Preferred_Channel' in df.columns:
            df['Preferred_Channel'] = df['Preferred_Channel'].replace('nan', 'Unknown')
            df['Preferred_Channel'] = df['Preferred_Channel'].fillna('Unknown')
        
        # Handle other categorical columns with mode
        for col in ['Country', 'Industry']:
            if col in df.columns:
                if fit:
                    mode_val = df[col].mode()
                    self.imputation_values[col] = mode_val[0] if len(mode_val) > 0 else 'Unknown'
                df[col] = df[col].fillna(self.imputation_values.get(col, 'Unknown'))
        
        print(f"Missing values handled. Remaining nulls: {df.isnull().sum().sum()}")
        return df


class OutlierTreatment:
    """Handles outlier detection and treatment using IQR method."""
    
    def __init__(self):
        self.outlier_bounds = {}
    
    def calculate_iqr_bounds(self, df: pd.DataFrame, column: str) -> Tuple[float, float]:
        """Calculate IQR-based bounds for outlier detection."""
        Q1 = df[column].quantile(0.25)
        Q3 = df[column].quantile(0.75)
        IQR = Q3 - Q1
        lower_bound = Q1 - 1.5 * IQR
        upper_bound = Q3 + 1.5 * IQR
        return lower_bound, upper_bound
    
    def clip_outliers(self, df: pd.DataFrame, columns: List[str], fit: bool = True) -> pd.DataFrame:
        """Clip extreme values using IQR method."""
        df = df.copy()
        
        for col in columns:
            if col not in df.columns:
                continue
                
            if fit:
                lower, upper = self.calculate_iqr_bounds(df, col)
                self.outlier_bounds[col] = (lower, upper)
            else:
                lower, upper = self.outlier_bounds.get(col, (df[col].min(), df[col].max()))
            
            # Count outliers before clipping
            outlier_count = ((df[col] < lower) | (df[col] > upper)).sum()
            
            # Clip values
            df[col] = df[col].clip(lower=lower, upper=upper)
            
            if outlier_count > 0:
                print(f"Clipped {outlier_count} outliers in {col}")
        
        return df
    
    def treat_financial_outliers(self, df: pd.DataFrame, fit: bool = True) -> pd.DataFrame:
        """Apply outlier treatment to financial columns."""
        financial_columns = ['Avg_Order_Tons', 'Revenue_Size_USD', 'Team_Size']
        return self.clip_outliers(df, financial_columns, fit=fit)


class FeatureEngineer:
    """Creates derived features for matchmaking system."""
    
    @staticmethod
    def create_risk_index(df: pd.DataFrame) -> pd.DataFrame:
        """Create Risk_Index from geopolitical and economic factors."""
        df = df.copy()
        
        risk_components = [
            'Tariff_News', 'StockMarket_Shock', 'War_Event',
            'Natural_Calamity', 'Currency_Fluctuation'
        ]
        
        # Sum all risk factors (each is 0 or 1)
        df['Risk_Index'] = df[risk_components].sum(axis=1)
        
        # Normalize to 0-1 scale
        max_risk = len(risk_components)
        df['Risk_Index'] = df['Risk_Index'] / max_risk
        
        print(f"Risk_Index created. Range: [{df['Risk_Index'].min():.2f}, {df['Risk_Index'].max():.2f}]")
        return df
    
    @staticmethod
    def create_behavior_index(df: pd.DataFrame) -> pd.DataFrame:
        """Create Behavior_Index from engagement signals."""
        df = df.copy()
        
        behavior_components = [
            'Engagement_Spike', 'SalesNav_ProfileVisits',
            'DecisionMaker_Change', 'Hiring_Growth', 'Funding_Event'
        ]
        
        # Sum all behavior signals
        df['Behavior_Index'] = df[behavior_components].sum(axis=1)
        
        # Normalize to 0-1 scale
        max_behavior = len(behavior_components)
        df['Behavior_Index'] = df['Behavior_Index'] / max_behavior
        
        print(f"Behavior_Index created. Range: [{df['Behavior_Index'].min():.2f}, {df['Behavior_Index'].max():.2f}]")
        return df
    
    @staticmethod
    def create_credibility_base(df: pd.DataFrame) -> pd.DataFrame:
        """Create Credibility_Base from payment and response history."""
        df = df.copy()
        
        credibility_components = ['Good_Payment_History', 'Prompt_Response']
        
        # Sum credibility factors
        df['Credibility_Base'] = df[credibility_components].sum(axis=1)
        
        # Normalize to 0-1 scale
        max_credibility = len(credibility_components)
        df['Credibility_Base'] = df['Credibility_Base'] / max_credibility
        
        print(f"Credibility_Base created. Range: [{df['Credibility_Base'].min():.2f}, {df['Credibility_Base'].max():.2f}]")
        return df
    
    @staticmethod
    def create_time_features(df: pd.DataFrame) -> pd.DataFrame:
        """Extract time-based features from Date column."""
        df = df.copy()
        
        # Ensure Date is datetime
        if not pd.api.types.is_datetime64_any_dtype(df['Date']):
            df['Date'] = pd.to_datetime(df['Date'], errors='coerce')
        
        # Create time features
        df['Year'] = df['Date'].dt.year
        df['Month'] = df['Date'].dt.month
        df['Quarter'] = df['Date'].dt.quarter
        
        # Fill NaN values for invalid dates
        df['Year'] = df['Year'].fillna(0).astype(int)
        df['Month'] = df['Month'].fillna(0).astype(int)
        df['Quarter'] = df['Quarter'].fillna(0).astype(int)
        
        print(f"Time features created: Year, Month, Quarter")
        return df
    
    def engineer_all_features(self, df: pd.DataFrame) -> pd.DataFrame:
        """Apply all feature engineering steps."""
        print("\nStarting feature engineering...")
        df = self.create_risk_index(df)
        df = self.create_behavior_index(df)
        df = self.create_credibility_base(df)
        df = self.create_time_features(df)
        print("Feature engineering complete.")
        return df


class FeatureScaler:
    """Handles standardization of numerical features."""
    
    def __init__(self):
        self.scalers = {}
        self.financial_features = ['Revenue_Size_USD', 'Avg_Order_Tons', 'Team_Size']
        self.score_features = ['Intent_Score', 'Response_Probability']
    
    def fit_scalers(self, df: pd.DataFrame):
        """Fit scalers on training data."""
        # Scaler for financial features
        self.scalers['financial'] = StandardScaler()
        if all(col in df.columns for col in self.financial_features):
            self.scalers['financial'].fit(df[self.financial_features])
        
        # Scaler for score features (optional)
        self.scalers['scores'] = StandardScaler()
        if all(col in df.columns for col in self.score_features):
            self.scalers['scores'].fit(df[self.score_features])
    
    def transform(self, df: pd.DataFrame, scale_scores: bool = True) -> pd.DataFrame:
        """Transform numerical features using fitted scalers."""
        df = df.copy()
        
        # Scale financial features
        if all(col in df.columns for col in self.financial_features):
            scaled_financial = self.scalers['financial'].transform(df[self.financial_features])
            df[[f'{col}_scaled' for col in self.financial_features]] = scaled_financial
        
        # Optionally scale score features
        if scale_scores and all(col in df.columns for col in self.score_features):
            scaled_scores = self.scalers['scores'].transform(df[self.score_features])
            df[[f'{col}_scaled' for col in self.score_features]] = scaled_scores
        
        print(f"Numerical features standardized")
        return df
    
    def fit_transform(self, df: pd.DataFrame, scale_scores: bool = True) -> pd.DataFrame:
        """Fit scalers and transform in one step."""
        self.fit_scalers(df)
        return self.transform(df, scale_scores=scale_scores)


class CategoricalEncoder:
    """Handles encoding of categorical features."""
    
    def __init__(self):
        self.encoders = {}
        self.categorical_columns = ['Country', 'Industry', 'Certification', 'Preferred_Channel']
    
    def fit_encoders(self, df: pd.DataFrame):
        """Fit label encoders on training data."""
        for col in self.categorical_columns:
            if col in df.columns:
                self.encoders[col] = LabelEncoder()
                self.encoders[col].fit(df[col].astype(str))
    
    def transform(self, df: pd.DataFrame) -> pd.DataFrame:
        """Transform categorical features using fitted encoders."""
        df = df.copy()
        
        for col in self.categorical_columns:
            if col in df.columns and col in self.encoders:
                # Handle unseen categories
                df[col] = df[col].astype(str)
                
                # Get known classes
                known_classes = set(self.encoders[col].classes_)
                
                # Replace unseen values with most common class
                mask = ~df[col].isin(known_classes)
                if mask.any():
                    most_common = self.encoders[col].classes_[0]
                    df.loc[mask, col] = most_common
                
                # Encode
                df[f'{col}_encoded'] = self.encoders[col].transform(df[col])
        
        print(f"Categorical features encoded: {self.categorical_columns}")
        return df
    
    def fit_transform(self, df: pd.DataFrame) -> pd.DataFrame:
        """Fit encoders and transform in one step."""
        self.fit_encoders(df)
        return self.transform(df)
    
    def get_mapping(self, column: str) -> Dict:
        """Get the encoding mapping for a specific column."""
        if column in self.encoders:
            return dict(zip(
                self.encoders[column].classes_,
                self.encoders[column].transform(self.encoders[column].classes_)
            ))
        return {}


class EXIMDataPipeline:
    """
    Main pipeline class for EXIM Buyer Matchmaking data preprocessing.
    
    This pipeline prepares data for:
    - Scoring Engine
    - Operations Research optimization
    - Stable Matching algorithm
    - Real-time score recalculation
    """
    
    def __init__(self, scale_scores: bool = True):
        """
        Initialize the pipeline.
        
        Args:
            scale_scores: Whether to scale Intent_Score and Response_Probability
        """
        self.validator = DataValidator()
        self.missing_handler = MissingValueHandler(self.validator)
        self.outlier_treatment = OutlierTreatment()
        self.feature_engineer = FeatureEngineer()
        self.scaler = FeatureScaler()
        self.encoder = CategoricalEncoder()
        self.scale_scores = scale_scores
        self.is_fitted = False
    
    def fit(self, df: pd.DataFrame) -> 'EXIMDataPipeline':
        """
        Fit the pipeline on training data.
        
        Args:
            df: Input DataFrame with raw data
            
        Returns:
            self: Fitted pipeline instance
        """
        print("=" * 60)
        print("FITTING EXIM DATA PIPELINE")
        print("=" * 60)
        
        # Validation
        df = self.validator.validate(df)
        
        # Missing values
        print("\nHandling missing values...")
        df = self.missing_handler.handle_missing_values(df, fit=True)
        
        # Outlier treatment
        print("\nTreating outliers...")
        df = self.outlier_treatment.treat_financial_outliers(df, fit=True)
        
        # Feature engineering
        df = self.feature_engineer.engineer_all_features(df)
        
        # Fit scalers
        print("\nFitting scalers...")
        self.scaler.fit_scalers(df)
        
        # Fit encoders
        print("\nFitting encoders...")
        self.encoder.fit_encoders(df)
        
        self.is_fitted = True
        print("\n" + "=" * 60)
        print("PIPELINE FITTING COMPLETE")
        print("=" * 60)
        
        return self
    
    def transform(self, df: pd.DataFrame) -> pd.DataFrame:
        """
        Transform data using fitted pipeline.
        
        Args:
            df: Input DataFrame with raw data
            
        Returns:
            DataFrame: Cleaned and feature-engineered data
        """
        if not self.is_fitted:
            raise ValueError("Pipeline must be fitted before transform. Call fit() first.")
        
        print("\n" + "=" * 60)
        print("TRANSFORMING DATA WITH EXIM PIPELINE")
        print("=" * 60)
        
        # Validation
        df = self.validator.validate(df)
        
        # Missing values
        print("\nHandling missing values...")
        df = self.missing_handler.handle_missing_values(df, fit=False)
        
        # Outlier treatment
        print("\nTreating outliers...")
        df = self.outlier_treatment.treat_financial_outliers(df, fit=False)
        
        # Feature engineering
        df = self.feature_engineer.engineer_all_features(df)
        
        # Scaling
        print("\nScaling numerical features...")
        df = self.scaler.transform(df, scale_scores=self.scale_scores)
        
        # Encoding
        print("\nEncoding categorical features...")
        df = self.encoder.transform(df)
        
        print("\n" + "=" * 60)
        print(f"TRANSFORMATION COMPLETE - Final shape: {df.shape}")
        print("=" * 60)
        
        return df
    
    def fit_transform(self, df: pd.DataFrame) -> pd.DataFrame:
        """
        Fit the pipeline and transform data in one step.
        
        Args:
            df: Input DataFrame with raw data
            
        Returns:
            DataFrame: Cleaned and feature-engineered data
        """
        self.fit(df)
        
        # Re-run validation and processing
        df = self.validator.validate(df)
        df = self.missing_handler.handle_missing_values(df, fit=False)
        df = self.outlier_treatment.treat_financial_outliers(df, fit=False)
        df = self.feature_engineer.engineer_all_features(df)
        df = self.scaler.transform(df, scale_scores=self.scale_scores)
        df = self.encoder.transform(df)
        
        return df
    
    def get_feature_summary(self) -> Dict:
        """Get summary of engineered features and encodings."""
        summary = {
            'original_features': self.validator.expected_columns,
            'numeric_features': self.validator.numeric_columns,
            'binary_features': self.validator.binary_columns,
            'categorical_features': self.validator.categorical_columns,
            'engineered_features': [
                'Risk_Index', 'Behavior_Index', 'Credibility_Base',
                'Year', 'Month', 'Quarter'
            ],
            'scaled_features': [
                f'{col}_scaled' for col in self.scaler.financial_features
            ],
            'encoded_features': [
                f'{col}_encoded' for col in self.encoder.categorical_columns
            ]
        }
        
        if self.scale_scores:
            summary['scaled_features'].extend([
                f'{col}_scaled' for col in self.scaler.score_features
            ])
        
        return summary


# ============================================================================
# USAGE EXAMPLE
# ============================================================================

def main():
    """
    Example usage of the EXIM Data Pipeline.
    """
    # Create sample data (in production, load from database or CSV)
    np.random.seed(42)
    n_samples = 1000
    
    sample_data = {
        'Record_ID': [f'REC_{i:05d}' for i in range(n_samples)],
        'Date': pd.date_range('2024-01-01', periods=n_samples, freq='D'),
        'Buyer_ID': [f'BUY_{i:04d}' for i in range(n_samples)],
        'Country': np.random.choice(['USA', 'Germany', 'China', 'India', 'Brazil'], n_samples),
        'Industry': np.random.choice(['Textiles', 'Electronics', 'Automotive', 'Food', 'Pharma'], n_samples),
        'Avg_Order_Tons': np.random.exponential(50, n_samples),
        'Revenue_Size_USD': np.random.exponential(500000, n_samples),
        'Team_Size': np.random.poisson(25, n_samples),
        'Certification': np.random.choice(['ISO_9001', 'ISO_14001', 'None', np.nan], n_samples),
        'Good_Payment_History': np.random.binomial(1, 0.7, n_samples),
        'Prompt_Response': np.random.binomial(1, 0.6, n_samples),
        'Hiring_Growth': np.random.binomial(1, 0.3, n_samples),
        'Funding_Event': np.random.binomial(1, 0.2, n_samples),
        'Engagement_Spike': np.random.binomial(1, 0.4, n_samples),
        'SalesNav_ProfileVisits': np.random.binomial(1, 0.5, n_samples),
        'DecisionMaker_Change': np.random.binomial(1, 0.25, n_samples),
        'Intent_Score': np.random.uniform(0, 100, n_samples),
        'Preferred_Channel': np.random.choice(['Email', 'LinkedIn', 'Phone', 'WhatsApp', np.nan], n_samples),
        'Response_Probability': np.random.uniform(0, 1, n_samples),
        'Tariff_News': np.random.binomial(1, 0.15, n_samples),
        'StockMarket_Shock': np.random.binomial(1, 0.1, n_samples),
        'War_Event': np.random.binomial(1, 0.05, n_samples),
        'Natural_Calamity': np.random.binomial(1, 0.08, n_samples),
        'Currency_Fluctuation': np.random.binomial(1, 0.2, n_samples),
    }
    
    df = pd.DataFrame(sample_data)
    
    # Add some duplicates
    df = pd.concat([df, df.iloc[:10]], ignore_index=True)
    
    # Add some missing values
    df.loc[np.random.choice(df.index, 50), 'Avg_Order_Tons'] = np.nan
    df.loc[np.random.choice(df.index, 30), 'Revenue_Size_USD'] = np.nan
    
    print(f"Original data shape: {df.shape}")
    print(f"Missing values:\n{df.isnull().sum()}")
    
    # Initialize and run pipeline
    pipeline = EXIMDataPipeline(scale_scores=True)
    
    # Fit and transform
    cleaned_df = pipeline.fit_transform(df)
    
    print("\n" + "=" * 60)
    print("PIPELINE SUMMARY")
    print("=" * 60)
    print(f"Final dataset shape: {cleaned_df.shape}")
    print(f"\nFeature columns: {list(cleaned_df.columns)}")
    print(f"\nMissing values after processing: {cleaned_df.isnull().sum().sum()}")
    
    # Show sample of engineered features
    print("\n" + "=" * 60)
    print("SAMPLE OF ENGINEERED FEATURES")
    print("=" * 60)
    engineered_cols = ['Risk_Index', 'Behavior_Index', 'Credibility_Base', 
                       'Year', 'Month', 'Quarter']
    print(cleaned_df[engineered_cols].head(10))
    
    # Show feature summary
    print("\n" + "=" * 60)
    print("FEATURE SUMMARY")
    print("=" * 60)
    summary = pipeline.get_feature_summary()
    for key, value in summary.items():
        print(f"\n{key}:")
        print(f"  {value}")
    
    return cleaned_df, pipeline


if __name__ == "__main__":
    cleaned_data, pipeline = main()
    print("\n[OK] Pipeline execution complete!")
    print("[OK] Data is ready for scoring engine, OR optimization, and stable matching!")
