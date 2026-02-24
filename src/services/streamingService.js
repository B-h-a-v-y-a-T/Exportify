/**
 * Streaming Service for Real-time Buyer Data Updates
 * 
 * Simulates real-time updates to buyer intent scores, growth trends,
 * and match confidence. Can be replaced with actual WebSocket/SSE
 * connection when backend is available.
 */

class StreamingService {
  constructor() {
    this.subscribers = new Map()
    this.intervals = new Map()
    this.updateFrequency = 5000 // 5 seconds default
  }

  /**
   * Subscribe to real-time updates for a buyer
   * @param {string} buyerId - Buyer ID to monitor
   * @param {function} callback - Function to call with updates
   * @param {number} frequency - Update frequency in ms (default: 5000)
   * @returns {string} Subscription ID
   */
  subscribe(buyerId, callback, frequency = this.updateFrequency) {
    const subscriptionId = `${buyerId}_${Date.now()}_${Math.random()}`
    
    // Store subscriber
    if (!this.subscribers.has(buyerId)) {
      this.subscribers.set(buyerId, new Map())
    }
    this.subscribers.get(buyerId).set(subscriptionId, callback)
    
    // Start interval for this buyer if not already running
    if (!this.intervals.has(buyerId)) {
      const interval = setInterval(() => {
        this.generateUpdate(buyerId)
      }, frequency)
      this.intervals.set(buyerId, interval)
    }
    
    return subscriptionId
  }

  /**
   * Unsubscribe from updates
   * @param {string} buyerId - Buyer ID
   * @param {string} subscriptionId - Subscription ID to remove
   */
  unsubscribe(buyerId, subscriptionId) {
    if (this.subscribers.has(buyerId)) {
      this.subscribers.get(buyerId).delete(subscriptionId)
      
      // If no more subscribers for this buyer, stop the interval
      if (this.subscribers.get(buyerId).size === 0) {
        this.subscribers.delete(buyerId)
        if (this.intervals.has(buyerId)) {
          clearInterval(this.intervals.get(buyerId))
          this.intervals.delete(buyerId)
        }
      }
    }
  }

  /**
   * Generate simulated update for a buyer
   * @param {string} buyerId - Buyer ID to update
   */
  generateUpdate(buyerId) {
    const update = {
      buyerId,
      timestamp: new Date().toISOString(),
      changes: {}
    }
    
    // Randomly update different fields (10% chance for each)
    if (Math.random() > 0.9) {
      // Intent score drift (-2 to +3 points)
      update.changes.intentScore = Math.floor(Math.random() * 6) - 2
    }
    
    if (Math.random() > 0.92) {
      // Match confidence drift (-1 to +2 points)
      update.changes.matchConfidence = Math.floor(Math.random() * 4) - 1
    }
    
    if (Math.random() > 0.85) {
      // Behavioral signal changes
      const signals = ['Engagement_Spike', 'SalesNav_ProfileVisits', 'DecisionMaker_Change']
      const signal = signals[Math.floor(Math.random() * signals.length)]
      update.changes[signal] = Math.random() > 0.5 ? 1 : 0
    }
    
    if (Math.random() > 0.95) {
      // Risk signal changes
      const riskSignals = ['Tariff_News', 'Currency_Fluctuation', 'StockMarket_Shock']
      const signal = riskSignals[Math.floor(Math.random() * riskSignals.length)]
      update.changes[signal] = Math.random() > 0.7 ? 1 : 0
    }
    
    if (Math.random() > 0.88) {
      // Last active update
      const times = ['just now', '5 min ago', '10 min ago', '30 min ago', '1 hour ago']
      update.changes.lastActive = times[Math.floor(Math.random() * times.length)]
    }
    
    // Only send update if there are actual changes
    if (Object.keys(update.changes).length > 0) {
      this.notifySubscribers(buyerId, update)
    }
  }

