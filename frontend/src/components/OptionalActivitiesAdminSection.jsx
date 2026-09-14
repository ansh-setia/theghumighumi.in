import React from "react";
import { Plus, Trash2, ArrowUp, ArrowDown, Sparkles, Image as ImageIcon, Info, Compass, Tag, AlertTriangle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { inr } from "@/lib/api";

function toBase64(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = rej;
    r.readAsDataURL(file);
  });
}

const DEFAULT_TIERS = [
  { min_activities: 2, discount_amount: 100 },
  { min_activities: 3, discount_amount: 200 },
  { min_activities: 4, discount_amount: 350 },
];

export default function OptionalActivitiesAdminSection({ form, patch }) {
  const activities = form.optional_activities || [];
  const discountsEnabled = form.activity_discounts_enabled !== false;
  const tiers = form.activity_discount_tiers || [];

  // Sort prices ascending for subtotal capping warning check
  const validPrices = activities
    .map((a) => Number(a.price) || 0)
    .filter((p) => p > 0)
    .sort((a, b) => a - b);

  const addActivity = () => {
    const newId = `act_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
    const newAct = {
      id: newId,
      name: "",
      description: "",
      price: 0,
      capacity: null,
      image: "",
    };
    patch("optional_activities", [...activities, newAct]);
  };

  const updateActivity = (id, field, value) => {
    const updated = activities.map((act) => {
      if (act.id === id) {
        return { ...act, [field]: value };
      }
      return act;
    });
    patch("optional_activities", updated);
  };

  const removeActivity = (id) => {
    patch("optional_activities", activities.filter((a) => a.id !== id));
  };

  const moveActivity = (idx, direction) => {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= activities.length) return;
    const newArr = [...activities];
    const temp = newArr[idx];
    newArr[idx] = newArr[targetIdx];
    newArr[targetIdx] = temp;
    patch("optional_activities", newArr);
  };

  const handleImageUpload = async (id, file) => {
    if (!file) return;
    try {
      const b64 = await toBase64(file);
      updateActivity(id, "image", b64);
    } catch (err) {
      console.error("Image conversion failed", err);
    }
  };

  // Tier operations
  const addTier = () => {
    const nextMin = tiers.length > 0 ? Math.max(...tiers.map((t) => Number(t.min_activities) || 0)) + 1 : 2;
    const newTier = { min_activities: nextMin, discount_amount: 100 };
    patch("activity_discount_tiers", [...tiers, newTier]);
  };

  const updateTier = (idx, field, value) => {
    const updated = tiers.map((t, i) => {
      if (i === idx) {
        return { ...t, [field]: value };
      }
      return t;
    });
    patch("activity_discount_tiers", updated);
  };

  const removeTier = (idx) => {
    patch("activity_discount_tiers", tiers.filter((_, i) => i !== idx));
  };

  const loadDefaultTiers = () => {
    patch("activity_discount_tiers", DEFAULT_TIERS);
    patch("activity_discounts_enabled", true);
  };

  return (
    <div className="pt-4 border-t border-border space-y-5">
      {/* 1. SECTION HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <span className="label-caps flex items-center gap-2 text-primary font-bold">
            <Compass className="h-4 w-4" /> Optional Activities
          </span>
          <p className="text-xs text-muted-foreground mt-0.5">
            Add optional add-on activities with individual prices, slot capacities, and image previews.
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={addActivity}
          className="rounded-full h-8 text-xs font-semibold gap-1 self-start sm:self-auto border-primary/40 hover:bg-primary/10"
          data-testid="add-activity-btn"
        >
          <Plus className="h-3.5 w-3.5 text-primary" /> Add Activity
        </Button>
      </div>

      {/* 2. ACTIVITIES LIST */}
      {activities.length === 0 ? (
        <div className="p-4 rounded-xl border border-dashed border-border/80 bg-muted/20 text-center text-xs text-muted-foreground">
          No optional activities added yet. Click <strong>Add Activity</strong> above to create add-ons like Boating, Zip-lining, ATV Ride, etc.
        </div>
      ) : (
        <div className="space-y-3">
          {activities.map((act, idx) => (
            <div
              key={act.id}
              className="p-3.5 rounded-xl border border-border bg-card/60 hover:border-border/80 transition-all space-y-3"
            >
              {/* HEADER BAR */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-muted-foreground font-mono">#{idx + 1}</span>
                  <span className="text-xs sm:text-sm font-bold text-foreground">
                    {act.name?.trim() || "Untitled Activity"}
                  </span>
                  {Number(act.price) > 0 && (
                    <Badge variant="secondary" className="text-[10px] font-mono px-2 py-0.5">
                      {inr(act.price)}
                    </Badge>
                  )}
                  {act.capacity && Number(act.capacity) > 0 && (
                    <Badge variant="outline" className="text-[10px] px-2 py-0.5 text-muted-foreground">
                      Max {act.capacity} slots
                    </Badge>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    disabled={idx === 0}
                    onClick={() => moveActivity(idx, -1)}
                    className="h-7 w-7 text-muted-foreground hover:text-foreground"
                    title="Move up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    disabled={idx === activities.length - 1}
                    onClick={() => moveActivity(idx, 1)}
                    className="h-7 w-7 text-muted-foreground hover:text-foreground"
                    title="Move down"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={() => removeActivity(act.id)}
                    className="h-7 w-7 text-destructive hover:bg-destructive/10"
                    title="Delete activity"
                    data-testid={`delete-activity-${act.id}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              {/* INPUT FIELDS */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-1">
                <div className="sm:col-span-5 space-y-1">
                  <Label className="text-[11px]">Activity Name *</Label>
                  <Input
                    placeholder="e.g. Boating / Zip-lining"
                    value={act.name || ""}
                    onChange={(e) => updateActivity(act.id, "name", e.target.value)}
                    className="h-8 text-xs"
                    data-testid={`act-name-${idx}`}
                  />
                </div>

                <div className="sm:col-span-3 space-y-1">
                  <Label className="text-[11px]">Individual Price (₹) *</Label>
                  <Input
                    type="number"
                    min="0"
                    placeholder="e.g. 150"
                    value={act.price || ""}
                    onChange={(e) => updateActivity(act.id, "price", parseFloat(e.target.value) || 0)}
                    className="h-8 text-xs font-mono"
                    data-testid={`act-price-${idx}`}
                  />
                </div>

                <div className="sm:col-span-4 space-y-1">
                  <Label className="text-[11px]">Max Capacity / Slots (Optional)</Label>
                  <Input
                    type="number"
                    min="1"
                    placeholder="Unlimited if blank"
                    value={act.capacity || ""}
                    onChange={(e) => updateActivity(act.id, "capacity", e.target.value ? parseInt(e.target.value, 10) : null)}
                    className="h-8 text-xs font-mono"
                    data-testid={`act-capacity-${idx}`}
                  />
                </div>

                <div className="sm:col-span-8 space-y-1">
                  <Label className="text-[11px]">Short Description</Label>
                  <Input
                    placeholder="e.g. 30 mins scenic pedal boating on the lake"
                    value={act.description || ""}
                    onChange={(e) => updateActivity(act.id, "description", e.target.value)}
                    className="h-8 text-xs"
                    data-testid={`act-desc-${idx}`}
                  />
                </div>

                <div className="sm:col-span-4 space-y-1">
                  <Label className="text-[11px]">Activity Image (Optional)</Label>
                  <div className="flex items-center gap-2">
                    {act.image ? (
                      <div className="relative h-8 w-12 rounded border overflow-hidden shrink-0 bg-muted">
                        <img src={act.image} alt={act.name} className="h-full w-full object-cover" />
                        <button
                          type="button"
                          onClick={() => updateActivity(act.id, "image", "")}
                          className="absolute inset-0 bg-black/60 text-white flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity text-[10px]"
                        >
                          ✕
                        </button>
                      </div>
                    ) : null}
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageUpload(act.id, e.target.files?.[0])}
                      className="h-8 text-[11px] file:py-0 file:px-2 file:text-[10px]"
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 3. ACTIVITY DISCOUNT TIERS CONFIGURATION */}
      <div className="p-4 rounded-xl border border-primary/20 bg-primary/5 space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary shrink-0" />
            <div>
              <div className="text-xs sm:text-sm font-bold text-foreground flex items-center gap-2">
                <span>Activity Discount Tiers (Flat ₹ Off)</span>
                <Badge variant="secondary" className="text-[10px] font-mono">
                  {tiers.length} Tiers Configured
                </Badge>
              </div>
              <div className="text-[11px] text-muted-foreground">
                Give students flat-rupee savings as they add more activities (e.g. 2 → ₹100 off, 3 → ₹200 off, 4+ → ₹350 off).
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={loadDefaultTiers}
              className="h-7 text-[11px] font-medium bg-background/80 hover:bg-background"
            >
              Load Defaults (2/3/4+)
            </Button>
            <Switch
              checked={discountsEnabled}
              onCheckedChange={(c) => patch("activity_discounts_enabled", Boolean(c))}
              data-testid="toggle-discount-tiers"
            />
          </div>
        </div>

        {discountsEnabled && (
          <div className="space-y-3 pt-2 border-t border-primary/10">
            {tiers.length === 0 ? (
              <div className="p-3 rounded-lg bg-background/60 border border-border/80 text-center text-xs text-muted-foreground space-y-2">
                <p>No discount tiers configured yet. Students will pay full price for all activities.</p>
                <Button
                  type="button"
                  size="sm"
                  onClick={loadDefaultTiers}
                  className="h-7 text-xs font-semibold"
                >
                  <Tag className="h-3 w-3 mr-1" /> Add Suggested Tiers (2→₹100, 3→₹200, 4+→₹350)
                </Button>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="grid grid-cols-12 gap-2 px-1 text-[11px] font-bold text-muted-foreground uppercase">
                  <div className="col-span-5 sm:col-span-4">Min Activities Selected</div>
                  <div className="col-span-5 sm:col-span-6">Flat Discount (₹)</div>
                  <div className="col-span-2 text-right">Actions</div>
                </div>

                {tiers.map((tier, tIdx) => {
                  const minCount = Number(tier.min_activities) || 0;
                  const discountVal = Number(tier.discount_amount) || 0;

                  // Guardrail check: compute cheapest sum
                  const cheapestSum = validPrices.slice(0, minCount).reduce((acc, p) => acc + p, 0);
                  const isDiscountHigh = validPrices.length >= minCount && cheapestSum > 0 && discountVal > cheapestSum;

                  return (
                    <div key={tIdx} className="space-y-1">
                      <div className="grid grid-cols-12 gap-2 items-center p-2 rounded-lg bg-background/80 border border-border">
                        <div className="col-span-5 sm:col-span-4 flex items-center gap-1.5">
                          <Input
                            type="number"
                            min="2"
                            value={tier.min_activities || ""}
                            onChange={(e) => updateTier(tIdx, "min_activities", parseInt(e.target.value, 10) || 2)}
                            className="h-8 text-xs font-mono font-bold text-foreground"
                            data-testid={`tier-min-${tIdx}`}
                          />
                          <span className="text-xs text-muted-foreground whitespace-nowrap">+ activities</span>
                        </div>

                        <div className="col-span-5 sm:col-span-6 flex items-center gap-1.5">
                          <span className="text-xs font-bold text-muted-foreground font-mono">₹</span>
                          <Input
                            type="number"
                            min="0"
                            placeholder="e.g. 100"
                            value={tier.discount_amount || ""}
                            onChange={(e) => updateTier(tIdx, "discount_amount", parseFloat(e.target.value) || 0)}
                            className="h-8 text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400"
                            data-testid={`tier-discount-${tIdx}`}
                          />
                          <span className="text-xs text-muted-foreground whitespace-nowrap">flat off total</span>
                        </div>

                        <div className="col-span-2 text-right">
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            onClick={() => removeTier(tIdx)}
                            className="h-7 w-7 text-destructive hover:bg-destructive/10"
                            title="Delete tier"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>

                      {/* GUARDRAIL WARNING */}
                      {isDiscountHigh && (
                        <div className="px-2.5 py-1.5 rounded-md bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-900 dark:text-amber-200 flex items-start gap-1.5">
                          <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
                          <span>
                            <strong>Note:</strong> Flat discount of {inr(discountVal)} exceeds the {inr(cheapestSum)} combined price of your {minCount} cheapest activities. The discount will be automatically capped at checkout so the activities total never goes negative.
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}

                <div className="flex items-center justify-between pt-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={addTier}
                    className="h-7 text-xs font-semibold gap-1 bg-background/80"
                  >
                    <Plus className="h-3 w-3" /> Add Discount Tier
                  </Button>
                  <p className="text-[11px] text-muted-foreground">
                    Highest tier reached applies automatically at checkout.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
