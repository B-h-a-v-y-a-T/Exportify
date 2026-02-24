# 🎨 Component Showcase

## Visual Design System Documentation

---

## 🎯 Color System

### Primary Colors
\`\`\`css
Charcoal-950: #0a0e1a   /* Main background */
Navy-950: #0f1729       /* Secondary background */
Cyan-400: #22d3ee       /* Primary accent */
Cyan-500: #06b6d4       /* Primary accent hover */
Blue-500: #3b82f6       /* Secondary accent */
Blue-600: #2563eb       /* Secondary accent hover */
\`\`\`

### Semantic Colors
\`\`\`css
Green-400: #4ade80     /* Success / Positive trends */
Green-500: #22c55e     /* Success hover */
Red-400: #f87171       /* Danger / Negative trends */
Red-500: #ef4444       /* Danger hover */
Yellow-400: #facc15    /* Warning / Neutral */
Purple-400: #c084fc    /* AI / Intelligence */
\`\`\`

### Text Colors
\`\`\`css
Gray-100: #f3f4f6      /* Primary text */
Gray-200: #e5e7eb      /* Secondary text */
Gray-300: #d1d5db      /* Tertiary text */
Gray-400: #9ca3af      /* Muted text */
Gray-500: #6b7280      /* Disabled text */
\`\`\`

---

## 🔤 Typography Scale

### Font Family
- **Primary**: Inter (Google Fonts)
- **Fallback**: system-ui, sans-serif

### Font Weights
- Light: 300
- Regular: 400
- Medium: 500
- Semibold: 600
- Bold: 700
- Extrabold: 800

### Text Sizes
\`\`\`css
text-xs: 0.75rem      /* 12px - Labels, tags */
text-sm: 0.875rem     /* 14px - Body small */
text-base: 1rem       /* 16px - Body */
text-lg: 1.125rem     /* 18px - Subheadings */
text-xl: 1.25rem      /* 20px - Card titles */
text-2xl: 1.5rem      /* 24px - Section titles */
text-3xl: 1.875rem    /* 30px - Page titles */
text-4xl: 2.25rem     /* 36px - Hero text */
text-5xl: 3rem        /* 48px - Large displays */
text-6xl: 3.75rem     /* 60px - Match scores */
text-7xl: 4.5rem      /* 72px - Featured scores */
\`\`\`

---

## 📦 Component Library

### Glass Card
\`\`\`jsx
className="glass rounded-2xl p-6 border border-white/10"
\`\`\`
**Properties**:
- Background: white/5 opacity
- Backdrop blur: xl (24px)
- Border: white/10
- Border radius: 2xl (1rem)
- Padding: 1.5rem

### Glass Card with Hover
\`\`\`jsx
className="glass glass-hover rounded-2xl p-6 border border-white/10"
\`\`\`
**Hover Effect**:
- Background: white/10
- Border: white/20
- Transition: 300ms ease

### Gradient Text
\`\`\`jsx
className="text-gradient"
\`\`\`
**Effect**: Cyan-400 → Blue-500 gradient

### Accent Card (Colored)
\`\`\`jsx
className="glass rounded-2xl p-6 border border-cyan-500/30 
           bg-gradient-to-r from-cyan-500/10 to-blue-500/10"
\`\`\`

---

## 🎭 Animation Patterns

### Standard Fade In
\`\`\`jsx
initial={{ opacity: 0, y: 20 }}
animate={{ opacity: 1, y: 0 }}
transition={{ duration: 0.3 }}
\`\`\`

### Staggered List
\`\`\`jsx
transition={{ delay: index * 0.1 }}
\`\`\`

### Hover Scale
\`\`\`jsx
whileHover={{ scale: 1.02 }}
whileTap={{ scale: 0.98 }}
\`\`\`

### Drawer Slide
\`\`\`jsx
initial={{ x: '100%' }}
animate={{ x: 0 }}
exit={{ x: '100%' }}
transition={{ type: 'spring', damping: 30, stiffness: 300 }}
\`\`\`

### Pulsing Indicator
\`\`\`jsx
animate={{ 
  scale: [1, 1.2, 1], 
  opacity: [0.5, 1, 0.5] 
}}
transition={{ duration: 2, repeat: Infinity }}
\`\`\`

### Progress Bar Fill
\`\`\`jsx
initial={{ width: 0 }}
animate={{ width: '85%' }}
transition={{ delay: 0.2, duration: 0.8 }}
\`\`\`

---

## 🎯 Button Styles

### Primary Button (CTA)
\`\`\`jsx
className="px-6 py-3 bg-gradient-to-r from-cyan-500 to-blue-600 
           rounded-xl text-white font-medium 
           hover:shadow-lg hover:shadow-cyan-500/50 
           transition-all"
\`\`\`

### Secondary Button
\`\`\`jsx
className="px-6 py-3 glass border border-white/20 rounded-xl 
           text-gray-300 font-medium hover:bg-white/10 
           transition-all"
\`\`\`

### Icon Button
\`\`\`jsx
className="p-2.5 glass rounded-lg hover:bg-white/10 
           transition-all duration-300"
\`\`\`

### Action Button (Match Engine)
\`\`\`jsx
// Reject
className="w-16 h-16 rounded-full bg-red-500/20 
           border-2 border-red-500/50 
           hover:bg-red-500/30 transition-all"

// Shortlist
className="w-16 h-16 rounded-full bg-yellow-500/20 
           border-2 border-yellow-500/50 
           hover:bg-yellow-500/30 transition-all"

// Connect
className="w-16 h-16 rounded-full bg-gradient-to-r 
           from-cyan-500 to-blue-600 
           border-2 border-cyan-400/50 
           hover:shadow-lg hover:shadow-cyan-500/50 
           transition-all"
\`\`\`

---

## 📊 Chart Styling

### Area Chart
- **Gradient Fill**: Cyan-500 with 30% → 0% opacity
- **Stroke**: Cyan-500, 2px width
- **Grid**: White/10, dashed
- **Axis**: Gray-400, 12px font

### Bar Chart
- **Fill**: Gradient Blue-500 → Cyan-500
- **Radius**: 8px top corners
- **Spacing**: Auto
- **Hover**: Tooltip with glass effect

### Tooltip
\`\`\`jsx
className="glass rounded-lg p-3 border border-white/20"
\`\`\`

---

## 🏷️ Badge Styles

### Signal Badge
\`\`\`jsx
className="px-2 py-1 bg-cyan-500/20 text-cyan-400 
           rounded-lg text-xs"
\`\`\`

### Status Badge
\`\`\`jsx
// High Priority
className="border-l-4 border-l-red-500 bg-red-500/5"

// Medium Priority  
className="border-l-4 border-l-yellow-500 bg-yellow-500/5"

// Low Priority
className="border-l-4 border-l-blue-500 bg-blue-500/5"
\`\`\`

---

## 🎪 Modal Patterns

### Centered Modal
\`\`\`jsx
<div className="fixed inset-0 z-50 flex items-center justify-center p-4">
  {/* Backdrop */}
  <motion.div 
    className="absolute inset-0 bg-black/60 backdrop-blur-sm"
    onClick={onClose}
  />
  
  {/* Content */}
  <motion.div 
    className="relative w-full max-w-4xl glass rounded-2xl 
               border border-white/20 shadow-2xl"
  >
    {/* Modal content */}
  </motion.div>
</div>
\`\`\`

### Side Drawer
\`\`\`jsx
<motion.div
  initial={{ x: '100%' }}
  animate={{ x: 0 }}
  className="fixed top-0 right-0 h-full w-full max-w-2xl 
             glass border-l border-white/20"
>
  {/* Drawer content */}
</motion.div>
\`\`\`

---

## 🎨 Special Effects

### Glassmorphism
\`\`\`css
.glass {
  background: rgba(255, 255, 255, 0.05);
  backdrop-filter: blur(24px);
  border: 1px solid rgba(255, 255, 255, 0.1);
}
\`\`\`

### Text Gradient
\`\`\`css
.text-gradient {
  background: linear-gradient(to right, #22d3ee, #3b82f6);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}
\`\`\`

### Custom Scrollbar
\`\`\`css
.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 10px;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(6, 182, 212, 0.3);
  border-radius: 10px;
}
\`\`\`

### Glow Effect
\`\`\`css
box-shadow: 0 0 20px rgba(6, 182, 212, 0.5);
\`\`\`

---

## 📐 Layout Patterns

### Grid - KPI Cards
\`\`\`jsx
className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
\`\`\`

### Grid - Main Content
\`\`\`jsx
className="grid grid-cols-1 lg:grid-cols-3 gap-6"
\`\`\`

### Flex - Navigation
\`\`\`jsx
className="flex items-center justify-between"
\`\`\`

### Sidebar Width
- Expanded: 280px
- Collapsed: 80px
- Transition: 300ms ease-in-out

---

## 🎯 Spacing System

### Container Padding
- Page container: p-6 (1.5rem)
- Card padding: p-6 (1.5rem)
- Small card: p-4 (1rem)
- Button padding: px-6 py-3

### Gaps
- Grid gap: gap-6 (1.5rem)
- Flex gap: gap-3 (0.75rem)
- Small gap: gap-2 (0.5rem)

### Margins
- Section margin: mb-6 (1.5rem)
- Element margin: mb-4 (1rem)
- Small margin: mb-2 (0.5rem)

---

## 🎪 Icon System

**Library**: Lucide React
**Size**: w-5 h-5 (20px) standard
**Color**: Inherits from parent or accent color

### Common Icons
- Overview: LayoutDashboard
- Match Engine: Zap
- Trade Signals: TrendingUp
- Scoring: Target
- Outreach: MessageSquare
- Analytics: BarChart3
- Settings: Settings
- Search: Search
- Notifications: Bell
- User: User

---

## 📱 Responsive Breakpoints

\`\`\`css
sm: 640px   /* Tablet portrait */
md: 768px   /* Tablet landscape */
lg: 1024px  /* Desktop */
xl: 1280px  /* Large desktop */
2xl: 1536px /* Extra large desktop */
\`\`\`

### Mobile First Approach
\`\`\`jsx
className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4"
\`\`\`

---

**This design system ensures consistency across all components and maintains the premium B2B SaaS aesthetic.**
