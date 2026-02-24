"""
EXPORTER-CENTRIC MATCHMAKING ENGINE

This module provides personalized buyer matching from the perspective
of a specific exporter, taking into account their unique profile,
preferences, capacity, and risk tolerance.

Author: Matchmaking Intelligence Team
Date: 2026-02-21
"""

import pandas as pd
import numpy as np
from typing import Dict, List, Optional, Tuple
import warnings
warnings.filterwarnings('ignore')


# =============================================================================
# EXPORTER PROFILE SCHEMA
# =============================================================================

class ExporterProfile:
    """
    Represents an exporter's business profile for personalized matchmaking.
    """
    def __init__(
        self,
        exporter_id: str,
        company_name: str,
        industry: str,
        country: str,
        export_capacity_tons: float,
        certifications: List[str],
        preferred_trade_regions: List[str],
        risk_tolerance_level: str = "medium"  # "low", "medium", "high"
    ):
        self.exporter_id = exporter_id
        self.company_name = company_name
        self.industry = industry
        self.country = country
        self.export_capacity_tons = export_capacity_tons
        self.certifications = set(certifications)
        self.preferred_trade_regions = set(preferred_trade_regions)
        self.risk_tolerance_level = risk_tolerance_level.lower()
        
        # Validate risk tolerance
        if self.risk_tolerance_level not in ['low', 'medium', 'high']:
            raise ValueError("risk_tolerance_level must be 'low', 'medium', or 'high'")
    
    def to_dict(self) -> Dict:
        """Convert to dictionary representation."""
        return {
            'exporter_id': self.exporter_id,
            'company_name': self.company_name,
            'industry': self.industry,
            'country': self.country,
            'export_capacity_tons': self.export_capacity_tons,
            'certifications': list(self.certifications),
            'preferred_trade_regions': list(self.preferred_trade_regions),
            'risk_tolerance_level': self.risk_tolerance_level
        }


# =============================================================================
# INDUSTRY RELATIONSHIP MAPPINGS (built dynamically at runtime)
# =============================================================================

# This will be populated from dataset at runtime by build_industry_relationships()
INDUSTRY_RELATIONSHIPS = {}


# =============================================================================
# INDUSTRY-ADAPTIVE CONFIGURATION
# =============================================================================

INDUSTRY_CONFIG = {
    "Electronics": {
        "weights": {
            "industry_match": 0.25,
            "geo_fit": 0.20,
            "size_fit": 0.15,
            "buyer_strength": 0.25,
            "certification_match": 0.15
        },
        "risk_penalty_multiplier": 1.2,
        "volatility_sensitivity": 1.3,
        "size_strictness": 1.0,
        "certification_importance": "high",
        "description": "High-tech industry with strict quality standards"
    },
    
    "Pharmaceuticals": {
        "weights": {
            "industry_match": 0.20,
            "geo_fit": 0.15,
            "size_fit": 0.10,
            "buyer_strength": 0.30,
            "certification_match": 0.25
        },
        "risk_penalty_multiplier": 1.5,
        "volatility_sensitivity": 1.4,
        "size_strictness": 0.8,
        "certification_importance": "critical",
        "description": "Heavily regulated industry requiring strict certifications"
    },
    
    "Medical Devices": {
        "weights": {
            "industry_match": 0.22,
            "geo_fit": 0.15,
            "size_fit": 0.12,
            "buyer_strength": 0.28,
            "certification_match": 0.23
        },
        "risk_penalty_multiplier": 1.4,
        "volatility_sensitivity": 1.3,
        "size_strictness": 0.85,
        "certification_importance": "critical",
        "description": "Medical equipment with stringent quality requirements"
    },
    
    "Auto Parts": {
        "weights": {
            "industry_match": 0.28,
            "geo_fit": 0.18,
            "size_fit": 0.20,
            "buyer_strength": 0.24,
            "certification_match": 0.10
        },
        "risk_penalty_multiplier": 1.1,
        "volatility_sensitivity": 1.2,
        "size_strictness": 1.1,
        "certification_importance": "medium",
        "description": "Automotive industry with moderate quality requirements"
    },
    
    "Machinery": {
        "weights": {
            "industry_match": 0.26,
            "geo_fit": 0.20,
            "size_fit": 0.22,
            "buyer_strength": 0.22,
            "certification_match": 0.10
        },
        "risk_penalty_multiplier": 1.0,
        "volatility_sensitivity": 1.1,
        "size_strictness": 1.2,
        "certification_importance": "medium",
        "description": "Heavy machinery with size and capacity focus"
    },
    
    "Engineering": {
        "weights": {
            "industry_match": 0.25,
            "geo_fit": 0.22,
            "size_fit": 0.18,
            "buyer_strength": 0.25,
            "certification_match": 0.10
        },
        "risk_penalty_multiplier": 1.0,
        "volatility_sensitivity": 1.0,
        "size_strictness": 1.0,
        "certification_importance": "medium",
        "description": "Engineering services with balanced priorities"
    },
    
    "Chemicals": {
        "weights": {
            "industry_match": 0.22,
            "geo_fit": 0.18,
            "size_fit": 0.15,
            "buyer_strength": 0.25,
            "certification_match": 0.20
        },
        "risk_penalty_multiplier": 1.3,
        "volatility_sensitivity": 1.25,
        "size_strictness": 0.9,
        "certification_importance": "high",
        "description": "Chemical industry with safety and environmental focus"
    },
    
    "IT Software": {
        "weights": {
            "industry_match": 0.30,
            "geo_fit": 0.25,
            "size_fit": 0.08,
            "buyer_strength": 0.30,
            "certification_match": 0.07
        },
        "risk_penalty_multiplier": 0.9,
        "volatility_sensitivity": 0.8,
        "size_strictness": 0.6,
        "certification_importance": "low",
        "description": "Software industry with low physical constraints"
    },
    
    "Textiles": {
        "weights": {
            "industry_match": 0.24,
            "geo_fit": 0.22,
            "size_fit": 0.20,
            "buyer_strength": 0.26,
            "certification_match": 0.08
        },
        "risk_penalty_multiplier": 1.0,
        "volatility_sensitivity": 1.15,
        "size_strictness": 0.95,
        "certification_importance": "low",
        "description": "Textile industry with moderate requirements"
    },
    
    "Solar": {
        "weights": {
            "industry_match": 0.26,
            "geo_fit": 0.18,
            "size_fit": 0.16,
            "buyer_strength": 0.24,
            "certification_match": 0.16
        },
        "risk_penalty_multiplier": 1.1,
        "volatility_sensitivity": 1.2,
        "size_strictness": 1.0,
        "certification_importance": "high",
        "description": "Renewable energy with quality and certification focus"
    }
}

