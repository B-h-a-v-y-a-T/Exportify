"""
Load Real Global News Signals from EXIM Dataset

This module loads actual global news events from the Excel file's 
Global_News_LiveSignals_Updated sheet and aggregates them into 
the signal format expected by the hybrid news integration system.
"""

import pandas as pd
import numpy as np
from datetime import datetime, timedelta
from typing import Dict, Optional
import warnings
warnings.filterwarnings('ignore')


def load_global_news_signals(
    excel_path: str = None,
    sheet_name: str = 'Global_News_LiveSignals_Updated',
    days_lookback: int = 180
) -> Dict:
    """
    Load and aggregate real global news signals from the EXIM dataset.
    
    Args:
        excel_path: Path to the EXIM Excel file (auto-detected if None)
        sheet_name: Name of the global news sheet
        days_lookback: Number of days to look back from latest date
    
    Returns:
        Dictionary in the format expected by HybridNewsIntegration:
        {
            "country_risk": {"USA": 0.3, "China": 0.5, ...},
            "industry_volatility": {"Electronics": 0.4, ...},
            "currency_shock": 0.15,
            "supply_chain_stress": 0.25
        }
    """
    # Auto-detect Excel file path if not provided
    if excel_path is None:
        import os
        possible_paths = [
            'EXIM_DatasetAlgo_Hackathon.xlsx',  # Current directory
            r'C:\Users\Kushal\Downloads\EXIM_DatasetAlgo_Hackathon.xlsx',
            r'C:\Users\bhavy\Downloads\EXIM_DatasetAlgo_Hackathon.xlsx'  # Original path
        ]
        for path in possible_paths:
            if os.path.exists(path):
                excel_path = path
                break
        
        if excel_path is None:
            raise FileNotFoundError("Could not find EXIM_DatasetAlgo_Hackathon.xlsx in any expected location")
    
    print("\n" + "="*80)
    print("LOADING REAL GLOBAL NEWS SIGNALS")
    print("="*80)
    
    try:
        # Load data
        df = pd.read_excel(excel_path, sheet_name=sheet_name)
        print(f"✅ Loaded {len(df)} global news records")
        
        # Parse dates
        df['Date'] = pd.to_datetime(df['Date'])
        
        # Filter to recent data
        latest_date = df['Date'].max()
        cutoff_date = latest_date - timedelta(days=days_lookback)
        df_recent = df[df['Date'] >= cutoff_date].copy()
        
        print(f"📅 Using data from {cutoff_date.strftime('%Y-%m-%d')} to {latest_date.strftime('%Y-%m-%d')}")
        print(f"   {len(df_recent)} recent events ({len(df_recent)/len(df)*100:.1f}% of total)")
        
        # Map impact levels to numeric weights
        impact_weights = {
            'High': 0.7,
            'Medium': 0.4,
            'Low': 0.1
        }
        df_recent['Impact_Weight'] = df_recent['Impact_Level'].map(impact_weights).fillna(0.4)
        
        # =============================================================================
        # 1. COUNTRY RISK (from Region + event severity)
        # =============================================================================
        
        # Map regions to countries
        region_to_countries = {
            'Asia': ['China', 'Japan', 'Singapore', 'India'],
            'Europe': ['Germany', 'UK', 'France', 'Netherlands', 'Italy'],
            'North America': ['USA', 'Canada', 'Mexico'],
            'Middle East': ['UAE', 'Saudi Arabia'],
            'Global': []  # Global events affect all countries uniformly
        }
        
        country_risk = {}
        
        # Calculate risk by region
        for region, countries in region_to_countries.items():
            if region == 'Global':
                continue
                
            region_events = df_recent[df_recent['Region'] == region]
            
            if len(region_events) > 0:
                # Calculate average risk based on:
                # - War flags (highest weight)
                # - Natural calamities
                # - Stock shocks
                # - Weighted by impact level
                
                war_risk = (region_events['War_Flag'].sum() / len(region_events)) * 0.8
                calamity_risk = (region_events['Natural_Calamity_Flag'].sum() / len(region_events)) * 0.5
                stock_risk = abs(region_events['StockMarket_Shock'].mean()) * 0.3
                avg_impact = region_events['Impact_Weight'].mean()
                
                region_risk = (war_risk + calamity_risk + stock_risk) * avg_impact
                
                # Assign to all countries in region
                for country in countries:
                    country_risk[country] = np.clip(region_risk, 0.0, 1.0)
        
        # Add global events uniformly
        global_events = df_recent[df_recent['Region'] == 'Global']
        if len(global_events) > 0:
            global_risk = (
                (global_events['War_Flag'].sum() / len(global_events)) * 0.5 +
                (global_events['Natural_Calamity_Flag'].sum() / len(global_events)) * 0.3 +
                abs(global_events['StockMarket_Shock'].mean()) * 0.2
            ) * global_events['Impact_Weight'].mean()
            
            # Add to all countries
            for country in country_risk.keys():
                country_risk[country] = np.clip(country_risk[country] + global_risk * 0.5, 0.0, 1.0)
        
        print(f"\n📍 Country Risk Signals: {len(country_risk)} countries")
        if country_risk:
            top_risk = sorted(country_risk.items(), key=lambda x: x[1], reverse=True)[:3]
            print(f"   Top 3 risk countries: {', '.join([f'{c}: {r:.3f}' for c, r in top_risk])}")
        
        # =============================================================================
        # 2. INDUSTRY VOLATILITY (from Affected_Industry + event types)
        # =============================================================================
        
        industry_volatility = {}
        
        industries = df_recent['Affected_Industry'].unique()
        
        for industry in industries:
            industry_events = df_recent[df_recent['Affected_Industry'] == industry]
            
            if len(industry_events) > 0:
                # Calculate volatility from:
                # - Tariff changes (high impact on trade)
                # - Stock shocks
                # - Supply chain events
                
                tariff_vol = abs(industry_events['Tariff_Change'].mean()) * 0.6
                stock_vol = abs(industry_events['StockMarket_Shock'].mean()) * 0.3
                
                supply_chain_events = industry_events[industry_events['Event_Type'].str.contains('Supply Chain', case=False, na=False)]
                supply_vol = (len(supply_chain_events) / len(industry_events)) * 0.5
                
                avg_impact = industry_events['Impact_Weight'].mean()
                
                industry_vol = (tariff_vol + stock_vol + supply_vol) * avg_impact
                industry_volatility[industry] = np.clip(industry_vol, 0.0, 1.0)
        
        print(f"\n🏭 Industry Volatility Signals: {len(industry_volatility)} industries")
        if industry_volatility:
            top_vol = sorted(industry_volatility.items(), key=lambda x: x[1], reverse=True)[:3]
            print(f"   Top 3 volatile: {', '.join([f'{i}: {v:.3f}' for i, v in top_vol])}")
        
        # =============================================================================
        # 3. CURRENCY SHOCK (global average)
        # =============================================================================
        
        currency_shock = float(abs(df_recent['Currency_Shift'].mean()))
        currency_shock = np.clip(currency_shock * 0.5, 0.0, 1.0)  # Scale down for calibration
        
        print(f"\n💱 Currency Shock: {currency_shock:.3f}")
        
        # =============================================================================
        # 4. SUPPLY CHAIN STRESS (from supply chain event frequency)
        # =============================================================================
        
        supply_chain_events = df_recent[df_recent['Event_Type'].str.contains('Supply Chain', case=False, na=False)]
        supply_chain_stress = (len(supply_chain_events) / len(df_recent)) * 1.5  # Amplify for visibility
        supply_chain_stress = np.clip(supply_chain_stress, 0.0, 1.0)
        
        print(f"⛓️  Supply Chain Stress: {supply_chain_stress:.3f} ({len(supply_chain_events)} events)")
        
        # =============================================================================
        # Compile final signals
        # =============================================================================
        
        signals = {
            "country_risk": country_risk,
            "industry_volatility": industry_volatility,
            "currency_shock": currency_shock,
            "supply_chain_stress": supply_chain_stress,
            "source": "EXIM_Global_News_Dataset",
            "date_range": f"{cutoff_date.strftime('%Y-%m-%d')} to {latest_date.strftime('%Y-%m-%d')}",
            "events_analyzed": len(df_recent)
        }
        
        print(f"\n✅ Successfully compiled global news signals from {len(df_recent)} events")
        print("="*80)
        
        return signals
        
    except FileNotFoundError:
        print(f"❌ Excel file not found: {excel_path}")
        print("   Using default signals instead")
        return _get_default_signals()
    
    except Exception as e:
        print(f"❌ Error loading global news signals: {e}")
        print("   Using default signals instead")
        import traceback
        traceback.print_exc()
        return _get_default_signals()


