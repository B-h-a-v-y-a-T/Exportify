import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  MapPin, Ship, Plane, Truck, Package, Clock, Shield, ShieldAlert, ShieldCheck,
  AlertTriangle, CheckCircle2, Circle, ArrowRight, ToggleLeft, ToggleRight,
  Navigation, Anchor, ChevronRight, ChevronDown, Activity, Globe2, X, Eye, EyeOff,
  Info, Zap, RefreshCw
} from 'lucide-react'
import {
  SHIPMENT_STAGES, SHIPMENT_MODES, determineShipmentMode,
  calculateETA, getStageProgress, formatETA, getShipmentIcon
} from '../../services/shipmentSimulation'
import {
  RISK_LEVELS, RISK_ZONES, getRiskColor, assessRouteRisk,
  MAJOR_PORTS, generateSeaRouteWaypoints
} from '../../services/geopoliticalRisk'
import {
  getTrades, TRADE_STATUS, DEAL_OUTCOME, formatCurrency
} from '../../services/tradeTrackerService'

// Leaflet imports
import { MapContainer, TileLayer, Marker, Polyline, Circle as LCircle, Popup, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

// ─── Fix default Leaflet marker icons (broken in bundlers) ────────────────────
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

// ─── Tile layer options (Map / Satellite) ────────────────────────────────────
const TILE_LAYERS = {
  map: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19,
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; <a href="https://www.esri.com/">Esri</a> &mdash; Source: Esri, Maxar, Earthstar',
    maxZoom: 18,
  },
}

// ─── Custom marker icons ──────────────────────────────────────────────────────
function createCircleIcon(color, size = 16) {
  return L.divIcon({
    className: '',
    html: `<div style="width:${size}px;height:${size}px;border-radius:50%;background:${color};border:2.5px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,0.4);"></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  })
}

function createCargoIcon(mode) {
  const emoji = mode === SHIPMENT_MODES.AIR ? '✈️' : mode === SHIPMENT_MODES.SEA ? '🚢' : '🚛'
  return L.divIcon({
    className: '',
    html: `<div style="width:30px;height:30px;border-radius:50%;background:#fff;border:2.5px solid #1a73e8;display:flex;align-items:center;justify-content:center;font-size:15px;box-shadow:0 2px 6px rgba(0,0,0,0.3);">${emoji}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  })
}

function createWaypointIcon() {
  return L.divIcon({
    className: '',
    html: `<div style="width:10px;height:10px;border-radius:50%;background:#1a73e8;border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,0.3);"></div>`,
    iconSize: [10, 10],
    iconAnchor: [5, 5],
  })
}

// ─── Country coordinates for map placement ────────────────────────────────────
const COUNTRY_COORDS = {
  'India': { lat: 20.5937, lng: 78.9629 },
  'USA': { lat: 37.0902, lng: -95.7129 },
  'Germany': { lat: 51.1657, lng: 10.4515 },
  'Japan': { lat: 36.2048, lng: 138.2529 },
  'China': { lat: 35.8617, lng: 104.1954 },
  'UAE': { lat: 23.4241, lng: 53.8478 },
  'UK': { lat: 55.3781, lng: -3.4360 },
  'Singapore': { lat: 1.3521, lng: 103.8198 },
  'France': { lat: 46.2276, lng: 2.2137 },
  'Canada': { lat: 56.1304, lng: -106.3468 },
  'South Korea': { lat: 35.9078, lng: 127.7669 },
  'Netherlands': { lat: 52.1326, lng: 5.2913 },
  'Italy': { lat: 41.8719, lng: 12.5674 },
  'Brazil': { lat: -14.2350, lng: -51.9253 },
  'Australia': { lat: -25.2744, lng: 133.7751 },
  'Unknown': { lat: 20.0, lng: 0.0 }
}

const EXPORTER_ORIGIN = { country: 'India', ...COUNTRY_COORDS['India'] }

// ─── Haversine distance (km) ──────────────────────────────────────────────────
function haversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLon / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