# Default configuration for industries not in INDUSTRY_CONFIG
DEFAULT_CONFIG = {
    "weights": {
        "industry_match": 0.25,
        "geo_fit": 0.20,
        "size_fit": 0.18,
        "buyer_strength": 0.25,
        "certification_match": 0.12
    },
    "risk_penalty_multiplier": 1.0,
    "volatility_sensitivity": 1.0,
    "size_strictness": 1.0,
    "certification_importance": "medium",
    "description": "Default balanced configuration"
}


def get_industry_config(industry: str) -> Dict:
    """
    Get industry-specific configuration.
    
    Args:
        industry: Industry name
        
    Returns:
        Industry configuration dictionary with weights and parameters
    """
    return INDUSTRY_CONFIG.get(industry, DEFAULT_CONFIG)


def build_industry_relationships(df: pd.DataFrame) -> Dict[str, List[str]]:
    """
    Build industry relationship mappings dynamically from dataset.
    
    Industries that share buyers in the same country at similar order sizes
    are considered related. Uses co-occurrence analysis.
    """
    relationships = {}
    
    if 'Industry' not in df.columns:
        return relationships
    
    industries = df['Industry'].unique().tolist()
    
    # For each industry, find which other industries share the most
    # buyers in the same countries (co-occurrence proxy)
    for industry in industries:
        industry_countries = set(df[df['Industry'] == industry]['Country'].unique())
        related = []
        for other in industries:
            if other == industry:
                continue
            other_countries = set(df[df['Industry'] == other]['Country'].unique())
            overlap = len(industry_countries & other_countries) / max(len(industry_countries | other_countries), 1)
            if overlap > 0.5:
                related.append(other)
        relationships[industry] = related
    
    return relationships


# =============================================================================
# DYNAMIC EXPORTER GENERATION FROM DATASET (100% DATA-DRIVEN)
# =============================================================================

