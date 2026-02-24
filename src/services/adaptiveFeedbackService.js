/**
 * Adaptive Feedback Service
 * 
 * Integrates with the adaptive feedback loop API to:
 * - Send swipe decisions to the backend
 * - Receive updated weight preferences
 * - Get re-ranked buyer lists in real-time
 * - Load and persist exporter preferences
 * 
 * Used by EnhancedMatchEngine and MobileMatchEngine for personalized matching.
 */

const BASE_URL = 'http://localhost:8000';

/**
 * Get authentication token from localStorage
 */
const getAuthToken = () => {
  return localStorage.getItem('exportify_token') || localStorage.getItem('authToken') || null;
};

/**
 * Get current exporter's adaptive weight preferences
 * Loads on session start to apply personalized scoring
 */
export const getExporterPreferences = async () => {
  const token = getAuthToken();
  if (!token) {
    console.warn('No auth token found - using default weights');
    return null;
  }

  try {
    const response = await fetch(`${BASE_URL}/api/exporter-preferences`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    if (response.ok) {
      const data = await response.json();
      return data;
    } else {
      console.error('Failed to load exporter preferences:', response.status);
      return null;
    }
  } catch (error) {
    console.error('Error loading exporter preferences:', error);
    return null;
  }
};

/**
 * Send swipe feedback to adaptive engine
 * 
 * @param {Object} feedbackData - Swipe feedback data
 * @param {string} feedbackData.buyer_id - Unique buyer identifier
 * @param {string} feedbackData.decision - 'accept', 'reject', or 'skip'
 * @param {Object} feedbackData.buyer_data - Full buyer object
 * @param {Object} feedbackData.component_scores - Component score breakdown
 * @param {number} feedbackData.final_score - Overall match score (0-1)
 * @param {number} feedbackData.rank_position - Position in ranked list (1-indexed)
 * @param {Array} feedbackData.remaining_buyers - Buyers still in queue
 * 
 * @returns {Promise<Object>} { success, new_weights, re_ranked_buyers, interaction_count }
 */
export const sendSwipeFeedback = async (feedbackData) => {
  const token = getAuthToken();
  if (!token) {
    console.warn('No auth token - skipping adaptive feedback');
    return { success: false, message: 'Authentication required' };
  }

  try {
    const response = await fetch(`${BASE_URL}/api/adaptive-feedback`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(feedbackData)
    });

    if (response.ok) {
      const data = await response.json();
      return data;
    } else {
      const error = await response.json();
      console.error('Adaptive feedback failed:', error);
      return { success: false, message: error.message || 'Unknown error' };
    }
  } catch (error) {
    console.error('Error sending adaptive feedback:', error);
    return { success: false, message: error.message };
  }
};

/**
 * Reset exporter preferences to default balanced weights
 */
