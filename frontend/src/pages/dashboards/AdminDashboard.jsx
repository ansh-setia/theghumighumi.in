import { useEffect, useState, useCallback, useRef, useMemo } from "react";
import axios from "axios";
import { api, formatErr, inr } from "@/lib/api";
import { compressImageFile } from "@/lib/imageUtils";
import { toast } from "@/components/ui/sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, Edit, MapPin, Image as ImageIcon, Calendar, Users, ClipboardList, DollarSign, KeyRound, Bell, CheckCircle2, AlertTriangle, MessageCircle, Clock, Route } from "lucide-react";
import MapView from "@/components/MapView";
import PlacesAutocomplete from "@/components/PlacesAutocomplete";
import RoutePlanner from "@/components/RoutePlanner";
import AdminFeaturedPromoManager from "@/components/AdminFeaturedPromoManager";
import AdminReferralsManager from "@/components/AdminReferralsManager";
import AdminFeedbackManager from "@/components/AdminFeedbackManager";
import AdminMemoriesManager from "@/components/AdminMemoriesManager";
import EarlyBirdAdminSection from "@/components/EarlyBirdAdminSection";
import OptionalActivitiesAdminSection from "@/components/OptionalActivitiesAdminSection";
import AdminActivitiesReport from "@/components/AdminActivitiesReport";

const empty = {
  name: "", destination: "", start_date: "", end_date: "", description: "", price: 15000,
  sharing: { double: null, triple: null, quad: null },
  early_bird_enabled: false,
  early_bird_price: null,
  early_bird_sharing: { double: null, triple: null, quad: null },
  offer_start: "", offer_end: "",
  optional_activities: [],
  activity_discounts_enabled: true,
  activity_discount_tiers: [
    { min_activities: 2, discount_amount: 100 },
    { min_activities: 3, discount_amount: 200 },
    { min_activities: 4, discount_amount: 350 },
  ],
  combo_enabled: false,
  combo_price: null,
  departure_location: null, destination_location: null,
  departure_data: null, destination_data: null,
  waypoints: [], route_polyline: "", total_distance: 0, estimated_duration: "",
  checkpoints: [], images: [], inclusions: [], exclusions: [], activities: [],
  hotels: [], travel_details: "", max_students: 30,
  trip_code: "", parent_password: "",
};

function toBase64(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = rej;
    r.readAsDataURL(file);
  });
}

function LocationPicker({ label, value, onChange }) {
  const [manual, setManual] = useState(false);
  return (
    <div className="space-y-2">
      <Label className="flex items-center gap-2"><MapPin className="h-3 w-3"/>{label}</Label>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <Input placeholder="Name (Delhi ISBT)" value={value?.name || ""} onChange={e => onChange({...(value||{lat:0,lng:0}), name: e.target.value})} data-testid={`loc-name-${label}`}/>
        <Input placeholder="Latitude" value={value?.lat ?? ""} onChange={e => onChange({...(value||{}), lat: parseFloat(e.target.value) || 0, name: value?.name || ""})} data-testid={`loc-lat-${label}`}/>
        <Input placeholder="Longitude" value={value?.lng ?? ""} onChange={e => onChange({...(value||{}), lng: parseFloat(e.target.value) || 0, name: value?.name || ""})} data-testid={`loc-lng-${label}`}/>
      </div>
      <p className="text-[11px] text-muted-foreground">Click on the map to auto-fill coordinates.</p>
      <MapView
        height="220px"
        markers={value && value.lat ? [{ lat: value.lat, lng: value.lng, name: value.name || label }] : []}
        center={value?.lat ? [value.lat, value.lng] : [28.6, 77.2]}
        onClick={(pt) => onChange({...(value||{}), ...pt, name: value?.name || ""})}
      />
    </div>
  );
}