// ─── Interpolate point along great circle ─────────────────────────────────────
function interpolateGreatCircle(lat1, lng1, lat2, lng2, fraction) {
  const toRad = d => (d * Math.PI) / 180
  const toDeg = r => (r * 180) / Math.PI
  const p1 = toRad(lat1), l1 = toRad(lng1)
  const p2 = toRad(lat2), l2 = toRad(lng2)
  const d = 2 * Math.asin(Math.sqrt(
    Math.sin((p2 - p1) / 2) ** 2 +
    Math.cos(p1) * Math.cos(p2) * Math.sin((l2 - l1) / 2) ** 2
  ))
  if (d === 0) return { lat: lat1, lng: lng1 }
  const A = Math.sin((1 - fraction) * d) / Math.sin(d)
  const B = Math.sin(fraction * d) / Math.sin(d)
  const x = A * Math.cos(p1) * Math.cos(l1) + B * Math.cos(p2) * Math.cos(l2)
  const y = A * Math.cos(p1) * Math.sin(l1) + B * Math.cos(p2) * Math.sin(l2)
  const z = A * Math.sin(p1) + B * Math.sin(p2)
  return { lat: toDeg(Math.atan2(z, Math.sqrt(x * x + y * y))), lng: toDeg(Math.atan2(y, x)) }
}

// ─── Generate curved sea path points ──────────────────────────────────────────
function generateCurvedPath(waypoints, pointsPerSeg = 30) {
  const pts = []
  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i], b = waypoints[i + 1]
    for (let j = 0; j <= pointsPerSeg; j++) {
      const t = j / pointsPerSeg
      pts.push(interpolateGreatCircle(a.lat, a.lng, b.lat, b.lng, t))
    }
  }
  return pts
}

// ─── Mode icon component ─────────────────────────────────────────────────────
const ModeIcon = ({ mode, className = 'w-5 h-5' }) => {
  switch (mode) {
    case SHIPMENT_MODES.AIR: return <Plane className={className} />
    case SHIPMENT_MODES.SEA: return <Ship className={className} />
    case SHIPMENT_MODES.ROAD: return <Truck className={className} />
    default: return <Package className={className} />
  }
}

// ─── Risk badge component ─────────────────────────────────────────────────────
const RiskBadge = ({ level, small = false }) => {
  const colors = {
    [RISK_LEVELS.LOW]: 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30',
    [RISK_LEVELS.MODERATE]: 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30',
    [RISK_LEVELS.HIGH]: 'bg-red-100 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-red-400 dark:border-red-500/30',
  }
  const icons = {
    [RISK_LEVELS.LOW]: <ShieldCheck className={small ? 'w-3 h-3' : 'w-4 h-4'} />,
    [RISK_LEVELS.MODERATE]: <Shield className={small ? 'w-3 h-3' : 'w-4 h-4'} />,
    [RISK_LEVELS.HIGH]: <ShieldAlert className={small ? 'w-3 h-3' : 'w-4 h-4'} />,
  }
  return (
    <span className={`inline-flex items-center gap-1 border rounded-full font-medium
       ${small ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs'} ${colors[level] || colors[RISK_LEVELS.LOW]}`}>
      {icons[level]} {level}
    </span>
  )
}

// ─── Stage status icon ────────────────────────────────────────────────────────
const StageIcon = ({ stage, currentStage }) => {
  const stages = Object.values(SHIPMENT_STAGES)
  const idx = stages.indexOf(stage)
  const curIdx = stages.indexOf(currentStage)
  if (idx < curIdx) return <CheckCircle2 className="w-4 h-4 text-emerald-500" />
  if (idx === curIdx) return <Activity className="w-4 h-4 text-cyan-500 animate-pulse" />
  return <Circle className="w-4 h-4 text-gray-300 dark:text-gray-600" />
}

