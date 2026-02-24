import React from 'react'
import { motion } from 'framer-motion'
import { CheckCircle, XCircle, DollarSign, Target, TrendingUp } from 'lucide-react'
import { formatCurrency } from '../../services/tradeTrackerService'

const WeeklyView = ({ weeklyData, onDayClick }) => {
  return (
    <div className="space-y-3">
      {weeklyData.map((week, idx) => {
        const isGoodWeek = week.wins > week.losses
        return (
          <motion.div
            key={idx}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.08 }}
            className={`
              rounded-xl border p-4 transition-all duration-300
              ${isGoodWeek
                ? 'border-emerald-200 bg-emerald-50/50 dark:border-blue-400/30 dark:bg-gradient-to-r dark:from-blue-500/10 dark:to-transparent'
                : week.totalTrades > 0
                  ? 'border-red-200 bg-red-50/50 dark:border-red-400/30 dark:bg-gradient-to-r dark:from-red-500/10 dark:to-transparent'
                  : 'border-gray-200 bg-white dark:border-gray-700/30 dark:bg-white/[0.02]'
              }
              hover:shadow-md dark:hover:border-white/20 dark:hover:shadow-lg dark:hover:shadow-black/10
            `}
          >
            {/* Week header */}
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-bold text-gray-900 dark:text-gray-200">Week {week.weekNumber}</h4>
              <div className="flex items-center gap-3">
                {week.totalTrades > 0 && (
                  <>
                    <span className="text-xs text-gray-500 dark:text-gray-500">{week.totalTrades} trades</span>
                    <span className={`text-xs font-medium ${week.winRate >= 50 ? 'text-emerald-600 dark:text-blue-400' : 'text-red-600 dark:text-red-400'}`}>
                      {week.winRate}% win rate
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Week stats bar */}
            {week.totalTrades > 0 && (
              <div className="grid grid-cols-4 gap-4 mb-3">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-blue-400" />
                  <div>
                    <p className="text-sm font-bold text-gray-900 dark:text-gray-200">{week.wins}</p>
                    <p className="text-[10px] text-gray-500 dark:text-gray-500">Wins</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <XCircle className="w-3.5 h-3.5 text-red-500 dark:text-red-400" />
                  <div>
                    <p className="text-sm font-bold text-gray-900 dark:text-gray-200">{week.losses}</p>
                    <p className="text-[10px] text-gray-500 dark:text-gray-500">Losses</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <DollarSign className="w-3.5 h-3.5 text-emerald-600 dark:text-blue-300" />
                  <div>
                    <p className="text-sm font-bold text-gray-900 dark:text-gray-200">{formatCurrency(week.revenue)}</p>
                    <p className="text-[10px] text-gray-500 dark:text-gray-500">Revenue</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Target className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
                  <div>
                    <p className="text-sm font-bold text-gray-900 dark:text-gray-200">{week.avgConfidence}%</p>
                    <p className="text-[10px] text-gray-500 dark:text-gray-500">Avg Confidence</p>
                  </div>
                </div>
              </div>
            )}

            {/* Day cells in a row */}
            <div className="grid grid-cols-7 gap-1.5">
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((label, i) => (
                <div key={i} className="text-center text-[10px] text-gray-500 dark:text-gray-600 mb-0.5">{label}</div>
              ))}
              {week.days.map((dayData, i) => {
                if (!dayData) {
                  return <div key={i} className="h-8 rounded-md bg-gray-50 dark:bg-white/[0.02]" />
                }

                const hasTrades = dayData.totalTrades > 0
                const isProfit = dayData.wins > dayData.losses
                const bgColor = !hasTrades
                  ? 'bg-gray-50 dark:bg-white/[0.03]'
                  : isProfit
                    ? 'bg-emerald-50 border-emerald-200 dark:bg-blue-500/15 dark:border-blue-400/30'
                    : dayData.losses > 0
                      ? 'bg-red-50 border-red-200 dark:bg-red-500/15 dark:border-red-400/30'
                      : 'bg-blue-50 border-blue-200 dark:bg-cyan-500/10 dark:border-cyan-400/30'

                return (
                  <motion.button
                    key={i}
                    onClick={() => hasTrades && onDayClick?.(dayData)}
                    whileHover={hasTrades ? { scale: 1.1 } : {}}
                    whileTap={hasTrades ? { scale: 0.95 } : {}}
                    className={`h-8 rounded-md border border-transparent ${bgColor} flex flex-col items-center justify-center ${hasTrades ? 'cursor-pointer' : 'cursor-default'}`}
                  >
                    <span className="text-[10px] text-gray-600 dark:text-gray-400">{dayData.day}</span>
                    {hasTrades && (
                      <span className="text-[8px] text-gray-500 dark:text-gray-500">{dayData.totalTrades}t</span>
                    )}
                  </motion.button>
                )
              })}
            </div>
          </motion.div>
        )
      })}
    </div>
  )
}

export default WeeklyView
