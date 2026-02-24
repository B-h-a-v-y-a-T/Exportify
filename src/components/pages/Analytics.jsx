import React, { useMemo, useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  BarChart3, TrendingUp, Globe, Target, Award, Activity,
  CheckCircle, AlertCircle, Brain, Sparkles, LineChart, Users, Package, Loader2
} from 'lucide-react'
import { getInitialBuyers } from '../../services/dataService'
import { getBuyers } from '../../services/scoringApiService'

const Analytics = ({ dataset }) => {
  const [backendBuyers, setBackendBuyers] = useState(null)
  const [fetchingBackend, setFetchingBackend] = useState(false)

  // When dataset is uploaded (object format), fetch real scored data from backend
  useEffect(() => {
    if (dataset && !Array.isArray(dataset) && dataset.success) {
      setFetchingBackend(true)
      getBuyers({ limit: 500 })
        .then(result => {
          if (result && result.buyers && Array.isArray(result.buyers)) {
            setBackendBuyers(result.buyers)
          }
        })
        .catch(err => console.error('Failed to fetch scored buyers:', err))
        .finally(() => setFetchingBackend(false))
    }
  }, [dataset])

  // Compute analytics from dataset
  const analytics = useMemo(() => {
    // Determine data source:
    // 1. If dataset is an array, use it directly
    // 2. If dataset is an object (from upload), use fetched backend data
    // 3. Fall back to generated sample data
    let data
    if (Array.isArray(dataset)) {
      data = dataset
    } else if (backendBuyers && backendBuyers.length > 0) {
      data = backendBuyers
    } else {
      data = getInitialBuyers()
    }
    
    if (!data || data.length === 0) {
      return {
        totalBuyers: 0,
        avgIntentScore: 0,
        avgMatchConfidence: 0,
        avgResponseProb: 0,
        highIntentCount: 0,
        topCountries: [],
        topIndustries: [],
        behaviorals: {
          goodPayment: 0,
          promptResponse: 0,
          engagement: 0,
          hiring: 0,
          funding: 0
        },
        risks: {
          tariff: 0,
          currency: 0,
          stock: 0,
          war: 0,
          calamity: 0
        },
        intentDistribution: { high: 0, medium: 0, low: 0 },
        revenueDistribution: { large: 0, medium: 0, small: 0 }
      }
    }

    // Calculate metrics
    const totalBuyers = data.length
    const avgIntentScore = (data.reduce((sum, b) => sum + (b.Intent_Score || b.intentScore || 0), 0) / totalBuyers).toFixed(1)
    const avgMatchConfidence = (data.reduce((sum, b) => sum + (b.Match_Confidence || b.matchConfidence || b.Final_Score * 100 || 0), 0) / totalBuyers).toFixed(1)
    const avgResponseProb = (data.reduce((sum, b) => sum + (b.Response_Probability || 0), 0) / totalBuyers).toFixed(2)
    const highIntentCount = data.filter(b => (b.Intent_Score || b.intentScore || 0) >= 75).length

    // Top countries
    const countryCount = {}
    data.forEach(b => {
      const country = b.Country || 'Unknown'
      countryCount[country] = (countryCount[country] || 0) + 1
    })
    const topCountries = Object.entries(countryCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({ name, count }))

    // Top industries
    const industryCount = {}
    data.forEach(b => {
      const industry = b.Industry || 'Unknown'
      industryCount[industry] = (industryCount[industry] || 0) + 1
    })
    const topIndustries = Object.entries(industryCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({ name, count }))

    // Behavioral signals
    const behaviorals = {
      goodPayment: data.filter(b => b.Good_Payment_History === 1).length,
      promptResponse: data.filter(b => b.Prompt_Response === 1).length,
      engagement: data.filter(b => b.Engagement_Spike === 1).length,
      hiring: data.filter(b => b.Hiring_Growth === 1).length,
      funding: data.filter(b => b.Funding_Event === 1).length
    }

    // Risk signals
    const risks = {
      tariff: data.filter(b => b.Tariff_News === 1).length,
      currency: data.filter(b => b.Currency_Fluctuation === 1).length,
      stock: data.filter(b => b.StockMarket_Shock === 1).length,
      war: data.filter(b => b.War_Event === 1).length,
      calamity: data.filter(b => b.Natural_Calamity === 1).length
    }

    // Intent distribution
    const intentDistribution = {
      high: data.filter(b => (b.Intent_Score || b.intentScore || 0) >= 75).length,
      medium: data.filter(b => { const s = b.Intent_Score || b.intentScore || 0; return s >= 50 && s < 75 }).length,
      low: data.filter(b => (b.Intent_Score || b.intentScore || 0) < 50).length
    }

    // Revenue distribution
    const revenueDistribution = {
      large: data.filter(b => b.Revenue_Size_USD >= 10000000).length,
      medium: data.filter(b => b.Revenue_Size_USD >= 1000000 && b.Revenue_Size_USD < 10000000).length,
      small: data.filter(b => b.Revenue_Size_USD < 1000000).length
    }

    return {
      totalBuyers,
      avgIntentScore,
      avgMatchConfidence,
      avgResponseProb,
      highIntentCount,
      topCountries,
      topIndustries,
      behaviorals,
      risks,
      intentDistribution,
      revenueDistribution
    }
  }, [dataset, backendBuyers])

  // Signal validation insights (from signal_validation.py results)
  const validationInsights = {
    modelAccuracy: '71.35%',
    topFeatures: [
      { name: 'Intent_Score', importance: '41.35%', correlation: '+0.5559' },
      { name: 'Credibility_Base', importance: '32.84%', correlation: '+0.5527' },
      { name: 'Behavior_Index', importance: '4.95%', correlation: '+0.4234' },
      { name: 'Good_Payment_History', importance: '3.04%', correlation: '+0.4524' },
      { name: 'Prompt_Response', importance: '2.89%', correlation: '+0.3162' }
    ],
    consensusSignals: 6,
recordsAnalyzed: Array.isArray(dataset) ? dataset.length : (backendBuyers?.length || dataset?.count || 2000)
  }

  const metrics = [
    { 
      label: 'Total Buyers', 
      value: analytics.totalBuyers.toLocaleString(), 
      icon: Users, 
      color: 'from-blue-500 to-cyan-500',
      change: (dataset || backendBuyers) ? 'Live Dataset' : 'Sample Data'
    },
    { 
      label: 'Avg Intent Score', 
      value: `${analytics.avgIntentScore}%`, 
      icon: Target, 
      color: 'from-purple-500 to-pink-500',
      change: `${analytics.highIntentCount} high intent`
    },
    { 
      label: 'Match Confidence', 
      value: `${analytics.avgMatchConfidence}%`, 
      icon: Award, 
      color: 'from-green-500 to-emerald-500',
      change: `Model R²: ${validationInsights.modelAccuracy}`
    },
    { 
      label: 'Response Rate', 
      value: `${(analytics.avgResponseProb * 100).toFixed(1)}%`, 
      icon: Activity, 
      color: 'from-orange-500 to-red-500',
      change: `${analytics.totalBuyers} prospects`
    }
  ]

  const ProgressBar = ({ value, max, color, label }) => {
    const percentage = max > 0 ? (value / max) * 100 : 0
    return (
      <div className="space-y-1">
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-700 dark:text-gray-300">{label}</span>
          <span className="text-gray-600 dark:text-gray-400">{value}</span>
        </div>
        <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${percentage}%` }}
            transition={{ duration: 1, ease: "easeOut" }}
            className={`h-full bg-gradient-to-r ${color}`}
          />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-3">
          <BarChart3 className="w-8 h-8" />
          Analytics Dashboard
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-2">
          {fetchingBackend
            ? 'Loading scored buyer data from backend...'
            : (dataset || backendBuyers)
              ? `Analyzing ${analytics.totalBuyers} buyers from uploaded dataset` 
              : `Analyzing ${analytics.totalBuyers} buyers from generated sample data (upload real dataset in Settings)`}
        </p>
      </motion.div>

      {/* Key Metrics */}
      <div className="grid grid-cols-4 gap-6">
        {metrics.map((metric, idx) => {
          const Icon = metric.icon
          return (
            <motion.div
              key={metric.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              className="glass rounded-2xl p-6 border border-gray-200 dark:border-white/10 hover:border-cyan-500/50 transition-all duration-300"
            >
              <div className="flex items-start justify-between mb-4">
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${metric.color} flex items-center justify-center`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{metric.value}</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">{metric.label}</p>
                <p className="text-xs text-cyan-600 dark:text-cyan-400">{metric.change}</p>
              </div>
            </motion.div>
          )
        })}
      </div>

      {/* Model Validation Insights */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="glass rounded-2xl p-6 border border-gray-200 dark:border-white/10"
      >
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center">
            <Brain className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">AI Model Performance</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">Signal validation results from {validationInsights.recordsAnalyzed.toLocaleString()} records</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6">
          {/* Top Features */}
          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-yellow-500" />
              Top Predictive Features
            </h4>
            {validationInsights.topFeatures.map((feature, idx) => (
              <div key={feature.name} className="flex items-center justify-between p-3 glass rounded-lg border border-gray-200 dark:border-white/5">
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold ${
                    idx === 0 ? 'bg-yellow-500/20 text-yellow-600 dark:text-yellow-400' :
                    idx === 1 ? 'bg-gray-300/20 text-gray-600 dark:text-gray-400' :
                    idx === 2 ? 'bg-orange-500/20 text-orange-600 dark:text-orange-400' :
                    'bg-gray-200/20 text-gray-500'
                  }`}>
                    #{idx + 1}
                  </div>
                  <div>
                    <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {feature.name.replace(/_/g, ' ')}
                    </div>
                    <div className="text-xs text-gray-600 dark:text-gray-400">
                      Correlation: {feature.correlation}
                    </div>
                  </div>
                </div>
                <div className="text-sm font-bold text-purple-600 dark:text-purple-400">
                  {feature.importance}
                </div>
              </div>
            ))}
          </div>

          {/* Model Stats */}
          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
              <LineChart className="w-4 h-4 text-green-500" />
              Model Statistics
            </h4>
            <div className="space-y-3">
              <div className="p-4 glass rounded-lg border border-gray-200 dark:border-white/5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-gray-700 dark:text-gray-300">Test Accuracy (R²)</span>
                  <span className="text-lg font-bold text-green-600 dark:text-green-400">{validationInsights.modelAccuracy}</span>
                </div>
                <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div className="h-full w-[71.35%] bg-gradient-to-r from-green-500 to-emerald-500" />
                </div>
              </div>

              <div className="p-4 glass rounded-lg border border-gray-200 dark:border-white/5">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700 dark:text-gray-300">Consensus Signals</span>
                  <span className="text-lg font-bold text-cyan-600 dark:text-cyan-400">{validationInsights.consensusSignals}</span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">High importance + high correlation</p>
              </div>

              <div className="p-4 glass rounded-lg border border-gray-200 dark:border-white/5">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700 dark:text-gray-300">Intent Score Weight</span>
                  <span className="text-lg font-bold text-purple-600 dark:text-purple-400">41.35%</span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">Most important feature</p>
              </div>

              <div className="p-4 glass rounded-lg border border-gray-200 dark:border-white/5">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700 dark:text-gray-300">Credibility Weight</span>
                  <span className="text-lg font-bold text-blue-600 dark:text-blue-400">32.84%</span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">Second most important</p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Distribution Charts */}
      <div className="grid grid-cols-2 gap-6">
        {/* Intent Distribution */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="glass rounded-2xl p-6 border border-gray-200 dark:border-white/10"
        >
          <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
            <Target className="w-5 h-5 text-cyan-500" />
            Intent Score Distribution
          </h3>
          <div className="space-y-3">
            <ProgressBar 
              value={analytics.intentDistribution.high} 
              max={analytics.totalBuyers} 
              color="from-green-500 to-emerald-500"
              label="High Intent (75-100)"
            />
            <ProgressBar 
              value={analytics.intentDistribution.medium} 
              max={analytics.totalBuyers} 
              color="from-yellow-500 to-orange-500"
              label="Medium Intent (50-74)"
            />
            <ProgressBar 
              value={analytics.intentDistribution.low} 
              max={analytics.totalBuyers} 
              color="from-gray-400 to-gray-500"
              label="Low Intent (0-49)"
            />
          </div>
        </motion.div>

        {/* Revenue Distribution */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="glass rounded-2xl p-6 border border-gray-200 dark:border-white/10"
        >
          <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
            <Package className="w-5 h-5 text-purple-500" />
            Revenue Size Distribution
          </h3>
          <div className="space-y-3">
            <ProgressBar 
              value={analytics.revenueDistribution.large} 
              max={analytics.totalBuyers} 
              color="from-purple-500 to-pink-500"
              label="Large ($10M+)"
            />
            <ProgressBar 
              value={analytics.revenueDistribution.medium} 
              max={analytics.totalBuyers} 
              color="from-blue-500 to-cyan-500"
              label="Medium ($1M-$10M)"
            />
            <ProgressBar 
              value={analytics.revenueDistribution.small} 
              max={analytics.totalBuyers} 
              color="from-gray-400 to-gray-500"
              label="Small (<$1M)"
            />
          </div>
        </motion.div>
      </div>

      {/* Behavioral & Risk Signals */}
      <div className="grid grid-cols-2 gap-6">
        {/* Behavioral Signals */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="glass rounded-2xl p-6 border border-gray-200 dark:border-white/10"
        >
          <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-green-500" />
            Positive Behavioral Signals
          </h3>
          <div className="space-y-3">
            <ProgressBar 
              value={analytics.behaviorals.goodPayment} 
              max={analytics.totalBuyers} 
              color="from-green-500 to-emerald-500"
              label="Good Payment History"
            />
            <ProgressBar 
              value={analytics.behaviorals.promptResponse} 
              max={analytics.totalBuyers} 
              color="from-blue-500 to-cyan-500"
              label="Prompt Response"
            />
            <ProgressBar 
              value={analytics.behaviorals.engagement} 
              max={analytics.totalBuyers} 
              color="from-purple-500 to-pink-500"
              label="Engagement Spike"
            />
            <ProgressBar 
              value={analytics.behaviorals.hiring} 
              max={analytics.totalBuyers} 
              color="from-yellow-500 to-orange-500"
              label="Hiring Growth"
            />
            <ProgressBar 
              value={analytics.behaviorals.funding} 
              max={analytics.totalBuyers} 
              color="from-cyan-500 to-blue-500"
              label="Funding Event"
            />
          </div>
        </motion.div>

        {/* Risk Signals */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="glass rounded-2xl p-6 border border-gray-200 dark:border-white/10"
        >
          <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-red-500" />
            Risk Factors
          </h3>
          <div className="space-y-3">
            <ProgressBar 
              value={analytics.risks.tariff} 
              max={analytics.totalBuyers} 
              color="from-red-500 to-orange-500"
              label="Tariff News"
            />
            <ProgressBar 
              value={analytics.risks.currency} 
              max={analytics.totalBuyers} 
              color="from-orange-500 to-yellow-500"
              label="Currency Fluctuation"
            />
            <ProgressBar 
              value={analytics.risks.stock} 
              max={analytics.totalBuyers} 
              color="from-red-600 to-red-500"
              label="Stock Market Shock"
            />
            <ProgressBar 
              value={analytics.risks.war} 
              max={analytics.totalBuyers} 
              color="from-gray-600 to-gray-500"
              label="War Event"
            />
            <ProgressBar 
              value={analytics.risks.calamity} 
              max={analytics.totalBuyers} 
              color="from-red-500 to-pink-500"
              label="Natural Calamity"
            />
          </div>
        </motion.div>
      </div>

      {/* Geographic & Industry Breakdown */}
      <div className="grid grid-cols-2 gap-6">
        {/* Top Countries */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9 }}
          className="glass rounded-2xl p-6 border border-gray-200 dark:border-white/10"
        >
          <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
            <Globe className="w-5 h-5 text-blue-500" />
            Top Countries
          </h3>
          <div className="space-y-2">
            {analytics.topCountries.length > 0 ? (
              analytics.topCountries.map((country, idx) => (
                <div key={country.name} className="flex items-center justify-between p-3 glass rounded-lg border border-gray-200 dark:border-white/5">
                  <div className="flex items-center gap-3">
                    <div className="w-6 h-6 rounded bg-blue-500/20 flex items-center justify-center text-xs font-bold text-blue-600 dark:text-blue-400">
                      {idx + 1}
                    </div>
                    <span className="text-sm text-gray-900 dark:text-gray-100">{country.name}</span>
                  </div>
                  <span className="text-sm font-bold text-gray-600 dark:text-gray-400">{country.count}</span>
                </div>
              ))
            ) : (
              <p className="text-sm text-gray-500 dark:text-gray-500 text-center py-4">No data available</p>
            )}
          </div>
        </motion.div>

        {/* Top Industries */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.0 }}
          className="glass rounded-2xl p-6 border border-gray-200 dark:border-white/10"
        >
          <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-purple-500" />
            Top Industries
          </h3>
          <div className="space-y-2">
            {analytics.topIndustries.length > 0 ? (
              analytics.topIndustries.map((industry, idx) => (
                <div key={industry.name} className="flex items-center justify-between p-3 glass rounded-lg border border-gray-200 dark:border-white/5">
                  <div className="flex items-center gap-3">
                    <div className="w-6 h-6 rounded bg-purple-500/20 flex items-center justify-center text-xs font-bold text-purple-600 dark:text-purple-400">
                      {idx + 1}
                    </div>
                    <span className="text-sm text-gray-900 dark:text-gray-100">{industry.name}</span>
                  </div>
                  <span className="text-sm font-bold text-gray-600 dark:text-gray-400">{industry.count}</span>
                </div>
              ))
            ) : (
              <p className="text-sm text-gray-500 dark:text-gray-500 text-center py-4">No data available</p>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  )
}

export default Analytics
