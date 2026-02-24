import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Activity, Package, MapPin, TrendingUp, Users } from 'lucide-react'

const mockSignals = [
  { type: 'import', icon: Package, message: 'Large order placed for Textiles', company: 'Mumbai Traders', priority: 'high' },
  { type: 'expansion', icon: MapPin, message: 'New warehouse in Germany', company: 'Euro Import Ltd', priority: 'medium' },
  { type: 'activity', icon: TrendingUp, message: 'Spike in Agricultural products search', company: 'Brazil Exports SA', priority: 'high' },
  { type: 'contact', icon: Users, message: 'C-level executive change detected', company: 'Korea Trade Inc', priority: 'low' },
]

const LiveSignalFeed = () => {
  const [signals, setSignals] = useState([
    {
      id: 1,
      type: 'import',
      icon: Package,
      message: 'Buyer imported 50 shipments this week',
      company: 'Dubai Electronics LLC',
      time: '2 min ago',
      priority: 'high'
    },
    {
      id: 2,
      type: 'expansion',
      icon: MapPin,
      message: 'Expansion detected in UAE region',
      company: 'Global Trade Corp',
      time: '5 min ago',
      priority: 'medium'
    },
    {
      id: 3,
      type: 'activity',
      icon: TrendingUp,
      message: 'Increased search activity for Electronics',
      company: 'Tech Imports GmbH',
      time: '8 min ago',
      priority: 'high'
    },
    {
      id: 4,
      type: 'contact',
      icon: Users,
      message: 'New decision maker identified',
      company: 'Singapore Trading Co',
      time: '12 min ago',
      priority: 'low'
    },
  ])

  useEffect(() => {
    const interval = setInterval(() => {
      const newSignal = {
        id: Date.now(),
        ...mockSignals[Math.floor(Math.random() * mockSignals.length)],
        time: 'Just now'
      }
      setSignals(prev => [newSignal, ...prev.slice(0, 7)])
    }, 8000)
    return () => clearInterval(interval)
  }, [])

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'border-l-red-500 bg-red-500/5'
      case 'medium': return 'border-l-yellow-500 bg-yellow-500/5'
      default: return 'border-l-blue-500 bg-blue-500/5'
    }
  }

  return (
    <div className="glass rounded-2xl p-6 border border-gray-200 dark:border-white/10 h-full">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-500/20 to-blue-500/20 flex items-center justify-center">
            <Activity className="w-5 h-5 text-cyan-400" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">Live Signal Feed</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400">Real-time market intelligence</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <motion.div
            animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="w-2 h-2 rounded-full bg-green-500"
          />
          <span className="text-xs text-gray-600 dark:text-gray-400">Live</span>
        </div>
      </div>

      <div className="space-y-3 max-h-96 overflow-y-auto pr-2 custom-scrollbar">
        <AnimatePresence>
          {signals.map((signal, index) => {
            const Icon = signal.icon
            return (
              <motion.div
                key={signal.id}
                initial={{ opacity: 0, x: -20, height: 0 }}
                animate={{ opacity: 1, x: 0, height: 'auto' }}
                exit={{ opacity: 0, x: 20, height: 0 }}
                transition={{ duration: 0.3 }}
                className={`glass rounded-xl p-4 border-l-4 ${getPriorityColor(signal.priority)}`}
              >
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-white/5 dark:bg-white/5 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4 text-cyan-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-gray-800 dark:text-gray-200 text-sm font-medium mb-1">{signal.message}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600 dark:text-gray-400 text-xs">{signal.company}</span>
                      <span className="text-gray-500 dark:text-gray-500 text-xs">{signal.time}</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </div>
  )
}

export default LiveSignalFeed
