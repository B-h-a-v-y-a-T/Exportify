"""
EXIM Match Confidence Explainability Engine

Purpose: Generate deterministic, UI-ready explanations for buyer match scores.

This engine provides full transparency into why a buyer scored high or low by:
- Computing weighted contributions of each scoring component
- Separating positive drivers from negative penalties
- Generating plain-language explanations based on deterministic thresholds
- Maintaining full traceability to scoring math

Author: Explainability Team
Date: 2026-02-21
Version: 1.0
"""

from typing import Dict, List, Any
import warnings
warnings.filterwarnings('ignore')


# =============================================================================
# SCORING WEIGHTS (Must match scoring_engine.py)
# =============================================================================

WEIGHTS = {
    'intent_block': 0.45,
    'credibility_block': 0.20,
    'size_compatibility': 0.15,
    'strategic_fit': 0.20
}


# =============================================================================
# DETERMINISTIC EXPLANATION RULES
# =============================================================================

def get_intent_explanation(score: float) -> str:
    """
    Generate explanation for Intent Block score.
    
    Args:
        score: Intent block value (0-1)
        
    Returns:
        Deterministic message based on threshold
    """
    if score > 0.75:
        return "Strong buyer purchase intent detected with multiple engagement signals."
    elif score >= 0.5:
        return "Moderate intent signals observed with some growth indicators."
    else:
        return "Limited immediate purchase intent based on current signals."


def get_credibility_explanation(score: float) -> str:
    """
    Generate explanation for Credibility Block score.
    
    Args:
        score: Credibility value (0-1)
        
    Returns:
        Deterministic message based on threshold
    """
    if score > 0.75:
        return "Excellent payment reliability and strong responsiveness history."
    elif score >= 0.5:
        return "Stable but moderate execution history with acceptable payment track record."
    else:
        return "Limited trust signals available - insufficient payment history data."


def get_size_compatibility_explanation(score: float) -> str:
    """
    Generate explanation for Size Compatibility score.
    
    Args:
        score: Size compatibility value (0-1)
        
    Returns:
        Deterministic message based on threshold
    """
    if score > 0.8:
        return "Buyer demand closely matches exporter capacity - ideal volume fit."
    elif score >= 0.6:
        return "Reasonable volume compatibility with manageable order sizes."
    else:
        return "Volume mismatch may reduce feasibility - capacity alignment needed."


def get_strategic_fit_explanation(score: float) -> str:
    """
    Generate explanation for Strategic Fit score.
    
    Args:
        score: Strategic fit value (0-1)
        
    Returns:
        Deterministic message based on threshold
    """
    if score > 0.75:
        return "Strong geographic and industry alignment with exporter preferences."
    elif score >= 0.5:
        return "Moderate strategic alignment with partial market overlap."
    else:
        return "Limited strategic overlap - outside preferred markets/industries."


def get_risk_explanation(multiplier: float) -> str:
    """
    Generate explanation for Risk Multiplier impact.
    
    Args:
        multiplier: Risk adjustment multiplier (0.6-1.0)
        
    Returns:
        Deterministic message based on threshold
    """
    if multiplier >= 0.98:
        return "No significant macroeconomic risk exposure detected."
    elif multiplier >= 0.85:
        return "Mild macro volatility impact from market conditions."
    elif multiplier >= 0.7:
        return "Moderate macroeconomic exposure affecting buyer stability."
    else:
        return "Elevated macroeconomic risk - significant environmental volatility."


def get_volatility_explanation(score: float) -> str:
    """
    Generate explanation for Volatility Score impact.
    
    Args:
        score: Volatility score (0-1, where 1 = stable, 0 = volatile)
        
    Returns:
        Deterministic message based on threshold
    """
    if score > 0.9:
        return "Highly stable market environment with minimal disruption risk."
    elif score >= 0.7:
        return "Some market volatility present but manageable."
    else:
        return "Significant market volatility affecting buyer confidence."


# =============================================================================
# COMPONENT DISPLAY NAMES
# =============================================================================

COMPONENT_NAMES = {
    'intent_block': 'High Buyer Intent',
    'credibility_block': 'Payment Reliability',
    'size_compatibility': 'Volume Compatibility',
    'strategic_fit': 'Strategic Alignment',
    'risk_multiplier': 'Market Risk Exposure',
    'volatility_score': 'Market Volatility'
}


# =============================================================================
# CORE EXPLAINABILITY FUNCTION
# =============================================================================

