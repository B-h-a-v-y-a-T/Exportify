/**
 * Data Service for EXIM Buyer Matchmaking
 * 
 * This service provides buyer data based on the EXIM data pipeline schema.
 * It can load from CSV/JSON or generate sample data matching the schema.
 * 
 * Schema matches exim_data_pipeline.py expected columns:
 * - Record_ID, Date, Buyer_ID, Country, Industry
 * - Avg_Order_Tons, Revenue_Size_USD, Team_Size
 * - Certification, Good_Payment_History, Prompt_Response
 * - Hiring_Growth, Funding_Event, Engagement_Spike
 * - SalesNav_ProfileVisits, DecisionMaker_Change
 * - Intent_Score, Preferred_Channel, Response_Probability
 * - Risk signals: Tariff_News, StockMarket_Shock, War_Event, Natural_Calamity, Currency_Fluctuation
 */

const COUNTRIES = [
  { name: 'United Arab Emirates', code: 'AE', flag: '🇦🇪', city: 'Dubai' },
  { name: 'Germany', code: 'DE', flag: '🇩🇪', city: 'Berlin' },
  { name: 'Singapore', code: 'SG', flag: '🇸🇬', city: 'Singapore' },
  { name: 'United States', code: 'US', flag: '🇺🇸', city: 'Houston' },
  { name: 'Kenya', code: 'KE', flag: '🇰🇪', city: 'Nairobi' },
  { name: 'China', code: 'CN', flag: '🇨🇳', city: 'Shanghai' },
  { name: 'India', code: 'IN', flag: '🇮🇳', city: 'Mumbai' },
  { name: 'Brazil', code: 'BR', flag: '🇧🇷', city: 'São Paulo' },
  { name: 'Japan', code: 'JP', flag: '🇯🇵', city: 'Tokyo' },
  { name: 'United Kingdom', code: 'GB', flag: '🇬🇧', city: 'London' },
  { name: 'South Korea', code: 'KR', flag: '🇰🇷', city: 'Seoul' },
  { name: 'France', code: 'FR', flag: '🇫🇷', city: 'Paris' },
  { name: 'Netherlands', code: 'NL', flag: '🇳🇱', city: 'Amsterdam' },
  { name: 'Australia', code: 'AU', flag: '🇦🇺', city: 'Sydney' },
  { name: 'Canada', code: 'CA', flag: '🇨🇦', city: 'Toronto' }
]

const INDUSTRIES = [
  { name: 'Electronics & Components', subcategories: ['PCBs', 'Semiconductors', 'Consumer Electronics'] },
  { name: 'Textiles & Apparel', subcategories: ['Cotton Textiles', 'Sustainable Fabrics', 'Garments'] },
  { name: 'Food & Beverages', subcategories: ['Coffee Beans', 'Spices', 'Organic Food'] },
  { name: 'Industrial Equipment', subcategories: ['Valves & Fittings', 'Machinery Parts', 'Tools'] },
  { name: 'Agricultural Products', subcategories: ['Machinery Parts', 'Seeds', 'Fertilizers'] },
  { name: 'Automotive', subcategories: ['Auto Parts', 'Tires', 'Lubricants'] },
  { name: 'Pharmaceuticals', subcategories: ['Generic Drugs', 'APIs', 'Medical Devices'] },
  { name: 'Chemicals', subcategories: ['Industrial Chemicals', 'Specialty Chemicals', 'Plastics'] }
]

const CERTIFICATIONS = ['ISO 9001', 'ISO 14001', 'ISO 27001', 'GOTS', 'Fair Trade', 'OEKO-TEX', 'CE', 'FDA', 'API', 'ASME', 'Organic', 'Rainforest Alliance']

const COMPANY_TEMPLATES = [
  { suffix: 'Distribution LLC', type: 'distributor' },
  { suffix: 'Imports GmbH', type: 'importer' },
  { suffix: 'Trade Solutions Ltd', type: 'trader' },
  { suffix: 'Pte Ltd', type: 'corporation' },
  { suffix: 'Co', type: 'company' },
  { suffix: 'Trading Corp', type: 'trader' },
  { suffix: 'International', type: 'multinational' }
]

const PREFERRED_CHANNELS = ['Email', 'LinkedIn', 'Phone', 'WhatsApp']

/**
 * Generate random value within range using exponential distribution
 */
const exponentialRandom = (mean) => {
  return -mean * Math.log(1 - Math.random())
}

/**
 * Generate random value using Poisson distribution
 */
const poissonRandom = (lambda) => {
  let L = Math.exp(-lambda)
  let k = 0
  let p = 1
  do {
    k++
    p *= Math.random()
  } while (p > L)
  return k - 1
}

/**
 * Calculate AI intent level based on intent score
 */
const getIntentLevel = (intentScore) => {
  if (intentScore >= 80) return 'hot'
  if (intentScore >= 60) return 'warm'
  return 'cold'
}

/**
 * Calculate match confidence based on multiple factors
 */