def generate_exporters_from_dataset(df: pd.DataFrame, top_n: int = 3) -> Dict[str, ExporterProfile]:
    """
    Generate exporter profiles 100% dynamically from the dataset.
    
    Every field is derived from df — zero hardcoded values.
    
    Derivation logic:
        Industry       -> df['Industry'].value_counts() top N
        Exporter ID    -> EXP_{industry[:3].upper()}_{rank}
        Company Name   -> "{Industry} Global Trade Company"
        Capacity       -> 75th percentile of Avg_Order_Tons within that industry
        Regions        -> Top 5 countries by buyer count within that industry
        Risk Tolerance -> Mean Risk_Index: <0.3=low, 0.3-0.6=medium, >0.6=high
        Certifications -> Top certifications from df['Certification'] for that industry
        Country        -> Most common country in dataset overall
    
    Args:
        df: Scored buyers dataset
        top_n: Number of exporter profiles to generate
    
    Returns:
        Dictionary of ExporterProfile objects keyed by exporter_id
    """
    global INDUSTRY_RELATIONSHIPS
    
    print("\n" + "="*80)
    print("GENERATING 100% DATA-DRIVEN EXPORTER PROFILES")
    print("="*80)
    
    # Validate required columns
    required_cols = ['Industry', 'Avg_Order_Tons', 'Country', 'Risk_Index']
    missing_cols = [col for col in required_cols if col not in df.columns]
    if missing_cols:
        print(f"ERROR: Missing required columns: {missing_cols}")
        print("Cannot generate exporters without these columns.")
        return {}
    
    # Build industry relationships dynamically
    INDUSTRY_RELATIONSHIPS = build_industry_relationships(df)
    print(f"\nBuilt industry relationships for {len(INDUSTRY_RELATIONSHIPS)} industries")
    
    # Determine most common exporter country from dataset
    exporter_country = df['Country'].value_counts().index[0]
    print(f"Derived exporter country: {exporter_country}")
    
    # Check if Certification column exists for cert derivation
    has_certifications = 'Certification' in df.columns
    if has_certifications:
        print("Certification column found - will derive certs from data")
    else:
        print("No Certification column - certifications will be empty")
    
    # Step 1: Get top N industries by buyer count
    industry_counts = df['Industry'].value_counts()
    top_industries = industry_counts.head(top_n).index.tolist()
    
    print(f"\nTop {top_n} industries by buyer frequency:")
    for i, industry in enumerate(top_industries, 1):
        count = industry_counts[industry]
        pct = count / len(df) * 100
        print(f"  {i}. {industry}: {count} buyers ({pct:.1f}%)")
    
    exporters = {}
    
    # Step 2: Generate one exporter per top industry
    for rank, industry in enumerate(top_industries, 1):
        industry_df = df[df['Industry'] == industry]
        
        if len(industry_df) == 0:
            continue
        
        # --- All fields derived from data ---
        
        # ID: from industry name + rank
        industry_code = industry.replace(' ', '')[:3].upper()
        exporter_id = f"EXP_{industry_code}_{rank}"
        
        # Company name: programmatic
        company_name = f"{industry} Global Trade Company"
        
        # Capacity: 75th percentile of order sizes in this industry
        capacity = round(float(industry_df['Avg_Order_Tons'].quantile(0.75)), 2)
        
        # Preferred regions: top 5 countries by buyer count in this industry
        regions = industry_df['Country'].value_counts().head(5).index.tolist()
        
        # Risk tolerance: derived from mean Risk_Index
        risk_mean = float(industry_df['Risk_Index'].mean())
        if risk_mean < 0.3:
            risk_level = 'low'
        elif risk_mean < 0.6:
            risk_level = 'medium'
        else:
            risk_level = 'high'
        
        # Certifications: derived from actual Certification column
        if has_certifications:
            certs = industry_df['Certification'].value_counts().head(3).index.tolist()
        else:
            certs = []
        
        # Create profile
        profile = ExporterProfile(
            exporter_id=exporter_id,
            company_name=company_name,
            industry=industry,
            country=exporter_country,
            export_capacity_tons=capacity,
            certifications=certs,
            preferred_trade_regions=regions,
            risk_tolerance_level=risk_level
        )
        
        exporters[exporter_id] = profile
        
        # Debug log
        print(f"\n  Selected Industry: {industry}")
        print(f"  Exporter ID: {exporter_id}")
        print(f"  Company: {company_name}")
        print(f"  Capacity (75th percentile): {capacity}")
        print(f"  Top Regions: {regions}")
        print(f"  Risk Mean: {risk_mean:.4f} -> {risk_level}")
        print(f"  Certifications: {certs}")
    
    print(f"\n{'='*80}")
    print(f"GENERATED {len(exporters)} DATA-DRIVEN EXPORTER PROFILES")
    print(f"{'='*80}\n")
    
    return exporters


def load_real_exporters_from_excel(
    excel_path: str,
    buyers_df: pd.DataFrame,
    top_n: int = 10,
    sheet_name: str = 'Exporter_LiveSignals_v5_Updated'
) -> Dict[str, ExporterProfile]:
    """
    Load REAL exporter profiles from the EXIM dataset Excel file.
    
    This function reads actual exporter company data from the Excel file
    and creates ExporterProfile objects with real company information.
    
    Args:
        excel_path: Path to EXIM_DatasetAlgo_Hackathon.xlsx
        buyers_df: Buyer dataset (used to derive preferred trade regions)
        top_n: Number of top exporters to load
        sheet_name: Name of the exporter sheet
    
    Returns:
        Dictionary of ExporterProfile objects keyed by exporter_id
    """
    global INDUSTRY_RELATIONSHIPS
    
    print("\n" + "="*80)
    print("LOADING REAL EXPORTER PROFILES FROM EXCEL")
    print(f"File: {excel_path}")
    print("="*80)
    
    try:
        # Load exporter data from Excel
        exporters_df = pd.read_excel(excel_path, sheet_name=sheet_name)
        print(f"\nLoaded {len(exporters_df)} exporter records from Excel")
        
        # Build industry relationships from buyer data
        INDUSTRY_RELATIONSHIPS = build_industry_relationships(buyers_df)
        print(f"Built industry relationships for {len(INDUSTRY_RELATIONSHIPS)} industries")
        
        # Group by exporter ID and take the most recent record for each
        # (In case there are multiple time-series records per exporter)
        exporters_df['Date'] = pd.to_datetime(exporters_df['Date'])
        exporters_df = exporters_df.sort_values('Date', ascending=False)
        exporters_df = exporters_df.groupby('Exporter_ID').first().reset_index()
        
        print(f"\nUnique exporters after deduplication: {len(exporters_df)}")
        
        # Score and rank exporters (higher intent + capacity = better)
        exporters_df['Score'] = (
            exporters_df['Intent_Score'] * 0.5 +
            exporters_df['Manufacturing_Capacity_Tons'].fillna(0) / exporters_df['Manufacturing_Capacity_Tons'].max() * 0.3 +
            exporters_df['Revenue_Size_USD'].fillna(0) / exporters_df['Revenue_Size_USD'].max() * 0.2
        )
        
        # Select top N exporters by score
        top_exporters_df = exporters_df.nlargest(top_n, 'Score')
        
        print(f"\nSelected top {len(top_exporters_df)} exporters by score")
        print(f"Industries: {top_exporters_df['Industry'].value_counts().to_dict()}")
        
        exporters = {}
        
        for idx, row in top_exporters_df.iterrows():
            exporter_id = str(row['Exporter_ID'])
            industry = row['Industry']
            
            # Generate company name from industry and state
            state = row['State']
            company_name = f"{state} {industry} Export Corporation"
            
            # Get capacity (handle NaN)
            capacity = float(row['Manufacturing_Capacity_Tons']) if pd.notna(row['Manufacturing_Capacity_Tons']) else 1000.0
            
            # Get certifications (single value, convert to list)
            cert = row['Certification']
            certifications = [cert] if pd.notna(cert) and cert != '' else []
            
            # Derive preferred trade regions from buyer data for this industry
            industry_buyers = buyers_df[buyers_df['Industry'] == industry]
            if len(industry_buyers) > 0:
                preferred_regions = industry_buyers['Country'].value_counts().head(5).index.tolist()
            else:
                # Fallback to overall top countries
                preferred_regions = buyers_df['Country'].value_counts().head(5).index.tolist()
            
            # Derive risk tolerance from risk scores
            war_risk = row['War_Risk'] if pd.notna(row['War_Risk']) else 0
            stock_risk = abs(row['StockMarket_Impact']) if pd.notna(row['StockMarket_Impact']) else 0
            calamity_risk = row['Natural_Calamity_Risk'] if pd.notna(row['Natural_Calamity_Risk']) else 0
            
            avg_risk = (war_risk + stock_risk + calamity_risk) / 3
            
            if avg_risk < 0.3:
                risk_level = 'low'
            elif avg_risk < 0.6:
                risk_level = 'medium'
            else:
                risk_level = 'high'
            
            # Create profile
            profile = ExporterProfile(
                exporter_id=exporter_id,
                company_name=company_name,
                industry=industry,
                country="India",  # All exporters are from India
                export_capacity_tons=capacity,
                certifications=certifications,
                preferred_trade_regions=preferred_regions,
                risk_tolerance_level=risk_level
            )
            
            exporters[exporter_id] = profile
            
            print(f"\n  Loaded: {exporter_id}")
            print(f"  Company: {company_name}")
            print(f"  Industry: {industry}")
            print(f"  Capacity: {capacity:.2f} tons")
            print(f"  Certifications: {certifications}")
            print(f"  Preferred Regions: {preferred_regions}")
            print(f"  Risk Level: {risk_level}")
        
        print(f"\n{'='*80}")
        print(f"LOADED {len(exporters)} REAL EXPORTER PROFILES")
        print(f"{'='*80}\n")
        
        return exporters
        
    except Exception as e:
        print(f"\nERROR loading exporters from Excel: {e}")
        print("Falling back to dynamic generation from buyer dataset")
        # Fallback to generating from buyer data
        return generate_exporters_from_dataset(buyers_df, top_n=top_n)



