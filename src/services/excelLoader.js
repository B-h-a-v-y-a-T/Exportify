/**
 * Excel Dataset Loader Service
 * 
 * Loads and parses the actual EXIM dataset from Excel file
 * Location: c:\Users\vedan\Downloads\EXIM_DatasetAlgo_Hackathon.xlsx
 */

import * as XLSX from 'xlsx'

/**
 * Load Excel file and convert to JSON
 * @param {string} filePath - Path to Excel file (or file object from input)
 * @returns {Promise<Array>} Array of buyer records
 */
export const loadExcelDataset = async (filePath) => {
  try {
    // For browser file upload
    if (filePath instanceof File) {
      const data = await filePath.arrayBuffer()
      const workbook = XLSX.read(data)
      const sheetName = workbook.SheetNames[0]
      const worksheet = workbook.Sheets[sheetName]
      const jsonData = XLSX.utils.sheet_to_json(worksheet)
      return parseExcelData(jsonData)
    }
    
    // For direct file path (development only - won't work in browser)
    throw new Error('Direct file path loading not supported in browser. Please use file upload.')
  } catch (error) {
    console.error('Error loading Excel dataset:', error)
    throw error
  }
}

/**
 * Parse Excel data and map to buyer schema
 * @param {Array} excelData - Raw Excel data
 * @returns {Array} Formatted buyer records
 */
const parseExcelData = (excelData) => {
  return excelData.map((row, index) => {
    // Map Excel columns to our schema
    // Adjust these field names to match your actual Excel columns
    const buyer = {
      // IDs
      Record_ID: row['Record_ID'] || row['ID'] || `REC_${String(index + 1).padStart(6, '0')}`,
      Buyer_ID: row['Buyer_ID'] || `BUY_${String(index + 1).padStart(5, '0')}`,
      Date: row['Date'] || new Date().toISOString(),
      
      // Company info
      Country: row['Country'] || row['country'] || 'Unknown',
      Industry: row['Industry'] || row['industry'] || 'General',
      company: row['Company_Name'] || row['Company'] || row['company'] || `Buyer ${index + 1}`,
      
      // Financial data
      Avg_Order_Tons: parseFloat(row['Avg_Order_Tons'] || row['Order_Volume'] || 0),
      Revenue_Size_USD: parseFloat(row['Revenue_Size_USD'] || row['Revenue'] || 0),
      Team_Size: parseInt(row['Team_Size'] || row['Employees'] || 0),
      Certification: row['Certification'] || 'None',
      
      // Behavioral signals (binary 0/1)
      Good_Payment_History: parseBinary(row['Good_Payment_History']),
      Prompt_Response: parseBinary(row['Prompt_Response']),
      Hiring_Growth: parseBinary(row['Hiring_Growth']),
      Funding_Event: parseBinary(row['Funding_Event']),
      Engagement_Spike: parseBinary(row['Engagement_Spike']),
      SalesNav_ProfileVisits: parseBinary(row['SalesNav_ProfileVisits']),
      DecisionMaker_Change: parseBinary(row['DecisionMaker_Change']),
      
      // Intent & response
      Intent_Score: parseFloat(row['Intent_Score'] || 50),
      Preferred_Channel: row['Preferred_Channel'] || 'Email',
      Response_Probability: parseFloat(row['Response_Probability'] || row['Response_Rate'] || 0.5),
      
      // Risk signals (binary 0/1)
      Tariff_News: parseBinary(row['Tariff_News']),
      StockMarket_Shock: parseBinary(row['StockMarket_Shock']),
      War_Event: parseBinary(row['War_Event']),
      Natural_Calamity: parseBinary(row['Natural_Calamity']),
      Currency_Fluctuation: parseBinary(row['Currency_Fluctuation']),
    }
    
    // Calculate derived fields
    buyer.intentScore = Math.round(buyer.Intent_Score)
    buyer.aiIntent = getIntentLevel(buyer.Intent_Score)
    buyer.matchConfidence = calculateMatchConfidence(buyer)
    buyer.riskLevel = calculateRiskLevel(buyer)
    buyer.growth = generateGrowthTrend(buyer.Intent_Score * 0.7 + 30)
    buyer.compatibility = calculateCompatibility(buyer)
    
    // Add UI-specific fields
    enrichBuyerData(buyer)
    
    return buyer
  })
}

/**
 * Parse binary value (handles various formats)
 */
const parseBinary = (value) => {
  if (value === undefined || value === null || value === '') return 0
  if (typeof value === 'number') return value > 0 ? 1 : 0
  if (typeof value === 'string') {
    const lower = value.toLowerCase()
    if (lower === 'yes' || lower === 'true' || lower === '1') return 1
  }
  return 0
}

/**
 * Calculate AI intent level
 */
