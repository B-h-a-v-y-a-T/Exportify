import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { MessageSquare, Send, Mail, Linkedin, Calendar, TrendingUp, Clock, CheckCircle } from 'lucide-react'

const OutreachStudio = () => {
  const [selectedTemplate, setSelectedTemplate] = useState('product-intro')

  const templates = [
    {
      id: 'product-intro',
      name: 'Product Introduction',
      channel: 'email',
      useCase: 'First contact with new match',
      engagement: '34%',
      subject: 'Premium {Product Category} from {Your Company}',
      preview: 'Introduce your products professionally with key differentiators...'
    },
    {
      id: 'follow-up',
      name: 'Follow-up Sequence',
      channel: 'email',
      useCase: 'No response after 7 days',
      engagement: '28%',
      subject: 'Following up: {Product Category} partnership',
      preview: 'Gentle reminder with additional value proposition...'
    },
    {
      id: 'linkedin-connect',
      name: 'LinkedIn Connection',
      channel: 'linkedin',
      useCase: 'Social outreach',
      engagement: '42%',
      subject: 'Connection Request',
      preview: 'Professional connection request with mutual value highlight...'
    },
    {
      id: 'meeting-request',
      name: 'Meeting Request',
      channel: 'email',
      useCase: 'Engaged prospect',
      engagement: '56%',
      subject: 'Quick call to discuss {Product Category}',
      preview: 'Request 15-minute discovery call with specific value points...'
    }
  ]

  const outreachStats = [
    { label: 'Sent This Month', value: '1,247', trend: '+18%', icon: Send },
    { label: 'Avg Open Rate', value: '41.2%', trend: '+5.3%', icon: Mail },
    { label: 'Response Rate', value: '23.8%', trend: '+3.1%', icon: MessageSquare },
    { label: 'Meetings Booked', value: '89', trend: '+12', icon: Calendar }
  ]

  const recentCampaigns = [
    {
      name: 'Q1 Electronics Push',
      status: 'active',
      sent: 342,
      opened: 156,
      responded: 42,
      channel: 'Email'
    },
    {
      name: 'APAC Textile Outreach',
      status: 'active',
      sent: 218,
      opened: 98,
      responded: 31,
      channel: 'LinkedIn'
    },
    {
      name: 'European Food Products',
      status: 'completed',
      sent: 156,
      opened: 71,
      responded: 18,
      channel: 'Email'
    }
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Outreach Studio</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">AI-powered outreach campaigns and templates</p>
        </div>
        <button className="px-6 py-3 bg-gradient-to-r from-cyan-500 to-blue-600 text-white rounded-xl font-semibold hover:shadow-lg hover:shadow-cyan-500/50 transition-all duration-300">
          + New Campaign
        </button>
      </motion.div>

      {/* Outreach Stats */}
      <div className="grid grid-cols-4 gap-6">
        {outreachStats.map((stat, idx) => {
          const Icon = stat.icon
          return (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              className="glass rounded-2xl p-6 border border-gray-200 dark:border-white/10"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-500/20 flex items-center justify-center">
                  <Icon className="w-6 h-6 text-cyan-400" />
                </div>
                <span className={`text-sm font-semibold ${
                  stat.trend.startsWith('+') ? 'text-green-500' : 'text-cyan-400'
                }`}>
                  {stat.trend}
                </span>
              </div>
              <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">{stat.value}</div>
              <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">{stat.label}</div>
            </motion.div>
          )
        })}
      </div>

      {/* Templates Section */}
      <div className="glass rounded-2xl p-6 border border-gray-200 dark:border-white/10">
        <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-4">Outreach Templates</h2>
        <div className="grid grid-cols-2 gap-4">
          {templates.map((template) => (
            <motion.button
              key={template.id}
              onClick={() => setSelectedTemplate(template.id)}
              whileHover={{ scale: 1.02 }}
              className={`p-4 rounded-xl border-2 transition-all duration-300 text-left ${
                selectedTemplate === template.id
                  ? 'border-cyan-500 bg-cyan-500/10'
                  : 'border-gray-200 dark:border-white/10 hover:border-cyan-500/50'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-gray-900 dark:text-gray-100">{template.name}</h3>
                <div className={`px-2 py-1 rounded-lg text-xs font-semibold ${
                  template.channel === 'email' 
                    ? 'bg-blue-500/20 text-blue-400' 
                    : 'bg-purple-500/20 text-purple-400'
                }`}>
                  {template.channel === 'email' ? <Mail className="w-3 h-3" /> : <Linkedin className="w-3 h-3" />}
                </div>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">{template.useCase}</p>
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-500 dark:text-gray-500">Engagement Rate</span>
                <span className="text-sm font-bold text-cyan-600 dark:text-cyan-400">{template.engagement}</span>
              </div>
            </motion.button>
          ))}
        </div>

        {/* Template Preview */}
        {selectedTemplate && (
          <motion.div
            key={selectedTemplate}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-6 glass rounded-xl p-6 border border-cyan-500/30 bg-gradient-to-r from-cyan-500/5 to-blue-500/5"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">Template Preview</h3>
              <button className="px-4 py-2 bg-cyan-500 text-white rounded-lg text-sm font-semibold hover:bg-cyan-600 transition-colors">
                Use Template
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-gray-600 dark:text-gray-400">Subject Line</label>
                <div className="text-sm font-medium text-gray-900 dark:text-gray-100 mt-1">
                  {templates.find(t => t.id === selectedTemplate)?.subject}
                </div>
              </div>
              <div>
                <label className="text-xs text-gray-600 dark:text-gray-400">Preview Text</label>
                <div className="text-sm text-gray-800 dark:text-gray-300 mt-1">
                  {templates.find(t => t.id === selectedTemplate)?.preview}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </div>

      {/* Active Campaigns */}
      <div className="glass rounded-2xl p-6 border border-gray-200 dark:border-white/10">
        <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-4">Recent Campaigns</h2>
        <div className="space-y-3">
          {recentCampaigns.map((campaign, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.1 }}
              className="flex items-center justify-between p-4 glass rounded-xl border border-gray-200 dark:border-white/5"
            >
              <div className="flex items-center gap-4">
                <div className={`w-2 h-2 rounded-full ${
                  campaign.status === 'active' ? 'bg-green-500' : 'bg-gray-400'
                }`} />
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-gray-100">{campaign.name}</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{campaign.channel}</p>
                </div>
              </div>
              <div className="flex items-center gap-8">
                <div className="text-center">
                  <div className="text-lg font-bold text-gray-900 dark:text-gray-100">{campaign.sent}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-500">Sent</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold text-blue-500">{campaign.opened}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-500">Opened</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold text-green-500">{campaign.responded}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-500">Responded</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold text-cyan-600 dark:text-cyan-400">
                    {Math.round((campaign.responded / campaign.sent) * 100)}%
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-500">Rate</div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default OutreachStudio
