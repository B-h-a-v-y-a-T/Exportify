import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Search, 
  LayoutDashboard, 
  Zap, 
  TrendingUp, 
  Target, 
  MessageSquare, 
  BarChart3,
  ArrowRight,
  Keyboard,
  Smartphone,
  CalendarDays,
  Globe2,
  Settings
} from 'lucide-react'

const CommandPalette = ({ isOpen, onClose, setCurrentPage }) => {
  const [query, setQuery] = useState('')

  const commands = [
    { id: 'overview', label: 'Go to Overview', icon: LayoutDashboard, action: () => setCurrentPage('overview') },
    { id: 'match-engine', label: 'Open Match Engine', icon: Zap, action: () => setCurrentPage('match-engine') },
    { id: 'enhanced-match', label: 'Desktop Match', icon: Keyboard, action: () => setCurrentPage('enhanced-match') },
    { id: 'mobile-match', label: 'Mobile Match', icon: Smartphone, action: () => setCurrentPage('mobile-match') },
    { id: 'trade-signals', label: 'View Trade Signals', icon: TrendingUp, action: () => setCurrentPage('trade-signals') },
    { id: 'scoring', label: 'Scoring Intelligence', icon: Target, action: () => setCurrentPage('scoring') },
    { id: 'outreach', label: 'Outreach Studio', icon: MessageSquare, action: () => setCurrentPage('outreach') },
    { id: 'analytics', label: 'Analytics Dashboard', icon: BarChart3, action: () => setCurrentPage('analytics') },
    { id: 'trade-tracker', label: 'TradeTracker', icon: CalendarDays, action: () => setCurrentPage('trade-tracker') },
    { id: 'trade-routes', label: 'Trade Routes', icon: Globe2, action: () => setCurrentPage('trade-routes') },
    { id: 'settings', label: 'Settings', icon: Settings, action: () => setCurrentPage('settings') },
  ]

  const filteredCommands = commands.filter(cmd =>
    cmd.label.toLowerCase().includes(query.toLowerCase())
  )

  useEffect(() => {
    if (!isOpen) setQuery('')
  }, [isOpen])

  const handleSelect = (command) => {
    command.action()
    onClose()
  }

  if (!isOpen) return null

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-start justify-center pt-32">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        />

        {/* Command Palette */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: -20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: -20 }}
          className="relative w-full max-w-2xl glass rounded-2xl shadow-2xl border border-gray-300 dark:border-white/20 overflow-hidden"
        >
          {/* Search Input */}
          <div className="flex items-center gap-3 px-6 py-4 border-b border-gray-200 dark:border-white/10">
            <Search className="w-5 h-5 text-gray-500 dark:text-gray-400" />
            <input
              type="text"
              placeholder="Search commands..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoFocus
              className="flex-1 bg-transparent text-gray-900 dark:text-gray-100 placeholder-gray-500 focus:outline-none"
            />
          </div>

          {/* Commands List */}
          <div className="max-h-96 overflow-y-auto p-2">
            {filteredCommands.map((command, index) => {
              const Icon = command.icon
              return (
                <motion.button
                  key={command.id}
                  onClick={() => handleSelect(command)}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  whileHover={{ scale: 1.01 }}
                  className="w-full flex items-center justify-between px-4 py-3 rounded-lg
                           hover:bg-gray-100 dark:hover:bg-white/10 transition-all duration-200 group"
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-5 h-5 text-cyan-400" />
                    <span className="text-gray-800 dark:text-gray-200">{command.label}</span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-gray-400 dark:text-gray-500 group-hover:text-cyan-400 transition-colors" />
                </motion.button>
              )
            })}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}

export default CommandPalette
