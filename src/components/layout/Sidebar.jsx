import React from 'react'
import { motion } from 'framer-motion'
import { 
  LayoutDashboard, 
  Zap, 
  TrendingUp, 
  Target, 
  MessageSquare, 
  BarChart3, 
  Settings,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Smartphone,
  Keyboard,
  CalendarDays,
  Globe2
} from 'lucide-react'

const Sidebar = ({ collapsed, setCollapsed, currentPage, setCurrentPage }) => {
  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'match-engine', label: 'Match Engine', icon: Zap },
    { id: 'enhanced-match', label: 'Desktop Match', icon: Keyboard },
    { id: 'mobile-match', label: 'Mobile Match', icon: Smartphone },
    { id: 'trade-signals', label: 'Trade Signals', icon: TrendingUp },
    { id: 'scoring', label: 'Scoring Intelligence', icon: Target },
    { id: 'outreach', label: 'Outreach Studio', icon: MessageSquare },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'trade-tracker', label: 'TradeTracker', icon: CalendarDays },
    { id: 'trade-routes', label: 'Trade Routes', icon: Globe2 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ]

  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 80 : 280 }}
      transition={{ duration: 0.3, ease: 'easeInOut' }}
      className="relative glass border-r border-gray-200 dark:border-white/10 flex flex-col"
    >
      {/* Logo Section */}
      <div className="h-16 flex items-center justify-between px-6 border-b border-gray-200 dark:border-white/10">
        {!collapsed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex items-center gap-2"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-bold text-lg text-gradient">Exportify</div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">All Your Exports, One Swipe Away.</div>
            </div>
          </motion.div>
        )}
        {collapsed && (
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center mx-auto">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-6 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = currentPage === item.id

          return (
            <motion.button
              key={item.id}
              onClick={() => setCurrentPage(item.id)}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className={`
                w-full flex items-center gap-3 px-4 py-3 rounded-xl
                transition-all duration-300
                ${isActive 
                  ? 'bg-gradient-to-r from-cyan-500/20 to-blue-500/20 border border-cyan-500/30 text-cyan-600 dark:text-cyan-400' 
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/5'
                }
              `}
            >
              <Icon className={`${collapsed ? 'mx-auto' : ''} w-5 h-5 shrink-0`} />
              {!collapsed && (
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="text-sm font-medium"
                >
                  {item.label}
                </motion.span>
              )}
            </motion.button>
          )
        })}
      </nav>

      {/* Toggle Button */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-20 w-6 h-6 rounded-full glass border border-gray-300 dark:border-white/20 flex items-center justify-center hover:bg-gray-100 dark:hover:bg-white/10 transition-all duration-300"
      >
        {collapsed ? (
          <ChevronRight className="w-3 h-3" />
        ) : (
          <ChevronLeft className="w-3 h-3" />
        )}
      </button>
    </motion.aside>
  )
}

export default Sidebar
