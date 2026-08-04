import { useEffect, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Google Maps Tile Layer Endpoints (Official Google CDN Tiles)
const GOOGLE_TILE_LAYERS = {
  roadmap: {
    url: "https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}",
    attribution: "&copy; Google Maps",
    name: "Roadmap",
  },
  satellite: {
    url: "https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}",
    attribution: "&copy; Google Maps Satellite",
    name: "Satellite",
  },
  terrain: {
    url: "https://mt1.google.com/vt/lyrs=p&x={x}&y={y}&z={z}",
    attribution: "&copy; Google Maps Terrain",
    name: "Terrain",
  },
};

// Fix Leaflet default icon issues
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

const primaryIcon = new L.DivIcon({
  className: "",
  html: `<div style="background:#E05638;width:24px;height:24px;border-radius:9999px;border:3px solid white;box-shadow:0 3px 10px rgba(0,0,0,0.4);display:flex;align-items:center;justify-content:center"><div style="background:white;width:6px;height:6px;border-radius:9999px"></div></div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

const mossIcon = new L.DivIcon({
  className: "",
  html: `<div style="background:#1E3A29;width:20px;height:20px;border-radius:9999px;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.3)"></div>`,
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

const liveIcon = new L.DivIcon({
  className: "",
  html: `<div style="position:relative;width:28px;height:28px;">
          <div style="position:absolute;inset:0;background:rgba(224,86,56,0.4);border-radius:9999px;animation:ping 1.5s cubic-bezier(0,0,0.2,1) infinite;"></div>
          <div style="position:absolute;inset:3px;background:#E05638;border-radius:9999px;border:3px solid white;box-shadow:0 4px 12px rgba(0,0,0,0.4)"></div>
        </div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

function FitBounds({ points }) {
  const map = useMap();
  useEffect(() => {
    if (!points || points.length === 0) return;
    if (points.length === 1) {
      map.setView([points[0].lat, points[0].lng], 12);
    } else {
      const b = L.latLngBounds(points.map((p) => [p.lat, p.lng]));
      map.fitBounds(b, { padding: [45, 45] });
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
  zoom = 6,
  height = "400px",
  onClick,
}) {
  const [mapType, setMapType] = useState("roadmap"); // 'roadmap' | 'satellite' | 'terrain'
  const googleApiKey = process.env.REACT_APP_GOOGLE_MAPS_API_KEY || "";
  const googleMapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const [isGoogleLoaded, setIsGoogleLoaded] = useState(false);

  const allPoints = [
    ...markers.map((m) => ({ lat: m.lat, lng: m.lng })),
    ...(polylinePoints || []),
  ];

  // Dynamic Google Maps JS API loader if API Key exists
  useEffect(() => {
    if (!googleApiKey) return;

    if (window.google && window.google.maps) {
      setIsGoogleLoaded(true);
      return;
    }

    const scriptId = "google-maps-script";
    if (document.getElementById(scriptId)) return;

    const script = document.createElement("script");
    script.id = scriptId;
    script.src = `https://maps.googleapis.com/maps/api/js?key=${googleApiKey}&libraries=places`;
    script.async = true;
    script.onload = () => setIsGoogleLoaded(true);
    document.head.appendChild(script);
  }, [googleApiKey]);

  // Native Google Maps Initialization when API key is loaded
  useEffect(() => {
    if (!isGoogleLoaded || !googleMapRef.current || !window.google?.maps) return;

    const mapCenter = allPoints.length > 0 ? { lat: allPoints[0].lat, lng: allPoints[0].lng } : { lat: center[0], lng: center[1] };
    const map = new window.google.maps.Map(googleMapRef.current, {
      center: mapCenter,
      zoom: zoom,
      mapTypeId: mapType === "satellite" ? "hybrid" : mapType === "terrain" ? "terrain" : "roadmap",
      disableDefaultUI: false,
      zoomControl: true,
      mapTypeControl: true,
      streetViewControl: false,
    });
    mapInstanceRef.current = map;

    // Render Markers
    const bounds = new window.google.maps.LatLngBounds();
    markers.forEach((m) => {
      const position = { lat: m.lat, lng: m.lng };
      bounds.extend(position);

      const marker = new window.google.maps.Marker({
        position,
        map,
        title: m.name || m.type || "Location",
      });

      if (m.name || m.description) {
        const infoWindow = new window.google.maps.InfoWindow({
          content: `<div style="padding:6px"><strong>${m.name || ""}</strong>${m.description ? `<p style="margin:4px 0 0 0;font-size:12px;color:#555">${m.description}</p>` : ""}</div>`,
        });
        marker.addListener("click", () => infoWindow.open(map, marker));
      }
    });

    // Render Polyline
    if (polylinePoints && polylinePoints.length > 1) {
      const path = polylinePoints.map((p) => {
        const pt = { lat: p.lat, lng: p.lng };
        bounds.extend(pt);
        return pt;
      });
      new window.google.maps.Polyline({
        path,
        geodesic: true,
        strokeColor: "#E05638",
        strokeOpacity: 0.85,
        strokeWeight: 5,
        map,
      });
    }

    if (allPoints.length > 1) {
      map.fitBounds(bounds);
    }

    if (onClick) {
      map.addListener("click", (e) => {
        onClick({ lat: e.latLng.lat(), lng: e.latLng.lng() });
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isGoogleLoaded, mapType, markers, polylinePoints]);

  // If native Google Maps API loaded successfully with API Key
  if (googleApiKey && isGoogleLoaded) {
    return (
      <div className="relative w-full overflow-hidden rounded-xl border border-border" style={{ height }} data-testid="google-maps-native">
        <div ref={googleMapRef} className="w-full h-full" />
      </div>
    );
  }

  // Fallback: Google Maps Tile Engine via Leaflet (Official Google Maps Tile Layer)
  const currentTile = GOOGLE_TILE_LAYERS[mapType];

  return (
    <div className="relative w-full overflow-hidden rounded-xl border border-border group" style={{ height }} data-testid="google-maps">
      {/* Map Type Switcher Pills */}
      <div className="absolute top-3 right-3 z-[1000] flex items-center gap-1.5 bg-background/90 backdrop-blur-md p-1.5 rounded-full border border-border shadow-md">
        <button
          type="button"
          onClick={() => setMapType("roadmap")}
          className={`px-3 py-1 text-[11px] font-semibold rounded-full transition-all ${
            mapType === "roadmap" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          🗺️ Map
        </button>
        <button
          type="button"
          onClick={() => setMapType("satellite")}
          className={`px-3 py-1 text-[11px] font-semibold rounded-full transition-all ${
            mapType === "satellite" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          🛰️ Satellite
        </button>
        <button
          type="button"
          onClick={() => setMapType("terrain")}
          className={`px-3 py-1 text-[11px] font-semibold rounded-full transition-all ${
            mapType === "terrain" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          ⛰️ Terrain
        </button>
      </div>

      <MapContainer center={center} zoom={zoom} scrollWheelZoom={true} style={{ height: "100%", width: "100%" }}>
        <TileLayer attribution={currentTile.attribution} url={currentTile.url} maxZoom={20} />
        {markers.map((m, i) => {
          const icon = m.type === "current" ? liveIcon : m.type === "departure" ? primaryIcon : mossIcon;
          return (
            <Marker key={i} position={[m.lat, m.lng]} icon={icon}>
              <Popup>
                <div className="font-semibold text-foreground text-sm">{m.name || m.type || "Point"}</div>
                {m.description && <div className="text-xs text-muted-foreground mt-0.5">{m.description}</div>}
                {m.address && <div className="text-xs text-muted-foreground mt-0.5">{m.address}</div>}
              </Popup>
            </Marker>
          );
        })}
        {polylinePoints && polylinePoints.length > 1 && (
          <Polyline
            positions={polylinePoints.map((p) => [p.lat, p.lng])}
            pathOptions={{ color: "#E05638", weight: 4.5, opacity: 0.85, dashArray: "8, 8" }}
          />
        )}
        {allPoints.length > 0 && <FitBounds points={allPoints} />}
        {onClick && <ClickHandler onClick={onClick} />}
      </MapContainer>
    </div>
  );
}
