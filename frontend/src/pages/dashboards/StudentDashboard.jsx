import { useEffect, useState } from "react";
import { api, formatErr } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "@/components/ui/sonner";
import { Calendar, MapPin, Camera, Route, Bell, User } from "lucide-react";

function StudentTripCard({ trip }) {
  return (
    <div className="bg-white border border-[hsl(40_10%_85%)] rounded-md overflow-hidden shadow-sm" data-testid={`enrolled-trip-${trip.id}`}>
      <div className="aspect-[3/1] relative">
        <img src={trip.images?.[0] || "https://images.pexels.com/photos/939726/pexels-photo-939726.jpeg"}
             className="h-full w-full object-cover" alt={trip.name}/>
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent"/>
        <div className="absolute bottom-3 left-4 right-4 text-white flex items-end justify-between">
          <div>
            <div className="label-caps text-white/75">{trip.destination}</div>
            <h3 className="font-display text-2xl font-semibold">{trip.name}</h3>
          </div>
          <Badge className="bg-[hsl(150_25%_18%)] text-white hover:bg-[hsl(150_25%_25%)]">{trip.status}</Badge>
        </div>
      </div>
      <div className="p-5 grid grid-cols-3 gap-4 text-sm text-[hsl(160_10%_25%)]">
        <div><div className="label-caps text-[hsl(160_10%_45%)]">Start</div><div className="mt-1">{new Date(trip.start_date).toLocaleDateString("en-IN")}</div></div>
        <div><div className="label-caps text-[hsl(160_10%_45%)]">End</div><div className="mt-1">{new Date(trip.end_date).toLocaleDateString("en-IN")}</div></div>
        <div><div className="label-caps text-[hsl(160_10%_45%)]">Code</div><div className="mt-1 font-mono text-xs text-[hsl(10_59%_51%)] font-semibold">{trip.trip_code}</div></div>
      </div>
    </div>
  );
}