const getIntentLevel = (intentScore) => {
  if (intentScore >= 80) return 'hot'
  if (intentScore >= 60) return 'warm'
  return 'cold'
}

/**
 * Calculate match confidence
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
 * Calculate risk level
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
 * Enrich buyer data with UI-specific fields
 */
const enrichBuyerData = (buyer) => {
  // Add country flag and location
  const countryMap = {
    'USA': { flag: '🇺🇸', city: 'New York' },
    'Germany': { flag: '🇩🇪', city: 'Berlin' },
    'UAE': { flag: '🇦🇪', city: 'Dubai' },
    'Singapore': { flag: '🇸🇬', city: 'Singapore' },
    'China': { flag: '🇨🇳', city: 'Shanghai' },
    'India': { flag: '🇮🇳', city: 'Mumbai' },
    'Brazil': { flag: '🇧🇷', city: 'São Paulo' },
    'Japan': { flag: '🇯🇵', city: 'Tokyo' },
    'UK': { flag: '🇬🇧', city: 'London' },
    'Kenya': { flag: '🇰🇪', city: 'Nairobi' },
  }
  
  const countryInfo = countryMap[buyer.Country] || { flag: '🌐', city: buyer.Country }
  buyer.flag = countryInfo.flag
  buyer.location = `${countryInfo.city}, ${buyer.Country}`
  
  // Add other UI fields with smart handling for $0 / 0 tons
  buyer.seeking = `${buyer.Industry} Products`
  
  // Volume: Show "Negotiable" for 0 or very small values
  buyer.volume = (buyer.Avg_Order_Tons && buyer.Avg_Order_Tons > 0.1) 
    ? `${Math.round(buyer.Avg_Order_Tons * 0.6)}K units/month`
    : 'Negotiable'
  
  // Budget: Show "Negotiable" for $0 or very small revenue
  buyer.budget = (buyer.Revenue_Size_USD && buyer.Revenue_Size_USD > 1) 
    ? `$${Math.round(buyer.Revenue_Size_USD / 2000)}K - $${Math.round(buyer.Revenue_Size_USD / 1000)}K`
    : 'Negotiable'
  
  // Import Volume: Show "Negotiable" for $0
  buyer.importVolume = (buyer.Revenue_Size_USD && buyer.Revenue_Size_USD > 1000) 
    ? `$${(buyer.Revenue_Size_USD / 1000000).toFixed(1)}M/year`
    : 'Negotiable'
  
  buyer.lastActive = ['2 hours ago', '1 day ago', '3 days ago'][Math.floor(Math.random() * 3)]
  buyer.recentActivity = buyer.Engagement_Spike ? 'High engagement detected' : 'Normal activity'
  buyer.tradingHistory = `${Math.floor(buyer.Team_Size / 10) + 1} years`
  buyer.certifications = buyer.Certification !== 'None' ? [buyer.Certification] : []
  buyer.responseRate = `${Math.round(buyer.Response_Probability * 100)}%`
  
  // Avg Deal Size: Show "Negotiable" for $0
  buyer.avgDealSize = (buyer.Revenue_Size_USD && buyer.Revenue_Size_USD > 1000) 
    ? `$${Math.round(buyer.Revenue_Size_USD / 1000)}K`
    : 'Negotiable'
  
  // Generate match insights
  buyer.whyMatch = {
    strengths: [
      buyer.Good_Payment_History ? 'Strong payment history' : null,
      buyer.Prompt_Response ? 'High response rate' : null,
      buyer.Hiring_Growth ? 'Team expansion indicates growth' : null,
      buyer.Engagement_Spike ? 'High recent activity' : null,
    ].filter(Boolean),
    opportunities: [
      `Growing ${buyer.Industry} market`,
      buyer.Funding_Event ? 'Recent funding event' : null,
    ].filter(Boolean),
    considerations: [
      buyer.Tariff_News ? 'Monitor tariff changes' : null,
      buyer.Currency_Fluctuation ? 'Currency volatility' : null,
    ].filter(Boolean)
  }
  
  buyer.suggestedOutreach = `${buyer.Preferred_Channel} within 24-48 hours`
}

/**
 * Create file upload handler for React components
 */
export const handleFileUpload = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    
    reader.onload = async (e) => {
      try {
        const data = e.target.result
        const workbook = XLSX.read(data, { type: 'array' })
        const sheetName = workbook.SheetNames[0]
        const worksheet = workbook.Sheets[sheetName]
        const jsonData = XLSX.utils.sheet_to_json(worksheet)
        const buyers = parseExcelData(jsonData)
        resolve(buyers)
      } catch (error) {
        reject(error)
      }
    }
    
    reader.onerror = reject
    reader.readAsArrayBuffer(file)
  })
}

export default {
  loadExcelDataset,
  handleFileUpload
}