  /**
   * Notify all subscribers of an update
   * @param {string} buyerId - Buyer ID
   * @param {object} update - Update data
   */
  notifySubscribers(buyerId, update) {
    if (this.subscribers.has(buyerId)) {
      this.subscribers.get(buyerId).forEach(callback => {
        callback(update)
      })
    }
  }

  /**
   * Subscribe to watchlist updates (higher frequency)
   * @param {array} buyerIds - Array of buyer IDs to monitor
   * @param {function} callback - Function to call with updates
   * @returns {array} Array of subscription IDs
   */
  subscribeToWatchlist(buyerIds, callback) {
    // Higher frequency for watchlist (2 seconds)
    return buyerIds.map(id => this.subscribe(id, callback, 2000))
  }

  /**
   * Unsubscribe from all watchlist updates
   * @param {array} subscriptionIds - Array of subscription IDs
   */
  unsubscribeFromWatchlist(subscriptionIds) {
    subscriptionIds.forEach(id => {
      const [buyerId] = id.split('_')
      this.unsubscribe(buyerId, id)
    })
  }

  /**
   * Generate bulk update for all active buyers
   * Used for dashboard-wide streaming
   * @param {array} activeBuyerIds - Array of active buyer IDs
   * @param {function} callback - Callback for updates
   */
  streamActiveBuyers(activeBuyerIds, callback) {
    // Subscribe to each active buyer
    const subscriptions = activeBuyerIds.map(id => 
      this.subscribe(id, callback, 3000)
    )
    
    // Return cleanup function
    return () => {
      subscriptions.forEach(subId => {
        const [buyerId] = subId.split('_')
        this.unsubscribe(buyerId, subId)
      })
    }
  }

  /**
   * Simulate a major market event affecting multiple buyers
   * @param {array} affectedBuyerIds - Buyers affected by event
   * @param {string} eventType - Type of event ('tariff', 'currency', 'market_shock')
   */
  broadcastMarketEvent(affectedBuyerIds, eventType) {
    const eventUpdate = {
      type: 'market_event',
      event: eventType,
      timestamp: new Date().toISOString(),
      affectedBuyers: affectedBuyerIds.length
    }
    
    affectedBuyerIds.forEach(buyerId => {
      const update = {
        buyerId,
        timestamp: eventUpdate.timestamp,
        changes: {},
        marketEvent: eventType
      }
      
      // Apply event-specific changes
      switch (eventType) {
        case 'tariff':
          update.changes.Tariff_News = 1
          update.changes.intentScore = -Math.floor(Math.random() * 10)
          break
        case 'currency':
          update.changes.Currency_Fluctuation = 1
          update.changes.matchConfidence = -Math.floor(Math.random() * 5)
          break
        case 'market_shock':
          update.changes.StockMarket_Shock = 1
          update.changes.intentScore = -Math.floor(Math.random() * 15)
          break
      }
      
      this.notifySubscribers(buyerId, update)
    })
  }

  /**
   * Clean up all intervals and subscriptions
   */
  destroy() {
    this.intervals.forEach(interval => clearInterval(interval))
    this.intervals.clear()
    this.subscribers.clear()
  }
}

// Singleton instance
const streamingService = new StreamingService()

export default streamingService

/**
 * React hook for easy streaming integration
 * Usage in components:
 * 
 * import { useStreamingData } from '@/services/streamingService'
 * 
 * const { data, isStreaming } = useStreamingData(buyerId, (update) => {
 *   // Handle update
 * })
 */
export const useStreamingData = (buyerId, onUpdate, frequency = 5000) => {
  const [isStreaming, setIsStreaming] = React.useState(false)
  
  React.useEffect(() => {
    if (!buyerId) return
    
    setIsStreaming(true)
    const subscriptionId = streamingService.subscribe(buyerId, onUpdate, frequency)
    
    return () => {
      streamingService.unsubscribe(buyerId, subscriptionId)
      setIsStreaming(false)
    }
  }, [buyerId, frequency])
  
  return { isStreaming }
}
