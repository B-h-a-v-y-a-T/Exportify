import React, { useState, useRef, useEffect } from 'react'
import { motion, useMotionValue, useTransform, AnimatePresence } from 'framer-motion'
import { 
  TrendingUp, MapPin, Package, Zap, X, Check, Clock, 
  Eye, ArrowRight, ArrowLeft, ArrowUp, Flame, Snowflake,
  ThermometerSun, ChevronRight, BarChart3, Globe, DollarSign,
  Calendar, Users, Award, AlertCircle, Radio
} from 'lucide-react'
import { getInitialBuyers } from '../../services/dataService'
import { 
  loadMatches, 
  getExporters, 
  getExporterProfile, 
  getExporterMatches,
  explainBuyerScoreDetailed 
} from '../../services/scoringApiService'
import streamingService from '../../services/streamingService'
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

const MobileMatchEngine = ({ dataset }) => {
  const [buyers, setBuyers] = useState([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [swipeAction, setSwipeAction] = useState(null)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [selectedBuyer, setSelectedBuyer] = useState(null)
  const [accepted, setAccepted] = useState([])
  const [watchlist, setWatchlist] = useState([])
  const [activeTab, setActiveTab] = useState('discover')
  const [liveUpdates, setLiveUpdates] = useState({})
  const [loading, setLoading] = useState(true)
  
  // Exporter-centric state
  const [exporters, setExporters] = useState([])
  const [currentExporter, setCurrentExporter] = useState(null)
  const [exporterProfile, setExporterProfile] = useState(null)
  const [exporterLoading, setExporterLoading] = useState(false)
  
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const rotate = useTransform(x, [-200, 200], [-25, 25])
  const opacity = useTransform(x, [-200, -100, 0, 100, 200], [0, 1, 1, 1, 0])

  // Processed buyer IDs (to filter from discover list)
  const [processedIds, setProcessedIds] = useState(new Set())

  // DEBUG: Log component mount
  useEffect(() => {
    console.log('ACTIVE MATCH COMPONENT: MobileMatchEngine.jsx')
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
        
        console.log('📱 Mobile: Loaded from storage:', {
          watchlist: watchlistData.length,
          accepted: acceptedData.length,
          rejected: rejectedData.length
        })
        
        // Convert to component format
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
        console.log('🚫 Mobile: Already processed buyers:', ids.size, 'unique IDs')
        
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
        if (matchData && matchData.matches && matchData.matches.length > 0) {
          const filtered = filterProcessed(matchData.matches)
          console.log(`✅ Mobile: ${matchData.matches.length} total, ${filtered.length} unseen`)
          setBuyers(filtered.length > 0 ? filtered : matchData.matches)
        } else {
          return loadMatches(50).then(apiMatches => {
            if (apiMatches && apiMatches.length > 0) {
              const sorted = [...apiMatches].sort((a, b) => b.matchConfidence - a.matchConfidence)
              const filtered = filterProcessed(sorted)
              setBuyers(filtered.length > 0 ? filtered : sorted)
            } else {
              setBuyers(dataset || getInitialBuyers())
            }
          })
        }
      })
      .catch(err => {
        console.error('Failed to load exporter matches:', err)
        loadMatches(50)
          .then(apiMatches => {
            if (apiMatches && apiMatches.length > 0) {
              const sorted = [...apiMatches].sort((a, b) => b.matchConfidence - a.matchConfidence)
              const filtered = filterProcessed(sorted)
              setBuyers(filtered.length > 0 ? filtered : sorted)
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
      
    setCurrentIndex(0) // Reset to first item
  }, [currentExporter, dataset, processedIds])

  // Setup streaming for current buyer
  useEffect(() => {
    if (!buyers[currentIndex]) return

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

          // Update behavioral signals
          Object.keys(update.changes).forEach(key => {
            if (buyer[key] !== undefined && typeof update.changes[key] === 'number') {
              updated[key] = update.changes[key]
            }
          })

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
  }, [currentIndex, buyers.length])

  const handleDragEnd = (event, info) => {
    const swipeThreshold = 100
    const swipeVelocity = 500

    if (Math.abs(info.offset.x) > swipeThreshold || Math.abs(info.velocity.x) > swipeVelocity) {
      // Horizontal swipe
      if (info.offset.x > 0) {
        handleAccept()
      } else {
        handleDecline()
      }
    } else if (info.offset.y < -swipeThreshold || info.velocity.y < -swipeVelocity) {
      // Upward swipe
      handleSkip()
    } else {
      // Reset position
      x.set(0)
      y.set(0)
    }
  }

  const handleAccept = async () => {
    setSwipeAction('accept')
    const buyer = buyers[currentIndex]
    const buyerWithMeta = { ...buyer, outreachStatus: 'pending' }
    setAccepted([...accepted, buyerWithMeta])
    
    // Save to backend
    try {
      console.log('📱 💾 Saving ACCEPTED buyer to backend:', buyer.Buyer_Name || buyer.buyerName)
      const result = await acceptBuyer(buyer)
      console.log('✅ Mobile: Accept saved successfully:', result)
    } catch (error) {
      console.error('❌ Mobile: Error saving to backend:', error)
    }
    
    setTimeout(() => {
      setCurrentIndex(currentIndex + 1)
      setSwipeAction(null)
      x.set(0)
      y.set(0)
    }, 500)
  }

  const handleDecline = async () => {
    setSwipeAction('decline')
    const buyer = buyers[currentIndex]
    
    // Save to backend as rejected
    try {
      console.log('📱 🚫 Saving REJECTED buyer to backend:', buyer.Buyer_Name || buyer.buyerName)
      const result = await rejectBuyer(buyer)
      console.log('✅ Mobile: Reject saved successfully:', result)
    } catch (error) {
      console.error('❌ Mobile: Error saving rejected buyer to backend:', error)
    }
    
    setTimeout(() => {
      setCurrentIndex(currentIndex + 1)
      setSwipeAction(null)
      x.set(0)
      y.set(0)
    }, 500)
  }

  const handleSkip = async () => {
    setSwipeAction('skip')
    const buyer = buyers[currentIndex]
    const buyerWithMeta = { ...buyer, scoreChange: Math.floor(Math.random() * 15) + 5 }
    setWatchlist([...watchlist, buyerWithMeta])
    
    // Save to backend
    try {
      console.log('📱 👁️ Saving WATCHLIST buyer to backend:', buyer.Buyer_Name || buyer.buyerName)
      const result = await addToWatchlist(buyer)
      console.log('✅ Mobile: Watchlist saved successfully:', result)
    } catch (error) {
      console.error('❌ Mobile: Error saving to backend:', error)
    }
    
    setTimeout(() => {
      setCurrentIndex(currentIndex + 1)
      setSwipeAction(null)
      x.set(0)
      y.set(0)
    }, 500)
  }

  const getIntentColor = (intent) => {
    switch (intent) {
      case 'hot': return 'text-red-500'
      case 'warm': return 'text-orange-500'
      case 'cold': return 'text-blue-400'
      default: return 'text-gray-400'
    }
  }

  const getIntentIcon = (intent) => {
    switch (intent) {
      case 'hot': return Flame
      case 'warm': return ThermometerSun
      case 'cold': return Snowflake
      default: return ThermometerSun
    }
  }

  const getRiskColor = (risk) => {
    switch (risk) {
      case 'low': return 'text-green-500'
      case 'medium': return 'text-yellow-500'
      case 'high': return 'text-red-500'
      default: return 'text-gray-400'
    }
  }

  const currentBuyer = buyers[currentIndex]

  if (currentIndex >= buyers.length) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50/30 to-gray-50 dark:from-charcoal-950 dark:via-navy-950 dark:to-charcoal-950 flex items-center justify-center p-4">
        <div className="text-center">
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center mx-auto mb-6">
            <Check className="w-12 h-12 text-white" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-3">All Caught Up!</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-6">You've reviewed all high-intent opportunities for today.</p>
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

  if (activeTab === 'accepted') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50/30 to-gray-50 dark:from-charcoal-950 dark:via-navy-950 dark:to-charcoal-950 p-4 pb-24">
        <div className="max-w-2xl mx-auto">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-6">Accepted Traders</h1>
          {accepted.length === 0 ? (
            <div className="text-center py-12">
              <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 dark:text-gray-400">No accepted traders yet</p>
            </div>
          ) : (
            <div className="space-y-4">
              {accepted.map((buyer) => (
                <div key={buyer.id} className="glass rounded-2xl p-4 border border-gray-200 dark:border-white/10">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-bold text-gray-900 dark:text-gray-100">{buyer.company}</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">{buyer.flag} {buyer.location}</p>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-cyan-600 dark:text-cyan-400">{Number(buyer.matchConfidence || 0).toFixed(3)}%</div>
                      <div className="text-xs text-gray-500">Match</div>
                    </div>
                  </div>
                  <div className="mb-2">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-gray-600 dark:text-gray-400">Outreach Status</span>
                      <span className="px-2 py-1 bg-yellow-500/20 text-yellow-500 rounded-full">{buyer.outreachStatus || 'pending'}</span>
                    </div>
                  </div>
                  <button className="w-full py-2 bg-gradient-to-r from-cyan-500 to-blue-600 text-white rounded-lg font-medium text-sm">
                    Start Outreach
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
        <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} accepted={accepted} watchlist={watchlist} />
      </div>
    )
  }

  if (activeTab === 'watchlist') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50/30 to-gray-50 dark:from-charcoal-950 dark:via-navy-950 dark:to-charcoal-950 p-4 pb-24">
        <div className="max-w-2xl mx-auto">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-6">Watchlist</h1>
          {watchlist.length === 0 ? (
            <div className="text-center py-12">
              <Eye className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 dark:text-gray-400">No buyers in watchlist</p>
            </div>
          ) : (
            <div className="space-y-4">
              {watchlist.map((buyer) => (
                <div key={buyer.id} className="glass rounded-2xl p-4 border border-gray-200 dark:border-white/10">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-bold text-gray-900 dark:text-gray-100">{buyer.company}</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">{buyer.flag} {buyer.location}</p>
                    </div>
                    <div className="px-3 py-1 bg-blue-500/20 text-blue-400 rounded-full text-xs">
                      Monitoring
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 mb-2">
                    <div className="text-center glass rounded-lg p-2">
                      <div className="text-gray-600 dark:text-gray-400 text-xs mb-1">Intent Score</div>
                      <div className="text-gray-900 dark:text-gray-100 font-medium">{Number(buyer.intentScore || 0).toFixed(3)}%</div>
                    </div>
                    <div className="text-center glass rounded-lg p-2">
                      <div className="text-gray-600 dark:text-gray-400 text-xs mb-1">Score Change</div>
                      <div className="text-green-500 font-medium flex items-center justify-center gap-1">
                        <TrendingUp className="w-3 h-3" />
                        +{Number(buyer.scoreChange || 0).toFixed(3)}%
                      </div>
                    </div>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    We'll notify you when intent increases
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
        <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} accepted={accepted} watchlist={watchlist} />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50/30 to-gray-50 dark:from-charcoal-950 dark:via-navy-950 dark:to-charcoal-950 relative overflow-hidden">
      {/* Header with Exporter Selector */}
      <div className="p-4 border-b border-gray-200 dark:border-white/10 glass">
        <div className="max-w-2xl mx-auto space-y-3">
          {/* Exporter Selector - ALWAYS RENDERED */}
          <div className="glass rounded-xl p-3 border border-cyan-500/30 bg-gradient-to-r from-cyan-500/10 to-blue-500/10">
            <div className="flex items-center gap-3 mb-2">
              <label className="text-sm font-bold text-cyan-600 dark:text-cyan-400 whitespace-nowrap">Active Exporter:</label>
              <select
                value={currentExporter || ''}
                onChange={(e) => setCurrentExporter(e.target.value)}
                className="flex-1 px-3 py-2 glass rounded-lg border border-gray-200 dark:border-white/10 text-sm font-medium text-gray-900 dark:text-gray-100 bg-white/50 dark:bg-black/20 hover:border-cyan-500/50 transition-colors cursor-pointer"
              >
                <option value="">Select Exporter</option>
                {exporters.map(exp => (
                  <option key={exp.exporter_id} value={exp.exporter_id}>
                    {exp.company_name} ({exp.exporter_id})
                  </option>
                ))}
              </select>
              {exporterLoading && (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-cyan-500"></div>
              )}
            </div>

            {exporterProfile ? (
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex-1">
                    <div className="text-lg font-bold text-gray-900 dark:text-gray-100">{exporterProfile.company_name}</div>
                    <div className="flex flex-wrap gap-2 mt-1.5 text-xs text-gray-600 dark:text-gray-400">
                      <span className="inline-flex items-center gap-1">
                        <Package className="w-3 h-3" />
                        {exporterProfile.industry}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <TrendingUp className="w-3 h-3" />
                        {exporterProfile.export_capacity_tons} tons
                      </span>
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full ${
                        exporterProfile.risk_tolerance_level === 'low' ? 'bg-green-500/20 text-green-600' :
                        exporterProfile.risk_tolerance_level === 'high' ? 'bg-red-500/20 text-red-600' :
                        'bg-yellow-500/20 text-yellow-600'
                      }`}>
                        {exporterProfile.risk_tolerance_level} risk
                      </span>
                    </div>
                  </div>
                </div>
                {exporterProfile.preferred_trade_regions && exporterProfile.preferred_trade_regions.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-cyan-500/20">
                    <div className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400">
                      <Globe className="w-3 h-3" />
                      <span>Preferred: {exporterProfile.preferred_trade_regions.join(', ')}</span>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {exporterLoading ? 'Loading profile...' : 'Select an exporter to see personalized matches'}
              </p>
            )}
          </div>
          
          {/* Match Count */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-1">
                {exporterProfile ? 'Your Personalized Matches' : 'Today\'s High-Intent Opportunities'}
              </h1>
              <p className="text-sm text-gray-600 dark:text-gray-400">{buyers.length - currentIndex} buyers waiting</p>
            </div>
            {/* Live Streaming Indicator */}
            <div className="flex items-center gap-2 px-3 py-1.5 glass rounded-full border border-green-500/30 bg-green-500/10">
              <motion.div
                animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="w-2 h-2 rounded-full bg-green-500"
              />
              <span className="text-xs font-medium text-green-600 dark:text-green-400">LIVE</span>
            </div>
          </div>
        </div>
      </div>

      {/* Swipe Action Feedback */}
      <AnimatePresence>
        {swipeAction && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-50 glass rounded-2xl p-6 border-2"
            style={{
              borderColor: swipeAction === 'accept' ? '#10b981' : swipeAction === 'decline' ? '#ef4444' : '#3b82f6'
            }}
          >
            <div className="text-center">
              {swipeAction === 'accept' && (
                <>
                  <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-3">
                    <Check className="w-8 h-8 text-green-500" />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-1">High-Intent Match Saved!</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Added to Active Pipeline</p>
                </>
              )}
              {swipeAction === 'decline' && (
                <>
                  <div className="w-16 h-16 rounded-full bg-red-500/20 flex items-center justify-center mx-auto mb-3">
                    <X className="w-8 h-8 text-red-500" />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-1">Preference Updated</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">AI learning your preferences</p>
                </>
              )}
              {swipeAction === 'skip' && (
                <>
                  <div className="w-16 h-16 rounded-full bg-blue-500/20 flex items-center justify-center mx-auto mb-3">
                    <Clock className="w-8 h-8 text-blue-500" />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-1">Monitoring Buyer Signals</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Re-evaluate when intent increases</p>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Swipe Card */}
      <div className="flex-1 flex items-center justify-center p-4 pb-32 pt-8">
        <div className="relative w-full max-w-md" style={{ height: '600px' }}>
          <AnimatePresence>
            {currentBuyer && (
              <motion.div
                key={currentBuyer.id}
                drag
                dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
                dragElastic={1}
                onDragEnd={handleDragEnd}
                style={{ x, y, rotate, opacity }}
                className="absolute inset-0 cursor-grab active:cursor-grabbing"
              >
                <div 
                  className={`h-full glass rounded-3xl p-6 border-2 ${
                    currentBuyer.aiIntent === 'hot' ? 'border-red-500/30 shadow-lg shadow-red-500/20' :
                    currentBuyer.aiIntent === 'warm' ? 'border-orange-500/30 shadow-lg shadow-orange-500/20' :
                    'border-gray-200 dark:border-white/10'
                  } overflow-y-auto`}
                >
                  {/* Company Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-3xl">{currentBuyer.flag}</span>
                        <div>
                          <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 leading-tight">
                            {currentBuyer.company}
                          </h2>
                          <p className="text-sm text-gray-600 dark:text-gray-400 flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {currentBuyer.location}
                          </p>
                        </div>
                      </div>
                    </div>
                    
                    {/* AI Intent Thermometer */}
                    <div className="text-center">
                      {React.createElement(getIntentIcon(currentBuyer.aiIntent), {
                        className: `w-8 h-8 mx-auto mb-1 ${getIntentColor(currentBuyer.aiIntent)}`
                      })}
                      <div className="text-xs font-bold uppercase tracking-wider" style={{ color: getIntentColor(currentBuyer.aiIntent).replace('text-', '') }}>
                        {currentBuyer.aiIntent}
                      </div>
                      <motion.div 
                        className="text-xs text-gray-500"
                        animate={liveUpdates[currentBuyer.Buyer_ID]?.animated ? {
                          scale: [1, 1.3, 1],
                          color: ['#6b7280', '#10b981', '#6b7280']
                        } : {}}
                        transition={{ duration: 0.6 }}
                      >
                        {Number(currentBuyer.intentScore || 0).toFixed(3)}%
                      </motion.div>
                    </div>
                  </div>

                  {/* Industry */}
                  <div className="flex items-center gap-4 mb-4 flex-wrap">
                    <div className="flex items-center gap-1 text-sm text-gray-700 dark:text-gray-300">
                      <Package className="w-4 h-4 text-cyan-500" />
                      {currentBuyer.industry}
                    </div>
                  </div>

                  {/* 6-Month Growth Sparkline */}
                  <div className="mb-4 glass rounded-xl p-3 border border-gray-200 dark:border-white/5">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-medium text-gray-600 dark:text-gray-400">6-Month Growth Trend</span>
                      <TrendingUp className="w-4 h-4 text-green-500" />
                    </div>
                    <div className="flex items-end gap-1 h-12">
                      {currentBuyer.growth.map((value, idx) => (
                        <div
                          key={idx}
                          className="flex-1 bg-gradient-to-t from-cyan-500 to-blue-500 rounded-t"
                          style={{ height: `${value}%` }}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Trade DNA Compatibility Rings */}
                  <div className="mb-4">
                    <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100 mb-3">Trade DNA Compatibility</h3>
                    <div className="grid grid-cols-2 gap-3">
                      {Object.entries(currentBuyer.compatibility).map(([key, value]) => (
                        <div key={key} className="glass rounded-xl p-3 border border-gray-200 dark:border-white/5 text-center">
                          <div className="relative w-16 h-16 mx-auto mb-2">
                            <svg className="w-full h-full transform -rotate-90">
                              <circle cx="32" cy="32" r="28" stroke="currentColor" strokeWidth="4" fill="none" className="text-gray-200 dark:text-white/10" />
                              <circle
                                cx="32"
                                cy="32"
                                r="28"
                                stroke="url(#gradient-compat)"
                                strokeWidth="4"
                                fill="none"
                                strokeLinecap="round"
                                strokeDasharray={`${2 * Math.PI * 28}`}
                                strokeDashoffset={`${2 * Math.PI * 28 * (1 - value / 100)}`}
                              />
                            </svg>
                            <div className="absolute inset-0 flex items-center justify-center">
                              <span className="text-sm font-bold text-gray-900 dark:text-gray-100">{Number(value || 0).toFixed(3)}%</span>
                            </div>
                          </div>
                          <div className="text-xs text-gray-600 dark:text-gray-400 capitalize">
                            {key.replace(/([A-Z])/g, ' $1').trim()}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Match Confidence Score */}
                  <div className="glass rounded-xl p-4 border border-cyan-500/30 bg-gradient-to-r from-cyan-500/10 to-blue-500/10 mb-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <motion.div 
                          className="text-3xl font-bold text-gradient mb-1"
                          animate={liveUpdates[currentBuyer.Buyer_ID]?.animated ? {
                            scale: [1, 1.15, 1],
                            y: [0, -5, 0]
                          } : {}}
                          transition={{ duration: 0.5 }}
                        >
                          {Number(currentBuyer.matchConfidence || 0).toFixed(3)}%
                        </motion.div>
                        <div className="text-sm text-gray-600 dark:text-gray-400">
                          {exporterProfile ? 'Personalized Match Score' : 'Match Confidence'}
                        </div>
                      </div>
                      <Zap className="w-8 h-8 text-cyan-400" />
                    </div>
                    
                    {/* Exporter-Specific Compatibility Breakdown */}
                    {currentBuyer.compatibility && exporterProfile && (
                      <div className="mt-3 pt-3 border-t border-cyan-500/20 space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-gray-600 dark:text-gray-400">Industry Fit</span>
                          <span className="font-semibold text-gray-900 dark:text-gray-100">
                            {Number((currentBuyer.compatibility.industry || 0) * 100).toFixed(3)}%
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-gray-600 dark:text-gray-400">Geography</span>
                          <span className="font-semibold text-gray-900 dark:text-gray-100">
                            {Number((currentBuyer.compatibility.geographic || 0) * 100).toFixed(3)}%
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-gray-600 dark:text-gray-400">Capacity Fit</span>
                          <span className="font-semibold text-gray-900 dark:text-gray-100">
                            {Number((currentBuyer.compatibility.capacity || 0) * 100).toFixed(3)}%
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-gray-600 dark:text-gray-400">Buyer Strength</span>
                          <span className="font-semibold text-gray-900 dark:text-gray-100">
                            {Number((currentBuyer.compatibility.buyer_strength || 0) * 100).toFixed(3)}%
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Quick Info */}
                  <div className="space-y-2 mb-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600 dark:text-gray-400">Seeking</span>
                      <span className="text-gray-900 dark:text-gray-100 font-medium text-right">{currentBuyer.seeking}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600 dark:text-gray-400">Last Active</span>
                      <span className="text-gray-900 dark:text-gray-100 font-medium">{currentBuyer.lastActive}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600 dark:text-gray-400">Risk Level</span>
                      <span className={`font-medium capitalize ${getRiskColor(currentBuyer.riskLevel)}`}>
                        {currentBuyer.riskLevel}
                      </span>
                    </div>
                  </div>

                  {/* View Details Button */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      setSelectedBuyer(currentBuyer)
                      setShowDetailModal(true)
                    }}
                    className="w-full py-3 glass rounded-xl border border-gray-200 dark:border-white/10 text-gray-900 dark:text-gray-100 font-semibold hover:border-cyan-500/50 transition-all duration-300 flex items-center justify-center gap-2"
                  >
                    <Eye className="w-5 h-5" />
                    Why This Match?
                  </button>

                  <svg className="absolute" width="0" height="0">
                    <defs>
                      <linearGradient id="gradient-compat" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#06b6d4" />
                        <stop offset="100%" stopColor="#3b82f6" />
                      </linearGradient>
                    </defs>
                  </svg>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Swipe Indicators */}
          <div className="absolute -bottom-20 left-0 right-0 flex items-center justify-center gap-6">
            <button
              onClick={handleDecline}
              className="w-16 h-16 rounded-full bg-red-500/20 border-2 border-red-500 flex items-center justify-center hover:scale-110 transition-transform"
            >
              <X className="w-8 h-8 text-red-500" />
            </button>
            <button
              onClick={handleSkip}
              className="w-14 h-14 rounded-full bg-blue-500/20 border-2 border-blue-500 flex items-center justify-center hover:scale-110 transition-transform"
            >
              <Clock className="w-6 h-6 text-blue-500" />
            </button>
            <button
              onClick={handleAccept}
              className="w-16 h-16 rounded-full bg-green-500/20 border-2 border-green-500 flex items-center justify-center hover:scale-110 transition-transform"
            >
              <Check className="w-8 h-8 text-green-500" />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Navigation */}
      <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} accepted={accepted} watchlist={watchlist} />

      {/* Detail Modal */}
      <DetailModal
        isOpen={showDetailModal}
        onClose={() => setShowDetailModal(false)}
        buyer={selectedBuyer}
      />
    </div>
  )
}

const BottomNav = ({ activeTab, setActiveTab, accepted, watchlist }) => {
  const tabs = [
    { id: 'discover', label: 'Discover', icon: Zap },
    { id: 'watchlist', label: 'Watchlist', icon: Eye, badge: watchlist.length },
    { id: 'accepted', label: 'Accepted', icon: Users, badge: accepted.length },
    { id: 'insights', label: 'Insights', icon: BarChart3 }
  ]

  return (
    <div className="fixed bottom-0 left-0 right-0 glass border-t border-gray-200 dark:border-white/10 pb-safe">
      <div className="flex items-center justify-around px-4 py-3">
        {tabs.map((tab) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className="flex flex-col items-center gap-1 relative"
            >
              <div className="relative">
                <Icon className={`w-6 h-6 ${isActive ? 'text-cyan-500' : 'text-gray-500 dark:text-gray-400'}`} />
                {tab.badge > 0 && (
                  <div className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-red-500 flex items-center justify-center">
                    <span className="text-xs text-white font-bold">{tab.badge}</span>
                  </div>
                )}
              </div>
              <span className={`text-xs ${isActive ? 'text-cyan-500 font-medium' : 'text-gray-500 dark:text-gray-400'}`}>
                {tab.label}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

const DetailModal = ({ isOpen, onClose, buyer }) => {
  const [explanation, setExplanation] = useState(null)
  const [loading, setLoading] = useState(false)

  // Fetch detailed explanation when modal opens
  useEffect(() => {
    if (isOpen && buyer) {
      const fetchExplanation = async () => {
        setLoading(true)
        try {
          const buyerId = buyer.Buyer_ID
          const explainData = await explainBuyerScoreDetailed(buyerId)
          setExplanation(explainData)
        } catch (error) {
          console.error('Failed to load explanation:', error)
          setExplanation(null)
        } finally {
          setLoading(false)
        }
      }
      fetchExplanation()
    }
  }, [isOpen, buyer])

  if (!isOpen || !buyer) return null

  // Use API explanation if available, show loading state if not
  const strengths = explanation?.drivers?.map(d => d.message) || []
  const opportunities = explanation?.drivers?.slice(1, 4).map(d => `${d.component}: ${d.message}`) || []
  const considerations = explanation?.penalties?.map(p => p.message) || []
  const overallAssessment = explanation?.overall_assessment || (loading ? 'Loading explanation from API...' : 'Click to load detailed explanation')

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-end md:items-center justify-center p-0 md:p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        className="w-full md:max-w-2xl glass md:rounded-2xl border-t md:border border-gray-200 dark:border-white/10 max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header - Fixed at top */}
        <div className="glass border-b border-gray-200 dark:border-white/10 p-4 flex items-center justify-between flex-shrink-0">
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">Why This Match?</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400">{buyer.company}</p>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-full glass border border-gray-200 dark:border-white/10 flex items-center justify-center hover:bg-gray-100 dark:hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content Area */}
        <div className="p-6 space-y-6 overflow-y-auto flex-1">
          {/* Loading State */}
          {loading && (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-500"></div>
              <span className="ml-3 text-sm text-gray-600 dark:text-gray-400">Loading detailed explanation...</span>
            </div>
          )}

          {!loading && (
            <>
              {/* Match Overview */}
              <div className="glass rounded-2xl p-4 border border-cyan-500/30 bg-gradient-to-r from-cyan-500/10 to-blue-500/10">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className="text-4xl font-bold text-gradient mb-1">{Number(buyer.matchConfidence || 0).toFixed(3)}%</div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">Overall Match Score</div>
                  </div>
                  <div className="text-right">
                    {React.createElement(getIntentIcon(buyer.aiIntent), {
                      className: `w-12 h-12 mb-1 ${getIntentColor(buyer.aiIntent)}`
                    })}
                    <div className="text-xs font-bold uppercase">{buyer.aiIntent} Intent</div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <div className="text-gray-600 dark:text-gray-400">Avg Deal Size</div>
                    <div className="text-gray-900 dark:text-gray-100 font-semibold">{buyer.avgDealSize}</div>
                  </div>
                  <div>
                    <div className="text-gray-600 dark:text-gray-400">Response Rate</div>
                    <div className="text-gray-900 dark:text-gray-100 font-semibold">{buyer.responseRate}</div>
                  </div>
                  <div>
                    <div className="text-gray-600 dark:text-gray-400">Trading History</div>
                    <div className="text-gray-900 dark:text-gray-100 font-semibold">{buyer.tradingHistory}</div>
                  </div>
                  <div>
                    <div className="text-gray-600 dark:text-gray-400">Risk Level</div>
                    <div className={`font-semibold capitalize ${getRiskColor(buyer.riskLevel)}`}>{buyer.riskLevel}</div>
                  </div>
                </div>
              </div>

              {/* Overall Assessment */}
              {explanation && (
                <div className="glass rounded-2xl p-4 border border-blue-500/30 bg-gradient-to-r from-blue-500/10 to-purple-500/10">
                  <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100 mb-2 flex items-center gap-2">
                    <Award className="w-4 h-4 text-blue-500" />
                    Match Assessment: {explanation.overall_assessment}
                  </h3>
                  <p className="text-sm text-gray-800 dark:text-gray-300">{explanation.summary}</p>
                </div>
              )}

              {/* Strengths */}
              {strengths.length > 0 && (
                <div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
                    <Award className="w-5 h-5 text-green-500" />
                    Key Strengths
                  </h3>
                  <div className="space-y-2">
                    {strengths.map((strength, idx) => (
                      <div key={idx} className="flex items-start gap-3 glass rounded-xl p-3 border border-gray-200 dark:border-white/5">
                        <Check className="w-5 h-5 text-green-500 shrink-0 mt-0.5" />
                        <span className="text-sm text-gray-800 dark:text-gray-300">{strength}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Opportunities */}
              {opportunities.length > 0 && (
                <div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-cyan-500" />
                    Growth Opportunities
                  </h3>
                  <div className="space-y-2">
                    {opportunities.map((opportunity, idx) => (
                      <div key={idx} className="flex items-start gap-3 glass rounded-xl p-3 border border-gray-200 dark:border-white/5">
                        <Zap className="w-5 h-5 text-cyan-500 shrink-0 mt-0.5" />
                        <span className="text-sm text-gray-800 dark:text-gray-300">{opportunity}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Considerations */}
              {considerations.length > 0 && (
                <div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
                    <AlertCircle className="w-5 h-5 text-yellow-500" />
                    Important Considerations
                  </h3>
                  <div className="space-y-2">
                    {considerations.map((consideration, idx) => (
                      <div key={idx} className="flex items-start gap-3 glass rounded-xl p-3 border border-gray-200 dark:border-white/5">
                        <AlertCircle className="w-5 h-5 text-yellow-500 shrink-0 mt-0.5" />
                        <span className="text-sm text-gray-800 dark:text-gray-300">{consideration}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Actionable Recommendation */}
              {explanation && explanation.overall_assessment && (
                <div className="glass rounded-2xl p-4 border border-cyan-500/30 bg-gradient-to-r from-cyan-500/10 to-blue-500/10">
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

              {/* Action Buttons */}
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    onClose()
                    // Handle accept logic
                  }}
                  className="flex-1 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl font-semibold hover:shadow-lg hover:shadow-green-500/50 transition-all duration-300"
                >
                  Add to Pipeline
                </button>
                <button
                  onClick={onClose}
                  className="px-6 py-3 glass rounded-xl border border-gray-200 dark:border-white/10 text-gray-900 dark:text-gray-100 font-semibold hover:border-cyan-500/50 transition-all duration-300"
                >
                  Skip for Now
                </button>
              </div>
            </>
          )}
        </div>
      </motion.div>
    </motion.div>
  )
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

const getRiskColor = (risk) => {
  switch (risk) {
    case 'low': return 'text-green-500'
    case 'medium': return 'text-yellow-500'
    case 'high': return 'text-red-500'
    default: return 'text-gray-400'
  }
}

export default MobileMatchEngine