export function parseTimeToMinutes(timeStr) {
  if (!timeStr) return 0;
  const str = timeStr.trim().toLowerCase();
  let isPm = str.includes("pm");
  let isAm = str.includes("am");
  let cleaned = str.replace(/(am|pm)/g, "").trim();
  const parts = cleaned.split(":");
  let hours = parseInt(parts[0] || "0", 10);
  let minutes = parseInt(parts[1] || "0", 10);
  if (isNaN(hours)) hours = 0;
  if (isNaN(minutes)) minutes = 0;
  if (isPm && hours < 12) hours += 12;
  if (isAm && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

export function sortItineraryItems(items) {
  return [...items].sort((a, b) => {
    if (a.day !== b.day) return a.day - b.day;
    return parseTimeToMinutes(a.scheduled_time) - parseTimeToMinutes(b.scheduled_time);
  });
}

export function formatTime12h(timeStr) {
  if (!timeStr) return "";
  if (timeStr.includes("AM") || timeStr.includes("PM") || timeStr.includes("am") || timeStr.includes("pm")) {
    return timeStr;
  }
  const parts = timeStr.split(":");
  if (parts.length >= 2) {
    let hour = parseInt(parts[0], 10);
    const minute = parts[1].slice(0, 2);
    if (isNaN(hour)) return timeStr;
    const ampm = hour >= 12 ? "PM" : "AM";
    hour = hour % 12;
    if (hour === 0) hour = 12;
    const hourStr = hour < 10 ? `0${hour}` : `${hour}`;
    return `${hourStr}:${minute} ${ampm}`;
  }
  return timeStr;
}

import { Component } from "react";

class SafeErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    console.error("Dashboard caught error:", error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 text-center space-y-4 bg-muted/40 rounded-lg border border-border my-4">
          <AlertTriangle className="h-10 w-10 text-amber-500 mx-auto" />
          <h3 className="text-base font-semibold text-foreground">Something went wrong rendering the editor</h3>
          <p className="text-xs text-muted-foreground">{this.state.error?.message || "An unexpected rendering error occurred."}</p>
          <Button size="sm" onClick={() => this.setState({ hasError: false, error: null })} className="rounded-full">
            Reset & Try Again
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}

function TripEditor({ trip, onSaved, onClose }) {
  const [form, setForm] = useState(trip ? {
    ...empty, ...trip,
    optional_activities: trip.optional_activities || [],
    activity_discounts_enabled: trip.activity_discounts_enabled !== false,
    activity_discount_tiers: trip.activity_discount_tiers || empty.activity_discount_tiers,
    combo_enabled: Boolean(trip.combo_enabled),
    combo_price: trip.combo_price ?? null,
    sharing: { double: null, triple: null, quad: null, ...(trip.sharing||{}) },
    images: Array.isArray(trip.images) ? trip.images : [],
    parent_password: "",
  } : { ...empty });
  const [itnDraft, setItnDraft] = useState({ day: 1, title: "", description: "", scheduled_time: "09:00" });
  const [itineraryItems, setItineraryItems] = useState([]);
  const [loadingTrip, setLoadingTrip] = useState(Boolean(trip?.id));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (trip?.id) {
      setLoadingTrip(true);
      api.get(`/trips/${trip.id}/full`)
        .then(r => {
          const fullTrip = r.data || {};
          setForm({
            ...empty,
            ...fullTrip,
            optional_activities: fullTrip.optional_activities || [],
            activity_discounts_enabled: fullTrip.activity_discounts_enabled !== false,
            activity_discount_tiers: fullTrip.activity_discount_tiers || empty.activity_discount_tiers,
            combo_enabled: Boolean(fullTrip.combo_enabled),
            combo_price: fullTrip.combo_price ?? null,
            sharing: { double: null, triple: null, quad: null, ...(fullTrip.sharing || {}) },
            early_bird_sharing: { double: null, triple: null, quad: null, ...(fullTrip.early_bird_sharing || {}) },
            images: Array.isArray(fullTrip.images) ? fullTrip.images : [],
            checkpoints: Array.isArray(fullTrip.checkpoints) ? fullTrip.checkpoints : [],
            waypoints: Array.isArray(fullTrip.waypoints) ? fullTrip.waypoints : [],
            inclusions: Array.isArray(fullTrip.inclusions) ? fullTrip.inclusions : [],
            exclusions: Array.isArray(fullTrip.exclusions) ? fullTrip.exclusions : [],
            activities: Array.isArray(fullTrip.activities) ? fullTrip.activities : [],
            hotels: Array.isArray(fullTrip.hotels) ? fullTrip.hotels : [],
            parent_password: "",
          });
          setItineraryItems(fullTrip.itinerary || []);
        })
        .catch(err => {
          toast.error("Failed to fetch full trip details: " + formatErr(err));
        })
        .finally(() => {
          setLoadingTrip(false);
        });
    } else {
      setForm({ ...empty });
      setItineraryItems([]);
      setLoadingTrip(false);
    }
  }, [trip?.id]);

  const patch = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const addStrItem = (key) => {
    const val = prompt(`Add to ${key}:`);
    if (val) patch(key, [...(form[key]||[]), val]);
  };

  const removeStrItem = (key, idx) => {
    const list = [...(form[key]||[])];
    list.splice(idx, 1);
    patch(key, list);
  };

  const onImages = async (e) => {
    const files = Array.from(e.target.files || []);
    try {
      const b64s = await Promise.all(files.map(f => compressImageFile(f)));
      patch("images", [...(form.images||[]), ...b64s]);
    } catch (err) {
      toast.error(err.message || "Failed to compress image");
    }
  };

  const save = async () => {
    setSaving(true);
    try {
      let itemsToPublish = [...itineraryItems];
      if (itnDraft.title.trim()) {
        const formattedTime = formatTime12h(itnDraft.scheduled_time.trim()) || "09:00 AM";
        const draftItem = {
          day: itnDraft.day || 1,
          title: itnDraft.title.trim(),
          description: itnDraft.description || "",
          scheduled_time: formattedTime,
          id: `tmp-${Date.now()}`
        };
        itemsToPublish.push(draftItem);
        setItineraryItems(itemsToPublish);
        setItnDraft({ day: itnDraft.day, title: "", description: "", scheduled_time: "09:00" });
      }

      if (trip?.id) {
        const { parent_password, ...rest } = form;
        await api.patch(`/admin/trips/${trip.id}`, rest);
        if (parent_password) {
          await api.post(`/admin/trips/${trip.id}/reset-parent-password`, { password: parent_password });
        }
        for (const it of itemsToPublish) {
          if (String(it.id).startsWith("tmp-")) {
            await api.post(`/admin/trips/${trip.id}/itinerary`, {
              day: it.day,
              title: it.title,
              description: it.description || "",
              scheduled_time: formatTime12h(it.scheduled_time) || "09:00 AM",
            });
          }
        }
        toast.success("Trip updated and itinerary published");
      } else {
        if (!form.trip_code || !form.parent_password) {
          toast.error("Trip code and parent password required for parent access");
          setSaving(false);
          return;
        }
        const { data } = await api.post("/admin/trips", form);
        for (const it of itemsToPublish) {
          await api.post(`/admin/trips/${data.id}/itinerary`, {
            day: it.day,
            title: it.title,
            description: it.description || "",
            scheduled_time: formatTime12h(it.scheduled_time) || "09:00 AM",
          });
        }
        toast.success("Trip and itinerary created successfully!");
      }
      onSaved();
    } catch (e) {
      toast.error(formatErr(e));
    } finally {
      setSaving(false);
    }
  };

  const addItinerary = async () => {
    if (!itnDraft.title.trim()) {
      toast.error("Please enter a title for the itinerary item");
      return;
    }
    const formattedTime = formatTime12h(itnDraft.scheduled_time.trim()) || "09:00 AM";
    const itemData = {
      day: itnDraft.day || 1,
      title: itnDraft.title.trim(),
      description: itnDraft.description || "",
      scheduled_time: formattedTime,
    };

    if (trip?.id) {
      try {
        const { data } = await api.post(`/admin/trips/${trip.id}/itinerary`, itemData);
        setItineraryItems([...itineraryItems, data]);
        toast.success(`Added Day ${itemData.day} itinerary item`);
      } catch (e) {
        toast.error(formatErr(e));
        return;
      }
    } else {
      setItineraryItems([...itineraryItems, { ...itemData, id: `tmp-${Date.now()}` }]);
      toast.info(`Added Day ${itemData.day} itinerary item to list`);
    }
    setItnDraft({ day: itnDraft.day, title: "", description: "", scheduled_time: "09:00" });
  };

  const delItinerary = async (id) => {
    if (String(id).startsWith("tmp-")) {
      setItineraryItems(itineraryItems.filter(i => i.id !== id));
      return;
    }
    try {
      await api.delete(`/admin/itinerary/${id}`);
      setItineraryItems(itineraryItems.filter(i => i.id !== id));
    } catch (e) { toast.error(formatErr(e)); }
  };

  if (loadingTrip) {
    return (
      <div className="p-12 flex flex-col items-center justify-center space-y-3">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        <p className="text-xs text-muted-foreground font-medium">Loading full trip details & media gallery…</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-h-[75vh] overflow-y-auto pr-1 sm:pr-2">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div><Label>Trip name</Label><Input value={form.name} onChange={e=>patch("name",e.target.value)} data-testid="tf-name"/></div>
        <div><Label>Start date</Label><Input type="date" value={form.start_date?.slice(0,10)||""} onChange={e=>patch("start_date",e.target.value)} data-testid="tf-start"/></div>
        <div><Label>End date</Label><Input type="date" value={form.end_date?.slice(0,10)||""} onChange={e=>patch("end_date",e.target.value)} data-testid="tf-end"/></div>
        <div><Label>Trip code (parent login username)</Label><Input value={form.trip_code} onChange={e=>patch("trip_code",e.target.value.toUpperCase())} placeholder="MANALI2027" disabled={!!trip?.id} data-testid="tf-code"/></div>
        <div><Label>Parent password {trip?.id && "(leave blank to keep)"}</Label><Input value={form.parent_password} onChange={e=>patch("parent_password",e.target.value)} placeholder="TREK@2027" data-testid="tf-pw"/></div>
        <div><Label>Max students</Label><Input type="number" value={form.max_students} onChange={e=>patch("max_students",parseInt(e.target.value||"0"))} data-testid="tf-max"/></div>
        <div className="sm:col-span-2"><Label>Status</Label>
          <Select value={form.status||"upcoming"} onValueChange={v=>patch("status",v)}>
            <SelectTrigger data-testid="tf-status"><SelectValue/></SelectTrigger>
            <SelectContent>
              <SelectItem value="upcoming">Upcoming</SelectItem>
              <SelectItem value="ongoing">Ongoing</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="sm:col-span-2"><Label>Description</Label><Textarea value={form.description} onChange={e=>patch("description",e.target.value)} rows={3} data-testid="tf-desc"/></div>
      </div>

      <div>
        <span className="label-caps flex items-center gap-2"><DollarSign className="h-4 w-4"/>Pricing & sharing</span>
        <div className="mt-3 grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-4 gap-3">
          <div><Label>Base price</Label><Input type="number" value={form.price} onChange={e=>patch("price",parseFloat(e.target.value||"0"))} data-testid="tf-price"/></div>
          <div><Label>Double sharing</Label><Input type="number" value={form.sharing?.double||""} onChange={e=>patch("sharing",{...form.sharing,double: e.target.value ? parseFloat(e.target.value) : null})} data-testid="tf-double"/></div>
          <div><Label>Triple sharing</Label><Input type="number" value={form.sharing?.triple||""} onChange={e=>patch("sharing",{...form.sharing,triple: e.target.value ? parseFloat(e.target.value) : null})} data-testid="tf-triple"/></div>
          <div><Label>Quad sharing</Label><Input type="number" value={form.sharing?.quad||""} onChange={e=>patch("sharing",{...form.sharing,quad: e.target.value ? parseFloat(e.target.value) : null})} data-testid="tf-quad"/></div>
        </div>
      </div>

      <EarlyBirdAdminSection form={form} patch={patch} />

      <OptionalActivitiesAdminSection form={form} patch={patch} />

      <div>
        <span className="label-caps flex items-center gap-2"><ImageIcon className="h-4 w-4"/>Trip images (base64)</span>
        <Input type="file" accept="image/*" multiple onChange={onImages} className="mt-3" data-testid="tf-images"/>
        {(form.images||[]).length > 0 && (
          <div className="mt-3 grid grid-cols-2 xs:grid-cols-4 gap-2">
            {form.images.map((img, i) => (
              <div key={i} className="relative aspect-square rounded-md overflow-hidden border border-border">
                <img src={img} className="h-full w-full object-cover" alt="i"/>
                <button className="absolute top-1 right-1 h-6 w-6 rounded-full bg-destructive text-white text-xs" onClick={()=>patch("images",form.images.filter((_,idx)=>idx!==i))}>×</button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between">
          <span className="label-caps">Checkpoints on route</span>
          <Button size="sm" variant="outline" onClick={()=>patch("checkpoints",[...(form.checkpoints||[]),{lat:0,lng:0,name:""}])} className="rounded-full" data-testid="tf-add-checkpoint"><Plus className="h-3 w-3 mr-1"/>Add</Button>
        </div>
        {(form.checkpoints||[]).map((c, i) => (
          <div key={i} className="mt-2 grid grid-cols-1 sm:grid-cols-4 gap-2 items-center">
            <Input placeholder="Name" value={c.name} onChange={e=>{const l=[...form.checkpoints];l[i]={...l[i],name:e.target.value};patch("checkpoints",l);}}/>
            <Input placeholder="Lat" value={c.lat} onChange={e=>{const l=[...form.checkpoints];l[i]={...l[i],lat:parseFloat(e.target.value||"0")};patch("checkpoints",l);}}/>
            <Input placeholder="Lng" value={c.lng} onChange={e=>{const l=[...form.checkpoints];l[i]={...l[i],lng:parseFloat(e.target.value||"0")};patch("checkpoints",l);}}/>
            <Button size="icon" variant="ghost" onClick={()=>patch("checkpoints",form.checkpoints.filter((_,idx)=>idx!==i))}><Trash2 className="h-4 w-4"/></Button>
          </div>
        ))}
      </div>

      <div className="pt-4 border-t border-border space-y-3">
        <span className="label-caps flex items-center gap-2 text-primary font-bold">
          <Route className="h-4 w-4" /> Google Maps Route & Waypoint Planner
        </span>
        <p className="text-xs text-muted-foreground">
          Define full departure, destination, stops, distance, and duration.
        </p>
        <RoutePlanner
          departureData={form.departure_data}
          destinationData={form.destination_data}
          waypoints={form.waypoints || []}
          routePolyline={form.route_polyline || ""}
          totalDistance={form.total_distance || 0}
          estimatedDuration={form.estimated_duration || ""}
          onChange={(routeData) => setForm((f) => ({
            ...f,
            ...routeData,
            destination: routeData.destination_data?.name || f.destination,
          }))}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {["inclusions","exclusions","activities","hotels"].map(k => (
          <div key={k}>
            <div className="flex items-center justify-between">
              <span className="label-caps">{k}</span>
              <Button size="sm" variant="outline" onClick={()=>addStrItem(k)} className="rounded-full h-7 px-3 text-xs" data-testid={`tf-add-${k}`}><Plus className="h-3 w-3"/></Button>
            </div>
            <div className="mt-2 space-y-1">
              {(form[k]||[]).map((v,i)=>(
                <div key={i} className="flex items-center gap-2 text-sm p-2 bg-muted rounded-md">
                  <span className="flex-1 text-xs">{v}</span>
                  <button className="text-destructive text-xs" onClick={()=>removeStrItem(k,i)}>×</button>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div>
        <Label>Travel details</Label>
        <Textarea rows={3} value={form.travel_details} onChange={e=>patch("travel_details",e.target.value)} data-testid="tf-travel"/>
      </div>

      <div>
        <span className="label-caps flex items-center gap-2"><ClipboardList className="h-4 w-4"/>Itinerary (day-wise)</span>
        
        {/* TIME PICKER & ACTIVITY INPUT PANEL */}
        <div className="mt-3 bg-muted/40 p-3.5 rounded-lg border border-border space-y-3">
          <div className="text-xs font-semibold text-foreground flex items-center justify-between">
            <span>Add Schedule Activity</span>
            <span className="text-[11px] text-muted-foreground">Select time using clock selector or presets</span>
          </div>

          <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-6 gap-2.5 items-end">
            <div>
              <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">Day No.</Label>
              <Input type="number" min="1" placeholder="Day" value={itnDraft.day} onChange={e=>setItnDraft({...itnDraft,day:parseInt(e.target.value||"1")})} className="mt-1 text-xs bg-background" />
            </div>

            <div>
              <Label className="text-[10px] uppercase tracking-wider text-muted-foreground flex items-center gap-1"><Clock className="h-3 w-3 text-primary" /> Select Time</Label>
              <Input
                type="time"
                value={itnDraft.scheduled_time || "09:00"}
                onChange={e=>setItnDraft({...itnDraft,scheduled_time:e.target.value})}
                className="mt-1 text-xs cursor-pointer bg-background"
                data-testid="itn-time-picker"
              />
            </div>

            <div className="xs:col-span-2 sm:col-span-3">
              <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">Activity Title</Label>
              <Input placeholder="e.g. Reporting at Bus Stand / Trek Launch" value={itnDraft.title} onChange={e=>setItnDraft({...itnDraft,title:e.target.value})} className="mt-1 text-xs bg-background" data-testid="itn-title-input"/>
            </div>

            <Button onClick={addItinerary} type="button" className="rounded-full bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] text-white text-xs h-9" data-testid="itn-add">
              <Plus className="h-3.5 w-3.5 mr-1"/>Add Item
            </Button>
          </div>

          {/* QUICK TIME PRESET BUTTONS */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-border/40">
            <span className="text-[10px] text-muted-foreground font-medium mr-1">Quick time presets:</span>
            {[
              { label: "6:00 AM", value: "06:00" },
              { label: "8:00 AM", value: "08:00" },
              { label: "9:00 AM", value: "09:00" },
              { label: "10:00 AM", value: "10:00" },
              { label: "12:00 PM", value: "12:00" },
              { label: "2:00 PM", value: "14:00" },
              { label: "4:00 PM", value: "16:00" },
              { label: "6:00 PM", value: "18:00" },
              { label: "8:00 PM", value: "20:00" },
            ].map(preset => (
              <button
                key={preset.value}
                type="button"
                onClick={() => setItnDraft({ ...itnDraft, scheduled_time: preset.value })}
                className={`text-[10px] px-2 py-0.5 rounded-full border transition-all ${
                  itnDraft.scheduled_time === preset.value
                    ? "bg-primary text-primary-foreground border-primary font-semibold shadow-xs"
                    : "bg-background text-muted-foreground border-border hover:bg-muted"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* ITINERARY LIST ITEMS */}
        <div className="mt-3 space-y-2 max-h-60 overflow-y-auto pr-1">
          {itineraryItems.length === 0 ? (
            <div className="text-xs text-muted-foreground p-4 text-center border border-dashed rounded-md bg-muted/20">
              No itinerary items added yet. Use the inputs above to add schedule items.
            </div>
          ) : (
            sortItineraryItems(itineraryItems).map(i => (
              <div key={i.id} className="flex items-center gap-3 p-2.5 border border-border rounded-md text-xs bg-card shadow-xs">
                <Badge variant="outline" className="font-mono text-[10px]">Day {i.day}</Badge>
                <span className="text-xs font-medium text-primary flex items-center gap-1 whitespace-nowrap">
                  <Clock className="h-3 w-3" />
                  {formatTime12h(i.scheduled_time)}
                </span>
                <span className="flex-1 font-semibold text-foreground truncate">{i.title}</span>
                <button type="button" onClick={()=>delItinerary(i.id)} className="text-destructive hover:bg-destructive/10 p-1 rounded transition-colors" title="Delete item">
                  <Trash2 className="h-3.5 w-3.5"/>
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-4 border-t border-border">
        <Button variant="outline" onClick={onClose} className="rounded-full">Cancel</Button>
        <Button onClick={save} disabled={saving} className="rounded-full" data-testid="tf-save">
          {saving ? "Saving…" : trip?.id ? "Update trip" : "Publish trip"}
        </Button>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const [stats, setStats] = useState({});
  const [trips, setTrips] = useState([]);
  const [students, setStudents] = useState([]);
  const [leaders, setLeaders] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [enrollmentFilter, setEnrollmentFilter] = useState("all");
  const [selectedEnrollmentTripId, setSelectedEnrollmentTripId] = useState("all");
  const [enrollmentPaymentFilter, setEnrollmentPaymentFilter] = useState("all");
  const [enrollmentPage, setEnrollmentPage] = useState(1);
  const ENROLLMENT_PAGE_SIZE = 20;

  // Memoized enrollment filtering to prevent expensive re-filtering on unrelated re-renders
  const filteredEnrollments = useMemo(() => {
    return enrollments.filter(item => {
      if (selectedEnrollmentTripId !== "all" && item.trip_id !== selectedEnrollmentTripId) return false;
      if (enrollmentFilter === "pending" && item.contact_status === "contacted") return false;
      if (enrollmentFilter === "contacted" && item.contact_status !== "contacted") return false;
      const isPaid = item.status === "paid" || item.payment_status === "paid";
      if (enrollmentPaymentFilter === "paid" && !isPaid) return false;
      if (enrollmentPaymentFilter === "unpaid" && isPaid) return false;
      return true;
    });
  }, [enrollments, selectedEnrollmentTripId, enrollmentFilter, enrollmentPaymentFilter]);

  const totalEnrollmentPages = Math.max(1, Math.ceil(filteredEnrollments.length / ENROLLMENT_PAGE_SIZE));

  const paginatedEnrollments = useMemo(() => {
    const start = (enrollmentPage - 1) * ENROLLMENT_PAGE_SIZE;
    return filteredEnrollments.slice(start, start + ENROLLMENT_PAGE_SIZE);
  }, [filteredEnrollments, enrollmentPage]);

  useEffect(() => {
    setEnrollmentPage(1);
  }, [selectedEnrollmentTripId, enrollmentFilter, enrollmentPaymentFilter]);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [tlDialog, setTlDialog] = useState(false);
  const [tlEditing, setTlEditing] = useState(null);
  const [tlForm, setTlForm] = useState({ email:"", password:"", full_name:"", contact_number:"", years_experience:0, treks_completed:0, certifications:[], bio:"", emergency_contact:"", profile_photo:"", instagram:"" });
  const [activeTab, setActiveTab] = useState("trips");
  const [seenAlertIds, setSeenAlertIds] = useState(() => {
    try { return new Set(JSON.parse(localStorage.getItem("gg_seen_alerts") || "[]")); }
    catch { return new Set(); }
  });
  const [memoriesTripModal, setMemoriesTripModal] = useState(null);

  // Loading guards
  const [loadingStats, setLoadingStats] = useState(false);
  const [loadingTrips, setLoadingTrips] = useState(false);
  const [loadingEnrollments, setLoadingEnrollments] = useState(false);
  const [loadingAlerts, setLoadingAlerts] = useState(false);

  // Concurrency & AbortController Refs
  const isPollingAlertsRef = useRef(false);
  const isPollingEnrollmentsRef = useRef(false);
  const isPollingStatsRef = useRef(false);
  const activeTabRef = useRef(activeTab);
  const abortControllersRef = useRef({ alerts: null, enrollments: null, stats: null, loadAll: null });

  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  const loadedTabsRef = useRef({ students: false, leaders: false, alerts: false });

  const loadTabData = useCallback(async (tabName) => {
    if (loadedTabsRef.current[tabName]) return;
    try {
      if (tabName === "students") {
        console.log("[Admin Dashboard] Lazy-loading students...");
        const res = await api.get("/admin/students");
        setStudents(Array.isArray(res.data) ? res.data : []);
        loadedTabsRef.current.students = true;
      } else if (tabName === "leaders") {
        console.log("[Admin Dashboard] Lazy-loading trek leaders...");
        const res = await api.get("/admin/trek-leaders");
        setLeaders(Array.isArray(res.data) ? res.data : []);
        loadedTabsRef.current.leaders = true;
      } else if (tabName === "alerts") {
        console.log("[Admin Dashboard] Lazy-loading emergency alerts...");
        const res = await api.get("/admin/emergency-alerts");
        setAlerts(Array.isArray(res.data) ? res.data : []);
        loadedTabsRef.current.alerts = true;
      }
    } catch (e) {
      console.warn(`[Admin Dashboard] Failed to lazy-load tab ${tabName}:`, e);
    }
  }, []);

  const handleTabChange = (val) => {
    setActiveTab(val);
    loadTabData(val);
  };

  const loadAll = useCallback(() => {
    if (abortControllersRef.current.loadAll) {
      abortControllersRef.current.loadAll.abort();
    }
    const controller = new AbortController();
    abortControllersRef.current.loadAll = controller;

    setLoadingStats(true);
    setLoadingTrips(true);
    setLoadingEnrollments(true);
    setLoadingAlerts(true);

    const startTime = performance.now();
    console.log("[Admin Dashboard] Starting initial loadAll() with independent concurrency...");

    // 1. Stats (~190ms) - unblocks KPI metric cards immediately
    const statsPromise = api.get("/admin/stats", { signal: controller.signal })
      .then((res) => {
        if (!controller.signal.aborted) {
          setStats(res.data || {});
          console.log(`[Admin Dashboard] Stats rendered in ${(performance.now() - startTime).toFixed(1)} ms`);
        }
      })
      .catch((err) => {
        if (!axios.isCancel(err)) console.error("Admin stats fetch error:", err);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingStats(false);
      });

    // 2. Emergency Alerts (~150ms) - unblocks alert bell indicator immediately
    const alertsPromise = api.get("/admin/emergency-alerts", { signal: controller.signal })
      .then((res) => {
        if (!controller.signal.aborted) {
          setAlerts(Array.isArray(res.data) ? res.data : []);
          console.log(`[Admin Dashboard] Emergency alerts rendered in ${(performance.now() - startTime).toFixed(1)} ms`);
        }
      })
      .catch((err) => {
        if (!axios.isCancel(err)) console.error("Emergency alerts fetch error:", err);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingAlerts(false);
      });

    // 3. Trips (~700ms) - unblocks main tab cards
    const tripsPromise = api.get("/trips?limit=100", { signal: controller.signal })
      .then((res) => {
        if (!controller.signal.aborted) {
          setTrips(Array.isArray(res.data) ? res.data : []);
          console.log(`[Admin Dashboard] Trips rendered in ${(performance.now() - startTime).toFixed(1)} ms`);
        }
      })
      .catch((err) => {
        if (!axios.isCancel(err)) console.error("Trips fetch error:", err);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingTrips(false);
      });

    // 4. Enrollments (~1.5s) - unblocks notification banner & enrollments table
    const enrollmentsPromise = api.get("/admin/enrollments", { signal: controller.signal })
      .then((res) => {
        if (!controller.signal.aborted) {
          setEnrollments(Array.isArray(res.data) ? res.data : []);
          console.log(`[Admin Dashboard] Enrollments rendered in ${(performance.now() - startTime).toFixed(1)} ms`);
        }
      })
      .catch((err) => {
        if (!axios.isCancel(err)) console.error("Enrollments fetch error:", err);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingEnrollments(false);
      });

    return Promise.allSettled([statsPromise, alertsPromise, tripsPromise, enrollmentsPromise]).then(() => {
      if (!controller.signal.aborted) {
        console.log(`[Admin Dashboard] All dashboard streams settled in ${(performance.now() - startTime).toFixed(1)} ms`);
      }
    });
  }, []);

  useEffect(() => {
    loadAll();
    const ctls = abortControllersRef.current;
    return () => {
      if (ctls.loadAll) {
        ctls.loadAll.abort();
      }
    };
  }, [loadAll]);

  // Concurrency-Safe Recursive Polling with AbortController, Tab & Visibility Checks
  useEffect(() => {
    let alertsTimer = null;
    let enrollmentsTimer = null;
    let statsTimer = null;
    let isMounted = true;

    // 1. Emergency Alerts Poller (Every 25 seconds)
    const pollAlerts = async () => {
      if (!isMounted) return;
      if (document.visibilityState !== "visible") {
        alertsTimer = setTimeout(pollAlerts, 25000);
        return;
      }
      if (isPollingAlertsRef.current) {
        console.log("[Admin Dashboard] Emergency alerts polling skipped (already running)");
        alertsTimer = setTimeout(pollAlerts, 25000);
        return;
      }

      isPollingAlertsRef.current = true;
      if (abortControllersRef.current.alerts) abortControllersRef.current.alerts.abort();
      const controller = new AbortController();
      abortControllersRef.current.alerts = controller;

      const start = performance.now();
      try {
        const res = await api.get("/admin/emergency-alerts", { signal: controller.signal });
        if (isMounted && !controller.signal.aborted) {
          console.log(`[Admin Dashboard] Emergency alerts polled in ${(performance.now() - start).toFixed(1)} ms`);
          const freshAlerts = res.data || [];
          setAlerts(prev => {
            const prevIds = new Set(prev.map(x => x.id));
            const newOnes = freshAlerts.filter(a => !prevIds.has(a.id) && a.status === "open");
            if (newOnes.length > 0) {
              newOnes.forEach(a => {
                toast.error(`SOS · ${a.trip_name}`, { description: a.message, duration: 8000 });
              });
            }
            return freshAlerts;
          });
        }
      } catch (err) {
        if (!axios.isCancel(err) && isMounted) {
          console.warn("[Admin Dashboard] Emergency alerts poll failed:", err.message);
        }
      } finally {
        isPollingAlertsRef.current = false;
        if (isMounted) alertsTimer = setTimeout(pollAlerts, 25000);
      }
    };

    // 2. Enrollments Poller (Every 30 seconds - Only when tab is "enrollments" or active)
    const pollEnrollments = async () => {
      if (!isMounted) return;
      if (document.visibilityState !== "visible" || activeTabRef.current !== "enrollments") {
        enrollmentsTimer = setTimeout(pollEnrollments, 30000);
        return;
      }
      if (isPollingEnrollmentsRef.current) {
        console.log("[Admin Dashboard] Enrollments polling skipped (already running)");
        enrollmentsTimer = setTimeout(pollEnrollments, 30000);
        return;
      }

      isPollingEnrollmentsRef.current = true;
      if (abortControllersRef.current.enrollments) abortControllersRef.current.enrollments.abort();
      const controller = new AbortController();
      abortControllersRef.current.enrollments = controller;

      const start = performance.now();
      try {
        const res = await api.get("/admin/enrollments", { signal: controller.signal });
        if (isMounted && !controller.signal.aborted) {
          console.log(`[Admin Dashboard] Enrollments polled in ${(performance.now() - start).toFixed(1)} ms`);
          const fresh = res.data || [];
          setEnrollments(prev => {
            const prevIds = new Set(prev.map(x => x.id || x.session_id));
            const newItems = fresh.filter(x => !prevIds.has(x.id || x.session_id));
            if (newItems.length > 0) {
              newItems.forEach(item => {
                toast.success(`🎉 New Enrollment: ${item.student_name} registered for ${item.trip_name}!`, { duration: 6000 });
              });
            }
            return fresh;
          });
        }
      } catch (err) {
        if (!axios.isCancel(err) && isMounted) {
          console.warn("[Admin Dashboard] Enrollments poll failed:", err.message);
        }
      } finally {
        isPollingEnrollmentsRef.current = false;
        if (isMounted) enrollmentsTimer = setTimeout(pollEnrollments, 30000);
      }
    };

    // 3. Stats Poller (Every 60 seconds)
    const pollStats = async () => {
      if (!isMounted) return;
      if (document.visibilityState !== "visible") {
        statsTimer = setTimeout(pollStats, 60000);
        return;
      }
      if (isPollingStatsRef.current) {
        console.log("[Admin Dashboard] Stats polling skipped (already running)");
        statsTimer = setTimeout(pollStats, 60000);
        return;
      }

      isPollingStatsRef.current = true;
      if (abortControllersRef.current.stats) abortControllersRef.current.stats.abort();
      const controller = new AbortController();
      abortControllersRef.current.stats = controller;

      const start = performance.now();
      try {
        const res = await api.get("/admin/stats", { signal: controller.signal });
        if (isMounted && !controller.signal.aborted) {
          console.log(`[Admin Dashboard] Stats polled in ${(performance.now() - start).toFixed(1)} ms`);
          setStats(res.data || {});
        }
      } catch (err) {
        if (!axios.isCancel(err) && isMounted) {
          console.warn("[Admin Dashboard] Stats poll failed:", err.message);
        }
      } finally {
        isPollingStatsRef.current = false;
        if (isMounted) statsTimer = setTimeout(pollStats, 60000);
      }
    };

    // Initial delay before background polling begins
    alertsTimer = setTimeout(pollAlerts, 25000);
    enrollmentsTimer = setTimeout(pollEnrollments, 30000);
    statsTimer = setTimeout(pollStats, 60000);

    const ctls = abortControllersRef.current;
    return () => {
      isMounted = false;
      if (alertsTimer) clearTimeout(alertsTimer);
      if (enrollmentsTimer) clearTimeout(enrollmentsTimer);
      if (statsTimer) clearTimeout(statsTimer);

      Object.values(ctls).forEach(ctl => {
        if (ctl) ctl.abort();
      });
    };
  }, []);

  const toggleContactStatus = async (enrollmentId, currentStatus) => {
    const nextStatus = currentStatus === "contacted" ? "pending" : "contacted";
    try {
      await api.patch(`/admin/enrollments/${enrollmentId}/contact-status`, { contact_status: nextStatus });
      toast.success(`Marked as ${nextStatus.toUpperCase()}`);
      setEnrollments(prev => prev.map(e => (e.id === enrollmentId || e.session_id === enrollmentId) ? { ...e, contact_status: nextStatus } : e));
      setStats(prev => ({
        ...prev,
        pending_contacts: nextStatus === "contacted" ? Math.max(0, (prev.pending_contacts || 1) - 1) : (prev.pending_contacts || 0) + 1
      }));
    } catch (err) {
      toast.error(formatErr(err));
    }
  };

  const togglePaymentStatus = async (enrollmentId, currentStatus) => {
    const nextStatus = currentStatus === "paid" ? "unpaid" : "paid";
    try {
      await api.patch(`/admin/enrollments/${enrollmentId}/payment-status`, { status: nextStatus });
      toast.success(`Payment status marked as ${nextStatus.toUpperCase()}`);
      setEnrollments(prev => prev.map(e => (e.id === enrollmentId || e.session_id === enrollmentId) ? { ...e, status: nextStatus, payment_status: nextStatus } : e));
      loadAll();
    } catch (err) {
      toast.error(formatErr(err));
    }
  };

  const unseenOpenAlerts = alerts.filter(a => a.status === "open" && !seenAlertIds.has(a.id));

  const markAlertsSeen = () => {
    const ids = alerts.map(a => a.id);
    const merged = new Set([...seenAlertIds, ...ids]);
    setSeenAlertIds(merged);
    localStorage.setItem("gg_seen_alerts", JSON.stringify([...merged]));
  };

  const acknowledgeAlert = async (id, status) => {
    try {
      await api.patch(`/admin/emergency-alerts/${id}`, { status });
      toast.success(`Alert ${status}`);
      loadAll();
    } catch (e) { toast.error(formatErr(e)); }
  };

  const removeTrip = async (id) => {
    if (!window.confirm("Delete this trip?")) return;
    try { await api.delete(`/admin/trips/${id}`); toast.success("Deleted"); loadAll(); }
    catch (e) { toast.error(formatErr(e)); }
  };

  const createTL = async () => {
    const cleanPhone = String(tlForm.contact_number || "").replace(/\D/g, "").slice(-10);
    if (!cleanPhone || cleanPhone.length !== 10 || !/^[6-9]\d{9}$/.test(cleanPhone)) {
      toast.error("Please enter a valid 10-digit mobile number for the trek leader");
      return;
    }
    try {
      if (tlEditing) {
        const { email, password, ...rest } = tlForm;
        await api.patch(`/admin/trek-leaders/${tlEditing.id}`, { ...rest, contact_number: cleanPhone });
        toast.success("Trek leader updated");
      } else {
        await api.post("/admin/trek-leaders", { ...tlForm, contact_number: cleanPhone });
        toast.success("Trek leader created");
      }
      setTlDialog(false);
      setTlEditing(null);
      setTlForm({ email:"", password:"", full_name:"", contact_number:"", years_experience:0, treks_completed:0, certifications:[], bio:"", emergency_contact:"", profile_photo:"", instagram:"" });
      loadAll();
    } catch (e) { toast.error(formatErr(e)); }
  };

  const editTL = (l) => {
    setTlEditing(l);
    setTlForm({
      email: l.email, password: "",
      full_name: l.full_name, contact_number: l.contact_number,
      years_experience: l.years_experience, treks_completed: l.treks_completed,
      certifications: l.certifications || [], bio: l.bio || "",
      emergency_contact: l.emergency_contact || "",
      profile_photo: l.profile_photo || "", instagram: l.instagram || "",
    });
    setTlDialog(true);
  };

  const removeTL = async (id) => {
    if (!window.confirm("Delete this trek leader?")) return;
    try { await api.delete(`/admin/trek-leaders/${id}`); toast.success("Deleted"); loadAll(); }
    catch (e) { toast.error(formatErr(e)); }
  };

  const onTLPhoto = async (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    try {
      const b64 = await compressImageFile(f);
      setTlForm(fm => ({...fm, profile_photo: b64}));
    } catch (err) {
      toast.error(err.message || "Failed to compress photo");
    }
  };

  const assignLeader = async (tripId, tlId, remove=false) => {
    try {
      if (remove) await api.delete(`/admin/trips/${tripId}/assign-trek-leader/${tlId}`);
      else await api.post(`/admin/trips/${tripId}/assign-trek-leader/${tlId}`);
      toast.success(remove ? "Removed" : "Assigned");
      loadAll();
    } catch (e) { toast.error(formatErr(e)); }
  };

  const assignStudent = async (tripId, sId, remove=false) => {
    try {
      if (remove) await api.delete(`/admin/trips/${tripId}/assign-student/${sId}`);
      else await api.post(`/admin/trips/${tripId}/assign-student/${sId}`);
      toast.success(remove ? "Student removed from trip" : "Student added to trip");
      loadAll();
    } catch (e) { toast.error(formatErr(e)); }
  };

  const removeEnrollment = async (enrollmentId, studentName, tripName) => {
    if (!window.confirm(`Remove ${studentName || "this student"} from ${tripName || "the trip"}? This will cancel their enrollment and remove them from the trip.`)) return;
    try {
      await api.delete(`/admin/enrollments/${enrollmentId}`);
      toast.success(`Removed ${studentName || "student"} from ${tripName || "trip"}`);
      loadAll();
    } catch (err) {
      toast.error(formatErr(err));
    }
  };

  const exportCSV = () => {
    const rows = [["Name","Age","Gender","Contact","Parent","Emergency","Blood","Medical"]];
    students.forEach(s => rows.push([s.full_name,s.age,s.gender,s.contact_number,s.parent_contact_number,s.emergency_contact,s.blood_group,s.medical_conditions]));
    const csv = rows.map(r => r.map(v => `"${(v??"").toString().replace(/"/g,'""')}"`).join(",")).join("\n");
    const blob = new Blob([csv],{type:"text/csv"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href=url; a.download="students.csv"; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full bg-background text-foreground min-h-[calc(100vh-73px)] py-6 sm:py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col xs:flex-row xs:items-end justify-between gap-3 sm:gap-4">
          <div>
            <span className="label-caps text-muted-foreground">Admin control</span>
            <h1 className="mt-1 sm:mt-2 font-display text-2xl sm:text-4xl tracking-tight text-foreground font-semibold">Operations Center</h1>
          </div>
          <div className="flex items-center gap-3 self-start xs:self-auto">
            <button
              data-testid="admin-alert-bell"
              onClick={() => { setActiveTab("alerts"); markAlertsSeen(); }}
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-foreground hover:bg-muted transition-colors"
              style={{transition:"background-color .2s ease"}}
              aria-label="Emergency alerts"
            >
              <Bell className="h-5 w-5"/>
              {unseenOpenAlerts.length > 0 && (
                <span data-testid="admin-alert-count" className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-destructive text-white text-[11px] font-semibold flex items-center justify-center">
                  {unseenOpenAlerts.length}
                </span>
              )}
            </button>
            <Button
              size="sm"
              variant="outline"
              onClick={async () => {
                try {
                  toast.info("Triggering SEO Pre-render & deployment rebuild...");
                  const res = await api.post("/admin/trigger-deploy");
                  if (res.data?.ok) {
                    toast.success("Deployment rebuild triggered! Updated snapshots will be live shortly.");
                  } else {
                    toast.info(res.data?.message || "Rebuild webhook throttled (cooldown active)");
                  }
                } catch (e) {
                  toast.error("Failed to trigger deploy: " + formatErr(e));
                }
              }}
              className="rounded-full text-xs font-semibold border-border hover:bg-muted hidden sm:inline-flex items-center gap-1.5 cursor-pointer"
              title="Trigger a Vercel build to refresh Google Search and WhatsApp preview snapshots"
            >
              🚀 Refresh SEO Pre-Render
            </Button>
            <Badge className="bg-card text-foreground border border-border hover:bg-card font-medium">Super Admin</Badge>
          </div>
        </div>

        <div className="mt-6 sm:mt-8 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 sm:gap-4">
          {[
            { l: "Trips", v: stats.total_trips ?? (trips?.length ?? 0) },
            { l: "Upcoming", v: stats.upcoming_trips ?? (trips?.filter(t => (t.status || "upcoming") === "upcoming")?.length ?? 0) },
            { l: "Ongoing", v: stats.ongoing_trips ?? (trips?.filter(t => t.status === "ongoing")?.length ?? 0) },
            { l: "Completed", v: stats.completed_trips ?? (trips?.filter(t => t.status === "completed")?.length ?? 0) },
            { l: "Students", v: stats.total_students ?? 0 },
            { l: "Trek Leaders", v: stats.total_trek_leaders ?? stats.total_leaders ?? 0 },
            { l: "Bookings total", v: stats.total_bookings ?? (enrollments?.length ?? 0) },
            { l: "Pending contact", v: stats.pending_contacts ?? (enrollments?.filter(e => e.contact_status !== "contacted")?.length ?? 0) },
          ].map(s => (
            <div key={s.l} className="bg-card border border-border rounded-md p-3.5 sm:p-4 shadow-sm min-w-0" title={`${s.l}: ${s.v ?? 0}`}>
              <div className="stat-num text-xl sm:text-2xl font-semibold text-foreground truncate">{s.v ?? 0}</div>
              <div className="label-caps text-muted-foreground text-[10px] sm:text-xs mt-1 truncate">{s.l}</div>
            </div>
          ))}
        </div>

        {/* ENROLLMENT NOTIFICATIONS BANNER (LATEST STUDENT AT TOP) */}
        <div className="mt-6 sm:mt-8 bg-card border border-border rounded-xl p-4 sm:p-5 shadow-sm space-y-4" data-testid="enrollment-notification-banner">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 font-bold flex-shrink-0">
                <Bell className="h-4 w-4" />
              </span>
              <div>
                <h2 className="font-display text-base sm:text-lg font-semibold text-foreground flex flex-wrap items-center gap-2">
                  Student Enrollment Notifications
                  <Badge className="bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200 border-amber-300 font-semibold text-[11px]" data-testid="pending-contact-count">
                    {enrollments.filter(e => e.contact_status !== "contacted").length} Pending Contact
                  </Badge>
                </h2>
                <p className="text-xs text-muted-foreground">
                  Latest enrolled student is placed at the top. Click status button to toggle between <strong>Pending</strong> (default) and <strong>Contacted</strong>.
                </p>
              </div>
            </div>

            <Button
              size="sm"
              variant="outline"
              onClick={() => setActiveTab("enrollments")}
              className="rounded-full text-xs border-border hover:bg-muted ml-auto sm:ml-0"
            >
              View All ({enrollments.length})
            </Button>
          </div>

          {/* RECENT ENROLLMENTS LIST (LATEST ON TOP) */}
          {enrollments.length === 0 ? (
            <div className="text-xs text-muted-foreground py-4 text-center">
              {loadingEnrollments ? "Loading student enrollments..." : "No student enrollments yet."}
            </div>
          ) : (
            <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1 scrollbar-none">
              {enrollments.slice(0, 10).map((item) => {
                const isContacted = item.contact_status === "contacted";
                const phoneNum = item.student_contact || item.contact_number || item.parent_contact_number || item.parent_contact || "";
                const cleanPhone = phoneNum.replace(/\D/g, "");
                const enrollmentKey = item.id || item.session_id;

                let dateDisplay = "Recently";
                if (item.created_at || item.paid_at) {
                  try {
                    const d = new Date(item.created_at || item.paid_at);
                    if (!isNaN(d.getTime())) {
                      dateDisplay = d.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
                    }
                  } catch (e) {}
                }

                return (
                  <div
                    key={enrollmentKey}
                    data-testid={`enrollment-item-${enrollmentKey}`}
                    className={`p-3.5 rounded-lg border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isContacted
                        ? "bg-muted/30 border-border opacity-80"
                        : "bg-amber-500/5 border-amber-500/30 dark:bg-amber-950/20"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`h-9 w-9 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0 ${
                        isContacted ? "bg-muted text-muted-foreground" : "bg-amber-500 text-white"
                      }`}>
                        {item.student_name?.[0] || "S"}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold text-foreground flex flex-wrap items-center gap-1.5">
                          <span>{item.student_name}</span>
                          {item.student_email && <span className="text-xs font-normal text-muted-foreground truncate">({item.student_email})</span>}
                        </div>
                        <div className="text-xs text-muted-foreground flex flex-wrap items-center gap-2 mt-0.5">
                          <span className="font-semibold text-foreground">{item.trip_name}</span>
                          {item.trip_destination && <span>· {item.trip_destination}</span>}
                          <span>· Enrolled {dateDisplay}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-auto">
                      {/* WhatsApp Button */}
                      {cleanPhone && (
                        <a
                          href={`https://wa.me/${cleanPhone.length === 10 ? '91' + cleanPhone : cleanPhone}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium transition-colors"
                        >
                          <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                        </a>
                      )}

                      {/* Contact Status Button (Pending by default / Contacted toggle) */}
                      <Button
                        size="sm"
                        data-testid={`toggle-contact-${enrollmentKey}`}
                        onClick={() => toggleContactStatus(enrollmentKey, item.contact_status)}
                        className={`rounded-full px-3.5 text-xs font-semibold transition-all ${
                          isContacted
                            ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-200 border border-emerald-300"
                            : "bg-amber-500 hover:bg-amber-600 text-white shadow-xs"
                        }`}
                      >
                        {isContacted ? (
                          <><CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Contacted</>
                        ) : (
                          <>⏳ Pending (Mark Contacted)</>
                        )}
                      </Button>

                      {/* Remove Student from Trip */}
                      <Button
                        size="sm"
                        variant="ghost"
                        title="Remove student from trip"
                        data-testid={`remove-enrollment-banner-${enrollmentKey}`}
                        onClick={() => removeEnrollment(enrollmentKey, item.student_name, item.trip_name)}
                        className="h-8 w-8 p-0 rounded-full text-destructive hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <Tabs value={activeTab} onValueChange={handleTabChange} className="mt-6 sm:mt-8">
          <TabsList className="rounded-full bg-muted border border-border p-1 h-auto overflow-x-auto scrollbar-none flex-nowrap w-full min-w-0 justify-start sm:justify-start gap-1">
            <TabsTrigger value="trips" data-testid="admin-tab-trips" className="rounded-full flex-shrink-0 px-3.5 sm:px-4 py-2 text-xs font-semibold data-[state=active]:bg-[hsl(150_25%_18%)] dark:data-[state=active]:bg-[hsl(150_25%_25%)] data-[state=active]:text-white hover:bg-foreground/5 hover:text-foreground data-[state=active]:hover:bg-[hsl(150_25%_18%)] data-[state=active]:hover:text-white transition-all whitespace-nowrap">Trips</TabsTrigger>
            <TabsTrigger value="enrollments" data-testid="admin-tab-enrollments" className="relative rounded-full flex-shrink-0 px-3.5 sm:px-4 py-2 text-xs font-semibold data-[state=active]:bg-[hsl(150_25%_18%)] dark:data-[state=active]:bg-[hsl(150_25%_25%)] data-[state=active]:text-white hover:bg-foreground/5 hover:text-foreground data-[state=active]:hover:bg-[hsl(150_25%_18%)] data-[state=active]:hover:text-white transition-all whitespace-nowrap">
              Enrollments & Follow-ups
              {enrollments.filter(e => e.contact_status !== "contacted").length > 0 && (
                <span className="ml-1.5 min-w-[18px] h-4 px-1 rounded-full bg-amber-500 text-white text-[10px] font-semibold flex items-center justify-center inline-flex">
                  {enrollments.filter(e => e.contact_status !== "contacted").length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="students" data-testid="admin-tab-students" className="rounded-full flex-shrink-0 px-3.5 sm:px-4 py-2 text-xs font-semibold data-[state=active]:bg-[hsl(150_25%_18%)] dark:data-[state=active]:bg-[hsl(150_25%_25%)] data-[state=active]:text-white hover:bg-foreground/5 hover:text-foreground data-[state=active]:hover:bg-[hsl(150_25%_18%)] data-[state=active]:hover:text-white transition-all whitespace-nowrap">Students</TabsTrigger>
            <TabsTrigger value="leaders" data-testid="admin-tab-leaders" className="rounded-full flex-shrink-0 px-3.5 sm:px-4 py-2 text-xs font-semibold data-[state=active]:bg-[hsl(150_25%_18%)] dark:data-[state=active]:bg-[hsl(150_25%_25%)] data-[state=active]:text-white hover:bg-foreground/5 hover:text-foreground data-[state=active]:hover:bg-[hsl(150_25%_18%)] data-[state=active]:hover:text-white transition-all whitespace-nowrap">Trek Leaders</TabsTrigger>
            <TabsTrigger value="alerts" data-testid="admin-tab-alerts" className="relative rounded-full flex-shrink-0 px-3.5 sm:px-4 py-2 text-xs font-semibold data-[state=active]:bg-[hsl(150_25%_18%)] dark:data-[state=active]:bg-[hsl(150_25%_25%)] data-[state=active]:text-white hover:bg-foreground/5 hover:text-foreground data-[state=active]:hover:bg-[hsl(150_25%_18%)] data-[state=active]:hover:text-white transition-all whitespace-nowrap">
              Emergency
              {unseenOpenAlerts.length > 0 && (
                <span className="ml-1.5 min-w-[18px] h-4 px-1 rounded-full bg-destructive text-white text-[10px] font-semibold flex items-center justify-center inline-flex">
                  {unseenOpenAlerts.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="referrals" data-testid="admin-tab-referrals" className="rounded-full flex-shrink-0 px-3.5 sm:px-4 py-2 text-xs font-semibold data-[state=active]:bg-[hsl(150_25%_18%)] dark:data-[state=active]:bg-[hsl(150_25%_25%)] data-[state=active]:text-white hover:bg-foreground/5 hover:text-foreground data-[state=active]:hover:bg-[hsl(150_25%_18%)] data-[state=active]:hover:text-white transition-all whitespace-nowrap">
              Marketing → Referral Codes
            </TabsTrigger>
            <TabsTrigger value="activities" data-testid="admin-tab-activities" className="rounded-full flex-shrink-0 px-3.5 sm:px-4 py-2 text-xs font-semibold data-[state=active]:bg-[hsl(150_25%_18%)] dark:data-[state=active]:bg-[hsl(150_25%_25%)] data-[state=active]:text-white hover:bg-foreground/5 hover:text-foreground data-[state=active]:hover:bg-[hsl(150_25%_18%)] data-[state=active]:hover:text-white transition-all whitespace-nowrap">
              Activities & Combos
            </TabsTrigger>
            <TabsTrigger value="feedback" data-testid="admin-tab-feedback" className="rounded-full flex-shrink-0 px-3.5 sm:px-4 py-2 text-xs font-semibold data-[state=active]:bg-[hsl(150_25%_18%)] dark:data-[state=active]:bg-[hsl(150_25%_25%)] data-[state=active]:text-white hover:bg-foreground/5 hover:text-foreground data-[state=active]:hover:bg-[hsl(150_25%_18%)] data-[state=active]:hover:text-white transition-all whitespace-nowrap">
              Reviews & Moderation
            </TabsTrigger>
          </TabsList>

          <TabsContent value="trips" className="mt-6 space-y-6">
            {/* SEO & WHATSAPP DATA FRESHNESS CALLOUT BANNER */}
            <div className="p-4 rounded-2xl bg-muted/40 border border-border/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs shadow-xs">
              <div>
                <div className="font-bold text-foreground flex items-center gap-1.5">
                  <span>🌐</span> Search Engine & WhatsApp Link Previews
                </div>
                <div className="text-muted-foreground mt-0.5 max-w-2xl leading-relaxed">
                  Pre-rendered HTML for Googlebot and WhatsApp scrapers updates on every production build. When trip prices, dates, or inclusions change, trigger a rebuild so crawlers see the latest details.
                </div>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={async () => {
                  try {
                    toast.info("Triggering SEO Pre-render & deployment rebuild...");
                    const res = await api.post("/admin/trigger-deploy");
                    if (res.data?.ok) {
                      toast.success("Rebuild triggered successfully! Updated snapshots will be live in ~1-2 minutes.");
                    } else {
                      toast.info(res.data?.message || "Rebuild webhook throttled (5-min cooldown active)");
                    }
                  } catch (e) {
                    toast.error("Failed to trigger deploy: " + formatErr(e));
                  }
                }}
                className="rounded-full text-xs font-semibold shrink-0 cursor-pointer"
              >
                🚀 Refresh SEO Pre-Render
              </Button>
            </div>

            <AdminFeaturedPromoManager trips={trips} />

            <div className="flex justify-end">
              <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
                <DialogTrigger asChild>
                  <Button onClick={()=>{setEditing(null);setEditorOpen(true);}} className="rounded-full bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] dark:bg-[hsl(150_25%_25%)] dark:hover:bg-[hsl(150_25%_32%)] text-white px-6 transition-colors text-xs sm:text-sm" data-testid="admin-create-trip"><Plus className="h-4 w-4 mr-1"/>New trip</Button>
                </DialogTrigger>
                <DialogContent className="max-w-6xl max-h-[92vh] overflow-y-auto">
                  <DialogHeader><DialogTitle className="text-lg sm:text-xl font-semibold text-foreground">{editing ? "Edit trip" : "Publish new trip"}</DialogTitle></DialogHeader>
                  <SafeErrorBoundary>
                    <TripEditor trip={editing} onSaved={()=>{setEditorOpen(false);loadAll();}} onClose={()=>setEditorOpen(false)}/>
                  </SafeErrorBoundary>
                </DialogContent>
              </Dialog>
            </div>
            {trips.length === 0 && (
              <Card className="bg-card border border-border rounded-md shadow-sm">
                <CardContent className="p-8 text-center text-muted-foreground">
                  {loadingTrips ? "Loading trips..." : "No trips yet. Create one."}
                </CardContent>
              </Card>
            )}
            {trips.map(t => (
              <div key={t.id} className="bg-card border border-border rounded-md p-3.5 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 shadow-sm" data-testid={`admin-trip-${t.id}`}>
                <div className="h-20 sm:h-16 w-full sm:w-24 rounded-md overflow-hidden bg-muted border border-border flex-shrink-0">
                  {t.images?.[0] && <img src={t.images[0]} className="h-full w-full object-cover" alt=""/>}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-foreground text-sm sm:text-base">{t.name}</div>
                  <div className="text-xs text-primary font-semibold">{t.destination} · {inr(t.price)}</div>
                  <div className="text-xs text-muted-foreground flex flex-wrap items-center gap-2 mt-1">
                    <KeyRound className="h-3 w-3 text-[hsl(150_25%_18%)] dark:text-[hsl(150_25%_32%)]"/>{t.trip_code} · <Calendar className="h-3 w-3 text-[hsl(150_25%_18%)] dark:text-[hsl(150_25%_32%)]"/> {new Date(t.start_date).toLocaleDateString("en-IN")} → {new Date(t.end_date).toLocaleDateString("en-IN")}
                  </div>
                </div>
                <Badge className="bg-[hsl(150_25%_18%)] dark:bg-[hsl(150_25%_25%)] text-white hover:bg-[hsl(150_25%_25%)] dark:hover:bg-[hsl(150_25%_32%)] transition-colors self-start sm:self-auto text-xs">{t.status}</Badge>
                <div className="flex flex-wrap gap-2 w-full sm:w-auto border-t sm:border-t-0 pt-2 sm:pt-0 border-border/40">
                  <Dialog onOpenChange={(open) => { if (open) loadTabData("leaders"); }}>
                    <DialogTrigger asChild>
                      <Button size="sm" variant="outline" className="rounded-full border-border text-foreground hover:bg-muted transition-colors text-xs" data-testid={`assign-tl-${t.id}`}>Assign leaders</Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader><DialogTitle className="text-base sm:text-lg font-semibold text-foreground">Assign trek leaders — {t.name}</DialogTitle></DialogHeader>
                      <div className="space-y-2 max-h-80 overflow-y-auto">
                        {leaders.map(l => {
                          const assigned = (t.assigned_trek_leader_ids||[]).includes(l.id) || (t.assigned_leader_ids||[]).includes(l.id) || (l.user_id && ((t.assigned_trek_leader_ids||[]).includes(l.user_id) || (t.assigned_leader_ids||[]).includes(l.user_id)));
                          return (
                            <div key={l.id} className="flex items-center justify-between p-3 border border-border rounded-md bg-background">
                              <div>
                                <div className="text-sm font-semibold text-foreground">{l.full_name}</div>
                                <div className="text-xs text-muted-foreground">{l.email} · {l.years_experience}y experience</div>
                              </div>
                              <Button size="sm" className={`rounded-full px-4 transition-colors text-xs ${assigned?"bg-destructive text-white hover:bg-destructive/90":"bg-[hsl(150_25%_18%)] dark:bg-[hsl(150_25%_25%)] text-white hover:bg-[hsl(150_25%_25%)] dark:hover:bg-[hsl(150_25%_32%)]"}`} onClick={()=>assignLeader(t.id, l.id, assigned)}>
                                {assigned?"Remove":"Assign"}
                              </Button>
                            </div>
                          );
                        })}
                      </div>
                    </DialogContent>
                  </Dialog>
                  <Dialog onOpenChange={(open) => { if (open) loadTabData("students"); }}>
                    <DialogTrigger asChild>
                      <Button size="sm" variant="outline" className="rounded-full border-border text-foreground hover:bg-muted transition-colors text-xs" data-testid={`assign-students-${t.id}`}>Assign students</Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-lg">
                      <DialogHeader><DialogTitle className="text-base sm:text-lg font-semibold text-foreground">Assign students — {t.name}</DialogTitle></DialogHeader>
                      <p className="text-xs text-muted-foreground">Manually add or remove students from this trip (bypasses payment).</p>
                      <div className="space-y-2 max-h-80 overflow-y-auto mt-2">
                        {students.length === 0 && <div className="text-sm text-muted-foreground p-4 text-center">No students registered yet.</div>}
                        {students.map(s => {
                          const assigned = (t.assigned_student_ids||[]).includes(s.id);
                          return (
                            <div key={s.id} className="flex items-center justify-between p-3 border border-border rounded-md bg-background" data-testid={`assign-student-row-${s.id}`}>
                              <div>
                                <div className="text-sm font-semibold text-foreground">{s.full_name}</div>
                                <div className="text-xs text-muted-foreground">Age {s.age||"—"} · {s.blood_group||"—"} · {s.contact_number||"no phone"}</div>
                              </div>
                              <Button size="sm" className={`rounded-full px-4 transition-colors text-xs ${assigned?"bg-destructive text-white hover:bg-destructive/90":"bg-[hsl(150_25%_18%)] dark:bg-[hsl(150_25%_25%)] text-white hover:bg-[hsl(150_25%_25%)] dark:hover:bg-[hsl(150_25%_32%)]"}`} onClick={()=>assignStudent(t.id, s.id, assigned)} data-testid={`assign-student-btn-${s.id}`}>
                                {assigned?"Remove":"Add"}
                              </Button>
                            </div>
                          );
                        })}
                      </div>
                    </DialogContent>
                  </Dialog>
                  <Button size="sm" variant="outline" className="border-amber-600/40 text-amber-800 dark:text-amber-300 hover:bg-amber-500/10 transition-colors text-xs gap-1 rounded-full cursor-pointer" onClick={() => setMemoriesTripModal(t)}>
                    <ImageIcon className="h-3 w-3" /> Memories Gallery
                  </Button>
                  <Button size="sm" variant="outline" className="border-border text-foreground hover:bg-muted transition-colors" onClick={()=>{setEditing(t);setEditorOpen(true);}} data-testid={`edit-trip-${t.id}`}><Edit className="h-3 w-3"/></Button>
                  <Button size="sm" variant="destructive" className="bg-destructive text-white hover:bg-destructive/90 transition-colors cursor-pointer" onClick={()=>removeTrip(t.id)} data-testid={`delete-trip-${t.id}`}><Trash2 className="h-3 w-3"/></Button>
                </div>
              </div>
            ))}
          </TabsContent>

          {/* DEDICATED ENROLLMENTS & ATTENDED STUDENTS DIRECTORY TAB */}
          <TabsContent value="enrollments" className="mt-6 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-card border border-border rounded-lg p-4 sm:p-5 shadow-xs">
              <div className="space-y-1">
                <h3 className="font-display text-base sm:text-lg font-bold text-foreground flex items-center gap-2">
                  <span>🎓 Enrolled & Attended Students Directory</span>
                </h3>
                <p className="text-xs text-muted-foreground">
                  View and manage student trip attendance, payment verification, and follow-up status.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {/* TRIP SELECTOR DROPDOWN */}
                <div className="min-w-[200px]">
                  <select
                    value={selectedEnrollmentTripId}
                    onChange={(e) => setSelectedEnrollmentTripId(e.target.value)}
                    className="w-full h-9 text-xs rounded-full border border-border bg-background px-3 font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary cursor-pointer"
                    data-testid="admin-enrollment-trip-select"
                  >
                    <option value="all">All Expeditions ({enrollments.length})</option>
                    {trips.map(t => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.destination})
                      </option>
                    ))}
                  </select>
                </div>

                {/* PAYMENT STATUS FILTER */}
                <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-full border border-border/60">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase px-2">Payment:</span>
                  <button
                    type="button"
                    onClick={() => setEnrollmentPaymentFilter("all")}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${enrollmentPaymentFilter === "all" ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"}`}
                  >
                    All
                  </button>
                  <button
                    type="button"
                    onClick={() => setEnrollmentPaymentFilter("paid")}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${enrollmentPaymentFilter === "paid" ? "bg-emerald-600 text-white shadow-xs" : "text-muted-foreground hover:text-foreground"}`}
                  >
                    Paid
                  </button>
                  <button
                    type="button"
                    onClick={() => setEnrollmentPaymentFilter("unpaid")}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${enrollmentPaymentFilter === "unpaid" ? "bg-rose-600 text-white shadow-xs" : "text-muted-foreground hover:text-foreground"}`}
                  >
                    Unpaid
                  </button>
                </div>

                {/* CONTACT FOLLOW-UP FILTER */}
                <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-full border border-border/60">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase px-2">Contact:</span>
                  <button
                    type="button"
                    onClick={() => setEnrollmentFilter("all")}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${enrollmentFilter === "all" ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"}`}
                  >
                    All
                  </button>
                  <button
                    type="button"
                    onClick={() => setEnrollmentFilter("pending")}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${enrollmentFilter === "pending" ? "bg-amber-500 text-white shadow-xs" : "text-muted-foreground hover:text-foreground"}`}
                  >
                    Pending
                  </button>
                  <button
                    type="button"
                    onClick={() => setEnrollmentFilter("contacted")}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${enrollmentFilter === "contacted" ? "bg-emerald-600 text-white shadow-xs" : "text-muted-foreground hover:text-foreground"}`}
                  >
                    Contacted
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-card border border-border rounded-md overflow-x-auto shadow-sm scrollbar-none">
              <table className="w-full text-xs sm:text-sm min-w-[780px]">
                <thead>
                  <tr className="border-b border-border text-left bg-muted">
                    <th className="p-3 label-caps text-muted-foreground">Student Name</th>
                    <th className="p-3 label-caps text-muted-foreground">Enrolled Expedition</th>
                    <th className="p-3 label-caps text-muted-foreground">Contact Info</th>
                    <th className="p-3 label-caps text-muted-foreground">Sharing & Date</th>
                    <th className="p-3 label-caps text-muted-foreground text-center">Payment Status</th>
                    <th className="p-3 label-caps text-muted-foreground text-center">Contact Status</th>
                    <th className="p-3 label-caps text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedEnrollments.map((item) => {
                      const isContacted = item.contact_status === "contacted";
                      const isPaid = item.status === "paid" || item.payment_status === "paid";
                      const phoneNum = item.student_contact || item.contact_number || item.parent_contact_number || item.parent_contact || "";
                      const cleanPhone = phoneNum.replace(/\D/g, "");
                      const parentPhoneNum = item.parent_contact || item.parent_contact_number || "";
                      const enrollmentKey = item.id || item.session_id;

                      let dateDisplay = "Recently";
                      if (item.created_at || item.paid_at) {
                        try {
                          const d = new Date(item.created_at || item.paid_at);
                          if (!isNaN(d.getTime())) {
                            dateDisplay = d.toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
                          }
                        } catch (e) {}
                      }

                      return (
                        <tr key={enrollmentKey} className="border-b border-border/50 text-foreground/90 hover:bg-muted/30 transition-colors">
                          <td className="p-3 font-semibold">
                            <div className="text-foreground font-bold">{item.student_name}</div>
                            <div className="text-xs font-normal text-muted-foreground">{item.student_email}</div>
                          </td>
                          <td className="p-3">
                            <div className="font-semibold text-foreground">{item.trip_name}</div>
                            <div className="text-xs text-muted-foreground">{item.trip_destination} {item.trip_code && `(${item.trip_code})`}</div>
                            {item.activities_selected?.length > 0 && (
                              <div className="mt-1 flex flex-wrap items-center gap-1">
                                <Badge variant="outline" className="text-[10px] font-medium bg-primary/5 text-primary border-primary/20">
                                  + {item.activities_selected.map(a => a.name).join(", ")}
                                  {Number(item.discount_amount) > 0 ? (
                                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold ml-1">
                                      ({inr(item.activities_total_after_discount || item.activity_amount)} • Save {inr(item.discount_amount)})
                                    </span>
                                  ) : (
                                    <span className="ml-1">({inr(item.activities_total_after_discount || item.activity_amount || item.activities_subtotal)})</span>
                                  )}
                                </Badge>
                              </div>
                            )}
                          </td>
                          <td className="p-3 text-xs">
                            <div className="font-medium text-foreground">{phoneNum || "No phone"}</div>
                            {parentPhoneNum && <div className="text-muted-foreground text-[11px]">Parent: {parentPhoneNum}</div>}
                          </td>
                          <td className="p-3 text-xs whitespace-nowrap">
                            <div className="capitalize font-medium">
                              {item.sharing_type === "single" || item.sharing_type === "standard" || !item.sharing_type
                                ? "Standard"
                                : `${item.sharing_type} Sharing`}
                            </div>
                            <div className="text-muted-foreground text-[11px]">{dateDisplay}</div>
                          </td>
                          {/* SEPARATE PAYMENT STATUS COLUMN */}
                          <td className="p-3 text-center">
                            <div className="flex flex-col items-center gap-1">
                              <Badge className={isPaid ? "bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-200 text-xs font-semibold" : "bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950 dark:text-rose-200 text-xs font-semibold"}>
                                {isPaid ? "💰 Paid" : "⏳ Unpaid / Pending"}
                              </Badge>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => togglePaymentStatus(enrollmentKey, item.status || item.payment_status)}
                                className="rounded-full text-[11px] h-6 px-2.5 border-border cursor-pointer"
                                data-testid={`toggle-payment-${enrollmentKey}`}
                              >
                                {isPaid ? "Mark Unpaid" : "Mark Paid"}
                              </Button>
                            </div>
                          </td>
                          {/* SEPARATE CONTACT STATUS COLUMN */}
                          <td className="p-3 text-center">
                            <div className="flex flex-col items-center gap-1">
                              <Badge className={isContacted ? "bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-200 text-xs font-semibold" : "bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950 dark:text-amber-200 text-xs font-semibold"}>
                                {isContacted ? "✅ Contacted" : "⏳ Pending Follow-up"}
                              </Badge>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => toggleContactStatus(enrollmentKey, item.contact_status)}
                                className="rounded-full text-[11px] h-6 px-2.5 border-border cursor-pointer"
                                data-testid={`toggle-contact-${enrollmentKey}`}
                              >
                                {isContacted ? "Mark Pending" : "Mark Contacted"}
                              </Button>
                            </div>
                          </td>
                          {/* ACTIONS COLUMN */}
                          <td className="p-3">
                            <div className="flex items-center gap-2">
                              {cleanPhone && (
                                <a
                                  href={`https://wa.me/${cleanPhone.length === 10 ? '91' + cleanPhone : cleanPhone}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium transition-colors"
                                >
                                  <MessageCircle className="h-3 w-3" /> WhatsApp
                                </a>
                              )}

                              <Button
                                size="sm"
                                variant="ghost"
                                title="Remove student from trip"
                                data-testid={`remove-enrollment-${enrollmentKey}`}
                                onClick={() => removeEnrollment(enrollmentKey, item.student_name, item.trip_name)}
                                className="rounded-full text-xs text-destructive hover:bg-destructive/10 hover:text-destructive px-2.5 flex items-center gap-1 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" /> Remove
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  {filteredEnrollments.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-6 text-center text-muted-foreground">
                        {enrollments.length === 0 ? (loadingEnrollments ? "Loading student enrollments..." : "No student enrollments found.") : "No student enrollments match the selected filters."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {filteredEnrollments.length > ENROLLMENT_PAGE_SIZE && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-muted-foreground" data-testid="admin-enrollment-pagination">
                <div>
                  Showing {(enrollmentPage - 1) * ENROLLMENT_PAGE_SIZE + 1} to {Math.min(enrollmentPage * ENROLLMENT_PAGE_SIZE, filteredEnrollments.length)} of {filteredEnrollments.length} enrollments
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={enrollmentPage <= 1}
                    onClick={() => setEnrollmentPage(p => Math.max(1, p - 1))}
                    className="h-8 rounded-full text-xs cursor-pointer"
                    data-testid="admin-enrollments-prev-page"
                  >
                    Previous
                  </Button>
                  <span className="font-semibold px-2 text-foreground">Page {enrollmentPage} of {totalEnrollmentPages}</span>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={enrollmentPage >= totalEnrollmentPages}
                    onClick={() => setEnrollmentPage(p => Math.min(totalEnrollmentPages, p + 1))}
                    className="h-8 rounded-full text-xs cursor-pointer"
                    data-testid="admin-enrollments-next-page"
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="students" className="mt-6 space-y-4">
            <div className="flex justify-end">
              <Button variant="outline" onClick={exportCSV} className="rounded-full border-border text-foreground hover:bg-muted px-6 transition-colors text-xs sm:text-sm" data-testid="admin-export-students">Export CSV</Button>
            </div>
            <div className="bg-card border border-border rounded-md overflow-x-auto shadow-sm scrollbar-none">
              <table className="w-full text-xs sm:text-sm min-w-[500px]">
                <thead><tr className="border-b border-border text-left bg-muted">
                  <th className="p-3 label-caps text-muted-foreground">Name</th><th className="p-3 label-caps text-muted-foreground">Age</th>
                  <th className="p-3 label-caps text-muted-foreground">Contact</th><th className="p-3 label-caps text-muted-foreground">Parent</th>
                  <th className="p-3 label-caps text-muted-foreground">Blood</th><th className="p-3 label-caps text-muted-foreground">Trips</th>
                  <th className="p-3 label-caps text-muted-foreground">Manage / Remove</th>
                </tr></thead>
                <tbody>
                  {students.map(s => {
                    const studentTrips = trips.filter(t => 
                      (t.assigned_student_ids || []).includes(s.id) || 
                      (s.user_id && (t.assigned_student_ids || []).includes(s.user_id)) || 
                      (s.trip_ids || []).includes(t.id)
                    );
                    const contact = s.contact_number || s.phone || s.student_contact || "";
                    const parentContact = s.parent_contact_number || s.parent_contact || s.emergency_contact || "";

                    return (
                      <tr key={s.id || s.user_id} className="border-b border-border/50 text-foreground/90" data-testid={`admin-student-${s.id}`}>
                        <td className="p-3 font-semibold whitespace-nowrap">
                          <div>{s.full_name}</div>
                          {s.email && <div className="text-[11px] font-normal text-muted-foreground">{s.email}</div>}
                        </td>
                        <td className="p-3">{s.age || "—"}</td>
                        <td className="p-3 whitespace-nowrap font-medium">{contact || "—"}</td>
                        <td className="p-3 whitespace-nowrap">{parentContact || "—"}</td>
                        <td className="p-3">{s.blood_group || "—"}</td>
                        <td className="p-3 font-bold text-[hsl(150_25%_18%)] dark:text-[hsl(150_25%_32%)]">{studentTrips.length}</td>
                        <td className="p-3">
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button size="sm" variant="outline" className="rounded-full text-xs border-border" data-testid={`manage-student-trips-${s.id}`}>
                                Manage Trips ({studentTrips.length})
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-md">
                              <DialogHeader><DialogTitle className="text-base sm:text-lg font-semibold text-foreground">Trips for {s.full_name}</DialogTitle></DialogHeader>
                              <div className="space-y-2.5 max-h-80 overflow-y-auto mt-2">
                                {studentTrips.length === 0 ? (
                                  <div className="text-xs text-muted-foreground p-4 text-center">Not enrolled in any trips.</div>
                                ) : (
                                  studentTrips.map(tr => (
                                    <div key={tr.id} className="flex items-center justify-between p-3 border border-border rounded-md bg-card text-xs">
                                      <div>
                                        <div className="font-semibold text-foreground">{tr.name}</div>
                                        <div className="text-muted-foreground">{tr.destination}</div>
                                      </div>
                                      <Button
                                        size="sm"
                                        variant="destructive"
                                        className="rounded-full text-xs px-3 py-1 bg-destructive text-white hover:bg-destructive/90"
                                        onClick={() => assignStudent(tr.id, s.id, true)}
                                        data-testid={`unassign-student-dialog-${s.id}-${tr.id}`}
                                      >
                                        Remove from trip
                                      </Button>
                                    </div>
                                  ))
                                )}
                              </div>
                            </DialogContent>
                          </Dialog>
                        </td>
                      </tr>
                    );
                  })}
                  {students.length===0 && <tr><td colSpan={7} className="p-6 text-center text-muted-foreground">No students yet.</td></tr>}
                </tbody>
              </table>
            </div>
          </TabsContent>

          <TabsContent value="leaders" className="mt-6 space-y-4">
            <div className="flex justify-end">
              <Dialog open={tlDialog} onOpenChange={(v)=>{setTlDialog(v); if(!v){setTlEditing(null);setTlForm({ email:"", password:"", full_name:"", contact_number:"", years_experience:0, treks_completed:0, certifications:[], bio:"", emergency_contact:"", profile_photo:"", instagram:"" });}}}>
                <DialogTrigger asChild>
                  <Button className="rounded-full bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] dark:bg-[hsl(150_25%_25%)] dark:hover:bg-[hsl(150_25%_32%)] text-white px-6 transition-colors text-xs sm:text-sm" onClick={()=>{setTlEditing(null);}} data-testid="admin-add-leader"><Plus className="h-4 w-4 mr-1"/>Add trek leader</Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
                  <DialogHeader><DialogTitle className="text-lg sm:text-xl font-semibold text-foreground">{tlEditing ? "Edit trek leader" : "New trek leader"}</DialogTitle></DialogHeader>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2 flex items-center gap-4">
                      <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-full bg-muted overflow-hidden flex items-center justify-center border border-border flex-shrink-0">
                        {tlForm.profile_photo
                          ? <img src={tlForm.profile_photo} alt="photo" className="h-full w-full object-cover"/>
                          : <span className="text-xl sm:text-2xl font-semibold text-muted-foreground">{tlForm.full_name?.[0] || "?"}</span>}
                      </div>
                      <div className="flex-1 min-w-0">
                        <Label>Profile photo</Label>
                        <Input type="file" accept="image/*" onChange={onTLPhoto} className="border-border bg-background text-foreground focus-visible:ring-[hsl(150_25%_18%)] text-xs sm:text-sm mt-1" data-testid="tl-photo-input"/>
                        {tlForm.profile_photo && <button className="text-xs text-destructive mt-1 hover:underline" onClick={()=>setTlForm({...tlForm, profile_photo: ""})}>Remove photo</button>}
                      </div>
                    </div>
                    <div><Label>Full name</Label><Input value={tlForm.full_name} onChange={e=>setTlForm({...tlForm,full_name:e.target.value})} className="border-border bg-background text-foreground focus-visible:ring-[hsl(150_25%_18%)] text-xs sm:text-sm mt-1" data-testid="tl-full-name"/></div>
                    <div><Label>Email {tlEditing && <span className="text-xs text-muted-foreground">(locked)</span>}</Label><Input value={tlForm.email} onChange={e=>setTlForm({...tlForm,email:e.target.value})} disabled={!!tlEditing} className="border-border bg-background text-foreground focus-visible:ring-[hsl(150_25%_18%)] text-xs sm:text-sm mt-1" data-testid="tl-email"/></div>
                    {!tlEditing && <div><Label>Password</Label><Input value={tlForm.password} onChange={e=>setTlForm({...tlForm,password:e.target.value})} className="border-border bg-background text-foreground focus-visible:ring-[hsl(150_25%_18%)] text-xs sm:text-sm mt-1" data-testid="tl-password"/></div>}
                    <div><Label>Contact (10-digit number)</Label><Input type="tel" maxLength={10} placeholder="9876543210" value={tlForm.contact_number} onChange={e=>setTlForm({...tlForm,contact_number:e.target.value.replace(/\D/g, "").slice(0, 10)})} className="border-border bg-background text-foreground focus-visible:ring-[hsl(150_25%_18%)] text-xs sm:text-sm mt-1"/></div>
                    <div><Label>Instagram handle</Label><Input value={tlForm.instagram} onChange={e=>setTlForm({...tlForm,instagram:e.target.value.replace(/^@/, "")})} placeholder="rohan.explores" className="border-border bg-background text-foreground focus-visible:ring-[hsl(150_25%_18%)] text-xs sm:text-sm mt-1" data-testid="tl-instagram"/></div>
                    <div><Label>Years experience</Label><Input type="number" value={tlForm.years_experience} onChange={e=>setTlForm({...tlForm,years_experience:parseInt(e.target.value||"0")})} className="border-border bg-background text-foreground focus-visible:ring-[hsl(150_25%_18%)] text-xs sm:text-sm mt-1"/></div>
                    <div><Label>Treks completed</Label><Input type="number" value={tlForm.treks_completed} onChange={e=>setTlForm({...tlForm,treks_completed:parseInt(e.target.value||"0")})} className="border-border bg-background text-foreground focus-visible:ring-[hsl(150_25%_18%)] text-xs sm:text-sm mt-1"/></div>
                    <div><Label>Emergency contact</Label><Input value={tlForm.emergency_contact} onChange={e=>setTlForm({...tlForm,emergency_contact:e.target.value})} className="border-border bg-background text-foreground focus-visible:ring-[hsl(150_25%_18%)] text-xs sm:text-sm mt-1"/></div>
                    <div><Label>Certifications (comma sep)</Label><Input value={(tlForm.certifications||[]).join(",")} onChange={e=>setTlForm({...tlForm,certifications:e.target.value.split(",").map(x=>x.trim()).filter(Boolean)})} className="border-border bg-background text-foreground focus-visible:ring-[hsl(150_25%_18%)] text-xs sm:text-sm mt-1"/></div>
                    <div className="sm:col-span-2"><Label>Bio</Label><Textarea value={tlForm.bio} onChange={e=>setTlForm({...tlForm,bio:e.target.value})} className="border-border bg-background text-foreground focus-visible:ring-[hsl(150_25%_18%)] text-xs sm:text-sm mt-1"/></div>
                  </div>
                  <DialogFooter>
                    <Button onClick={createTL} className="rounded-full bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] dark:bg-[hsl(150_25%_25%)] dark:hover:bg-[hsl(150_25%_32%)] text-white px-6 transition-colors text-xs sm:text-sm" data-testid="tl-create-submit">{tlEditing ? "Save changes" : "Create"}</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {leaders.map(l => (
                <div key={l.id} className="bg-card border border-border rounded-md p-4 shadow-sm" data-testid={`admin-leader-${l.id}`}>
                  <div className="flex gap-3">
                    <div className="h-12 w-12 sm:h-14 sm:w-14 rounded-full bg-[hsl(150_25%_18%)] dark:bg-[hsl(150_25%_25%)] text-white flex items-center justify-center font-semibold overflow-hidden flex-shrink-0">
                      {l.profile_photo
                        ? <img src={l.profile_photo} className="h-full w-full object-cover" alt={l.full_name}/>
                        : l.full_name?.[0]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-foreground text-sm sm:text-base truncate">{l.full_name}</div>
                      <div className="text-xs text-muted-foreground truncate">{l.email} · {l.contact_number}</div>
                      <div className="text-xs mt-1 text-foreground/90">{l.years_experience} yrs · {l.treks_completed} treks</div>
                      {l.instagram && (
                        <a href={`https://instagram.com/${l.instagram}`} target="_blank" rel="noreferrer"
                           className="text-xs text-primary font-semibold mt-1 inline-flex items-center gap-1 hover:underline" data-testid={`tl-instagram-${l.id}`}>
                          @{l.instagram}
                        </a>
                      )}
                    </div>
                    <div className="flex flex-col gap-1">
                      <Button size="icon" variant="ghost" onClick={()=>editTL(l)} className="text-foreground hover:bg-muted transition-colors" data-testid={`tl-edit-${l.id}`}><Edit className="h-4 w-4"/></Button>
                      <Button size="icon" variant="ghost" onClick={()=>removeTL(l.id)} className="text-destructive hover:bg-muted transition-colors" data-testid={`tl-delete-${l.id}`}><Trash2 className="h-4 w-4"/></Button>
                    </div>
                  </div>
                  {l.bio && <p className="mt-2 text-xs text-foreground/90 border-t border-border/50 pt-2">{l.bio}</p>}
                </div>
              ))}
              {leaders.length === 0 && <div className="text-sm text-muted-foreground md:col-span-2">No trek leaders yet.</div>}
            </div>
          </TabsContent>

          <TabsContent value="alerts" className="mt-6 space-y-3">
            {alerts.length === 0 && <div className="text-sm text-muted-foreground">No emergency alerts.</div>}
            {alerts.map(a => (
              <div key={a.id} className={`bg-card border border-border rounded-md p-4 border-l-4 shadow-sm ${a.severity === "high" ? "border-l-destructive" : a.severity === "medium" ? "border-l-yellow-500" : "border-l-blue-500"}`} data-testid={`admin-alert-${a.id}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <AlertTriangle className={`h-4 w-4 ${a.severity==="high"?"text-destructive":"text-yellow-600"}`}/>
                  <Badge variant={a.severity==="high"?"destructive":"outline"} data-testid={`alert-severity-${a.id}`}>{a.severity}</Badge>
                  <Badge variant="outline" data-testid={`alert-status-${a.id}`}>{a.status}</Badge>
                  <span className="text-xs text-muted-foreground">{new Date(a.created_at).toLocaleString("en-IN")}</span>
                </div>
                <div className="mt-3">
                  <div className="label-caps text-[10px] text-muted-foreground">Trip</div>
                  <div className="text-sm font-semibold text-foreground" data-testid={`alert-trip-name-${a.id}`}>
                    {a.trip_name} {a.trip_destination && <span className="text-muted-foreground font-normal">· {a.trip_destination}</span>}
                    {a.trip_code && <span className="font-mono text-xs text-muted-foreground ml-2">({a.trip_code})</span>}
                  </div>
                </div>
                <div className="mt-3 text-xs sm:text-sm text-foreground/90">{a.message}</div>
                <div className="mt-4 flex flex-col xs:flex-row xs:items-center justify-between gap-2 border-t border-border/50 pt-3">
                  <div className="text-xs text-muted-foreground">Raised by {a.raised_by}</div>
                  {a.status === "open" && (
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={()=>acknowledgeAlert(a.id, "acknowledged")} className="rounded-full border-border text-foreground hover:bg-muted transition-colors text-xs" data-testid={`ack-alert-${a.id}`}>
                        Acknowledge
                      </Button>
                      <Button size="sm" onClick={()=>acknowledgeAlert(a.id, "resolved")} className="rounded-full bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] dark:bg-[hsl(150_25%_25%)] dark:hover:bg-[hsl(150_25%_32%)] text-white px-4 transition-colors text-xs" data-testid={`resolve-alert-${a.id}`}>
                        <CheckCircle2 className="h-3 w-3 mr-1"/>Resolve
                      </Button>
                    </div>
                  )}
                  {a.status === "acknowledged" && (
                    <Button size="sm" onClick={()=>acknowledgeAlert(a.id, "resolved")} className="rounded-full bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] dark:bg-[hsl(150_25%_25%)] dark:hover:bg-[hsl(150_25%_32%)] text-white px-4 transition-colors text-xs" data-testid={`resolve-alert-${a.id}`}>
                      <CheckCircle2 className="h-3 w-3 mr-1"/>Mark resolved
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </TabsContent>

          <TabsContent value="referrals" className="mt-6">
            <AdminReferralsManager />
          </TabsContent>

          <TabsContent value="activities" className="mt-6">
            <AdminActivitiesReport trips={trips} />
          </TabsContent>

          <TabsContent value="feedback" className="mt-6">
            <AdminFeedbackManager />
          </TabsContent>
        </Tabs>

        {/* TRIP MEMORIES DIALOG */}
        {memoriesTripModal && (
          <Dialog open={Boolean(memoriesTripModal)} onOpenChange={(op) => { if (!op) setMemoriesTripModal(null); }}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto rounded-3xl p-6 sm:p-8 border border-border bg-card">
              <DialogHeader className="border-b border-border pb-4">
                <DialogTitle className="text-xl font-bold font-display text-foreground">
                  Trip Memories & Photo Gallery — {memoriesTripModal.name}
                </DialogTitle>
              </DialogHeader>
              <AdminMemoriesManager trip={memoriesTripModal} />
            </DialogContent>
          </Dialog>
        )}
      </div>
    </div>
  );
}
