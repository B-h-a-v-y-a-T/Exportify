import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Target, TrendingUp, Award, Zap, Brain, CheckCircle, BarChart3, Loader2 } from 'lucide-react'
import { getStatistics, getTopBuyers, explainBuyerScore } from '../../services/scoringApiService'

const ScoringIntelligence = () => {
  const [selectedModel, setSelectedModel] = useState('comprehensive')
  const [statistics, setStatistics] = useState(null)
  const [topBuyers, setTopBuyers] = useState([])
  const [selectedBuyerExplanation, setSelectedBuyerExplanation] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadData = async () => {
      setLoading(true)
      try {
        const [stats, buyers] = await Promise.all([
          getStatistics(),
          getTopBuyers(10)
        ])
        setStatistics(stats)
        setTopBuyers(buyers.top_buyers || [])
        
        // Load explanation for top buyer
        if (buyers.top_buyers && buyers.top_buyers.length > 0) {
          const explanation = await explainBuyerScore(buyers.top_buyers[0].Buyer_ID)
          setSelectedBuyerExplanation(explanation)
        }
      } catch (error) {
        console.error('Error loading scoring data:', error)
      } finally {
        setLoading(false)
      }
    }
    
    loadData()
  }, [])

  const scoringModels = [
    {
      id: 'comprehensive',
      name: 'Comprehensive Model',
      accuracy: 96.2,
      description: 'Holistic analysis combining all signals',
      factors: [
        { name: 'Product Compatibility', weight: 35, importance: 'Critical' },
        { name: 'Geography Fit', weight: 20, importance: 'High' },
        { name: 'Trade Momentum', weight: 23, importance: 'High' },
        { name: 'Buyer Intent', weight: 15, importance: 'Medium' },
        { name: 'Financial Strength', weight: 7, importance: 'Low' }
      ]
    },
    {
      id: 'rapid',
      name: 'Rapid Match Model',
      accuracy: 89.5,
      description: 'Fast processing for high-volume matching',
      factors: [
        { name: 'Product Match', weight: 50, importance: 'Critical' },
        { name: 'Price Range', weight: 30, importance: 'High' },
        { name: 'Location', weight: 20, importance: 'Medium' }
      ]
    },
    {
      id: 'strategic',
      name: 'Strategic Growth Model',
      accuracy: 93.8,
      description: 'Long-term relationship potential focus',
      factors: [
        { name: 'Market Expansion Potential', weight: 30, importance: 'Critical' },
        { name: 'Certification Alignment', weight: 25, importance: 'High' },
        { name: 'Trade History', weight: 20, importance: 'High' },
        { name: 'Company Growth Rate', weight: 15, importance: 'Medium' },
        { name: 'Network Effects', weight: 10, importance: 'Low' }
      ]
    }
  ]

  const performanceMetrics = [
    { label: 'Matches Scored', value: '45,892', trend: '+12%', icon: Target },
    { label: 'Avg Accuracy', value: '94.2%', trend: '+2.3%', icon: Award },
    { label: 'Processing Speed', value: '0.3s', trend: '-15%', icon: Zap },
    { label: 'Model Updates', value: '142', trend: '+8', icon: Brain }
  ]

  const model = scoringModels.find(m => m.id === selectedModel)

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Scoring Intelligence</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">AI-powered matching algorithms and performance metrics</p>
        </div>
      </motion.div>

      {/* Performance Metrics */}
      <div className="grid grid-cols-4 gap-6">
        {performanceMetrics.map((metric, idx) => {
          const Icon = metric.icon
          return (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              className="glass rounded-2xl p-6 border border-gray-200 dark:border-white/10"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-500/20 flex items-center justify-center">
                  <Icon className="w-6 h-6 text-cyan-400" />
                </div>
                <span className={`text-sm font-semibold ${
                  metric.trend.startsWith('+') ? 'text-green-500' : 'text-cyan-400'
                }`}>
                  {metric.trend}
                </span>
              </div>
              <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">{metric.value}</div>
              <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">{metric.label}</div>
            </motion.div>
          )
        })}
      </div>

      {/* Model Selection */}
      <div className="glass rounded-2xl p-6 border border-gray-200 dark:border-white/10">
        <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-4">Scoring Models</h2>
        <div className="grid grid-cols-3 gap-4 mb-6">
          {scoringModels.map((m) => (
            <button
              key={m.id}
              onClick={() => setSelectedModel(m.id)}
              className={`p-4 rounded-xl border-2 transition-all duration-300 text-left ${
                selectedModel === m.id
                  ? 'border-cyan-500 bg-cyan-500/10'
                  : 'border-gray-200 dark:border-white/10 hover:border-cyan-500/50'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-bold text-gray-900 dark:text-gray-100">{m.name}</h3>
                {selectedModel === m.id && <CheckCircle className="w-5 h-5 text-cyan-500" />}
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">{m.description}</p>
              <div className="text-2xl font-bold text-cyan-600 dark:text-cyan-400">{m.accuracy}%</div>
              <div className="text-xs text-gray-500 dark:text-gray-500">Accuracy</div>
            </button>
          ))}
        </div>

        {/* Model Details */}
        <motion.div
          key={selectedModel}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass rounded-xl p-6 border border-cyan-500/30 bg-gradient-to-r from-cyan-500/5 to-blue-500/5"
        >
          <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-4">
            {model.name} - Weighting Factors
          </h3>
          <div className="space-y-4">
            {model.factors.map((factor, idx) => (
              <div key={idx}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-800 dark:text-gray-300">{factor.name}</span>
                  <div className="flex items-center gap-3">
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      factor.importance === 'Critical' ? 'bg-red-500/20 text-red-400' :
                      factor.importance === 'High' ? 'bg-yellow-500/20 text-yellow-400' :
                      factor.importance === 'Medium' ? 'bg-blue-500/20 text-blue-400' :
                      'bg-gray-500/20 text-gray-400'
                    }`}>
                      {factor.importance}
                    </span>
                    <span className="text-sm font-bold text-gray-900 dark:text-gray-100">{factor.weight}%</span>
                  </div>
                </div>
                <div className="w-full h-2 bg-gray-200 dark:bg-white/10 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${factor.weight}%` }}
                    transition={{ delay: idx * 0.1, duration: 0.8 }}
                    className="h-full bg-gradient-to-r from-cyan-500 to-blue-500"
                  />
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* AI Insights */}
      <div className="grid grid-cols-2 gap-6">
        {/* Real-Time Statistics */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="glass rounded-2xl p-6 border border-gray-200 dark:border-white/10"
        >
          <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-cyan-400" />
            Real-Time Dataset Statistics
          </h3>
          
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
            </div>
          ) : statistics ? (
            <div className="space-y-4">
              <div>
                <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">Total Buyers Scored</div>
                <div className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                  {statistics.total_buyers.toLocaleString()}
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">Mean Score</div>
                  <div className="text-2xl font-bold text-cyan-600 dark:text-cyan-400">
                    {(statistics.score_statistics.mean * 100).toFixed(1)}%
                  </div>
                </div>
                <div>
                  <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">Top Score</div>
                  <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                    {(statistics.score_statistics.max * 100).toFixed(1)}%
                  </div>
                </div>
              </div>
              
              <div className="pt-4 border-t border-gray-200 dark:border-white/10">
                <div className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Score Distribution</div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Excellent (≥80%)</span>
                    <span className="text-sm font-bold text-green-500">
                      {statistics.score_distribution.excellent} buyers
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Good (60-80%)</span>
                    <span className="text-sm font-bold text-blue-500">
                      {statistics.score_distribution.good} buyers
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Average (40-60%)</span>
                    <span className="text-sm font-bold text-yellow-500">
                      {statistics.score_distribution.average} buyers
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Below Average</span>
                    <span className="text-sm font-bold text-gray-500">
                      {statistics.score_distribution.below_average} buyers
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">Failed to load statistics</div>
          )}
        </motion.div>

        {/* Scoring Formula Breakdown */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="glass rounded-2xl p-6 border border-gray-200 dark:border-white/10"
        >
          <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-4">
            Advanced Scoring Formula
          </h3>
          <div className="space-y-4">
            <div className="text-sm text-gray-600 dark:text-gray-400">
              The EXIM scoring engine uses 8 modular components:
            </div>
            
            <div className="space-y-3">
              <div className="glass rounded-lg p-3 border border-cyan-500/20">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium text-gray-800 dark:text-gray-300">Intent Block</span>
                  <span className="text-sm font-bold text-cyan-600">40%</span>
                </div>
                <div className="text-xs text-gray-600 dark:text-gray-400">
                  Intent + Momentum consistency
                </div>
              </div>
              
              <div className="glass rounded-lg p-3 border border-blue-500/20">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium text-gray-800 dark:text-gray-300">Alignment Score</span>
                  <span className="text-sm font-bold text-blue-600">25%</span>
                </div>
                <div className="text-xs text-gray-600 dark:text-gray-400">
                  Intent ⊠ Credibility match
                </div>
              </div>
              
              <div className="glass rounded-lg p-3 border border-purple-500/20">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium text-gray-800 dark:text-gray-300">Credibility Score</span>
                  <span className="text-sm font-bold text-purple-600">20%</span>
                </div>
                <div className="text-xs text-gray-600 dark:text-gray-400">
                  Payment history + Response time
                </div>
              </div>
              
              <div className="glass rounded-lg p-3 border border-green-500/20">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium text-gray-800 dark:text-gray-300">Size Compatibility</span>
                  <span className="text-sm font-bold text-green-600">10%</span>
                </div>
                <div className="text-xs text-gray-600 dark:text-gray-400">
                  Order size vs capacity match
                </div>
              </div>
              
              <div className="glass rounded-lg p-3 border border-yellow-500/20">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium text-gray-800 dark:text-gray-300">Strategic Fit</span>
                  <span className="text-sm font-bold text-yellow-600">5%</span>
                </div>
                <div className="text-xs text-gray-600 dark:text-gray-400">
                  Geography + Industry match
                </div>
              </div>
            </div>
            
            <div className="pt-3 border-t border-gray-200 dark:border-white/10">
              <div className="text-xs text-gray-600 dark:text-gray-400 mb-2">
                Adjustments applied:
              </div>
              <div className="text-xs text-gray-700 dark:text-gray-300 space-y-1">
                <div>• Risk Factor (size-based sensitivity)</div>
                <div>• Volatility Score (currency stability)</div>
                <div>• Industry normalization (percentile rank)</div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Top Scored Buyers with Explanations */}
      {!loading && topBuyers.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass rounded-2xl p-6 border border-gray-200 dark:border-white/10"
        >
          <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-4">
            Top Scored Buyers - Detailed Breakdown
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {topBuyers.slice(0, 6).map((buyer, idx) => (
              <div key={buyer.Buyer_ID} className="glass rounded-xl p-4 border border-cyan-500/20">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <div className="font-bold text-gray-900 dark:text-gray-100">
                      {buyer.Buyer_ID}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      {buyer.Country} • {buyer.Industry}
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-gradient">
                      {(buyer.Final_Score * 100).toFixed(1)}%
                    </div>
                    <div className="text-xs text-gray-500">Score</div>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-600 dark:text-gray-400">Intent</span>
                    <span className="font-semibold text-cyan-600">
                      {(buyer.Intent_Block * 100).toFixed(0)}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-600 dark:text-gray-400">Credibility</span>
                    <span className="font-semibold text-green-600">
                      {(buyer.Credibility_Score * 100).toFixed(0)}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-600 dark:text-gray-400">Order Size</span>
                    <span className="font-semibold text-gray-700 dark:text-gray-300">
                      {buyer.Avg_Order_Tons.toFixed(0)} tons
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
          
          {selectedBuyerExplanation && (
            <div className="mt-6 glass rounded-xl p-6 border border-cyan-500/30 bg-gradient-to-r from-cyan-500/5 to-blue-500/5">
              <h4 className="text-md font-bold text-gray-900 dark:text-gray-100 mb-4">
                Detailed Breakdown: {selectedBuyerExplanation.Buyer_ID}
              </h4>
              
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <div className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                    Score Components
                  </div>
                  <div className="space-y-2">
                    {Object.entries(selectedBuyerExplanation.Components).map(([key, value]) => (
                      <div key={key} className="flex items-center justify-between">
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          {key.replace(/_/g, ' ')}
                        </span>
                        <span className="text-sm font-bold text-cyan-600">
                          {(value * 100).toFixed(1)}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                
                <div>
                  <div className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                    Business Details
                  </div>
                  <div className="space-y-2">
                    {Object.entries(selectedBuyerExplanation.Details).map(([key, value]) => (
                      <div key={key} className="flex items-center justify-between">
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          {key.replace(/_/g, ' ')}
                        </span>
                        <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                          {value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </div>
  )
}

export default ScoringIntelligence
