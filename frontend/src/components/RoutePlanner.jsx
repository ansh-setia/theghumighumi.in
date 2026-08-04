import { useEffect, useRef, useState } from "react";
import PlacesAutocomplete from "@/components/PlacesAutocomplete";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { MapPin, Plus, Trash2, ArrowUp, ArrowDown, Navigation, Clock, Route, Compass, CheckCircle2 } from "lucide-react";
import MapView from "@/components/MapView";

const STOP_TYPES = [
  { id: "departure", label: "Departure", icon: "🛫" },
  { id: "breakfast", label: "Breakfast Stop", icon: "🥐" },
  { id: "lunch", label: "Lunch Stop", icon: "🍲" },
  { id: "hotel", label: "Hotel / Stay", icon: "🏨" },
  { id: "trek_start", label: "Trek Start", icon: "🥾" },
  { id: "destination", label: "Destination", icon: "⛰️" },
  { id: "return", label: "Return Stop", icon: "🚌" },
  { id: "stop", label: "Custom Stop", icon: "📍" },
];

export default function RoutePlanner({
  departureData = null,
  destinationData = null,
  waypoints = [],
  routePolyline = "",
  totalDistance = 0,
  estimatedDuration = "",
  onChange,
}) {
  const [dep, setDep] = useState(
    departureData || { name: "Chandigarh University", latitude: 30.77, longitude: 76.57, formattedAddress: "Chandigarh" }
  );
  const [dest, setDest] = useState(
    destinationData || { name: "Kasol", latitude: 32.01, longitude: 77.31, formattedAddress: "Kasol, HP" }
  );
  const [pts, setPts] = useState(waypoints || []);
  const [distance, setDistance] = useState(totalDistance || 0);
  const [duration, setDuration] = useState(estimatedDuration || "");
  const [polyline, setPolyline] = useState(routePolyline || "");
  const [newStopName, setNewStopName] = useState("");
  const [newStopType, setNewStopType] = useState("stop");

  // Calculate Driving Route via Google DirectionsService if Google JS API is present
  useEffect(() => {
    if (!window.google?.maps?.DirectionsService) return;

    if (!dep || !dep.latitude || !dest || !dest.latitude) return;

    const directionsService = new window.google.maps.DirectionsService();
    const origin = { lat: dep.latitude, lng: dep.longitude };
    const destination = { lat: dest.latitude, lng: dest.longitude };
    const waypts = pts.map((p) => ({
      location: { lat: p.latitude, lng: p.longitude },
      stopover: true,
    }));

    directionsService.route(
      {
        origin,
        destination,
        waypoints: waypts,
        travelMode: window.google.maps.TravelMode.DRIVING,
      },
      (result, status) => {
        if (status === window.google.maps.DirectionsStatus.OK && result.routes[0]) {
          const route = result.routes[0];
          let meters = 0;
          let seconds = 0;
          route.legs.forEach((leg) => {
            meters += leg.distance ? leg.distance.value : 0;
            seconds += leg.duration ? leg.duration.value : 0;
          });

          const totalKm = Math.round(meters / 1000);
          const hrs = Math.floor(seconds / 3600);
          const mins = Math.round((seconds % 3600) / 60);
          const durationStr = hrs > 0 ? `${hrs} hr ${mins} min` : `${mins} min`;

          setDistance(totalKm);
          setDuration(durationStr);
          if (route.overview_polyline) {
            setPolyline(route.overview_polyline);
          }
        }
      }
    );
  }, [dep, dest, pts]);

  // Sync back to parent form whenever state changes
  useEffect(() => {
    if (onChange) {
      onChange({
        departure_data: dep,
        destination_data: dest,
        waypoints: pts,
        route_polyline: polyline,
        total_distance: distance,
        estimated_duration: duration,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dep, dest, pts, polyline, distance, duration]);

  const addWaypoint = (ptData) => {
    const nextOrder = pts.length + 1;
    const newPt = {
      order: nextOrder,
      name: ptData.name || `Stop ${nextOrder}`,
      type: ptData.type || newStopType,
      latitude: ptData.latitude,
      longitude: ptData.longitude,
      arrivalTime: ptData.arrivalTime || "",
      description: ptData.description || "",
      formattedAddress: ptData.formattedAddress || ptData.name || "",
    };
    setPts((prev) => [...prev, newPt]);
    setNewStopName("");
  };

  const removeWaypoint = (idx) => {
    setPts((prev) => prev.filter((_, i) => i !== idx).map((p, i) => ({ ...p, order: i + 1 })));
  };

  const moveWaypoint = (idx, direction) => {
    if ((direction === -1 && idx === 0) || (direction === 1 && idx === pts.length - 1)) return;
    const updated = [...pts];
    const targetIdx = idx + direction;
    const temp = updated[idx];
    updated[idx] = updated[targetIdx];
    updated[targetIdx] = temp;
    setPts(updated.map((p, i) => ({ ...p, order: i + 1 })));
  };

  const updateWaypoint = (idx, field, val) => {
    setPts((prev) =>
      prev.map((p, i) => (i === idx ? { ...p, [field]: val } : p))
    );
  };

  const mapMarkers = [
    ...(dep && dep.latitude ? [{ lat: dep.latitude, lng: dep.longitude, type: "departure", name: `Departure: ${dep.name}` }] : []),
    ...pts.map((p) => ({ lat: p.latitude, lng: p.longitude, type: p.type, name: `${p.name} (${p.type || "Stop"})`, description: p.arrivalTime ? `Arrival: ${p.arrivalTime}` : "" })),
    ...(dest && dest.latitude ? [{ lat: dest.latitude, lng: dest.longitude, type: "destination", name: `Destination: ${dest.name}` }] : []),
  ];

  const mapPolylinePoints = [
    ...(dep && dep.latitude ? [{ lat: dep.latitude, lng: dep.longitude }] : []),
    ...pts.map((p) => ({ lat: p.latitude, lng: p.longitude })),
    ...(dest && dest.latitude ? [{ lat: dest.latitude, lng: dest.longitude }] : []),
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" data-testid="route-planner-container">
      {/* LEFT COLUMN: CONTROL PANEL & WAYPOINT EDITOR */}
      <div className="lg:col-span-5 space-y-5">
        <Card className="border border-border shadow-xs bg-card">
          <CardContent className="p-4 sm:p-5 space-y-4">
            <div className="flex items-center gap-2 text-primary font-semibold text-sm border-b border-border/60 pb-3">
              <Compass className="h-4 w-4" />
              <span>Interactive Expedition Route Planner</span>
            </div>

            {/* DEPARTURE AUTOCOMPLETE */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold flex items-center gap-1.5 text-foreground">
                <span className="text-base">🛫</span> Departure Location
              </Label>
              <PlacesAutocomplete
                value={dep.name}
                onPlaceSelect={(place) => setDep(place)}
                placeholder="Search departure city (e.g. Chandigarh, Delhi...)"
                dataTestId="dep-places-input"
              />
              {dep.formattedAddress && <p className="text-[11px] text-muted-foreground truncate">📍 {dep.formattedAddress}</p>}
            </div>

            {/* DESTINATION AUTOCOMPLETE */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold flex items-center gap-1.5 text-foreground">
                <span className="text-base">⛰️</span> Destination Expedition
              </Label>
              <PlacesAutocomplete
                value={dest.name}
                onPlaceSelect={(place) => setDest(place)}
                placeholder="Search destination (e.g. Kasol, Spiti...)"
                dataTestId="dest-places-input"
              />
              {dest.formattedAddress && <p className="text-[11px] text-muted-foreground truncate">📍 {dest.formattedAddress}</p>}
            </div>

            {/* ADD WAYPOINT SEARCH / INPUT */}
            <div className="pt-2 border-t border-border/60 space-y-2">
              <Label className="text-xs font-semibold flex items-center gap-1.5">
                <Plus className="h-3.5 w-3.5 text-primary" /> Add Waypoint / Stop
              </Label>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={newStopType}
                  onChange={(e) => setNewStopType(e.target.value)}
                  className="text-xs rounded-md border border-border bg-background px-2.5 py-1.5 text-foreground"
                >
                  {STOP_TYPES.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.icon} {st.label}
                    </option>
                  ))}
                </select>
                <PlacesAutocomplete
                  value={newStopName}
                  onChange={(val) => setNewStopName(val)}
                  onPlaceSelect={(place) => addWaypoint({ ...place, type: newStopType })}
                  placeholder="Search stop..."
                  dataTestId="waypoint-places-input"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* WAYPOINTS ORDER LIST */}
        <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
          <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground px-1">
            <span>Route Sequence ({pts.length} Stops)</span>
            <span>Drag / Click map to add</span>
          </div>

          {/* DEPARTURE NODE */}
          <div className="flex items-center gap-2.5 p-3 rounded-lg border border-border bg-card text-xs shadow-2xs">
            <Badge variant="secondary" className="font-mono text-[10px] bg-primary/10 text-primary border-primary/20">Start</Badge>
            <span className="font-semibold flex-1 truncate">{dep.name || "Departure"}</span>
          </div>

          {/* WAYPOINTS */}
          {pts.map((p, idx) => (
            <div key={idx} className="flex items-center gap-2 p-2.5 rounded-lg border border-border bg-background text-xs space-y-1 sm:space-y-0 flex-wrap sm:flex-nowrap">
              <Badge variant="outline" className="font-mono text-[10px]">{p.order}</Badge>
              <div className="flex-1 min-w-0">
                <Input
                  value={p.name}
                  onChange={(e) => updateWaypoint(idx, "name", e.target.value)}
                  className="h-7 text-xs font-semibold bg-card"
                  placeholder="Stop Name"
                />
              </div>
              <Input
                value={p.arrivalTime || ""}
                onChange={(e) => updateWaypoint(idx, "arrivalTime", e.target.value)}
                className="h-7 text-xs w-24 bg-card"
                placeholder="08:30 AM"
              />
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => moveWaypoint(idx, -1)} className="p-1 hover:bg-muted rounded text-muted-foreground"><ArrowUp className="h-3 w-3" /></button>
                <button type="button" onClick={() => moveWaypoint(idx, 1)} className="p-1 hover:bg-muted rounded text-muted-foreground"><ArrowDown className="h-3 w-3" /></button>
                <button type="button" onClick={() => removeWaypoint(idx)} className="p-1 text-destructive hover:bg-destructive/10 rounded"><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            </div>
          ))}

          {/* DESTINATION NODE */}
          <div className="flex items-center gap-2.5 p-3 rounded-lg border border-border bg-card text-xs shadow-2xs">
            <Badge variant="secondary" className="font-mono text-[10px] bg-emerald-500/10 text-emerald-600 border-emerald-500/20">End</Badge>
            <span className="font-semibold flex-1 truncate">{dest.name || "Destination"}</span>
          </div>
        </div>

        {/* ROUTE SUMMARY SUMMARY BOX */}
        <Card className="border border-primary/20 bg-primary/5">
          <CardContent className="p-4 grid grid-cols-2 xs:grid-cols-4 gap-3 text-center">
            <div>
              <div className="text-[10px] uppercase font-bold text-muted-foreground">Waypoints</div>
              <div className="text-base font-bold text-primary mt-0.5">{pts.length}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase font-bold text-muted-foreground">Distance</div>
              <div className="text-base font-bold text-primary mt-0.5">{distance ? `${distance} km` : "—"}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase font-bold text-muted-foreground">Duration</div>
              <div className="text-base font-bold text-primary mt-0.5">{duration || "—"}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase font-bold text-muted-foreground">Route Status</div>
              <div className="text-xs font-semibold text-emerald-600 mt-1 flex items-center justify-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5" /> Calculated
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* RIGHT COLUMN: LARGE INTERACTIVE GOOGLE MAP */}
      <div className="lg:col-span-7 flex flex-col h-[520px] lg:h-[620px] rounded-xl overflow-hidden border border-border shadow-sm">
        <MapView
          height="100%"
          markers={mapMarkers}
          polylinePoints={mapPolylinePoints}
          center={dep && dep.latitude ? [dep.latitude, dep.longitude] : [28.6, 77.2]}
          onClick={(pt) => addWaypoint({ name: `Waypoint ${pts.length + 1}`, latitude: pt.lat, longitude: pt.lng })}
        />
      </div>
    </div>
  );
}
