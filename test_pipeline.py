"""
Unit Tests for EXIM Data Pipeline

Run with: python test_pipeline.py
Or with pytest: pytest test_pipeline.py -v
"""

import pandas as pd
import numpy as np
import sys
from datetime import datetime

# Import pipeline components
from exim_data_pipeline import (
    DataValidator,
    MissingValueHandler,
    OutlierTreatment,
    FeatureEngineer,
    FeatureScaler,
    CategoricalEncoder,
    EXIMDataPipeline
)


class TestDataValidator:
    """Test suite for DataValidator class."""
    
    def test_column_validation(self):
        """Test that all required columns are validated."""
        print("\n[TEST] Column Validation...")
        
        validator = DataValidator()
        
        # Create data with all columns
        data = self._create_minimal_dataset()
        result = validator.validate_columns(data)
        
        assert len(result.columns) == len(validator.expected_columns)
        print("[PASS] Column validation passed")
    
    def test_data_type_enforcement(self):
        """Test data type conversion."""
        print("\n[TEST] Data Type Enforcement...")
        
        validator = DataValidator()
        data = self._create_minimal_dataset()
        
        # Add wrong types
        data['Avg_Order_Tons'] = '123.45'
        data['Good_Payment_History'] = '1'
        
        result = validator.enforce_data_types(data)
        
        assert pd.api.types.is_numeric_dtype(result['Avg_Order_Tons'])
        assert pd.api.types.is_integer_dtype(result['Good_Payment_History'])
        print("[PASS] Data type enforcement passed")
    
    def test_duplicate_removal(self):
        """Test duplicate record removal."""
        print("\n[TEST] Duplicate Removal...")
        
        validator = DataValidator()
        data = self._create_minimal_dataset()
        
        # Add duplicates
        duplicates = data.iloc[:5].copy()
        data_with_dupes = pd.concat([data, duplicates], ignore_index=True)
        
        result = validator.remove_duplicates(data_with_dupes)
        
        assert len(result) == len(data)
        assert result['Record_ID'].nunique() == len(result)
        print("[PASS] Duplicate removal passed")
    
    @staticmethod
    def _create_minimal_dataset():
        """Create minimal valid dataset."""
        n = 20
        return pd.DataFrame({
            'Record_ID': [f'REC_{i:03d}' for i in range(n)],
            'Date': pd.date_range('2024-01-01', periods=n),
            'Buyer_ID': [f'BUY_{i:03d}' for i in range(n)],
            'Country': ['USA'] * n,
            'Industry': ['Tech'] * n,
            'Avg_Order_Tons': np.random.rand(n) * 100,
            'Revenue_Size_USD': np.random.rand(n) * 1000000,
            'Team_Size': np.random.randint(10, 100, n),
            'Certification': ['ISO_9001'] * n,
            'Good_Payment_History': np.random.randint(0, 2, n),
            'Prompt_Response': np.random.randint(0, 2, n),
            'Hiring_Growth': np.random.randint(0, 2, n),
            'Funding_Event': np.random.randint(0, 2, n),
            'Engagement_Spike': np.random.randint(0, 2, n),
            'SalesNav_ProfileVisits': np.random.randint(0, 2, n),
            'DecisionMaker_Change': np.random.randint(0, 2, n),
            'Intent_Score': np.random.rand(n) * 100,
            'Preferred_Channel': ['Email'] * n,
            'Response_Probability': np.random.rand(n),
            'Tariff_News': np.random.randint(0, 2, n),
            'StockMarket_Shock': np.random.randint(0, 2, n),
            'War_Event': np.random.randint(0, 2, n),
            'Natural_Calamity': np.random.randint(0, 2, n),
            'Currency_Fluctuation': np.random.randint(0, 2, n),
        })


class TestMissingValueHandler:
    """Test suite for MissingValueHandler class."""
    
    def test_numeric_imputation(self):
        """Test median imputation for numeric columns."""
        print("\n[TEST] Numeric Imputation...")
        
        validator = DataValidator()
        handler = MissingValueHandler(validator)
        data = TestDataValidator._create_minimal_dataset()
        
        # Add missing values
        data.loc[0:5, 'Avg_Order_Tons'] = np.nan
        original_nulls = data['Avg_Order_Tons'].isnull().sum()
        
        result = handler.handle_missing_values(data, fit=True)
        
        assert original_nulls > 0
        assert result['Avg_Order_Tons'].isnull().sum() == 0
        print("[PASS] Numeric imputation passed")
    
    def test_categorical_defaults(self):
        """Test default values for categorical columns."""
        print("\n[TEST] Categorical Defaults...")
        
        validator = DataValidator()
        handler = MissingValueHandler(validator)
        data = TestDataValidator._create_minimal_dataset()
        
        # Add missing values
        data.loc[0:3, 'Certification'] = np.nan
        data.loc[0:3, 'Preferred_Channel'] = np.nan
        
        result = handler.handle_missing_values(data, fit=True)
        
        assert 'No_Certification' in result['Certification'].values
        assert 'Unknown' in result['Preferred_Channel'].values
        print("[PASS] Categorical defaults passed")