def _get_default_signals() -> Dict:
    """Fallback default signals if Excel file not available"""
    return {
        "country_risk": {},
        "industry_volatility": {},
        "currency_shock": 0.0,
        "supply_chain_stress": 0.0,
        "source": "default",
        "date_range": "N/A",
        "events_analyzed": 0
    }


if __name__ == "__main__":
    # Test the function
    signals = load_global_news_signals()
    
    print("\n" + "="*80)
    print("SIGNAL SUMMARY")
    print("="*80)
    
    print(f"\nSource: {signals['source']}")
    print(f"Date Range: {signals['date_range']}")
    print(f"Events Analyzed: {signals['events_analyzed']}")
    
    print(f"\nCountry Risk Signals: {len(signals['country_risk'])}")
    for country, risk in list(signals['country_risk'].items())[:10]:
        print(f"  {country:15s}: {risk:.3f}")
    
    print(f"\nIndustry Volatility Signals: {len(signals['industry_volatility'])}")
    for industry, vol in list(signals['industry_volatility'].items())[:10]:
        print(f"  {industry:20s}: {vol:.3f}")
    
    print(f"\nGlobal Factors:")
    print(f"  Currency Shock:        {signals['currency_shock']:.3f}")
    print(f"  Supply Chain Stress:   {signals['supply_chain_stress']:.3f}")