export const resetExporterPreferences = async () => {
  const token = getAuthToken();
  if (!token) {
    return { success: false, message: 'Authentication required' };
  }

  try {
    const response = await fetch(`${BASE_URL}/api/exporter-preferences/reset`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    if (response.ok) {
      const data = await response.json();
      return data;
    } else {
      return { success: false, message: 'Failed to reset preferences' };
    }
  } catch (error) {
    console.error('Error resetting preferences:', error);
    return { success: false, message: error.message };
  }
};

/**
 * Get feedback analytics and learning progress
 */
export const getFeedbackAnalytics = async () => {
  const token = getAuthToken();
  if (!token) {
    return null;
  }

  try {
    const response = await fetch(`${BASE_URL}/api/feedback-analytics`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    if (response.ok) {
      const data = await response.json();
      return data;
    } else {
      return null;
    }
  } catch (error) {
    console.error('Error loading feedback analytics:', error);
    return null;
  }
};

/**
 * Extract component scores from buyer match data
 * Helper function to prepare data for adaptive feedback
 * 
 * @param {Object} buyer - Buyer object with match_components
 * @returns {Object} Component score dictionary
 */
export const extractComponentScores = (buyer) => {
  const components = buyer.match_components || {};
  
  return {
    industry_match: components.industry_compatibility || components.industry_match || 0.0,
    geo_fit: components.geographic_fit || components.geo_fit || 0.0,
    capacity_match: components.capacity_compatibility || components.capacity_match || 0.0,
    buyer_strength: components.buyer_strength_score || components.buyer_strength || 0.0,
    cert_compatibility: components.certification_compatibility || components.cert_compatibility || 0.0
  };
};

/**
 * Apply adaptive weights to a buyer list
 * Recalculates scores using personalized weights
 * 
 * @param {Array} buyers - List of buyer objects
 * @param {Object} weights - Weight dictionary from exporter preferences
 * @returns {Array} Buyers with updated scores, sorted descending
 */
export const applyAdaptiveWeights = (buyers, weights) => {
  if (!weights || !buyers || buyers.length === 0) {
    return buyers;
  }

  const reScored = buyers.map(buyer => {
    const components = extractComponentScores(buyer);
    
    // Calculate weighted sum
    let weightedScore = 0.0;
    weightedScore += weights.industry_match * components.industry_match;
    weightedScore += weights.geo_fit * components.geo_fit;
    weightedScore += weights.capacity_match * components.capacity_match;
    weightedScore += weights.buyer_strength * components.buyer_strength;
    weightedScore += weights.cert_compatibility * components.cert_compatibility;
    
    // Apply risk and volatility adjustments if available
    const riskMult = buyer.risk_multiplier || buyer.risk_adjustment_factor || 1.0;
    const volMult = buyer.volatility_multiplier || buyer.volatility_score || 1.0;
    
    const adjustedScore = weightedScore * riskMult * volMult;
    
    // Logistic normalization (same as backend)
    const normalizedScore = 1.0 / (1.0 + Math.exp(-5 * (adjustedScore - 0.5)));
    
    return {
      ...buyer,
      match_score: normalizedScore,
      _adaptive_weights_applied: true,
      _original_score: buyer.match_score  // Keep original for comparison
    };
  });

  // Sort descending by match_score
  reScored.sort((a, b) => (b.match_score || 0) - (a.match_score || 0));
  
  return reScored;
};

/**
 * Initialize adaptive feedback for a match session
 * Loads exporter preferences and applies to initial buyer list
 * 
 * @param {Array} buyers - Initial buyer list
 * @returns {Promise<Object>} { buyers, weights, preferences }
 */
export const initializeAdaptiveSession = async (buyers) => {
  try {
    const preferences = await getExporterPreferences();
    
    if (!preferences || !preferences.weights) {
      // No preferences found, return original buyers
      return {
        buyers: buyers,
        weights: null,
        preferences: null,
        adaptive_enabled: false
      };
    }

    // Apply adaptive weights to initial buyer list
    const rankedBuyers = applyAdaptiveWeights(buyers, preferences.weights);
    
    console.log(`Adaptive weights loaded. Interaction count: ${preferences.interaction_count}`);
    
    return {
      buyers: rankedBuyers,
      weights: preferences.weights,
      preferences: preferences,
      adaptive_enabled: true
    };
  } catch (error) {
    console.error('Error initializing adaptive session:', error);
    return {
      buyers: buyers,
      weights: null,
      preferences: null,
      adaptive_enabled: false
    };
  }
};

/**
 * Process swipe and update remaining buyers in real-time
 * 
 * @param {Object} swipeData - Swipe decision data
 * @param {Array} remainingBuyers - Buyers still in the queue
 * @returns {Promise<Array>} Updated and re-ranked buyer list
 */
export const processSwipeAndRerank = async (swipeData, remainingBuyers) => {
  const token = getAuthToken();
  
  // If not authenticated, just return remaining buyers unchanged
  if (!token) {
    return remainingBuyers;
  }

  try {
    const feedbackData = {
      ...swipeData,
      remaining_buyers: remainingBuyers
    };

    const result = await sendSwipeFeedback(feedbackData);
    
    if (result.success && result.re_ranked_buyers) {
      console.log(`Weights updated after ${swipeData.decision}. New ranking applied.`);
      return result.re_ranked_buyers;
    } else {
      // If feedback failed, return original list
      return remainingBuyers;
    }
  } catch (error) {
    console.error('Error processing swipe feedback:', error);
    return remainingBuyers;
  }
};

/**
 * Get weight change visualization data
 * Useful for displaying learning progress in UI
 * 
 * @param {Object} preferences - Exporter preference object
 * @returns {Array} Array of weight snapshots over time
 */
export const getWeightEvolution = (preferences) => {
  if (!preferences || !preferences.weight_history) {
    return [];
  }

  return preferences.weight_history.map((snapshot, index) => ({
    interaction: snapshot.interaction_count || index + 1,
    timestamp: snapshot.timestamp,
    decision: snapshot.decision,
    weights: snapshot.weights
  }));
};

/**
 * Calculate component importance based on weight changes
 * Shows which components the exporter cares about most
 * 
 * @param {Object} currentWeights - Current weight distribution
 * @param {Object} defaultWeights - Default balanced weights
 * @returns {Array} Components sorted by importance increase
 */
export const calculateComponentImportance = (currentWeights, defaultWeights = {
  industry_match: 0.25,
  geo_fit: 0.20,
  capacity_match: 0.18,
  buyer_strength: 0.25,
  cert_compatibility: 0.12
}) => {
  if (!currentWeights) {
    return [];
  }

  const components = Object.keys(currentWeights).map(key => ({
    name: key,
    current_weight: currentWeights[key],
    default_weight: defaultWeights[key] || 0.20,
    change: currentWeights[key] - (defaultWeights[key] || 0.20),
    change_percent: ((currentWeights[key] - (defaultWeights[key] || 0.20)) / (defaultWeights[key] || 0.20)) * 100
  }));

  // Sort by change (descending) - shows what exporter values more
  components.sort((a, b) => b.change - a.change);
  
  return components;
};

export default {
  getExporterPreferences,
  sendSwipeFeedback,
  resetExporterPreferences,
  getFeedbackAnalytics,
  extractComponentScores,
  applyAdaptiveWeights,
  initializeAdaptiveSession,
  processSwipeAndRerank,
  getWeightEvolution,
  calculateComponentImportance
};
