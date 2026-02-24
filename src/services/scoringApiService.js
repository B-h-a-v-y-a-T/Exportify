/**
 * Scoring API Service
 * 
 * This service connects the React frontend to the Python Flask API
 * for real-time buyer scoring and matchmaking intelligence.
 */

const API_BASE_URL = 'http://localhost:5000/api'

/**
 * Generic API call handler with error handling
 */
const apiCall = async (endpoint, options = {}) => {
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      },
      ...options
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.message || `API Error: ${response.status}`)
    }

    return await response.json()
  } catch (error) {
    console.error(`API call failed for ${endpoint}:`, error)
    throw error
  }
}

/**
 * Check API health status
 */
export const checkHealth = async () => {
  return await apiCall('/health')
}

/**
 * Get all scored buyers with optional filters
 * 
 * @param {Object} filters - Filter options
 * @param {number} filters.limit - Number of buyers to return
 * @param {number} filters.min_score - Minimum final score (0-1)
 * @param {string} filters.country - Filter by country
 * @param {string} filters.industry - Filter by industry
 * @param {string} filters.sort - Sort by field
 * @returns {Promise<Object>} - Buyers list and metadata
 */
export const getBuyers = async (filters = {}) => {
  const queryParams = new URLSearchParams()
  
  if (filters.limit) queryParams.append('limit', filters.limit)
  if (filters.min_score) queryParams.append('min_score', filters.min_score)
  if (filters.country) queryParams.append('country', filters.country)
  if (filters.industry) queryParams.append('industry', filters.industry)
  if (filters.sort) queryParams.append('sort', filters.sort)
  
  const query = queryParams.toString()
  return await apiCall(`/buyers${query ? '?' + query : ''}`)
}

/**
 * Get top N buyers by score
 * 
 * @param {number} n - Number of top buyers to return
 * @returns {Promise<Object>} - Top buyers list
 */
export const getTopBuyers = async (n = 10) => {
  return await apiCall(`/buyers/top?n=${n}`)
}

/**
 * Get detailed information for a specific buyer
 * 
 * @param {string} buyerId - Buyer ID
 * @returns {Promise<Object>} - Detailed buyer information
 */
export const getBuyerDetails = async (buyerId) => {
  return await apiCall(`/buyers/${buyerId}`)
}

/**
 * Get score explanation for a specific buyer
 * 
 * @param {string} buyerId - Buyer ID
 * @returns {Promise<Object>} - Score breakdown and explanation
 */
export const explainBuyerScore = async (buyerId) => {
  return await apiCall(`/buyers/${buyerId}/explain`)
}

/**
 * Get detailed explainability for a specific buyer
 * Uses the deterministic explainability engine to generate
 * comprehensive, transparent explanations with drivers and penalties
 * 
 * @param {string} buyerId - Buyer ID
 * @returns {Promise<Object>} - Detailed explanation with drivers, penalties, and assessment
 */
export const explainBuyerScoreDetailed = async (buyerId) => {
  return await apiCall(`/buyers/${buyerId}/explain/detailed`)
}

/**
 * Get overall statistics about scored dataset
 * 
 * @returns {Promise<Object>} - Statistics and distributions
 */
export const getStatistics = async () => {
  return await apiCall('/statistics')
}

/**
 * Trigger a refresh of the scoring dataset
 * 
 * @returns {Promise<Object>} - Refresh status
 */
export const refreshScores = async () => {
  return await apiCall('/refresh', { method: 'POST' })
}

/**
 * Upload buyer dataset and get it scored by backend
 * 
 * @param {Array} buyers - Array of buyer records from uploaded file
 * @param {Object} exporterConfig - Optional exporter preferences
 * @param {string} token - Optional authentication token
 * @returns {Promise<Object>} - Upload and scoring status
 */
export const uploadAndScoreDataset = async (buyers, exporterConfig = null, token = null) => {
  const body = {
    buyers: buyers,
    exporter_config: exporterConfig || {
      exporter_capacity_min: 20,
      exporter_capacity_max: 80,
      preferred_countries: ['USA', 'Germany', 'Japan'],
      preferred_industries: ['Electronics', 'Automotive', 'Pharma']
    }
  }
  
  const headers = {
    'Content-Type': 'application/json'
  }
  
  // Add authentication token if provided
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }
  
  return await apiCall('/upload', {
    method: 'POST',
    headers,
    body: JSON.stringify(body)
  })
}