# =============================================================================
# CORE MATCHMAKING FUNCTIONS
# =============================================================================

def compute_industry_compatibility(
    buyer_industry: str,
    exporter_industry: str
) -> float:
    """
    Compute industry compatibility score.
    
    Returns:
        1.0 - Exact match
        0.7 - Related industry
        0.0 - Unrelated
    """
    if buyer_industry == exporter_industry:
        return 1.0
    
    # Check if related
    related_industries = INDUSTRY_RELATIONSHIPS.get(exporter_industry, [])
    if buyer_industry in related_industries:
        return 0.7
    
    return 0.0


def compute_geographic_fit(
    buyer_country: str,
    exporter_preferred_regions: set
) -> float:
    """
    Compute geographic fit score.
    
    Returns:
        1.0 - In preferred trade regions
        0.5 - Neutral/other regions
        0.0 - Not applicable (can be used for blocked regions if needed)
    """
    if buyer_country in exporter_preferred_regions:
        return 1.0
    
    # All other regions are neutral
    return 0.5


def compute_capacity_compatibility(
    buyer_avg_order_tons: float,
    exporter_capacity_tons: float,
    size_strictness: float = 1.0
) -> float:
    """
    Compute size/capacity compatibility score with industry-specific strictness.
    
    Measures how well buyer's order size matches exporter's capacity.
    Perfect match is when buyer orders are close to exporter's capacity.
    
    Args:
        buyer_avg_order_tons: Buyer's average order size
        exporter_capacity_tons: Exporter's production capacity
        size_strictness: Industry-specific strictness multiplier (default 1.0)
                        Higher = more strict size matching
                        Lower = more flexible size matching
    
    Formula:
        gap = abs(exporter_capacity - buyer_order)
        adjusted_compatibility = 1 - (gap / exporter_capacity) * size_strictness
        
    Clipped to [0, 1]
    
    Special Cases:
        - If buyer order is 0: Return neutral score of 0.6 (flexible/negotiable buyer)
        - If exporter capacity is 0: Return 0.0
    """
    # Handle edge cases
    if exporter_capacity_tons == 0:
        return 0.0
    
    # If buyer order tons is 0 or very small (< 0.1), treat as flexible/negotiable
    # Give them a decent neutral score rather than penalizing completely
    if buyer_avg_order_tons < 0.1:
        return 0.6  # Neutral-positive score for flexible buyers
    
    gap = abs(exporter_capacity_tons - buyer_avg_order_tons)
    
    # Apply size strictness: higher strictness = steeper penalty for size mismatch
    adjusted_compatibility = 1.0 - ((gap / exporter_capacity_tons) * size_strictness)
    
    # Clip to [0, 1]
    return max(0.0, min(1.0, adjusted_compatibility))


