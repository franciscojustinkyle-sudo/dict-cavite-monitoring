import { useCallback, useMemo, useRef, useState } from 'react'
import { MUNICIPALITIES } from '../data/municipalities.js'
 
const BOUNDS = { latMin: 14.0, latMax: 14.5, lngMin: 120.62, lngMax: 121.1 }
const K = 1400
const COS = Math.cos((14.3 * Math.PI) / 180)
const W = (BOUNDS.lngMax - BOUNDS.lngMin) * COS * K
const H = (BOUNDS.latMax - BOUNDS.latMin) * K
 
const MIN_ZOOM = 1
const MAX_ZOOM = 4
const ZOOM_STEP = 0.4
 
const toXY = (lat, lng) => ({
  x: (lng - BOUNDS.lngMin) * COS * K,
  y: (BOUNDS.latMax - lat) * K,
})
 
const radiusOf = (pop) => 5 + Math.sqrt(pop) / 55
 
const LATS = [14.1, 14.2, 14.3, 14.4]
const LNGS = [120.7, 120.8, 120.9, 121.0]
 
function clampPan(pan, zoom, width = W, height = H) {
  if (zoom <= 1) return { x: 0, y: 0 }
  const maxX = (width * (zoom - 1)) / 2
  const maxY = (height * (zoom - 1)) / 2
  return {
    x: Math.max(-maxX, Math.min(maxX, pan.x)),
    y: Math.max(-maxY, Math.min(maxY, pan.y)),
  }
}
 
function labelProps(side, ring) {
  switch (side) {
    case 'l':
      return { x: -(ring + 5), y: 0, anchor: 'end', dy: '0.35em' }
    case 't':
      return { x: 0, y: -(ring + 5), anchor: 'middle', dy: '0' }
    case 'b':
      return { x: 0, y: ring + 5, anchor: 'middle', dy: '0.8em' }
    default:
      return { x: ring + 5, y: 0, anchor: 'start', dy: '0.35em' }
  }
}
 
function Marker({ m, stat, selected, onSelect }) {
  const { x, y } = toXY(m.lat, m.lng)
  const r = radiusOf(m.pop)
  const ring = r + 5
  const circ = 2 * Math.PI * ring
  const label = labelProps(m.side, ring)
  const summary =
    stat.count === 0
      ? 'no projects'
      : `${stat.count} ${stat.count === 1 ? 'project' : 'projects'}, ${stat.avg}% average progress`
 
  const activate = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onSelect(m.id)
    }
  }
 
  return (
    <g
      className={`marker marker--${stat.health} ${selected ? 'is-selected' : ''}`}
      transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}
      tabIndex={0}
      role="button"
      aria-pressed={selected}
      aria-label={`${m.name}: ${summary}`}
      onClick={(e) => {
        e.stopPropagation()
        onSelect(m.id)
      }}
      onKeyDown={activate}
    >
      <title>{`${m.name}: ${summary}`}</title>
      {selected && <circle className="marker__sel" r={ring + 6} />}
      <circle className="marker__track" r={ring} />
      {stat.count > 0 && (
        <circle
          className="marker__ring"
          r={ring}
          strokeDasharray={`${(circ * stat.avg) / 100} ${circ}`}
          transform="rotate(-90)"
        />
      )}
      <circle className="marker__dot" r={r} />
      {stat.count > 0 && r >= 10 && (
        <text className="marker__count" textAnchor="middle" dy="0.35em">
          {stat.count}
        </text>
      )}
      <text
        className="marker__label"
        x={label.x}
        y={label.y}
        dy={label.dy}
        textAnchor={label.anchor}
      >
        {m.short}
      </text>
    </g>
  )
}
 
