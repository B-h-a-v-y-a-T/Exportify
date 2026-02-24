"""
Adaptive Feedback Loop for Exportify Matchmaking Engine

This module implements real-time weight adjustment based on exporter swipe decisions.
When exporters reject high-scoring buyers, the system learns their preferences
and dynamically adjusts component weights to improve future recommendations.

Key Features:
- Captures swipe feedback (accept/reject/skip)
- Analyzes component-level patterns
- Adjusts weights using gradient-based learning
- Recalculates scores with new weights
- Maintains stability constraints
- Persists per-exporter preference models
"""

import numpy as np
import pandas as pd
from typing import Dict, List, Tuple, Optional
from datetime import datetime
from sqlalchemy.orm import Session
from database import ExporterPreference, SwipeFeedback

# Stability constraints
MIN_WEIGHT = 0.05  # Minimum weight for any component
MAX_WEIGHT = 0.50  # Maximum weight for any component
DEFAULT_LEARNING_RATE = 0.03  # Conservative learning rate
MAX_WEIGHT_CHANGE_PER_STEP = 0.10  # Maximum change in a single iteration


class AdaptiveFeedbackEngine:
    """
    Core engine for adaptive weight adjustment based on exporter feedback.
    """
    
    def __init__(self, db: Session):
        self.db = db
        self.component_names = [
            'industry_match',
            'geo_fit',
            'capacity_match',
            'buyer_strength',
            'cert_compatibility'
        ]
    
    def get_or_create_preferences(self, user_id: int) -> ExporterPreference:
        """
        Load exporter preferences or create default if not exists.
        """
        prefs = self.db.query(ExporterPreference).filter(
            ExporterPreference.user_id == user_id
        ).first()
        
        if not prefs:
            # Initialize with default balanced weights
            prefs = ExporterPreference(
                user_id=user_id,
                weight_industry_match=0.25,
                weight_geo_fit=0.20,
                weight_capacity_match=0.18,
                weight_buyer_strength=0.25,
                weight_cert_compatibility=0.12,
                interaction_count=0,
                learning_rate=DEFAULT_LEARNING_RATE,
                weight_history=[]
            )
            self.db.add(prefs)
            self.db.commit()
            self.db.refresh(prefs)
        
        return prefs
    
    def capture_feedback(
        self,
        user_id: int,
        buyer_id: str,
        decision: str,  # 'accept', 'reject', 'skip'
        buyer_data: Dict,
        component_scores: Dict[str, float],
        final_score: float,
        rank_position: int
    ) -> SwipeFeedback:
        """
        Capture swipe decision with full context.
        
        Args:
            user_id: Exporter user ID
            buyer_id: Unique buyer identifier
            decision: 'accept', 'reject', or 'skip'
            buyer_data: Full buyer object
            component_scores: Dict with keys matching self.component_names
            final_score: Overall match score (0-1)
            rank_position: Position in ranked list (1-indexed)
        
        Returns:
            SwipeFeedback object
        """
        feedback = SwipeFeedback(
            user_id=user_id,
            buyer_id=buyer_id,
            buyer_name=buyer_data.get('Buyer_Name', ''),
            buyer_company=buyer_data.get('Company', ''),
            buyer_country=buyer_data.get('Country', ''),
            buyer_industry=buyer_data.get('Industry', ''),
            decision=decision,
            score_industry_match=component_scores.get('industry_match', 0.0),
            score_geo_fit=component_scores.get('geo_fit', 0.0),
            score_capacity_match=component_scores.get('capacity_match', 0.0),
            score_buyer_strength=component_scores.get('buyer_strength', 0.0),
            score_cert_compatibility=component_scores.get('cert_compatibility', 0.0),
            final_score=final_score,
            rank_position=rank_position,
            feature_vector=component_scores,
            buyer_data=buyer_data,
            timestamp=datetime.utcnow()
        )
        
        self.db.add(feedback)
        self.db.commit()
        self.db.refresh(feedback)
        
        return feedback
    
    def get_feedback_signal(self, decision: str) -> float:
        """
        Map decision to feedback signal.
        
        - accept (swipe right): +1.0 (strong positive)
        - reject (swipe left): -1.0 (strong negative)
        - skip (swipe up): 0.0 (neutral, no learning)
        """
        signal_map = {
            'accept': 1.0,
            'reject': -1.0,
            'skip': 0.0
        }
        return signal_map.get(decision, 0.0)
    
    def analyze_component_deviation(
        self,
        user_id: int,
        current_scores: Dict[str, float]
    ) -> Dict[str, float]:
        """
        Compare current component scores against historical accepted patterns.
        
        Returns deviation vector: positive if component is higher than accepted average,
        negative if lower. This helps identify which components are misaligned.
        """
        # Get historical accepted buyers
        accepted_feedback = self.db.query(SwipeFeedback).filter(
            SwipeFeedback.user_id == user_id,
            SwipeFeedback.decision == 'accept'
        ).order_by(SwipeFeedback.timestamp.desc()).limit(20).all()
        
        if len(accepted_feedback) < 3:
            # Not enough data, return neutral deviations
            return {comp: 0.0 for comp in self.component_names}
        
        # Calculate average scores for accepted buyers
        avg_scores = {}
        for comp in self.component_names:
            scores = [getattr(fb, f'score_{comp}') for fb in accepted_feedback 
                     if getattr(fb, f'score_{comp}') is not None]
            avg_scores[comp] = np.mean(scores) if scores else 0.5
        
        # Compute deviation
        deviations = {}
        for comp in self.component_names:
            current = current_scores.get(comp, 0.0)
            deviations[comp] = current - avg_scores[comp]
        
        return deviations
    
    def adjust_weights(
        self,
        user_id: int,
        feedback_signal: float,
        component_scores: Dict[str, float],
        deviations: Dict[str, float]
    ) -> Dict[str, float]:
        """
        Adaptive weight adjustment using gradient-based learning.
        
        Algorithm:
        1. Get current weights
        2. Compute weight updates: Δw_i = learning_rate × feedback_signal × deviation_i
        3. Apply weight changes
        4. Enforce constraints (min/max, normalization)
        5. Save to database
        
        Returns:
            Updated weight dictionary
        """
        prefs = self.get_or_create_preferences(user_id)
        
        # Skip neutral feedback
        if abs(feedback_signal) < 0.01:
            return self._weights_to_dict(prefs)
        
        # Current weights
        weights = self._weights_to_dict(prefs)
        
        # Compute weight updates
        updates = {}
        for comp in self.component_names:
            # Weight update formula: Δw = lr × signal × deviation × component_score
            # If buyer was rejected (signal=-1) and component is high (deviation>0),
            # then Δw is negative → reduce this component's weight
            deviation = deviations.get(comp, 0.0)
            score = component_scores.get(comp, 0.0)
            
            # Weight deviation more heavily if component score is high
            # This focuses learning on the components that actually influenced the decision
            importance_factor = score  # Components with higher scores get more adjustment
            
            delta = prefs.learning_rate * feedback_signal * deviation * (1 + importance_factor)
            
            # Cap maximum change per step
            delta = np.clip(delta, -MAX_WEIGHT_CHANGE_PER_STEP, MAX_WEIGHT_CHANGE_PER_STEP)
            
            updates[comp] = delta
        
        # Apply updates
        new_weights = {}
        for comp in self.component_names:
            new_weights[comp] = weights[comp] + updates[comp]
        
        # Enforce min/max constraints
        for comp in self.component_names:
            new_weights[comp] = np.clip(new_weights[comp], MIN_WEIGHT, MAX_WEIGHT)
        
        # Normalize to sum = 1
        total = sum(new_weights.values())
        if total > 0:
            for comp in self.component_names:
                new_weights[comp] /= total
        
        # Update database
        self._update_preferences(prefs, new_weights)
        
        # Update interaction count
        prefs.interaction_count += 1
        
        # Store weight snapshot in history
        history = prefs.weight_history or []
        history.append({
            'timestamp': datetime.utcnow().isoformat(),
            'weights': new_weights.copy(),
            'decision': 'accept' if feedback_signal > 0 else 'reject',
            'interaction_count': prefs.interaction_count
        })
        prefs.weight_history = history[-50:]  # Keep last 50 snapshots
        
        self.db.commit()
        
        return new_weights
    
    def _weights_to_dict(self, prefs: ExporterPreference) -> Dict[str, float]:
        """Convert ExporterPreference object to weight dictionary."""
        return {
            'industry_match': prefs.weight_industry_match,
            'geo_fit': prefs.weight_geo_fit,
            'capacity_match': prefs.weight_capacity_match,
            'buyer_strength': prefs.weight_buyer_strength,
            'cert_compatibility': prefs.weight_cert_compatibility
        }
    
    def _update_preferences(self, prefs: ExporterPreference, weights: Dict[str, float]):
        """Update ExporterPreference object with new weights."""
        prefs.weight_industry_match = weights['industry_match']
        prefs.weight_geo_fit = weights['geo_fit']
        prefs.weight_capacity_match = weights['capacity_match']
        prefs.weight_buyer_strength = weights['buyer_strength']
        prefs.weight_cert_compatibility = weights['cert_compatibility']
        prefs.last_updated = datetime.utcnow()
    
    def recalculate_scores(
        self,
        buyers: List[Dict],
        weights: Dict[str, float],
        exporter_profile: Optional[Dict] = None
    ) -> List[Dict]:
        """
        Recalculate match scores for all buyers using updated weights.
        
        Args:
            buyers: List of buyer dictionaries with component scores
            weights: Updated weight dictionary
            exporter_profile: Optional exporter configuration
        
        Returns:
            List of buyers with updated scores, sorted descending
        """
        for buyer in buyers:
            # Extract component scores from buyer data
            components = buyer.get('match_components', {})
            
            # Calculate weighted sum
            weighted_score = 0.0
            for comp in self.component_names:
                comp_score = components.get(comp, 0.0)
                weight = weights.get(comp, 0.0)
                weighted_score += weight * comp_score
            
            # Apply risk and volatility adjustments (if present)
            risk_mult = buyer.get('risk_multiplier', 1.0)
            vol_mult = buyer.get('volatility_multiplier', 1.0)
            
            adjusted_score = weighted_score * risk_mult * vol_mult
            
            # Logistic normalization for better separation
            # Same formula as in exporter_matchmaking.py
            normalized_score = 1.0 / (1.0 + np.exp(-5 * (adjusted_score - 0.5)))
            
            # Update buyer object
            buyer['match_score'] = normalized_score
            buyer['_adaptive_weights_applied'] = True
        
        # Sort descending by match_score
        buyers.sort(key=lambda x: x.get('match_score', 0.0), reverse=True)
        
        return buyers
    
    def process_swipe_feedback(
        self,
        user_id: int,
        buyer_id: str,
        decision: str,
        buyer_data: Dict,
        component_scores: Dict[str, float],
        final_score: float,
        rank_position: int,
        remaining_buyers: List[Dict]
    ) -> Tuple[Dict[str, float], List[Dict]]:
        """
        End-to-end feedback processing pipeline.
        
        1. Capture feedback
        2. Get feedback signal
        3. Analyze deviations
        4. Adjust weights
        5. Recalculate remaining buyers
        6. Return new weights and re-ranked buyers
        
        Returns:
            (new_weights, re_ranked_buyers)
        """
        # Step 1: Capture feedback
        feedback = self.capture_feedback(
            user_id=user_id,
            buyer_id=buyer_id,
            decision=decision,
            buyer_data=buyer_data,
            component_scores=component_scores,
            final_score=final_score,
            rank_position=rank_position
        )
        
        # Step 2: Get feedback signal
        signal = self.get_feedback_signal(decision)
        
        # Step 3: Analyze deviations
        deviations = self.analyze_component_deviation(user_id, component_scores)
        
        # Step 4: Adjust weights (only if signal != 0)
        new_weights = self.adjust_weights(
            user_id=user_id,
            feedback_signal=signal,
            component_scores=component_scores,
            deviations=deviations
        )
        
        # Step 5: Recalculate remaining buyers
        re_ranked = self.recalculate_scores(
            buyers=remaining_buyers,
            weights=new_weights
        )
        
        return new_weights, re_ranked