class TestOutlierTreatment:
    """Test suite for OutlierTreatment class."""
    
    def test_iqr_bounds_calculation(self):
        """Test IQR bounds calculation."""
        print("\n[TEST] IQR Bounds Calculation...")
        
        handler = OutlierTreatment()
        data = TestDataValidator._create_minimal_dataset()
        
        lower, upper = handler.calculate_iqr_bounds(data, 'Revenue_Size_USD')
        
        assert lower < upper
        assert isinstance(lower, (int, float))
        assert isinstance(upper, (int, float))
        print("[PASS] IQR bounds calculation passed")
    
    def test_outlier_clipping(self):
        """Test outlier clipping."""
        print("\n[TEST] Outlier Clipping...")
        
        handler = OutlierTreatment()
        data = TestDataValidator._create_minimal_dataset()
        
        # Add extreme outliers
        data.loc[0, 'Revenue_Size_USD'] = 999999999
        
        # Calculate bounds before treatment
        lower, upper = handler.calculate_iqr_bounds(data, 'Revenue_Size_USD')
        
        result = handler.treat_financial_outliers(data, fit=True)
        
        # Check that extreme value was clipped to upper bound
        assert result['Revenue_Size_USD'].max() <= upper, "Maximum value not clipped to upper bound"
        assert result['Revenue_Size_USD'].max() < 999999999, "Extreme value not clipped"
        
        # Check that stored bounds match
        stored_lower, stored_upper = handler.outlier_bounds['Revenue_Size_USD']
        assert abs(stored_upper - upper) < 0.01, "Stored bounds don't match calculated bounds"
        
        print("[PASS] Outlier clipping passed")


class TestFeatureEngineer:
    """Test suite for FeatureEngineer class."""
    
    def test_risk_index_creation(self):
        """Test Risk_Index feature creation."""
        print("\n[TEST] Risk Index Creation...")
        
        engineer = FeatureEngineer()
        data = TestDataValidator._create_minimal_dataset()
        
        result = engineer.create_risk_index(data)
        
        assert 'Risk_Index' in result.columns
        assert result['Risk_Index'].min() >= 0
        assert result['Risk_Index'].max() <= 1
        print("[PASS] Risk Index creation passed")
    
    def test_behavior_index_creation(self):
        """Test Behavior_Index feature creation."""
        print("\n[TEST] Behavior Index Creation...")
        
        engineer = FeatureEngineer()
        data = TestDataValidator._create_minimal_dataset()
        
        result = engineer.create_behavior_index(data)
        
        assert 'Behavior_Index' in result.columns
        assert result['Behavior_Index'].min() >= 0
        assert result['Behavior_Index'].max() <= 1
        print("[PASS] Behavior Index creation passed")
    
    def test_credibility_base_creation(self):
        """Test Credibility_Base feature creation."""
        print("\n[TEST] Credibility Base Creation...")
        
        engineer = FeatureEngineer()
        data = TestDataValidator._create_minimal_dataset()
        
        result = engineer.create_credibility_base(data)
        
        assert 'Credibility_Base' in result.columns
        assert result['Credibility_Base'].min() >= 0
        assert result['Credibility_Base'].max() <= 1
        print("[PASS] Credibility Base creation passed")
    
    def test_time_features_creation(self):
        """Test time-based feature extraction."""
        print("\n[TEST] Time Features Creation...")
        
        engineer = FeatureEngineer()
        data = TestDataValidator._create_minimal_dataset()
        
        result = engineer.create_time_features(data)
        
        assert 'Year' in result.columns
        assert 'Month' in result.columns
        assert 'Quarter' in result.columns
        assert result['Month'].min() >= 1
        assert result['Month'].max() <= 12
        assert result['Quarter'].min() >= 1
        assert result['Quarter'].max() <= 4
        print("[PASS] Time features creation passed")