export default function CaviteMap({ projects = [], alerts = [], selectedId, onSelect }) {
  const [mode, setMode] = useState('vector') // 'vector' | 'live'
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
 
  const svgRef = useRef(null)
  const dragRef = useRef({ active: false, startX: 0, startY: 0, originX: 0, originY: 0, moved: false })
 
  const stats = useMemo(() => {
    const critical = new Set(
      alerts.filter((a) => a.severity === 'critical').map((a) => a.projectId)
    )
    const out = {}
    for (const m of MUNICIPALITIES) {
      const list = projects.filter((p) => p.municipalityId === m.id)
      const count = list.length
      const avg = count
        ? Math.round(list.reduce((t, p) => t + (Number(p.progress) || 0), 0) / count)
        : 0
      let health = 'ok'
      if (count === 0) health = 'none'
      else if (list.some((p) => critical.has(p.id))) health = 'alert'
      else if (list.every((p) => p.status === 'Completed')) health = 'done'
      out[m.id] = { count, avg, health }
    }
    return out
  }, [projects, alerts])
 
  const selectedMuni = useMemo(
    () => MUNICIPALITIES.find((m) => m.id === selectedId) || null,
    [selectedId]
  )
 

  const liveMapUrl = useMemo(() => {
    const lat = selectedMuni ? selectedMuni.lat : 14.245
    const lng = selectedMuni ? selectedMuni.lng : 120.878
    const delta = selectedMuni ? 0.045 : 0.24
    const bbox = `${(lng - delta).toFixed(4)},${(lat - delta * 0.75).toFixed(4)},${(
      lng + delta
    ).toFixed(4)},${(lat + delta * 0.75).toFixed(4)}`
    return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(
      bbox
    )}&layer=mapnik&marker=${lat.toFixed(4)}%2C${lng.toFixed(4)}`
  }, [selectedMuni])
 
  const setZoomLevel = useCallback((nextZoomRaw) => {
    const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number(nextZoomRaw.toFixed(2))))
    setZoom(nextZoom)
    setPan((prev) => clampPan(prev, nextZoom))
  }, [])
 
  const zoomIn = () => setZoomLevel(zoom + ZOOM_STEP)
  const zoomOut = () => setZoomLevel(zoom - ZOOM_STEP)
  const resetView = () => {
    setZoom(1)
    setPan({ x: 0, y: 0 })
  }
 
  const handleWheel = (e) => {
    e.preventDefault()
    const direction = e.deltaY < 0 ? ZOOM_STEP * 0.65 : -ZOOM_STEP * 0.65
    setZoomLevel(zoom + direction)
  }
 
  const handlePointerDown = (e) => {
    if (zoom <= 1) return
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      originX: pan.x,
      originY: pan.y,
      moved: false,
    }
    setIsDragging(true)
  }
 
  const handlePointerMove = (e) => {
    if (!dragRef.current.active || !svgRef.current) return
    const rect = svgRef.current.getBoundingClientRect()
    if (!rect.width || !rect.height) return
 
    const dxPx = e.clientX - dragRef.current.startX
    const dyPx = e.clientY - dragRef.current.startY
    if (Math.abs(dxPx) > 3 || Math.abs(dyPx) > 3) {
      dragRef.current.moved = true
    }
 
    const scaleX = W / rect.width
    const scaleY = H / rect.height
    const nextPan = clampPan(
      {
        x: dragRef.current.originX + dxPx * scaleX,
        y: dragRef.current.originY + dyPx * scaleY,
      },
      zoom
    )
    setPan(nextPan)
  }
 
  const handlePointerUp = () => {
    dragRef.current.active = false
    setIsDragging(false)
  }
 
  const centerX = W / 2
  const centerY = H / 2
  const viewportTransform = `translate(${(centerX + pan.x).toFixed(2)} ${(
    centerY + pan.y
  ).toFixed(2)}) scale(${zoom}) translate(${-centerX} ${-centerY})`
 
  return (
    <div className="map-wrap">
      <div className="map-controls" role="toolbar" aria-label="Map zoom and view controls">
        <div className="map-controls__group">
          <button
            type="button"
            className={`btn btn--small ${mode === 'vector' ? 'btn--primary' : ''}`}
            onClick={() => setMode('vector')}
          >
            Province Map
          </button>
          <button
            type="button"
            className={`btn btn--small ${mode === 'live' ? 'btn--primary' : ''}`}
            onClick={() => setMode('live')}
          >
            Live Map (OSM)
          </button>
        </div>
 
        {mode === 'vector' && (
          <div className="map-controls__group">
            <button
              type="button"
              className="btn btn--small"
              onClick={zoomOut}
              disabled={zoom <= MIN_ZOOM}
              aria-label="Zoom out"
              title="Zoom out"
            >
              −
            </button>
            <span className="map-controls__zoom num">{Math.round(zoom * 100)}%</span>
            <button
              type="button"
              className="btn btn--small"
              onClick={zoomIn}
              disabled={zoom >= MAX_ZOOM}
              aria-label="Zoom in"
              title="Zoom in"
            >
              +
            </button>
            <button
              type="button"
              className="btn btn--ghost btn--small"
              onClick={resetView}
              disabled={zoom === 1 && pan.x === 0 && pan.y === 0}
            >
              Reset
            </button>
          </div>
        )}
      </div>
 
      {mode === 'live' ? (
        <div className="live-map-box">
          <iframe
            title={
              selectedMuni
                ? `Live map of ${selectedMuni.name}, Cavite`
                : 'Live map of Cavite province'
            }
            src={liveMapUrl}
            className="live-map-iframe"
            loading="lazy"
          />
          <div className="live-map-caption small muted">
            {selectedMuni
              ? `Centered on ${selectedMuni.name} (${selectedMuni.lat.toFixed(4)}°N, ${selectedMuni.lng.toFixed(4)}°E). Select another municipality on the right or switch back to Province Map.`
              : 'Showing Cavite province via OpenStreetMap. Select a municipality to focus on its location.'}
          </div>
        </div>
      ) : (
        <svg
          ref={svgRef}
          className={`map ${zoom > 1 ? 'is-zoomed' : ''} ${isDragging ? 'is-dragging' : ''}`}
          viewBox={`0 0 ${W.toFixed(0)} ${H.toFixed(0)}`}
          role="group"
          aria-label="Map of Cavite cities and municipalities"
          onWheel={handleWheel}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
        >
          <g transform={viewportTransform}>
            <g className="map__grid" aria-hidden="true">
              {LATS.map((lat) => {
                const { y } = toXY(lat, BOUNDS.lngMin)
                return (
                  <g key={lat}>
                    <line x1="0" x2={W} y1={y} y2={y} />
                    <text x="6" y={y - 4}>
                      {lat.toFixed(1)}°N
                    </text>
                  </g>
                )
              })}
              {LNGS.map((lng) => {
                const { x } = toXY(BOUNDS.latMax, lng)
                return (
                  <g key={lng}>
                    <line x1={x} x2={x} y1="0" y2={H} />
                    <text x={x + 4} y={H - 6}>
                      {lng.toFixed(1)}°E
                    </text>
                  </g>
                )
              })}
              <text className="map__water" x="40" y="40">
                Manila Bay
              </text>
              <text className="map__water" x={W - 150} y={H - 28}>
                Taal Lake
              </text>
            </g>
 
            {MUNICIPALITIES.map((m) => (
              <Marker
                key={m.id}
                m={m}
                stat={stats[m.id]}
                selected={selectedId === m.id}
                onSelect={onSelect}
              />
            ))}
          </g>
        </svg>
      )}
 
      <ul className="legend" aria-label="Map legend">
        <li>
          <i className="legend__dot legend__dot--ok" />
          On track
        </li>
        <li>
          <i className="legend__dot legend__dot--alert" />
          Needs attention
        </li>
        <li>
          <i className="legend__dot legend__dot--done" />
          All completed
        </li>
        <li>
          <i className="legend__dot legend__dot--none" />
          No projects
        </li>
        <li className="legend__note">
          {mode === 'vector'
          ? 'Scroll or use + / - to zoom; drag when zoomed in to pan. Ring shows average progress; size shows population'
          : 'Live street map powered by OpenStreetMap.'}
        </li>
        </ul>
        </div>
        )
      }