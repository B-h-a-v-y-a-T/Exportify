/**
 * TradeTracker Service
 * 
 * Manages trade decision tracking, performance metrics, and AI-powered insights.
 * Integrates with the scoring API and local storage for persistence.
 */

const API_BASE_URL = 'http://localhost:5000/api'

// ─── Storage Keys ────────────────────────────────────────────────────────────
const STORAGE_KEYS = {
  TRADES: 'exportify_trades',
  STRATEGIES: 'exportify_strategies',
  OUTCOMES: 'exportify_outcomes',
}

// ─── Trade Status Constants ──────────────────────────────────────────────────
export const TRADE_STATUS = {
  ACCEPTED: 'accepted',
  DECLINED: 'declined',
  SKIPPED: 'skipped',
  WATCHLIST: 'watchlist',
}

export const DEAL_OUTCOME = {
  WON: 'won',
  LOST: 'lost',
  PENDING: 'pending',
  IN_PROGRESS: 'in_progress',
}

export const STRATEGIES = [
  'growth-based',
  'volume-based',
  'premium-focus',
  'geographic-expansion',
  'diversification',
  'risk-averse',
]

// ─── Helper: Load from localStorage ──────────────────────────────────────────
const loadFromStorage = (key) => {
  try {
    const data = localStorage.getItem(key)
    return data ? JSON.parse(data) : null
  } catch {
    return null
  }
}

const saveToStorage = (key, data) => {
  try {
    localStorage.setItem(key, JSON.stringify(data))
  } catch (e) {
    console.warn('LocalStorage save failed:', e)
  }
}

// ─── Generate Realistic Trade History from Dataset ───────────────────────────

/**
 * Fetch scored buyers from API and generate realistic trade history
 */