/**
 * Convert buyer data from API to Match Engine format
 * 
 * @param {Object} buyer - Buyer from API
 * @returns {Object} - Formatted match for UI
 */
export const convertBuyerToMatch = (buyer) => {
  // DEBUG: Log incoming buyer structure to catch undefined fields
  console.log('🔍 convertBuyerToMatch called with:', {
    Buyer_ID: buyer.Buyer_ID,
    hasRevenue: buyer.Revenue_Size_USD !== undefined,
    hasAvgOrderTons: buyer.Avg_Order_Tons !== undefined,
    hasFinalScore: buyer.Final_Score !== undefined,
    keys: Object.keys(buyer)
  })
  
  // Calculate match percentage (Final_Score is 0-1, convert to 0-100)
  // Round to 3 decimal places to prevent floating-point display issues
  const matchScore = Number(((buyer.Final_Score || 0) * 100).toFixed(3))
  
  // Determine intent level
  const intentLevel = buyer.Intent_Score >= 80 ? 'hot' :
                      buyer.Intent_Score >= 60 ? 'warm' : 'cold'
  
  // Calculate breakdown for UI (normalize to 100)
  const breakdown = {
    productCompatibility: Math.round((buyer.Intent_Block || 0) * 35),
    geographyFit: Math.round((buyer.Strategic_Fit_Score || 0) * 20),
    tradeMomentum: Math.round((buyer.Alignment_Score || 0) * 25),
    buyerIntent: Math.round((buyer.Intent_Score || 0) / 100 * 20)
  }
  
  // === AUDIT LOGGING: Intent Calculation ===
  // Uncomment to trace "High Buyer Intent" percentage calculation
  /*
  console.log('=== INTENT CALCULATION AUDIT ===');
  console.log('Buyer ID:', buyer.Buyer_ID);
  console.log('Raw Intent_Score:', buyer.Intent_Score);
  console.log('Intent_Block (includes momentum):', buyer.Intent_Block);
  console.log('Momentum_Consistency_Score:', buyer.Momentum_Consistency_Score || 'N/A');
  console.log('');
  console.log('Intent_Block Formula:');
  console.log('  = 0.7 * Intent_Score + 0.3 * Momentum');
  if (buyer.Momentum_Consistency_Score) {
    const calculatedBlock = 0.7 * buyer.Intent_Score + 0.3 * buyer.Momentum_Consistency_Score;
    console.log('  = 0.7 *', buyer.Intent_Score.toFixed(3), '+ 0.3 *', buyer.Momentum_Consistency_Score.toFixed(3));
    console.log('  =', calculatedBlock.toFixed(4));
    console.log('  (Actual Intent_Block:', buyer.Intent_Block.toFixed(4), ')');
  }
  console.log('');
  console.log('Weighted Contribution (for UI display):');
  console.log('  Weight: 0.45 (45% of final score)');
  const contribution = 0.45 * buyer.Intent_Block;
  console.log('  Contribution = 0.45 * Intent_Block');
  console.log('  = 0.45 *', buyer.Intent_Block.toFixed(4));
  console.log('  =', contribution.toFixed(4));
  console.log('  Display = ', Math.round(contribution * 1000) / 10, '%');
  console.log('  (This is "High Buyer Intent" in explainability)');
  console.log('================================\n');
  */
  
  // Calculate signal scores for consistent display (3 decimal places)
  const signalScores = [
    {
      type: 'product',
      label: 'Product Match',
      score: Number(((buyer.Intent_Block || 0) * 100).toFixed(3))
    },
    {
      type: 'geography',
      label: 'Geography Alignment',
      score: Number(((buyer.Strategic_Fit_Score || 0) * 100).toFixed(3))
    },
    {
      type: 'momentum',
      label: 'Trade Momentum',
      score: Number(((buyer.Alignment_Score || 0) * 100).toFixed(3))
    },
    {
      type: 'activity',
      label: 'Buyer Activity',
      score: Number((buyer.Intent_Score || 0).toFixed(3))
    }
  ]
  
  return {
    id: buyer.Buyer_ID,
    Buyer_ID: buyer.Buyer_ID,
    
    // Match score
    matchScore: matchScore,
    matchConfidence: matchScore,
    
    // Desktop MatchEngine format - Exporter section
    exporter: {
      name: 'Your Export Business',
      location: 'Your Location',
      products: buyer.Industry + ' Products',
      capacity: (buyer.Avg_Order_Tons && buyer.Avg_Order_Tons > 0.1) 
        ? `${Math.round(buyer.Avg_Order_Tons * 1.2)} tons/month` 
        : 'Flexible',
      certifications: ['ISO 9001', 'Quality Certified']
    },
    
    // Desktop MatchEngine format - Buyer section
    buyer: {
      name: buyer.Buyer_ID,
      location: `${getCountryCity(buyer.Country)}, ${buyer.Country}`,
      seeking: buyer.Industry,
      volume: (buyer.Avg_Order_Tons && buyer.Avg_Order_Tons > 0.1) 
        ? `${Math.round(buyer.Avg_Order_Tons)} tons/month` 
        : 'Negotiable',
      budget: formatCurrency(buyer.Revenue_Size_USD)
    },
    
    // Company info (old format for compatibility)
    buyerCompany: buyer.Buyer_ID,
    buyerCountry: buyer.Country,
    buyerFlag: getCountryFlag(buyer.Country),
    buyerCity: getCountryCity(buyer.Country),
    
    // Company info (EnhancedMatchEngine format)
    company: buyer.Buyer_ID,
    flag: getCountryFlag(buyer.Country),
    location: `${getCountryCity(buyer.Country)}, ${buyer.Country}`,
    
    // Exporter info
    exporterProduct: 'Your Export Product',
    exporterCountry: 'Your Country',
    exporterFlag: '🌍',
    exporterCity: 'Your City',
    
    // Business details
    industry: buyer.Industry,
    orderVolume: (buyer.Avg_Order_Tons && buyer.Avg_Order_Tons > 0.1) 
      ? `${safeToFixed(buyer.Avg_Order_Tons, 0)} tons/month` 
      : 'Negotiable',
    importVolume: (buyer.Avg_Order_Tons && buyer.Avg_Order_Tons > 0.1) 
      ? `${safeToFixed(buyer.Avg_Order_Tons, 0)} tons/month` 
      : 'Negotiable',
    revenue: formatCurrency(buyer.Revenue_Size_USD),
    teamSize: buyer.Team_Size || 0,
    seeking: buyer.Industry,
    budget: formatCurrency(buyer.Revenue_Size_USD),
    
    // Credentials
    certification: buyer.Good_Payment_History ? 'ISO 9001' : 'None',
    paymentHistory: buyer.Good_Payment_History ? 'Excellent' : 'Fair',
    responseTime: buyer.Prompt_Response ? '< 24h' : '1-3 days',
    
    // Intent and activity
    intentLevel: intentLevel,
    aiIntent: intentLevel,
    Intent_Score: Number((buyer.Intent_Score || 0).toFixed(3)),
    intentScore: Number((buyer.Intent_Score || 0).toFixed(3)),
    lastActive: '2 hours ago',
    lastActivity: '2 hours ago',
    growth: [65, 72, 68, 75, 82, 88],
    growthTrend: [65, 72, 68, 75, 82, 88],
    
    // Signals for multiple display formats
    signals: signalScores,
    
    breakdown: breakdown,
    
    compatibility: {
      productFit: Number(((buyer.Intent_Block || 0) * 100).toFixed(3)),
      geographyFit: Number(((buyer.Strategic_Fit_Score || 0) * 100).toFixed(3)),
      growthMomentum: Number(((buyer.Alignment_Score || 0) * 100).toFixed(3)),
      tradeFrequency: Number(((buyer.Size_Compatibility_Score || 0) * 100).toFixed(3))
    },
    
    // Store raw data for detailed views
    _raw: buyer
  }
}

