import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { TrendingUp, TrendingDown, CheckCircle, XCircle, Eye, DollarSign } from 'lucide-react'
import { formatCurrency, DAY_LABELS } from '../../services/tradeTrackerService'

// Dark mode color map - trading calendar style (blue for profit, red for loss)
const DARK_COLOR_MAP = {
  'profitable': 'dark:from-blue-500/15 dark:to-blue-600/5 dark:border-blue-400/60',
  'loss': 'dark:from-red-500/15 dark:to-red-600/5 dark:border-red-400/60',
  'high-activity': 'dark:from-cyan-500/15 dark:to-cyan-600/5 dark:border-cyan-400/50',
  'watchlist': 'dark:from-amber-500/15 dark:to-amber-600/5 dark:border-amber-400/50',
  'neutral': 'dark:from-gray-500/10 dark:to-gray-600/5 dark:border-gray-500/30',
  'empty': 'dark:border-gray-700/30',
}

// Light mode color map (clean, subtle)
const LIGHT_COLOR_MAP = {
  'profitable': 'bg-emerald-50 border-emerald-200',
  'loss': 'bg-red-50 border-red-200',
  'high-activity': 'bg-blue-50 border-blue-200',
  'watchlist': 'bg-amber-50 border-amber-200',
  'neutral': 'bg-gray-50 border-gray-200',
  'empty': 'bg-white border-gray-100',
}

const COLOR_DOT = {
  'profitable': 'bg-emerald-500 dark:bg-blue-400',
  'loss': 'bg-red-500 dark:bg-red-400',
  'high-activity': 'bg-blue-500 dark:bg-cyan-400',
  'watchlist': 'bg-amber-500 dark:bg-amber-400',
  'neutral': 'bg-gray-400 dark:bg-gray-400',
  'empty': 'bg-transparent',
}

// Light mode text colors per status
const LIGHT_TEXT_MAP = {
  'profitable': 'text-emerald-600',
  'loss': 'text-red-600',
  'high-activity': 'text-blue-600',
  'watchlist': 'text-amber-600',
  'neutral': 'text-gray-600',
  'empty': 'text-gray-400',
}

const CalendarDayCell = ({ dayData, isToday, onClick }) => {
  if (!dayData) {
    return <div className="aspect-square rounded-lg" />
  }

  const { day, totalTrades, wins, losses, revenue, winRate, avgConfidence, colorCode, watchlistCount } = dayData
  const hasData = totalTrades > 0
  const lightColor = LIGHT_COLOR_MAP[colorCode] || LIGHT_COLOR_MAP.neutral
  const darkColor = DARK_COLOR_MAP[colorCode] || DARK_COLOR_MAP.neutral
  const dotClass = COLOR_DOT[colorCode] || COLOR_DOT.neutral
  const lightText = LIGHT_TEXT_MAP[colorCode] || LIGHT_TEXT_MAP.neutral

  return (
    <motion.button
      onClick={() => onClick?.(dayData)}
      whileHover={{ scale: 1.04, y: -2 }}
      whileTap={{ scale: 0.97 }}
      className={`
        relative aspect-square rounded-xl p-1.5 sm:p-2 border text-left cursor-pointer
        transition-all duration-200
        ${lightColor} hover:shadow-sm
        dark:bg-gradient-to-br ${darkColor}
        dark:hover:shadow-lg dark:hover:shadow-black/30
        ${isToday ? 'ring-2 ring-cyan-500 dark:ring-cyan-500/60 ring-offset-1 ring-offset-white dark:ring-offset-transparent' : ''}
      `}
    >
      {/* Day number */}
      <div className="flex items-center justify-between mb-0.5">
        <span className={`text-xs sm:text-sm font-bold ${isToday ? 'text-cyan-600 dark:text-cyan-400' : 'text-gray-700 dark:text-gray-300'}`}>
          {day}
        </span>
        {hasData && <div className={`w-1.5 h-1.5 rounded-full ${dotClass}`} />}
      </div>

      {hasData && (
        <AnimatePresence>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-0.5 hidden sm:block"
          >
            {/* Trades count */}
            <div className="flex items-center gap-1">
              <span className="text-[10px] text-gray-500 dark:text-gray-500">{totalTrades} trades</span>
            </div>

            {/* Wins / Losses */}
            <div className="flex items-center gap-1.5">
              {wins > 0 && (
                <span className="flex items-center gap-0.5 text-[10px] text-emerald-600 dark:text-blue-400">
                  <CheckCircle className="w-2.5 h-2.5" />{wins}
                </span>
              )}
              {losses > 0 && (
                <span className="flex items-center gap-0.5 text-[10px] text-red-600 dark:text-red-400">
                  <XCircle className="w-2.5 h-2.5" />{losses}
                </span>
              )}
            </div>

            {/* Revenue */}
            {revenue > 0 && (
              <div className="text-[10px] text-emerald-700 dark:text-blue-300 font-medium truncate">
                {formatCurrency(revenue)}
              </div>
            )}

            {/* Win rate */}
            {winRate > 0 && (
              <div className="text-[10px] text-gray-500 dark:text-gray-400">
                {winRate}% win
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      )}

      {/* Mobile: compact view */}
      {hasData && (
        <div className="sm:hidden flex flex-col items-center mt-0.5">
          <span className="text-[9px] text-gray-500 dark:text-gray-400">{totalTrades}</span>
          {wins > 0 && <span className="text-[9px] text-emerald-600 dark:text-blue-400">{wins}W</span>}
        </div>
      )}
    </motion.button>
  )
}

const CalendarGrid = ({ calendarData, year, month, onDayClick }) => {
  const { days, daysInMonth, firstDayOfWeek } = calendarData
  const today = new Date()
  const isCurrentMonth = today.getFullYear() === year && today.getMonth() === month
  const todayDate = today.getDate()

  // Build grid cells 
  const cells = []
  // Leading empty cells
  for (let i = 0; i < firstDayOfWeek; i++) {
    cells.push(null)
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    cells.push(days[key])
  }

  return (
    <div className="space-y-2">
      {/* Day headers */}
      <div className="grid grid-cols-7 gap-1 sm:gap-2">
        {DAY_LABELS.map(label => (
          <div key={label} className="text-center text-xs font-semibold text-gray-500 dark:text-gray-500 py-1">
            {label}
          </div>
        ))}
      </div>

      {/* Calendar cells */}
      <div className="grid grid-cols-7 gap-1 sm:gap-2">
        {cells.map((cell, idx) => (
          <CalendarDayCell
            key={idx}
            dayData={cell}
            isToday={isCurrentMonth && cell?.day === todayDate}
            onClick={onDayClick}
          />
        ))}
      </div>

      {/* Color legend */}
      <div className="flex flex-wrap items-center gap-4 pt-3 px-1">
        {[
          { label: 'Profitable', color: 'bg-emerald-500 dark:bg-blue-400' },
          { label: 'Loss-heavy', color: 'bg-red-500 dark:bg-red-400' },
          { label: 'High Activity', color: 'bg-blue-500 dark:bg-cyan-400' },
          { label: 'Watchlist Day', color: 'bg-amber-500 dark:bg-amber-400' },
        ].map(item => (
          <div key={item.label} className="flex items-center gap-1.5">
            <div className={`w-2.5 h-2.5 rounded-full ${item.color}`} />
            <span className="text-xs text-gray-600 dark:text-gray-400">{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default CalendarGrid
