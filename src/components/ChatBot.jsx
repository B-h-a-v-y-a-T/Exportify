import React, { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
    MessageCircle,
    X,
    Send,
    Bot,
    User,
    Sparkles,
    Minimize2,
    Maximize2
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'

const API_URL = 'http://localhost:8000'

function ChatBot() {
    const { token } = useAuth()
    const [isOpen, setIsOpen] = useState(false)
    const [isExpanded, setIsExpanded] = useState(false)
    const [messages, setMessages] = useState([
        {
            id: 1,
            type: 'bot',
            text: "👋 Hello! I'm your **Exportify AI** assistant. How can I help you with global trade matchmaking today?",
            timestamp: new Date(),
        }
    ])
    const [inputValue, setInputValue] = useState('')
    const [isTyping, setIsTyping] = useState(false)
    const [sessionId, setSessionId] = useState(null)
    const messagesEndRef = useRef(null)
    const inputRef = useRef(null)

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }

    useEffect(() => {
        scrollToBottom()
    }, [messages, isTyping])

    useEffect(() => {
        if (isOpen && inputRef.current) {
            inputRef.current.focus()
        }
    }, [isOpen])

    // Create a session when the chatbot is first opened
    useEffect(() => {
        if (isOpen && !sessionId) {
            fetch(`${API_URL}/session`, { method: 'POST' })
                .then(res => res.json())
                .then(data => setSessionId(data.session_id))
                .catch(err => console.error('Failed to create session:', err))
        }
    }, [isOpen, sessionId])

    const handleSend = async () => {
        if (!inputValue.trim()) return

        const userMessage = {
            id: Date.now(),
            type: 'user',
            text: inputValue.trim(),
            timestamp: new Date(),
        }

        const question = inputValue.trim()
        setMessages(prev => [...prev, userMessage])
        setInputValue('')
        setIsTyping(true)

        try {
            const response = await fetch(`${API_URL}/chat`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token && { 'Authorization': `Bearer ${token}` })
                },
                body: JSON.stringify({
                    session_id: sessionId,
                    question: question,
                }),
            })

            if (!response.ok) throw new Error('API request failed')

            const data = await response.json()

            const botResponse = {
                id: Date.now() + 1,
                type: 'bot',
                text: data.response,
                timestamp: new Date(),
            }
            setMessages(prev => [...prev, botResponse])
        } catch (error) {
            console.error('Chat error:', error)
            const errorMsg = {
                id: Date.now() + 1,
                type: 'bot',
                text: "⚠️ Sorry, I couldn't connect to the server. Please make sure the backend is running on `localhost:8000`.",
                timestamp: new Date(),
            }
            setMessages(prev => [...prev, errorMsg])
        } finally {
            setIsTyping(false)
        }
    }

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            handleSend()
        }
    }

    const formatTime = (date) => {
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }

    const formatMessageText = (text) => {
        // Simple bold markdown parsing
        return text.split(/(\*\*[^*]+\*\*)/).map((part, i) => {
            if (part.startsWith('**') && part.endsWith('**')) {
                return <strong key={i} className="font-semibold">{part.slice(2, -2)}</strong>
            }
            return part
        })
    }

    const handleQuickAction = async (action) => {
        const userMsg = {
            id: Date.now(),
            type: 'user',
            text: action,
            timestamp: new Date(),
        }
        setMessages(prev => [...prev, userMsg])
        setIsTyping(true)

        try {
            const response = await fetch(`${API_URL}/chat`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token && { 'Authorization': `Bearer ${token}` })
                },
                body: JSON.stringify({
                    session_id: sessionId,
                    question: action,
                }),
            })

            if (!response.ok) throw new Error('API request failed')

            const data = await response.json()
            setMessages(prev => [...prev, {
                id: Date.now() + 1,
                type: 'bot',
                text: data.response,
                timestamp: new Date(),
            }])
        } catch (error) {
            setMessages(prev => [...prev, {
                id: Date.now() + 1,
                type: 'bot',
                text: "⚠️ Sorry, I couldn't connect to the server. Please check that the backend is running.",
                timestamp: new Date(),
            }])
        } finally {
            setIsTyping(false)
        }
    }

    const quickActions = [
        "How does Match Engine work?",
        "Show trade signals",
        "Help with outreach",
    ]

    return (
        <>
            <AnimatePresence>
                {!isOpen && (
                    <motion.button
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0, opacity: 0 }}
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => setIsOpen(true)}
                        className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full 
              bg-gradient-to-br from-cyan-500 to-blue-600 
              shadow-lg shadow-cyan-500/25 
              flex items-center justify-center 
              text-white cursor-pointer
              hover:shadow-xl hover:shadow-cyan-500/40 
              transition-shadow duration-300
              group"
                    >
                        <MessageCircle className="w-6 h-6 group-hover:hidden" />
                        <Sparkles className="w-6 h-6 hidden group-hover:block" />
                        <span className="absolute inset-0 rounded-full bg-cyan-500/30 animate-ping" />
                    </motion.button>
                )}
            </AnimatePresence>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 20, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 20, scale: 0.95 }}
                        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                        className={`fixed z-50 flex flex-col
              ${isExpanded
                                ? 'bottom-4 right-4 w-[480px] h-[700px]'
                                : 'bottom-6 right-6 w-[380px] h-[540px]'
                            }
              rounded-2xl overflow-hidden
              bg-white dark:bg-charcoal-950
              border border-gray-200 dark:border-white/10
              shadow-2xl shadow-black/20 dark:shadow-black/50
              transition-all duration-300 ease-in-out`}
                    >
                        <div className="relative px-4 py-3 flex items-center justify-between
              bg-gradient-to-r from-cyan-500 to-blue-600
              text-white shrink-0">
                            <div className="absolute inset-0 overflow-hidden opacity-10">
                                <div className="absolute -top-4 -right-4 w-24 h-24 rounded-full bg-white/20" />
                                <div className="absolute -bottom-2 -left-2 w-16 h-16 rounded-full bg-white/15" />
                            </div>
                            <div className="flex items-center gap-3 relative z-10">
                                <div className="w-9 h-9 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                                    <Bot className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="font-semibold text-sm leading-tight">Exportify AI</h3>
                                    <div className="flex items-center gap-1.5">
                                        <span className="w-1.5 h-1.5 rounded-full bg-green-300 animate-pulse" />
                                        <span className="text-[11px] text-white/80">Online • Ready to help</span>
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center gap-1 relative z-10">
                                <button
                                    onClick={() => setIsExpanded(!isExpanded)}
                                    className="p-1.5 rounded-lg hover:bg-white/20 transition-colors cursor-pointer"
                                >
                                    {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                                </button>
                                <button
                                    onClick={() => setIsOpen(false)}
                                    className="p-1.5 rounded-lg hover:bg-white/20 transition-colors cursor-pointer"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar bg-gray-50/50 dark:bg-charcoal-950/50">
                            {messages.map((message) => (
                                <motion.div
                                    key={message.id}
                                    initial={{ opacity: 0, y: 8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className={`flex gap-2.5 ${message.type === 'user' ? 'flex-row-reverse' : ''}`}
                                >
                                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5
                                        ${message.type === 'bot' ? 'bg-gradient-to-br from-cyan-500 to-blue-600 text-white' : 'bg-gradient-to-br from-violet-500 to-purple-600 text-white'}`}
                                    >
                                        {message.type === 'bot' ? <Bot className="w-3.5 h-3.5" /> : <User className="w-3.5 h-3.5" />}
                                    </div>
                                    <div className="max-w-[75%] group">
                                        <div className={`px-3.5 py-2.5 rounded-2xl text-[13px] leading-relaxed
                                            ${message.type === 'bot' ? 'bg-white dark:bg-charcoal-800 text-gray-700 dark:text-gray-200 rounded-tl-md border border-gray-100 dark:border-white/5' : 'bg-gradient-to-br from-cyan-500 to-blue-600 text-white rounded-tr-md'}`}
                                        >
                                            {formatMessageText(message.text)}
                                        </div>
                                        <span className={`text-[10px] text-gray-400 dark:text-gray-500 mt-1 px-1 ${message.type === 'user' ? 'text-right' : ''} block opacity-0 group-hover:opacity-100 transition-opacity`}>
                                            {formatTime(message.timestamp)}
                                        </span>
                                    </div>
                                </motion.div>
                            ))}
                            {isTyping && (
                                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex gap-2.5">
                                    <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shrink-0">
                                        <Bot className="w-3.5 h-3.5 text-white" />
                                    </div>
                                    <div className="bg-white dark:bg-charcoal-800 border border-gray-100 dark:border-white/5 rounded-2xl rounded-tl-md px-4 py-3">
                                        <div className="flex gap-1">
                                            {[0, 150, 300].map(delay => (
                                                <span key={delay} className="w-2 h-2 rounded-full bg-gray-300 dark:bg-gray-500 animate-bounce" style={{ animationDelay: `${delay}ms` }} />
                                            ))}
                                        </div>
                                    </div>
                                </motion.div>
                            )}
                            <div ref={messagesEndRef} />
                        </div>

                        {messages.length <= 1 && (
                            <div className="px-4 py-2 flex gap-2 flex-wrap shrink-0 border-t border-gray-100 dark:border-white/5 bg-white dark:bg-charcoal-900/50">
                                {quickActions.map((action, index) => (
                                    <button
                                        key={index}
                                        onClick={() => handleQuickAction(action)}
                                        className="text-[11px] px-3 py-1.5 rounded-full bg-gray-100 dark:bg-charcoal-800 text-gray-600 dark:text-gray-300 hover:bg-cyan-50 dark:hover:bg-cyan-500/10 hover:text-cyan-600 dark:hover:text-cyan-400 border border-gray-200 dark:border-white/5 transition-all duration-200 cursor-pointer"
                                    >
                                        {action}
                                    </button>
                                ))}
                            </div>
                        )}

                        <div className="px-3 py-3 shrink-0 border-t border-gray-200 dark:border-white/10 bg-white dark:bg-charcoal-900">
                            <div className="flex items-center gap-2 bg-gray-100 dark:bg-charcoal-800 rounded-xl px-3 py-1.5 border border-gray-200 dark:border-white/5 focus-within:border-cyan-400 transition-all duration-200">
                                <textarea
                                    ref={inputRef}
                                    value={inputValue}
                                    onChange={(e) => setInputValue(e.target.value)}
                                    onKeyDown={handleKeyDown}
                                    placeholder="Ask anything about trade..."
                                    rows={1}
                                    className="flex-1 bg-transparent text-sm text-gray-700 dark:text-gray-200 placeholder-gray-400 resize-none outline-none py-1.5 max-h-20 overflow-y-auto"
                                />
                                <button
                                    onClick={handleSend}
                                    disabled={!inputValue.trim()}
                                    className={`p-2 rounded-lg transition-all duration-200 shrink-0 cursor-pointer ${inputValue.trim() ? 'bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-md' : 'bg-gray-200 dark:bg-charcoal-700 text-gray-400'}`}
                                >
                                    <Send className="w-4 h-4" />
                                </button>
                            </div>
                            <p className="text-[10px] text-gray-400 text-center mt-1.5">Powered by Exportify AI • Press Enter to send</p>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    )
}

export default ChatBot