def compute_buyer_strength_score(
    intent_block: float,
    credibility_score: float,
    trend_index: float
) -> float:
    """
    Compute overall buyer strength score.
    
    Combines:
        - Intent_Block (40%) - Buying intent + momentum
        - Credibility (35%) - Payment history + reliability
        - Trend_Index (25%) - Growth trend
        
    Returns:
        Score between 0 and 1
    """
    strength = (
        0.40 * intent_block +
        0.35 * credibility_score +
        0.25 * trend_index
    )
    
    return round(strength, 4)


def compute_certification_compatibility(
    buyer_certification: str,
    exporter_certifications: set,
    importance_level: str = "medium"
) -> float:
    """
    Compute certification compatibility score.
    
    Args:
        buyer_certification: Buyer's certification (e.g., 'ISO9001')
        exporter_certifications: Set of exporter's certifications
        importance_level: 'low', 'medium', 'high', 'critical'
        
    Returns:
        Score between 0 and 1
    """
    # Check if buyer has matching certification
    has_match = buyer_certification in exporter_certifications
    
    # Importance-based scoring
    if importance_level == "critical":
        # Critical industries: match=1.0, no match=0.3 (heavy penalty)
        return 1.0 if has_match else 0.3
    elif importance_level == "high":
        # High importance: match=1.0, no match=0.5 (moderate penalty)
        return 1.0 if has_match else 0.5
    elif importance_level == "medium":
        # Medium importance: match=1.0, no match=0.7 (light penalty)
        return 1.0 if has_match else 0.7
    else:  # low
        # Low importance: match=1.0, no match=0.85 (minimal penalty)
        return 1.0 if has_match else 0.85


def compute_risk_adjustment(
    buyer_risk_index: float,
    exporter_risk_tolerance: str,
    industry_risk_multiplier: float = 1.0
) -> float:
    """
    Compute risk adjustment multiplier with industry-specific sensitivity.
    
    Args:
        buyer_risk_index: Buyer's risk score (higher = riskier, 0-1)
        exporter_risk_tolerance: 'low', 'medium', 'high'
        industry_risk_multiplier: Industry-specific risk sensitivity (default 1.0)
                                 Higher = more risk-averse industry
        
    Returns:
        Multiplier between 0.3 and 1.0
    """
    # Invert risk index to get risk quality (higher = safer)
    risk_quality = 1.0 - buyer_risk_index
    
    # Base risk adjustment by tolerance level
    if exporter_risk_tolerance == 'low':
        # Heavy penalty for risky buyers
        base_multiplier = 0.4 + (0.6 * risk_quality)
    elif exporter_risk_tolerance == 'high':
        # Light penalty for risky buyers
        base_multiplier = 0.7 + (0.3 * risk_quality)
    else:  # medium
        # Moderate penalty
        base_multiplier = 0.5 + (0.5 * risk_quality)
    
    # Apply industry-specific risk sensitivity
    # Higher multiplier = more conservative
    adjusted_penalty = (1.0 - base_multiplier) * industry_risk_multiplier
    final_multiplier = 1.0 - adjusted_penalty
    
    # Ensure minimum threshold (don't go below 0.3)
    final_multiplier = max(0.3, min(1.0, final_multiplier))
    
    return round(final_multiplier, 4)


def compute_volatility_adjustment(
    buyer_currency_fluctuation: float,
    industry_volatility_sensitivity: float = 1.0
) -> float:
    """
    Compute volatility adjustment based on currency instability.
    
    Args:
        buyer_currency_fluctuation: Currency volatility (0-1, higher = more volatile)
        industry_volatility_sensitivity: Industry-specific sensitivity (default 1.0)
                                        Higher = more sensitive to volatility
        
    Returns:
        Multiplier between 0.5 and 1.0
    """
    instability = abs(buyer_currency_fluctuation)
    
    # Apply industry-specific sensitivity
    penalty = (0.3 * instability) * industry_volatility_sensitivity
    
    adjustment = 1.0 - penalty
    
    # Floor at 0.5, ceiling at 1.0
    return round(max(0.5, min(1.0, adjustment)), 4)


# =============================================================================
# MAIN MATCHMAKING ENGINE
# =============================================================================