class TestFeatureScaler:
    """Test suite for FeatureScaler class."""
    
    def test_scaler_fitting(self):
        """Test scaler fitting on data."""
        print("\n[TEST] Scaler Fitting...")
        
        scaler = FeatureScaler()
        data = TestDataValidator._create_minimal_dataset()
        
        scaler.fit_scalers(data)
        
        assert 'financial' in scaler.scalers
        assert 'scores' in scaler.scalers
        print("[PASS] Scaler fitting passed")
    
    def test_feature_scaling(self):
        """Test feature scaling transformation."""
        print("\n[TEST] Feature Scaling...")
        
        scaler = FeatureScaler()
        data = TestDataValidator._create_minimal_dataset()
        
        result = scaler.fit_transform(data, scale_scores=True)
        
        # Check scaled columns exist
        assert 'Revenue_Size_USD_scaled' in result.columns
        assert 'Avg_Order_Tons_scaled' in result.columns
        assert 'Team_Size_scaled' in result.columns
        
        # Check scaling properties (approximately mean=0, std=1)
        mean = result['Revenue_Size_USD_scaled'].mean()
        std = result['Revenue_Size_USD_scaled'].std()
        assert abs(mean) < 0.1  # Close to 0
        assert abs(std - 1) < 0.1  # Close to 1
        print("[PASS] Feature scaling passed")


class TestCategoricalEncoder:
    """Test suite for CategoricalEncoder class."""
    
    def test_encoder_fitting(self):
        """Test encoder fitting on data."""
        print("\n[TEST] Encoder Fitting...")
        
        encoder = CategoricalEncoder()
        data = TestDataValidator._create_minimal_dataset()
        
        encoder.fit_encoders(data)
        
        assert 'Country' in encoder.encoders
        assert 'Industry' in encoder.encoders
        print("[PASS] Encoder fitting passed")
    
    def test_categorical_encoding(self):
        """Test categorical feature encoding."""
        print("\n[TEST] Categorical Encoding...")
        
        encoder = CategoricalEncoder()
        data = TestDataValidator._create_minimal_dataset()
        
        result = encoder.fit_transform(data)
        
        # Check encoded columns exist
        assert 'Country_encoded' in result.columns
        assert 'Industry_encoded' in result.columns
        assert 'Certification_encoded' in result.columns
        assert 'Preferred_Channel_encoded' in result.columns
        
        # Check encoding is numeric
        assert pd.api.types.is_integer_dtype(result['Country_encoded'])
        print("[PASS] Categorical encoding passed")
    
    def test_unseen_categories(self):
        """Test handling of unseen categories."""
        print("\n[TEST] Unseen Categories Handling...")
        
        encoder = CategoricalEncoder()
        
        # Train on limited categories
        train_data = TestDataValidator._create_minimal_dataset()
        encoder.fit_encoders(train_data)
        
        # Test on new category
        test_data = train_data.copy()
        test_data.loc[0, 'Country'] = 'NewCountry'
        
        # Should not raise error
        result = encoder.transform(test_data)
        
        assert 'Country_encoded' in result.columns
        print("[PASS] Unseen categories handling passed")


