import { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix default icon issue
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

const primaryIcon = new L.DivIcon({
  className: "",
  html: `<div style="background:hsl(10 59% 51%);width:22px;height:22px;border-radius:9999px;border:3px solid white;box-shadow:0 2px 6px rgba(0,0,0,.3)"></div>`,
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});
const mossIcon = new L.DivIcon({
  className: "",
  html: `<div style="background:hsl(140 22% 35%);width:18px;height:18px;border-radius:9999px;border:3px solid white;box-shadow:0 2px 6px rgba(0,0,0,.3)"></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

function FitBounds({ points }) {
  const map = useMap();
  useEffect(() => {
    if (!points || points.length === 0) return;
    if (points.length === 1) {
      map.setView([points[0].lat, points[0].lng], 10);
    } else {
      const b = L.latLngBounds(points.map(p => [p.lat, p.lng]));
      map.fitBounds(b, { padding: [40, 40] });
    }
  }, [map, points]);
  return null;
}

function ClickHandler({ onClick }) {
  const map = useMap();
  useEffect(() => {
    if (!onClick) return;
    const h = (e) => onClick({ lat: e.latlng.lat, lng: e.latlng.lng });
    map.on("click", h);
    return () => map.off("click", h);
  }, [map, onClick]);
  return null;
}

export default function MapView({
  markers = [],
  route = [],
  polylinePoints = null,
  center = [28.6139, 77.209],
  zoom = 5,
  height = "400px",
  onClick,
}) {
  const allPoints = [
    ...markers.map(m => ({lat: m.lat, lng: m.lng})),
    ...(polylinePoints || []),
  ];
  return (
    <div className="w-full overflow-hidden rounded-md border border-border" style={{ height }} data-testid="leaflet-map">
      <MapContainer center={center} zoom={zoom} scrollWheelZoom={true} style={{ height: "100%", width: "100%" }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {markers.map((m, i) => (
          <Marker key={i} position={[m.lat, m.lng]} icon={m.type === "current" ? primaryIcon : mossIcon}>
            <Popup>
              <div className="font-semibold">{m.name || m.type || "Point"}</div>
              {m.description && <div className="text-xs">{m.description}</div>}
              {m.address && <div className="text-xs">{m.address}</div>}
            </Popup>
          </Marker>
        ))}
        {polylinePoints && polylinePoints.length > 1 && (
          <Polyline positions={polylinePoints.map(p => [p.lat, p.lng])} pathOptions={{ color: "hsl(10 59% 51%)", weight: 4, opacity: 0.75 }} />
        )}
        {allPoints.length > 0 && <FitBounds points={allPoints} />}
        {onClick && <ClickHandler onClick={onClick} />}
      </MapContainer>
    </div>
  );
}
