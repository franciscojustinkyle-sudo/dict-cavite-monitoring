import { useEffect, useMemo, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";
import { MUNICIPALITIES } from "../data/municipalities.js";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

function escapeHtml(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character],
  );
}

export default function CaviteMap({
  projects = [],
  infrastructure = [],
  activities = [],
  alerts = [],
  selectedId,
  onSelect,
}) {
  const mapElementRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef({});
  const recordLayerRef = useRef(null);

  const stats = useMemo(() => {
    const criticalProjectIds = new Set(
      alerts
        .filter((alert) => alert.severity === "critical")
        .map((alert) => alert.projectId),
    );

    const result = {};
    for (const municipality of MUNICIPALITIES) {
      const municipalityProjects = projects.filter(
        (project) => project.municipalityId === municipality.id,
      );
      const count = municipalityProjects.length;
      const average = count
        ? Math.round(
            municipalityProjects.reduce(
              (total, project) => total + (Number(project.progress) || 0),
              0,
            ) / count,
          )
        : 0;

      let health = "none";
      if (
        municipalityProjects.some((project) =>
          criticalProjectIds.has(project.id),
        )
      ) {
        health = "alert";
      } else if (
        count > 0 &&
        municipalityProjects.every((project) => project.status === "Completed")
      ) {
        health = "done";
      } else if (count > 0) {
        health = "ok";
      }

      result[municipality.id] = { count, average, health };
      result[municipality.id].projects = municipalityProjects;
    }
    return result;
  }, [projects, alerts]);

  useEffect(() => {
    if (!mapElementRef.current || mapRef.current) return;

    const map = L.map(mapElementRef.current, {
      center: [14.2456, 120.8786],
      zoom: 10,
      minZoom: 8,
      maxZoom: 18,
      scrollWheelZoom: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    mapRef.current = map;
    recordLayerRef.current = L.layerGroup().addTo(map);

    return () => {
      map.remove();
      mapRef.current = null;
      markersRef.current = {};
      recordLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const layer = recordLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    const records = [
      ...projects
        .filter((record) => record.latitude != null && record.longitude != null)
        .map((record) => ({ ...record, recordType: "Project" })),
      ...infrastructure.map((record) => ({
        ...record,
        recordType: "Infrastructure",
      })),
      ...activities.map((record) => ({ ...record, recordType: "Activity" })),
    ];

    records.forEach((record) => {
      const latitude = Number(record.latitude);
      const longitude = Number(record.longitude);
      if (
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude) ||
        latitude < -90 ||
        latitude > 90 ||
        longitude < -180 ||
        longitude > 180
      )
        return;

      const location =
        record.location ||
        record.address ||
        record.venue ||
        MUNICIPALITIES.find(
          (municipality) => municipality.id === record.municipalityId,
        )?.name ||
        "";
      const color =
        record.recordType === "Project"
          ? "#1854e6"
          : record.recordType === "Infrastructure"
            ? "#157a4c"
            : "#c47f00";
      const popup = `<div class="leaflet-project-popup">
        <strong>${escapeHtml(record.name)}</strong>
        <span class="leaflet-project-location">${escapeHtml(location)}</span>
        ${record.type || record.category ? `<span>${escapeHtml(record.type || record.category)}</span>` : ""}
        ${record.status ? `<span>Status: ${escapeHtml(record.status)}</span>` : ""}
        ${record.recordType === "Project" ? `<span>Progress: ${Number(record.progress) || 0}%</span>` : ""}
        ${record.description ? `<p>${escapeHtml(record.description)}</p>` : ""}
      </div>`;

      L.circleMarker([latitude, longitude], {
        radius: 8,
        color: "#ffffff",
        weight: 2,
        fillColor: color,
        fillOpacity: 0.95,
      })
        .bindPopup(popup, { minWidth: 200, maxWidth: 300 })
        .addTo(layer);
    });
  }, [projects, infrastructure, activities]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    MUNICIPALITIES.forEach((municipality) => {
      const stat = stats[municipality.id];
      const color =
        stat.health === "alert"
          ? "#be1e2d"
          : stat.health === "done"
            ? "#157a4c"
            : stat.health === "ok"
              ? "#1854e6"
              : "#52627a";
      const size = municipality.id === selectedId ? 38 : 30;

      const icon = L.divIcon({
        className: "leaflet-cavite-marker",
        html: `<span style="
          display:grid;
          width:${size}px;
          height:${size}px;
          place-items:center;
          border-radius:50%;
          background:${color};
          border:3px solid #fff;
          box-shadow:0 2px 8px rgba(0,33,102,.38);
          color:#fff;
          font:700 12px system-ui;
          ${municipality.id === selectedId ? "outline:4px solid rgba(24,84,230,.28);" : ""}
        ">${stat.count}</span>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      });

      let marker = markersRef.current[municipality.id];
      if (!marker) {
        marker = L.marker([municipality.lat, municipality.lng], { icon });
        marker.on("click", () => onSelect?.(municipality.id));
        marker.addTo(map);
        markersRef.current[municipality.id] = marker;
      } else {
        marker.setIcon(icon);
      }

      marker.unbindTooltip();
      marker.bindTooltip(
        `<strong>${municipality.name}</strong><br>${stat.count} project${stat.count === 1 ? "" : "s"} · ${stat.average}% average`,
        { direction: "top", offset: [0, -(size / 2)] },
      );

      const projectItems = stat.projects.length
        ? `<ul class="leaflet-project-list">${stat.projects
            .map(
              (project) => `
            <li>
              <strong>${escapeHtml(project.name)}</strong>
              <span>${escapeHtml(project.status)} · ${Number(project.progress) || 0}% complete</span>
            </li>
          `,
            )
            .join("")}</ul>`
        : '<p class="leaflet-project-empty">No projects at this location.</p>';

      marker.bindPopup(
        `<div class="leaflet-project-popup">
          <strong>${escapeHtml(municipality.name)}</strong>
          <span class="leaflet-project-location">Project location by municipality</span>
          ${projectItems}
        </div>`,
        { minWidth: 220, maxWidth: 300 },
      );
    });
  }, [stats, selectedId, onSelect]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (selectedId) {
      const municipality = MUNICIPALITIES.find(
        (item) => item.id === selectedId,
      );
      if (municipality) {
        map.flyTo([municipality.lat, municipality.lng], 13, { duration: 0.6 });
      }
    } else {
      map.flyTo([14.2456, 120.8786], 10, { duration: 0.6 });
    }
  }, [selectedId]);

  useEffect(() => {
    const map = mapRef.current;
    const element = mapElementRef.current;
    if (!map || !element) return;

    const resizeObserver = new ResizeObserver(() => map.invalidateSize());
    resizeObserver.observe(element);
    return () => resizeObserver.disconnect();
  }, []);

  return (
    <div className="map-wrap">
      <div
        ref={mapElementRef}
        className="leaflet-cavite-map"
        aria-label="Leaflet map of Cavite cities and municipalities"
      />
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
        <li>
          <i className="legend__dot legend__dot--infrastructure" />
          Infrastructure
        </li>
        <li>
          <i className="legend__dot legend__dot--activity" />
          Activities
        </li>
        <li>
          <i className="legend__dot legend__dot--project-site" />
          Project sites
        </li>
      </ul>
    </div>
  );
}