class TestEXIMDataPipeline:
    """Test suite for main EXIMDataPipeline class."""
    
    def test_pipeline_fit(self):
        """Test pipeline fitting."""
        print("\n[TEST] Pipeline Fitting...")
        
        pipeline = EXIMDataPipeline()
        data = TestDataValidator._create_minimal_dataset()
        
        pipeline.fit(data)
        
        assert pipeline.is_fitted
        print("[PASS] Pipeline fitting passed")
    
    def test_pipeline_transform(self):
        """Test pipeline transformation."""
        print("\n[TEST] Pipeline Transform...")
        
        pipeline = EXIMDataPipeline()
        data = TestDataValidator._create_minimal_dataset()
        
        pipeline.fit(data)
        result = pipeline.transform(data)
        
        # Check all engineered features exist
        assert 'Risk_Index' in result.columns
        assert 'Behavior_Index' in result.columns
        assert 'Credibility_Base' in result.columns
        assert 'Year' in result.columns
        assert 'Month' in result.columns
        assert 'Quarter' in result.columns
        print("[PASS] Pipeline transform passed")
    
    def test_pipeline_fit_transform(self):
        """Test pipeline fit_transform."""
        print("\n[TEST] Pipeline Fit-Transform...")
        
        pipeline = EXIMDataPipeline()
        data = TestDataValidator._create_minimal_dataset()
        
        result = pipeline.fit_transform(data)
        
        assert pipeline.is_fitted
        assert len(result) > 0
        assert 'Risk_Index' in result.columns
        print("[PASS] Pipeline fit-transform passed")
    
    def test_pipeline_no_nulls(self):
        """Test that pipeline produces no null values."""
        print("\n[TEST] No Nulls in Output...")
        
        pipeline = EXIMDataPipeline()
        data = TestDataValidator._create_minimal_dataset()
        
        # Add nulls
        data.loc[0:3, 'Avg_Order_Tons'] = np.nan
        data.loc[0:2, 'Certification'] = np.nan
        
        result = pipeline.fit_transform(data)
        
        # Check no nulls remain
        null_count = result.isnull().sum().sum()
        assert null_count == 0, f"Found {null_count} null values in output"
        print("[PASS] No nulls in output passed")
    
    def test_pipeline_feature_count(self):
        """Test that all expected features are created."""
        print("\n[TEST] Feature Count...")
        
        pipeline = EXIMDataPipeline()
        data = TestDataValidator._create_minimal_dataset()
        
        result = pipeline.fit_transform(data)
        
        # Original + engineered + scaled + encoded
        expected_features = [
            'Risk_Index', 'Behavior_Index', 'Credibility_Base',
            'Year', 'Month', 'Quarter',
            'Revenue_Size_USD_scaled', 'Avg_Order_Tons_scaled', 'Team_Size_scaled',
            'Country_encoded', 'Industry_encoded', 'Certification_encoded', 
            'Preferred_Channel_encoded'
        ]
        
        for feat in expected_features:
            assert feat in result.columns, f"Missing feature: {feat}"
        
        print(f"[PASS] All {len(expected_features)} expected features present")
    
    def test_pipeline_consistency(self):
        """Test that pipeline produces consistent results."""
        print("\n[TEST] Pipeline Consistency...")
        
        data = TestDataValidator._create_minimal_dataset()
        
        # Run pipeline twice
        pipeline1 = EXIMDataPipeline()
        result1 = pipeline1.fit_transform(data)
        
        pipeline2 = EXIMDataPipeline()
        result2 = pipeline2.fit_transform(data)
        
        # Results should be identical
        assert result1.shape == result2.shape
        assert list(result1.columns) == list(result2.columns)
        print("[PASS] Pipeline consistency passed")


def run_all_tests():
    """Run all test suites."""
    print("=" * 70)
    print("RUNNING EXIM PIPELINE TEST SUITE")
    print("=" * 70)
    
    test_classes = [
        TestDataValidator(),
        TestMissingValueHandler(),
        TestOutlierTreatment(),
        TestFeatureEngineer(),
        TestFeatureScaler(),
        TestCategoricalEncoder(),
        TestEXIMDataPipeline(),
    ]
    
    total_tests = 0
    passed_tests = 0
    failed_tests = 0
    
    for test_class in test_classes:
        class_name = test_class.__class__.__name__
        print(f"\n{'=' * 70}")
        print(f"Testing: {class_name}")
        print('=' * 70)
        
        # Get all test methods
        test_methods = [method for method in dir(test_class) 
                       if method.startswith('test_')]
        
        for method_name in test_methods:
            total_tests += 1
            try:
                method = getattr(test_class, method_name)
                method()
                passed_tests += 1
            except AssertionError as e:
                failed_tests += 1
                print(f"[FAIL] FAILED: {method_name}")
                print(f"  Error: {e}")
            except Exception as e:
                failed_tests += 1
                print(f"[FAIL] ERROR: {method_name}")
                print(f"  Error: {e}")
    
    # Print summary
    print("\n" + "=" * 70)
    print("TEST SUMMARY")
    print("=" * 70)
    print(f"Total Tests: {total_tests}")
    print(f"Passed: {passed_tests} [PASS]")
    print(f"Failed: {failed_tests} [FAIL]")
    print(f"Success Rate: {(passed_tests/total_tests*100):.1f}%")
    
    if failed_tests == 0:
        print("\n[SUCCESS] ALL TESTS PASSED! [SUCCESS]")
        return 0
    else:
        print(f"\n[WARN] {failed_tests} TEST(S) FAILED")
        return 1


if __name__ == "__main__":
    exit_code = run_all_tests()
    sys.exit(exit_code)
