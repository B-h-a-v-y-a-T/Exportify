import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Brain, Calendar, Target, Zap, Eye, AlertTriangle,
  TrendingUp, DollarSign, ChevronRight, Lightbulb, Sparkles
} from 'lucide-react'

const ICON_MAP = {
  brain: Brain,
  calendar: Calendar,
  target: Target,
  zap: Zap,
  eye: Eye,
  alert: AlertTriangle,
  trending: TrendingUp,
  dollar: DollarSign,
}

const IMPACT_BADGE = {
  high: {
    label: 'High Impact',
    className: 'bg-red-100 text-red-600 border-red-200 dark:bg-red-500/20 dark:text-red-400 dark:border-red-500/30',
  },
  medium: {
    label: 'Medium',
    className: 'bg-yellow-100 text-yellow-600 border-yellow-200 dark:bg-amber-500/20 dark:text-amber-400 dark:border-amber-500/30',
  },
  low: {
    label: 'Low',
    className: 'bg-green-100 text-green-600 border-green-200 dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-500/30',
  },
}

const InsightCard = ({ insight, index }) => {
  const Icon = ICON_MAP[insight.icon] || Lightbulb
  const impact = IMPACT_BADGE[insight.impact] || IMPACT_BADGE.low

  // Dark mode type colors (kept from original)
  const darkTypeColors = {
    trend: 'dark:from-cyan-500/10 dark:to-blue-500/10 dark:border-cyan-500/20',
    confidence: 'dark:from-blue-500/10 dark:to-cyan-500/10 dark:border-blue-500/20',
    strategy: 'dark:from-purple-500/10 dark:to-indigo-500/10 dark:border-purple-500/20',
    watchlist: 'dark:from-amber-500/10 dark:to-yellow-500/10 dark:border-amber-500/20',
    warning: 'dark:from-red-500/10 dark:to-orange-500/10 dark:border-red-500/20',
    positive: 'dark:from-blue-500/10 dark:to-teal-500/10 dark:border-blue-500/20',
    info: 'dark:from-blue-500/10 dark:to-indigo-500/10 dark:border-blue-500/20',
  }

  const darkBg = darkTypeColors[insight.type] || darkTypeColors.info

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4, delay: index * 0.1 }}
      className={`
        rounded-xl border p-4 transition-all duration-300
        bg-gray-50 border-gray-200 hover:bg-gray-100
        dark:bg-gradient-to-r ${darkBg}
        dark:hover:shadow-md dark:hover:shadow-black/10
      `}
    >
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-lg bg-white border border-gray-200 dark:bg-white/5 dark:border-transparent shrink-0">
          <Icon className="w-4 h-4 text-gray-600 dark:text-gray-300" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm text-gray-700 dark:text-gray-200 leading-relaxed">{insight.text}</p>
          {insight.impact && (
            <span className={`
              inline-flex items-center mt-2 px-2 py-0.5 rounded-full text-[10px] font-medium border
              ${impact.className}
            `}>
              {impact.label}
            </span>
          )}
        </div>
      </div>
    </motion.div>
  )
}

const AIInsights = ({ insights }) => {
  const [expanded, setExpanded] = useState(false)
  const displayInsights = expanded ? insights : insights.slice(0, 4)

  return (
    <div className="rounded-3xl border overflow-hidden
      bg-white border-gray-200 shadow-md
      dark:bg-gradient-to-br dark:from-charcoal-900/80 dark:to-navy-950/80 dark:border-white/10 dark:backdrop-blur-sm dark:shadow-none
    ">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-white/10">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-purple-50 border border-purple-200 dark:bg-gradient-to-br dark:from-purple-500/20 dark:to-pink-500/20 dark:border-purple-500/30">
            <Sparkles className="w-5 h-5 text-purple-600 dark:text-purple-400" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100">AI-Powered Insights</h3>
            <p className="text-xs text-gray-500 dark:text-gray-500">Auto-generated from your trade history</p>
          </div>
        </div>
        <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-purple-50 border border-purple-200 dark:bg-purple-500/10 dark:border-purple-500/20">
          <Brain className="w-3 h-3 text-purple-600 dark:text-purple-400" />
          <span className="text-[10px] text-purple-600 dark:text-purple-400 font-medium">{insights.length} insights</span>
        </div>
      </div>

      {/* Insights list */}
      <div className="p-4 space-y-3">
        <AnimatePresence mode="wait">
          {displayInsights.map((insight, idx) => (
            <InsightCard key={idx} insight={insight} index={idx} />
          ))}
        </AnimatePresence>

        {insights.length > 4 && (
          <motion.button
            onClick={() => setExpanded(!expanded)}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-lg text-xs
              text-gray-500 hover:text-gray-700 hover:bg-gray-100
              dark:text-gray-400 dark:hover:text-gray-200 dark:hover:bg-white/5 transition-colors"
          >
            <span>{expanded ? 'Show fewer' : `Show ${insights.length - 4} more insights`}</span>
            <ChevronRight className={`w-3 h-3 transition-transform ${expanded ? 'rotate-90' : ''}`} />
          </motion.button>
        )}
      </div>
    </div>
  )
}

export default AIInsights