// ─── Leaflet helper: fit map bounds when deal changes ─────────────────────────
const MapUpdater = ({ origin, dest }) => {
  const map = useMap()
  useEffect(() => {
    if (!origin || !dest) return
    const bounds = L.latLngBounds([
      [origin.lat, origin.lng],
      [dest.lat, dest.lng]
    ])
    map.fitBounds(bounds, { padding: [60, 60], maxZoom: 6 })
  }, [origin, dest, map])
  return null
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════
const TradeRouteMap = ({ dataset }) => {
  // ── State ──
  const [confirmedDeals, setConfirmedDeals] = useState([])
  const [selectedDeal, setSelectedDeal] = useState(null)
  const [shipmentState, setShipmentState] = useState(null)
  const [cargoProgress, setCargoProgress] = useState(0)
  const [riskOverlayOn, setRiskOverlayOn] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [loading, setLoading] = useState(true)
  const [tileMode, setTileMode] = useState('map') // 'map' | 'satellite'

  // Track cargo position for animated marker
  const [cargoPos, setCargoPos] = useState(null)

  // Refs for simulation
  const routePathRef = useRef([])
  const animFrameRef = useRef(null)
  const simulatorIntervalRef = useRef(null)

  // ── Load confirmed deals ──
  useEffect(() => {
    const trades = getTrades()
    const confirmed = trades
      .filter(t => t.status === TRADE_STATUS.ACCEPTED && t.outcome === DEAL_OUTCOME.WON)
      .slice(0, 20)
      .map(t => {
        const dest = COUNTRY_COORDS[t.country] || COUNTRY_COORDS['Unknown']
        const dist = haversineDistance(EXPORTER_ORIGIN.lat, EXPORTER_ORIGIN.lng, dest.lat, dest.lng)
        const mode = determineShipmentMode(dist, EXPORTER_ORIGIN.country, t.country)
        const eta = calculateETA(mode, dist)
        const risk = assessRouteRisk(EXPORTER_ORIGIN.lat, EXPORTER_ORIGIN.lng, dest.lat, dest.lng)
        const seaWaypoints = mode === SHIPMENT_MODES.SEA
          ? generateSeaRouteWaypoints(EXPORTER_ORIGIN.country, t.country)
          : null
        return { ...t, dest, distance: Math.round(dist), mode, eta, risk, seaWaypoints }
      })
    setConfirmedDeals(confirmed)
    if (confirmed.length > 0) setSelectedDeal(confirmed[0])
    setLoading(false)
  }, [dataset])

  // ── Build route path when deal changes ──
  useEffect(() => {
    if (!selectedDeal) return
    const origin = { lat: EXPORTER_ORIGIN.lat, lng: EXPORTER_ORIGIN.lng }
    const dest = { lat: selectedDeal.dest.lat, lng: selectedDeal.dest.lng }

    let pathCoords = []
    if (selectedDeal.mode === SHIPMENT_MODES.SEA && selectedDeal.seaWaypoints) {
      pathCoords = generateCurvedPath(selectedDeal.seaWaypoints)
    } else {
      for (let i = 0; i <= 50; i++) {
        pathCoords.push(interpolateGreatCircle(origin.lat, origin.lng, dest.lat, dest.lng, i / 50))
      }
    }
    routePathRef.current = pathCoords
    setCargoPos(pathCoords[0] || origin)
  }, [selectedDeal])

  // ── Shipment simulation ──
  useEffect(() => {
    if (!selectedDeal) return

    // Reset
    setCargoProgress(0)
    const stages = Object.values(SHIPMENT_STAGES)
    let stageIdx = 0

    const initialState = {
      stage: stages[0],
      progress: getStageProgress(stages[0]),
      eta: selectedDeal.eta,
      history: [{
        stage: stages[0],
        timestamp: new Date(),
        message: 'Order confirmed and payment verified'
      }]
    }
    setShipmentState(initialState)

    // Advance stage every 8 seconds for demo
    simulatorIntervalRef.current = setInterval(() => {
      if (stageIdx < stages.length - 1) {
        stageIdx++
        const stage = stages[stageIdx]
        const progress = getStageProgress(stage)
        setShipmentState(prev => ({
          ...prev,
          stage,
          progress,
          history: [...(prev?.history || []), {
            stage,
            timestamp: new Date(),
            message: getStageMessage(stage, selectedDeal.mode)
          }]
        }))
      } else {
        clearInterval(simulatorIntervalRef.current)
      }
    }, 8000)

    return () => {
      if (simulatorIntervalRef.current) clearInterval(simulatorIntervalRef.current)
    }
  }, [selectedDeal])

  // ── Cargo animation (runs on requestAnimationFrame) ──
  useEffect(() => {
    if (!selectedDeal || !shipmentState) return

    const targetProgress = shipmentState.progress / 100
    let currentProgress = cargoProgress / 100

    const animate = () => {
      const diff = targetProgress - currentProgress
      if (Math.abs(diff) < 0.001) {
        currentProgress = targetProgress
      } else {
        currentProgress += diff * 0.02
      }

      setCargoProgress(currentProgress * 100)

      // Update cargo position on route
      if (routePathRef.current.length > 0) {
        const idx = Math.min(
          Math.floor(currentProgress * (routePathRef.current.length - 1)),
          routePathRef.current.length - 1
        )
        const pt = routePathRef.current[idx]
        if (pt) setCargoPos({ lat: pt.lat, lng: pt.lng })
      }

      if (Math.abs(targetProgress - currentProgress) > 0.001) {
        animFrameRef.current = requestAnimationFrame(animate)
      }
    }

    animFrameRef.current = requestAnimationFrame(animate)

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
    }
  }, [shipmentState?.progress])

  // ── Cleanup ──
  useEffect(() => {
    return () => {
      if (simulatorIntervalRef.current) clearInterval(simulatorIntervalRef.current)
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
    }
  }, [])

  // ── Memoised route risk for selected deal ──
  const selectedRisk = useMemo(() => {
    if (!selectedDeal) return { level: RISK_LEVELS.LOW, zones: [] }
    return selectedDeal.risk
  }, [selectedDeal])

  // ── Route polyline positions ──
  const routePositions = useMemo(() => {
    return routePathRef.current.map(p => [p.lat, p.lng])
  }, [selectedDeal, routePathRef.current.length])

  // ── Route color (Google Maps style blue tones) ──
  const routeColor = useMemo(() => {
    if (!selectedDeal) return '#4285f4'
    return selectedDeal.mode === SHIPMENT_MODES.SEA ? '#1a73e8' :
           selectedDeal.mode === SHIPMENT_MODES.AIR ? '#7b1fa2' : '#0d652d'
  }, [selectedDeal])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-500 dark:text-gray-400">Loading confirmed deals...</p>
        </div>
      </div>
    )
  }

  if (confirmedDeals.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Trade Route Intelligence</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">Track shipments for confirmed deals</p>
        </div>
        <div className="glass rounded-2xl p-12 border border-gray-200 dark:border-white/10 text-center">
          <Globe2 className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-2">No Confirmed Deals Yet</h2>
          <p className="text-gray-500 dark:text-gray-400 max-w-md mx-auto">
            Once you have won deals in TradeTracker, they&apos;ll appear here with shipment tracking, route visualization, and risk intelligence.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Trade Route Intelligence</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Real-time shipment tracking &amp; geo-risk for confirmed deals</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-500 dark:text-gray-400">{confirmedDeals.length} active shipments</span>
          <button
            onClick={() => setRiskOverlayOn(!riskOverlayOn)}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-all border
              ${riskOverlayOn
                ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-red-400 dark:border-red-500/30'
                : 'bg-white text-gray-700 border-gray-200 dark:bg-white/5 dark:text-gray-300 dark:border-white/10'
              }`}
          >
            {riskOverlayOn ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            {riskOverlayOn ? 'Hide' : 'Show'} Risk Zones
          </button>
        </div>
      </div>

      {/* ── Top Info Bar ── */}
      {selectedDeal && shipmentState && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass rounded-2xl p-4 border border-gray-200 dark:border-white/10"
        >
          <div className="flex items-center justify-between flex-wrap gap-4">
            {/* Shipment Mode */}
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                selectedDeal.mode === SHIPMENT_MODES.SEA ? 'bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400' :
                selectedDeal.mode === SHIPMENT_MODES.AIR ? 'bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400' :
                'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'
              }`}>
                <ModeIcon mode={selectedDeal.mode} />
              </div>
              <div>
                <div className="text-xs text-gray-500 dark:text-gray-400">Mode</div>
                <div className="text-sm font-bold text-gray-900 dark:text-gray-100">{selectedDeal.mode} Freight</div>
              </div>
            </div>

            <div className="h-8 w-px bg-gray-200 dark:bg-white/10 hidden sm:block" />

            {/* Route */}
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-cyan-500" />
              <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">{EXPORTER_ORIGIN.country}</span>
              <ArrowRight className="w-4 h-4 text-gray-400" />
              <MapPin className="w-4 h-4 text-rose-500" />
              <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">{selectedDeal.country}</span>
            </div>

            <div className="h-8 w-px bg-gray-200 dark:bg-white/10 hidden sm:block" />

            {/* Distance */}
            <div>
              <div className="text-xs text-gray-500 dark:text-gray-400">Distance</div>
              <div className="text-sm font-bold text-gray-900 dark:text-gray-100">{selectedDeal.distance.toLocaleString()} km</div>
            </div>

            <div className="h-8 w-px bg-gray-200 dark:bg-white/10 hidden sm:block" />

            {/* ETA */}
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-500" />
              <div>
                <div className="text-xs text-gray-500 dark:text-gray-400">ETA</div>
                <div className="text-sm font-bold text-gray-900 dark:text-gray-100">{formatETA(selectedDeal.eta)}</div>
              </div>
            </div>

            <div className="h-8 w-px bg-gray-200 dark:bg-white/10 hidden sm:block" />

            {/* Risk */}
            <RiskBadge level={selectedRisk.level} />

            <div className="h-8 w-px bg-gray-200 dark:bg-white/10 hidden sm:block" />

            {/* Status */}
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse" />
              <span className="text-sm font-semibold text-cyan-600 dark:text-cyan-400">{shipmentState.stage}</span>
            </div>
          </div>

          {/* Progress bar */}
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mb-1.5">
              <span>Shipment Progress</span>
              <span>{Math.round(cargoProgress)}%</span>
            </div>
            <div className="h-2 bg-gray-200 dark:bg-white/10 rounded-full overflow-hidden">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-blue-500"
                style={{ width: `${cargoProgress}%` }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
              />
            </div>
            <div className="flex justify-between mt-1">
              {Object.values(SHIPMENT_STAGES).map((stage, i) => {
                const stages = Object.values(SHIPMENT_STAGES)
                return (
                  <div key={stage} className="text-[9px] text-gray-400 dark:text-gray-500"
                    style={{ width: i === 0 || i === stages.length - 1 ? 'auto' : '0', textAlign: i === 0 ? 'left' : i === stages.length - 1 ? 'right' : 'center' }}>
                    {i === 0 || i === stages.length - 1 ? stage : ''}
                  </div>
                )
              })}
            </div>
          </div>
        </motion.div>
      )}

      {/* ── Main Layout: Map + Sidebar ── */}
      <div className="flex gap-4">
        {/* Map area */}
        <div className="flex-1 min-w-0">
          <div className="glass rounded-2xl border border-gray-200 dark:border-white/10 overflow-hidden">
            {/* Map */}
            <div className="w-full h-[500px] relative">
              {/* ── Map / Satellite toggle (Google Maps style) ── */}
              <div className="absolute top-2.5 left-2.5 z-[1000] flex rounded-md shadow-md overflow-hidden border border-gray-300 bg-white">
                <button
                  onClick={() => setTileMode('map')}
                  className={`px-3.5 py-1.5 text-sm font-medium transition-colors ${
                    tileMode === 'map'
                      ? 'bg-white text-gray-900 font-bold'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  Map
                </button>
                <button
                  onClick={() => setTileMode('satellite')}
                  className={`px-3.5 py-1.5 text-sm font-medium transition-colors border-l border-gray-300 ${
                    tileMode === 'satellite'
                      ? 'bg-white text-gray-900 font-bold'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  Satellite
                </button>
              </div>

              {selectedDeal && (
                <MapContainer
                  center={[
                    (EXPORTER_ORIGIN.lat + selectedDeal.dest.lat) / 2,
                    (EXPORTER_ORIGIN.lng + selectedDeal.dest.lng) / 2
                  ]}
                  zoom={3}
                  className="w-full h-full z-0"
                  style={{ background: '#e8e4d8' }}
                  zoomControl={true}
                  scrollWheelZoom={true}
                >
                  {/* Map tiles - OpenStreetMap (bright) or ESRI Satellite */}
                  <TileLayer
                    key={tileMode}
                    attribution={TILE_LAYERS[tileMode].attribution}
                    url={TILE_LAYERS[tileMode].url}
                    maxZoom={TILE_LAYERS[tileMode].maxZoom}
                  />

                  {/* Fit bounds to route */}
                  <MapUpdater
                    origin={{ lat: EXPORTER_ORIGIN.lat, lng: EXPORTER_ORIGIN.lng }}
                    dest={{ lat: selectedDeal.dest.lat, lng: selectedDeal.dest.lng }}
                  />

                  {/* Route polyline */}
                  {routePositions.length > 0 && (
                    <Polyline
                      positions={routePositions}
                      pathOptions={{
                        color: routeColor,
                        weight: 3,
                        opacity: 0.8,
                        dashArray: selectedDeal.mode === SHIPMENT_MODES.SEA ? '8 4' : null,
                      }}
                    />
                  )}

                  {/* Origin marker */}
                  <Marker
                    position={[EXPORTER_ORIGIN.lat, EXPORTER_ORIGIN.lng]}
                    icon={createCircleIcon('#ea4335', 18)}
                  >
                    <Popup>
                      <div className="font-semibold">Origin: {EXPORTER_ORIGIN.country}</div>
                    </Popup>
                  </Marker>

                  {/* Destination marker */}
                  <Marker
                    position={[selectedDeal.dest.lat, selectedDeal.dest.lng]}
                    icon={createCircleIcon('#1a73e8', 18)}
                  >
                    <Popup>
                      <div className="font-semibold">Destination: {selectedDeal.country}</div>
                      <div className="text-xs text-gray-600">{selectedDeal.buyerName}</div>
                    </Popup>
                  </Marker>

                  {/* Sea waypoint markers */}
                  {selectedDeal.seaWaypoints && selectedDeal.seaWaypoints.length > 2 &&
                    selectedDeal.seaWaypoints.slice(1, -1).map((wp, i) => (
                      <Marker
                        key={`wp-${i}`}
                        position={[wp.lat, wp.lng]}
                        icon={createWaypointIcon()}
                      >
                        <Popup>
                          <div className="text-xs font-semibold">{wp.name}</div>
                          <div className="text-[10px] text-gray-500">Transit waypoint</div>
                        </Popup>
                      </Marker>
                    ))
                  }

                  {/* Moving cargo icon */}
                  {cargoPos && (
                    <Marker
                      position={[cargoPos.lat, cargoPos.lng]}
                      icon={createCargoIcon(selectedDeal.mode)}
                      zIndexOffset={1000}
                    >
                      <Popup>
                        <div className="font-semibold">{getShipmentIcon(selectedDeal.mode)} {selectedDeal.mode} Cargo</div>
                        <div className="text-xs">Progress: {Math.round(cargoProgress)}%</div>
                        <div className="text-xs text-gray-600">{shipmentState?.stage}</div>
                      </Popup>
                    </Marker>
                  )}

                  {/* Risk zone circles */}
                  {riskOverlayOn && RISK_ZONES.map(zone => {
                    const fillColor = zone.riskLevel === RISK_LEVELS.HIGH ? '#ef4444' :
                                      zone.riskLevel === RISK_LEVELS.MODERATE ? '#f59e0b' : '#10b981'
                    return (
                      <LCircle
                        key={zone.id}
                        center={[zone.center.lat, zone.center.lng]}
                        radius={zone.radius}
                        pathOptions={{
                          fillColor,
                          fillOpacity: zone.riskLevel === RISK_LEVELS.HIGH ? 0.25 : 0.15,
                          color: fillColor,
                          weight: 1.5,
                          opacity: 0.6,
                        }}
                      >
                        <Popup>
                          <div className="max-w-[220px]">
                            <div className="font-bold" style={{ color: fillColor }}>{zone.name}</div>
                            <div className="text-xs mt-1 space-y-0.5">
                              <div>Political Instability: <b>{zone.politicalInstability}%</b></div>
                              <div>Trade Restrictions: <b>{zone.tradeRestrictions}%</b></div>
                              <div>Sanctions: <b>{zone.sanctions ? 'Active ⚠️' : 'None'}</b></div>
                              <div>Port Congestion: <b>{zone.portCongestion}%</b></div>
                            </div>
                            <div className="text-[11px] mt-1 text-gray-500">{zone.details}</div>
                          </div>
                        </Popup>
                      </LCircle>
                    )
                  })}
                </MapContainer>
              )}
            </div>

            {/* Deal selector strip */}
            <div className="p-3 border-t border-gray-200 dark:border-white/10 overflow-x-auto">
              <div className="flex gap-2 min-w-max">
                {confirmedDeals.map(deal => (
                  <button
                    key={deal.id}
                    onClick={() => setSelectedDeal(deal)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm transition-all border whitespace-nowrap
                      ${selectedDeal?.id === deal.id
                        ? 'bg-gradient-to-r from-cyan-500/20 to-blue-500/20 border-cyan-500/30 text-cyan-700 dark:text-cyan-400'
                        : 'bg-white dark:bg-white/5 border-gray-200 dark:border-white/10 text-gray-700 dark:text-gray-300 hover:border-cyan-500/30'
                      }`}
                  >
                    <ModeIcon mode={deal.mode} className="w-3.5 h-3.5" />
                    <span className="font-medium">{deal.buyerName?.slice(0, 18)}</span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">→ {deal.country}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ── Right Sidebar ── */}
        <AnimatePresence>
          {sidebarOpen && selectedDeal && shipmentState && (
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 30 }}
              className="w-80 shrink-0 space-y-4"
            >
              {/* Shipment Timeline */}
              <div className="glass rounded-2xl p-4 border border-gray-200 dark:border-white/10">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                    <Activity className="w-4 h-4 text-cyan-500" />
                    Shipment Timeline
                  </h3>
                  <span className="text-[10px] text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-white/5 px-2 py-0.5 rounded-full">
                    Live
                  </span>
                </div>

                <div className="space-y-0">
                  {Object.values(SHIPMENT_STAGES).map((stage, i) => {
                    const historyEntry = shipmentState.history?.find(h => h.stage === stage)
                    const isCompleted = shipmentState.history?.some(h => h.stage === stage)
                    const isCurrent = shipmentState.stage === stage
                    const isPending = !isCompleted && !isCurrent

                    return (
                      <div key={stage} className="flex gap-3">
                        {/* Timeline line */}
                        <div className="flex flex-col items-center">
                          <StageIcon stage={stage} currentStage={shipmentState.stage} />
                          {i < Object.values(SHIPMENT_STAGES).length - 1 && (
                            <div className={`w-0.5 h-8 my-1 ${isCompleted ? 'bg-emerald-400' : 'bg-gray-200 dark:bg-gray-700'}`} />
                          )}
                        </div>
                        {/* Content */}
                        <div className="pb-3 min-w-0">
                          <div className={`text-sm font-medium ${
                            isCurrent ? 'text-cyan-600 dark:text-cyan-400' :
                            isCompleted ? 'text-gray-900 dark:text-gray-100' :
                            'text-gray-400 dark:text-gray-500'
                          }`}>
                            {stage}
                          </div>
                          {historyEntry && (
                            <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                              {historyEntry.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              {' · '}
                              {historyEntry.message}
                            </div>
                          )}
                          {isPending && (
                            <div className="text-[11px] text-gray-400 dark:text-gray-600 mt-0.5 italic">Pending</div>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Cargo Details */}
              <div className="glass rounded-2xl p-4 border border-gray-200 dark:border-white/10">
                <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2 mb-3">
                  <Package className="w-4 h-4 text-amber-500" />
                  Shipment Details
                </h3>
                <div className="space-y-2">
                  <DetailRow label="Buyer" value={selectedDeal.buyerName} />
                  <DetailRow label="Industry" value={selectedDeal.industry} />
                  <DetailRow label="Deal Value" value={formatCurrency(selectedDeal.dealValue)} />
                  <DetailRow label="Confidence" value={`${selectedDeal.matchConfidence}%`} />
                  <DetailRow label="Cargo Type" value={`${selectedDeal.mode} ${getShipmentIcon(selectedDeal.mode)}`} />
                  {selectedDeal.seaWaypoints && selectedDeal.seaWaypoints.length > 2 && (
                    <DetailRow label="Transit Via" value={selectedDeal.seaWaypoints.slice(1, -1).map(w => w.name).join(', ')} />
                  )}
                </div>
              </div>

              {/* Geo-Risk Summary */}
              <div className="glass rounded-2xl p-4 border border-gray-200 dark:border-white/10">
                <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2 mb-3">
                  <Shield className="w-4 h-4 text-rose-500" />
                  Route Risk Assessment
                </h3>

                <div className="flex items-center gap-2 mb-3">
                  <RiskBadge level={selectedRisk.level} />
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {selectedRisk.zones.length > 0
                      ? `${selectedRisk.zones.length} risk zone${selectedRisk.zones.length > 1 ? 's' : ''} detected`
                      : 'No risk zones on route'}
                  </span>
                </div>

                {selectedRisk.zones.length > 0 ? (
                  <div className="space-y-2">
                    {selectedRisk.zones.map(zone => (
                      <div key={zone.id} className="p-2.5 rounded-lg bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/5">
                        <div className="flex items-center gap-2 mb-1">
                          <RiskBadge level={zone.riskLevel} small />
                          <span className="text-xs font-semibold text-gray-900 dark:text-gray-100">{zone.name}</span>
                        </div>
                        <div className="grid grid-cols-2 gap-1 text-[10px] text-gray-500 dark:text-gray-400">
                          <span>Instability: {zone.politicalInstability}%</span>
                          <span>Restrictions: {zone.tradeRestrictions}%</span>
                          <span>Sanctions: {zone.sanctions ? '⚠ Active' : 'None'}</span>
                          <span>Port Load: {zone.portCongestion}%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-100 dark:border-emerald-500/20">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">Route is clear of major risk zones</span>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

// ─── Detail Row sub-component ─────────────────────────────────────────────────
const DetailRow = ({ label, value }) => (
  <div className="flex items-center justify-between py-1.5 border-b border-gray-100 dark:border-white/5 last:border-0">
    <span className="text-xs text-gray-500 dark:text-gray-400">{label}</span>
    <span className="text-xs font-semibold text-gray-900 dark:text-gray-100 text-right max-w-[180px] truncate">{value}</span>
  </div>
)

// ─── Stage message helper ─────────────────────────────────────────────────────
function getStageMessage(stage, mode) {
  const messages = {
    [SHIPMENT_STAGES.ORDER_CONFIRMED]: 'Order confirmed and payment verified',
    [SHIPMENT_STAGES.DISPATCHED]: `Shipment dispatched via ${mode} freight carrier`,
    [SHIPMENT_STAGES.IN_TRANSIT]: `Cargo is in transit via ${mode.toLowerCase()} route`,
    [SHIPMENT_STAGES.CUSTOMS_CLEARANCE]: 'Customs documentation processing and clearance',
    [SHIPMENT_STAGES.OUT_FOR_DELIVERY]: 'Cleared customs — out for final delivery',
    [SHIPMENT_STAGES.DELIVERED]: 'Successfully delivered to buyer destination',
  }
  return messages[stage] || 'Status update'
}

export default TradeRouteMap