def generate_exporter_matches(
    exporter_id: str,
    buyers_df: pd.DataFrame,
    top_n: int = 50,
    exporter_profiles: Dict[str, ExporterProfile] = None
) -> pd.DataFrame:
    """
    Generate personalized buyer matches for a specific exporter using INDUSTRY-ADAPTIVE scoring.
    
    Each industry has unique weights and parameters that affect how buyers are scored.
    The same buyer will score differently depending on the exporter's industry.
    
    Args:
        exporter_id: ID of the exporter
        buyers_df: DataFrame with scored buyers
        top_n: Number of top matches to return
        exporter_profiles: Dictionary of exporter profiles (required)
        
    Returns:
        DataFrame with ranked matches and industry-adaptive compatibility scores
    """
    
    print("\n" + "="*80)
    print("INDUSTRY-ADAPTIVE MATCHMAKING ENGINE")
    print("="*80)
    
    # Load exporter profile
    if exporter_profiles is None:
        raise ValueError("exporter_profiles must be provided. Generate them with generate_exporters_from_dataset(df).")
    
    if exporter_id not in exporter_profiles:
        raise ValueError(f"Exporter ID '{exporter_id}' not found in profiles")
    
    exporter = exporter_profiles[exporter_id]
    
    # =========================================================================
    # LOAD INDUSTRY-SPECIFIC CONFIGURATION
    # =========================================================================
    
    industry_config = get_industry_config(exporter.industry)
    
    print(f"\nExporter Profile:")
    print(f"  ID: {exporter.exporter_id}")
    print(f"  Company: {exporter.company_name}")
    print(f"  Industry: {exporter.industry}")
    print(f"  Country: {exporter.country}")
    print(f"  Capacity: {exporter.export_capacity_tons} tons")
    print(f"  Risk Tolerance: {exporter.risk_tolerance_level}")
    print(f"  Preferred Regions: {', '.join(exporter.preferred_trade_regions)}")
    print(f"  Certifications: {', '.join(exporter.certifications)}")
    
    print(f"\n{'='*80}")
    print(f"INDUSTRY-ADAPTIVE CONFIGURATION: {exporter.industry}")
    print(f"{'='*80}")
    print(f"Weights:")
    print(f"  Industry Match:       {industry_config['weights']['industry_match']:.2f}")
    print(f"  Geographic Fit:       {industry_config['weights']['geo_fit']:.2f}")
    print(f"  Size Compatibility:   {industry_config['weights']['size_fit']:.2f}")
    print(f"  Buyer Strength:       {industry_config['weights']['buyer_strength']:.2f}")
    print(f"  Certification Match:  {industry_config['weights']['certification_match']:.2f}")
    print(f"\nIndustry Parameters:")
    print(f"  Risk Penalty Multiplier:    {industry_config['risk_penalty_multiplier']}")
    print(f"  Volatility Sensitivity:     {industry_config['volatility_sensitivity']}")
    print(f"  Size Strictness:            {industry_config['size_strictness']}")
    print(f"  Certification Importance:   {industry_config['certification_importance']}")
    print(f"{'='*80}")
    
    print(f"\nAnalyzing {len(buyers_df)} potential buyers with {exporter.industry}-specific scoring...")
    
    # Create output DataFrame
    results = buyers_df.copy()
    
    # =========================================================================
    # COMPUTE COMPATIBILITY METRICS (INDUSTRY-ADAPTIVE)
    # =========================================================================
    
    print("\nComputing industry-adaptive compatibility metrics...")
    
    # 1. Industry Compatibility
    results['industry_compatibility'] = results['Industry'].apply(
        lambda x: compute_industry_compatibility(x, exporter.industry)
    )
    
    # 2. Geographic Fit
    results['geographic_fit'] = results['Country'].apply(
        lambda x: compute_geographic_fit(x, exporter.preferred_trade_regions)
    )
    
    # 3. Capacity Compatibility (with industry-specific size strictness)
    results['capacity_compatibility'] = results['Avg_Order_Tons'].apply(
        lambda x: compute_capacity_compatibility(
            x, 
            exporter.export_capacity_tons,
            size_strictness=industry_config['size_strictness']
        )
    )
    
    # 4. Buyer Strength Score (fixed formula, not industry-specific)
    results['buyer_strength_score'] = results.apply(
        lambda row: compute_buyer_strength_score(
            row['Intent_Block'],
            row['Credibility_Score'],
            row['Trend_Index']
        ),
        axis=1
    )
    
    # 5. Certification Compatibility (with industry-specific importance)
    results['certification_compatibility'] = results['Certification'].apply(
        lambda cert: compute_certification_compatibility(
            cert,
            exporter.certifications,
            importance_level=industry_config['certification_importance']
        )
    )
    
    # 6. Risk Adjustment (with industry-specific risk multiplier)
    results['risk_adjustment'] = results['Risk_Index'].apply(
        lambda x: compute_risk_adjustment(
            x, 
            exporter.risk_tolerance_level,
            industry_risk_multiplier=industry_config['risk_penalty_multiplier']
        )
    )
    
    # 7. Volatility Adjustment (with industry-specific volatility sensitivity)
    results['volatility_adjustment'] = results['Currency_Fluctuation'].apply(
        lambda x: compute_volatility_adjustment(
            x,
            industry_volatility_sensitivity=industry_config['volatility_sensitivity']
        )
    )
    
    # =========================================================================
    # COMPUTE FINAL MATCH SCORE (INDUSTRY-ADAPTIVE WEIGHTED FORMULA)
    # =========================================================================
    
    print("Computing final match scores with industry-adaptive weights...")
    
    # Extract dynamic weights from industry config
    w_industry = industry_config['weights']['industry_match']
    w_geo = industry_config['weights']['geo_fit']
    w_size = industry_config['weights']['size_fit']
    w_strength = industry_config['weights']['buyer_strength']
    w_cert = industry_config['weights']['certification_match']
    
    # Industry-adaptive formula
    results['match_score'] = (
        results['risk_adjustment'] * 
        results['volatility_adjustment'] * (
            w_industry * results['industry_compatibility'] +
            w_geo * results['geographic_fit'] +
            w_size * results['capacity_compatibility'] +
            w_strength * results['buyer_strength_score'] +
            w_cert * results['certification_compatibility']
        )
    )
    
    # Round for readability
    results['match_score'] = results['match_score'].round(4)
    
    # =========================================================================
    # RANK AND FILTER
    # =========================================================================
    
    # Sort by match score descending
    results = results.sort_values('match_score', ascending=False)
    
    # Select top N
    top_matches = results.head(top_n).copy()
    
    # Calculate match percentage for display
    top_matches['match_percentage'] = (top_matches['match_score'] * 100).round(1)
    
    # =========================================================================
    # SUMMARY STATISTICS
    # =========================================================================
    
    print("\n" + "-"*80)
    print("MATCHMAKING RESULTS")
    print("-"*80)
    print(f"Total buyers analyzed: {len(results)}")
    print(f"Top matches returned: {len(top_matches)}")
    print(f"\nMatch score distribution (top {top_n}):")
    print(f"  Mean: {top_matches['match_score'].mean():.3f}")
    print(f"  Max: {top_matches['match_score'].max():.3f}")
    print(f"  Min: {top_matches['match_score'].min():.3f}")
    
    print(f"\nIndustry compatibility:")
    print(f"  Exact matches: {(top_matches['industry_compatibility'] == 1.0).sum()}")
    print(f"  Related industries: {(top_matches['industry_compatibility'] == 0.7).sum()}")
    print(f"  Other: {(top_matches['industry_compatibility'] == 0.0).sum()}")
    
    print(f"\nGeographic distribution:")
    print(f"  Preferred regions: {(top_matches['geographic_fit'] == 1.0).sum()}")
    print(f"  Other regions: {(top_matches['geographic_fit'] == 0.5).sum()}")
    
    print(f"\nCertification compatibility:")
    print(f"  Mean: {top_matches['certification_compatibility'].mean():.3f}")
    print(f"  Perfect matches: {(top_matches['certification_compatibility'] == 1.0).sum()}")
    
    print(f"\nRisk & Volatility Adjustments:")
    print(f"  Risk adjustment mean: {top_matches['risk_adjustment'].mean():.3f}")
    print(f"  Volatility adjustment mean: {top_matches['volatility_adjustment'].mean():.3f}")
    
    # Debug: Show sample scoring breakdown for top 3 buyers
    print(f"\n{'='*80}")
    print(f"SAMPLE SCORING BREAKDOWN (Top 3 Buyers)")
    print(f"{'='*80}")
    for idx, (i, row) in enumerate(top_matches.head(3).iterrows(), 1):
        print(f"\n#{idx}: {row['Buyer_ID']} - {row['Country']} - {row['Industry']}")
        print(f"  Match Score: {row['match_score']:.4f} ({row['match_percentage']:.1f}%)")
        print(f"  Components:")
        print(f"    Industry:       {row['industry_compatibility']:.3f} × {w_industry:.2f} = {row['industry_compatibility']*w_industry:.4f}")
        print(f"    Geography:      {row['geographic_fit']:.3f} × {w_geo:.2f} = {row['geographic_fit']*w_geo:.4f}")
        print(f"    Size:           {row['capacity_compatibility']:.3f} × {w_size:.2f} = {row['capacity_compatibility']*w_size:.4f}")
        print(f"    Strength:       {row['buyer_strength_score']:.3f} × {w_strength:.2f} = {row['buyer_strength_score']*w_strength:.4f}")
        print(f"    Certification:  {row['certification_compatibility']:.3f} × {w_cert:.2f} = {row['certification_compatibility']*w_cert:.4f}")
        print(f"  Adjustments:")
        print(f"    Risk:           {row['risk_adjustment']:.4f}")
        print(f"    Volatility:     {row['volatility_adjustment']:.4f}")
    
    print("\n" + "="*80)
    
    # Select output columns
    output_columns = [
        'Buyer_ID',
        'Country',
        'Industry',
        'Avg_Order_Tons',
        'match_score',
        'match_percentage',
        'industry_compatibility',
        'geographic_fit',
        'capacity_compatibility',
        'buyer_strength_score',
        'certification_compatibility',
        'risk_adjustment',
        'volatility_adjustment',
        'Intent_Block',
        'Credibility_Score',
        'Trend_Index',
        'Risk_Index',
        'Currency_Fluctuation',
        'Certification',
        'Final_Score'
    ]
    
    # Filter to only columns that exist
    output_columns = [col for col in output_columns if col in top_matches.columns]
    
    return top_matches[output_columns]


