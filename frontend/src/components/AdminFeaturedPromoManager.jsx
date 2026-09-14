import { useEffect, useState } from "react";
import { api, inr, formatErr } from "@/lib/api";
import { getCheapestPricingDetails } from "@/lib/earlyBird";
import { toast } from "@/components/ui/sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sparkles, Calendar, Eye, Save, Layers, Clock, CheckCircle2, AlertTriangle, MapPin, Zap } from "lucide-react";
import FeaturedPromoModal from "@/components/FeaturedPromoModal";

export default function AdminFeaturedPromoManager({ trips = [] }) {
  const [promoConfig, setPromoConfig] = useState({
    enabled: true,
    trip_id: "",
    promo_start: "",
    promo_end: "",
    redisplay_hours: 24,
    priority: 1,
  });
  const [initialConfig, setInitialConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    fetchConfig();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchConfig = async () => {
    try {
      const { data } = await api.get("/admin/featured-promo");
      if (data) {
        setPromoConfig((prev) => ({
          ...prev,
          ...data,
          trip_id: data.trip_id || prev.trip_id || (trips.length > 0 ? trips[0].id : ""),
          redisplay_hours: data.redisplay_hours || 24,
        }));
        setInitialConfig(data);
      }
    } catch (e) {
      toast.error(formatErr(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (trips.length > 0 && !promoConfig.trip_id) {
      setPromoConfig((prev) => ({
        ...prev,
        trip_id: trips[0].id,
      }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trips]);

  const handleSave = async () => {
    if (promoConfig.enabled && !promoConfig.trip_id) {
      toast.error("Please select an expedition to feature in the promotion.");
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.put("/admin/featured-promo", promoConfig);
      toast.success("Featured trip promotion updated and published live!");
      if (data?.config) {
        setPromoConfig((prev) => ({ ...prev, ...data.config }));
        setInitialConfig(data.config);
      }
    } catch (e) {
      toast.error(formatErr(e));
    } finally {
      setSaving(false);
    }
  };

  const handleClearDates = () => {
    setPromoConfig((prev) => ({
      ...prev,
      enabled: true,
      promo_start: "",
      promo_end: "",
    }));
    toast.info("Date filters cleared. Click 'Save & Publish' to activate promotion immediately.");
  };

  const selectedTrip = trips.find((t) => t.id === promoConfig.trip_id) || trips[0];

  // Evaluate live status
  const getStatus = () => {
    if (!promoConfig.enabled) {
      return { status: "disabled", label: "Disabled / Inactive", color: "bg-muted text-muted-foreground border-border" };
    }
    const now = new Date();
    if (promoConfig.promo_start) {
      const start = new Date(promoConfig.promo_start);
      if (now < start) {
        return { status: "scheduled", label: `Scheduled (Starts ${start.toLocaleDateString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })})`, color: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30" };
      }
    }
    if (promoConfig.promo_end) {
      const end = new Date(promoConfig.promo_end);
      if (now > end) {
        return { status: "expired", label: "Expired", color: "bg-destructive/10 text-destructive border-destructive/30" };
      }
    }
    return { status: "live", label: "🟢 Live on Homepage", color: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30" };
  };

  const currentStatus = getStatus();
  const pricing = selectedTrip ? getCheapestPricingDetails(selectedTrip) : null;
  const isDirty = initialConfig && JSON.stringify(promoConfig) !== JSON.stringify(initialConfig);

  if (loading) {
    return <div className="p-4 text-xs text-muted-foreground animate-pulse">Loading featured promotion config…</div>;
  }

  return (
    <Card className="border border-border/80 shadow-xs bg-card overflow-hidden">
      <CardContent className="p-5 sm:p-6 space-y-5">
        {/* HEADER & TOGGLE */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border/60">
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-bold text-base text-foreground">
              <Sparkles className="h-4 w-4 text-[hsl(150_25%_18%)] dark:text-emerald-400" />
              <span>Homepage Featured Trip Promotion</span>
              <Badge variant="outline" className={`text-[11px] font-semibold px-2.5 py-0.5 ${currentStatus.color}`}>
                {currentStatus.label}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Spotlight an expedition on the homepage with an automated editorial pop-up modal & floating widget.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Switch
              id="promo-toggle"
              checked={promoConfig.enabled}
              onCheckedChange={(v) => setPromoConfig({ ...promoConfig, enabled: v })}
              data-testid="promo-toggle-switch"
            />
            <Label htmlFor="promo-toggle" className="text-xs font-semibold cursor-pointer">
              {promoConfig.enabled ? "ACTIVE" : "DISABLED"}
            </Label>
          </div>
        </div>

        {/* SETTINGS FORM */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          {/* SELECT FEATURED TRIP */}
          <div className="sm:col-span-2 space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">Choose Featured Trip</Label>
            <Select
              value={promoConfig.trip_id || (trips.length > 0 ? trips[0].id : "")}
              onValueChange={(v) => setPromoConfig({ ...promoConfig, trip_id: v })}
            >
              <SelectTrigger data-testid="promo-trip-select" className="text-xs bg-background">
                <SelectValue placeholder="Select an expedition to feature…" />
              </SelectTrigger>
              <SelectContent>
                {trips.map((t) => (
                  <SelectItem key={t.id} value={t.id} className="text-xs">
                    {t.name} ({t.destination})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* REDISPLAY INTERVAL */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-primary" /> Re-display After Dismissal
            </Label>
            <Select
              value={String(promoConfig.redisplay_hours || 24)}
              onValueChange={(v) => setPromoConfig({ ...promoConfig, redisplay_hours: parseInt(v, 10) })}
            >
              <SelectTrigger className="text-xs bg-background">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1" className="text-xs">Every 1 Hour</SelectItem>
                <SelectItem value="6" className="text-xs">Every 6 Hours</SelectItem>
                <SelectItem value="12" className="text-xs">Every 12 Hours</SelectItem>
                <SelectItem value="24" className="text-xs">Every 24 Hours (Default)</SelectItem>
                <SelectItem value="48" className="text-xs">Every 48 Hours</SelectItem>
                <SelectItem value="168" className="text-xs">Every 7 Days</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* DISPLAY PRIORITY */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground flex items-center gap-1">
              <Layers className="h-3.5 w-3.5 text-primary" /> Priority
            </Label>
            <Input
              type="number"
              min="1"
              max="100"
              value={promoConfig.priority || 1}
              onChange={(e) => setPromoConfig({ ...promoConfig, priority: parseInt(e.target.value || "1", 10) })}
              className="text-xs bg-background"
              data-testid="promo-priority-input"
            />
          </div>

          {/* DURATION STARTS */}
          <div className="space-y-1.5 sm:col-span-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold text-foreground flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-primary" /> Display Starts (Optional)
              </Label>
              <button
                type="button"
                onClick={() => setPromoConfig({ ...promoConfig, promo_start: "" })}
                className="text-[10px] text-muted-foreground hover:text-foreground underline cursor-pointer"
              >
                Start Immediately
              </button>
            </div>
            <Input
              type="datetime-local"
              value={promoConfig.promo_start?.slice(0, 16) || ""}
              onChange={(e) => setPromoConfig({ ...promoConfig, promo_start: e.target.value })}
              className="text-xs bg-background"
              data-testid="promo-start-input"
            />
          </div>

          {/* DURATION ENDS */}
          <div className="space-y-1.5 sm:col-span-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold text-foreground flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-primary" /> Display Ends (Optional)
              </Label>
              <button
                type="button"
                onClick={() => setPromoConfig({ ...promoConfig, promo_end: "" })}
                className="text-[10px] text-muted-foreground hover:text-foreground underline cursor-pointer"
              >
                No Expiry
              </button>
            </div>
            <Input
              type="datetime-local"
              value={promoConfig.promo_end?.slice(0, 16) || ""}
              onChange={(e) => setPromoConfig({ ...promoConfig, promo_end: e.target.value })}
              className="text-xs bg-background"
              data-testid="promo-end-input"
            />
          </div>
        </div>

        {/* SELECTED TRIP MINI PREVIEW */}
        {selectedTrip && (
          <div className="p-3.5 rounded-xl bg-muted/40 border border-border/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3">
              <div className="h-12 w-16 rounded-lg overflow-hidden bg-muted border border-border shrink-0">
                <img
                  src={selectedTrip.images?.[0] || "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1200&q=80"}
                  alt={selectedTrip.name}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="space-y-0.5">
                <div className="font-semibold text-foreground">{selectedTrip.name}</div>
                <div className="text-muted-foreground flex items-center gap-2">
                  <span className="inline-flex items-center gap-0.5"><MapPin className="h-3 w-3 text-emerald-600" /> {selectedTrip.destination}</span>
                  <span>•</span>
                  <span>From <strong className="font-mono text-foreground">{inr(pricing?.effectivePrice || selectedTrip.price)}</strong></span>
                  {pricing?.isEarlyBird && <Badge className="bg-emerald-600 text-white text-[9px] py-0 px-1.5">Early Bird</Badge>}
                </div>
              </div>
            </div>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleClearDates}
              className="text-[11px] h-8 text-primary hover:bg-primary/10 rounded-full"
            >
              <Zap className="h-3 w-3 mr-1" /> Make Live Now (Clear Dates)
            </Button>
          </div>
        )}

        {/* ACTION BUTTONS */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border/60">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              if (!selectedTrip) {
                toast.info("Please select a trip first to preview the modal.");
                return;
              }
              setShowPreview(true);
            }}
            className="rounded-full border-border text-foreground hover:bg-muted text-xs cursor-pointer"
            data-testid="promo-preview-btn"
          >
            <Eye className="h-3.5 w-3.5 mr-1.5 text-primary" /> Preview Modal Before Publishing
          </Button>

          <Button
            type="button"
            onClick={handleSave}
            disabled={saving}
            size="sm"
            className="rounded-full bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] text-white px-6 text-xs cursor-pointer"
            data-testid="promo-save-btn"
          >
            <Save className="h-3.5 w-3.5 mr-1.5" /> {saving ? "Publishing…" : isDirty ? "Save & Publish Changes *" : "Save & Publish Promotion"}
          </Button>
        </div>

        {/* LIVE PREVIEW MODAL */}
        {showPreview && selectedTrip && (
          <FeaturedPromoModal
            promoData={{ active: true, config: promoConfig, trip: selectedTrip }}
            isPreview={true}
            onClosePreview={() => setShowPreview(false)}
          />
        )}
      </CardContent>
    </Card>
  );
}
