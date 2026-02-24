/**
 * Shipment Simulation Service
 * Provides real-time shipment tracking simulation for confirmed deals
 */

export const SHIPMENT_STAGES = {
  ORDER_CONFIRMED: 'Order Confirmed',
  DISPATCHED: 'Dispatched',
  IN_TRANSIT: 'In Transit',
  CUSTOMS_CLEARANCE: 'Customs Clearance',
  OUT_FOR_DELIVERY: 'Out for Delivery',
  DELIVERED: 'Delivered'
}

export const SHIPMENT_MODES = {
  AIR: 'Air',
  SEA: 'Sea',
  ROAD: 'Road'
}

// Determine shipment mode based on distance and countries
export const determineShipmentMode = (distance, originCountry, destCountry) => {
  // If different continents or over 3000km -> likely Sea or Air
  if (distance > 3000) {
    // High-value shipments or urgent -> Air, else Sea
    return Math.random() > 0.6 ? SHIPMENT_MODES.AIR : SHIPMENT_MODES.SEA
  } else if (distance > 1000) {
    // Medium distance -> Air or Road
    return Math.random() > 0.5 ? SHIPMENT_MODES.AIR : SHIPMENT_MODES.ROAD
  } else {
    // Short distance -> Road
    return SHIPMENT_MODES.ROAD
  }
}

// Calculate estimated delivery time based on mode and distance
export const calculateETA = (mode, distance) => {
  const now = new Date()
  let hoursToAdd = 0
  
  switch (mode) {
    case SHIPMENT_MODES.AIR:
      hoursToAdd = Math.ceil(distance / 800) * 24 + 48 // Avg 800km/h + 2 days processing
      break
    case SHIPMENT_MODES.SEA:
      hoursToAdd = Math.ceil(distance / 40) * 24 + 120 // Avg 40km/h + 5 days processing
      break
    case SHIPMENT_MODES.ROAD:
      hoursToAdd = Math.ceil(distance / 60) * 24 + 24 // Avg 60km/h + 1 day processing
      break
    default:
      hoursToAdd = 168 // Default 1 week
  }
  
  return new Date(now.getTime() + hoursToAdd * 60 * 60 * 1000)
}

// Get stage progress (0-100)
export const getStageProgress = (stage) => {
  const stageValues = Object.values(SHIPMENT_STAGES)
  const currentIndex = stageValues.indexOf(stage)
  return ((currentIndex + 1) / stageValues.length) * 100
}

// Simulate shipment lifecycle
export class ShipmentSimulator {
  constructor(dealId, mode, distance) {
    this.dealId = dealId
    this.mode = mode
    this.distance = distance
    this.currentStage = SHIPMENT_STAGES.ORDER_CONFIRMED
    this.progress = 0
    this.eta = calculateETA(mode, distance)
    this.statusHistory = [{
      stage: SHIPMENT_STAGES.ORDER_CONFIRMED,
      timestamp: new Date(),
      message: 'Order has been confirmed and is being prepared for shipment'
    }]
    this.updateInterval = null
  }

  start(updateCallback) {
    const stageValues = Object.values(SHIPMENT_STAGES)
    let stageIndex = 0

    // Calculate time per stage based on ETA
    const totalTime = this.eta.getTime() - Date.now()
    const timePerStage = totalTime / stageValues.length

    this.updateInterval = setInterval(() => {
      if (stageIndex < stageValues.length - 1) {
        stageIndex++
        this.currentStage = stageValues[stageIndex]
        this.progress = getStageProgress(this.currentStage)

        const statusUpdate = {
          stage: this.currentStage,
          timestamp: new Date(),
          message: this.getStageMessage(this.currentStage)
        }

        this.statusHistory.push(statusUpdate)

        if (updateCallback) {
          updateCallback({
            dealId: this.dealId,
            stage: this.currentStage,
            progress: this.progress,
            eta: this.eta,
            history: this.statusHistory
          })
        }

        // Stop at delivered
        if (this.currentStage === SHIPMENT_STAGES.DELIVERED) {
          this.stop()
        }
      }
    }, timePerStage)
  }

  stop() {
    if (this.updateInterval) {
      clearInterval(this.updateInterval)
      this.updateInterval = null
    }
  }

  getStageMessage(stage) {
    const messages = {
      [SHIPMENT_STAGES.ORDER_CONFIRMED]: 'Order confirmed and payment processed',
      [SHIPMENT_STAGES.DISPATCHED]: `Shipment dispatched via ${this.mode} carrier`,
      [SHIPMENT_STAGES.IN_TRANSIT]: `Goods are in transit - ${Math.round(this.progress)}% complete`,
      [SHIPMENT_STAGES.CUSTOMS_CLEARANCE]: 'Shipment cleared through customs',
      [SHIPMENT_STAGES.OUT_FOR_DELIVERY]: 'Out for final delivery to destination',
      [SHIPMENT_STAGES.DELIVERED]: 'Successfully delivered to buyer'
    }
    return messages[stage] || 'Status update'
  }

  getStatus() {
    return {
      dealId: this.dealId,
      stage: this.currentStage,
      progress: this.progress,
      eta: this.eta,
      mode: this.mode,
      distance: this.distance,
      history: this.statusHistory
    }
  }
}

// Calculate position along route for animation (0.0 to 1.0)
export const calculateRoutePosition = (progress) => {
  // Ease-in-out for smooth animation
  return progress / 100
}

// Format ETA for display
export const formatETA = (eta) => {
  const now = new Date()
  const diffMs = eta.getTime() - now.getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
  const diffHours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))

  if (diffDays > 0) {
    return `${diffDays} day${diffDays > 1 ? 's' : ''} ${diffHours} hr${diffHours > 1 ? 's' : ''}`
  } else if (diffHours > 0) {
    return `${diffHours} hour${diffHours > 1 ? 's' : ''}`
  } else {
    return 'Less than 1 hour'
  }
}

// Get icon for shipment mode
export const getShipmentIcon = (mode) => {
  const icons = {
    [SHIPMENT_MODES.AIR]: '✈️',
    [SHIPMENT_MODES.SEA]: '🚢',
    [SHIPMENT_MODES.ROAD]: '🚚'
  }
  return icons[mode] || '📦'
}
