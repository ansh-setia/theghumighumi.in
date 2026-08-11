import { useEffect, useState, useCallback } from "react";
import { api, formatErr } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "@/components/ui/sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckCircle2, XCircle, Users, ClipboardList, MapPin, AlertTriangle, Compass } from "lucide-react";
import MapView from "@/components/MapView";

export default function TrekLeaderDashboard() {
  const { user } = useAuth();
  const [trips, setTrips] = useState([]);
  const [selectedTripId, setSelectedTripId] = useState("");
  const [tripView, setTripView] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [locs, setLocs] = useState([]);
  const [attRecords, setAttRecords] = useState({});
  const [slot, setSlot] = useState("morning");
  const [date, setDate] = useState(new Date().toISOString().slice(0,10));
  const [locForm, setLocForm] = useState({ lat: "", lng: "", altitude: "", next_destination: "" });
  const [emergency, setEmergency] = useState({ message: "", severity: "high" });

  useEffect(() => {
    api.get("/me/trips").then(r => {
      setTrips(r.data);
      if (r.data[0]) setSelectedTripId(r.data[0].id);
    });
  }, []);

  const loadTrip = useCallback(async () => {
    if (!selectedTripId) return;
    const [v, a, l] = await Promise.all([
      api.get(`/trips/${selectedTripId}/full`),
      api.get(`/attendance/${selectedTripId}`),
      api.get(`/location/${selectedTripId}`),
    ]);
    setTripView(v.data); setAttendance(a.data); setLocs(l.data);
    const initial = {};
    (v.data.students || []).forEach(s => { initial[s.id] = "present"; });
    setAttRecords(initial);
  }, [selectedTripId]);

  useEffect(() => { loadTrip(); }, [loadTrip]);

  const submitAttendance = async () => {
    try {
      await api.post("/attendance/mark", {
        trip_id: selectedTripId, date, slot, records: attRecords,
      });
      toast.success(`${slot} attendance saved for ${date}`);
      const a = await api.get(`/attendance/${selectedTripId}`); setAttendance(a.data);
    } catch (e) { toast.error(formatErr(e)); }
  };

  const markAllPresent = () => {
    const r = {}; (tripView?.students||[]).forEach(s => { r[s.id] = "present"; }); setAttRecords(r);
  };
  const markAllAbsent = () => {
    const r = {}; (tripView?.students||[]).forEach(s => { r[s.id] = "absent"; }); setAttRecords(r);
  };

  const updateItinerary = async (itemId, patch) => {
    try {
      await api.patch(`/itinerary/${itemId}`, patch);
      const v = await api.get(`/trips/${selectedTripId}/full`); setTripView(v.data);
      toast.success("Updated");
    } catch (e) { toast.error(formatErr(e)); }
  };

  const submitLocation = async () => {
    try {
      await api.post("/location/update", {
        trip_id: selectedTripId,
        lat: parseFloat(locForm.lat), lng: parseFloat(locForm.lng),
        altitude: locForm.altitude ? parseFloat(locForm.altitude) : null,
        next_destination: locForm.next_destination || null,
      });
      toast.success("Location updated");
      const l = await api.get(`/location/${selectedTripId}`); setLocs(l.data);
    } catch (e) { toast.error(formatErr(e)); }
  };

  const useMyGps = () => {
    if (!navigator.geolocation) return toast.error("Geolocation not supported");
    navigator.geolocation.getCurrentPosition(
      p => setLocForm(l => ({ ...l, lat: p.coords.latitude.toFixed(6), lng: p.coords.longitude.toFixed(6), altitude: p.coords.altitude ? p.coords.altitude.toFixed(0) : "" })),
      () => toast.error("Could not get location")
    );
  };

  const raiseAlert = async () => {
    if (!emergency.message) return;
    try {
      await api.post("/emergency/alert", { trip_id: selectedTripId, ...emergency });
      toast.success("Alert dispatched");
      setEmergency({ message: "", severity: "high" });
    } catch (e) { toast.error(formatErr(e)); }
  };

  const latestLoc = locs[0];
  const polyline = [...locs].reverse();

  return (
    <div className="w-full bg-background text-foreground min-h-[calc(100vh-73px)] py-6 sm:py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3 sm:gap-4">
          <div>
            <span className="label-caps text-muted-foreground">Trek Leader Portal</span>
            <h1 className="mt-1 sm:mt-2 font-display text-2xl sm:text-4xl tracking-tight text-foreground font-semibold">Field Command · {user.full_name}</h1>
          </div>
          <Select value={selectedTripId} onValueChange={setSelectedTripId}>
            <SelectTrigger className="w-full sm:w-72 rounded-full border-border focus:ring-[hsl(150_25%_18%)] bg-card text-foreground font-semibold" data-testid="tl-trip-picker">
              <SelectValue placeholder="Pick a trip"/>
            </SelectTrigger>
            <SelectContent>
              {trips.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {!selectedTripId ? (
          <Card className="mt-6 sm:mt-8 bg-card border border-border rounded-md shadow-sm"><CardContent className="p-8 sm:p-10 text-center text-muted-foreground">
            No trips assigned. Ask admin to assign you.
          </CardContent></Card>
        ) : !tripView ? (
          <div className="mt-10 text-center text-muted-foreground">Loading trip…</div>
        ) : (
          <>
            <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
              {[
                { label: "Students", value: tripView?.students?.length || 0, icon: Users },
                { label: "Itinerary items", value: tripView?.itinerary?.length || 0, icon: ClipboardList },
                { label: "Location pings", value: locs.length, icon: MapPin },
                { label: "Attendance days", value: attendance.length, icon: CheckCircle2 },
              ].map(s => (
                <div key={s.label} className="bg-card border border-border rounded-md p-3.5 sm:p-5 shadow-sm">
                  <s.icon className="h-4 w-4 sm:h-5 sm:w-5 text-[hsl(150_25%_18%)]"/>
                  <div className="stat-num text-2xl sm:text-3xl font-semibold mt-2 text-foreground">{s.value}</div>
                  <div className="label-caps text-muted-foreground text-[10px] sm:text-xs mt-1">{s.label}</div>
                </div>
              ))}
            </div>

            <Tabs defaultValue="attendance" className="mt-6 sm:mt-8">
              <TabsList className="rounded-full bg-muted border border-border p-1 h-auto overflow-x-auto scrollbar-none flex-nowrap w-full min-w-0 justify-start sm:justify-start gap-1">
                <TabsTrigger value="attendance" data-testid="tl-tab-attendance" className="rounded-full flex-shrink-0 px-3.5 sm:px-4 py-2 text-xs font-semibold data-[state=active]:bg-[hsl(150_25%_18%)] dark:data-[state=active]:bg-[hsl(150_25%_25%)] data-[state=active]:text-white hover:bg-foreground/5 hover:text-foreground data-[state=active]:hover:bg-[hsl(150_25%_18%)] data-[state=active]:hover:text-white transition-all whitespace-nowrap">Attendance</TabsTrigger>
                <TabsTrigger value="itinerary" data-testid="tl-tab-itinerary" className="rounded-full flex-shrink-0 px-3.5 sm:px-4 py-2 text-xs font-semibold data-[state=active]:bg-[hsl(150_25%_18%)] dark:data-[state=active]:bg-[hsl(150_25%_25%)] data-[state=active]:text-white hover:bg-foreground/5 hover:text-foreground data-[state=active]:hover:bg-[hsl(150_25%_18%)] data-[state=active]:hover:text-white transition-all whitespace-nowrap">Itinerary</TabsTrigger>
                <TabsTrigger value="students" data-testid="tl-tab-students" className="rounded-full flex-shrink-0 px-3.5 sm:px-4 py-2 text-xs font-semibold data-[state=active]:bg-[hsl(150_25%_18%)] dark:data-[state=active]:bg-[hsl(150_25%_25%)] data-[state=active]:text-white hover:bg-foreground/5 hover:text-foreground data-[state=active]:hover:bg-[hsl(150_25%_18%)] data-[state=active]:hover:text-white transition-all whitespace-nowrap">Students</TabsTrigger>
                <TabsTrigger value="location" data-testid="tl-tab-location" className="rounded-full flex-shrink-0 px-3.5 sm:px-4 py-2 text-xs font-semibold data-[state=active]:bg-[hsl(150_25%_18%)] dark:data-[state=active]:bg-[hsl(150_25%_25%)] data-[state=active]:text-white hover:bg-foreground/5 hover:text-foreground data-[state=active]:hover:bg-[hsl(150_25%_18%)] data-[state=active]:hover:text-white transition-all whitespace-nowrap">Live Location</TabsTrigger>
                <TabsTrigger value="emergency" data-testid="tl-tab-emergency" className="rounded-full flex-shrink-0 px-3.5 sm:px-4 py-2 text-xs font-semibold data-[state=active]:bg-[hsl(150_25%_18%)] dark:data-[state=active]:bg-[hsl(150_25%_25%)] data-[state=active]:text-white hover:bg-foreground/5 hover:text-foreground data-[state=active]:hover:bg-[hsl(150_25%_18%)] data-[state=active]:hover:text-white transition-all whitespace-nowrap">Emergency</TabsTrigger>
              </TabsList>

              <TabsContent value="attendance" className="mt-6 space-y-4">
                <div className="bg-card border border-border rounded-md p-4 sm:p-5 flex flex-col sm:flex-row sm:items-end gap-3 shadow-sm">
                  <div className="grid grid-cols-1 xs:grid-cols-2 sm:flex sm:items-end gap-3 flex-1">
                    <div>
                      <Label className="text-[10px] sm:text-xs uppercase tracking-wider text-muted-foreground">Date</Label>
                      <Input type="date" value={date} onChange={e=>setDate(e.target.value)} data-testid="att-date" className="border-border focus-visible:ring-[hsl(150_25%_18%)] bg-background text-foreground text-xs sm:text-sm mt-1"/>
                    </div>
                    <div>
                      <Label className="text-[10px] sm:text-xs uppercase tracking-wider text-muted-foreground">Slot</Label>
                      <Select value={slot} onValueChange={setSlot}>
                        <SelectTrigger className="w-full sm:w-40 border-border focus:ring-[hsl(150_25%_18%)] bg-background text-foreground text-xs sm:text-sm mt-1" data-testid="att-slot"><SelectValue/></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="morning">Morning · 9:00 AM</SelectItem>
                          <SelectItem value="night">Night · 11:30 PM</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex gap-2 xs:col-span-2 sm:col-span-1">
                      <Button variant="outline" size="sm" onClick={markAllPresent} className="rounded-full border-border text-foreground hover:bg-muted transition-colors text-xs flex-1 sm:flex-none" data-testid="att-all-present">All Present</Button>
                      <Button variant="outline" size="sm" onClick={markAllAbsent} className="rounded-full border-border text-foreground hover:bg-muted transition-colors text-xs flex-1 sm:flex-none" data-testid="att-all-absent">All Absent</Button>
                    </div>
                  </div>
                  <Button onClick={submitAttendance} className="rounded-full sm:ml-auto bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] dark:bg-[hsl(150_25%_25%)] dark:hover:bg-[hsl(150_25%_32%)] text-white px-6 transition-colors w-full sm:w-auto text-xs sm:text-sm" data-testid="att-submit">Save attendance</Button>
                </div>

                <div className="bg-card border border-border rounded-md divide-y divide-border overflow-hidden shadow-sm">
                  {(tripView?.students || []).length === 0 && <div className="p-6 text-muted-foreground text-sm">No students enrolled.</div>}
                  {(tripView?.students || []).map(s => (
                    <div key={s.id} className="p-3.5 sm:p-4 flex flex-col xs:flex-row items-start xs:items-center gap-3 bg-card">
                      <div className="flex items-center gap-3 flex-1 min-w-0 w-full xs:w-auto">
                        <div className="h-9 w-9 rounded-full bg-[hsl(150_25%_18%)] dark:bg-[hsl(150_25%_25%)] text-white flex items-center justify-center text-xs font-semibold flex-shrink-0">{s.full_name?.[0]||"?"}</div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs sm:text-sm font-semibold text-foreground truncate">{s.full_name}</div>
                          <div className="text-xs text-muted-foreground truncate">{s.contact_number} · Blood {s.blood_group||"—"}</div>
                        </div>
                      </div>
                      <div className="flex gap-2 w-full xs:w-auto justify-end">
                        <Button size="sm" variant={attRecords[s.id]==="present"?"default":"outline"} onClick={()=>setAttRecords({...attRecords,[s.id]:"present"})} className={`rounded-full transition-colors flex-1 xs:flex-none text-xs ${attRecords[s.id]==="present"?"bg-[hsl(150_25%_18%)] dark:bg-[hsl(150_25%_25%)] text-white hover:bg-[hsl(150_25%_25%)] dark:hover:bg-[hsl(150_25%_32%)]":"border-border text-foreground hover:bg-muted"}`} data-testid={`att-present-${s.id}`}>Present</Button>
                        <Button size="sm" variant={attRecords[s.id]==="absent"?"destructive":"outline"} onClick={()=>setAttRecords({...attRecords,[s.id]:"absent"})} className={`rounded-full transition-colors flex-1 xs:flex-none text-xs ${attRecords[s.id]==="absent"?"bg-destructive text-white hover:bg-destructive/90 text-destructive-foreground":"border-border text-foreground hover:bg-muted"}`} data-testid={`att-absent-${s.id}`}>Absent</Button>
                      </div>
                    </div>
                  ))}
                </div>

                {attendance.length > 0 && (
                  <div className="bg-card border border-border rounded-md p-4 sm:p-5 shadow-sm">
                    <div className="label-caps text-muted-foreground text-[10px] sm:text-xs">Recent submissions</div>
                    <div className="mt-3 space-y-2 text-xs sm:text-sm text-foreground/95">
                      {attendance.slice(0,10).map((a,i) => (
                        <div key={i} className="flex items-center justify-between border-b border-border/50 py-2">
                          <span className="font-semibold">{a.date} · {a.slot}</span>
                          <span className="text-muted-foreground text-xs">by {a.marked_by}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="itinerary" className="mt-6 space-y-3">
                {(tripView?.itinerary || []).length === 0 ? (
                  <div className="text-sm text-muted-foreground">Admin hasn't added itinerary yet.</div>
                ) : (tripView?.itinerary || []).map(i => (
                  <div key={i.id} className="bg-card border border-border rounded-md p-3.5 sm:p-4 shadow-sm">
                    <div className="flex items-start gap-3">
                      <div className={`mt-1 h-2.5 w-2.5 rounded-full flex-shrink-0 ${i.status==="completed"?"bg-[hsl(150_25%_18%)]":i.status==="delayed"?"bg-primary":"bg-muted-foreground/40"}`}/>
                      <div className="flex-1 min-w-0">
                        <div className="label-caps text-[10px] text-muted-foreground">Day {i.day} · {i.scheduled_time}</div>
                        <div className="text-xs sm:text-sm font-semibold text-foreground">{i.title}</div>
                        {i.description && <div className="text-xs text-foreground/95 mt-1">{i.description}</div>}
                        {i.notes && <div className="text-xs mt-2 border-l-2 border-primary pl-2 text-foreground/95 font-mono">{i.notes}</div>}
                      </div>
                      <Badge className={i.status==="completed"?"bg-[hsl(150_25%_18%)] text-white hover:bg-[hsl(150_25%_25%)] flex-shrink-0 text-xs":"bg-card border border-border text-foreground hover:bg-card flex-shrink-0 text-xs"}>{i.status}</Badge>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2 border-t border-border/40 pt-2.5">
                      <Button size="sm" variant="outline" onClick={()=>updateItinerary(i.id, { status: "completed" })} className="rounded-full border-border text-foreground hover:bg-muted transition-colors text-xs" data-testid={`itn-complete-${i.id}`}>
                        <CheckCircle2 className="h-3 w-3 mr-1 text-[hsl(150_25%_18%)]"/> Complete
                      </Button>
                      <Button size="sm" variant="outline" onClick={()=>updateItinerary(i.id, { status: "delayed" })} className="rounded-full border-border text-foreground hover:bg-muted transition-colors text-xs" data-testid={`itn-delay-${i.id}`}>
                        Mark delayed
                      </Button>
                      <Button size="sm" variant="ghost" onClick={()=>{
                        const note = prompt("Add note for this task", i.notes||"");
                        if (note !== null) updateItinerary(i.id, { notes: note });
                      }} className="rounded-full text-primary font-semibold hover:text-primary/85 transition-colors hover:underline text-xs" data-testid={`itn-note-${i.id}`}>
                        Add note
                      </Button>
                    </div>
                  </div>
                ))}
              </TabsContent>

              <TabsContent value="students" className="mt-6 space-y-3">
                {(tripView?.students || []).map(s => (
                  <div key={s.id} className="bg-card border border-border rounded-md p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 shadow-sm" data-testid={`tl-student-${s.id}`}>
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-[hsl(150_25%_18%)] dark:bg-[hsl(150_25%_25%)] text-white flex items-center justify-center font-semibold flex-shrink-0">{s.full_name?.[0]}</div>
                      <div className="flex-1 min-w-[150px]">
                        <div className="font-semibold text-foreground text-sm sm:text-base">{s.full_name}</div>
                        <div className="text-xs text-muted-foreground">Age {s.age||"—"} · {s.gender||"—"} · Blood {s.blood_group||"—"}</div>
                      </div>
                    </div>
                    <div className="text-xs text-foreground/90 space-y-0.5">
                      <div>📞 {s.contact_number}</div>
                      <div>👨‍👩‍👧 Parent: {s.parent_contact_number}</div>
                      <div className="text-destructive font-semibold">🚨 {s.emergency_contact}</div>
                    </div>
                    <div className="text-xs text-foreground/90 max-w-xs border-t sm:border-t-0 pt-2 sm:pt-0 border-border/50">
                      <span className="label-caps text-muted-foreground text-[10px]">Medical:</span> {s.medical_conditions || "None"}
                    </div>
                    <a href={`tel:${s.emergency_contact}`} className="sm:ml-auto w-full sm:w-auto">
                      <Button size="sm" variant="destructive" className="rounded-full w-full sm:w-auto text-xs">Call emergency</Button>
                    </a>
                  </div>
                ))}
              </TabsContent>

              <TabsContent value="location" className="mt-6 space-y-4">
                {/* WAYPOINTS ROUTE PROGRESS CHECKLIST FOR TREK LEADER */}
                {tripView?.waypoints && tripView.waypoints.length > 0 && (
                  <div className="bg-card border border-border rounded-lg p-4 shadow-xs space-y-3">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-primary flex items-center gap-1.5"><Compass className="h-4 w-4" /> Expedition Route & Waypoints</span>
                      <Badge variant="outline" className="font-mono text-[10px]">{tripView.total_distance ? `${tripView.total_distance} km` : ""} {tripView.estimated_duration ? `• ${tripView.estimated_duration}` : ""}</Badge>
                    </div>

                    <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
                      <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/10 text-emerald-600 text-xs font-semibold whitespace-nowrap border border-emerald-500/20">
                        <span>🛫</span> {tripView.departure_data?.name || "Departure"}
                      </div>
                      {tripView.waypoints.map((w, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <span className="text-muted-foreground/50 text-xs">➔</span>
                          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-muted text-foreground text-xs font-medium whitespace-nowrap border border-border">
                            <span>📍</span> {w.name} {w.arrivalTime ? `(${w.arrivalTime})` : ""}
                          </div>
                        </div>
                      ))}
                      <span className="text-muted-foreground/50 text-xs">➔</span>
                      <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-semibold whitespace-nowrap border border-primary/20">
                        <span>⛰️</span> {tripView.destination_data?.name || tripView.destination || "Destination"}
                      </div>
                    </div>
                  </div>
                )}

                <div className="bg-card border border-border rounded-md p-4 sm:p-5 grid grid-cols-1 xs:grid-cols-2 md:grid-cols-4 gap-3 shadow-sm">
                  <div>
                    <Label className="text-[10px] sm:text-xs uppercase tracking-wider text-muted-foreground">Latitude</Label>
                    <Input value={locForm.lat} onChange={e=>setLocForm({...locForm,lat:e.target.value})} data-testid="loc-lat" className="border-border bg-background text-foreground focus-visible:ring-[hsl(150_25%_18%)] text-xs sm:text-sm mt-1"/>
                  </div>
                  <div>
                    <Label className="text-[10px] sm:text-xs uppercase tracking-wider text-muted-foreground">Longitude</Label>
                    <Input value={locForm.lng} onChange={e=>setLocForm({...locForm,lng:e.target.value})} data-testid="loc-lng" className="border-border bg-background text-foreground focus-visible:ring-[hsl(150_25%_18%)] text-xs sm:text-sm mt-1"/>
                  </div>
                  <div>
                    <Label className="text-[10px] sm:text-xs uppercase tracking-wider text-muted-foreground">Altitude (m)</Label>
                    <Input value={locForm.altitude} onChange={e=>setLocForm({...locForm,altitude:e.target.value})} data-testid="loc-alt" className="border-border bg-background text-foreground focus-visible:ring-[hsl(150_25%_18%)] text-xs sm:text-sm mt-1"/>
                  </div>
                  <div>
                    <Label className="text-[10px] sm:text-xs uppercase tracking-wider text-muted-foreground">Next destination</Label>
                    <Input value={locForm.next_destination} onChange={e=>setLocForm({...locForm,next_destination:e.target.value})} data-testid="loc-next" className="border-border bg-background text-foreground focus-visible:ring-[hsl(150_25%_18%)] text-xs sm:text-sm mt-1"/>
                  </div>
                  <div className="xs:col-span-2 md:col-span-4 flex flex-col xs:flex-row gap-3 mt-2">
                    <Button variant="outline" onClick={useMyGps} className="rounded-full border-border text-foreground hover:bg-muted transition-colors text-xs sm:text-sm" data-testid="loc-use-gps"><Compass className="h-4 w-4 mr-1 text-[hsl(150_25%_18%)]"/>Use my GPS</Button>
                    <Button onClick={submitLocation} className="rounded-full xs:ml-auto bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] dark:bg-[hsl(150_25%_25%)] dark:hover:bg-[hsl(150_25%_32%)] text-white px-6 transition-colors text-xs sm:text-sm" data-testid="loc-submit">Send update</Button>
                  </div>
                </div>
                {latestLoc && (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
                    <div className="bg-card border border-border rounded-md p-3.5 sm:p-4 shadow-sm min-w-0"><div className="label-caps text-muted-foreground text-[10px]">Latest lat</div><div className="stat-num text-lg sm:text-2xl font-semibold mt-1 font-mono text-primary truncate">{latestLoc.lat.toFixed(4)}</div></div>
                    <div className="bg-card border border-border rounded-md p-3.5 sm:p-4 shadow-sm min-w-0"><div className="label-caps text-muted-foreground text-[10px]">Latest lng</div><div className="stat-num text-lg sm:text-2xl font-semibold mt-1 font-mono text-primary truncate">{latestLoc.lng.toFixed(4)}</div></div>
                    <div className="bg-card border border-border rounded-md p-3.5 sm:p-4 shadow-sm min-w-0"><div className="label-caps text-muted-foreground text-[10px]">Altitude</div><div className="stat-num text-lg sm:text-2xl font-semibold mt-1 text-foreground truncate">{latestLoc.altitude || "—"}m</div></div>
                    <div className="bg-card border border-border rounded-md p-3.5 sm:p-4 shadow-sm min-w-0"><div className="label-caps text-muted-foreground text-[10px]">Updated</div><div className="text-xs sm:text-sm font-semibold mt-1 text-foreground truncate">{new Date(latestLoc.timestamp).toLocaleTimeString("en-IN")}</div></div>
                  </div>
                )}
                {locs.length > 0 && (
                  <div className="rounded-lg overflow-hidden border border-border">
                    <MapView height="380px"
                      markers={[
                        { lat: latestLoc.lat, lng: latestLoc.lng, type: "current", name: "Current Location" },
                        ...(tripView?.departure_data?.latitude ? [{ lat: tripView.departure_data.latitude, lng: tripView.departure_data.longitude, type: "departure", name: `Departure: ${tripView.departure_data.name}` }] : []),
                        ...(tripView?.destination_data?.latitude ? [{ lat: tripView.destination_data.latitude, lng: tripView.destination_data.longitude, type: "destination", name: `Destination: ${tripView.destination_data.name}` }] : []),
                        ...(tripView?.waypoints || []).map((w) => ({ lat: w.latitude, lng: w.longitude, type: w.type || "stop", name: w.name })),
                      ]}
                      polylinePoints={polyline}/>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="emergency" className="mt-6">
                <div className="bg-card border border-border rounded-md p-4 sm:p-6 space-y-4 max-w-xl shadow-sm">
                  <div className="flex items-center gap-2 text-destructive">
                    <AlertTriangle className="h-5 w-5 flex-shrink-0"/><span className="font-semibold text-base sm:text-lg">Raise SOS to admin</span>
                  </div>
                  <Textarea placeholder="Describe the situation…" value={emergency.message} onChange={e=>setEmergency({...emergency,message:e.target.value})} className="border-border bg-background text-foreground focus-visible:ring-[hsl(150_25%_18%)] text-xs sm:text-sm" data-testid="emergency-message"/>
                  <Select value={emergency.severity} onValueChange={v=>setEmergency({...emergency,severity:v})}>
                    <SelectTrigger className="border-border bg-background text-foreground text-xs sm:text-sm" data-testid="emergency-severity"><SelectValue/></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button onClick={raiseAlert} variant="destructive" className="rounded-full px-6 transition-colors w-full sm:w-auto text-xs sm:text-sm" data-testid="emergency-submit">
                    <AlertTriangle className="h-4 w-4 mr-1"/> Send SOS
                  </Button>
                </div>
              </TabsContent>
            </Tabs>
          </>
        )}
      </div>
    </div>
  );
}
