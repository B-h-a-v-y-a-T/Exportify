import React from 'react'
import { motion } from 'framer-motion'
import {
  Activity, TrendingUp, TrendingDown, DollarSign, Target, Award,
  CheckCircle, XCircle, BarChart3, Brain, Percent
} from 'lucide-react'
import { formatCurrency } from '../../services/tradeTrackerService'

const MetricCard = ({ title, value, subtitle, icon: Icon, color, delay = 0, trend }) => {
  // Dark mode styles (keep existing)
  const darkColorStyles = {
    cyan: 'dark:from-cyan-500/20 dark:to-cyan-600/10 dark:border-cyan-500/30 dark:text-cyan-400',
    green: 'dark:from-blue-500/20 dark:to-blue-600/10 dark:border-blue-500/30 dark:text-blue-400',
    red: 'dark:from-red-500/20 dark:to-red-600/10 dark:border-red-500/30 dark:text-red-400',
    blue: 'dark:from-blue-500/20 dark:to-blue-600/10 dark:border-blue-500/30 dark:text-blue-400',
    purple: 'dark:from-purple-500/20 dark:to-purple-600/10 dark:border-purple-500/30 dark:text-purple-400',
    amber: 'dark:from-amber-500/20 dark:to-amber-600/10 dark:border-amber-500/30 dark:text-amber-400',
    pink: 'dark:from-pink-500/20 dark:to-pink-600/10 dark:border-pink-500/30 dark:text-pink-400',
    indigo: 'dark:from-indigo-500/20 dark:to-indigo-600/10 dark:border-indigo-500/30 dark:text-indigo-400',
  }

  // Light mode icon accent colors
  const lightIconColors = {
    cyan: 'text-cyan-600',
    green: 'text-emerald-600',
    red: 'text-red-500',
    blue: 'text-blue-600',
    purple: 'text-purple-600',
    amber: 'text-amber-600',
    pink: 'text-pink-600',
    indigo: 'text-indigo-600',
  }

  const lightBorderAccent = {
    cyan: 'border-l-cyan-500',
    green: 'border-l-emerald-500',
    red: 'border-l-red-500',
    blue: 'border-l-blue-500',
    purple: 'border-l-purple-500',
    amber: 'border-l-amber-500',
    pink: 'border-l-pink-500',
    indigo: 'border-l-indigo-500',
  }

  const darkStyle = darkColorStyles[color] || darkColorStyles.cyan
  const iconColor = lightIconColors[color] || lightIconColors.cyan
  const borderAccent = lightBorderAccent[color] || lightBorderAccent.cyan

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: delay * 0.08 }}
      className={`
        relative overflow-hidden rounded-2xl border p-4
        bg-white border-gray-200 shadow-sm hover:shadow-md transition-shadow border-l-[3px] ${borderAccent}
        dark:bg-gradient-to-br dark:border dark:backdrop-blur-sm ${darkStyle}
      `}
    >
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">{title}</p>
          <motion.p
            key={value}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-2xl font-bold text-gray-900 dark:text-gray-100"
          >
            {value}
          </motion.p>
          {subtitle && (
            <p className="text-xs text-gray-500 dark:text-gray-500">{subtitle}</p>
          )}
        </div>
        <div className={`p-2 rounded-lg bg-gray-50 dark:bg-white/5`}>
          <Icon className={`w-4 h-4 ${iconColor} dark:w-5 dark:h-5`} />
        </div>
      </div>
      {trend !== undefined && (
        <div className="mt-2 flex items-center gap-1">
          {trend >= 0 ? (
            <TrendingUp className="w-3 h-3 text-emerald-500 dark:text-blue-400" />
          ) : (
            <TrendingDown className="w-3 h-3 text-red-500 dark:text-red-400" />
          )}
          <span className={`text-xs font-medium ${trend >= 0 ? 'text-emerald-600 dark:text-blue-400' : 'text-red-600 dark:text-red-400'}`}>
            {trend >= 0 ? '+' : ''}{trend}%
          </span>
        </div>
      )}
    </motion.div>
  )
}

const SummaryMetrics = ({ metrics }) => {
  const cards = [
    {
      title: 'Total Trades',
      value: metrics.total.toLocaleString(),
      subtitle: `${metrics.accepted} accepted · ${metrics.declined} declined`,
      icon: Activity,
      color: 'cyan',
    },
    {
      title: 'Wins',
      value: metrics.wins.toLocaleString(),
      subtitle: `${metrics.inProgress} in progress · ${metrics.pending} pending`,
      icon: CheckCircle,
      color: 'green',
    },
    {
      title: 'Losses',
      value: metrics.losses.toLocaleString(),
      subtitle: `${metrics.skipped} skipped trades`,
      icon: XCircle,
      color: 'red',
    },
    {
      title: 'Conversion Rate',
      value: `${metrics.conversionRate}%`,
      subtitle: `${metrics.wins} wins / ${metrics.accepted} accepted`,
      icon: Percent,
      color: 'purple',
    },
    {
      title: 'Total Revenue',
      value: formatCurrency(metrics.totalRevenue),
      subtitle: 'From closed deals',
      icon: DollarSign,
      color: 'green',
    },
    {
      title: 'Strategy ROI',
      value: `${metrics.strategyROI}%`,
      subtitle: 'Revenue vs potential',
      icon: BarChart3,
      color: 'blue',
    },
    {
      title: 'Avg Confidence',
      value: `${metrics.avgConfidence}%`,
      subtitle: 'Across all trades',
      icon: Target,
      color: 'amber',
    },
    {
      title: 'Best Strategy',
      value: metrics.bestStrategy.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
      subtitle: 'Highest win rate',
      icon: Award,
      color: 'indigo',
    },
  ]

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
      {cards.map((card, idx) => (
        <MetricCard key={card.title} {...card} delay={idx} />
      ))}
    </div>
  )
}

export default SummaryMetrics
