import React, { useState, useEffect } from 'react'
import Sidebar from './components/layout/Sidebar'
import TopNav from './components/layout/TopNav'
import OverviewDashboard from './components/pages/OverviewDashboard'
import MatchEngine from './components/pages/MatchEngine'
import EnhancedMatchEngine from './components/pages/EnhancedMatchEngine'
import MobileMatchEngine from './components/pages/MobileMatchEngine'
import TradeSignals from './components/pages/TradeSignals'
import ScoringIntelligence from './components/pages/ScoringIntelligence'
import OutreachStudio from './components/pages/OutreachStudio'
import Analytics from './components/pages/Analytics'
import TradeTracker from './components/pages/TradeTracker'
import TradeRouteMap from './components/pages/TradeRouteMap'
import Settings from './components/pages/Settings'
import CommandPalette from './components/CommandPalette'
import ChatBot from './components/ChatBot'
import AuthPage from './components/pages/AuthPage'
import { AuthProvider, useAuth } from './contexts/AuthContext'

function AppContent() {
  const { user, loading } = useAuth()
  const [currentPage, setCurrentPage] = useState('overview')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false)
  const [theme, setTheme] = useState('light')
  const [dataset, setDataset] = useState(null) // Store uploaded dataset

  const handleDatasetLoaded = (uploadResult) => {
    // uploadResult can be either:
    // - { success: true, count: N, stats: {...} } from backend scoring
    // - just the buyers array for backwards compatibility
    
    if (uploadResult && uploadResult.success) {
      // New format from backend scoring
      console.log(`✓ Dataset uploaded and scored: ${uploadResult.count} buyers`)
      console.log(`Score range: ${uploadResult.stats.min} - ${uploadResult.stats.max}`)
      // Trigger refresh by updating dataset (set to timestamp to force reload)
      setDataset({ updated: Date.now(), ...uploadResult })
    } else if (Array.isArray(uploadResult)) {
      // Legacy format - array of buyers
      setDataset(uploadResult)
      console.log(`Dataset loaded: ${uploadResult.length} buyers`)
    }
  }

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setCommandPaletteOpen(true)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }, [theme])

  const renderPage = () => {
    switch (currentPage) {
      case 'overview':
        return <OverviewDashboard dataset={dataset} />
      case 'match-engine':
        return <MatchEngine dataset={dataset} />
      case 'enhanced-match':
        return <EnhancedMatchEngine dataset={dataset} />
      case 'mobile-match':
        return <MobileMatchEngine dataset={dataset} />
      case 'trade-signals':
        return <TradeSignals />
      case 'scoring':
        return <ScoringIntelligence />
      case 'outreach':
        return <OutreachStudio />
      case 'analytics':
        return <Analytics dataset={dataset} />
      case 'trade-tracker':
        return <TradeTracker dataset={dataset} />
      case 'trade-routes':
        return <TradeRouteMap dataset={dataset} />
      case 'settings':
        return <Settings onDatasetLoaded={handleDatasetLoaded} />
      default:
        return <OverviewDashboard dataset={dataset} />
    }
  }

  // Show loading spinner while auth state resolves
  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-gray-50 dark:bg-charcoal-950">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-gray-500 dark:text-gray-400 font-medium animate-pulse">Initializing Exportify...</p>
        </div>
      </div>
    )
  }

  // Show auth page if not logged in
  if (!user) {
    return <AuthPage />
  }

  return (
    <div className="h-screen flex overflow-hidden bg-gray-50 dark:bg-charcoal-950">
      <Sidebar 
        collapsed={sidebarCollapsed} 
        setCollapsed={setSidebarCollapsed}
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
      />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <TopNav 
          theme={theme}
          setTheme={setTheme}
          onCommandPaletteOpen={() => setCommandPaletteOpen(true)}
        />
        
        <main className="flex-1 overflow-y-auto bg-gradient-to-br from-gray-50 via-blue-50/30 to-gray-50 dark:from-charcoal-950 dark:via-navy-950 dark:to-charcoal-950 p-6">
          {renderPage()}
        </main>
      </div>

      <CommandPalette 
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        setCurrentPage={setCurrentPage}
      />

      <ChatBot />
    </div>
  )
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}

export default App
