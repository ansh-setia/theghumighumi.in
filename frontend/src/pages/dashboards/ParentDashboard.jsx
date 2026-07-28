import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import MapView from "@/components/MapView";
import { Phone, MapPin, Calendar, Users, CheckCircle2, Circle, LogOut, ShieldCheck, Ambulance, Building2, Award, Info } from "lucide-react";

const COMPANY = {
  name: "GhumiGhumi Adventures Pvt. Ltd.",
  helpline: "+91 96700 00000",
  emergency: "+91 96700 11111",
  email: "ops@ghumighumi.com",
  office: "1201, Adventure House, Connaught Place, New Delhi",
};

const EMERGENCY = {
  hospital: { name: "Manali Regional Hospital", phone: "+91 90000 55555" },
  ambulance: "102",
  police: { name: "Manali Police Station", phone: "+91 90000 66666", address: "Mall Road, Manali", maps: "https://maps.google.com/?q=Manali+Police" },
};

export default function ParentDashboard() {
  const { parentTrip, logout } = useAuth();
  const nav = useNavigate();
  const [view, setView] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [locations, setLocations] = useState([]);
  const [announcements, setAnnouncements] = useState([]);

  const load = useCallback(async () => {
    try {
      const [d, a, l, an] = await Promise.all([
        api.get("/parent/dashboard"),
        api.get("/parent/attendance"),
        api.get("/parent/location"),
        api.get("/parent/announcements"),
      ]);
      setView(d.data); setAttendance(a.data); setLocations(l.data); setAnnouncements(an.data);
    } catch (e) {
      if (e?.response?.status === 401 || e?.response?.status === 403) {
        logout(); nav("/parent-login");
      }
    }
  }, [logout, nav]);

  useEffect(() => { load(); }, [load]);
  // Poll every 30s for live location + attendance
  useEffect(() => {
    const iv = setInterval(load, 30000);
    return () => clearInterval(iv);
  }, [load]);

  if (!view) return <div className="p-10 text-center text-muted-foreground">Loading parent portal…</div>;

  const { trip, students, trek_leaders, itinerary } = view;
  const completed = itinerary.filter(i => i.status === "completed").length;
  const progress = itinerary.length ? Math.round((completed / itinerary.length) * 100) : 0;
  const latestLoc = locations[0];
  const polyline = [...locations].reverse();

  // group itinerary by day
  const days = {};
  itinerary.forEach(i => { (days[i.day] = days[i.day] || []).push(i); });

  const attendanceStats = () => {
    let present = 0, absent = 0;
    attendance.forEach(a => {
      Object.values(a.records || {}).forEach(v => v === "present" ? present++ : absent++);
    });
    const total = present + absent;
    return { present, absent, pct: total ? Math.round(present/total*100) : 0 };
  };
  const ast = attendanceStats();

  return (
    <div className="w-full bg-background text-foreground min-h-[calc(100vh-73px)] py-10">
      <div className="mx-auto max-w-7xl px-6">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <span className="label-caps text-muted-foreground">Parent Portal</span>
            <h1 className="mt-2 font-display text-4xl tracking-tight text-foreground font-semibold">{trip.name}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
              <span className="flex items-center gap-1"><MapPin className="h-4 w-4 text-[hsl(150_25%_18%)]"/>{trip.destination}</span>
              <span className="flex items-center gap-1"><Calendar className="h-4 w-4 text-[hsl(150_25%_18%)]"/>
                {new Date(trip.start_date).toLocaleDateString("en-IN")} → {new Date(trip.end_date).toLocaleDateString("en-IN")}
              </span>
              <span className="flex items-center gap-1"><Users className="h-4 w-4 text-[hsl(150_25%_18%)]"/>{students.length} students · {trek_leaders.length} leaders</span>
              <Badge className="bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] dark:bg-[hsl(150_25%_25%)] dark:hover:bg-[hsl(150_25%_32%)] text-white transition-colors">{trip.status}</Badge>
            </div>
          </div>
          <Button variant="outline" onClick={()=>{logout(); nav("/");}} className="rounded-full border-border text-foreground hover:bg-muted transition-colors" data-testid="parent-logout"><LogOut className="h-4 w-4 mr-1"/>Exit</Button>
        </div>

        {/* KPI STRIP */}
        <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-card border border-border rounded-md p-5 shadow-sm">
            <div className="label-caps text-muted-foreground">Trip Progress</div>
            <div className="stat-num text-3xl font-semibold mt-1 text-foreground">{progress}%</div>
            <Progress value={progress} className="mt-2 h-1.5 bg-muted"/>
          </div>
          <div className="bg-card border border-border rounded-md p-5 shadow-sm">
            <div className="label-caps text-muted-foreground">Attendance</div>
            <div className="stat-num text-3xl font-semibold mt-1 text-foreground">{ast.pct}%</div>
            <div className="text-xs text-muted-foreground mt-2">{ast.present} present · {ast.absent} absent</div>
          </div>
          <div className="bg-card border border-border rounded-md p-5 shadow-sm">
            <div className="label-caps text-muted-foreground">Live location</div>
            <div className="stat-num text-2xl font-semibold mt-1 font-mono text-primary">{latestLoc ? `${latestLoc.lat.toFixed(3)},${latestLoc.lng.toFixed(3)}` : "—"}</div>
            <div className="text-xs text-muted-foreground mt-2">{latestLoc ? `Updated ${new Date(latestLoc.timestamp).toLocaleTimeString("en-IN")}` : "Awaiting first ping"}</div>
          </div>
          <div className="bg-card border border-border rounded-md p-5 shadow-sm">
            <div className="label-caps text-muted-foreground">Altitude</div>
            <div className="stat-num text-3xl font-semibold mt-1 text-foreground">{latestLoc?.altitude || "—"}<span className="text-lg text-muted-foreground">m</span></div>
            <div className="text-xs text-muted-foreground mt-2">{latestLoc?.next_destination || "—"}</div>
          </div>
        </div>

        <Tabs defaultValue="contacts" className="mt-8">
          <TabsList className="rounded-full bg-muted border border-border p-1 h-auto overflow-x-auto max-w-full flex-wrap md:flex-nowrap">
            <TabsTrigger value="contacts" data-testid="parent-tab-contacts" className="rounded-full px-4 py-2 text-xs font-semibold data-[state=active]:bg-[hsl(150_25%_18%)] dark:data-[state=active]:bg-[hsl(150_25%_25%)] data-[state=active]:text-white hover:bg-foreground/5 hover:text-foreground data-[state=active]:hover:bg-[hsl(150_25%_18%)] data-[state=active]:hover:text-white transition-all">Contacts</TabsTrigger>
            <TabsTrigger value="itinerary" data-testid="parent-tab-itinerary" className="rounded-full px-4 py-2 text-xs font-semibold data-[state=active]:bg-[hsl(150_25%_18%)] dark:data-[state=active]:bg-[hsl(150_25%_25%)] data-[state=active]:text-white hover:bg-foreground/5 hover:text-foreground data-[state=active]:hover:bg-[hsl(150_25%_18%)] data-[state=active]:hover:text-white transition-all">Itinerary</TabsTrigger>
            <TabsTrigger value="tracker" data-testid="parent-tab-tracker" className="rounded-full px-4 py-2 text-xs font-semibold data-[state=active]:bg-[hsl(150_25%_18%)] dark:data-[state=active]:bg-[hsl(150_25%_25%)] data-[state=active]:text-white hover:bg-foreground/5 hover:text-foreground data-[state=active]:hover:bg-[hsl(150_25%_18%)] data-[state=active]:hover:text-white transition-all">Live Tracker</TabsTrigger>
            <TabsTrigger value="attendance" data-testid="parent-tab-attendance" className="rounded-full px-4 py-2 text-xs font-semibold data-[state=active]:bg-[hsl(150_25%_18%)] dark:data-[state=active]:bg-[hsl(150_25%_25%)] data-[state=active]:text-white hover:bg-foreground/5 hover:text-foreground data-[state=active]:hover:bg-[hsl(150_25%_18%)] data-[state=active]:hover:text-white transition-all">Attendance</TabsTrigger>
          </TabsList>

        {/* CONTACTS */}
        <TabsContent value="contacts" className="mt-6 grid md:grid-cols-2 gap-6">
          <Card className="bg-card border border-border rounded-md md:col-span-2 shadow-sm"><CardContent className="p-6">
            <span className="label-caps flex items-center gap-2 text-muted-foreground"><Users className="h-4 w-4 text-[hsl(150_25%_18%)]"/>Students on this trip</span>
            <div className="mt-4 grid md:grid-cols-2 gap-3">
              {students.map(s => (
                <div key={s.id} className="border border-border rounded-md p-4 flex gap-3 items-center bg-background" data-testid={`parent-student-${s.id}`}>
                  <div className="h-11 w-11 rounded-full bg-[hsl(150_25%_18%)] dark:bg-[hsl(150_25%_25%)] text-white flex items-center justify-center font-semibold">{s.full_name?.[0]}</div>
                  <div className="flex-1">
                    <div className="font-semibold text-foreground">{s.full_name}</div>
                    <div className="text-xs text-muted-foreground">Blood {s.blood_group||"—"} · Age {s.age||"—"}</div>
                  </div>
                  <div className="text-xs text-right">
                    <a href={`tel:${s.contact_number}`} className="text-primary font-semibold block hover:underline">{s.contact_number}</a>
                    <div className="text-muted-foreground mt-0.5">🚨 {s.emergency_contact}</div>
                  </div>
                </div>
              ))}
              {students.length === 0 && <div className="text-sm text-muted-foreground">No students enrolled yet.</div>}
            </div>
          </CardContent></Card>

          <Card className="bg-card border border-border rounded-md md:col-span-2 shadow-sm"><CardContent className="p-6">
            <span className="label-caps flex items-center gap-2 text-muted-foreground"><ShieldCheck className="h-4 w-4 text-[hsl(150_25%_18%)]"/>Assigned trek leaders</span>
            <div className="mt-4 grid md:grid-cols-2 gap-4">
              {trek_leaders.map(l => (
                <div key={l.id} className="border border-border rounded-md p-4 bg-background" data-testid={`parent-leader-${l.id}`}>
                  <div className="flex gap-3">
                    <div className="h-14 w-14 rounded-full bg-[hsl(150_25%_18%)] dark:bg-[hsl(150_25%_25%)] text-white flex items-center justify-center font-semibold overflow-hidden">
                      {l.profile_photo
                        ? <img src={l.profile_photo} className="h-full w-full object-cover" alt={l.full_name}/>
                        : l.full_name?.[0]}
                    </div>
                    <div>
                      <div className="font-semibold text-foreground">{l.full_name}</div>
                      <div className="text-xs text-muted-foreground">{l.years_experience} yrs · {l.treks_completed} treks</div>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {(l.certifications||[]).map((c,i) => <Badge key={i} className="text-[10px] bg-card border border-border text-foreground hover:bg-card"><Award className="h-3 w-3 mr-1 text-[hsl(150_25%_18%)]"/>{c}</Badge>)}
                      </div>
                    </div>
                  </div>
                  {l.bio && <p className="mt-3 text-xs text-foreground/90">{l.bio}</p>}
                  <div className="mt-3 flex flex-wrap gap-3 text-xs">
                    <a href={`tel:${l.contact_number}`} className="text-primary font-semibold flex items-center gap-1 hover:underline"><Phone className="h-3 w-3"/>{l.contact_number}</a>
                    <span className="text-muted-foreground">{l.email}</span>
                    {l.instagram && (
                      <a href={`https://instagram.com/${l.instagram}`} target="_blank" rel="noreferrer" className="text-primary font-semibold hover:underline" data-testid={`parent-leader-instagram-${l.id}`}>@{l.instagram}</a>
                    )}
                  </div>
                </div>
              ))}
              {trek_leaders.length === 0 && <div className="text-sm text-muted-foreground">No trek leaders assigned yet.</div>}
            </div>
          </CardContent></Card>

          <Card className="bg-card border border-border rounded-md shadow-sm"><CardContent className="p-6">
            <span className="label-caps flex items-center gap-2 text-muted-foreground"><Building2 className="h-4 w-4 text-[hsl(150_25%_18%)]"/>Company contact</span>
            <div className="mt-4 space-y-1 text-sm text-foreground/90">
              <div><b className="text-foreground">{COMPANY.name}</b></div>
              <div>Helpline · <a className="text-primary font-semibold hover:underline" href={`tel:${COMPANY.helpline}`}>{COMPANY.helpline}</a></div>
              <div>Emergency · <a className="text-primary font-semibold hover:underline" href={`tel:${COMPANY.emergency}`}>{COMPANY.emergency}</a></div>
              <div>Email · {COMPANY.email}</div>
              <div className="text-muted-foreground text-xs mt-2">{COMPANY.office}</div>
            </div>
          </CardContent></Card>

          <Card className="bg-card border border-border rounded-md shadow-sm"><CardContent className="p-6">
            <span className="label-caps flex items-center gap-2 text-muted-foreground"><Ambulance className="h-4 w-4 text-destructive"/>Local emergency</span>
            <div className="mt-4 space-y-2 text-sm text-foreground/90">
              <div>🏥 {EMERGENCY.hospital.name} · <a className="text-primary font-semibold hover:underline" href={`tel:${EMERGENCY.hospital.phone}`}>{EMERGENCY.hospital.phone}</a></div>
              <div>🚑 Ambulance · <a className="text-primary font-semibold hover:underline" href={`tel:${EMERGENCY.ambulance}`}>{EMERGENCY.ambulance}</a></div>
              <div>👮 {EMERGENCY.police.name} · <a className="text-primary font-semibold hover:underline" href={`tel:${EMERGENCY.police.phone}`}>{EMERGENCY.police.phone}</a></div>
              <div className="text-muted-foreground text-xs">{EMERGENCY.police.address} · <a href={EMERGENCY.police.maps} target="_blank" rel="noreferrer" className="text-primary font-semibold underline">Open in Maps</a></div>
            </div>
          </CardContent></Card>
        </TabsContent>

        {/* ITINERARY */}
        <TabsContent value="itinerary" className="mt-6 space-y-6">
          <div className="bg-card border border-border rounded-md p-6 shadow-sm">
            <div className="flex flex-wrap gap-6">
              <div><div className="label-caps text-muted-foreground">Total tasks</div><div className="stat-num text-3xl font-semibold mt-1 text-foreground">{itinerary.length}</div></div>
              <div><div className="label-caps text-muted-foreground">Completed</div><div className="stat-num text-3xl font-semibold mt-1 text-[hsl(150_25%_18%)]">{completed}</div></div>
              <div><div className="label-caps text-muted-foreground">Remaining</div><div className="stat-num text-3xl font-semibold mt-1 text-foreground">{itinerary.length - completed}</div></div>
              <div className="flex-1 min-w-[200px]"><div className="label-caps text-muted-foreground">Progress</div><Progress value={progress} className="mt-3 h-2 bg-muted"/><div className="mt-1 text-xs text-muted-foreground">{progress}% done</div></div>
            </div>
          </div>
          {itinerary.length === 0 && <div className="text-sm text-muted-foreground">Itinerary being finalised.</div>}
          {Object.keys(days).sort((a,b)=>Number(a)-Number(b)).map(d => (
            <div key={d} className="space-y-2">
              <span className="label-caps text-muted-foreground">Day {d}</span>
              {days[d].map(i => (
                <div key={i.id} className="bg-card border border-border rounded-md p-4 flex items-start gap-3 shadow-sm" data-testid={`parent-itn-${i.id}`}>
                  {i.status === "completed" ? <CheckCircle2 className="h-4 w-4 text-[hsl(150_25%_18%)] mt-1"/> : <Circle className="h-4 w-4 text-muted-foreground/50 mt-1"/>}
                  <div className="flex-1">
                    <div className="text-sm font-semibold text-foreground">{i.title}</div>
                    <div className="text-xs text-muted-foreground">{i.scheduled_time}</div>
                    {i.notes && <div className="text-xs mt-2 border-l-2 border-primary pl-2 text-foreground/90">{i.notes}</div>}
                  </div>
                  <Badge className={i.status==="completed"?"bg-[hsl(150_25%_18%)] text-white hover:bg-[hsl(150_25%_25%)]":"bg-card border border-border text-foreground hover:bg-card"}>{i.status}</Badge>
                </div>
              ))}
            </div>
          ))}
        </TabsContent>

        {/* TRACKER */}
        <TabsContent value="tracker" className="mt-6 space-y-4">
          {!latestLoc ? (
            <div className="bg-card border border-border rounded-md p-10 text-center text-muted-foreground shadow-sm" data-testid="tracker-empty">
              <MapPin className="h-8 w-8 mx-auto text-muted-foreground/60 mb-2"/>
              Awaiting first live update from the trek leader. Refreshes every 30 seconds automatically.
            </div>
          ) : (
            <>
              <MapView
                markers={[{lat:latestLoc.lat,lng:latestLoc.lng,type:"current",name:"Trek leader",description:latestLoc.updated_by}]}
                polylinePoints={polyline}
                height="500px"
              />
              <div className="grid md:grid-cols-4 gap-4">
                <div className="bg-card border border-border rounded-md p-4 shadow-sm"><div className="label-caps text-muted-foreground">Coordinates</div><div className="font-mono text-sm mt-1 text-primary font-semibold">{latestLoc.lat.toFixed(4)}, {latestLoc.lng.toFixed(4)}</div></div>
                <div className="bg-card border border-border rounded-md p-4 shadow-sm"><div className="label-caps text-muted-foreground">Altitude</div><div className="text-sm mt-1 text-foreground font-semibold">{latestLoc.altitude || "—"} m</div></div>
                <div className="bg-card border border-border rounded-md p-4 shadow-sm"><div className="label-caps text-muted-foreground">Next destination</div><div className="text-sm mt-1 text-foreground font-semibold">{latestLoc.next_destination || "—"}</div></div>
                <div className="bg-card border border-border rounded-md p-4 shadow-sm"><div className="label-caps text-muted-foreground">Last update</div><div className="text-sm mt-1 text-foreground font-semibold">{new Date(latestLoc.timestamp).toLocaleTimeString("en-IN")}</div></div>
              </div>
            </>
          )}
        </TabsContent>

        {/* ATTENDANCE */}
        <TabsContent value="attendance" className="mt-6">
          <div className="bg-card border border-border rounded-md overflow-x-auto shadow-sm">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left border-b border-border bg-muted">
                  <th className="p-3 label-caps text-muted-foreground">Date</th>
                  <th className="p-3 label-caps text-muted-foreground">Slot</th>
                  <th className="p-3 label-caps text-muted-foreground">Present</th>
                  <th className="p-3 label-caps text-muted-foreground">Absent</th>
                  <th className="p-3 label-caps text-muted-foreground">Marked by</th>
                </tr>
              </thead>
              <tbody>
                {attendance.map((a, i) => {
                  const rec = a.records || {};
                  const presentList = [];
                  const absentList = [];
                  
                  // Map student profile IDs to full names
                  students.forEach(s => {
                    const status = rec[s.id];
                    if (status === "present") {
                      presentList.push(s.full_name);
                    } else if (status === "absent") {
                      absentList.push(s.full_name);
                    }
                  });

                  const presentCount = presentList.length;
                  const absentCount = absentList.length;

                  return (
                    <tr key={i} className="border-b border-border/50 text-foreground/90 align-top" data-testid={`att-row-${a.date}-${a.slot}`}>
                      <td className="p-3 font-semibold">{a.date}</td>
                      <td className="p-3 capitalize">{a.slot}</td>
                      <td className="p-3">
                        <span className="text-[hsl(150_25%_18%)] font-bold">{presentCount}</span>
                        <div className="text-[10px] text-muted-foreground mt-1 max-w-[220px] leading-relaxed break-words">
                          {presentList.join(", ") || "—"}
                        </div>
                      </td>
                      <td className="p-3">
                        <span className="text-destructive font-bold">{absentCount}</span>
                        <div className="text-[10px] text-muted-foreground mt-1 max-w-[220px] leading-relaxed break-words">
                          {absentList.join(", ") || "—"}
                        </div>
                      </td>
                      <td className="p-3 text-muted-foreground text-xs">{a.marked_by}</td>
                    </tr>
                  );
                })}
                {attendance.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-muted-foreground">No attendance yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </TabsContent>

        {/* ANNOUNCEMENTS */}
        <TabsContent value="announcements" className="mt-6 space-y-3">
          {announcements.length === 0 && <div className="text-sm text-muted-foreground">No updates.</div>}
          {announcements.map(a => (
            <div key={a.id} className="bg-card border border-border rounded-md p-4 shadow-sm">
              <div className="text-xs label-caps text-muted-foreground flex items-center gap-2"><Info className="h-3 w-3 text-[hsl(150_25%_18%)]"/>{new Date(a.created_at).toLocaleString("en-IN")}</div>
              <div className="font-semibold text-foreground mt-1">{a.title}</div>
              <div className="text-sm text-foreground/90 mt-1">{a.message}</div>
            </div>
          ))}
        </TabsContent>
      </Tabs>
      </div>
    </div>
  );
}