/**
 * Get country flag emoji
 */
const getCountryFlag = (country) => {
  const flags = {
    'USA': '🇺🇸',
    'Germany': '🇩🇪',
    'China': '🇨🇳',
    'India': '🇮🇳',
    'Brazil': '🇧🇷',
    'Japan': '🇯🇵',
    'UK': '🇬🇧',
    'France': '🇫🇷',
    'Canada': '🇨🇦',
    'Australia': '🇦🇺',
    'Singapore': '🇸🇬',
    'UAE': '🇦🇪',
    'South Korea': '🇰🇷',
    'Netherlands': '🇳🇱',
    'Kenya': '🇰🇪'
  }
  return flags[country] || '🌍'
}

/**
 * Get country capital/major city
 */
const getCountryCity = (country) => {
  const cities = {
    'USA': 'New York',
    'Germany': 'Berlin',
    'China': 'Shanghai',
    'India': 'Mumbai',
    'Brazil': 'São Paulo',
    'Japan': 'Tokyo',
    'UK': 'London',
    'France': 'Paris',
    'Canada': 'Toronto',
    'Australia': 'Sydney',
    'Singapore': 'Singapore',
    'UAE': 'Dubai',
    'South Korea': 'Seoul',
    'Netherlands': 'Amsterdam',
    'Kenya': 'Nairobi'
  }
  return cities[country] || 'Unknown'
}

