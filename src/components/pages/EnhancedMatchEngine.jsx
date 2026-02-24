import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  ArrowRight, ArrowLeft, ArrowUp, Check, X, Clock, Eye,
  MapPin, Package, TrendingUp, Zap, Activity, Flame, ThermometerSun, Snowflake, Radio, Loader2, ChevronDown, ChevronUp, Globe
} from 'lucide-react'
import { getInitialBuyers } from '../../services/dataService'
import streamingService from '../../services/streamingService'
import { 
  loadMatches, 
  explainBuyerScoreDetailed,
  getExporters,
  getExporterProfile,
  getExporterMatches
} from '../../services/scoringApiService'
import {
  getWatchlist,
  getAcceptedBuyers,
  getRejectedBuyers,
  getProcessedBuyerIds,
  addToWatchlist,
  acceptBuyer,
  rejectBuyer,
  removeBuyerInteraction
} from '../../services/buyerInteractionService'

const EnhancedMatchEngine = ({ dataset }) => {
  const [buyers, setBuyers] = useState([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [keyAction, setKeyAction] = useState(null)
  const [accepted, setAccepted] = useState([])
  const [watchlist, setWatchlist] = useState([])
  const [activeTab, setActiveTab] = useState('discover')
  const [liveUpdates, setLiveUpdates] = useState({})
  const [loading, setLoading] = useState(true)
  const [showDetails, setShowDetails] = useState(false)
  const [explanation, setExplanation] = useState(null)
  const [loadingExplanation, setLoadingExplanation] = useState(false)
  
  // Exporter-centric state
  const [exporters, setExporters] = useState([])
  const [currentExporter, setCurrentExporter] = useState(null)
  const [exporterProfile, setExporterProfile] = useState(null)
  const [exporterLoading, setExporterLoading] = useState(false)

  // Processed buyer IDs (to filter from discover list)
  const [processedIds, setProcessedIds] = useState(new Set())

  // DEBUG: Log component mount
  useEffect(() => {
    console.log('ACTIVE MATCH COMPONENT: EnhancedMatchEngine.jsx')
  }, [])

  // Load saved interactions on mount
  useEffect(() => {
    const loadSavedInteractions = async () => {
      try {
        const [watchlistData, acceptedData, rejectedData] = await Promise.all([
          getWatchlist(),
          getAcceptedBuyers(),
          getRejectedBuyers()
        ])
        
        console.log('📊 Desktop: Loaded from storage:', {
          watchlist: watchlistData.length,
          accepted: acceptedData.length,
          rejected: rejectedData.length
        })
        
        // Convert backend/localStorage format to component format
        const watchlistBuyers = watchlistData.map(i => ({
          ...(i.buyer_data || i),
          addedAt: i.added_at ? new Date(i.added_at) : new Date(i._savedAt || Date.now()),
          scoreChange: Math.floor(Math.random() * 15) + 5,
          _id: i.id
        }))
        
        const acceptedBuyers = acceptedData.map(i => ({
          ...(i.buyer_data || i),
          addedAt: i.added_at ? new Date(i.added_at) : new Date(i._savedAt || Date.now()),
          outreachStatus: i.outreach_status || 'pending',
          _id: i.id
        }))
        
        if (watchlistBuyers.length > 0) setWatchlist(watchlistBuyers)
        if (acceptedBuyers.length > 0) setAccepted(acceptedBuyers)
        
        // Build set of all processed buyer IDs
        const allProcessed = [...watchlistData, ...acceptedData, ...rejectedData]
        const ids = new Set()
        allProcessed.forEach(item => {
          const buyer = item.buyer_data || item
          const id = buyer.Buyer_ID || buyer.id || buyer.Buyer_Name || buyer.buyerName
          if (id) ids.add(String(id))
          const name = buyer.Buyer_Name || buyer.buyerName
          if (name) ids.add(name)
        })
        
        setProcessedIds(ids)
        console.log('🚫 Already processed buyers:', ids.size, 'unique IDs')
        
      } catch (error) {
        console.error('Error loading saved interactions:', error)
      }
    }
    
    loadSavedInteractions()
  }, [])

  // Load exporters on startup
  useEffect(() => {
    console.log('Fetching exporters...')
    const fetchExporters = async () => {
      try {
        const response = await getExporters()
        console.log('Exporters API response:', response)
        if (response && response.exporters && response.exporters.length > 0) {
          setExporters(response.exporters)
          setCurrentExporter(response.exporters[0].exporter_id)
          console.log('Auto-selected exporter:', response.exporters[0].exporter_id)
        } else {
          console.warn('No exporters found in response')
        }
      } catch (error) {
        console.error('Failed to load exporters:', error)
      }
    }
    
    fetchExporters()
  }, [])
  
  // Load exporter profile and matches INDEPENDENTLY when exporter changes
  useEffect(() => {
    if (!currentExporter) return
    console.log('Active Exporter Changed:', currentExporter)
    
    setExporterLoading(true)
    setLoading(true)
    
    // Fetch profile independently
    getExporterProfile(currentExporter)
      .then(profile => {
        console.log('Exporter profile loaded:', profile)
        setExporterProfile(profile)
      })
      .catch(err => {
        console.error('Failed to load exporter profile:', err)
      })
    
    // Helper to filter out already-processed buyers
    const filterProcessed = (buyerList) => {
      if (processedIds.size === 0) return buyerList
      return buyerList.filter(b => {
        const id = String(b.Buyer_ID || b.id || '')
        const name = b.Buyer_Name || b.buyerName || ''
        return !processedIds.has(id) && !processedIds.has(name)
      })
    }
    
    // Fetch matches independently
    getExporterMatches(currentExporter, 50)
      .then(matchData => {
        console.log('Exporter matches loaded:', matchData?.matches?.length || 0, 'matches')
        console.log('Sample Match:', matchData?.matches?.[0])
        if (matchData && matchData.matches && matchData.matches.length > 0) {
          const filtered = filterProcessed(matchData.matches)
          console.log(`✅ MATCH SUCCESS: ${matchData.matches.length} total, ${filtered.length} unseen for ${currentExporter}`)
          setBuyers(filtered.length > 0 ? filtered : matchData.matches)
        } else {
          console.warn('⚠️ MATCH WARNING: Backend returned empty matches, using fallback')
          // Fallback to generic matches
          return loadMatches(50).then(scoredMatches => {
            if (scoredMatches && scoredMatches.length > 0) {
              const filtered = filterProcessed(scoredMatches)
              setBuyers(filtered.length > 0 ? filtered : scoredMatches)
            } else {
              setBuyers(dataset || getInitialBuyers())
            }
          })
        }
      })
      .catch(err => {
        console.error('❌ MATCH ERROR: Backend API call failed:', err)
        console.log('Falling back to generic matches due to API error')
        // Fallback to generic matches
        loadMatches(50)
          .then(scoredMatches => {
            if (scoredMatches && scoredMatches.length > 0) {
              const filtered = filterProcessed(scoredMatches)
              setBuyers(filtered.length > 0 ? filtered : scoredMatches)
            } else {
              setBuyers(dataset || getInitialBuyers())
            }
          })
          .catch(() => setBuyers(dataset || getInitialBuyers()))
      })
      .finally(() => {
        setExporterLoading(false)
        setLoading(false)
      })
    
    setCurrentIndex(0)
  }, [currentExporter, dataset, processedIds])

  // Fetch detailed explanation when showDetails is toggled
  useEffect(() => {
    if (showDetails && buyers[currentIndex]) {
      const fetchExplanation = async () => {
        setLoadingExplanation(true)
        try {
          const buyerId = buyers[currentIndex].Buyer_ID || buyers[currentIndex].id
          const explainData = await explainBuyerScoreDetailed(buyerId)
          setExplanation(explainData)
        } catch (error) {
          console.error('Failed to load explanation:', error)
          setExplanation(null)
        } finally {
          setLoadingExplanation(false)
        }
      }
      fetchExplanation()
    }
  }, [showDetails, currentIndex, buyers])

  // Setup streaming for current buyer
  useEffect(() => {
    if (!buyers[currentIndex] || activeTab !== 'discover') return

    const buyerId = buyers[currentIndex].Buyer_ID
    const handleUpdate = (update) => {
      // Store update with animation flag
      setLiveUpdates(prev => ({
        ...prev,
        [buyerId]: { ...update, animated: true }
      }))

      // Apply update to buyer data
      setBuyers(prevBuyers => 
        prevBuyers.map(buyer => {
          if (buyer.Buyer_ID !== buyerId) return buyer

          const updated = { ...buyer }
          
          // Apply changes
          if (update.changes.intentScore !== undefined) {
            updated.intentScore = Math.max(0, Math.min(100, updated.intentScore + update.changes.intentScore))
            updated.Intent_Score = updated.intentScore
            
            // Update intent level
            if (updated.intentScore >= 80) updated.aiIntent = 'hot'
            else if (updated.intentScore >= 60) updated.aiIntent = 'warm'
            else updated.aiIntent = 'cold'
          }
          
          if (update.changes.matchConfidence !== undefined) {
            updated.matchConfidence = Math.max(0, Math.min(99, updated.matchConfidence + update.changes.matchConfidence))
          }
          
          if (update.changes.lastActive) {
            updated.lastActive = update.changes.lastActive
          }

          return updated
        })
      )

      // Clear animation flag after animation completes
      setTimeout(() => {
        setLiveUpdates(prev => {
          const newUpdates = { ...prev }
          if (newUpdates[buyerId]) {
            newUpdates[buyerId].animated = false
          }
          return newUpdates
        })
      }, 1000)
    }

    const subscriptionId = streamingService.subscribe(buyerId, handleUpdate, 4000)

    return () => {
      streamingService.unsubscribe(buyerId, subscriptionId)
    }
  }, [currentIndex, buyers.length, activeTab])

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (activeTab !== 'discover' || currentIndex >= buyers.length) return
      
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        handleAccept()
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        handleDecline()
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        handleSkip()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [currentIndex, activeTab, buyers.length])

  const handleAccept = async () => {
    setKeyAction('accept')
    const buyer = buyers[currentIndex]
    const buyerWithMeta = { ...buyer, addedAt: new Date(), outreachStatus: 'pending' }
    setAccepted([...accepted, buyerWithMeta])
    setShowDetails(false)
    setExplanation(null)
    
    // Save to backend
    try {
      console.log('💾 Saving ACCEPTED buyer to backend:', buyer.Buyer_Name || buyer.buyerName)
      const result = await acceptBuyer(buyer)
      console.log('✅ Accept saved successfully:', result)
    } catch (error) {
      console.error('❌ Error saving accepted buyer to backend:', error)
    }
    
    setTimeout(() => {
      setCurrentIndex(currentIndex + 1)
      setKeyAction(null)
    }, 800)
  }

  const handleDecline = async () => {
    setKeyAction('decline')
    const buyer = buyers[currentIndex]
    setShowDetails(false)
    setExplanation(null)
    
    // Save to backend as rejected
    try {
      console.log('🚫 Saving REJECTED buyer to backend:', buyer.Buyer_Name || buyer.buyerName)
      const result = await rejectBuyer(buyer)
      console.log('✅ Reject saved successfully:', result)
    } catch (error) {
      console.error('❌ Error saving rejected buyer to backend:', error)
    }
    
    setTimeout(() => {
      setCurrentIndex(currentIndex + 1)
      setKeyAction(null)
    }, 800)
  }

  const handleSkip = async () => {
    setKeyAction('skip')
    const buyer = buyers[currentIndex]
    const buyerWithMeta = { ...buyer, addedAt: new Date(), scoreChange: Math.floor(Math.random() * 15) + 5 }
    setWatchlist([...watchlist, buyerWithMeta])
    setShowDetails(false)
    setExplanation(null)
    
    // Save to backend
    try {
      console.log('👁️ Saving WATCHLIST buyer to backend:', buyer.Buyer_Name || buyer.buyerName)
      const result = await addToWatchlist(buyer)
      console.log('✅ Watchlist saved successfully:', result)
    } catch (error) {
      console.error('❌ Error saving to backend:', error)
    }
    
    setTimeout(() => {
      setCurrentIndex(currentIndex + 1)
      setKeyAction(null)
    }, 800)
  }

  const getIntentIcon = (intent) => {
    switch (intent) {
      case 'hot': return Flame
      case 'warm': return ThermometerSun
      case 'cold': return Snowflake
      default: return ThermometerSun
    }
  }

  const getIntentColor = (intent) => {
    switch (intent) {
      case 'hot': return 'text-red-500'
      case 'warm': return 'text-orange-500'
      case 'cold': return 'text-blue-400'
      default: return 'text-gray-400'
    }
  }

  const currentBuyer = buyers[currentIndex]

  // Show loading state
  if (loading) {
    return (
      <div className="max-w-7xl mx-auto">
        <div className="text-center py-12">
          <Loader2 className="w-16 h-16 text-cyan-400 mx-auto mb-4 animate-spin" />
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-3">Loading Matches...</h2>
          <p className="text-gray-600 dark:text-gray-400">Fetching scored buyers from intelligence engine</p>
        </div>
      </div>
    )
  }

  if (activeTab === 'accepted') {
    return (
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-2">Accepted Traders</h1>
          <p className="text-gray-600 dark:text-gray-400">{accepted.length} traders in pipeline</p>
        </div>
        
        <TabNav activeTab={activeTab} setActiveTab={setActiveTab} accepted={accepted} watchlist={watchlist} />
        
        {accepted.length === 0 ? (
          <div className="text-center py-12">
            <Check className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600 dark:text-gray-400">No accepted traders yet</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
            {accepted.map((buyer) => (
              <div key={buyer.id} className="glass rounded-2xl p-6 border border-gray-200 dark:border-white/10">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-1">{buyer.company}</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{buyer.flag} {buyer.location}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-3xl font-bold text-cyan-600 dark:text-cyan-400">{Number(buyer.matchConfidence || 0).toFixed(3)}%</div>
                    <div className="text-xs text-gray-500">Match</div>
                  </div>
                </div>
                <div className="space-y-2 mb-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">Outreach Status</span>
                    <span className="px-2 py-1 bg-yellow-500/20 text-yellow-500 rounded-full text-xs">
                      {buyer.outreachStatus}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">Last Activity</span>
                    <span className="text-gray-900 dark:text-gray-100">{buyer.lastActive}</span>
                  </div>
                </div>
                <button className="w-full py-3 bg-gradient-to-r from-cyan-500 to-blue-600 text-white rounded-xl font-semibold hover:shadow-lg hover:shadow-cyan-500/50 transition-all duration-300">
                  Start Outreach
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  if (activeTab === 'watchlist') {
    return (
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-2">Watchlist</h1>
          <p className="text-gray-600 dark:text-gray-400">{watchlist.length} traders being monitored</p>
        </div>
        
        <TabNav activeTab={activeTab} setActiveTab={setActiveTab} accepted={accepted} watchlist={watchlist} />
        
        {watchlist.length === 0 ? (
          <div className="text-center py-12">
            <Eye className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600 dark:text-gray-400">No traders in watchlist</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
            {watchlist.map((buyer) => (
              <div key={buyer.id} className="glass rounded-2xl p-6 border border-gray-200 dark:border-white/10">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-1">{buyer.company}</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{buyer.flag} {buyer.location}</p>
                  </div>
                  <div className="px-3 py-1 bg-blue-500/20 text-blue-400 rounded-full text-xs flex items-center gap-1">
                    <TrendingUp className="w-3 h-3" />
                    +{Number(buyer.scoreChange || 0).toFixed(3)}%
                  </div>
                </div>
                <div className="space-y-2 mb-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">Current Score</span>
                    <span className="text-gray-900 dark:text-gray-100 font-medium">{Number(buyer.matchConfidence || 0).toFixed(3)}%</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">Intent Trend</span>
                    <span className="text-green-500 font-medium">Increasing</span>
                  </div>
                </div>
                <button className="w-full py-3 glass rounded-xl border border-cyan-500/30 text-cyan-600 dark:text-cyan-400 font-semibold hover:border-cyan-500/50 transition-all duration-300">
                  Re-evaluate
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  if (currentIndex >= buyers.length) {
    return (
      <div className="max-w-7xl mx-auto">
        <div className="text-center py-12">
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center mx-auto mb-6">
            <Check className="w-12 h-12 text-white" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-3">All Caught Up!</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-6">You've reviewed all high-intent opportunities.</p>
          <button
            onClick={() => setCurrentIndex(0)}
            className="px-6 py-3 bg-gradient-to-r from-cyan-500 to-blue-600 text-white rounded-xl font-semibold hover:shadow-lg hover:shadow-cyan-500/50 transition-all duration-300"
          >
            Review Again
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto relative">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-2">
          {currentExporter ? 'Your Personalized Matches (Desktop)' : 'Match Engine (Desktop)'}
        </h1>
        <p className="text-gray-600 dark:text-gray-400">Use keyboard arrows to navigate: ← Decline | → Accept | ↑ Skip</p>
      </div>

      {/* Exporter Selector - ALWAYS RENDERED */}
      <div className="mb-6 glass rounded-2xl p-6 border border-cyan-500/30">
        {/* Selector always visible */}
        <div className="flex items-center gap-4 mb-4">
          <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 whitespace-nowrap">Active Exporter:</label>
          <select
            style={{ minWidth: '220px', padding: '8px 12px', fontSize: '14px' }}
            value={currentExporter || ''}
            onChange={(e) => setCurrentExporter(e.target.value)}
            className="flex-1 glass rounded-lg border border-gray-300 dark:border-white/20 text-gray-900 dark:text-gray-100 cursor-pointer hover:border-cyan-500/50 transition-all"
          >
            <option value="">Select Exporter</option>
            {exporters.map((exp) => (
              <option key={exp.exporter_id} value={exp.exporter_id}>
                {exp.company_name} ({exp.exporter_id})
              </option>
            ))}
          </select>
          {exporterLoading && (
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-cyan-500"></div>
          )}
        </div>

        {/* Profile details - shown when loaded */}
        {exporterProfile ? (
          <div>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white font-bold">
                {exporterProfile.company_name?.charAt(0) || 'E'}
              </div>
              <div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">
                  {exporterProfile.company_name}
                </h2>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {exporterProfile.industry} | {exporterProfile.export_capacity_tons ? `${exporterProfile.export_capacity_tons} tons` : 'N/A'}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4 text-cyan-500" />
                <span className="text-sm text-gray-600 dark:text-gray-400">Risk:</span>
                <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                  {exporterProfile.risk_tolerance_level || 'Medium'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-cyan-500" />
                <span className="text-sm text-gray-600 dark:text-gray-400">Regions:</span>
                <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                  {exporterProfile.preferred_trade_regions?.join(', ') || 'N/A'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-cyan-500" />
                <span className="text-sm text-gray-600 dark:text-gray-400">Matches:</span>
                <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                  {buyers.length}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {exporterLoading ? 'Loading exporter profile...' : 'Select an exporter above to see personalized matches'}
          </p>
        )}
      </div>

      <TabNav activeTab={activeTab} setActiveTab={setActiveTab} accepted={accepted} watchlist={watchlist} />

      {/* Keyboard Action Feedback */}
      <AnimatePresence>
        {keyAction && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-50 glass rounded-2xl p-8 border-2"
            style={{
              borderColor: keyAction === 'accept' ? '#10b981' : keyAction === 'decline' ? '#ef4444' : '#3b82f6'
            }}
          >
            <div className="text-center">
              {keyAction === 'accept' && (
                <>
                  <div className="w-20 h-20 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-4">
                    <Check className="w-10 h-10 text-green-500" />
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">High-Intent Match Added!</h3>
                  <p className="text-gray-600 dark:text-gray-400">Buyer moved to Active Pipeline</p>
                </>
              )}
              {keyAction === 'decline' && (
                <>
                  <div className="w-20 h-20 rounded-full bg-red-500/20 flex items-center justify-center mx-auto mb-4">
                    <X className="w-10 h-10 text-red-500" />
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">Preference Updated</h3>
                  <p className="text-gray-600 dark:text-gray-400">AI learning from your decision</p>
                </>
              )}
              {keyAction === 'skip' && (
                <>
                  <div className="w-20 h-20 rounded-full bg-blue-500/20 flex items-center justify-center mx-auto mb-4">
                    <Clock className="w-10 h-10 text-blue-500" />
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">Monitoring Signals</h3>
                  <p className="text-gray-600 dark:text-gray-400">Added to Watchlist for tracking</p>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Match Card */}
      <div className="flex justify-center mt-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentBuyer.id}
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="w-full max-w-3xl"
          >
            <div 
              className={`glass rounded-3xl p-8 border-2 ${
                currentBuyer.aiIntent === 'hot' ? 'border-red-500/30 shadow-lg shadow-red-500/20' :
                currentBuyer.aiIntent === 'warm' ? 'border-orange-500/30 shadow-lg shadow-orange-500/20' :
                'border-gray-200 dark:border-white/10'
              }`}
            >
              {/* Header */}
              <div className="flex items-start justify-between mb-6">
                <div className="flex items-center gap-3">
                  <span className="text-4xl">{currentBuyer.flag}</span>
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">{currentBuyer.company}</h2>
                    <p className="text-gray-600 dark:text-gray-400 flex items-center gap-1">
                      <MapPin className="w-4 h-4" />
                      {currentBuyer.location}
                    </p>
                  </div>
                </div>
                <div className="text-center">
                  {React.createElement(getIntentIcon(currentBuyer.aiIntent), {
                    className: `w-10 h-10 mx-auto mb-1 ${getIntentColor(currentBuyer.aiIntent)}`
                  })}
                  <div className="text-xs font-bold uppercase">{currentBuyer.aiIntent}</div>
                </div>
              </div>

              {/* 6-Month Growth */}
              <div className="mb-6 glass rounded-xl p-4 border border-gray-200 dark:border-white/5">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-400">6-Month Growth Trend</span>
                  <TrendingUp className="w-5 h-5 text-green-500" />
                </div>
                <div className="flex items-end gap-2 h-16">
                  {currentBuyer.growth.map((value, idx) => (
                    <div
                      key={idx}
                      className="flex-1 bg-gradient-to-t from-cyan-500 to-blue-500 rounded-t"
                      style={{ height: `${value}%` }}
                    />
                  ))}
                </div>
              </div>

              {/* Compatibility Rings */}
              <div className="mb-6">
                <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100 mb-4">Trade DNA Compatibility</h3>
                <div className="grid grid-cols-4 gap-4">
                  {Object.entries(currentBuyer.compatibility).map(([key, value]) => (
                    <div key={key} className="text-center">
                      <div className="relative w-20 h-20 mx-auto mb-2">
                        <svg className="w-full h-full transform -rotate-90">
                          <circle cx="40" cy="40" r="35" stroke="currentColor" strokeWidth="5" fill="none" className="text-gray-200 dark:text-white/10" />
                          <circle
                            cx="40"
                            cy="40"
                            r="35"
                            stroke="url(#gradient-desktop)"
                            strokeWidth="5"
                            fill="none"
                            strokeLinecap="round"
                            strokeDasharray={`${2 * Math.PI * 35}`}
                            strokeDashoffset={`${2 * Math.PI * 35 * (1 - value / 100)}`}
                          />
                        </svg>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="text-lg font-bold text-gray-900 dark:text-gray-100">{Number(value || 0).toFixed(3)}%</span>
                        </div>
                      </div>
                      <div className="text-xs text-gray-600 dark:text-gray-400 capitalize">
                        {key.replace(/([A-Z])/g, ' $1').trim()}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Match Confidence */}
              <div className="glass rounded-xl p-6 border border-cyan-500/30 bg-gradient-to-r from-cyan-500/10 to-blue-500/10 mb-6">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-5xl font-bold bg-gradient-to-r from-cyan-600 to-blue-600 bg-clip-text text-transparent mb-1">
                      {Number(currentBuyer.matchConfidence || 0).toFixed(3)}%
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">Match Confidence</div>
                  </div>
                  <Zap className="w-12 h-12 text-cyan-400" />
                </div>
              </div>

              {/* Details */}
              <div className="grid grid-cols-2 gap-4 text-sm mb-6">
                <div>
                  <div className="text-gray-600 dark:text-gray-400 mb-1">Industry</div>
                  <div className="text-gray-900 dark:text-gray-100 font-medium">{currentBuyer.industry}</div>
                </div>
                <div>
                  <div className="text-gray-600 dark:text-gray-400 mb-1">Seeking</div>
                  <div className="text-gray-900 dark:text-gray-100 font-medium">{currentBuyer.seeking}</div>
                </div>
              </div>

              {/* Why This Match Button */}
              <motion.button
                onClick={() => setShowDetails(!showDetails)}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                className="w-full glass rounded-xl p-4 border border-cyan-500/30 bg-gradient-to-r from-cyan-500/10 to-blue-500/10 flex items-center justify-between hover:border-cyan-500/50 transition-all mb-4"
              >
                <span className="text-cyan-400 font-medium">Why This Match?</span>
                {showDetails ? (
                  <ChevronUp className="w-5 h-5 text-cyan-400" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-cyan-400" />
                )}
              </motion.button>

              {/* Explanation Details */}
              <AnimatePresence>
                {showDetails && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="glass rounded-xl p-4 border border-gray-200 dark:border-white/10">
                      {loadingExplanation ? (
                        <div className="flex items-center justify-center py-4">
                          <Loader2 className="animate-spin w-6 h-6 text-cyan-500 mr-2" />
                          <span className="text-sm text-gray-600 dark:text-gray-400">Loading explanation...</span>
                        </div>
                      ) : explanation ? (
                        <>
                          {/* Overall Assessment */}
                          {explanation.overall_assessment && (
                            <div className="glass rounded-xl p-4 border border-blue-500/30 bg-gradient-to-r from-blue-500/10 to-purple-500/10 mb-4">
                              <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100 mb-2">
                                Match Assessment: {explanation.overall_assessment}
                              </h3>
                              <p className="text-sm text-gray-800 dark:text-gray-300">{explanation.summary}</p>
                            </div>
                          )}

                          {/* Key Strengths */}
                          {explanation.drivers && explanation.drivers.length > 0 && (
                            <div className="mb-4">
                              <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100 mb-2 flex items-center gap-2">
                                <Check className="w-4 h-4 text-green-500" />
                                Key Strengths
                              </h3>
                              <div className="space-y-2">
                                {explanation.drivers.map((driver, idx) => (
                                  <div key={idx} className="glass rounded-lg p-3 border border-gray-200 dark:border-white/5">
                                    <div className="flex items-center justify-between mb-1">
                                      <span className="text-xs font-medium text-gray-900 dark:text-gray-100">{driver.component}</span>
                                      <span className="text-xs font-bold text-cyan-600 dark:text-cyan-400">{Number(driver.contribution_percentage || 0).toFixed(1)}%</span>
                                    </div>
                                    <div className="flex items-center gap-2 mb-2">
                                      <div className="flex-1 h-1.5 bg-gray-200 dark:bg-white/10 rounded-full overflow-hidden">
                                        <motion.div
                                          initial={{ width: 0 }}
                                          animate={{ width: `${driver.contribution_percentage || 0}%` }}
                                          transition={{ delay: 0.1 * idx, duration: 0.6 }}
                                          className="h-full bg-gradient-to-r from-green-500 to-emerald-500"
                                        />
                                      </div>
                                    </div>
                                    <p className="text-xs text-gray-700 dark:text-gray-300">{driver.message}</p>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Important Considerations */}
                          {explanation.penalties && explanation.penalties.length > 0 && (
                            <div className="mb-4">
                              <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100 mb-2 flex items-center gap-2">
                                <Activity className="w-4 h-4 text-yellow-500" />
                                Important Considerations
                              </h3>
                              <div className="space-y-2">
                                {explanation.penalties.map((penalty, idx) => (
                                  <div key={idx} className="glass rounded-lg p-3 border border-yellow-500/20 bg-yellow-500/5">
                                    <div className="flex items-start gap-2">
                                      <div className={`px-2 py-0.5 rounded text-xs font-bold ${
                                        penalty.severity === 'high' ? 'bg-red-500/20 text-red-600' :
                                        penalty.severity === 'moderate' ? 'bg-yellow-500/20 text-yellow-600' :
                                        'bg-blue-500/20 text-blue-600'
                                      }`}>
                                        {penalty.severity || 'note'}
                                      </div>
                                      <span className="text-xs text-gray-700 dark:text-gray-300 flex-1">{penalty.message}</span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Actionable Recommendation */}
                          {explanation.overall_assessment && (
                            <div className="glass rounded-xl p-4 border border-cyan-500/30 bg-gradient-to-r from-cyan-500/10 to-blue-500/10">
                              <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100 mb-2 flex items-center gap-2">
                                <Zap className="w-4 h-4 text-cyan-500" />
                                Recommendation
                              </h3>
                              <div className="space-y-2 text-sm text-gray-800 dark:text-gray-300">
                                {/* Priority Assessment */}
                                <p className="font-medium">
                                  {explanation.overall_assessment === 'Excellent Match' && "🎯 Priority Opportunity"}
                                  {explanation.overall_assessment === 'Good Match' && "✅ Solid Match - Proceed with Confidence"}
                                  {explanation.overall_assessment === 'Moderate Match' && "⚠️ Proceed with Caution"}
                                  {explanation.overall_assessment === 'Limited Match' && "📊 Monitor for Improvement"}
                                </p>
                                
                                {/* Data-driven reason based on top driver */}
                                {explanation.drivers && explanation.drivers[0] && (
                                  <p>
                                    <strong>Strongest Signal:</strong> {explanation.drivers[0].component} contributing {Number(explanation.drivers[0].contribution_percentage || 0).toFixed(1)}% to match score.
                                  </p>
                                )}
                                
                                {/* Action based on penalties */}
                                {explanation.penalties && explanation.penalties.length > 0 ? (
                                  <p>
                                    <strong>Key Action:</strong> {explanation.penalties[0].severity === 'high' ? 'Address high-severity risk factors before proceeding' : explanation.penalties[0].severity === 'moderate' ? 'Monitor identified risk factors during engagement' : 'Minor considerations noted - standard process applies'}.
                                  </p>
                                ) : (
                                  <p>
                                    <strong>Next Step:</strong> No significant risk factors detected - proceed with standard outreach.
                                  </p>
                                )}
                                
                                {/* Confidence metric */}
                                <div className="flex items-center gap-2 text-xs text-cyan-700 dark:text-cyan-300 pt-2 border-t border-cyan-500/20">
                                  <Check className="w-3 h-3" />
                                  <span>Analysis: {explanation.drivers?.length || 0} positive drivers, {explanation.penalties?.length || 0} risk factors</span>
                                </div>
                              </div>
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="text-center py-4">
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            Click "Explain Match" to load detailed explanation from API
                          </p>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <svg className="absolute" width="0" height="0">
                <defs>
                  <linearGradient id="gradient-desktop" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#06b6d4" />
                    <stop offset="100%" stopColor="#3b82f6" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Keyboard Hints */}
      <div className="flex items-center justify-center gap-6 mt-8">
        <div className="flex items-center gap-2 glass rounded-full px-4 py-2 border border-red-500/30">
          <ArrowLeft className="w-5 h-5 text-red-500" />
          <span className="text-sm text-gray-600 dark:text-gray-400">Decline</span>
        </div>
        <div className="flex items-center gap-2 glass rounded-full px-4 py-2 border border-blue-500/30">
          <ArrowUp className="w-5 h-5 text-blue-500" />
          <span className="text-sm text-gray-600 dark:text-gray-400">Skip</span>
        </div>
        <div className="flex items-center gap-2 glass rounded-full px-4 py-2 border border-green-500/30">
          <ArrowRight className="w-5 h-5 text-green-500" />
          <span className="text-sm text-gray-600 dark:text-gray-400">Accept</span>
        </div>
      </div>
    </div>
  )
}

const TabNav = ({ activeTab, setActiveTab, accepted, watchlist }) => {
  const tabs = [
    { id: 'discover', label: 'Discover' },
    { id: 'watchlist', label: 'Watchlist', badge: watchlist.length },
    { id: 'accepted', label: 'Accepted', badge: accepted.length },
  ]

  return (
    <div className="flex items-center gap-2 mb-6">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => setActiveTab(tab.id)}
          className={`px-6 py-2 rounded-xl font-medium transition-all duration-300 relative ${
            activeTab === tab.id
              ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-500/50'
              : 'glass border border-gray-200 dark:border-white/10 text-gray-700 dark:text-gray-300 hover:border-cyan-500/50'
          }`}
        >
          {tab.label}
          {tab.badge > 0 && (
            <div className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-500 flex items-center justify-center">
              <span className="text-xs text-white font-bold">{tab.badge}</span>
            </div>
          )}
        </button>
      ))}
    </div>
  )
}

export default EnhancedMatchEngine
