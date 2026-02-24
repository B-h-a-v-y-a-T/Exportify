/**
 * Buyer Interaction Service
 * Manages watchlist, accepted, and rejected buyers with DUAL persistence:
 * 1. Backend database (when authenticated)
 * 2. localStorage fallback (always works)
 */

const API_URL = 'http://localhost:8000'
const STORAGE_KEY = 'buyer_interactions'

/**
 * Get authentication token from localStorage
 * Checks both possible token keys
 */
const getAuthToken = () => {
  return localStorage.getItem('exportify_token') || localStorage.getItem('authToken')
}

// ========== LOCAL STORAGE HELPERS ==========

const getLocalInteractions = () => {
  try {
    const data = localStorage.getItem(STORAGE_KEY)
    return data ? JSON.parse(data) : { watchlist: [], accepted: [], rejected: [] }
  } catch {
    return { watchlist: [], accepted: [], rejected: [] }
  }
}

const saveLocalInteractions = (interactions) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(interactions))
  } catch (e) {
    console.warn('Failed to save to localStorage:', e)
  }
}

const addLocalInteraction = (buyer, type) => {
  const interactions = getLocalInteractions()
  const buyerId = buyer.Buyer_ID || buyer.id || buyer.Buyer_Name || buyer.buyerName
  
  // Check if already exists
  const existing = interactions[type]?.find(b => {
    const id = b.Buyer_ID || b.id || b.Buyer_Name || b.buyerName
    return id === buyerId
  })
  
  if (!existing) {
    if (!interactions[type]) interactions[type] = []
    interactions[type].push({
      ...buyer,
      _savedAt: new Date().toISOString(),
      _interactionType: type
    })
    saveLocalInteractions(interactions)
    console.log(`💾 Saved to localStorage: ${buyer.Buyer_Name || buyer.buyerName} → ${type}`)
  }
  return !existing
}

const removeLocalInteraction = (buyerId, type) => {
  const interactions = getLocalInteractions()
  if (interactions[type]) {
    interactions[type] = interactions[type].filter(b => {
      const id = b.Buyer_ID || b.id || b.Buyer_Name || b.buyerName
      return id !== buyerId
    })
    saveLocalInteractions(interactions)
  }
}

// ========== BACKEND API CALLS ==========

/**
 * Get all buyer interactions for the current user
 */
export const getBuyerInteractions = async (interactionType = null) => {
  const token = getAuthToken()
  
  // Try backend first
  if (token) {
    try {
      const url = interactionType 
        ? `${API_URL}/api/buyer-interactions?interaction_type=${interactionType}`
        : `${API_URL}/api/buyer-interactions`

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      })

      if (response.ok) {
        const data = await response.json()
        if (data.interactions && data.interactions.length > 0) {
          console.log(`✅ Backend: Loaded ${data.interactions.length} ${interactionType || 'all'} interactions`)
          return data
        }
      }
    } catch (error) {
      console.warn('Backend fetch failed, using localStorage:', error.message)
    }
  }
  
  // Fallback to localStorage
  const local = getLocalInteractions()
  if (interactionType) {
    const items = local[interactionType] || []
    console.log(`📦 localStorage: Loaded ${items.length} ${interactionType} interactions`)
    return { 
      success: true, 
      interactions: items.map((b, i) => ({
        id: i + 1,
        buyer_data: b,
        buyer_name: b.Buyer_Name || b.buyerName || 'Unknown',
        added_at: b._savedAt || new Date().toISOString(),
        outreach_status: b.outreachStatus || 'pending',
        interaction_type: interactionType
      }))
    }
  }
  
  // Return all types
  const all = [...(local.watchlist || []), ...(local.accepted || []), ...(local.rejected || [])]
  return {
    success: true,
    interactions: all.map((b, i) => ({
      id: i + 1,
      buyer_data: b,
      buyer_name: b.Buyer_Name || b.buyerName || 'Unknown',
      added_at: b._savedAt || new Date().toISOString(),
      outreach_status: b.outreachStatus || 'pending',
      interaction_type: b._interactionType || 'unknown'
    }))
  }
}

/**
 * Add a buyer interaction (saves to BOTH backend AND localStorage)
 */
export const addBuyerInteraction = async (buyer, interactionType) => {
  // Always save to localStorage first (instant, reliable)
  addLocalInteraction(buyer, interactionType)
  
  // Then try backend
  const token = getAuthToken()
  if (token) {
    try {
      const response = await fetch(`${API_URL}/api/buyer-interactions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          buyer_name: buyer.Buyer_Name || buyer.buyerName || 'Unknown',
          buyer_company: buyer.Company || buyer.company || buyer.Buyer_Name,
          buyer_country: buyer.Country || buyer.country,
          buyer_industry: buyer.Industry || buyer.industry,
          interaction_type: interactionType,
          match_confidence: buyer.Match_Confidence || buyer.matchConfidence || buyer.Final_Score,
          buyer_data: buyer,
          outreach_status: interactionType === 'accepted' ? 'pending' : undefined
        })
      })

      if (response.ok) {
        const result = await response.json()
        console.log(`✅ Backend: Saved ${interactionType} - ${buyer.Buyer_Name || buyer.buyerName}`)
        return result
      }
    } catch (error) {
      console.warn('Backend save failed (localStorage backup active):', error.message)
    }
  }

  return { success: true, message: `Saved to localStorage: ${interactionType}` }
}

/**
 * Remove a buyer interaction
 */
export const removeBuyerInteraction = async (interactionId) => {
  const token = getAuthToken()
  if (token) {
    try {
      const response = await fetch(`${API_URL}/api/buyer-interactions/${interactionId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      })
      if (response.ok) return await response.json()
    } catch (error) {
      console.warn('Backend delete failed:', error.message)
    }
  }
  return { success: true }
}

// ========== CONVENIENCE HELPERS ==========

export const getWatchlist = async () => {
  const result = await getBuyerInteractions('watchlist')
  return result.interactions || []
}

export const getAcceptedBuyers = async () => {
  const result = await getBuyerInteractions('accepted')
  return result.interactions || []
}

export const getRejectedBuyers = async () => {
  const result = await getBuyerInteractions('rejected')
  return result.interactions || []
}

export const addToWatchlist = async (buyer) => {
  return await addBuyerInteraction(buyer, 'watchlist')
}

export const acceptBuyer = async (buyer) => {
  return await addBuyerInteraction(buyer, 'accepted')
}

export const rejectBuyer = async (buyer) => {
  return await addBuyerInteraction(buyer, 'rejected')
}

/**
 * Get all processed buyer IDs (accepted + rejected + watchlisted)
 * Used to filter already-seen buyers from the discover list
 */
export const getProcessedBuyerIds = async () => {
  const [watchlist, accepted, rejected] = await Promise.all([
    getWatchlist(),
    getAcceptedBuyers(),
    getRejectedBuyers()
  ])
  
  const allProcessed = [...watchlist, ...accepted, ...rejected]
  const ids = new Set()
  
  allProcessed.forEach(item => {
    const buyer = item.buyer_data || item
    const id = buyer.Buyer_ID || buyer.id || buyer.Buyer_Name || buyer.buyerName
    if (id) ids.add(id)
    // Also add the name as a fallback identifier
    const name = buyer.Buyer_Name || buyer.buyerName
    if (name) ids.add(name)
  })
  
  return ids
}
