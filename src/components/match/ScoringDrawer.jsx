import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Target, TrendingUp } from 'lucide-react'

const ScoringDrawer = ({ isOpen, onClose, match }) => {
  if (!match) return null

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />

          {/* Drawer */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="absolute top-0 right-0 h-full w-full max-w-2xl glass border-l border-gray-300 dark:border-white/20 shadow-2xl overflow-y-auto"
          >
            {/* Header */}
            <div className="sticky top-0 glass border-b border-gray-200 dark:border-white/10 p-6 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center">
                  <Target className="w-5 h-5 text-purple-400" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Scoring Intelligence</h2>
                  <p className="text-sm text-gray-600 dark:text-gray-400">AI-powered match analysis</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 glass rounded-lg hover:bg-gray-100 dark:hover:bg-white/10 transition-all"
              >
                <X className="w-5 h-5 text-gray-600 dark:text-gray-400" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 space-y-6">
              {/* Overall Score */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass rounded-2xl p-6 border border-gray-200 dark:border-white/10 text-center"
              >
                <div className="text-6xl font-bold text-gradient mb-2">{match.matchScore}%</div>
                <div className="text-gray-600 dark:text-gray-400">Overall Match Score</div>
              </motion.div>

              {/* Weighted Breakdown */}
              <div className="glass rounded-2xl p-6 border border-gray-200 dark:border-white/10">
                <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-6">Weighted Breakdown</h3>
                
                <div className="space-y-6">
                  {Object.entries({
                    'Product Compatibility': { value: match.breakdown.productCompatibility, max: 35, color: 'cyan' },
                    'Geography Fit': { value: match.breakdown.geographyFit, max: 20, color: 'blue' },
                    'Trade Momentum': { value: match.breakdown.tradeMomentum, max: 25, color: 'purple' },
                    'Buyer Intent Score': { value: match.breakdown.buyerIntent, max: 20, color: 'pink' }
                  }).map(([label, data], idx) => (
                    <motion.div
                      key={label}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.1 }}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-gray-700 dark:text-gray-300 font-medium">{label}</span>
                        <div className="text-right">
                          <span className="text-gray-900 dark:text-gray-100 font-bold">{data.value}%</span>
                          <span className="text-gray-500 dark:text-gray-500 text-sm"> / {data.max}%</span>
                        </div>
                      </div>
                      <div className="h-3 bg-gray-200 dark:bg-white/10 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${(data.value / data.max) * 100}%` }}
                          transition={{ delay: 0.3 + idx * 0.1, duration: 0.8, ease: 'easeOut' }}
                          className={`h-full bg-gradient-to-r ${
                            data.color === 'cyan' ? 'from-cyan-500 to-cyan-600' :
                            data.color === 'blue' ? 'from-blue-500 to-blue-600' :
                            data.color === 'purple' ? 'from-purple-500 to-purple-600' :
                            'from-pink-500 to-pink-600'
                          }`}
                        />
                      </div>
                      <div className="mt-2 flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${
                          data.value / data.max > 0.8 ? 'bg-green-500' :
                          data.value / data.max > 0.6 ? 'bg-yellow-500' :
                          'bg-red-500'
                        }`} />
                        <span className="text-xs text-gray-600 dark:text-gray-400">
                          {data.value / data.max > 0.8 ? 'Excellent' :
                           data.value / data.max > 0.6 ? 'Good' :
                           'Moderate'} match strength
                        </span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* AI Reasoning */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="glass rounded-2xl p-6 border border-cyan-500/30 bg-gradient-to-r from-cyan-500/10 to-blue-500/10"
              >
                <div className="flex items-center gap-2 mb-4">
                  <TrendingUp className="w-5 h-5 text-cyan-400" />
                  <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">AI Analysis</h3>
                </div>
                <p className="text-gray-800 dark:text-gray-300 leading-relaxed">
                  {match.aiReasoning || 'Use the "Explain Match" feature to load detailed analysis from the API'}
                </p>
              </motion.div>

              {/* Signal Importance */}
              <div className="glass rounded-2xl p-6 border border-gray-200 dark:border-white/10">
                <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-4">Signal Importance Indicators</h3>
                <div className="space-y-3">
                  {match.signals.map((signal, idx) => (
                    <motion.div
                      key={signal.type}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.5 + idx * 0.1 }}
                      className="flex items-center justify-between p-3 glass rounded-lg border border-gray-200 dark:border-white/5"
                    >
                      <span className="text-gray-800 dark:text-gray-300">{signal.label}</span>
                      <div className="flex items-center gap-2">
                        <div className="w-20 h-2 bg-gray-200 dark:bg-white/10 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-cyan-500 to-blue-500"
                            style={{ width: `${signal.score}%` }}
                          />
                        </div>
                        <span className="text-gray-900 dark:text-gray-100 font-bold w-12 text-right">{signal.score}%</span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

export default ScoringDrawer