/**
 * Format currency in USD (null-safe)
 * Returns "Negotiable" for $0 or invalid values
 */
const formatCurrency = (amount) => {
  if (amount === undefined || amount === null || isNaN(amount)) {
    console.warn('⚠️ formatCurrency received invalid value:', amount)
    return 'Negotiable'
  }
  const numAmount = Number(amount)
  
  // Show "Negotiable" for $0 or very small amounts (< $1)
  if (numAmount < 1) {
    return 'Negotiable'
  }
  
  if (numAmount >= 1000000) {
    return `$${(numAmount / 1000000).toFixed(1)}M`
  } else if (numAmount >= 1000) {
    return `$${(numAmount / 1000).toFixed(0)}K`
  }
  return `$${numAmount.toFixed(0)}`
}

/**
 * Format percentage (null-safe)
 */
const formatPercentage = (value) => {
  if (value === undefined || value === null || isNaN(value)) {
    console.warn('⚠️ formatPercentage received invalid value:', value)
    return '0%'
  }
  return (Number(value) * 100).toFixed(1) + '%'
}

/**
 * Safe toFixed wrapper
 */
const safeToFixed = (value, decimals = 0) => {
  if (value === undefined || value === null || isNaN(value)) {
    return '0'
  }
  return Number(value).toFixed(decimals)
}

/**
 * Load matches for Match Engine
 * 
 * @param {number} limit - Number of matches to load
 * @returns {Promise<Array>} - Array of formatted matches
 */
export const loadMatches = async (limit = 50) => {
  try {
    const response = await getBuyers({ limit, sort: 'Final_Score' })
    return response.buyers.map(convertBuyerToMatch)
  } catch (error) {
    console.error('Failed to load matches:', error)
    // Return empty array on failure
    return []
  }
}

/**
 * Get dashboard statistics
 */
export const getDashboardStats = async () => {
  try {
    const [stats, topBuyers] = await Promise.all([
      getStatistics(),
      getTopBuyers(5)
    ])
    
    return {
      totalBuyers: stats.total_buyers,
      highIntentBuyers: stats.score_distribution.excellent + stats.score_distribution.good,
      averageScore: stats.score_statistics.mean,
      topBuyers: topBuyers.top_buyers,
      scoreDistribution: stats.score_distribution,
      countries: stats.countries,
      industries: stats.industries
    }
  } catch (error) {
    console.error('Failed to get dashboard stats:', error)
    return null
  }
}

/**
 * ============================================================================
 * EXPORTER-CENTRIC MATCHMAKING API FUNCTIONS
 * ============================================================================
 */

/**
 * Get all exporter profiles
 * @returns {Promise<Object>} - List of exporter profiles
 */
export const getExporters = async () => {
  return await apiCall('/exporters')
}

/**
 * Get specific exporter profile details
 * @param {string} exporterId - Exporter ID
 * @returns {Promise<Object>} - Exporter profile details
 */
export const getExporterProfile = async (exporterId) => {
  return await apiCall(`/exporters/${exporterId}`)
}

/**
 * Create or update an exporter profile
 * @param {Object} profile - Exporter profile data
 * @returns {Promise<Object>} - Created/updated profile
 */