def generate_explainability(score_components: Dict[str, float]) -> Dict[str, Any]:
    """
    Generate comprehensive, deterministic explanation for match confidence score.
    
    Args:
        score_components: Dictionary containing:
            - intent_block: 0-1 (includes momentum)
            - credibility_block: 0-1
            - size_compatibility: 0-1
            - strategic_fit: 0-1
            - risk_multiplier: 0.6-1.0
            - volatility_score: 0-1 (optional, for additional context)
            - final_score: 0-1 (computed final score)
            
    Returns:
        Dictionary with structured explanation including:
            - final_score: Float (0-1)
            - confidence_percentage: Integer (0-99)
            - base_score: Float before risk adjustment
            - drivers: List of positive contributors
            - penalties: List of negative factors
            - summary: High-level assessment
            - score_breakdown: Detailed component analysis
    """
    
    # =========================================================================
    # 1. EXTRACT COMPONENTS
    # =========================================================================
    
    intent = score_components.get('intent_block', 0.0)
    credibility = score_components.get('credibility_block', 0.0)
    size_comp = score_components.get('size_compatibility', 0.0)
    strategic = score_components.get('strategic_fit', 0.0)
    risk_mult = score_components.get('risk_multiplier', 1.0)
    volatility = score_components.get('volatility_score', 1.0)
    final_score = score_components.get('final_score', 0.0)
    
    # =========================================================================
    # 2. COMPUTE BASE SCORE (Before Risk Adjustment)
    # =========================================================================
    
    base_score = (
        WEIGHTS['intent_block'] * intent +
        WEIGHTS['credibility_block'] * credibility +
        WEIGHTS['size_compatibility'] * size_comp +
        WEIGHTS['strategic_fit'] * strategic
    )
    
    # =========================================================================
    # 3. COMPUTE INDIVIDUAL WEIGHTED CONTRIBUTIONS
    # =========================================================================
    
    contributions = {
        'intent_block': round(WEIGHTS['intent_block'] * intent, 3),
        'credibility_block': round(WEIGHTS['credibility_block'] * credibility, 3),
        'size_compatibility': round(WEIGHTS['size_compatibility'] * size_comp, 3),
        'strategic_fit': round(WEIGHTS['strategic_fit'] * strategic, 3)
    }
    
    # === AUDIT LOGGING: Intent Calculation (Uncomment to trace) ===
    # print("\n=== INTENT CALCULATION AUDIT ===")
    # print(f"Intent_Block (input): {intent}")
    # print(f"Weight: {WEIGHTS['intent_block']} (45%)")
    # print(f"Contribution: {contributions['intent_block']}")
    # print(f"Contribution %: {round(contributions['intent_block'] * 100, 1)}%")
    # print("=================================\n")
    
    # =========================================================================
    # 4. COMPUTE RISK PENALTY
    # =========================================================================
    
    risk_penalty = round(base_score * (1 - risk_mult), 3)
    
    # =========================================================================
    # 5. BUILD DRIVERS LIST (Positive Contributors)
    # =========================================================================
    
    drivers = []
    
    # Intent Block
    if intent > 0.3:  # Only include if meaningful
        drivers.append({
            'component': COMPONENT_NAMES['intent_block'],
            'raw_score': round(intent, 3),
            'weight': WEIGHTS['intent_block'],
            'contribution': contributions['intent_block'],
            'contribution_percentage': round(contributions['intent_block'] * 100, 1),
            'impact': 'positive',
            'message': get_intent_explanation(intent),
            'rank': 1  # Primary driver (highest weight)
        })
    
    # Credibility Block
    if credibility > 0.3:
        drivers.append({
            'component': COMPONENT_NAMES['credibility_block'],
            'raw_score': round(credibility, 3),
            'weight': WEIGHTS['credibility_block'],
            'contribution': contributions['credibility_block'],
            'contribution_percentage': round(contributions['credibility_block'] * 100, 1),
            'impact': 'positive',
            'message': get_credibility_explanation(credibility),
            'rank': 2
        })
    
    # Size Compatibility
    if size_comp > 0.3:
        drivers.append({
            'component': COMPONENT_NAMES['size_compatibility'],
            'raw_score': round(size_comp, 3),
            'weight': WEIGHTS['size_compatibility'],
            'contribution': contributions['size_compatibility'],
            'contribution_percentage': round(contributions['size_compatibility'] * 100, 1),
            'impact': 'positive',
            'message': get_size_compatibility_explanation(size_comp),
            'rank': 3
        })
    
    # Strategic Fit
    if strategic > 0.3:
        drivers.append({
            'component': COMPONENT_NAMES['strategic_fit'],
            'raw_score': round(strategic, 3),
            'weight': WEIGHTS['strategic_fit'],
            'contribution': contributions['strategic_fit'],
            'contribution_percentage': round(contributions['strategic_fit'] * 100, 1),
            'impact': 'positive',
            'message': get_strategic_fit_explanation(strategic),
            'rank': 4
        })
    
    # Sort drivers by contribution (highest first)
    drivers.sort(key=lambda x: x['contribution'], reverse=True)
    
    # =========================================================================
    # 6. BUILD PENALTIES LIST (Negative Factors)
    # =========================================================================
    
    penalties = []
    
    # Risk Multiplier Impact
    if risk_mult < 0.98:  # If any risk penalty exists
        penalties.append({
            'component': COMPONENT_NAMES['risk_multiplier'],
            'raw_score': round(risk_mult, 3),
            'multiplier_effect': -risk_penalty,
            'impact_percentage': round(risk_penalty * 100, 1),
            'impact': 'negative',
            'message': get_risk_explanation(risk_mult),
            'severity': 'high' if risk_mult < 0.7 else 'moderate' if risk_mult < 0.85 else 'low'
        })
    
    # Volatility Impact (if provided and significant)
    if volatility < 0.9:
        volatility_impact = round((1 - volatility) * 0.05, 3)  # Estimated impact
        penalties.append({
            'component': COMPONENT_NAMES['volatility_score'],
            'raw_score': round(volatility, 3),
            'multiplier_effect': -volatility_impact,
            'impact_percentage': round(volatility_impact * 100, 1),
            'impact': 'negative',
            'message': get_volatility_explanation(volatility),
            'severity': 'high' if volatility < 0.5 else 'moderate' if volatility < 0.7 else 'low'
        })
    
    # =========================================================================
    # 7. GENERATE SUMMARY ASSESSMENT
    # =========================================================================
    
    confidence_pct = min(int(final_score * 100), 99)
    
    if final_score >= 0.75:
        overall_assessment = "Excellent Match"
        summary_message = "This buyer shows strong alignment across multiple dimensions with minimal risk exposure."
    elif final_score >= 0.6:
        overall_assessment = "Good Match"
        summary_message = "This buyer demonstrates solid potential with reasonable alignment and manageable risk."
    elif final_score >= 0.4:
        overall_assessment = "Moderate Match"
        summary_message = "This buyer shows moderate potential but has some alignment gaps or risk concerns."
    else:
        overall_assessment = "Limited Match"
        summary_message = "This buyer has limited alignment or faces significant challenges for successful engagement."
    
    # =========================================================================
    # 8. BUILD DETAILED SCORE BREAKDOWN
    # =========================================================================
    
    score_breakdown = {
        'base_components': {
            'intent_block': {
                'value': round(intent, 3),
                'weight': WEIGHTS['intent_block'],
                'contribution': contributions['intent_block']
            },
            'credibility_block': {
                'value': round(credibility, 3),
                'weight': WEIGHTS['credibility_block'],
                'contribution': contributions['credibility_block']
            },
            'size_compatibility': {
                'value': round(size_comp, 3),
                'weight': WEIGHTS['size_compatibility'],
                'contribution': contributions['size_compatibility']
            },
            'strategic_fit': {
                'value': round(strategic, 3),
                'weight': WEIGHTS['strategic_fit'],
                'contribution': contributions['strategic_fit']
            }
        },
        'adjustments': {
            'base_score': round(base_score, 3),
            'risk_multiplier': round(risk_mult, 3),
            'risk_penalty': -risk_penalty,
            'final_score': round(final_score, 3)
        }
    }
    
    # =========================================================================
    # 9. ASSEMBLE FINAL EXPLANATION OBJECT
    # =========================================================================
    
    explanation = {
        'final_score': round(final_score, 3),
        'confidence_percentage': confidence_pct,
        'base_score': round(base_score, 3),
        'overall_assessment': overall_assessment,
        'summary': summary_message,
        'drivers': drivers,
        'penalties': penalties,
        'score_breakdown': score_breakdown,
        'metadata': {
            'total_positive_contribution': round(base_score, 3),
            'total_negative_impact': -risk_penalty,
            'net_score': round(final_score, 3),
            'top_driver': drivers[0]['component'] if drivers else None,
            'primary_concern': penalties[0]['component'] if penalties else None
        }
    }
    
    return explanation


