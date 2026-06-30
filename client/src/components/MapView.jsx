import { useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet.heat';
import { BD_CENTER } from '../constants.js';

// Keeps the Leaflet view in sync when the `center`/`zoom` props change
// (e.g. when a form's district selection changes).
function Recenter({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center) map.setView(center, zoom ?? map.getZoom());
  }, [center?.[0], center?.[1], zoom]); // eslint-disable-line
  return null;
}

// Captures map clicks so a form can pin a location.
function ClickToPin({ onPick }) {
  useMapEvents({
    click(e) {
      onPick?.(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

// Feature 11: a Leaflet.heat overlay for the unmet-needs heatmap.
function HeatLayer({ points }) {
  const map = useMap();
  useEffect(() => {
    if (!points || !points.length) return;
    const layer = L.heatLayer(
      points.map((p) => [p.lat, p.lng, p.weight ?? 0.5]),
      { radius: 35, blur: 25, maxZoom: 12 }
    ).addTo(map);
    return () => map.removeLayer(layer);
  }, [points, map]);
  return null;
}

/**
 * Reusable map.
 * - points:  [{ id, lat, lng, color, radius, popup }]
 * - heat:    [{ lat, lng, weight }]  -> renders the heatmap overlay
 * - onPick:  (lat, lng) => void      -> enables click-to-pin
 * - picked:  { lat, lng }            -> highlights the currently pinned spot
 */
export default function MapView({
  points = [],
  heat = null,
  onPick = null,
  picked = null,
  center = BD_CENTER,
  zoom = 7,
  className = 'map-wrap',
}) {
  return (
    <div className={className}>
      <MapContainer center={center} zoom={zoom} scrollWheelZoom>
        <TileLayer
          attribution='&copy; OpenStreetMap contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Recenter center={center} zoom={zoom} />
        {onPick && <ClickToPin onPick={onPick} />}
        {heat && <HeatLayer points={heat} />}

        {points.map((p) => (
          <CircleMarker
            key={p.id}
            center={[p.lat, p.lng]}
            radius={p.radius ?? 9}
            pathOptions={{ color: p.color || '#0d6efd', fillColor: p.color || '#0d6efd', fillOpacity: 0.7, weight: 2 }}
          >
            {p.popup && <Popup>{p.popup}</Popup>}
          </CircleMarker>
        ))}

        {picked && (
          <CircleMarker
            center={[picked.lat, picked.lng]}
            radius={11}
            pathOptions={{ color: '#111', fillColor: '#fde047', fillOpacity: 0.9, weight: 3 }}
          >
            <Popup>Pinned location</Popup>
          </CircleMarker>
        )}
      </MapContainer>
    </div>
  );
}