class OnlinePreferenceModel:
    """
    Optional ML enhancement: Online learning model for preference prediction.
    
    After N interactions, trains a lightweight logistic regression model
    to predict accept/reject decisions based on component features.
    """
    
    def __init__(self, db: Session):
        self.db = db
        self.model = None
        self.feature_names = [
            'industry_match', 'geo_fit', 'capacity_match', 
            'buyer_strength', 'cert_compatibility'
        ]
    
    def should_train(self, user_id: int, min_interactions: int = 20) -> bool:
        """Check if enough feedback data exists to train model."""
        count = self.db.query(SwipeFeedback).filter(
            SwipeFeedback.user_id == user_id,
            SwipeFeedback.decision.in_(['accept', 'reject'])
        ).count()
        
        return count >= min_interactions
    
    def train_incremental(self, user_id: int):
        """
        Train online logistic regression model using incremental learning.
        
        Uses sklearn's SGDClassifier with log loss (equivalent to LogisticRegression
        but supports partial_fit for online learning).
        """
        from sklearn.linear_model import SGDClassifier
        
        # Fetch all accept/reject feedback
        feedback = self.db.query(SwipeFeedback).filter(
            SwipeFeedback.user_id == user_id,
            SwipeFeedback.decision.in_(['accept', 'reject'])
        ).order_by(SwipeFeedback.timestamp).all()
        
        if len(feedback) < 10:
            return None
        
        # Prepare features and labels
        X = []
        y = []
        
        for fb in feedback:
            features = [
                fb.score_industry_match or 0.0,
                fb.score_geo_fit or 0.0,
                fb.score_capacity_match or 0.0,
                fb.score_buyer_strength or 0.0,
                fb.score_cert_compatibility or 0.0
            ]
            X.append(features)
            y.append(1 if fb.decision == 'accept' else 0)
        
        X = np.array(X)
        y = np.array(y)
        
        # Initialize or update model
        if self.model is None:
            self.model = SGDClassifier(
                loss='log_loss',  # Logistic regression
                penalty='l2',
                alpha=0.001,
                max_iter=1000,
                random_state=42
            )
            self.model.fit(X, y)
        else:
            # Incremental update
            self.model.partial_fit(X, y, classes=[0, 1])
        
        return self.model
    
    def predict_probability(self, component_scores: Dict[str, float]) -> float:
        """Predict acceptance probability for a buyer."""
        if self.model is None:
            return 0.5  # Neutral if model not trained
        
        features = [
            component_scores.get('industry_match', 0.0),
            component_scores.get('geo_fit', 0.0),
            component_scores.get('capacity_match', 0.0),
            component_scores.get('buyer_strength', 0.0),
            component_scores.get('cert_compatibility', 0.0)
        ]
        
        X = np.array([features])
        proba = self.model.predict_proba(X)[0][1]  # Probability of accept
        
        return float(proba)
    
    def blend_scores(
        self,
        rule_based_score: float,
        ml_probability: float,
        blend_weight: float = 0.3
    ) -> float:
        """
        Blend rule-based score with ML prediction.
        
        Default: 70% rule-based + 30% ML (same as main hybrid scoring)
        """
        blended = (1 - blend_weight) * rule_based_score + blend_weight * ml_probability
        return blended
