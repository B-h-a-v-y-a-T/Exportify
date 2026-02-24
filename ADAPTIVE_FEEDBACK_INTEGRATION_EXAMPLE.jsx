/**
 * ADAPTIVE FEEDBACK INTEGRATION EXAMPLE
 * 
 * This file demonstrates how to integrate the adaptive feedback loop
 * into EnhancedMatchEngine.jsx and MobileMatchEngine.jsx
 * 
 * Key Changes Required:
 * 1. Import adaptive feedback service
 * 2. Initialize session with adaptive weights on mount
 * 3. Send feedback on each swipe
 * 4. Update UI with re-ranked buyers in real-time
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  initializeAdaptiveSession, 
  processSwipeAndRerank, 
  extractComponentScores,
  getFeedbackAnalytics
} from '../services/adaptiveFeedbackService';
import scoringApiService from '../services/scoringApiService';

function EnhancedMatchEngineWithAdaptiveFeedback() {
  const [buyers, setBuyers] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [adaptiveEnabled, setAdaptiveEnabled] = useState(false);
  const [preferenceWeights, setPreferenceWeights] = useState(null);
  const [interactionCount, setInteractionCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  // ──────────────────────────────────────────────────────────────────────
  // STEP 1: Initialize Session with Adaptive Weights
  // ──────────────────────────────────────────────────────────────────────
  useEffect(() => {
    const loadBuyersWithAdaptiveWeights = async () => {
      try {
        setIsLoading(true);
        
        // Fetch buyers from scoring API
        const rawBuyers = await scoringApiService.getBuyers({ 
          sort: 'Final_Score',
          limit: 100 
        });

        // Apply adaptive weights (loads exporter preferences from backend)
        const session = await initializeAdaptiveSession(rawBuyers);

        if (session.adaptive_enabled) {
          console.log('✅ Adaptive feedback enabled');
          console.log('Current weights:', session.weights);
          console.log('Interaction count:', session.preferences.interaction_count);
          
          setBuyers(session.buyers);  // Pre-ranked with personalized weights
          setAdaptiveEnabled(true);
          setPreferenceWeights(session.weights);
          setInteractionCount(session.preferences.interaction_count);
        } else {
          console.log('ℹ️ Adaptive feedback disabled (no preferences found or not authenticated)');
          setBuyers(rawBuyers);
          setAdaptiveEnabled(false);
        }
      } catch (error) {
        console.error('Error loading buyers:', error);
        // Fallback to standard loading
        const rawBuyers = await scoringApiService.getBuyers();
        setBuyers(rawBuyers);
      } finally {
        setIsLoading(false);
      }
    };

    loadBuyersWithAdaptiveWeights();
  }, []);

  // ──────────────────────────────────────────────────────────────────────
  // STEP 2: Process Swipe with Adaptive Feedback
  // ──────────────────────────────────────────────────────────────────────
  const handleSwipe = async (direction) => {
    const currentBuyer = buyers[currentIndex];
    
    // Map swipe direction to decision
    const decision = direction === 'right' ? 'accept' : 
                    direction === 'left' ? 'reject' : 
                    direction === 'up' ? 'skip' : 'skip';

    if (!adaptiveEnabled) {
      // If adaptive feedback is disabled, just move to next buyer
      setCurrentIndex(currentIndex + 1);
      return;
    }

    try {
      // Prepare feedback data
      const swipeData = {
        buyer_id: currentBuyer.buyer_id || currentBuyer.Buyer_ID || `B${currentIndex}`,
        decision: decision,
        buyer_data: currentBuyer,
        component_scores: extractComponentScores(currentBuyer),
        final_score: currentBuyer.match_score || currentBuyer.Final_Score || 0.5,
        rank_position: currentIndex + 1
      };

      // Get remaining buyers (all buyers after current)
      const remainingBuyers = buyers.slice(currentIndex + 1);

      // Send feedback and get re-ranked list
      const reRankedBuyers = await processSwipeAndRerank(swipeData, remainingBuyers);

      // Update state with re-ranked buyers
      if (reRankedBuyers && reRankedBuyers.length > 0) {
        // Keep already-seen buyers + re-ranked remaining
        const updatedBuyers = [
          ...buyers.slice(0, currentIndex + 1),  // Already seen/swiped
          ...reRankedBuyers                      // Re-ranked remaining
        ];
        
        setBuyers(updatedBuyers);
        setInteractionCount(prev => prev + 1);

        console.log(`🔄 Buyers re-ranked after ${decision}. Next buyer may have changed.`);
      } else {
        console.warn('No re-ranked buyers received, using original order');
      }

      // Move to next buyer
      setCurrentIndex(currentIndex + 1);

    } catch (error) {
      console.error('Error processing swipe feedback:', error);
      // Fallback: just move to next buyer
      setCurrentIndex(currentIndex + 1);
    }
  };

  // ──────────────────────────────────────────────────────────────────────
  // STEP 3: Display Adaptive Feedback Status (Optional)
  // ──────────────────────────────────────────────────────────────────────
  const AdaptiveFeedbackIndicator = () => {
    if (!adaptiveEnabled) return null;

    return (
      <div className="fixed top-4 right-4 bg-blue-600 text-white px-4 py-2 rounded-lg shadow-lg text-sm">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
          <span>Adaptive Learning Active</span>
        </div>
        <div className="text-xs opacity-80 mt-1">
          {interactionCount} swipes processed
        </div>
      </div>
    );
  };

  // ──────────────────────────────────────────────────────────────────────
  // Render
  // ──────────────────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-xl">Loading buyers with personalized ranking...</div>
      </div>
    );
  }

  if (currentIndex >= buyers.length) {
    return (
      <div className="flex flex-col items-center justify-center h-screen">
        <h2 className="text-3xl font-bold mb-4">All Buyers Reviewed!</h2>
        <p className="text-gray-600 mb-4">
          {adaptiveEnabled && `Your preferences have been learned from ${interactionCount} swipes.`}
        </p>
        <button 
          onClick={() => setCurrentIndex(0)}
          className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          Review Again
        </button>
      </div>
    );
  }

  const currentBuyer = buyers[currentIndex];

  return (
    <div className="relative w-full h-screen overflow-hidden bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Adaptive Feedback Indicator */}
      <AdaptiveFeedbackIndicator />

      {/* Buyer Card */}
      <div className="flex items-center justify-center h-full">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentIndex}
            initial={{ scale: 0.8, opacity: 0, rotateZ: -10 }}
            animate={{ scale: 1, opacity: 1, rotateZ: 0 }}
            exit={{ scale: 0.8, opacity: 0, rotateZ: 10 }}
            transition={{ duration: 0.3 }}
            className="w-96 h-[600px] bg-white rounded-2xl shadow-2xl p-8"
          >
            {/* Buyer Info */}
            <div className="text-center mb-6">
              <h2 className="text-2xl font-bold mb-2">
                {currentBuyer.Buyer_Name || 'Buyer'}
              </h2>
              <p className="text-gray-600">
                {currentBuyer.Company || 'Company'}
              </p>
              <p className="text-sm text-gray-500">
                {currentBuyer.Country} • {currentBuyer.Industry}
              </p>
            </div>

            {/* Match Score */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Match Score</span>
                <span className="text-2xl font-bold text-blue-600">
                  {Math.round((currentBuyer.match_score || currentBuyer.Final_Score || 0) * 100)}%
                </span>
              </div>
              {currentBuyer._adaptive_weights_applied && (
                <div className="text-xs text-green-600 flex items-center gap-1">
                  <span>✓</span>
                  <span>Personalized for you</span>
                </div>
              )}
            </div>

            {/* Component Scores */}
            <div className="space-y-3 mb-8">
              {Object.entries(extractComponentScores(currentBuyer)).map(([key, value]) => (
                <div key={key}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="capitalize">{key.replace('_', ' ')}</span>
                    <span>{Math.round(value * 100)}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-blue-600 h-2 rounded-full" 
                      style={{ width: `${value * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Swipe Actions */}
            <div className="flex justify-around">
              <button
                onClick={() => handleSwipe('left')}
                className="w-16 h-16 bg-red-500 text-white rounded-full hover:bg-red-600 shadow-lg"
              >
                ✕
              </button>
              <button
                onClick={() => handleSwipe('up')}
                className="w-16 h-16 bg-yellow-500 text-white rounded-full hover:bg-yellow-600 shadow-lg"
              >
                ↑
              </button>
              <button
                onClick={() => handleSwipe('right')}
                className="w-16 h-16 bg-green-500 text-white rounded-full hover:bg-green-600 shadow-lg"
              >
                ✓
              </button>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Progress Indicator */}
      <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-white px-6 py-3 rounded-full shadow-lg">
        <span className="text-sm font-medium">
          {currentIndex + 1} / {buyers.length}
        </span>
      </div>
    </div>
  );
}

export default EnhancedMatchEngineWithAdaptiveFeedback;


// ──────────────────────────────────────────────────────────────────────────
// ANALYTICS DASHBOARD EXAMPLE
// ──────────────────────────────────────────────────────────────────────────

function AdaptiveFeedbackAnalyticsDashboard() {
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    const loadAnalytics = async () => {
      const data = await getFeedbackAnalytics();
      setAnalytics(data);
    };
    loadAnalytics();
  }, []);

  if (!analytics) return <div>Loading analytics...</div>;

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold mb-8">Adaptive Learning Analytics</h1>

      {/* Key Metrics */}
      <div className="grid grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="text-sm text-gray-600 mb-2">Total Swipes</div>
          <div className="text-3xl font-bold">{analytics.total_interactions}</div>
        </div>
        <div className="bg-green-50 p-6 rounded-lg shadow">
          <div className="text-sm text-gray-600 mb-2">Accepts</div>
          <div className="text-3xl font-bold text-green-600">{analytics.accepts}</div>
        </div>
        <div className="bg-red-50 p-6 rounded-lg shadow">
          <div className="text-sm text-gray-600 mb-2">Rejects</div>
          <div className="text-3xl font-bold text-red-600">{analytics.rejects}</div>
        </div>
        <div className="bg-blue-50 p-6 rounded-lg shadow">
          <div className="text-sm text-gray-600 mb-2">Acceptance Rate</div>
          <div className="text-3xl font-bold text-blue-600">
            {Math.round(analytics.acceptance_rate * 100)}%
          </div>
        </div>
      </div>

      {/* Current Weights */}
      <div className="bg-white p-6 rounded-lg shadow mb-8">
        <h2 className="text-xl font-bold mb-4">Current Weight Preferences</h2>
        <div className="space-y-4">
          {Object.entries(analytics.current_weights).map(([key, value]) => (
            <div key={key}>
              <div className="flex justify-between text-sm mb-1">
                <span className="capitalize">{key.replace('_', ' ')}</span>
                <span className="font-medium">{(value * 100).toFixed(1)}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div 
                  className="bg-blue-600 h-3 rounded-full transition-all" 
                  style={{ width: `${value * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Weight Evolution Chart (simplified) */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-xl font-bold mb-4">Learning Progress</h2>
        <p className="text-gray-600">
          Your preferences have evolved over {analytics.total_interactions} swipes.
          The system has learned your priorities and is now showing buyers ranked
          according to your demonstrated preferences.
        </p>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────
// USAGE NOTES
// ──────────────────────────────────────────────────────────────────────────

/**
 * INTEGRATION CHECKLIST:
 * 
 * 1. ✅ Import adaptiveFeedbackService
 * 2. ✅ Call initializeAdaptiveSession() on mount
 * 3. ✅ Extract component scores from buyer using extractComponentScores()
 * 4. ✅ Call processSwipeAndRerank() after each swipe
 * 5. ✅ Update buyers state with re-ranked list
 * 6. ✅ Display adaptive status indicator (optional)
 * 7. ✅ Handle fallback when adaptive is disabled
 * 
 * TESTING:
 * 
 * 1. Login as a user
 * 2. Open match engine
 * 3. Swipe on several buyers
 * 4. Refresh page → should see personalized ranking
 * 5. Check console for "Adaptive feedback enabled" message
 * 6. Verify buyers re-rank in real-time after each swipe
 * 
 * TROUBLESHOOTING:
 * 
 * - If weights don't update: Check auth token in localStorage
 * - If buyers don't re-rank: Verify match_components field exists
 * - If API fails: Check backend server is running on port 8000
 */
