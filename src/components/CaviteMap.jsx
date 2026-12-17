import { useEffect, useMemo, useRef, useState } from 'react'
import 'leaflet/dist/leaflet.css'
import L from '../lib/leafletConfig.js'
import { MUNICIPALITIES } from '../data/municipalities.js'

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character])
}

function getCoordinates(project) {
  if (project.latitude != null && project.longitude != null) {
    return [Number(project.latitude), Number(project.longitude)]
  }
  const municipality = MUNICIPALITIES.find((item) => item.id === project.municipalityId)
  return municipality ? [municipality.lat, municipality.lng] : null
}

function markerIcon(type) {
  const colors = { project: '#1854e6', infrastructure: '#157a4c', activity: '#c47f00' }
  return L.divIcon({
    className: 'leaflet-record-marker',
    html: `<span style="background:${colors[type]}"></span>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  })
}

export default function CaviteMap({
  projects = [],
  infrastructure = [],
  activities = [],
  selectedId,
  onSelect,
}) {
  const mapElementRef = useRef(null)
  const mapRef = useRef(null)
  const markersRef = useRef([])
  const userMarkerRef = useRef(null)
  const [query, setQuery] = useState('')
  const [recordType, setRecordType] = useState('all')
  const [projectStatus, setProjectStatus] = useState('')
  const [infrastructureType, setInfrastructureType] = useState('')
  const [activityType, setActivityType] = useState('')

  useEffect(() => {
    if (!mapElementRef.current || mapRef.current) return
    const map = L.map(mapElementRef.current, {
      center: [14.2456, 120.8786],
      zoom: 10,
      minZoom: 8,
      maxZoom: 19,
      scrollWheelZoom: true,
    })
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map)
    mapRef.current = map
    return () => {
      map.remove()
      mapRef.current = null
      markersRef.current = []
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    const element = mapElementRef.current
    if (!map || !element) return
    const observer = new ResizeObserver(() => map.invalidateSize())
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const records = useMemo(() => {
    const term = query.trim().toLowerCase()
    const output = []

    if (recordType === 'all' || recordType === 'projects') {
      projects
        .filter((project) => !projectStatus || project.status === projectStatus)
        .filter((project) => {
          if (!term) return true
          const municipality = MUNICIPALITIES.find((item) => item.id === project.municipalityId)?.name || ''
          return [project.name, project.location, project.description, municipality]
            .some((value) => String(value || '').toLowerCase().includes(term))
        })
        .forEach((project) => {
          const coordinates = getCoordinates(project)
          if (coordinates) output.push({ type: 'project', data: project, coordinates })
        })
    }

    if (recordType === 'all' || recordType === 'infrastructure') {
      infrastructure
        .filter((item) => !infrastructureType || item.type === infrastructureType)
        .filter((item) => !term || [item.name, item.address, item.description, item.type]
          .some((value) => String(value || '').toLowerCase().includes(term)))
        .forEach((item) => {
          if (item.latitude != null && item.longitude != null) {
            output.push({ type: 'infrastructure', data: item, coordinates: [Number(item.latitude), Number(item.longitude)] })
          }
        })
    }

    if (recordType === 'all' || recordType === 'activities') {
      activities
        .filter((item) => !activityType || item.type === activityType)
        .filter((item) => !term || [item.name, item.venue, item.description, item.type]
          .some((value) => String(value || '').toLowerCase().includes(term)))
        .forEach((item) => {
          if (item.latitude != null && item.longitude != null) {
            output.push({ type: 'activity', data: item, coordinates: [Number(item.latitude), Number(item.longitude)] })
          }
        })
    }
    return output
  }, [projects, infrastructure, activities, query, recordType, projectStatus, infrastructureType, activityType])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    markersRef.current.forEach((marker) => marker.remove())
    markersRef.current = []

    records.forEach(({ type, data, coordinates }) => {
      let popup
      if (type === 'project') {
        popup = `<div class="leaflet-record-popup">
          <strong>${escapeHtml(data.name)}</strong>
          <span>${escapeHtml(data.location || MUNICIPALITIES.find((item) => item.id === data.municipalityId)?.name || 'Cavite')}</span>
          <b>Status:</b> ${escapeHtml(data.status)}
          ${data.description ? `<p>${escapeHtml(data.description)}</p>` : ''}
          ${data.progress != null ? `<small>Progress: ${Number(data.progress) || 0}%</small>` : ''}
        </div>`
      } else if (type === 'infrastructure') {
        popup = `<div class="leaflet-record-popup">
          <strong>${escapeHtml(data.name)}</strong>
          <span>${escapeHtml(data.address)}</span>
          ${data.type ? `<b>Type:</b> ${escapeHtml(data.type)}<br>` : ''}
          ${data.status ? `<b>Status:</b> ${escapeHtml(data.status)}<br>` : ''}
          ${data.description ? `<p>${escapeHtml(data.description)}</p>` : ''}
        </div>`
      } else {
        popup = `<div class="leaflet-record-popup">
          <strong>${escapeHtml(data.name)}</strong>
          <span>${escapeHtml(data.venue)}</span>
          ${data.type ? `<b>Type:</b> ${escapeHtml(data.type)}<br>` : ''}
          ${data.status ? `<b>Status:</b> ${escapeHtml(data.status)}<br>` : ''}
          ${data.description ? `<p>${escapeHtml(data.description)}</p>` : ''}
        </div>`
      }

      const marker = L.marker(coordinates, { icon: markerIcon(type) })
        .addTo(map)
        .bindPopup(popup, { minWidth: 220, maxWidth: 300 })
      if (type === 'project') marker.on('click', () => onSelect?.(data.municipalityId))
      markersRef.current.push(marker)
    })

    if (markersRef.current.length > 0) {
      const bounds = L.featureGroup(markersRef.current).getBounds()
      if (bounds.isValid()) map.fitBounds(bounds, { padding: [30, 30], maxZoom: 13 })
    }
  }, [records, onSelect])

  useEffect(() => {
    if (!selectedId) return
    const municipality = MUNICIPALITIES.find((item) => item.id === selectedId)
    if (municipality) mapRef.current?.flyTo([municipality.lat, municipality.lng], 13, { duration: 0.6 })
  }, [selectedId])

  const locateUser = () => {
    if (!navigator.geolocation) return
    navigator.geolocation.getCurrentPosition((position) => {
      const map = mapRef.current
      if (!map) return
      const coordinates = [position.coords.latitude, position.coords.longitude]
      if (userMarkerRef.current) userMarkerRef.current.remove()
      userMarkerRef.current = L.circleMarker(coordinates, {
        radius: 8,
        color: '#ffffff',
        weight: 3,
        fillColor: '#2f80ed',
        fillOpacity: 1,
      }).addTo(map).bindPopup('Your current location')
      map.flyTo(coordinates, 14)
    })
  }

  const projectStatuses = [...new Set(projects.map((item) => item.status).filter(Boolean))]
  const infrastructureTypes = [...new Set(infrastructure.map((item) => item.type).filter(Boolean))]
  const activityTypes = [...new Set(activities.map((item) => item.type).filter(Boolean))]

  return (
    <div className="map-wrap">
      <div className="map-toolbar">
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)}
          placeholder="Search name or location" aria-label="Search map records" />
        <select value={recordType} onChange={(event) => setRecordType(event.target.value)} aria-label="Record type">
          <option value="all">Show all</option>
          <option value="projects">Projects only</option>
          <option value="infrastructure">Infrastructure only</option>
          <option value="activities">Activities only</option>
        </select>
        <select value={projectStatus} onChange={(event) => setProjectStatus(event.target.value)} aria-label="Project status">
          <option value="">All project statuses</option>
          {projectStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
        </select>
        <select value={infrastructureType} onChange={(event) => setInfrastructureType(event.target.value)} aria-label="Infrastructure type">
          <option value="">All infrastructure types</option>
          {infrastructureTypes.map((type) => <option key={type} value={type}>{type}</option>)}
        </select>
        <select value={activityType} onChange={(event) => setActivityType(event.target.value)} aria-label="Activity type">
          <option value="">All activity types</option>
          {activityTypes.map((type) => <option key={type} value={type}>{type}</option>)}
        </select>
        <button type="button" className="btn btn--small" onClick={locateUser}>My location</button>
      </div>
      <div ref={mapElementRef} className="leaflet-cavite-map" aria-label="Leaflet map of Cavite" />
      <ul className="legend" aria-label="Map legend">
        <li><i className="legend__dot legend__dot--project" />Projects</li>
        <li><i className="legend__dot legend__dot--infrastructure" />Infrastructure</li>
        <li><i className="legend__dot legend__dot--activity" />Activities</li>
      </ul>
    </div>
  )
}
