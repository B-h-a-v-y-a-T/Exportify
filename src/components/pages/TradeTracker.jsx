import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Calendar, ChevronLeft, ChevronRight, CalendarDays, LayoutList,
  BarChart3, RefreshCw, Download, Filter
} from 'lucide-react'
import SummaryMetrics from '../tradetracker/SummaryMetrics'
import CalendarGrid from '../tradetracker/CalendarGrid'
import WeeklyView from '../tradetracker/WeeklyView'
import DayDetailPanel from '../tradetracker/DayDetailPanel'
import AIInsights from '../tradetracker/AIInsights'
import {
  generateTradeHistoryFromAPI,
  getTrades,
  computeMetrics,
  getCalendarData,
  getWeeklyData,
  generateInsights,
  MONTH_NAMES,
  formatCurrency,
  TRADE_STATUS,
  DEAL_OUTCOME
} from '../../services/tradeTrackerService'

const VIEW_MODES = [
  { id: 'monthly', label: 'Monthly', icon: CalendarDays },
  { id: 'weekly', label: 'Weekly', icon: LayoutList },
  { id: 'daily', label: 'Daily', icon: Calendar },
]

const TradeTracker = ({ dataset }) => {
  const [trades, setTrades] = useState([])
  const [loading, setLoading] = useState(true)
  const [viewMode, setViewMode] = useState('monthly')
  const [selectedDay, setSelectedDay] = useState(null)
  const [refreshKey, setRefreshKey] = useState(0)

  // Calendar navigation
  const now = new Date()
  const [currentYear, setCurrentYear] = useState(now.getFullYear())
  const [currentMonth, setCurrentMonth] = useState(now.getMonth())

  // Load trades
  useEffect(() => {
    const loadTrades = async () => {
      setLoading(true)
      // Try cached first
      let cached = getTrades()
      if (cached.length === 0) {
        cached = await generateTradeHistoryFromAPI()
      }
      setTrades(cached)
      setLoading(false)
    }
    loadTrades()
  }, [refreshKey])

  // Refresh data when dataset changes (new upload / trade accepted)
  useEffect(() => {
    if (dataset) {
      setRefreshKey(k => k + 1)
    }
  }, [dataset])

  // Navigation handlers
  const goToPrevMonth = useCallback(() => {
    if (currentMonth === 0) {
      setCurrentMonth(11)
      setCurrentYear(y => y - 1)
    } else {
      setCurrentMonth(m => m - 1)
    }
    setSelectedDay(null)
  }, [currentMonth])

  const goToNextMonth = useCallback(() => {
    if (currentMonth === 11) {
      setCurrentMonth(0)
      setCurrentYear(y => y + 1)
    } else {
      setCurrentMonth(m => m + 1)
    }
    setSelectedDay(null)
  }, [currentMonth])

  const goToToday = useCallback(() => {
    setCurrentYear(now.getFullYear())
    setCurrentMonth(now.getMonth())
    setSelectedDay(null)
  }, [])

  // Computed data
  const metrics = useMemo(() => computeMetrics(trades), [trades])

  const monthMetrics = useMemo(() => {
    const start = new Date(currentYear, currentMonth, 1).toISOString()
    const end = new Date(currentYear, currentMonth + 1, 0, 23, 59, 59).toISOString()
    return computeMetrics(trades, start, end)
  }, [trades, currentYear, currentMonth])

  const calendarData = useMemo(
    () => getCalendarData(trades, currentYear, currentMonth),
    [trades, currentYear, currentMonth]
  )

  const weeklyData = useMemo(
    () => getWeeklyData(trades, currentYear, currentMonth),
    [trades, currentYear, currentMonth]
  )

  const insights = useMemo(() => generateInsights(trades), [trades])

  // Daily view — list all trades for selected month sorted by date
  const dailyTrades = useMemo(() => {
    return trades
      .filter(t => {
        const d = new Date(t.date)
        return d.getFullYear() === currentYear && d.getMonth() === currentMonth
      })
      .sort((a, b) => new Date(b.date) - new Date(a.date))
  }, [trades, currentYear, currentMonth])

  const handleRefresh = async () => {
    setLoading(true)
    localStorage.removeItem('exportify_trades')
    const fresh = await generateTradeHistoryFromAPI()
    setTrades(fresh)
    setSelectedDay(null)
    setLoading(false)
  }

  const handleDayClick = (dayData) => {
    setSelectedDay(dayData)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1.5, ease: 'linear' }}
        >
          <RefreshCw className="w-8 h-8 text-cyan-500 dark:text-cyan-400" />
        </motion.div>
        <span className="ml-3 text-gray-500 dark:text-gray-400">Loading trade history...</span>
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-50 border border-cyan-200 dark:bg-gradient-to-br dark:from-cyan-500/20 dark:to-blue-600/20 dark:border-cyan-500/30">
              <Calendar className="w-6 h-6 text-cyan-600 dark:text-cyan-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">TradeTracker</h1>
              <p className="text-sm text-gray-500 dark:text-gray-500">Track decisions, performance & strategy outcomes</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* View mode toggle */}
          <div className="flex items-center bg-gray-100 dark:bg-white/5 rounded-xl border border-gray-200 dark:border-white/10 p-0.5">
            {VIEW_MODES.map(mode => {
              const Icon = mode.icon
              const isActive = viewMode === mode.id
              return (
                <button
                  key={mode.id}
                  onClick={() => { setViewMode(mode.id); setSelectedDay(null) }}
                  className={`
                    flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200
                    ${isActive
                      ? 'bg-white shadow-sm text-cyan-600 border border-gray-200 dark:bg-gradient-to-r dark:from-cyan-500/20 dark:to-blue-500/20 dark:text-cyan-400 dark:border-cyan-500/30'
                      : 'text-gray-500 hover:text-gray-700 hover:bg-white/60 dark:hover:text-gray-300 dark:hover:bg-white/5'
                    }
                  `}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {mode.label}
                </button>
              )
            })}
          </div>

          {/* Refresh button */}
          <motion.button
            onClick={handleRefresh}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="p-2 rounded-xl bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/10 shadow-sm transition-all"
          >
            <RefreshCw className="w-4 h-4" />
          </motion.button>
        </div>
      </div>

      {/* Summary Metrics */}
      <SummaryMetrics metrics={metrics} />

      {/* Month Navigation + Calendar/Weekly/Daily */}
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Main content area */}
        <div className="flex-1 min-w-0">
          {/* Month navigation header */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <motion.button
                onClick={goToPrevMonth}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-white/10 transition-colors"
              >
                <ChevronLeft className="w-5 h-5 text-gray-500 dark:text-gray-400" />
              </motion.button>
              <h2 className="text-lg font-bold text-gray-900 dark:text-gray-200 min-w-[180px] text-center">
                {MONTH_NAMES[currentMonth]} {currentYear}
              </h2>
              <motion.button
                onClick={goToNextMonth}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-white/10 transition-colors"
              >
                <ChevronRight className="w-5 h-5 text-gray-500 dark:text-gray-400" />
              </motion.button>
              <button
                onClick={goToToday}
                className="ml-2 px-3 py-1 rounded-lg text-xs font-medium text-cyan-600 dark:text-cyan-400 border border-cyan-200 dark:border-cyan-500/30 hover:bg-cyan-50 dark:hover:bg-cyan-500/10 transition-colors"
              >
                Today
              </button>
            </div>

            {/* Month summary */}
            <div className="hidden md:flex items-center gap-4 text-xs">
              <span className="text-gray-500 dark:text-gray-500">This month:</span>
              <span className="text-gray-700 dark:text-gray-300 font-medium">{monthMetrics.total} trades</span>
              <span className="text-emerald-600 dark:text-emerald-400">{monthMetrics.wins} wins</span>
              <span className="text-red-600 dark:text-red-400">{monthMetrics.losses} losses</span>
              <span className="text-emerald-700 dark:text-emerald-300">{formatCurrency(monthMetrics.totalRevenue)}</span>
            </div>
          </div>

          {/* Content based on view mode */}
          <div className="rounded-3xl border p-4 sm:p-5
            bg-white border-gray-200 shadow-md
            dark:bg-gradient-to-br dark:from-slate-950 dark:to-slate-900 dark:border-gray-800/50 dark:backdrop-blur-sm dark:shadow-2xl dark:shadow-black/20
          ">
            <AnimatePresence mode="wait">
              {viewMode === 'monthly' && (
                <motion.div
                  key="monthly"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                >
                  <CalendarGrid
                    calendarData={calendarData}
                    year={currentYear}
                    month={currentMonth}
                    onDayClick={handleDayClick}
                  />
                </motion.div>
              )}

              {viewMode === 'weekly' && (
                <motion.div
                  key="weekly"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                >
                  <WeeklyView
                    weeklyData={weeklyData}
                    onDayClick={handleDayClick}
                  />
                </motion.div>
              )}

              {viewMode === 'daily' && (
                <motion.div
                  key="daily"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-2"
                >
                  {dailyTrades.length === 0 ? (
                    <div className="py-12 text-center text-gray-500">
                      No trades this month
                    </div>
                  ) : (
                    <DailyTradeList trades={dailyTrades} />
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Right sidebar: Day detail or AI Insights */}
        <div className="w-full lg:w-96 space-y-5">
          {selectedDay && selectedDay.totalTrades > 0 ? (
            <DayDetailPanel dayData={selectedDay} onClose={() => setSelectedDay(null)} />
          ) : null}
          <AIInsights insights={insights} />
        </div>
      </div>
    </div>
  )
}

// ─── Daily Trade List Sub-component ──────────────────────────────────────────

const STATUS_COLORS = {
  [TRADE_STATUS.ACCEPTED]: 'text-emerald-700 bg-emerald-100 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-500/10 dark:border-emerald-500/20',
  [TRADE_STATUS.DECLINED]: 'text-red-700 bg-red-100 border-red-200 dark:text-red-400 dark:bg-red-500/10 dark:border-red-500/20',
  [TRADE_STATUS.SKIPPED]: 'text-gray-600 bg-gray-100 border-gray-200 dark:text-gray-400 dark:bg-gray-500/10 dark:border-gray-500/20',
  [TRADE_STATUS.WATCHLIST]: 'text-amber-700 bg-amber-100 border-amber-200 dark:text-amber-400 dark:bg-amber-500/10 dark:border-amber-500/20',
}

const OUTCOME_COLORS = {
  [DEAL_OUTCOME.WON]: 'text-emerald-700 bg-emerald-100 dark:text-emerald-300 dark:bg-emerald-500/10',
  [DEAL_OUTCOME.LOST]: 'text-red-700 bg-red-100 dark:text-red-300 dark:bg-red-500/10',
  [DEAL_OUTCOME.PENDING]: 'text-gray-600 bg-gray-100 dark:text-gray-400 dark:bg-gray-500/10',
  [DEAL_OUTCOME.IN_PROGRESS]: 'text-blue-700 bg-blue-100 dark:text-blue-300 dark:bg-blue-500/10',
}

const DailyTradeList = ({ trades }) => {
  // Group by date
  const grouped = useMemo(() => {
    const groups = {}
    trades.forEach(t => {
      const dateKey = new Date(t.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
      if (!groups[dateKey]) groups[dateKey] = []
      groups[dateKey].push(t)
    })
    return Object.entries(groups)
  }, [trades])

  return (
    <div className="space-y-4 max-h-[600px] overflow-y-auto pr-1">
      {grouped.map(([dateLabel, dayTrades]) => (
        <div key={dateLabel}>
          <div className="flex items-center gap-2 mb-2">
            <div className="h-px flex-1 bg-gray-200 dark:bg-white/5" />
            <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-500 uppercase tracking-wider">{dateLabel}</span>
            <span className="text-[10px] text-gray-600 dark:text-gray-600 bg-gray-100 dark:bg-white/5 px-2 py-0.5 rounded-full">{dayTrades.length}</span>
            <div className="h-px flex-1 bg-gray-200 dark:bg-white/5" />
          </div>
          <div className="space-y-1.5">
            {dayTrades.map((trade, idx) => (
              <motion.div
                key={trade.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.03 }}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-gray-50 dark:hover:bg-white/5 transition-colors group"
              >
                {/* Confidence dot */}
                <div className="flex flex-col items-center gap-0.5">
                  <div className={`
                    w-8 h-8 rounded-lg flex items-center justify-center text-[11px] font-bold
                    ${trade.matchConfidence >= 80 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400' :
                      trade.matchConfidence >= 60 ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400' :
                      'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400'}
                  `}>
                    {trade.matchConfidence}
                  </div>
                </div>

                {/* Trade info */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-900 dark:text-gray-200 truncate">{trade.buyerName}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[10px] text-gray-500 dark:text-gray-500">{trade.country}</span>
                    <span className="text-[10px] text-gray-400 dark:text-gray-600">·</span>
                    <span className="text-[10px] text-gray-500 dark:text-gray-500">{trade.industry}</span>
                    <span className="text-[10px] text-gray-400 dark:text-gray-600">·</span>
                    <span className="text-[10px] text-gray-500 dark:text-gray-500 capitalize">{trade.strategy}</span>
                  </div>
                </div>

                {/* Status & outcome */}
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${STATUS_COLORS[trade.status]}`}>
                    {trade.status}
                  </span>
                  {trade.status === TRADE_STATUS.ACCEPTED && (
                    <span className={`px-1.5 py-0.5 rounded text-[10px] ${OUTCOME_COLORS[trade.outcome]}`}>
                      {trade.outcome.replace('_', ' ')}
                    </span>
                  )}
                  {trade.outcome === DEAL_OUTCOME.WON && trade.dealValue > 0 && (
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">{formatCurrency(trade.dealValue)}</span>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

export default TradeTracker
