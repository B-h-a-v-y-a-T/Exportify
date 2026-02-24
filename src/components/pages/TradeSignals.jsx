import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  LineChart, 
  Line, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Area,
  AreaChart
} from 'recharts'
import { TrendingUp, BarChart3, Activity, Globe } from 'lucide-react'

const TradeSignals = () => {
  const [activeTab, setActiveTab] = useState('volume')

  // Trade Volume Data
  const volumeData = [
    { month: 'Jan', volume: 4200, signals: 145 },
    { month: 'Feb', volume: 4800, signals: 167 },
    { month: 'Mar', volume: 5200, signals: 189 },
    { month: 'Apr', volume: 4900, signals: 156 },
    { month: 'May', volume: 6100, signals: 198 },
    { month: 'Jun', volume: 6800, signals: 223 },
    { month: 'Jul', volume: 7200, signals: 245 },
  ]

  // Region-wise Demand
  const regionData = [
    { region: 'UAE', demand: 2400, growth: 34 },
    { region: 'Germany', demand: 2100, growth: 28 },
    { region: 'Singapore', demand: 1800, growth: 21 },
    { region: 'USA', demand: 1600, growth: 18 },
    { region: 'UK', demand: 1400, growth: 15 },
    { region: 'China', demand: 1200, growth: 12 },
  ]

  // Heatmap Data
  const heatmapData = [
    { category: 'Electronics', q1: 85, q2: 92, q3: 88, q4: 95 },
    { category: 'Textiles', q1: 78, q2: 82, q3: 86, q4: 89 },
    { category: 'Agriculture', q1: 72, q2: 75, q3: 79, q4: 82 },
    { category: 'Machinery', q1: 68, q2: 71, q3: 74, q4: 77 },
    { category: 'Chemicals', q1: 65, q2: 68, q3: 72, q4: 75 },
  ]

  const customTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="glass rounded-lg p-3 border border-white/20">
          <p className="text-gray-300 text-sm font-medium mb-1">{label}</p>
          {payload.map((entry, index) => (
            <p key={index} className="text-xs" style={{ color: entry.color }}>
              {entry.name}: {entry.value.toLocaleString()}
            </p>
          ))}
        </div>
      )
    }
    return null
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-2">Trade Signals Analytics</h1>
        <p className="text-gray-600 dark:text-gray-400">Real-time market intelligence and trend analysis</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass rounded-2xl p-6 border border-gray-200 dark:border-white/10"
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-cyan-500/20 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-cyan-400" />
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Total Signals</div>
          </div>
          <div className="text-3xl font-bold text-gray-900 dark:text-gray-100">1,423</div>
          <div className="text-xs text-green-400 mt-1">+18.5% from last month</div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass rounded-2xl p-6 border border-gray-200 dark:border-white/10"
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
              <BarChart3 className="w-5 h-5 text-blue-400" />
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Avg Volume</div>
          </div>
          <div className="text-3xl font-bold text-gray-900 dark:text-gray-100">$7.2M</div>
          <div className="text-xs text-green-400 mt-1">+12.3% from last month</div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass rounded-2xl p-6 border border-gray-200 dark:border-white/10"
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
              <Activity className="w-5 h-5 text-purple-400" />
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Active Markets</div>
          </div>
          <div className="text-3xl font-bold text-gray-900 dark:text-gray-100">47</div>
          <div className="text-xs text-yellow-400 mt-1">3 new this week</div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass rounded-2xl p-6 border border-gray-200 dark:border-white/10"
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center">
              <Globe className="w-5 h-5 text-green-400" />
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Top Region</div>
          </div>
          <div className="text-3xl font-bold text-gray-900 dark:text-gray-100">UAE</div>
          <div className="text-xs text-green-400 mt-1">+34% growth</div>
        </motion.div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Trade Volume Over Time */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="glass rounded-2xl p-6 border border-gray-200 dark:border-white/10"
        >
          <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-6">Trade Volume Trend</h2>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={volumeData}>
              <defs>
                <linearGradient id="colorVolume" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
              <XAxis 
                dataKey="month" 
                stroke="#9ca3af" 
                style={{ fontSize: '12px' }}
              />
              <YAxis 
                stroke="#9ca3af" 
                style={{ fontSize: '12px' }}
              />
              <Tooltip content={customTooltip} />
              <Area 
                type="monotone" 
                dataKey="volume" 
                stroke="#06b6d4" 
                strokeWidth={2}
                fill="url(#colorVolume)" 
              />
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Region-wise Demand */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="glass rounded-2xl p-6 border border-gray-200 dark:border-white/10"
        >
          <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-6">Regional Demand Analysis</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={regionData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
              <XAxis 
                dataKey="region" 
                stroke="#9ca3af" 
                style={{ fontSize: '12px' }}
              />
              <YAxis 
                stroke="#9ca3af" 
                style={{ fontSize: '12px' }}
              />
              <Tooltip content={customTooltip} />
              <Bar 
                dataKey="demand" 
                fill="url(#barGradient)" 
                radius={[8, 8, 0, 0]}
              />
              <defs>
                <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" />
                  <stop offset="100%" stopColor="#06b6d4" />
                </linearGradient>
              </defs>
            </BarChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      {/* Signal Volatility Indicator */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="glass rounded-2xl p-6 border border-gray-200 dark:border-white/10"
      >
        <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-6">Signal Volatility Indicator</h2>
        <div className="space-y-4">
          {[
            { name: 'Electronics', volatility: 'Low', value: 15, color: 'green' },
            { name: 'Textiles', volatility: 'Medium', value: 42, color: 'yellow' },
            { name: 'Agriculture', volatility: 'High', value: 68, color: 'red' },
            { name: 'Machinery', volatility: 'Low', value: 22, color: 'green' },
            { name: 'Chemicals', volatility: 'Medium', value: 35, color: 'yellow' },
          ].map((item, idx) => (
            <motion.div
              key={item.name}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.7 + idx * 0.1 }}
              className="flex items-center gap-4"
            >
              <div className="w-32 text-gray-800 dark:text-gray-300 font-medium">{item.name}</div>
              <div className="flex-1 h-3 bg-gray-200 dark:bg-white/10 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${item.value}%` }}
                  transition={{ delay: 0.8 + idx * 0.1, duration: 0.8 }}
                  className={`h-full ${
                    item.color === 'green' ? 'bg-green-500' :
                    item.color === 'yellow' ? 'bg-yellow-500' :
                    'bg-red-500'
                  }`}
                />
              </div>
              <div className={`w-20 text-sm font-medium ${
                item.color === 'green' ? 'text-green-400' :
                item.color === 'yellow' ? 'text-yellow-400' :
                'text-red-400'
              }`}>
                {item.volatility}
              </div>
              <div className="w-12 text-gray-600 dark:text-gray-400 text-sm text-right">{item.value}%</div>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Category Heatmap */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7 }}
        className="glass rounded-2xl p-6 border border-gray-200 dark:border-white/10"
      >
        <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-6">Quarterly Performance Heatmap</h2>
        <div className="overflow-x-auto">
          <div className="min-w-[600px]">
            {/* Header */}
            <div className="grid grid-cols-5 gap-3 mb-3">
              <div className="text-sm text-gray-600 dark:text-gray-400 font-medium">Category</div>
              <div className="text-sm text-gray-600 dark:text-gray-400 font-medium text-center">Q1</div>
              <div className="text-sm text-gray-600 dark:text-gray-400 font-medium text-center">Q2</div>
              <div className="text-sm text-gray-600 dark:text-gray-400 font-medium text-center">Q3</div>
              <div className="text-sm text-gray-600 dark:text-gray-400 font-medium text-center">Q4</div>
            </div>
            
            {/* Data Rows */}
            {heatmapData.map((row, rowIdx) => (
              <motion.div
                key={row.category}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.8 + rowIdx * 0.1 }}
                className="grid grid-cols-5 gap-3 mb-3"
              >
                <div className="text-gray-800 dark:text-gray-300 font-medium flex items-center">{row.category}</div>
                {['q1', 'q2', 'q3', 'q4'].map((quarter) => {
                  const value = row[quarter]
                  const intensity = value / 100
                  return (
                    <motion.div
                      key={quarter}
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: 0.9 + rowIdx * 0.1 }}
                      className="rounded-lg p-3 text-center"
                      style={{
                        backgroundColor: `rgba(6, 182, 212, ${intensity * 0.5})`,
                        border: '1px solid rgba(6, 182, 212, 0.3)'
                      }}
                    >
                      <div className="text-gray-900 dark:text-gray-100 font-bold">{value}%</div>
                    </motion.div>
                  )
                })}
              </motion.div>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  )
}

export default TradeSignals
