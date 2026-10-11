import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, formatErr } from "@/lib/api";
import { compressImageFile } from "@/lib/imageUtils";
import { useAuth } from "@/context/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "@/components/ui/sonner";
import { Calendar, MapPin, Camera, Route, Bell, User, Sparkles, Star, CheckCircle2, MessageSquare, MessageCircle } from "lucide-react";
import { FeedbackModal } from "@/components/FeedbackModal";

function StudentTripCard({ trip, onOpenFeedback, submittedFeedback }) {
  const isPastDate = trip.end_date && new Date(trip.end_date) < new Date();
  const isCompleted = trip.status === "completed" || isPastDate;
  const hasSubmitted = Boolean(submittedFeedback);

  return (
    <div className="bg-white dark:bg-card border border-[hsl(40_10%_85%)] dark:border-border rounded-2xl overflow-hidden shadow-xs transition-all hover:shadow-md" data-testid={`enrolled-trip-${trip.id}`}>
      <div className="aspect-[16/9] sm:aspect-[3/1] min-h-[160px] relative">
        <img src={trip.images?.[0] || "https://images.pexels.com/photos/939726/pexels-photo-939726.jpeg"}
             className="h-full w-full object-cover" alt={trip.name}/>
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent"/>
        <div className="absolute bottom-3 left-3 right-3 sm:left-4 sm:right-4 text-white flex flex-col xs:flex-row xs:items-end justify-between gap-2">
          <div>
            <div className="label-caps text-white/80 text-[10px] sm:text-xs">{trip.destination}</div>
            <h3 className="font-display text-xl sm:text-2xl font-semibold leading-tight">{trip.name}</h3>
          </div>
          <Badge className={`self-start xs:self-auto text-xs px-2.5 py-0.5 ${isCompleted ? "bg-emerald-700 text-white" : "bg-[hsl(150_25%_18%)] text-white"}`}>
            {isCompleted ? "Completed" : trip.status}
          </Badge>
        </div>
      </div>
      <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm text-foreground/90 bg-card">
        <div className="grid grid-cols-3 gap-4 flex-1">
          <div><div className="label-caps text-muted-foreground text-[10px]">Start</div><div className="mt-0.5 font-medium text-xs sm:text-sm">{new Date(trip.start_date).toLocaleDateString("en-IN")}</div></div>
          <div><div className="label-caps text-muted-foreground text-[10px]">End</div><div className="mt-0.5 font-medium text-xs sm:text-sm">{new Date(trip.end_date).toLocaleDateString("en-IN")}</div></div>
          <div><div className="label-caps text-muted-foreground text-[10px]">Code</div><div className="mt-0.5 font-mono text-xs text-primary font-semibold">{trip.trip_code}</div></div>
        </div>

        <div className="flex items-center gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-border/40 shrink-0 flex-wrap">
          <a
            href={`https://wa.me/919149151900?text=${encodeURIComponent(`Hi Ghumi Ghumi Team! I am enrolled in ${trip.name} (Code: ${trip.trip_code || trip.id}). Please share WhatsApp group and coordinator updates!`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#25D366] hover:bg-[#20ba59] text-white shadow-xs transition-colors cursor-pointer"
          >
            <MessageCircle className="h-3.5 w-3.5 fill-current" /> WhatsApp
          </a>
          {!isCompleted ? (
            <Link to={`/trips/${trip.slug || trip.id}`}>
              <Button variant="outline" size="sm" className="rounded-full text-xs h-9 cursor-pointer">
                View Trip Details
              </Button>
            </Link>
          ) : (
            <div className="flex items-center gap-2">
              <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 px-3 py-1 text-xs gap-1 font-semibold">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Completed
              </Badge>
              {hasSubmitted ? (
                <Badge className="bg-muted text-muted-foreground border border-border px-3 py-1 text-xs gap-1 font-medium">
                  Review Submitted ✓
                </Badge>
              ) : (
                <Button
                  size="sm"
                  onClick={() => onOpenFeedback(trip)}
                  className="rounded-full bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] text-white text-xs h-9 px-4 font-semibold gap-1.5 cursor-pointer shadow-xs"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#C8A977]" /> Tell us about your experience →
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function StudentDashboard() {
  const { user } = useAuth();
  const [trips, setTrips] = useState([]);
  const [pendingFeedbacks, setPendingFeedbacks] = useState([]);
  const [userFeedbacks, setUserFeedbacks] = useState({});
  const [profile, setProfile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [photoTripId, setPhotoTripId] = useState("");
  const [photoBase64, setPhotoBase64] = useState("");
  const [caption, setCaption] = useState("");
  const [ann, setAnn] = useState([]);
  const [itinerary, setItinerary] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);

  // Feedback Modal State
  const [feedbackTripModal, setFeedbackTripModal] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const [tRes, pRes, pfRes] = await Promise.all([
        api.get("/me/trips").catch(() => ({ data: [] })),
        api.get("/me/student-profile").catch(() => ({ data: { full_name: user?.full_name || "" } })),
        api.get("/me/pending-feedback").catch(() => ({ data: [] }))
      ]);

      const rawTripsData = Array.isArray(tRes.data) ? tRes.data : [];
      const profileData = pRes.data || { full_name: user?.full_name || "" };
      const pendingData = Array.isArray(pfRes.data) ? pfRes.data : [];

      // Sort trips latest first and sync completed state for past trips
      const sortedTrips = rawTripsData.map(t => {
        const isPast = t.end_date && new Date(t.end_date) < new Date();
        return isPast ? { ...t, status: "completed" } : t;
      }).sort((a, b) => {
        const da = new Date(a.start_date || a.created_at || 0).getTime();
        const db = new Date(b.start_date || b.created_at || 0).getTime();
        return db - da; // Latest trip first on top
      });

      setTrips(sortedTrips);
      setProfile(profileData);
      setPendingFeedbacks(pendingData);

      // Fetch user's submitted feedbacks for completed trips
      const completedTrips = sortedTrips.filter(t => t.status === "completed");
      const fbMap = {};
      await Promise.all(completedTrips.map(async (ct) => {
        try {
          const { data } = await api.get(`/feedback/my/${ct.id}`);
          if (data && data.id) fbMap[ct.id] = data;
        } catch (e) {}
      }));
      setUserFeedbacks(fbMap);

      // Prioritize active/upcoming trip for itinerary and announcements; fallback to latest trip
      const activeTrip = sortedTrips.find(t => t.status !== "completed") || sortedTrips[0];

      if (activeTrip) {
        setPhotoTripId(activeTrip.id);
        const [af, itn, att] = await Promise.all([
          api.get(`/announcements/${activeTrip.id}`).catch(()=>({data:[]})),
          api.get(`/trips/${activeTrip.id}`).catch(()=>({data:{itinerary:[]}})),
          api.get(`/attendance/${activeTrip.id}`).catch(()=>({data:[]})),
        ]);
        setAnn(af.data || []);
        setItinerary(itn.data?.itinerary || []);
        setAttendance(att.data || []);
      }
    } catch (err) {
      toast.error(formatErr(err));
      setProfile({ full_name: user?.full_name || "" });
      setTrips([]);
    } finally {
      setLoading(false);
    }
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, []);


  const saveProfile = async (e) => {
    e.preventDefault();
    const cleanPhone = String(profile.contact_number || "").replace(/\D/g, "").slice(-10);
    const cleanParentPhone = String(profile.parent_contact_number || "").replace(/\D/g, "").slice(-10);
    if (profile.contact_number && (cleanPhone.length !== 10 || !/^[6-9]\d{9}$/.test(cleanPhone))) {
      toast.error("Please enter a valid 10-digit contact number (e.g. 9876543210)");
      return;
    }
    if (profile.parent_contact_number && (cleanParentPhone.length !== 10 || !/^[6-9]\d{9}$/.test(cleanParentPhone))) {
      toast.error("Please enter a valid 10-digit parent contact number");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...profile,
        ...(profile.contact_number ? { contact_number: cleanPhone } : {}),
        ...(profile.parent_contact_number ? { parent_contact_number: cleanParentPhone } : {})
      };
      const { data } = await api.patch("/me/student-profile", payload);
      setProfile(data);
      toast.success("Profile updated");
    } catch (err) { toast.error(formatErr(err)); }
    finally { setSaving(false); }
  };

  const onPhoto = async (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    try {
      const b64 = await compressImageFile(f);
      setPhotoBase64(b64);
    } catch (err) {
      toast.error(err.message || "Failed to compress photo");
    }
  };
  const submitPhoto = async () => {
    if (!photoTripId || !photoBase64) { toast.error("Pick a trip and image"); return; }
    try {
      await api.post("/photos/upload", { trip_id: photoTripId, image: photoBase64, caption });
      toast.success("Photo uploaded"); setPhotoBase64(""); setCaption("");
    } catch(e){ toast.error(formatErr(e)); }
  };

  if (loading || !profile) return <div className="p-10 text-center text-muted-foreground animate-pulse font-medium">Loading student workspace…</div>;

  const upcomingTrips = trips.filter(t => t.status !== "completed");
  const completedTrips = trips.filter(t => t.status === "completed");

  return (
    <div className="w-full bg-background text-foreground min-h-[calc(100vh-73px)] py-6 sm:py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-6">
        <div className="flex flex-col xs:flex-row xs:items-end justify-between gap-3">
          <div>
            <span className="label-caps text-muted-foreground">Student portal</span>
            <h1 className="mt-1 sm:mt-2 font-display text-2xl sm:text-4xl tracking-tight text-foreground font-semibold">Hey {user.full_name.split(" ")[0]} 👋</h1>
          </div>
          <Badge className="bg-card text-foreground border border-border hover:bg-card font-medium self-start xs:self-auto" data-testid="student-role-badge">Student</Badge>
        </div>

        {/* PENDING FEEDBACK BANNER CTA */}
        {pendingFeedbacks.length > 0 && (
          <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-emerald-900/90 to-[hsl(150_25%_18%)] text-white shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border border-emerald-500/30 animate-in fade-in duration-300">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-white/10 flex items-center justify-center text-[#C8A977] shrink-0">
                <Sparkles className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-display font-bold text-base sm:text-lg text-white">
                  Your {pendingFeedbacks[0].name} trip is now a memory ✨
                </h3>
                <p className="text-xs sm:text-sm text-white/80 mt-0.5">
                  We'd love to hear how it went! Share your story to help future travellers.
                </p>
              </div>
            </div>
            <Button
              onClick={() => setFeedbackTripModal(pendingFeedbacks[0])}
              className="rounded-full bg-[#CE4C34] hover:bg-[#b03d27] text-white text-xs px-6 py-2 font-semibold shadow-sm shrink-0 self-stretch sm:self-auto cursor-pointer"
            >
              Tell us about your experience →
            </Button>
          </div>
        )}

        <Tabs defaultValue="trips" className="mt-4 sm:mt-6">
          <TabsList className="rounded-full bg-muted border border-border p-1 h-auto overflow-x-auto scrollbar-none flex-nowrap w-full min-w-0 justify-start sm:justify-start gap-1">
            <TabsTrigger value="trips" data-testid="student-tab-trips" className="rounded-full flex-shrink-0 px-3.5 sm:px-4 py-2 text-xs font-semibold data-[state=active]:bg-[hsl(150_25%_18%)] dark:data-[state=active]:bg-[hsl(150_25%_25%)] data-[state=active]:text-white hover:bg-foreground/5 hover:text-foreground data-[state=active]:hover:bg-[hsl(150_25%_18%)] data-[state=active]:hover:text-white transition-all whitespace-nowrap"><Route className="h-4 w-4 mr-1 inline"/>My Trips ({trips.length})</TabsTrigger>
            <TabsTrigger value="itinerary" data-testid="student-tab-itinerary" className="rounded-full flex-shrink-0 px-3.5 sm:px-4 py-2 text-xs font-semibold data-[state=active]:bg-[hsl(150_25%_18%)] dark:data-[state=active]:bg-[hsl(150_25%_25%)] data-[state=active]:text-white hover:bg-foreground/5 hover:text-foreground data-[state=active]:hover:bg-[hsl(150_25%_18%)] data-[state=active]:hover:text-white transition-all whitespace-nowrap"><Calendar className="h-4 w-4 mr-1 inline"/>Itinerary</TabsTrigger>
            <TabsTrigger value="announcements" data-testid="student-tab-announcements" className="rounded-full flex-shrink-0 px-3.5 sm:px-4 py-2 text-xs font-semibold data-[state=active]:bg-[hsl(150_25%_18%)] dark:data-[state=active]:bg-[hsl(150_25%_25%)] data-[state=active]:text-white hover:bg-foreground/5 hover:text-foreground data-[state=active]:hover:bg-[hsl(150_25%_18%)] data-[state=active]:hover:text-white transition-all whitespace-nowrap"><Bell className="h-4 w-4 mr-1 inline"/>Announcements</TabsTrigger>
            <TabsTrigger value="photos" data-testid="student-tab-photos" className="rounded-full flex-shrink-0 px-3.5 sm:px-4 py-2 text-xs font-semibold data-[state=active]:bg-[hsl(150_25%_18%)] dark:data-[state=active]:bg-[hsl(150_25%_25%)] data-[state=active]:text-white hover:bg-foreground/5 hover:text-foreground data-[state=active]:hover:bg-[hsl(150_25%_18%)] data-[state=active]:hover:text-white transition-all whitespace-nowrap"><Camera className="h-4 w-4 mr-1 inline"/>Photos</TabsTrigger>
            <TabsTrigger value="profile" data-testid="student-tab-profile" className="rounded-full flex-shrink-0 px-3.5 sm:px-4 py-2 text-xs font-semibold data-[state=active]:bg-[hsl(150_25%_18%)] dark:data-[state=active]:bg-[hsl(150_25%_25%)] data-[state=active]:text-white hover:bg-foreground/5 hover:text-foreground data-[state=active]:hover:bg-[hsl(150_25%_18%)] data-[state=active]:hover:text-white transition-all whitespace-nowrap"><User className="h-4 w-4 mr-1 inline"/>Profile</TabsTrigger>
          </TabsList>

          <TabsContent value="trips" className="mt-6 space-y-6">
            {trips.length === 0 ? (
              <Card className="bg-card border border-border rounded-2xl shadow-sm"><CardContent className="p-8 sm:p-10 text-center text-muted-foreground">
                You haven't enrolled in any trip yet. <a className="text-primary font-semibold hover:text-primary/85 hover:underline transition-colors" href="/trips">Browse trips →</a>
              </CardContent></Card>
            ) : (
              <>
                {/* UPCOMING / ACTIVE TRIPS */}
                {upcomingTrips.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Upcoming & Active Expeditions</h3>
                    <div className="space-y-4">
                      {upcomingTrips.map(t => (
                        <StudentTripCard
                          key={t.id}
                          trip={t}
                          onOpenFeedback={setFeedbackTripModal}
                          submittedFeedback={userFeedbacks[t.id]}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* COMPLETED TRIPS SECTION */}
                {completedTrips.length > 0 && (
                  <div className="space-y-3 pt-4 border-t border-border/60">
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Completed Expeditions & Memories
                    </h3>
                    <div className="space-y-4">
                      {completedTrips.map(t => (
                        <StudentTripCard
                          key={t.id}
                          trip={t}
                          onOpenFeedback={setFeedbackTripModal}
                          submittedFeedback={userFeedbacks[t.id]}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </TabsContent>

          <TabsContent value="itinerary" className="mt-6">
            {itinerary.length === 0 ? (
              <Card className="bg-card border border-border rounded-2xl shadow-sm"><CardContent className="p-8 sm:p-10 text-center text-muted-foreground">
                No itinerary yet.
              </CardContent></Card>
            ) : (
              <div className="space-y-2">
                {itinerary.map(i => (
                  <div key={i.id} className="bg-card border border-border rounded-2xl p-3.5 sm:p-4 flex items-center gap-3 shadow-sm">
                    <div className={`h-2.5 w-2.5 rounded-full flex-shrink-0 ${i.status==="completed"?"bg-[hsl(150_25%_18%)]":i.status==="delayed"?"bg-primary":"bg-muted-foreground/40"}`}/>
                    <div className="flex-1 min-w-0">
                      <div className="text-[10px] sm:text-xs label-caps text-muted-foreground">Day {i.day} · {i.scheduled_time}</div>
                      <div className="text-xs sm:text-sm font-medium text-foreground truncate">{i.title}</div>
                    </div>
                    <Badge className="bg-card text-foreground border border-border hover:bg-card text-xs flex-shrink-0">{i.status}</Badge>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="announcements" className="mt-6 space-y-3">
            {ann.length === 0 ? <div className="text-sm text-muted-foreground">No announcements.</div> :
              ann.map(a => (
                <div key={a.id} className="bg-card border border-border rounded-2xl p-4 shadow-sm">
                  <div className="text-[10px] sm:text-xs label-caps text-muted-foreground">{new Date(a.created_at).toLocaleString("en-IN")}</div>
                  <div className="font-semibold text-foreground mt-1 text-sm sm:text-base">{a.title}</div>
                  <div className="text-xs sm:text-sm text-foreground/90 mt-1">{a.message}</div>
                </div>
              ))}
          </TabsContent>

          <TabsContent value="photos" className="mt-6 space-y-4">
            <Card className="bg-card border border-border rounded-2xl shadow-sm"><CardContent className="p-4 sm:p-6 space-y-4">
              <span className="label-caps text-muted-foreground">Upload a trip photo</span>
              <Input type="file" accept="image/*" onChange={onPhoto} data-testid="photo-input" className="border-border bg-card text-foreground focus-visible:ring-[hsl(150_25%_18%)] text-xs sm:text-sm cursor-pointer"/>
              {photoBase64 && <img src={photoBase64} className="max-h-48 rounded-lg object-cover w-full sm:w-auto" alt="preview"/>}
              <Input placeholder="Caption" value={caption} onChange={e=>setCaption(e.target.value)} data-testid="photo-caption" className="border-border bg-card text-foreground focus-visible:ring-[hsl(150_25%_18%)] text-xs sm:text-sm"/>
              <Button onClick={submitPhoto} data-testid="photo-upload-btn" className="rounded-full bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] text-white px-6 transition-colors w-full sm:w-auto cursor-pointer">Upload</Button>
            </CardContent></Card>
          </TabsContent>

          <TabsContent value="profile" className="mt-6">
            <form onSubmit={saveProfile} className="bg-card border border-border rounded-2xl p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 shadow-sm" data-testid="student-profile-form">
              <div><Label className="text-[10px] sm:text-xs uppercase tracking-wider text-muted-foreground">Full name</Label><Input value={profile.full_name||""} onChange={e=>setProfile({...profile,full_name:e.target.value})} className="border-border bg-background text-foreground focus-visible:ring-[hsl(150_25%_18%)] text-xs sm:text-sm mt-1"/></div>
              <div><Label className="text-[10px] sm:text-xs uppercase tracking-wider text-muted-foreground">Age</Label><Input type="number" value={profile.age||""} onChange={e=>setProfile({...profile,age:parseInt(e.target.value||"0")})} className="border-border bg-background text-foreground focus-visible:ring-[hsl(150_25%_18%)] text-xs sm:text-sm mt-1"/></div>
              <div><Label className="text-[10px] sm:text-xs uppercase tracking-wider text-muted-foreground">Gender</Label><Input value={profile.gender||""} onChange={e=>setProfile({...profile,gender:e.target.value})} className="border-border bg-background text-foreground focus-visible:ring-[hsl(150_25%_18%)] text-xs sm:text-sm mt-1"/></div>
              <div><Label className="text-[10px] sm:text-xs uppercase tracking-wider text-muted-foreground">Blood group</Label><Input value={profile.blood_group||""} onChange={e=>setProfile({...profile,blood_group:e.target.value})} className="border-border bg-background text-foreground focus-visible:ring-[hsl(150_25%_18%)] text-xs sm:text-sm mt-1"/></div>
              <div><Label className="text-[10px] sm:text-xs uppercase tracking-wider text-muted-foreground">Contact number (10 digits)</Label><Input type="tel" maxLength={10} placeholder="e.g. 9876543210" value={profile.contact_number||""} onChange={e=>setProfile({...profile,contact_number:e.target.value.replace(/\D/g, "").slice(0, 10)})} className="border-border bg-background text-foreground focus-visible:ring-[hsl(150_25%_18%)] text-xs sm:text-sm mt-1"/></div>
              <div><Label className="text-[10px] sm:text-xs uppercase tracking-wider text-muted-foreground">Parent contact (10 digits)</Label><Input type="tel" maxLength={10} placeholder="e.g. 9876543210" value={profile.parent_contact_number||""} onChange={e=>setProfile({...profile,parent_contact_number:e.target.value.replace(/\D/g, "").slice(0, 10)})} className="border-border bg-background text-foreground focus-visible:ring-[hsl(150_25%_18%)] text-xs sm:text-sm mt-1"/></div>
              <div><Label className="text-[10px] sm:text-xs uppercase tracking-wider text-muted-foreground">Emergency contact</Label><Input value={profile.emergency_contact||""} onChange={e=>setProfile({...profile,emergency_contact:e.target.value})} className="border-border bg-background text-foreground focus-visible:ring-[hsl(150_25%_18%)] text-xs sm:text-sm mt-1"/></div>
              <div className="sm:col-span-2"><Label className="text-[10px] sm:text-xs uppercase tracking-wider text-muted-foreground">Medical conditions</Label><Textarea value={profile.medical_conditions||""} onChange={e=>setProfile({...profile,medical_conditions:e.target.value})} className="border-border bg-background text-foreground focus-visible:ring-[hsl(150_25%_18%)] text-xs sm:text-sm mt-1"/></div>
              <Button type="submit" disabled={saving} className="rounded-full sm:col-span-2 h-11 bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] text-white transition-colors cursor-pointer" data-testid="student-profile-save">
                {saving ? "Saving…" : "Save profile"}
              </Button>
            </form>
          </TabsContent>
        </Tabs>
      </div>

      {/* FEEDBACK MODAL DIALOG */}
      {feedbackTripModal && (
        <FeedbackModal
          open={Boolean(feedbackTripModal)}
          onOpenChange={(op) => { if (!op) setFeedbackTripModal(null); }}
          trip={feedbackTripModal}
          onSuccess={(tId) => {
            setPendingFeedbacks(prev => prev.filter(p => p.id !== tId));
            load();
          }}
        />
      )}
    </div>
  );
}