# =============================================================================
# EXPLANATION GENERATOR
# =============================================================================

def explain_match(
    buyer_row: pd.Series,
    exporter: ExporterProfile
) -> Dict:
    """
    Generate human-readable explanation for why a buyer matched with an exporter.
    
    Args:
        buyer_row: Single row from matches DataFrame
        exporter: ExporterProfile object
        
    Returns:
        Dictionary with explanation components
    """
    
    explanation = {
        'buyer_id': buyer_row['Buyer_ID'],
        'match_score': float(buyer_row['match_score']),
        'match_percentage': float(buyer_row['match_percentage']),
        'strengths': [],
        'considerations': [],
        'summary': ''
    }
    
    # Industry compatibility
    if buyer_row['industry_compatibility'] == 1.0:
        explanation['strengths'].append(
            f"Perfect industry match: Both in {buyer_row['Industry']}"
        )
    elif buyer_row['industry_compatibility'] == 0.7:
        explanation['strengths'].append(
            f"Related industry: {buyer_row['Industry']} aligns with {exporter.industry}"
        )
    else:
        explanation['considerations'].append(
            f"Different industry: {buyer_row['Industry']} vs {exporter.industry}"
        )
    
    # Geographic fit
    if buyer_row['geographic_fit'] == 1.0:
        explanation['strengths'].append(
            f"{buyer_row['Country']} is in your preferred trade regions"
        )
    else:
        explanation['considerations'].append(
            f"{buyer_row['Country']} is outside preferred regions"
        )
    
    # Capacity compatibility
    capacity_score = buyer_row['capacity_compatibility']
    if capacity_score >= 0.8:
        explanation['strengths'].append(
            f"Excellent capacity fit: Buyer orders ~{buyer_row['Avg_Order_Tons']:.0f} tons (you: {exporter.export_capacity_tons:.0f})"
        )
    elif capacity_score >= 0.5:
        explanation['strengths'].append(
            f"Good capacity fit: Buyer orders {buyer_row['Avg_Order_Tons']:.0f} tons"
        )
    else:
        explanation['considerations'].append(
            f"Capacity mismatch: Buyer needs {buyer_row['Avg_Order_Tons']:.0f} tons vs your {exporter.export_capacity_tons:.0f}"
        )
    
    # Buyer strength
    strength = buyer_row['buyer_strength_score']
    if strength >= 0.8:
        explanation['strengths'].append(
            f"High-quality buyer with strong intent ({strength*100:.0f}%)"
        )
    elif strength >= 0.6:
        explanation['strengths'].append(
            f"Solid buyer profile ({strength*100:.0f}% strength)"
        )
    
    # Risk adjustment
    risk_adj = buyer_row['risk_adjustment']
    if risk_adj < 0.7 and exporter.risk_tolerance_level == 'low':
        explanation['considerations'].append(
            f"Risk concerns for your low-risk tolerance (risk adjustment: {risk_adj:.2f})"
        )
    
    # Generate summary
    match_level = "Excellent" if buyer_row['match_score'] >= 0.8 else \
                  "Strong" if buyer_row['match_score'] >= 0.6 else \
                  "Moderate" if buyer_row['match_score'] >= 0.4 else "Potential"
    
    explanation['summary'] = (
        f"{match_level} match ({buyer_row['match_percentage']:.1f}%) - "
        f"{buyer_row['Country']} buyer in {buyer_row['Industry']}"
    )
    
    return explanation


