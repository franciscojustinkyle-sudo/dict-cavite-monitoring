import { useEffect, useRef } from "react";
import L from "leaflet";
import { MUNICIPALITIES } from "../data/municipalities.js";

function hasCoordinates(latitude, longitude) {
  if (
    latitude === "" ||
    latitude === null ||
    latitude === undefined ||
    longitude === "" ||
    longitude === null ||
    longitude === undefined
  )
    return false;

  const lat = Number(latitude);
  const lng = Number(longitude);
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

export default function ProjectLocationPicker({
  municipalityId,
  latitude,
  longitude,
  disabled = false,
  onChange,
}) {
  const elementRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const onChangeRef = useRef(onChange);
  const disabledRef = useRef(disabled);
  const initialLocationRef = useRef({ municipalityId, latitude, longitude });

  useEffect(() => {
    onChangeRef.current = onChange;
    disabledRef.current = disabled;
  }, [disabled, onChange]);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    const initialLocation = initialLocationRef.current;
    const municipality = MUNICIPALITIES.find(
      (item) => item.id === initialLocation.municipalityId,
    );
    const hasInitialCoordinates = hasCoordinates(
      initialLocation.latitude,
      initialLocation.longitude,
    );
    const center = hasInitialCoordinates
      ? [Number(initialLocation.latitude), Number(initialLocation.longitude)]
      : [municipality?.lat ?? 14.2456, municipality?.lng ?? 120.8786];
    const map = L.map(element, {
      center,
      zoom: hasInitialCoordinates ? 15 : 13,
      scrollWheelZoom: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    map.on("click", (event) => {
      if (!disabledRef.current) {
        onChangeRef.current?.(event.latlng.lat, event.latlng.lng);
      }
    });

    mapRef.current = map;
    const resizeObserver = new ResizeObserver(() => map.invalidateSize());
    resizeObserver.observe(element);
    const resizeFrame = window.requestAnimationFrame(() =>
      map.invalidateSize(),
    );

    return () => {
      window.cancelAnimationFrame(resizeFrame);
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!hasCoordinates(latitude, longitude)) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }

    const position = [Number(latitude), Number(longitude)];
    if (markerRef.current) {
      markerRef.current.setLatLng(position);
    } else {
      markerRef.current = L.circleMarker(position, {
        radius: 9,
        color: "#ffffff",
        weight: 3,
        fillColor: "#1854e6",
        fillOpacity: 1,
      }).addTo(map);
    }
  }, [latitude, longitude]);

  useEffect(() => {
    const map = mapRef.current;
    const municipality = MUNICIPALITIES.find(
      (item) => item.id === municipalityId,
    );
    if (!map || !municipality || hasCoordinates(latitude, longitude)) return;

    map.setView([municipality.lat, municipality.lng], 13);
  }, [latitude, longitude, municipalityId]);

  return (
    <div
      ref={elementRef}
      className="project-location-map"
      aria-label="OpenStreetMap location picker. Click to set the project site."
    />
  );
}