export const generateTradeHistoryFromAPI = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/buyers?limit=500`)
    if (!response.ok) throw new Error('API unavailable')
    const result = await response.json()
    const buyers = result.buyers || []
    return generateTradesFromBuyers(buyers)
  } catch {
    // Fallback to local data generation
    return generateFallbackTradeHistory()
  }
}

/**
 * Generate trade records from real buyer data
 */
const generateTradesFromBuyers = (buyers) => {
  const trades = []
  const now = new Date()
  
  buyers.forEach((buyer, idx) => {
    // Spread trades across the last 90 days
    const daysAgo = Math.floor(Math.random() * 90)
    const tradeDate = new Date(now)
    tradeDate.setDate(tradeDate.getDate() - daysAgo)
    tradeDate.setHours(Math.floor(Math.random() * 10) + 8, Math.floor(Math.random() * 60))

    const confidence = buyer.Match_Confidence || buyer.Final_Score * 100 || Math.round(50 + Math.random() * 45)
    const intentScore = buyer.Intent_Score || Math.round(30 + Math.random() * 70)
    const revenue = buyer.Revenue_Size_USD || Math.round(50000 + Math.random() * 950000)
    
    // Decision logic based on score — higher confidence = more accepts
    let status
    const rand = Math.random()
    if (confidence >= 80) {
      status = rand < 0.75 ? TRADE_STATUS.ACCEPTED : rand < 0.85 ? TRADE_STATUS.WATCHLIST : rand < 0.95 ? TRADE_STATUS.SKIPPED : TRADE_STATUS.DECLINED
    } else if (confidence >= 60) {
      status = rand < 0.45 ? TRADE_STATUS.ACCEPTED : rand < 0.65 ? TRADE_STATUS.WATCHLIST : rand < 0.85 ? TRADE_STATUS.SKIPPED : TRADE_STATUS.DECLINED
    } else {
      status = rand < 0.2 ? TRADE_STATUS.ACCEPTED : rand < 0.35 ? TRADE_STATUS.WATCHLIST : rand < 0.6 ? TRADE_STATUS.SKIPPED : TRADE_STATUS.DECLINED
    }
    
    // Outcome for accepted trades
    let outcome = DEAL_OUTCOME.PENDING
    if (status === TRADE_STATUS.ACCEPTED) {
      if (daysAgo > 14) {
        // Older trades have outcomes — higher confidence = higher win rate
        const winChance = confidence >= 80 ? 0.72 : confidence >= 60 ? 0.48 : 0.25
        outcome = Math.random() < winChance ? DEAL_OUTCOME.WON : DEAL_OUTCOME.LOST
      } else if (daysAgo > 5) {
        outcome = DEAL_OUTCOME.IN_PROGRESS
      }
    }
    
    // Strategy assignment
    const strategy = STRATEGIES[Math.floor(Math.random() * STRATEGIES.length)]
    
    // Deal value — won deals have confirmed value, others are estimated
    const dealValue = outcome === DEAL_OUTCOME.WON
      ? Math.round(revenue * (0.1 + Math.random() * 0.3))
      : outcome === DEAL_OUTCOME.LOST
        ? 0
        : Math.round(revenue * (0.05 + Math.random() * 0.2))

    trades.push({
      id: `trade_${idx}_${Date.now()}`,
      buyerId: buyer.Buyer_ID || `BUY_${String(idx).padStart(4, '0')}`,
      buyerName: buyer.Company_Name || buyer.company || `${buyer.Country || 'Global'} ${buyer.Industry || 'Trade'} Corp`,
      country: buyer.Country || 'Unknown',
      industry: buyer.Industry || 'General',
      date: tradeDate.toISOString(),
      status,
      outcome,
      matchConfidence: Math.round(confidence),
      intentScore: Math.round(intentScore),
      dealValue,
      strategy,
      outreachStatus: status === TRADE_STATUS.ACCEPTED
        ? (Math.random() > 0.3 ? 'contacted' : 'pending')
        : 'none',
      notes: '',
    })
  })

  // Sort by date descending
  trades.sort((a, b) => new Date(b.date) - new Date(a.date))
  saveToStorage(STORAGE_KEYS.TRADES, trades)
  return trades
}

/**
 * Fallback trade generation when API is unavailable
 */
const generateFallbackTradeHistory = () => {
  const countries = ['USA', 'Germany', 'Japan', 'UAE', 'Singapore', 'UK', 'India', 'China', 'France', 'Canada']
  const industries = ['Electronics', 'Textiles', 'Pharma', 'Automotive', 'Food', 'Chemicals', 'Machinery', 'IT Software']
  const trades = []
  const now = new Date()
  
  for (let i = 0; i < 400; i++) {
    const daysAgo = Math.floor(Math.random() * 90)
    const tradeDate = new Date(now)
    tradeDate.setDate(tradeDate.getDate() - daysAgo)
    tradeDate.setHours(Math.floor(Math.random() * 10) + 8, Math.floor(Math.random() * 60))
    
    const confidence = Math.round(40 + Math.random() * 55)
    const rand = Math.random()
    let status = rand < 0.4 ? TRADE_STATUS.ACCEPTED : rand < 0.6 ? TRADE_STATUS.DECLINED : rand < 0.8 ? TRADE_STATUS.SKIPPED : TRADE_STATUS.WATCHLIST
    
    let outcome = DEAL_OUTCOME.PENDING
    if (status === TRADE_STATUS.ACCEPTED && daysAgo > 10) {
      outcome = Math.random() < 0.55 ? DEAL_OUTCOME.WON : DEAL_OUTCOME.LOST
    } else if (status === TRADE_STATUS.ACCEPTED && daysAgo > 3) {
      outcome = DEAL_OUTCOME.IN_PROGRESS
    }
    
    const strategy = STRATEGIES[Math.floor(Math.random() * STRATEGIES.length)]
    const dealValue = outcome === DEAL_OUTCOME.WON ? Math.round(20000 + Math.random() * 280000) : outcome === DEAL_OUTCOME.LOST ? 0 : Math.round(10000 + Math.random() * 90000)

    trades.push({
      id: `trade_fallback_${i}`,
      buyerId: `BUY_${String(i).padStart(4, '0')}`,
      buyerName: `${countries[i % countries.length]} ${industries[i % industries.length]} Corp #${i}`,
      country: countries[i % countries.length],
      industry: industries[i % industries.length],
      date: tradeDate.toISOString(),
      status,
      outcome,
      matchConfidence: confidence,
      intentScore: Math.round(30 + Math.random() * 65),
      dealValue,
      strategy,
      outreachStatus: status === TRADE_STATUS.ACCEPTED ? 'contacted' : 'none',
      notes: '',
    })
  }

  trades.sort((a, b) => new Date(b.date) - new Date(a.date))
  saveToStorage(STORAGE_KEYS.TRADES, trades)
  return trades
}

