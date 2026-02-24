/**
 * Geo-Political Risk Service
 * Provides risk intelligence overlay for trade routes
 */

export const RISK_LEVELS = {
  LOW: 'Low',
  MODERATE: 'Moderate',
  HIGH: 'High'
}

// Mock geo-political risk data by region
export const RISK_ZONES = [
  {
    id: 'middle-east',
    name: 'Middle East',
    center: { lat: 29.0, lng: 48.0 },
    radius: 800000, // meters
    riskLevel: RISK_LEVELS.HIGH,
    politicalInstability: 75,
    tradeRestrictions: 60,
    sanctions: true,
    portCongestion: 45,
    details: 'Ongoing political tensions, trade restrictions, and port delays possible'
  },
  {
    id: 'south-china-sea',
    name: 'South China Sea',
    center: { lat: 12.0, lng: 115.0 },
    radius: 600000,
    riskLevel: RISK_LEVELS.MODERATE,
    politicalInstability: 55,
    tradeRestrictions: 40,
    sanctions: false,
    portCongestion: 70,
    details: 'Territorial disputes may affect shipping routes, high port congestion'
  },
  {
    id: 'horn-of-africa',
    name: 'Horn of Africa / Red Sea',
    center: { lat: 12.5, lng: 43.0 },
    radius: 500000,
    riskLevel: RISK_LEVELS.HIGH,
    politicalInstability: 85,
    tradeRestrictions: 50,
    sanctions: false,
    portCongestion: 35,
    details: 'Piracy risks, political instability, security concerns for shipping'
  },
  {
    id: 'eastern-europe',
    name: 'Eastern Europe',
    center: { lat: 50.0, lng: 30.0 },
    radius: 400000,
    riskLevel: RISK_LEVELS.MODERATE,
    politicalInstability: 60,
    tradeRestrictions: 70,
    sanctions: true,
    portCongestion: 40,
    details: 'Trade sanctions active, political tensions affecting logistics'
  },
  {
    id: 'strait-of-malacca',
    name: 'Strait of Malacca',
    center: { lat: 2.5, lng: 101.0 },
    radius: 200000,
    riskLevel: RISK_LEVELS.LOW,
    politicalInstability: 25,
    tradeRestrictions: 15,
    sanctions: false,
    portCongestion: 80,
    details: 'Critical shipping lane with high traffic and occasional delays'
  },
  {
    id: 'north-africa',
    name: 'North Africa',
    center: { lat: 32.0, lng: 10.0 },
    radius: 600000,
    riskLevel: RISK_LEVELS.MODERATE,
    politicalInstability: 50,
    tradeRestrictions: 35,
    sanctions: false,
    portCongestion: 30,
    details: 'Regional instability may affect land trade routes'
  }
]

// Get risk level color
export const getRiskColor = (level) => {
  switch (level) {
    case RISK_LEVELS.LOW:
      return {
        bg: 'rgba(16, 185, 129, 0.2)', // green
        border: 'rgb(16, 185, 129)',
        text: 'text-green-600'
      }
    case RISK_LEVELS.MODERATE:
      return {
        bg: 'rgba(245, 158, 11, 0.25)', // yellow/amber
        border: 'rgb(245, 158, 11)',
        text: 'text-amber-600'
      }
    case RISK_LEVELS.HIGH:
      return {
        bg: 'rgba(239, 68, 68, 0.3)', // red
        border: 'rgb(239, 68, 68)',
        text: 'text-red-600'
      }
    default:
      return {
        bg: 'rgba(107, 114, 128, 0.2)', // gray
        border: 'rgb(107, 114, 128)',
        text: 'text-gray-600'
      }
  }
}