const calculateMatchConfidence = (buyer) => {
  let confidence = 0
  
  // Intent score contributes 40%
  confidence += (buyer.Intent_Score / 100) * 40
  
  // Credibility contributes 30%
  const credibility = (
    buyer.Good_Payment_History * 0.4 +
    buyer.Prompt_Response * 0.3 +
    (buyer.Certification !== 'None' ? 0.3 : 0)
  )
  confidence += credibility * 30
  
  // Behavioral signals contribute 20%
  const behavior = (
    buyer.Engagement_Spike * 0.25 +
    buyer.SalesNav_ProfileVisits * 0.25 +
    buyer.Hiring_Growth * 0.2 +
    buyer.Funding_Event * 0.15 +
    buyer.DecisionMaker_Change * 0.15
  )
  confidence += behavior * 20
  
  // Response probability contributes 10%
  confidence += buyer.Response_Probability * 10
  
  return Math.min(Math.round(confidence), 99)
}

/**
 * Calculate risk level based on external factors
 */
const calculateRiskLevel = (buyer) => {
  const riskScore = 
    buyer.Tariff_News +
    buyer.StockMarket_Shock +
    buyer.War_Event +
    buyer.Natural_Calamity +
    buyer.Currency_Fluctuation
  
  if (riskScore >= 3) return 'high'
  if (riskScore >= 1) return 'medium'
  return 'low'
}

/**
 * Generate 6-month growth trend
 */
const generateGrowthTrend = (baseGrowth) => {
  const trend = []
  let current = baseGrowth
  for (let i = 0; i < 6; i++) {
    // Add some volatility
    current = current + (Math.random() - 0.4) * 15
    current = Math.max(30, Math.min(95, current))
    trend.push(Math.round(current))
  }
  return trend
}

/**
 * Calculate compatibility scores
 */
const calculateCompatibility = (buyer) => {
  return {
    productFit: Math.round(78 + Math.random() * 20),
    geographyFit: Math.round(75 + Math.random() * 20),
    growthMomentum: Math.round(buyer.Intent_Score * 0.8 + Math.random() * 15),
    tradeFrequency: Math.round(70 + buyer.Response_Probability * 25 + Math.random() * 10)
  }
}

/**
 * Generate a single buyer record matching EXIM schema
 */
