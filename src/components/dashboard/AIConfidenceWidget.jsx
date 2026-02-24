import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Brain, TrendingUp } from 'lucide-react'

const AIConfidenceWidget = ({ accuracy }) => {
  const [displayAccuracy, setDisplayAccuracy] = useState(0)

  useEffect(() => {
    const timer = setTimeout(() => {
      setDisplayAccuracy(accuracy)
    }, 500)
    return () => clearTimeout(timer)
  }, [accuracy])

  const circumference = 2 * Math.PI * 70
  const strokeDashoffset = circumference - (displayAccuracy / 100) * circumference

  return (
    <div className="glass rounded-2xl p-6 border border-gray-200 dark:border-white/10 h-full">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center">
          <Brain className="w-5 h-5 text-purple-400" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">AI Confidence Score</h2>
          <p className="text-sm text-gray-600 dark:text-gray-400">Matching accuracy</p>
        </div>
      </div>

      <div className="flex flex-col items-center justify-center py-8">
        <div className="relative w-48 h-48">
          {/* Background circle */}
          <svg className="w-full h-full transform -rotate-90">
            <circle
              cx="96"
              cy="96"
              r="70"
              stroke="currentColor"
              strokeWidth="12"
              fill="none"
              className="text-gray-200 dark:text-white/10"
            />
            {/* Progress circle */}
            <motion.circle
              cx="96"
              cy="96"
              r="70"
              stroke="url(#gradient-confidence)"
              strokeWidth="12"
              fill="none"
              strokeLinecap="round"
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset }}
              transition={{ duration: 1.5, ease: 'easeInOut' }}
              style={{
                strokeDasharray: circumference,
              }}
            />
            <defs>
              <linearGradient id="gradient-confidence" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#06b6d4" />
                <stop offset="100%" stopColor="#3b82f6" />
              </linearGradient>
            </defs>
          </svg>

          {/* Center text */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.5, type: 'spring', stiffness: 200 }}
              className="text-4xl font-bold bg-gradient-to-r from-cyan-600 to-blue-600 bg-clip-text text-transparent"
            >
              {displayAccuracy.toFixed(1)}%
            </motion.div>
            <div className="text-gray-600 dark:text-gray-400 text-sm mt-1">Accuracy</div>
          </div>
        </div>

        <div className="mt-8 w-full space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600 dark:text-gray-400">Model Version</span>
            <span className="text-gray-900 dark:text-gray-200 font-medium">v2.4.1</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600 dark:text-gray-400">Training Data</span>
            <span className="text-gray-900 dark:text-gray-200 font-medium">1.2M matches</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600 dark:text-gray-400">Last Updated</span>
            <span className="text-gray-900 dark:text-gray-200 font-medium">2 hours ago</span>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1 }}
          className="mt-6 w-full glass rounded-xl p-4 border border-green-500/30 bg-gradient-to-r from-green-500/10 to-emerald-500/10"
        >
          <div className="flex items-center gap-2 text-green-400 mb-2">
            <TrendingUp className="w-4 h-4" />
            <span className="text-sm font-medium">Performance Trending Up</span>
          </div>
          <p className="text-xs text-gray-600 dark:text-gray-400">
            +2.1% improvement from last week
          </p>
        </motion.div>
      </div>
    </div>
  )
}

export default AIConfidenceWidget