# =============================================================================
# UTILITY FUNCTIONS
# =============================================================================

def save_exporter_profile(exporter: ExporterProfile, filepath: str = 'exporter_profiles.json'):
    """Save exporter profile to JSON file."""
    import json
    profiles = {}
    
    # Load existing profiles
    try:
        with open(filepath, 'r') as f:
            profiles = json.load(f)
    except FileNotFoundError:
        pass
    
    # Add/update profile
    profiles[exporter.exporter_id] = exporter.to_dict()
    
    # Save
    with open(filepath, 'w') as f:
        json.dump(profiles, f, indent=2)
    
    print(f"Exporter profile saved to {filepath}")


def load_exporter_profiles(filepath: str = 'exporter_profiles.json') -> Dict[str, ExporterProfile]:
    """Load exporter profiles from JSON file."""
    import json
    
    try:
        with open(filepath, 'r') as f:
            profiles_dict = json.load(f)
        
        profiles = {}
        for exp_id, data in profiles_dict.items():
            profiles[exp_id] = ExporterProfile(
                exporter_id=data['exporter_id'],
                company_name=data['company_name'],
                industry=data['industry'],
                country=data['country'],
                export_capacity_tons=data['export_capacity_tons'],
                certifications=data['certifications'],
                preferred_trade_regions=data['preferred_trade_regions'],
                risk_tolerance_level=data['risk_tolerance_level']
            )
        
        print(f"Loaded {len(profiles)} exporter profiles from {filepath}")
        return profiles
        
    except FileNotFoundError:
        print(f"No profile file found at {filepath}. No profiles loaded.")
        return {}


# =============================================================================
# TESTING / DEMO
# =============================================================================

if __name__ == '__main__':
    print("EXPORTER-CENTRIC MATCHMAKING ENGINE - DEMO")
    print("="*80)
    
    # Load sample buyer dataset
    import os
    if os.path.exists('buyers_scored.csv'):
        buyers_df = pd.read_csv('buyers_scored.csv')
        print(f"\nLoaded {len(buyers_df)} buyers from database")
        
        # Generate exporters dynamically from dataset
        exporters = generate_exporters_from_dataset(buyers_df, top_n=3)
        
        if not exporters:
            print("No exporters generated. Check dataset columns.")
        else:
            # Test with first generated exporter
            exporter_id = list(exporters.keys())[0]
            exporter = exporters[exporter_id]
            
            matches = generate_exporter_matches(
                exporter_id=exporter_id,
                buyers_df=buyers_df,
                top_n=10,
                exporter_profiles=exporters
            )
            
            print(f"\n\nTOP 10 MATCHES FOR {exporter.company_name}")
            print("-"*80)
            print(matches[[
                'Buyer_ID', 'Country', 'Industry', 'match_percentage',
                'industry_compatibility', 'geographic_fit', 'capacity_compatibility'
            ]].to_string(index=False))
            
            # Show detailed explanation for top match
            print("\n\nDETAILED EXPLANATION FOR TOP MATCH:")
            print("-"*80)
            top_buyer = matches.iloc[0]
            explanation = explain_match(top_buyer, exporter)
            
            print(f"\n{explanation['summary']}\n")
            print("Strengths:")
            for s in explanation['strengths']:
                print(f"  + {s}")
            if explanation['considerations']:
                print("\nConsiderations:")
                for c in explanation['considerations']:
                    print(f"  - {c}")
    else:
        print("\nNo buyers_scored.csv found. Run scoring_engine.py first.")
