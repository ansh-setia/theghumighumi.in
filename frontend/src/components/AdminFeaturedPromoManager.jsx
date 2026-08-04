import { useEffect, useState } from "react";
import { api, formatErr } from "@/lib/api";
import { toast } from "@/components/ui/sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sparkles, Calendar, Eye, Save, AlertCircle, Layers } from "lucide-react";
import FeaturedPromoModal from "@/components/FeaturedPromoModal";

export default function AdminFeaturedPromoManager({ trips = [] }) {
  const [promoConfig, setPromoConfig] = useState({
    enabled: false,
    trip_id: "",
    promo_start: "",
    promo_end: "",
    priority: 1,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    try {
      const { data } = await api.get("/admin/featured-promo");
      if (data) setPromoConfig(data);
    } catch (e) {
      toast.error(formatErr(e));
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (promoConfig.enabled && !promoConfig.trip_id) {
      toast.error("Please select a trip to feature in the promotion.");
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.put("/admin/featured-promo", promoConfig);
      toast.success("Featured trip promotion published successfully!");
      if (data?.config) setPromoConfig(data.config);
    } catch (e) {
      toast.error(formatErr(e));
    } finally {
      setSaving(false);
    }
  };

  const selectedTrip = trips.find((t) => t.id === promoConfig.trip_id);

  if (loading) {
    return <div className="p-4 text-xs text-muted-foreground">Loading featured promotion config…</div>;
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
            </div>
            <p className="text-xs text-muted-foreground">
              Promote a high-converting trip on the homepage with an automated editorial pop-up modal & floating widget.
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
              {promoConfig.enabled ? "ACTIVE (Showing on Homepage)" : "DISABLED"}
            </Label>
          </div>
        </div>

        {/* SETTINGS FORM */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          {/* SELECT FEATURED TRIP */}
          <div className="sm:col-span-2 space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">Choose Featured Trip</Label>
            <Select
              value={promoConfig.trip_id}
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

          {/* DISPLAY PRIORITY */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground flex items-center gap-1">
              <Layers className="h-3.5 w-3.5 text-primary" /> Priority Level
            </Label>
            <Input
              type="number"
              min="1"
              max="100"
              value={promoConfig.priority}
              onChange={(e) => setPromoConfig({ ...promoConfig, priority: parseInt(e.target.value || "1", 10) })}
              className="text-xs bg-background"
              data-testid="promo-priority-input"
            />
          </div>

          {/* DURATION STARTS */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-primary" /> Display Starts
            </Label>
            <Input
              type="datetime-local"
              value={promoConfig.promo_start?.slice(0, 16) || ""}
              onChange={(e) => setPromoConfig({ ...promoConfig, promo_start: e.target.value })}
              className="text-xs bg-background"
              data-testid="promo-start-input"
            />
          </div>

          {/* DURATION ENDS */}
          <div className="space-y-1.5 sm:col-span-2 md:col-span-2">
            <Label className="text-xs font-semibold text-foreground flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-primary" /> Display Ends (Optional)
            </Label>
            <Input
              type="datetime-local"
              value={promoConfig.promo_end?.slice(0, 16) || ""}
              onChange={(e) => setPromoConfig({ ...promoConfig, promo_end: e.target.value })}
              className="text-xs bg-background"
              data-testid="promo-end-input"
            />
          </div>
        </div>

        {/* ACTION BUTTONS */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border/60">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              if (!promoConfig.trip_id) {
                toast.info("Please select a trip first to preview the modal.");
                return;
              }
              setShowPreview(true);
            }}
            className="rounded-full border-border text-foreground hover:bg-muted text-xs"
            data-testid="promo-preview-btn"
          >
            <Eye className="h-3.5 w-3.5 mr-1.5 text-primary" /> Preview Modal Before Publishing
          </Button>

          <Button
            type="button"
            onClick={handleSave}
            disabled={saving}
            size="sm"
            className="rounded-full bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] text-white px-6 text-xs"
            data-testid="promo-save-btn"
          >
            <Save className="h-3.5 w-3.5 mr-1.5" /> {saving ? "Publishing…" : "Save & Publish Promotion"}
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