// ─── Trade CRUD Operations ───────────────────────────────────────────────────

export const getTrades = () => {
  return loadFromStorage(STORAGE_KEYS.TRADES) || []
}

export const addTrade = (trade) => {
  const trades = getTrades()
  const newTrade = {
    ...trade,
    id: `trade_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    date: trade.date || new Date().toISOString(),
  }
  trades.unshift(newTrade)
  saveToStorage(STORAGE_KEYS.TRADES, trades)
  return newTrade
}

export const updateTrade = (tradeId, updates) => {
  const trades = getTrades()
  const idx = trades.findIndex(t => t.id === tradeId)
  if (idx !== -1) {
    trades[idx] = { ...trades[idx], ...updates }
    saveToStorage(STORAGE_KEYS.TRADES, trades)
    return trades[idx]
  }
  return null
}

// ─── Metrics Computation ─────────────────────────────────────────────────────

/**
 * Compute metrics for a given date range
 */
export const computeMetrics = (trades, startDate = null, endDate = null) => {
  let filtered = trades

  if (startDate) {
    filtered = filtered.filter(t => new Date(t.date) >= new Date(startDate))
  }
  if (endDate) {
    filtered = filtered.filter(t => new Date(t.date) <= new Date(endDate))
  }

  const total = filtered.length
  const accepted = filtered.filter(t => t.status === TRADE_STATUS.ACCEPTED)
  const declined = filtered.filter(t => t.status === TRADE_STATUS.DECLINED)
  const skipped = filtered.filter(t => t.status === TRADE_STATUS.SKIPPED)
  const watchlist = filtered.filter(t => t.status === TRADE_STATUS.WATCHLIST)
  const wins = filtered.filter(t => t.outcome === DEAL_OUTCOME.WON)
  const losses = filtered.filter(t => t.outcome === DEAL_OUTCOME.LOST)
  const totalRevenue = wins.reduce((s, t) => s + (t.dealValue || 0), 0)
  const avgConfidence = total > 0
    ? Math.round(filtered.reduce((s, t) => s + t.matchConfidence, 0) / total)
    : 0
  const conversionRate = accepted.length > 0
    ? Math.round((wins.length / accepted.length) * 100)
    : 0

  // Strategy ROI — revenue from wins vs total potential
  const totalPotential = accepted.reduce((s, t) => s + (t.dealValue || 0), 0) || 1
  const strategyROI = Math.round((totalRevenue / totalPotential) * 100)

  // Best performing strategy
  const stratPerf = {}
  STRATEGIES.forEach(s => { stratPerf[s] = { wins: 0, total: 0 } })
  accepted.forEach(t => {
    if (stratPerf[t.strategy]) {
      stratPerf[t.strategy].total++
      if (t.outcome === DEAL_OUTCOME.WON) stratPerf[t.strategy].wins++
    }
  })
  let bestStrategy = 'N/A'
  let bestRate = 0
  Object.entries(stratPerf).forEach(([name, { wins: w, total: tot }]) => {
    if (tot >= 3) {
      const rate = w / tot
      if (rate > bestRate) {
        bestRate = rate
        bestStrategy = name
      }
    }
  })

  return {
    total,
    accepted: accepted.length,
    declined: declined.length,
    skipped: skipped.length,
    watchlist: watchlist.length,
    wins: wins.length,
    losses: losses.length,
    inProgress: filtered.filter(t => t.outcome === DEAL_OUTCOME.IN_PROGRESS).length,
    pending: filtered.filter(t => t.outcome === DEAL_OUTCOME.PENDING).length,
    totalRevenue,
    conversionRate,
    avgConfidence,
    strategyROI,
    bestStrategy,
  }
}

// ─── Calendar Day Data ───────────────────────────────────────────────────────

/**
 * Aggregate trades by calendar day
 */
export const getCalendarData = (trades, year, month) => {
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const firstDayOfWeek = new Date(year, month, 1).getDay()
  const days = {}

  for (let d = 1; d <= daysInMonth; d++) {
    const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    const dayTrades = trades.filter(t => {
      const td = new Date(t.date)
      return td.getFullYear() === year && td.getMonth() === month && td.getDate() === d
    })

    const accepted = dayTrades.filter(t => t.status === TRADE_STATUS.ACCEPTED).length
    const wins = dayTrades.filter(t => t.outcome === DEAL_OUTCOME.WON).length
    const losses = dayTrades.filter(t => t.outcome === DEAL_OUTCOME.LOST).length
    const watchlistCount = dayTrades.filter(t => t.status === TRADE_STATUS.WATCHLIST).length
    const revenue = dayTrades.filter(t => t.outcome === DEAL_OUTCOME.WON).reduce((s, t) => s + (t.dealValue || 0), 0)
    const avgConf = dayTrades.length > 0
      ? Math.round(dayTrades.reduce((s, t) => s + t.matchConfidence, 0) / dayTrades.length)
      : 0
    const winRate = accepted > 0 ? Math.round((wins / accepted) * 100) : 0

    // Color code logic
    let colorCode = 'neutral'
    if (dayTrades.length === 0) colorCode = 'empty'
    else if (watchlistCount > dayTrades.length * 0.5) colorCode = 'watchlist'
    else if (dayTrades.length >= 8) colorCode = 'high-activity'
    else if (wins > losses) colorCode = 'profitable'
    else if (losses > wins) colorCode = 'loss'

    days[dateKey] = {
      date: dateKey,
      day: d,
      totalTrades: dayTrades.length,
      accepted,
      wins,
      losses,
      watchlistCount,
      revenue,
      avgConfidence: avgConf,
      winRate,
      colorCode,
      trades: dayTrades,
    }
  }

  return { days, daysInMonth, firstDayOfWeek }
}

/**
 * Get weekly summary data
 */
export const getWeeklyData = (trades, year, month) => {
  const { days, daysInMonth, firstDayOfWeek } = getCalendarData(trades, year, month)
  const weeks = []
  let currentWeek = []
  let dayCounter = 1

  // Pad first week
  for (let i = 0; i < firstDayOfWeek; i++) {
    currentWeek.push(null)
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    currentWeek.push(days[key])
    if (currentWeek.length === 7) {
      weeks.push(currentWeek)
      currentWeek = []
    }
  }
  if (currentWeek.length > 0) {
    while (currentWeek.length < 7) currentWeek.push(null)
    weeks.push(currentWeek)
  }

  return weeks.map((week, idx) => {
    const validDays = week.filter(Boolean)
    const totalTrades = validDays.reduce((s, d) => s + d.totalTrades, 0)
    const wins = validDays.reduce((s, d) => s + d.wins, 0)
    const losses = validDays.reduce((s, d) => s + d.losses, 0)
    const revenue = validDays.reduce((s, d) => s + d.revenue, 0)
    const avgConf = totalTrades > 0
      ? Math.round(validDays.reduce((s, d) => s + d.avgConfidence * d.totalTrades, 0) / totalTrades)
      : 0
    const accepted = validDays.reduce((s, d) => s + d.accepted, 0)
    const winRate = accepted > 0 ? Math.round((wins / accepted) * 100) : 0

    return {
      weekNumber: idx + 1,
      days: week,
      totalTrades,
      wins,
      losses,
      revenue,
      avgConfidence: avgConf,
      winRate,
    }
  })
}

// ─── AI Insights Generation ─────────────────────────────────────────────────

/**
 * Generate intelligent insights from trade history
 */
export const generateInsights = (trades) => {
  if (!trades || trades.length < 10) {
    return [
      { type: 'info', icon: 'brain', text: 'Collect more trade data to unlock AI insights. At least 10 trade decisions are needed.' }
    ]
  }

  const insights = []

  // 1. Best day of week
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  const dayPerf = Array(7).fill(null).map(() => ({ wins: 0, accepted: 0, total: 0 }))
  trades.forEach(t => {
    const dow = new Date(t.date).getDay()
    dayPerf[dow].total++
    if (t.status === TRADE_STATUS.ACCEPTED) dayPerf[dow].accepted++
    if (t.outcome === DEAL_OUTCOME.WON) dayPerf[dow].wins++
  })
  let bestDay = 0, bestDayRate = 0
  dayPerf.forEach((dp, i) => {
    if (dp.accepted >= 5) {
      const rate = dp.wins / dp.accepted
      if (rate > bestDayRate) { bestDayRate = rate; bestDay = i }
    }
  })
  if (bestDayRate > 0) {
    insights.push({
      type: 'trend',
      icon: 'calendar',
      text: `Your highest conversion rate occurs on ${dayNames[bestDay]}s (${Math.round(bestDayRate * 100)}%).`,
      impact: 'high',
    })
  }

  // 2. High confidence insight
  const highConf = trades.filter(t => t.matchConfidence >= 80 && t.status === TRADE_STATUS.ACCEPTED)
  const lowConf = trades.filter(t => t.matchConfidence < 80 && t.status === TRADE_STATUS.ACCEPTED)
  const highWinRate = highConf.length > 0 ? highConf.filter(t => t.outcome === DEAL_OUTCOME.WON).length / highConf.length : 0
  const lowWinRate = lowConf.length > 0 ? lowConf.filter(t => t.outcome === DEAL_OUTCOME.WON).length / lowConf.length : 0
  if (highWinRate > 0 && lowWinRate > 0) {
    const multiplier = (highWinRate / lowWinRate).toFixed(1)
    if (parseFloat(multiplier) > 1) {
      insights.push({
        type: 'confidence',
        icon: 'target',
        text: `Matches above 80% confidence close ${multiplier}x more often than lower confidence matches.`,
        impact: 'high',
      })
    }
  }

  // 3. Strategy comparison
  const stratStats = {}
  STRATEGIES.forEach(s => { stratStats[s] = { wins: 0, total: 0, revenue: 0 } })
  trades.filter(t => t.status === TRADE_STATUS.ACCEPTED).forEach(t => {
    if (stratStats[t.strategy]) {
      stratStats[t.strategy].total++
      if (t.outcome === DEAL_OUTCOME.WON) {
        stratStats[t.strategy].wins++
        stratStats[t.strategy].revenue += t.dealValue || 0
      }
    }
  })
  const stratPairs = Object.entries(stratStats).filter(([, v]) => v.total >= 5).sort((a, b) => {
    const rateA = a[1].wins / a[1].total
    const rateB = b[1].wins / b[1].total
    return rateB - rateA
  })
  if (stratPairs.length >= 2) {
    const top = stratPairs[0]
    const bottom = stratPairs[stratPairs.length - 1]
    const topRate = top[1].wins / top[1].total
    const bottomRate = bottom[1].wins / bottom[1].total
    if (bottomRate > 0) {
      const diff = Math.round(((topRate - bottomRate) / bottomRate) * 100)
      if (diff > 0) {
        insights.push({
          type: 'strategy',
          icon: 'zap',
          text: `${formatStrategyName(top[0])} strategy outperforms ${formatStrategyName(bottom[0])} by ${diff}%.`,
          impact: 'medium',
        })
      }
    }
  }

  // 4. Watchlist conversion
  const watchlistTrades = trades.filter(t => t.status === TRADE_STATUS.WATCHLIST)
  const highScoreWatchlist = watchlistTrades.filter(t => t.matchConfidence >= 70)
  if (watchlistTrades.length >= 5) {
    const revisitPct = Math.round((highScoreWatchlist.length / watchlistTrades.length) * 100)
    insights.push({
      type: 'watchlist',
      icon: 'eye',
      text: `${revisitPct}% of watchlisted trades have confidence above 70% — consider revisiting these for higher conversion.`,
      impact: 'medium',
    })
  }

  // 5. Decline pattern
  const declined = trades.filter(t => t.status === TRADE_STATUS.DECLINED)
  const declinedHighGrowth = declined.filter(t => t.intentScore >= 70)
  if (declined.length >= 5 && declinedHighGrowth.length > 0) {
    const pct = Math.round((declinedHighGrowth.length / declined.length) * 100)
    if (pct >= 15) {
      insights.push({
        type: 'warning',
        icon: 'alert',
        text: `You decline high-growth buyers ${pct}% of the time — some may be worth reconsidering.`,
        impact: 'medium',
      })
    }
  }

  // 6. Revenue trend
  const now = new Date()
  const thisMonth = trades.filter(t => {
    const d = new Date(t.date)
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear() && t.outcome === DEAL_OUTCOME.WON
  })
  const lastMonth = trades.filter(t => {
    const d = new Date(t.date)
    const lm = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    return d.getMonth() === lm.getMonth() && d.getFullYear() === lm.getFullYear() && t.outcome === DEAL_OUTCOME.WON
  })
  const thisRev = thisMonth.reduce((s, t) => s + (t.dealValue || 0), 0)
  const lastRev = lastMonth.reduce((s, t) => s + (t.dealValue || 0), 0)
  if (lastRev > 0) {
    const change = Math.round(((thisRev - lastRev) / lastRev) * 100)
    insights.push({
      type: change >= 0 ? 'positive' : 'warning',
      icon: 'trending',
      text: change >= 0
        ? `Revenue is up ${change}% compared to last month. Keep the momentum!`
        : `Revenue has dipped ${Math.abs(change)}% vs last month. Review your strategy mix.`,
      impact: Math.abs(change) > 20 ? 'high' : 'low',
    })
  }

  // 7. Average deal size insight
  const wonTrades = trades.filter(t => t.outcome === DEAL_OUTCOME.WON && t.dealValue > 0)
  if (wonTrades.length >= 5) {
    const avgDeal = Math.round(wonTrades.reduce((s, t) => s + t.dealValue, 0) / wonTrades.length)
    const topQuarter = wonTrades.sort((a, b) => b.dealValue - a.dealValue).slice(0, Math.ceil(wonTrades.length * 0.25))
    const topAvgConf = Math.round(topQuarter.reduce((s, t) => s + t.matchConfidence, 0) / topQuarter.length)
    insights.push({
      type: 'info',
      icon: 'dollar',
      text: `Your top 25% deals by value have an average confidence of ${topAvgConf}% and avg deal size of $${(avgDeal).toLocaleString()}.`,
      impact: 'low',
    })
  }

  return insights.slice(0, 8)
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const formatStrategyName = (s) => s.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')

export const formatCurrency = (value) => {
  if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`
  if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`
  return `$${value}`
}

export const formatDate = (dateStr) => {
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
]

export const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