export const createOrUpdateExporter = async (profile) => {
  return await apiCall('/exporters', {
    method: 'POST',
    body: JSON.stringify(profile)
  })
}

/**
 * Generate personalized matches for a specific exporter
 * @param {string} exporterId - Exporter ID
 * @param {number} topN - Number of matches to return
 * @returns {Promise<Object>} - Personalized match results
 */
export const getExporterMatches = async (exporterId, topN = 50) => {
  try {
    const response = await apiCall(`/exporters/${exporterId}/matches?top_n=${topN}`, {
      method: 'POST'
    })
    
    // Convert matches to UI format with industry-adaptive scoring
    if (response.matches && Array.isArray(response.matches)) {
      response.matches = response.matches.map(match => {
        // Create base match from buyer data with safe defaults
        const baseMatch = convertBuyerToMatch({
          Buyer_ID: match.buyer_id,
          Country: match.country,
          Industry: match.industry,
          Avg_Order_Tons: match.avg_order_tons || 0,
          Intent_Block: match.buyer_scores?.intent_block || 0,
          Credibility_Score: match.buyer_scores?.credibility || 0,
          Trend_Index: match.buyer_scores?.trend_index || 0,
          Risk_Index: match.buyer_scores?.risk_index || 0,
          Final_Score: match.buyer_scores?.final_score || 0,
          Intent_Score: (match.buyer_scores?.intent_block || 0) * 100,
          // Provide defaults for missing fields that convertBuyerToMatch expects
          Revenue_Size_USD: match.buyer_scores?.revenue || 0,
          Team_Size: 0,
          Good_Payment_History: false,
          Prompt_Response: false,
          Strategic_Fit_Score: match.compatibility?.geographic || 0,
          Alignment_Score: match.compatibility?.capacity || 0,
          Size_Compatibility_Score: match.compatibility?.capacity || 0
        })
        
        // Override with industry-adaptive exporter match score
        return {
          ...baseMatch,
          // Use exporter match score as primary score (3 decimal places)
          matchScore: Number((match.match_percentage || 0).toFixed(3)),
          matchConfidence: Number((match.match_percentage || 0).toFixed(3)),
          exporterMatchScore: match.match_score,
          exporterMatchPercentage: Number((match.match_percentage || 0).toFixed(3)),
          compatibility: match.compatibility,
          // Buyer info for display
          buyer: {
            name: match.buyer_id,
            location: match.country,
            seeking: match.industry,
            volume: `${safeToFixed(match.avg_order_tons, 0)} tons`,
            budget: 'Contact for details'
          },
          // Industry-adaptive compatibility breakdown (3 decimal places)
          signals: [
            { type: 'industry', label: 'Industry Match', score: Number(((match.compatibility?.industry || 0) * 100).toFixed(3)) },
            { type: 'geography', label: 'Geography Fit', score: Number(((match.compatibility?.geographic || 0) * 100).toFixed(3)) },
            { type: 'capacity', label: 'Capacity Match', score: Number(((match.compatibility?.capacity || 0) * 100).toFixed(3)) },
            { type: 'strength', label: 'Buyer Strength', score: Number(((match.compatibility?.buyer_strength || 0) * 100).toFixed(3)) }
          ]
        }
      })
    }
    
    return response
  } catch (error) {
    console.error('Failed to get exporter matches:', error)
    throw error
  }
}

/**
 * Get explanation for why a specific buyer matches an exporter
 * @param {string} exporterId - Exporter ID
 * @param {string} buyerId - Buyer ID
 * @returns {Promise<Object>} - Match explanation
 */
export const explainExporterMatch = async (exporterId, buyerId) => {
  return await apiCall(`/exporters/${exporterId}/matches/${buyerId}/explain`)
}

export default {
  checkHealth,
  getBuyers,
  getTopBuyers,
  getBuyerDetails,
  explainBuyerScore,
  explainBuyerScoreDetailed,
  getStatistics,
  refreshScores,
  loadMatches,
  getDashboardStats,
  convertBuyerToMatch,
  // Exporter matchmaking
  getExporters,
  getExporterProfile,
  createOrUpdateExporter,
  getExporterMatches,
  explainExporterMatch
}