export default function StudentDashboard() {
  const { user } = useAuth();
  const [trips, setTrips] = useState([]);
  const [profile, setProfile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [photoTripId, setPhotoTripId] = useState("");
  const [photoBase64, setPhotoBase64] = useState("");
  const [caption, setCaption] = useState("");
  const [ann, setAnn] = useState([]);
  const [itinerary, setItinerary] = useState([]);
  const [attendance, setAttendance] = useState([]);

  const load = async () => {
    const [t, p] = await Promise.all([api.get("/me/trips"), api.get("/me/student-profile")]);
    setTrips(t.data); setProfile(p.data);
    if (t.data[0]) {
      setPhotoTripId(t.data[0].id);
      const [af, itn, att] = await Promise.all([
        api.get(`/announcements/${t.data[0].id}`).catch(()=>({data:[]})),
        api.get(`/trips/${t.data[0].id}/full`).catch(()=>({data:{itinerary:[]}})),
        api.get(`/attendance/${t.data[0].id}`).catch(()=>({data:[]})),
      ]);
      setAnn(af.data); setItinerary(itn.data.itinerary || []); setAttendance(att.data);
    }
  };
  useEffect(() => { load(); }, []);

  const saveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.patch("/me/student-profile", profile);
      setProfile(data);
      toast.success("Profile updated");
    } catch (err) { toast.error(formatErr(err)); }
    finally { setSaving(false); }
  };

  const onPhoto = (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => setPhotoBase64(r.result);
    r.readAsDataURL(f);
  };
  const submitPhoto = async () => {
    if (!photoTripId || !photoBase64) { toast.error("Pick a trip and image"); return; }
    try {
      await api.post("/photos/upload", { trip_id: photoTripId, image: photoBase64, caption });
      toast.success("Photo uploaded"); setPhotoBase64(""); setCaption("");
    } catch(e){ toast.error(formatErr(e)); }
  };

  if (!profile) return <div className="p-10 text-center text-muted-foreground">Loading…</div>;

  return (
    <div className="w-full bg-background text-foreground min-h-[calc(100vh-73px)] py-10">
      <div className="mx-auto max-w-7xl px-6">
        <div className="flex items-end justify-between">
          <div>
            <span className="label-caps text-muted-foreground">Student portal</span>
            <h1 className="mt-2 font-display text-4xl tracking-tight text-foreground font-semibold">Hey {user.full_name.split(" ")[0]} 👋</h1>
          </div>
          <Badge className="bg-card text-foreground border border-border hover:bg-card font-medium" data-testid="student-role-badge">Student</Badge>
        </div>

        <Tabs defaultValue="trips" className="mt-8">
          <TabsList className="rounded-full bg-muted border border-border p-1 h-auto">
            <TabsTrigger value="trips" data-testid="student-tab-trips" className="rounded-full px-4 py-2 text-xs font-semibold data-[state=active]:bg-[hsl(150_25%_18%)] dark:data-[state=active]:bg-[hsl(150_25%_25%)] data-[state=active]:text-white hover:bg-foreground/5 hover:text-foreground data-[state=active]:hover:bg-[hsl(150_25%_18%)] data-[state=active]:hover:text-white transition-all"><Route className="h-4 w-4 mr-1"/>My Trips</TabsTrigger>
            <TabsTrigger value="itinerary" data-testid="student-tab-itinerary" className="rounded-full px-4 py-2 text-xs font-semibold data-[state=active]:bg-[hsl(150_25%_18%)] dark:data-[state=active]:bg-[hsl(150_25%_25%)] data-[state=active]:text-white hover:bg-foreground/5 hover:text-foreground data-[state=active]:hover:bg-[hsl(150_25%_18%)] data-[state=active]:hover:text-white transition-all"><Calendar className="h-4 w-4 mr-1"/>Itinerary</TabsTrigger>
            <TabsTrigger value="announcements" data-testid="student-tab-announcements" className="rounded-full px-4 py-2 text-xs font-semibold data-[state=active]:bg-[hsl(150_25%_18%)] dark:data-[state=active]:bg-[hsl(150_25%_25%)] data-[state=active]:text-white hover:bg-foreground/5 hover:text-foreground data-[state=active]:hover:bg-[hsl(150_25%_18%)] data-[state=active]:hover:text-white transition-all"><Bell className="h-4 w-4 mr-1"/>Announcements</TabsTrigger>
            <TabsTrigger value="photos" data-testid="student-tab-photos" className="rounded-full px-4 py-2 text-xs font-semibold data-[state=active]:bg-[hsl(150_25%_18%)] dark:data-[state=active]:bg-[hsl(150_25%_25%)] data-[state=active]:text-white hover:bg-foreground/5 hover:text-foreground data-[state=active]:hover:bg-[hsl(150_25%_18%)] data-[state=active]:hover:text-white transition-all"><Camera className="h-4 w-4 mr-1"/>Photos</TabsTrigger>
            <TabsTrigger value="profile" data-testid="student-tab-profile" className="rounded-full px-4 py-2 text-xs font-semibold data-[state=active]:bg-[hsl(150_25%_18%)] dark:data-[state=active]:bg-[hsl(150_25%_25%)] data-[state=active]:text-white hover:bg-foreground/5 hover:text-foreground data-[state=active]:hover:bg-[hsl(150_25%_18%)] data-[state=active]:hover:text-white transition-all"><User className="h-4 w-4 mr-1"/>Profile</TabsTrigger>
          </TabsList>

          <TabsContent value="trips" className="mt-6 space-y-4">
            {trips.length === 0 ? (
              <Card className="bg-card border border-border rounded-md shadow-sm"><CardContent className="p-10 text-center text-muted-foreground">
                You haven't enrolled in any trip yet. <a className="text-primary font-semibold hover:text-primary/85 hover:underline transition-colors" href="/trips">Browse trips →</a>
              </CardContent></Card>
            ) : trips.map(t => <StudentTripCard key={t.id} trip={t}/>)}
          </TabsContent>

          <TabsContent value="itinerary" className="mt-6">
            {itinerary.length === 0 ? (
              <Card className="bg-card border border-border rounded-md shadow-sm"><CardContent className="p-10 text-center text-muted-foreground">
                No itinerary yet.
              </CardContent></Card>
            ) : (
              <div className="space-y-2">
                {itinerary.map(i => (
                  <div key={i.id} className="bg-card border border-border rounded-md p-4 flex items-center gap-3 shadow-sm">
                    <div className={`h-2 w-2 rounded-full ${i.status==="completed"?"bg-[hsl(150_25%_18%)]":i.status==="delayed"?"bg-primary":"bg-muted-foreground/40"}`}/>
                    <div className="flex-1">
                      <div className="text-xs label-caps text-muted-foreground">Day {i.day} · {i.scheduled_time}</div>
                      <div className="text-sm font-medium text-foreground">{i.title}</div>
                    </div>
                    <Badge className="bg-card text-foreground border border-border hover:bg-card">{i.status}</Badge>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="announcements" className="mt-6 space-y-3">
            {ann.length === 0 ? <div className="text-sm text-muted-foreground">No announcements.</div> :
              ann.map(a => (
                <div key={a.id} className="bg-card border border-border rounded-md p-4 shadow-sm">
                  <div className="text-xs label-caps text-muted-foreground">{new Date(a.created_at).toLocaleString("en-IN")}</div>
                  <div className="font-semibold text-foreground mt-1">{a.title}</div>
                  <div className="text-sm text-foreground/90 mt-1">{a.message}</div>
                </div>
              ))}
          </TabsContent>

          <TabsContent value="photos" className="mt-6 space-y-4">
            <Card className="bg-card border border-border rounded-md shadow-sm"><CardContent className="p-6 space-y-4">
              <span className="label-caps text-muted-foreground">Upload a trip photo</span>
              <Input type="file" accept="image/*" onChange={onPhoto} data-testid="photo-input" className="border-border bg-card text-foreground focus-visible:ring-[hsl(150_25%_18%)]"/>
              {photoBase64 && <img src={photoBase64} className="max-h-48 rounded-md object-cover" alt="preview"/>}
              <Input placeholder="Caption" value={caption} onChange={e=>setCaption(e.target.value)} data-testid="photo-caption" className="border-border bg-card text-foreground focus-visible:ring-[hsl(150_25%_18%)]"/>
              <Button onClick={submitPhoto} data-testid="photo-upload-btn" className="rounded-full bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] dark:bg-[hsl(150_25%_25%)] dark:hover:bg-[hsl(150_25%_32%)] text-white px-6 transition-colors">Upload</Button>
            </CardContent></Card>
          </TabsContent>

          <TabsContent value="profile" className="mt-6">
            <form onSubmit={saveProfile} className="bg-card border border-border rounded-md p-6 grid md:grid-cols-2 gap-4 shadow-sm" data-testid="student-profile-form">
              <div><Label className="text-xs uppercase tracking-wider text-muted-foreground">Full name</Label><Input value={profile.full_name||""} onChange={e=>setProfile({...profile,full_name:e.target.value})} className="border-border bg-background text-foreground focus-visible:ring-[hsl(150_25%_18%)]"/></div>
              <div><Label className="text-xs uppercase tracking-wider text-muted-foreground">Age</Label><Input type="number" value={profile.age||""} onChange={e=>setProfile({...profile,age:parseInt(e.target.value||"0")})} className="border-border bg-background text-foreground focus-visible:ring-[hsl(150_25%_18%)]"/></div>
              <div><Label className="text-xs uppercase tracking-wider text-muted-foreground">Gender</Label><Input value={profile.gender||""} onChange={e=>setProfile({...profile,gender:e.target.value})} className="border-border bg-background text-foreground focus-visible:ring-[hsl(150_25%_18%)]"/></div>
              <div><Label className="text-xs uppercase tracking-wider text-muted-foreground">Blood group</Label><Input value={profile.blood_group||""} onChange={e=>setProfile({...profile,blood_group:e.target.value})} className="border-border bg-background text-foreground focus-visible:ring-[hsl(150_25%_18%)]"/></div>
              <div><Label className="text-xs uppercase tracking-wider text-muted-foreground">Contact number</Label><Input value={profile.contact_number||""} onChange={e=>setProfile({...profile,contact_number:e.target.value})} className="border-border bg-background text-foreground focus-visible:ring-[hsl(150_25%_18%)]"/></div>
              <div><Label className="text-xs uppercase tracking-wider text-muted-foreground">Parent contact</Label><Input value={profile.parent_contact_number||""} onChange={e=>setProfile({...profile,parent_contact_number:e.target.value})} className="border-border bg-background text-foreground focus-visible:ring-[hsl(150_25%_18%)]"/></div>
              <div><Label className="text-xs uppercase tracking-wider text-muted-foreground">Emergency contact</Label><Input value={profile.emergency_contact||""} onChange={e=>setProfile({...profile,emergency_contact:e.target.value})} className="border-border bg-background text-foreground focus-visible:ring-[hsl(150_25%_18%)]"/></div>
              <div className="md:col-span-2"><Label className="text-xs uppercase tracking-wider text-muted-foreground">Medical conditions</Label><Textarea value={profile.medical_conditions||""} onChange={e=>setProfile({...profile,medical_conditions:e.target.value})} className="border-border bg-background text-foreground focus-visible:ring-[hsl(150_25%_18%)]"/></div>
              <Button type="submit" disabled={saving} className="rounded-full md:col-span-2 h-11 bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] dark:bg-[hsl(150_25%_25%)] dark:hover:bg-[hsl(150_25%_32%)] text-white transition-colors" data-testid="student-profile-save">
                {saving ? "Saving…" : "Save profile"}
              </Button>
            </form>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
