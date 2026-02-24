import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  Users, 
  Building2, 
  TrendingUp, 
  Target,
  Activity,
  MapPin,
  Package,
  Clock
} from 'lucide-react'
import KPICard from '../dashboard/KPICard'
import LiveSignalFeed from '../dashboard/LiveSignalFeed'
import AIConfidenceWidget from '../dashboard/AIConfidenceWidget'

const OverviewDashboard = () => {
  const [kpiData, setKpiData] = useState({
    activeBuyers: 1247,
    activeExporters: 892,
    highIntentSignals: 34,
    matchAccuracy: 94.2
  })

  // Simulate live data updates
  useEffect(() => {
    const interval = setInterval(() => {
      setKpiData(prev => ({
        ...prev,
        highIntentSignals: Math.floor(Math.random() * 20) + 30,
        matchAccuracy: parseFloat((93 + Math.random() * 3).toFixed(1))
      }))
    }, 5000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-2">Overview</h1>
        <p className="text-gray-600 dark:text-gray-400">Real-time intelligence across your global trade network</p>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <KPICard
          title="Active Buyers"
          value={kpiData.activeBuyers.toLocaleString()}
          change="+12.5%"
          trend="up"
          icon={Users}
          color="cyan"
        />
        <KPICard
          title="Active Exporters"
          value={kpiData.activeExporters.toLocaleString()}
          change="+8.3%"
          trend="up"
          icon={Building2}
          color="blue"
        />
        <KPICard
          title="High-Intent Signals"
          value={kpiData.highIntentSignals}
          change="Today"
          trend="neutral"
          icon={TrendingUp}
          color="green"
        />
        <KPICard
          title="Match Accuracy"
          value={`${kpiData.matchAccuracy}%`}
          change="+2.1%"
          trend="up"
          icon={Target}
          color="purple"
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Live Signal Feed */}
        <div className="lg:col-span-2">
          <LiveSignalFeed />
        </div>

        {/* AI Confidence Widget */}
        <div>
          <AIConfidenceWidget accuracy={kpiData.matchAccuracy} />
        </div>
      </div>

      {/* Quick Insights */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass rounded-2xl p-6 border border-gray-200 dark:border-white/10"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-lg bg-cyan-500/20 flex items-center justify-center">
              <Activity className="w-5 h-5 text-cyan-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Top Activity</h3>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-gray-600 dark:text-gray-400 text-sm">Electronics</span>
              <span className="text-gray-900 dark:text-gray-100 font-medium">247 signals</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600 dark:text-gray-400 text-sm">Textiles</span>
              <span className="text-gray-900 dark:text-gray-100 font-medium">189 signals</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600 dark:text-gray-400 text-sm">Agriculture</span>
              <span className="text-gray-900 dark:text-gray-100 font-medium">156 signals</span>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="glass rounded-2xl p-6 border border-gray-200 dark:border-white/10"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
              <MapPin className="w-5 h-5 text-blue-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Hot Regions</h3>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-gray-600 dark:text-gray-400 text-sm">UAE</span>
              <span className="text-green-600 dark:text-green-400 font-medium">+34%</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600 dark:text-gray-400 text-sm">Germany</span>
              <span className="text-green-600 dark:text-green-400 font-medium">+28%</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600 dark:text-gray-400 text-sm">Singapore</span>
              <span className="text-green-600 dark:text-green-400 font-medium">+21%</span>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="glass rounded-2xl p-6 border border-gray-200 dark:border-white/10"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
              <Clock className="w-5 h-5 text-purple-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Recent Matches</h3>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-gray-500 dark:text-gray-400 text-sm">Last hour</span>
              <span className="text-gray-900 dark:text-gray-100 font-medium">12 matches</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-500 dark:text-gray-400 text-sm">Today</span>
              <span className="text-gray-900 dark:text-gray-100 font-medium">89 matches</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-500 dark:text-gray-400 text-sm">This week</span>
              <span className="text-gray-900 dark:text-gray-100 font-medium">567 matches</span>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}

export default OverviewDashboard
