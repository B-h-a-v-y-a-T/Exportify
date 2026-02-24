import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Search, 
  Bell, 
  User, 
  Moon, 
  Sun,
  Command,
  LogOut,
  ChevronDown
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'

const TopNav = ({ theme, setTheme, onCommandPaletteOpen }) => {
  const [isLive, setIsLive] = useState(true)
  const [notifications, setNotifications] = useState(3)
  const [showProfileMenu, setShowProfileMenu] = useState(false)

  const { user, logout } = useAuth()

  useEffect(() => {
    const interval = setInterval(() => {
      setIsLive(prev => !prev)
    }, 2000)
    return () => clearInterval(interval)
  }, [])

  return (
    <header className="h-16 glass border-b border-gray-200 dark:border-white/10 flex items-center justify-between px-6 z-40">
      {/* Search Bar */}
      <div className="flex-1 max-w-xl">
        <div 
          onClick={onCommandPaletteOpen}
          className="relative group cursor-pointer"
        >
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 dark:text-gray-400" />
          <input
            type="text"
            placeholder="Search or press Cmd+K..."
            readOnly
            className="w-full pl-11 pr-20 py-2.5 glass rounded-xl text-sm text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400
                     focus:outline-none focus:ring-2 focus:ring-cyan-500/50
                     transition-all duration-300 cursor-pointer
                     group-hover:bg-gray-100 dark:group-hover:bg-white/10"
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 text-xs text-gray-400 dark:text-gray-500">
            <Command className="w-3 h-3" />
            <span>K</span>
          </div>
        </div>
      </div>

      {/* Right Section */}
      <div className="flex items-center gap-4">
        {/* Live Indicator */}
        <div className="flex items-center gap-2 px-3 py-1.5 glass rounded-lg">
          <motion.div
            animate={{ scale: isLive ? [1, 1.2, 1] : 1, opacity: isLive ? [0.5, 1, 0.5] : 0.3 }}
            transition={{ duration: 2, repeat: Infinity }}
            className="w-2 h-2 rounded-full bg-green-500"
          />
          <span className="text-xs font-medium text-gray-700 dark:text-gray-300">Live</span>
        </div>

        {/* Theme Toggle */}
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="p-2.5 glass rounded-lg hover:bg-gray-100 dark:hover:bg-white/10 transition-all duration-300"
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-gray-600 dark:text-gray-300" />
          ) : (
            <Moon className="w-4 h-4 text-gray-600 dark:text-gray-300" />
          )}
        </motion.button>

        {/* Notifications */}
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="relative p-2.5 glass rounded-lg hover:bg-gray-100 dark:hover:bg-white/10 transition-all duration-300"
        >
          <Bell className="w-4 h-4 text-gray-600 dark:text-gray-300" />
          {notifications > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-cyan-500 text-white text-xs rounded-full flex items-center justify-center font-medium">
              {notifications}
            </span>
          )}
        </motion.button>

        {/* User Profile */}
        <div className="relative">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            className="flex items-center gap-3 glass rounded-lg px-3 py-2 hover:bg-gray-100 dark:hover:bg-white/10 transition-all duration-300 border border-gray-200 dark:border-white/5"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <User className="w-4 h-4 text-white" />
            </div>
            <div className="text-left hidden lg:block mr-1">
              <div className="text-sm font-semibold text-gray-800 dark:text-gray-200 leading-tight truncate max-w-[120px]">
                {user?.name || 'User'}
              </div>
              <div className="text-[10px] text-gray-500 dark:text-gray-400 font-medium uppercase tracking-wider">
                {user?.email?.split('@')[0] || 'Member'}
              </div>
            </div>
            <ChevronDown className={`w-3.5 h-3.5 text-gray-400 transition-transform duration-300 ${showProfileMenu ? 'rotate-180' : ''}`} />
          </motion.button>

          <AnimatePresence>
            {showProfileMenu && (
              <>
                {/* Backdrop to close menu */}
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowProfileMenu(false)}
                />
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 10 }}
                  className="absolute right-0 mt-3 w-56 glass rounded-2xl shadow-2xl border border-gray-200 dark:border-white/10 p-2 z-50 overflow-hidden"
                >
                  <div className="px-4 py-3 border-b border-gray-100 dark:border-white/5 mb-2">
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-1">Account</p>
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-200 truncate">{user?.email}</p>
                  </div>

                  <button
                    onClick={() => {
                      setShowProfileMenu(false)
                      logout()
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors text-sm font-semibold"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Log Out</span>
                  </button>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  )
}

export default TopNav
