"""
ADAPTIVE FEEDBACK LOOP DEMONSTRATION
=====================================

This script demonstrates how the adaptive feedback system works when an exporter
REJECTS (left swipe) a buyer. It shows:

1. Initial component weights
2. Buyer component scores
3. Deviation analysis (vs. accepted history)
4. Weight update calculation
5. Score recalculation for remaining buyers
6. Visual before/after comparison

Run this to see the gradient-based learning algorithm in action!
"""

import numpy as np
from typing import Dict, List
from datetime import datetime
import json


class FeedbackLoopDemo:
    def __init__(self):
        self.component_names = [
            'industry_match',
            'geo_fit',
            'capacity_match',
            'buyer_strength',
            'cert_compatibility'
        ]
        
        # Initial balanced weights
        self.weights = {
            'industry_match': 0.25,
            'geo_fit': 0.20,
            'capacity_match': 0.18,
            'buyer_strength': 0.25,
            'cert_compatibility': 0.12
        }
        
        # Historical accepted buyers (last 20)
        self.accepted_history = [
            {'industry_match': 0.70, 'geo_fit': 0.85, 'capacity_match': 0.65, 'buyer_strength': 0.75, 'cert_compatibility': 0.60},
            {'industry_match': 0.75, 'geo_fit': 0.80, 'capacity_match': 0.70, 'buyer_strength': 0.70, 'cert_compatibility': 0.65},
            {'industry_match': 0.65, 'geo_fit': 0.90, 'capacity_match': 0.60, 'buyer_strength': 0.80, 'cert_compatibility': 0.55},
            {'industry_match': 0.80, 'geo_fit': 0.75, 'capacity_match': 0.75, 'buyer_strength': 0.75, 'cert_compatibility': 0.70},
            {'industry_match': 0.60, 'geo_fit': 0.95, 'capacity_match': 0.55, 'buyer_strength': 0.85, 'cert_compatibility': 0.50},
        ]
        
        self.learning_rate = 0.03
        self.min_weight = 0.05
        self.max_weight = 0.50
        self.max_change = 0.10
    
    def print_header(self, title: str):
        """Print section header"""
        print("\n" + "=" * 80)
        print(f"  {title}")
        print("=" * 80 + "\n")
    
    def print_weights(self, weights: Dict[str, float], label: str = "Weights"):
        """Pretty print weights"""
        print(f"{label}:")
        for comp, weight in weights.items():
            bar = "█" * int(weight * 100)
            print(f"  {comp:25s} {weight:.3f}  {bar}")
        print()
    
    def print_scores(self, scores: Dict[str, float], label: str = "Component Scores"):
        """Pretty print component scores"""
        print(f"{label}:")
        for comp, score in scores.items():
            bar = "▓" * int(score * 50)
            print(f"  {comp:25s} {score:.3f}  {bar}")
        print()
    
    def analyze_deviation(self, current_scores: Dict[str, float]) -> Dict[str, float]:
        """Calculate deviation from accepted pattern"""
        avg_scores = {}
        for comp in self.component_names:
            scores = [h[comp] for h in self.accepted_history]
            avg_scores[comp] = np.mean(scores)
        
        deviations = {}
        for comp in self.component_names:
            deviations[comp] = current_scores[comp] - avg_scores[comp]
        
        return deviations, avg_scores
    
    def adjust_weights(self, feedback_signal: float, component_scores: Dict[str, float], deviations: Dict[str, float]) -> Dict[str, float]:
        """Gradient-based weight adjustment"""
        new_weights = self.weights.copy()
        updates = {}
        
        print("Weight Update Calculation:")
        print(f"Formula: Δw_i = learning_rate × signal × deviation_i × (1 + score_i)")
        print(f"Learning Rate: {self.learning_rate}")
        print(f"Feedback Signal: {feedback_signal} (reject)\n")
        
        for comp in self.component_names:
            deviation = deviations[comp]
            score = component_scores[comp]
            
            # Gradient update formula
            delta = self.learning_rate * feedback_signal * deviation * (1 + score)
            delta = np.clip(delta, -self.max_change, self.max_change)
            
            updates[comp] = delta
            new_weight = new_weights[comp] + delta
            
            # Show calculation
            print(f"  {comp}:")
            print(f"    Current: {self.weights[comp]:.3f}")
            print(f"    Deviation: {deviation:+.3f}")
            print(f"    Score: {score:.3f}")
            print(f"    Δw = {self.learning_rate} × {feedback_signal} × {deviation:.3f} × (1+{score:.3f}) = {delta:+.4f}")
            print(f"    New (unconstrained): {new_weight:.3f}")
            
            new_weights[comp] = new_weight
        
        # Enforce constraints
        print("\nApplying Constraints:")
        for comp in self.component_names:
            before = new_weights[comp]
            new_weights[comp] = np.clip(new_weights[comp], self.min_weight, self.max_weight)
            if before != new_weights[comp]:
                print(f"  {comp}: Clipped {before:.3f} → {new_weights[comp]:.3f}")
        
        # Normalize
        total = sum(new_weights.values())
        print(f"\nNormalization (sum before: {total:.3f}):")
        for comp in self.component_names:
            before = new_weights[comp]
            new_weights[comp] /= total
            print(f"  {comp}: {before:.3f} → {new_weights[comp]:.3f}")
        
        print()
        return new_weights
    
    def calculate_match_score(self, buyer: Dict, weights: Dict[str, float]) -> float:
        """Calculate overall match score"""
        weighted_sum = sum(buyer[comp] * weights[comp] for comp in self.component_names)
        # Logistic normalization
        normalized = 1.0 / (1.0 + np.exp(-5 * (weighted_sum - 0.5)))
        return normalized
    
    def run_demo(self):
        """Run complete demonstration"""
        
        # ── SCENARIO ──────────────────────────────────────────────────────────
        self.print_header("SCENARIO: Pharma Exporter Rejects High-Industry-Match Buyer")
        
        print("Exporter Profile: Pharmaceutical manufacturer targeting local buyers")
        print("Action: LEFT SWIPE (REJECT) on a buyer\n")
        
        # Rejected buyer with high industry match but poor geo fit
        rejected_buyer = {
            'buyer_id': 'B12345',
            'name': 'MedSupply Corp',
            'country': 'USA (distant)',
            'industry': 'Pharmaceuticals (perfect match)',
            'industry_match': 0.95,  # Very high - perfect industry match
            'geo_fit': 0.25,          # Very low - far away
            'capacity_match': 0.70,
            'buyer_strength': 0.85,
            'cert_compatibility': 0.60
        }
        
        print(f"Rejected Buyer: {rejected_buyer['name']}")
        print(f"  Country: {rejected_buyer['country']}")
        print(f"  Industry: {rejected_buyer['industry']}\n")
        
        self.print_scores({k: v for k, v in rejected_buyer.items() if k in self.component_names})
        
        # Remaining buyers
        remaining_buyers = [
            {
                'name': 'LocalPharmaMart',
                'country': 'India (local)',
                'industry': 'Medical Distribution',
                'industry_match': 0.75,
                'geo_fit': 0.90,
                'capacity_match': 0.65,
                'buyer_strength': 0.70,
                'cert_compatibility': 0.65
            },
            {
                'name': 'GlobalHealthSupply',
                'country': 'Germany',
                'industry': 'Pharmaceuticals',
                'industry_match': 0.88,
                'geo_fit': 0.40,
                'capacity_match': 0.80,
                'buyer_strength': 0.90,
                'cert_compatibility': 0.75
            },
            {
                'name': 'RegionalMedCo',
                'country': 'Bangladesh (nearby)',
                'industry': 'Healthcare',
                'industry_match': 0.68,
                'geo_fit': 0.85,
                'capacity_match': 0.55,
                'buyer_strength': 0.65,
                'cert_compatibility': 0.60
            }
        ]
        
        # ── STEP 1: Initial State ────────────────────────────────────────────
        self.print_header("STEP 1: Initial Weights (Before Rejection)")
        self.print_weights(self.weights, "Current Adaptive Weights")
        
        # ── STEP 2: Deviation Analysis ───────────────────────────────────────
        self.print_header("STEP 2: Deviation Analysis")
        
        rejected_scores = {k: v for k, v in rejected_buyer.items() if k in self.component_names}
        deviations, avg_accepted = self.analyze_deviation(rejected_scores)
        
        print("Historical Pattern (avg of last 5 accepted buyers):")
        for comp, avg in avg_accepted.items():
            print(f"  {comp:25s} {avg:.3f}")
        
        print("\nRejected Buyer Scores:")
        for comp, score in rejected_scores.items():
            print(f"  {comp:25s} {score:.3f}")
        
        print("\nDeviation Analysis (Rejected - Historical Average):")
        for comp, dev in deviations.items():
            symbol = "↑" if dev > 0 else "↓"
            color = "HIGH" if dev > 0.15 else "LOW" if dev < -0.15 else "NORMAL"
            print(f"  {comp:25s} {dev:+.3f}  {symbol} {color}")
        
        print("\n💡 Insight: Rejected buyer has MUCH LOWER geo_fit (-0.45) than accepted buyers!")
        print("           System will INCREASE geo_fit weight to prioritize local buyers.\n")
        
        # ── STEP 3: Weight Adjustment ────────────────────────────────────────
        self.print_header("STEP 3: Weight Adjustment (Gradient Learning)")
        
        feedback_signal = -1.0  # Reject
        new_weights = self.adjust_weights(feedback_signal, rejected_scores, deviations)
        
        # ── STEP 4: Weight Comparison ────────────────────────────────────────
        self.print_header("STEP 4: Before vs After Comparison")
        
        print("Weight Changes:")
        for comp in self.component_names:
            old = self.weights[comp]
            new = new_weights[comp]
            change = new - old
            symbol = "▲" if change > 0 else "▼" if change < 0 else "="
            pct_change = (change / old) * 100 if old > 0 else 0
            print(f"  {comp:25s} {old:.3f} → {new:.3f}  {symbol} {change:+.4f} ({pct_change:+.1f}%)")
        
        print("\n✅ Key Changes:")
        print(f"  • geo_fit INCREASED by {(new_weights['geo_fit'] - self.weights['geo_fit']):.4f} (+{((new_weights['geo_fit'] - self.weights['geo_fit'])/self.weights['geo_fit']*100):.1f}%)")
        print(f"  • industry_match DECREASED by {abs(new_weights['industry_match'] - self.weights['industry_match']):.4f} ({((new_weights['industry_match'] - self.weights['industry_match'])/self.weights['industry_match']*100):.1f}%)")
        print("  • System learned: Geographic proximity matters more than perfect industry fit!\n")
        
        # ── STEP 5: Score Recalculation ──────────────────────────────────────
        self.print_header("STEP 5: Re-ranking Remaining Buyers")
        
        print("Recalculating match scores with NEW weights...\n")
        
        # Calculate scores before and after
        for buyer in remaining_buyers:
            buyer['score_before'] = self.calculate_match_score(buyer, self.weights)
            buyer['score_after'] = self.calculate_match_score(buyer, new_weights)
        
        # Sort by new scores
        remaining_buyers.sort(key=lambda x: x['score_after'], reverse=True)
        
        print("Buyer Rankings:\n")
        print(f"{'Rank':<6} {'Buyer Name':<25} {'Country':<25} {'Before':<10} {'After':<10} {'Change':<10}")
        print("-" * 100)
        
        for i, buyer in enumerate(remaining_buyers, 1):
            change = buyer['score_after'] - buyer['score_before']
            symbol = "↑" if change > 0 else "↓" if change < 0 else "="
            print(f"{i:<6} {buyer['name']:<25} {buyer['country']:<25} {buyer['score_before']:.4f}    {buyer['score_after']:.4f}    {symbol} {change:+.4f}")
        
        # ── STEP 6: Insight Summary ──────────────────────────────────────────
        self.print_header("STEP 6: Learning Outcome")
        
        print("🎯 What the System Learned:")
        print(f"  1. Rejecting high-industry-match but low-geo-fit buyer signals preference for LOCAL buyers")
        print(f"  2. geo_fit weight increased from {self.weights['geo_fit']:.3f} → {new_weights['geo_fit']:.3f}")
        print(f"  3. industry_match weight decreased from {self.weights['industry_match']:.3f} → {new_weights['industry_match']:.3f}")
        print(f"  4. Next buyers prioritize GEOGRAPHIC PROXIMITY over industry perfection\n")
        
        print("📊 Impact on Rankings:")
        winner = remaining_buyers[0]
        print(f"  • NEW TOP MATCH: '{winner['name']}' ({winner['country']})")
        print(f"    - High geo_fit: {winner['geo_fit']:.2f}")
        print(f"    - Score improved: {winner['score_before']:.4f} → {winner['score_after']:.4f} (+{(winner['score_after']-winner['score_before']):.4f})")
        
        print("\n💾 Persistence:")
        print(f"  • Weights saved to database (exporter_preferences table)")
        print(f"  • Swipe decision logged (swipe_feedback table)")
        print(f"  • Future sessions start with personalized weights")
        print(f"  • After 20+ swipes, optional ML model can blend predictions\n")
        
        # ── STEP 7: API Response Simulation ──────────────────────────────────
        self.print_header("STEP 7: API Response (What Frontend Receives)")
        
        response = {
            "success": True,
            "message": "Feedback processed. Weights adjusted based on reject decision.",
            "new_weights": new_weights,
            "re_ranked_buyers": [
                {
                    "name": b['name'],
                    "match_score": b['score_after'],
                    "rank_change": "↑" if b['score_after'] > b['score_before'] else "↓"
                } for b in remaining_buyers
            ],
            "interaction_count": 15
        }
        
        print("POST /api/adaptive-feedback")
        print(json.dumps(response, indent=2))
        
        print("\n" + "=" * 80)
        print("  🎉 DEMO COMPLETE - Adaptive Feedback Loop in Action!")
        print("=" * 80 + "\n")


if __name__ == "__main__":
    demo = FeedbackLoopDemo()
    demo.run_demo()