# =============================================================================
# CONVENIENCE FUNCTIONS
# =============================================================================

def explain_buyer_score(buyer_data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Convenience function to generate explanation from buyer data dictionary.
    
    Args:
        buyer_data: Buyer dictionary with scoring components
        
    Returns:
        Explanation dictionary
    """
    score_components = {
        'intent_block': buyer_data.get('Intent_Block', 0.0),
        'credibility_block': buyer_data.get('Credibility_Score', 0.0),
        'size_compatibility': buyer_data.get('Size_Compatibility_Score', 0.0),
        'strategic_fit': buyer_data.get('Strategic_Fit_Score', 0.0),
        'risk_multiplier': buyer_data.get('Risk_Adjustment_Factor', 1.0),
        'volatility_score': buyer_data.get('Volatility_Score', 1.0),
        'final_score': buyer_data.get('Final_Score', 0.0)
    }
    
    return generate_explainability(score_components)


def format_explanation_for_ui(explanation: Dict[str, Any]) -> str:
    """
    Format explanation as human-readable text for UI display.
    
    Args:
        explanation: Explanation dictionary from generate_explainability()
        
    Returns:
        Formatted string for display
    """
    lines = []
    
    lines.append(f"Match Confidence: {explanation['confidence_percentage']}%")
    lines.append(f"Assessment: {explanation['overall_assessment']}")
    lines.append(f"\n{explanation['summary']}")
    
    if explanation['drivers']:
        lines.append("\n--- Positive Drivers ---")
        for driver in explanation['drivers']:
            lines.append(
                f"• {driver['component']} ({driver['contribution_percentage']}%): "
                f"{driver['message']}"
            )
    
    if explanation['penalties']:
        lines.append("\n--- Risk Factors ---")
        for penalty in explanation['penalties']:
            lines.append(
                f"• {penalty['component']} ({penalty['impact_percentage']}%): "
                f"{penalty['message']}"
            )
    
    return "\n".join(lines)


# =============================================================================
# BATCH PROCESSING
# =============================================================================

def generate_bulk_explanations(buyers_list: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """
    Generate explanations for multiple buyers efficiently.
    
    Args:
        buyers_list: List of buyer data dictionaries
        
    Returns:
        List of explanation dictionaries
    """
    explanations = []
    
    for buyer in buyers_list:
        try:
            explanation = explain_buyer_score(buyer)
            explanation['Buyer_ID'] = buyer.get('Buyer_ID', 'Unknown')
            explanations.append(explanation)
        except Exception as e:
            print(f"Error explaining buyer {buyer.get('Buyer_ID', 'Unknown')}: {e}")
            continue
    
    return explanations


# =============================================================================
# VALIDATION & TESTING
# =============================================================================

def validate_explanation(explanation: Dict[str, Any]) -> bool:
    """
    Validate that explanation object has all required fields.
    
    Args:
        explanation: Explanation dictionary
        
    Returns:
        True if valid, False otherwise
    """
    required_fields = [
        'final_score',
        'confidence_percentage',
        'base_score',
        'overall_assessment',
        'summary',
        'drivers',
        'penalties',
        'score_breakdown'
    ]
    
    for field in required_fields:
        if field not in explanation:
            print(f"Missing required field: {field}")
            return False
    
    # Validate score ranges
    if not (0 <= explanation['final_score'] <= 1):
        print(f"Invalid final_score: {explanation['final_score']}")
        return False
    
    if not (0 <= explanation['confidence_percentage'] <= 99):
        print(f"Invalid confidence_percentage: {explanation['confidence_percentage']}")
        return False
    
    return True


# =============================================================================
# DEMO & TESTING
# =============================================================================

def demo_explainability():
    """
    Demonstrate explainability engine with sample data.
    """
    print("="*80)
    print("EXPLAINABILITY ENGINE DEMONSTRATION")
    print("="*80)
    
    # Sample high-scoring buyer
    high_scorer = {
        'intent_block': 0.85,
        'credibility_block': 0.92,
        'size_compatibility': 0.78,
        'strategic_fit': 0.88,
        'risk_multiplier': 0.95,
        'volatility_score': 0.90,
        'final_score': 0.82
    }
    
    print("\n--- High-Scoring Buyer Example ---")
    explanation = generate_explainability(high_scorer)
    print(format_explanation_for_ui(explanation))
    
    # Sample low-scoring buyer
    low_scorer = {
        'intent_block': 0.35,
        'credibility_block': 0.45,
        'size_compatibility': 0.52,
        'strategic_fit': 0.40,
        'risk_multiplier': 0.72,
        'volatility_score': 0.65,
        'final_score': 0.31
    }
    
    print("\n" + "="*80)
    print("\n--- Low-Scoring Buyer Example ---")
    explanation = generate_explainability(low_scorer)
    print(format_explanation_for_ui(explanation))
    
    # Validate
    print("\n" + "="*80)
    print("Validation Check:", "PASS" if validate_explanation(explanation) else "FAIL")


if __name__ == "__main__":
    demo_explainability()
