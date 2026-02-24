import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X, CheckCircle, XCircle, Clock, Eye, ArrowUpRight,
  DollarSign, Target, Users, TrendingUp, TrendingDown
} from 'lucide-react'
import { TRADE_STATUS, DEAL_OUTCOME, formatCurrency, formatDate } from '../../services/tradeTrackerService'

const STATUS_BADGE = {
  [TRADE_STATUS.ACCEPTED]: {
    label: 'Accepted',
    className: 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-blue-500/20 dark:text-blue-400 dark:border-blue-500/30',
    icon: CheckCircle,
  },
  [TRADE_STATUS.DECLINED]: {
    label: 'Declined',
    className: 'bg-red-100 text-red-700 border-red-200 dark:bg-red-500/20 dark:text-red-400 dark:border-red-500/30',
    icon: XCircle,
  },
  [TRADE_STATUS.SKIPPED]: {
    label: 'Skipped',
    className: 'bg-gray-100 text-gray-600 border-gray-200 dark:bg-gray-500/20 dark:text-gray-400 dark:border-gray-500/30',
    icon: Clock,
  },
  [TRADE_STATUS.WATCHLIST]: {
    label: 'Watchlist',
    className: 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-500/20 dark:text-amber-400 dark:border-amber-500/30',
    icon: Eye,
  },
}

const OUTCOME_BADGE = {
  [DEAL_OUTCOME.WON]: { label: 'Won', className: 'bg-emerald-100 text-emerald-700 dark:bg-blue-500/20 dark:text-blue-300' },
  [DEAL_OUTCOME.LOST]: { label: 'Lost', className: 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300' },
  [DEAL_OUTCOME.PENDING]: { label: 'Pending', className: 'bg-gray-100 text-gray-600 dark:bg-gray-500/20 dark:text-gray-400' },
  [DEAL_OUTCOME.IN_PROGRESS]: { label: 'In Progress', className: 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300' },
}

const DayDetailPanel = ({ dayData, onClose }) => {
  if (!dayData) return null

  const { date, totalTrades, wins, losses, revenue, winRate, avgConfidence, trades } = dayData
  const displayDate = new Date(date).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  })

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, x: 40 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 40 }}
        transition={{ duration: 0.3 }}
        className="rounded-3xl border overflow-hidden
          bg-white border-gray-200 shadow-md
          dark:bg-gradient-to-br dark:from-charcoal-900/95 dark:to-navy-950/95 dark:border-white/10 dark:backdrop-blur-lg dark:shadow-none
        "
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-white/10">
          <div>
            <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100">{displayDate}</h3>
            <p className="text-xs text-gray-500 dark:text-gray-500 mt-0.5">{totalTrades} trade{totalTrades !== 1 ? 's' : ''} recorded</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4 text-gray-400" />
          </button>
        </div>

        {/* Day summary stats */}
        <div className="grid grid-cols-4 gap-2 px-5 py-3 border-b border-gray-100 dark:border-white/5">
          {[
            { label: 'Wins', value: wins, color: 'text-emerald-600 dark:text-blue-400' },
            { label: 'Losses', value: losses, color: 'text-red-600 dark:text-red-400' },
            { label: 'Win Rate', value: `${winRate}%`, color: 'text-cyan-600 dark:text-cyan-400' },
            { label: 'Revenue', value: formatCurrency(revenue), color: 'text-emerald-700 dark:text-blue-300' },
          ].map(stat => (
            <div key={stat.label} className="text-center">
              <p className={`text-lg font-bold ${stat.color}`}>{stat.value}</p>
              <p className="text-[10px] text-gray-500 dark:text-gray-500 uppercase">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Avg confidence */}
        <div className="px-5 py-2 flex items-center gap-2 border-b border-gray-100 dark:border-white/5">
          <Target className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
          <span className="text-xs text-gray-500 dark:text-gray-400">Avg Confidence:</span>
          <span className="text-xs font-bold text-gray-900 dark:text-gray-200">{avgConfidence}%</span>
          <div className="flex-1 h-1.5 bg-gray-100 dark:bg-white/5 rounded-full ml-2">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${avgConfidence}%` }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
              className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-400 dark:from-amber-500 dark:to-orange-500"
            />
          </div>
        </div>

        {/* Trade list */}
        <div className="max-h-80 overflow-y-auto">
          {trades.length === 0 ? (
            <div className="px-5 py-8 text-center text-sm text-gray-500">
              No trades on this day
            </div>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-white/5">
              {trades.map((trade, idx) => {
                const statusInfo = STATUS_BADGE[trade.status] || STATUS_BADGE[TRADE_STATUS.SKIPPED]
                const outcomeInfo = OUTCOME_BADGE[trade.outcome] || OUTCOME_BADGE[DEAL_OUTCOME.PENDING]
                const StatusIcon = statusInfo.icon

                return (
                  <motion.div
                    key={trade.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: idx * 0.05 }}
                    className="px-5 py-3 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 dark:text-gray-200 truncate">{trade.buyerName}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[10px] text-gray-500 dark:text-gray-500">{trade.country}</span>
                          <span className="text-[10px] text-gray-400 dark:text-gray-600">·</span>
                          <span className="text-[10px] text-gray-500 dark:text-gray-500">{trade.industry}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium border ${statusInfo.className}`}>
                          <StatusIcon className="w-2.5 h-2.5" />
                          {statusInfo.label}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 mt-2">
                      <div className="flex items-center gap-1 text-[10px] text-gray-500 dark:text-gray-500">
                        <Target className="w-3 h-3" />
                        {trade.matchConfidence}% match
                      </div>
                      {trade.status === TRADE_STATUS.ACCEPTED && (
                        <span className={`px-1.5 py-0.5 rounded text-[10px] ${outcomeInfo.className}`}>
                          {outcomeInfo.label}
                        </span>
                      )}
                      {trade.dealValue > 0 && trade.outcome === DEAL_OUTCOME.WON && (
                        <div className="flex items-center gap-0.5 text-[10px] text-emerald-600 dark:text-blue-400">
                          <DollarSign className="w-3 h-3" />
                          {formatCurrency(trade.dealValue)}
                        </div>
                      )}
                      <span className="text-[10px] text-gray-500 dark:text-gray-600 capitalize">{trade.strategy}</span>
                    </div>
                  </motion.div>
                )
              })}
            </div>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  )
}

export default DayDetailPanel
