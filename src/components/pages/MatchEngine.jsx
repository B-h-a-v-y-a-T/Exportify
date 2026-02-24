import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence, useMotionValue, useTransform } from 'framer-motion'
import { X, Heart, Zap, MapPin, Package, TrendingUp, Activity, ChevronDown, ChevronUp, ArrowRight, ArrowLeft, ArrowUp, Check, Clock, Eye, Globe } from 'lucide-react'
import ScoringDrawer from '../match/ScoringDrawer'
import OutreachModal from '../match/OutreachModal'
import { 
  loadMatches, 
  explainBuyerScoreDetailed,
  getExporters,
  getExporterProfile,
  getExporterMatches
} from '../../services/scoringApiService'

const MatchEngine = () => {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [outreachOpen, setOutreachOpen] = useState(false)
  const [selectedMatch, setSelectedMatch] = useState(null)
  const [showDetails, setShowDetails] = useState(false)
  const [keyAction, setKeyAction] = useState(null)
  const [accepted, setAccepted] = useState([])
  const [watchlist, setWatchlist] = useState([])
  const [matches, setMatches] = useState([])
  const [explanation, setExplanation] = useState(null)
  const [loadingExplanation, setLoadingExplanation] = useState(false)
  
  // Exporter-centric state
  const [exporters, setExporters] = useState([])
  const [currentExporter, setCurrentExporter] = useState(null)
  const [exporterProfile, setExporterProfile] = useState(null)
  const [exporterLoading, setExporterLoading] = useState(false)

  // DEBUG: Log component mount
  useEffect(() => {
    console.log('ACTIVE MATCH COMPONENT: MatchEngine.jsx')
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
    
    // Fetch profile independently
    getExporterProfile(currentExporter)
      .then(profile => {
        console.log('Exporter profile loaded:', profile)
        setExporterProfile(profile)
      })
      .catch(err => {
        console.error('Failed to load exporter profile:', err)
      })
    
    // Fetch matches independently
    getExporterMatches(currentExporter, 50)
      .then(matchData => {
        console.log('Exporter matches loaded:', matchData?.matches?.length || 0, 'matches')
        console.log('Sample Match:', matchData?.matches?.[0])
        if (matchData && matchData.matches && matchData.matches.length > 0) {
          console.log(`✅ MATCH SUCCESS: Loaded ${matchData.matches.length} matches for ${currentExporter} from Backend API`)
          setMatches(matchData.matches)
        } else {
          console.warn('⚠️ MATCH WARNING: Backend returned empty matches, using fallback')
          return loadMatches(50).then(apiMatches => {
            if (apiMatches && apiMatches.length > 0) {
              setMatches(apiMatches)
            } else {
              setMatches(getHardcodedMatches())
            }
          })
        }
      })
      .catch(err => {
        console.error('❌ MATCH ERROR: Backend API call failed:', err)
        console.log('Falling back to generic matches due to API error')
        loadMatches(50)
          .then(apiMatches => {
            if (apiMatches && apiMatches.length > 0) setMatches(apiMatches)
            else setMatches(getHardcodedMatches())
          })
          .catch(() => setMatches(getHardcodedMatches()))
      })
      .finally(() => {
        setExporterLoading(false)
      })
    
    setCurrentIndex(0)
  }, [currentExporter])

  // Fetch detailed explanation when showDetails is toggled
  useEffect(() => {
    if (showDetails && currentMatch) {
      const fetchExplanation = async () => {
        setLoadingExplanation(true)
        try {
          const buyerId = currentMatch.Buyer_ID || currentMatch.id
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
  }, [showDetails, currentIndex])

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (currentIndex >= matches.length) return
      
      if (e.key === 'ArrowRight') {
        handleAccept()
      } else if (e.key === 'ArrowLeft') {
        handleDecline()
      } else if (e.key === 'ArrowUp') {
        handleSkip()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [currentIndex])

  const handleAccept = () => {
    setKeyAction('accept')
    setAccepted([...accepted, matches[currentIndex]])
    setTimeout(() => {
      setCurrentIndex(currentIndex + 1)
      setKeyAction(null)
    }, 800)
  }

  const handleDecline = () => {
    setKeyAction('decline')
    setTimeout(() => {
      setCurrentIndex(currentIndex + 1)
      setKeyAction(null)
    }, 800)
  }

  const handleSkip = () => {
    setKeyAction('skip')
    setWatchlist([...watchlist, { ...matches[currentIndex], addedAt: new Date(), scoreChange: 0 }])
    setTimeout(() => {
      setCurrentIndex(currentIndex + 1)
      setKeyAction(null)
    }, 800)
  }

  const currentMatch = matches[currentIndex]

  // Fallback hardcoded matches for when API is unavailable
  const getHardcodedMatches = () => [
    {
      id: 1,
      Buyer_ID: 'DEMO_001',
      exporter: {
        name: 'TechComponents India Pvt Ltd',
        location: 'Mumbai, India',
        products: 'Electronics Components, PCBs',
        capacity: '50,000 units/month',
        certifications: ['ISO 9001', 'CE', 'RoHS']
      },
      buyer: {
        name: 'Dubai Electronics Distribution LLC',
        location: 'Dubai, UAE',
        seeking: 'Electronics Components'
      },
      matchScore: 96,
      signals: [
        { type: 'product', label: 'Product Match', score: 98 },
        { type: 'geography', label: 'Geography Alignment', score: 92 },
        { type: 'momentum', label: 'Trade Momentum', score: 95 },
        { type: 'activity', label: 'Buyer Activity', score: 97 }
      ],
      breakdown: {
        productCompatibility: 35,
        geographyFit: 20,
        tradeMomentum: 23,
        buyerIntent: 18
      }
    },
    {
      id: 2,
      Buyer_ID: 'DEMO_002',
      exporter: {
        name: 'Premium Textiles Bangladesh',
        location: 'Dhaka, Bangladesh',
        products: 'Cotton Fabrics, Garments',
        capacity: '100,000 meters/month',
        certifications: ['GOTS', 'Fair Trade', 'OEKO-TEX']
      },
      buyer: {
        name: 'European Fashion Imports GmbH',
        location: 'Berlin, Germany',
        seeking: 'Sustainable Cotton Textiles'
      },
      matchScore: 92,
      signals: [
        { type: 'product', label: 'Product Match', score: 95 },
        { type: 'geography', label: 'Geography Alignment', score: 85 },
        { type: 'momentum', label: 'Trade Momentum', score: 93 },
        { type: 'activity', label: 'Buyer Activity', score: 94 }
      ],
      breakdown: {
        productCompatibility: 33,
        geographyFit: 18,
        tradeMomentum: 22,
        buyerIntent: 19
      }
    }
  ]
  const x = useMotionValue(0)
  const rotate = useTransform(x, [-200, 200], [-25, 25])
  const opacity = useTransform(x, [-200, -100, 0, 100, 200], [0, 1, 1, 1, 0])

  const handleDragEnd = (event, info) => {
    const swipeThreshold = 100
    if (info.offset.x > swipeThreshold) {
      handleShortlist()
    } else if (info.offset.x < -swipeThreshold) {
      handleReject()
    }
  }

  const handleReject = () => {
    setCurrentIndex((prev) => (prev + 1) % matches.length)
  }

  const handleShortlist = () => {
    setCurrentIndex((prev) => (prev + 1) % matches.length)
  }

  const handleConnect = () => {
    setSelectedMatch(currentMatch)
    setOutreachOpen(true)
  }

  const getSignalIcon = (type) => {
    switch (type) {
      case 'product': return Package
      case 'geography': return MapPin
      case 'momentum': return TrendingUp
      case 'activity': return Activity
      default: return Zap
    }
  }

  // Guard against no matches loaded yet
  if (!currentMatch || matches.length === 0) {
    return (
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-2">Match Engine</h1>
          <p className="text-gray-600 dark:text-gray-400">AI-powered trade matchmaking intelligence</p>
        </div>
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-500 mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400">Loading matches...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-2">
          {currentExporter ? 'Your Personalized Matches' : 'Match Engine'}
        </h1>
        <p className="text-gray-600 dark:text-gray-400">AI-powered trade matchmaking intelligence</p>
      </div>

      {/* Exporter Selector - ALWAYS RENDERED */}
      <div className="mb-6 glass rounded-2xl p-6 border border-cyan-500/30">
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
                  {matches.length}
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

      {/* Match Card Container */}
      <div className="flex flex-col items-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentMatch.id}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            style={{ x, rotate, opacity }}
            onDragEnd={handleDragEnd}
            className="w-full max-w-2xl"
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              className="glass rounded-3xl border border-gray-300 dark:border-white/20 overflow-hidden cursor-grab active:cursor-grabbing max-h-[80vh] flex flex-col"
            >
              {/* Match Score Header */}
              <div className="relative bg-gradient-to-r from-cyan-500/20 via-blue-500/20 to-purple-500/20 p-8 border-b border-gray-200 dark:border-white/10">
                <div className="text-center">
                  <div className="inline-block">
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
                      className="text-7xl font-bold text-gradient mb-2"
                    >
                      {Number(currentMatch.matchScore || 0).toFixed(3)}%
                    </motion.div>
                    <div className="text-gray-700 dark:text-gray-300 text-sm font-medium">Match Score</div>
                  </div>
                </div>

                {/* Signal Badges */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6">
                  {currentMatch.signals.map((signal, idx) => {
                    const Icon = getSignalIcon(signal.type)
                    return (
                      <motion.div
                        key={signal.type}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3 + idx * 0.1 }}
                        className="glass rounded-xl p-3 border border-gray-200 dark:border-white/10 text-center"
                      >
                        <Icon className="w-4 h-4 text-cyan-400 mx-auto mb-1" />
                        <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">{signal.label}</div>
                        <div className="text-lg font-bold text-gray-900 dark:text-gray-100">{signal.score}%</div>
                      </motion.div>
                    )
                  })}
                </div>
              </div>

              {/* Match Details */}
              <div className="p-8 overflow-y-auto flex-1">
                {/* Exporter Section */}
                <div className="mb-6">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-1 h-6 bg-cyan-500 rounded-full" />
                    <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">Exporter</h3>
                  </div>
                  <div className="glass rounded-xl p-4 border border-gray-200 dark:border-white/10">
                    <h4 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">{currentMatch.exporter.name}</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                        <MapPin className="w-4 h-4" />
                        <span>{currentMatch.exporter.location}</span>
                      </div>
                      <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                        <Package className="w-4 h-4" />
                        <span>{currentMatch.exporter.products}</span>
                      </div>
                      <div className="text-gray-600 dark:text-gray-400">
                        <span className="font-medium">Capacity:</span> {currentMatch.exporter.capacity}
                      </div>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {currentMatch.exporter.certifications.map(cert => (
                          <span key={cert} className="px-2 py-1 bg-cyan-500/20 text-cyan-400 rounded-lg text-xs">
                            {cert}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Buyer Section */}
                <div className="mb-6">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-1 h-6 bg-blue-500 rounded-full" />
                    <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">Buyer</h3>
                  </div>
                  <div className="glass rounded-xl p-4 border border-gray-200 dark:border-white/10">
                    <h4 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">{currentMatch.buyer.name}</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center gap-2 text-gray-400">
                        <MapPin className="w-4 h-4" />
                        <span>{currentMatch.buyer.location}</span>
                      </div>
                      <div className="flex items-center gap-2 text-gray-400">
                        <Package className="w-4 h-4" />
                        <span>Seeking: {currentMatch.buyer.seeking}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Why This Match Section */}
                <motion.button
                  onClick={() => setShowDetails(!showDetails)}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  className="w-full glass rounded-xl p-4 border border-cyan-500/30 bg-gradient-to-r from-cyan-500/10 to-blue-500/10 flex items-center justify-between hover:border-cyan-500/50 transition-all"
                >
                  <span className="text-cyan-400 font-medium">Why This Match?</span>
                  {showDetails ? (
                    <ChevronUp className="w-5 h-5 text-cyan-400" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-cyan-400" />
                  )}
                </motion.button>

                <AnimatePresence>
                  {showDetails && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-4 glass rounded-xl p-4 border border-gray-200 dark:border-white/10">
                        {loadingExplanation ? (
                          <div className="flex items-center justify-center py-4">
                            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-cyan-500"></div>
                            <span className="ml-2 text-sm text-gray-600 dark:text-gray-400">Loading explanation...</span>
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
                        {!loadingExplanation && !explanation && currentMatch.breakdown && (
                          <div className="space-y-2 mt-4">
                            <div className="text-xs text-gray-600 dark:text-gray-400 font-medium mb-2">Score Breakdown:</div>
                            {Object.entries(currentMatch.breakdown).map(([key, value]) => (
                              <div key={key} className="flex items-center gap-3">
                                <span className="text-xs text-gray-600 dark:text-gray-400 w-40">
                                  {key.replace(/([A-Z])/g, ' $1').trim()}
                                </span>
                                <div className="flex-1 h-2 bg-gray-200 dark:bg-white/10 rounded-full overflow-hidden">
                                  <motion.div
                                    initial={{ width: 0 }}
                                    animate={{ width: `${(value / 35) * 100}%` }}
                                    transition={{ delay: 0.2, duration: 0.8 }}
                                    className="h-full bg-gradient-to-r from-cyan-500 to-blue-500"
                                  />
                                </div>
                                <span className="text-xs text-gray-800 dark:text-gray-300 font-medium w-12 text-right">{value}%</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          </motion.div>
        </AnimatePresence>

        {/* Action Buttons */}
        <div className="flex items-center gap-4 mt-8">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleReject}
            className="w-16 h-16 rounded-full bg-red-500/20 border-2 border-red-500/50 flex items-center justify-center hover:bg-red-500/30 transition-all"
          >
            <X className="w-7 h-7 text-red-400" />
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleShortlist}
            className="w-16 h-16 rounded-full bg-yellow-500/20 border-2 border-yellow-500/50 flex items-center justify-center hover:bg-yellow-500/30 transition-all"
          >
            <Heart className="w-7 h-7 text-yellow-400" />
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleConnect}
            className="w-16 h-16 rounded-full bg-gradient-to-r from-cyan-500 to-blue-600 border-2 border-cyan-400/50 flex items-center justify-center hover:shadow-lg hover:shadow-cyan-500/50 transition-all"
          >
            <Zap className="w-7 h-7 text-white" />
          </motion.button>
        </div>

        {/* Progress Indicator */}
        <div className="mt-6 flex items-center gap-2">
          {matches.map((_, idx) => (
            <div
              key={idx}
              className={`h-1.5 rounded-full transition-all ${
                idx === currentIndex
                  ? 'w-8 bg-cyan-500'
                  : 'w-1.5 bg-white/20'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Scoring Drawer */}
      <ScoringDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        match={currentMatch}
      />

      {/* Outreach Modal */}
      <OutreachModal
        isOpen={outreachOpen}
        onClose={() => setOutreachOpen(false)}
        match={selectedMatch}
      />
    </div>
  )
}

export default MatchEngine
