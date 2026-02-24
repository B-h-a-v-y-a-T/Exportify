import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Mail, Linkedin, Calendar, Send, Sparkles, TrendingUp } from 'lucide-react'

const OutreachModal = ({ isOpen, onClose, match }) => {
  const [selectedChannel, setSelectedChannel] = useState('email')

  if (!match) return null

  const emailDraft = `Subject: Strategic Partnership Opportunity - ${match.exporter.products}

Dear ${match.buyer.name} Team,

I hope this email finds you well. I'm reaching out regarding a strategic opportunity that aligns with your current requirements for ${match.buyer.seeking}.

Our analysis indicates a ${match.matchScore}% compatibility between your procurement needs and ${match.exporter.name}'s capabilities.

Key highlights:
• Product match: ${match.exporter.products}
• Capacity: ${match.exporter.capacity}
• Certifications: ${match.exporter.certifications.join(', ')}
• Geographic advantage: ${match.exporter.location}

We believe this could be a mutually beneficial partnership based on your requirements and their proven capabilities.

Would you be interested in a brief call to explore this opportunity?

Best regards,
Your Trade Intelligence Platform`

  const linkedinDraft = `Hi ${match.buyer.name} team,

Noticed you're actively sourcing ${match.buyer.seeking}. We've identified a ${match.matchScore}% match with ${match.exporter.name} - a certified supplier in ${match.exporter.location}.

Perfect alignment with your needs. Open to a quick chat?`

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative w-full max-w-4xl glass rounded-2xl border border-gray-300 dark:border-white/20 shadow-2xl max-h-[90vh] overflow-hidden flex flex-col"
          >
            {/* Header */}
            <div className="glass border-b border-gray-200 dark:border-white/10 p-6 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-500/20 to-blue-500/20 flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-cyan-400" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Outreach Studio</h2>
                  <p className="text-sm text-gray-600 dark:text-gray-400">AI-powered communication drafts</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 glass rounded-lg hover:bg-gray-100 dark:hover:bg-white/10 transition-all"
              >
                <X className="w-5 h-5 text-gray-600 dark:text-gray-400" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left: Match Summary */}
                <div className="space-y-4">
                  <div className="glass rounded-xl p-4 border border-gray-200 dark:border-white/10">
                    <div className="text-center mb-4">
                      <div className="text-4xl font-bold text-gradient mb-1">{match.matchScore}%</div>
                      <div className="text-xs text-gray-600 dark:text-gray-400">Match Score</div>
                    </div>
                    <div className="space-y-3 text-sm">
                      <div>
                        <div className="text-gray-600 dark:text-gray-400 text-xs mb-1">Exporter</div>
                        <div className="text-gray-900 dark:text-gray-200 font-medium">{match.exporter.name}</div>
                      </div>
                      <div>
                        <div className="text-gray-600 dark:text-gray-400 text-xs mb-1">Buyer</div>
                        <div className="text-gray-900 dark:text-gray-200 font-medium">{match.buyer.name}</div>
                      </div>
                    </div>
                  </div>

                  <div className="glass rounded-xl p-4 border border-green-500/30 bg-gradient-to-r from-green-500/10 to-emerald-500/10">
                    <div className="flex items-center gap-2 text-green-400 mb-2">
                      <TrendingUp className="w-4 h-4" />
                      <span className="text-sm font-medium">Optimal Timing</span>
                    </div>
                    <p className="text-xs text-gray-400">
                      Buyer activity detected in last 48 hours. High engagement probability.
                    </p>
                    <div className="mt-3 p-2 bg-white/5 dark:bg-white/5 rounded-lg">
                      <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">Confidence Score</div>
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 bg-gray-200 dark:bg-white/10 rounded-full overflow-hidden">
                          <div className="h-full bg-gradient-to-r from-green-500 to-emerald-500" style={{ width: '87%' }} />
                        </div>
                        <span className="text-green-400 font-bold text-sm">87%</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right: Communication Drafts */}
                <div className="lg:col-span-2 space-y-4">
                  {/* Channel Selection */}
                  <div className="flex gap-3">
                    <button
                      onClick={() => setSelectedChannel('email')}
                      className={`flex-1 p-3 rounded-xl border transition-all ${
                        selectedChannel === 'email'
                          ? 'glass border-cyan-500/50 bg-cyan-500/10'
                          : 'glass border-gray-200 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20'
                      }`}
                    >
                      <Mail className={`w-5 h-5 mx-auto mb-1 ${selectedChannel === 'email' ? 'text-cyan-400' : 'text-gray-400'}`} />
                      <div className={`text-sm font-medium ${selectedChannel === 'email' ? 'text-cyan-400' : 'text-gray-400'}`}>
                        Email
                      </div>
                    </button>
                    <button
                      onClick={() => setSelectedChannel('linkedin')}
                      className={`flex-1 p-3 rounded-xl border transition-all ${
                        selectedChannel === 'linkedin'
                          ? 'glass border-blue-500/50 bg-blue-500/10'
                          : 'glass border-gray-200 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20'
                      }`}
                    >
                      <Linkedin className={`w-5 h-5 mx-auto mb-1 ${selectedChannel === 'linkedin' ? 'text-blue-400' : 'text-gray-400'}`} />
                      <div className={`text-sm font-medium ${selectedChannel === 'linkedin' ? 'text-blue-400' : 'text-gray-400'}`}>
                        LinkedIn
                      </div>
                    </button>
                  </div>

                  {/* Draft Content */}
                  <div className="glass rounded-xl border border-gray-200 dark:border-white/10 overflow-hidden">
                    <div className="bg-white/5 dark:bg-white/5 px-4 py-2 border-b border-gray-200 dark:border-white/10 flex items-center justify-between">
                      <span className="text-sm text-gray-600 dark:text-gray-400">AI-Generated Draft</span>
                      <div className="flex items-center gap-1 text-cyan-400">
                        <Sparkles className="w-3 h-3" />
                        <span className="text-xs">AI Optimized</span>
                      </div>
                    </div>
                    <div className="p-4">
                      <textarea
                        value={selectedChannel === 'email' ? emailDraft : linkedinDraft}
                        readOnly
                        className="w-full bg-transparent text-gray-800 dark:text-gray-300 text-sm leading-relaxed resize-none focus:outline-none"
                        rows={selectedChannel === 'email' ? 16 : 8}
                      />
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-3">
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="flex-1 flex items-center justify-center gap-2 p-3 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-xl text-white font-medium hover:shadow-lg hover:shadow-cyan-500/50 transition-all"
                    >
                      <Send className="w-4 h-4" />
                      Send via API
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="flex-1 flex items-center justify-center gap-2 p-3 glass border border-gray-300 dark:border-white/20 rounded-xl text-gray-800 dark:text-gray-300 font-medium hover:bg-gray-100 dark:hover:bg-white/10 transition-all"
                    >
                      <Calendar className="w-4 h-4" />
                      Schedule Call
                    </motion.button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

export default OutreachModal