// Check if route passes through high-risk zone
export const assessRouteRisk = (originLat, originLng, destLat, destLng) => {
  const risks = []
  
  RISK_ZONES.forEach(zone => {
    // Simple distance check (not precise routing)
    const midLat = (originLat + destLat) /2
    const midLng = (originLng + destLng) / 2
    
    const distance = calculateDistance(
      midLat, midLng,
      zone.center.lat, zone.center.lng
    )
    
    // If route midpoint is near risk zone
    if (distance < zone.radius / 1000) { // Convert to km
      risks.push(zone)
    }
  })
  
  // Determine overall risk level
  if (risks.some(r => r.riskLevel === RISK_LEVELS.HIGH)) {
    return { level: RISK_LEVELS.HIGH, zones: risks }
  } else if (risks.some(r => r.riskLevel === RISK_LEVELS.MODERATE)) {
    return { level: RISK_LEVELS.MODERATE, zones: risks }
  } else {
    return { level: RISK_LEVELS.LOW, zones: risks }
  }
}

// Haversine formula for distance calculation (km)
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371 // Earth radius in km
  const dLat = deg2rad(lat2 - lat1)
  const dLon = deg2rad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

function deg2rad(deg) {
  return deg * (Math.PI / 180)
}

// Get major ports for sea routes
export const MAJOR_PORTS = {
  'USA': { lat: 34.0522, lng: -118.2437, name: 'Los Angeles Port' },
  'China': { lat: 31.2304, lng: 121.4737, name: 'Shanghai Port' },
  'India': { lat: 18.9220, lng: 72.8347, name: 'Mumbai Port' },
  'Germany': { lat: 53.5488, lng: 9.9872, name: 'Hamburg Port' },
  'Japan': { lat: 35.4437, lng: 139.6380, name: 'Tokyo Port' },
  'UAE': { lat: 25.2764, lng: 55.2962, name: 'Dubai Port' },
  'UK': { lat: 51.5074, lng: -0.1278, name: 'London Port' },
  'Singapore': { lat: 1.2899, lng: 103.8519, name: 'Singapore Port' },
  'Netherlands': { lat: 51.9244, lng: 4.4777, name: 'Rotterdam Port' },
  'South Korea': { lat: 35.1796, lng: 129.0756, name: 'Busan Port' }
}

// Get nearest major port
export const getNearestPort = (country) => {
  return MAJOR_PORTS[country] || null
}

// Generate sea route waypoints
export const generateSeaRouteWaypoints = (originCountry, destCountry) => {
  const originPort = getNearestPort(originCountry)
  const destPort = getNearestPort(destCountry)
  
  if (!originPort || !destPort) {
    return null
  }
  
  const waypoints = [originPort]
  
  // Add intermediate waypoints for major shipping lanes
  // Simplified logic - in production would use actual maritime routes
  const midLat = (originPort.lat + destPort.lat) / 2
  const midLng = (originPort.lng + destPort.lng) / 2
  
  // Check if crossing major straits/canals
  if (crossesSuezCanal(originPort, destPort)) {
    waypoints.push({ lat: 30.0, lng: 32.5, name: 'Suez Canal' })
  } else if (crossesPanamaCanal(originPort, destPort)) {
    waypoints.push({ lat: 9.0, lng: -79.5, name: 'Panama Canal' })
  } else if (crossesStraitOfMalacca(originPort, destPort)) {
    waypoints.push({ lat: 1.3, lng: 103.0, name: 'Strait of Malacca' })
  }
  
  waypoints.push(destPort)
  
  return waypoints
}

function crossesSuezCanal(origin, dest) {
  // Simple heuristic - if connecting Europe/Asia across Middle East
  const originInEurope = origin.lng > -10 && origin.lng < 40 && origin.lat > 35
  const destInAsia = dest.lng > 40 && dest.lng < 150
  return (originInEurope && destInAsia) || (destInAsia && originInEurope)
}

function crossesPanamaCanal(origin, dest) {
  // If connecting East/West Americas
  const crossesAmericas = Math.abs(origin.lng - dest.lng) > 50
  const inAmericasLat = origin.lat > -60 && origin.lat < 60 && dest.lat > -60 && dest.lat < 60
  return crossesAmericas && inAmericasLat
}

function crossesStraitOfMalacca(origin, dest) {
  // If connecting Indian Ocean to Pacific
  const nearMalaysia = (p) => Math.abs(p.lat - 2) < 20 && Math.abs(p.lng - 103) < 30
  return nearMalaysia(origin) || nearMalaysia(dest)
}