const generateBuyer = (id) => {
  const country = COUNTRIES[Math.floor(Math.random() * COUNTRIES.length)]
  const industry = INDUSTRIES[Math.floor(Math.random() * INDUSTRIES.length)]
  const companyTemplate = COMPANY_TEMPLATES[Math.floor(Math.random() * COMPANY_TEMPLATES.length)]
  
  // Binary signals (matching Python pipeline)
  const goodPaymentHistory = Math.random() > 0.3 ? 1 : 0
  const promptResponse = Math.random() > 0.35 ? 1 : 0
  const hiringGrowth = Math.random() > 0.65 ? 1 : 0
  const fundingEvent = Math.random() > 0.75 ? 1 : 0
  const engagementSpike = Math.random() > 0.55 ? 1 : 0
  const salesNavVisits = Math.random() > 0.45 ? 1 : 0
  const decisionMakerChange = Math.random() > 0.72 ? 1 : 0
  
  // Risk signals
  const tariffNews = Math.random() > 0.82 ? 1 : 0
  const stockMarketShock = Math.random() > 0.88 ? 1 : 0
  const warEvent = Math.random() > 0.94 ? 1 : 0
  const naturalCalamity = Math.random() > 0.91 ? 1 : 0
  const currencyFluctuation = Math.random() > 0.78 ? 1 : 0
  
  // Continuous values (matching Python distributions)
  const avgOrderTons = exponentialRandom(50)
  const revenueSizeUSD = exponentialRandom(500000)
  const teamSize = Math.max(5, poissonRandom(30))
  const intentScore = Math.random() * 100
  const responseProbability = Math.random()
  
  const certification = Math.random() > 0.2 
    ? CERTIFICATIONS[Math.floor(Math.random() * CERTIFICATIONS.length)]
    : 'None'
  
  const preferredChannel = PREFERRED_CHANNELS[Math.floor(Math.random() * PREFERRED_CHANNELS.length)]
  
  // Generate company name
  const industryPrefix = industry.name.split(' ')[0]
  const companyName = `${country.city} ${industryPrefix} ${companyTemplate.suffix}`
  
  // Build base buyer object matching EXIM schema
  const buyer = {
    // IDs
    Record_ID: `REC_${String(id).padStart(6, '0')}`,
    Buyer_ID: `BUY_${String(id).padStart(5, '0')}`,
    Date: new Date(Date.now() - Math.random() * 730 * 24 * 60 * 60 * 1000).toISOString(),
    
    // Company info
    Country: country.code,
    Industry: industry.name,
    company: companyName,
    flag: country.flag,
    location: `${country.city}, ${country.name}`,
    
    // Volume & financials
    Avg_Order_Tons: avgOrderTons,
    Revenue_Size_USD: revenueSizeUSD,
    Team_Size: teamSize,  
    Certification: certification,
    
    // Behavioral signals (binary 0/1)
    Good_Payment_History: goodPaymentHistory,
    Prompt_Response: promptResponse,
    Hiring_Growth: hiringGrowth,
    Funding_Event: fundingEvent,
    Engagement_Spike: engagementSpike,
    SalesNav_ProfileVisits: salesNavVisits,
    DecisionMaker_Change: decisionMakerChange,
    
    // Intent & response
    Intent_Score: intentScore,
    Preferred_Channel: preferredChannel,
    Response_Probability: responseProbability,
    
    // Risk signals (binary 0/1)
    Tariff_News: tariffNews,
    StockMarket_Shock: stockMarketShock,
    War_Event: warEvent,
    Natural_Calamity: naturalCalamity,
    Currency_Fluctuation: currencyFluctuation,
    
    // UI-specific enrichments
    seeking: industry.subcategories[Math.floor(Math.random() * industry.subcategories.length)],
    volume: `${Math.round(avgOrderTons * 0.6)}K units/month`,
    budget: `$${Math.round(revenueSizeUSD / 2000)}K - $${Math.round(revenueSizeUSD / 1000)}K`,
    importVolume: `$${(revenueSizeUSD / 1000000).toFixed(1)}M/year`,
    lastActive: ['2 hours ago', '1 day ago', '3 days ago', '4 hours ago', '1 week ago'][Math.floor(Math.random() * 5)],
    recentActivity: engagementSpike 
      ? `Viewed ${5 + Math.floor(Math.random() * 15)} suppliers`
      : 'General market research',
    tradingHistory: `${Math.floor(teamSize / 10) + 1} years`,
    certifications: [certification],
    responseRate: `${Math.round(responseProbability * 100)}%`,
    avgDealSize: `$${Math.round(revenueSizeUSD / 1000)}K`,
  }
  
  // Calculate derived scores
  buyer.aiIntent = getIntentLevel(intentScore)
  buyer.intentScore = Math.round(intentScore)
  buyer.matchConfidence = calculateMatchConfidence(buyer)
  buyer.riskLevel = calculateRiskLevel(buyer)
  buyer.growth = generateGrowthTrend(intentScore * 0.7 + 30)
  buyer.compatibility = calculateCompatibility(buyer)
  
  // Generate match insights
  buyer.whyMatch = {
    strengths: [
      goodPaymentHistory ? 'Strong payment history and credit rating' : null,
      promptResponse ? 'High response rate and engagement' : null,
      hiringGrowth ? 'Rapid team expansion indicates growth phase' : null,
      fundingEvent ? 'Recent funding event - expansion capital available' : null,
      engagementSpike ? `High buyer activity in last ${Math.ceil(Math.random() * 7)} days` : null,
    ].filter(Boolean).slice(0, 4),
    opportunities: [
      `Growing demand in ${country.name} market`,
      salesNavVisits ? 'Active on LinkedIn Sales Navigator - high digital engagement' : null,
      decisionMakerChange ? 'New decision maker - opportunity to build fresh relationship' : null,
      `${industry.name} sector showing strong growth trends`,
    ].filter(Boolean).slice(0, 3),
    considerations: [
      tariffNews ? 'Monitor tariff policy changes' : null,
      currencyFluctuation ? 'Currency volatility in region' : null,
      buyer.riskLevel === 'high' ? 'Higher risk profile - recommend trade insurance' : null,
      buyer.riskLevel === 'medium' ? 'Moderate risk - standard trade protections advised' : null,
    ].filter(Boolean).slice(0, 2)
  }
  
  buyer.suggestedOutreach = responseProbability > 0.7 
    ? `Email + ${preferredChannel} within 24 hours for optimal engagement`
    : `${preferredChannel} outreach - may require follow-ups`
  
  return buyer
}

/**
 * Generate dataset of N buyers
 */
export const generateBuyerDataset = (count = 50) => {
  const buyers = []
  for (let i = 1; i <= count; i++) {
    buyers.push(generateBuyer(i))
  }
  
  // Sort by match confidence (highest first)
  buyers.sort((a, b) => b.matchConfidence - a.matchConfidence)
  
  return buyers
}

/**
 * Load buyer data from CSV/JSON/Excel
 * Use handleFileUpload from excelLoader for actual Excel files
 */
export const loadBuyerData = async (file) => {
  // If file is provided, use Excel loader
  if (file) {
    const { handleFileUpload } = await import('./excelLoader.js')
    return await handleFileUpload(file)
  }
  
  // Otherwise use generated data
  console.warn('No dataset file provided. Using generated sample data.')
  return generateBuyerDataset(50)
}

/**
 * Get initial buyer dataset
 */
export const getInitialBuyers = () => {
  return generateBuyerDataset(50)
}

export default {
  generateBuyerDataset,
  loadBuyerData,
  getInitialBuyers
}
