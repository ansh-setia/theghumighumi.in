import { useState } from "react";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Sparkles, Calendar, DollarSign, AlertCircle, CheckCircle2, Tag } from "lucide-react";
import { inr } from "@/lib/api";

export default function EarlyBirdAdminSection({ form, patch }) {
  const enabled = Boolean(form.early_bird_enabled);
  const basePrice = form.price || 0;
  const ebPrice = form.early_bird_price ?? "";
  const ebSharing = form.early_bird_sharing || {};
  const offerStart = form.offer_start || "";
  const offerEnd = form.offer_end || "";

  // Validation rules
  const errors = [];
  if (enabled) {
    if (ebPrice !== "" && parseFloat(ebPrice) > basePrice) {
      errors.push("Single sharing Early Bird Price cannot be higher than Base Price");
    }
    if (ebPrice !== "" && parseFloat(ebPrice) < 0) {
      errors.push("Price cannot be negative");
    }
    if (offerStart && offerEnd && new Date(offerEnd) <= new Date(offerStart)) {
      errors.push("Offer End date must be after Offer Start date");
    }
  }

  // Live preview calculations for Single Sharing
  const previewBase = basePrice;
  const previewEb = ebPrice !== "" ? parseFloat(ebPrice) : basePrice;
  const isDiscounted = enabled && previewEb < previewBase;
  const discountAmt = isDiscounted ? previewBase - previewEb : 0;
  const discountPct = isDiscounted && previewBase > 0 ? Math.round((discountAmt / previewBase) * 100) : 0;

  return (
    <Card className="border border-border/80 shadow-xs bg-card overflow-hidden">
      <CardContent className="p-5 space-y-5">
        {/* HEADER & TOGGLE */}
        <div className="flex items-center justify-between pb-3 border-b border-border/60">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 font-bold text-sm text-foreground">
              <Sparkles className="h-4 w-4 text-[hsl(150_25%_18%)] dark:text-emerald-400" />
              <span>Early Bird Offer Management</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Set limited-time discounted prices while preserving original base trip prices.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Switch
              id="eb-toggle"
              checked={enabled}
              onCheckedChange={(v) => patch("early_bird_enabled", v)}
              data-testid="eb-toggle-switch"
            />
            <Label htmlFor="eb-toggle" className="text-xs font-semibold cursor-pointer">
              {enabled ? "ON (Early Bird Active)" : "OFF (Base Pricing Only)"}
            </Label>
          </div>
        </div>

        {/* VALIDATION ERRORS BANNER */}
        {errors.length > 0 && (
          <div className="p-3.5 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs space-y-1">
            {errors.map((err, i) => (
              <div key={i} className="flex items-center gap-1.5 font-medium">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{err}</span>
              </div>
            ))}
          </div>
        )}

        {/* EXPANDABLE INPUTS WHEN TOGGLE IS ON */}
        {enabled && (
          <div className="space-y-6 pt-1 animate-in fade-in duration-200">
            {/* DURATION INPUTS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-muted/30 border border-border/60">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-primary" /> Offer Starts
                </Label>
                <Input
                  type="datetime-local"
                  value={offerStart.slice(0, 16)}
                  onChange={(e) => patch("offer_start", e.target.value)}
                  className="text-xs bg-background"
                  data-testid="eb-start-date"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-primary" /> Offer Ends
                </Label>
                <Input
                  type="datetime-local"
                  value={offerEnd.slice(0, 16)}
                  onChange={(e) => patch("offer_end", e.target.value)}
                  className="text-xs bg-background"
                  data-testid="eb-end-date"
                />
              </div>
            </div>

            {/* EARLY BIRD PRICES PER SHARING OPTION */}
            <div className="space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Early Bird Prices per Sharing Type
              </span>

              <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-4 gap-3">
                {/* SINGLE SHARING */}
                <div className="p-3 rounded-lg border border-border bg-background space-y-2">
                  <div className="text-xs font-bold text-foreground">Single Sharing</div>
                  <div className="text-[11px] text-muted-foreground">Base: {inr(basePrice)}</div>
                  <div>
                    <Label className="text-[10px] text-muted-foreground">Early Bird Price</Label>
                    <Input
                      type="number"
                      placeholder="₹7999"
                      value={ebPrice}
                      onChange={(e) => patch("early_bird_price", e.target.value ? parseFloat(e.target.value) : null)}
                      className="mt-0.5 text-xs bg-card"
                      data-testid="eb-price-single"
                    />
                  </div>
                </div>

                {/* DOUBLE SHARING */}
                <div className="p-3 rounded-lg border border-border bg-background space-y-2">
                  <div className="text-xs font-bold text-foreground">Double Sharing</div>
                  <div className="text-[11px] text-muted-foreground">Base: {inr(form.sharing?.double || 0)}</div>
                  <div>
                    <Label className="text-[10px] text-muted-foreground">Early Bird Price</Label>
                    <Input
                      type="number"
                      placeholder="₹6999"
                      value={ebSharing.double ?? ""}
                      onChange={(e) =>
                        patch("early_bird_sharing", {
                          ...ebSharing,
                          double: e.target.value ? parseFloat(e.target.value) : null,
                        })
                      }
                      className="mt-0.5 text-xs bg-card"
                      data-testid="eb-price-double"
                    />
                  </div>
                </div>

                {/* TRIPLE SHARING */}
                <div className="p-3 rounded-lg border border-border bg-background space-y-2">
                  <div className="text-xs font-bold text-foreground">Triple Sharing</div>
                  <div className="text-[11px] text-muted-foreground">Base: {inr(form.sharing?.triple || 0)}</div>
                  <div>
                    <Label className="text-[10px] text-muted-foreground">Early Bird Price</Label>
                    <Input
                      type="number"
                      placeholder="₹5999"
                      value={ebSharing.triple ?? ""}
                      onChange={(e) =>
                        patch("early_bird_sharing", {
                          ...ebSharing,
                          triple: e.target.value ? parseFloat(e.target.value) : null,
                        })
                      }
                      className="mt-0.5 text-xs bg-card"
                      data-testid="eb-price-triple"
                    />
                  </div>
                </div>

                {/* QUAD SHARING */}
                <div className="p-3 rounded-lg border border-border bg-background space-y-2">
                  <div className="text-xs font-bold text-foreground">Quad Sharing</div>
                  <div className="text-[11px] text-muted-foreground">Base: {inr(form.sharing?.quad || 0)}</div>
                  <div>
                    <Label className="text-[10px] text-muted-foreground">Early Bird Price</Label>
                    <Input
                      type="number"
                      placeholder="₹4999"
                      value={ebSharing.quad ?? ""}
                      onChange={(e) =>
                        patch("early_bird_sharing", {
                          ...ebSharing,
                          quad: e.target.value ? parseFloat(e.target.value) : null,
                        })
                      }
                      className="mt-0.5 text-xs bg-card"
                      data-testid="eb-price-quad"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* LIVE WEBSITE PREVIEW CARD */}
            <div className="p-4 rounded-xl border border-primary/20 bg-primary/5 space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-primary">
                <span className="flex items-center gap-1.5">
                  <Tag className="h-3.5 w-3.5" /> Customer Website Live Preview
                </span>
                <span className="text-[10px] text-muted-foreground">Updates instantly as you edit</span>
              </div>

              <div className="p-4 rounded-lg bg-card border border-border shadow-xs flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge className="bg-[hsl(150_25%_18%)] text-white text-[10px] font-bold tracking-wider px-2.5 py-0.5 rounded-full">
                      EARLY BIRD
                    </Badge>
                    {isDiscounted && (
                      <Badge variant="outline" className="text-[10px] font-semibold text-emerald-600 border-emerald-500/30">
                        Save {inr(discountAmt)} ({discountPct}% OFF)
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-baseline gap-2 pt-1">
                    {isDiscounted ? (
                      <>
                        <span className="text-xs text-muted-foreground line-through font-mono">
                          {inr(previewBase)}
                        </span>
                        <span className="text-xl font-extrabold text-foreground font-mono">
                          {inr(previewEb)}
                        </span>
                      </>
                    ) : (
                      <span className="text-xl font-extrabold text-foreground font-mono">
                        {inr(previewBase)}
                      </span>
                    )}
                    <span className="text-xs text-muted-foreground font-medium">per person</span>
                  </div>
                </div>

                <button
                  type="button"
                  className="px-5 py-2 rounded-full bg-[hsl(150_25%_18%)] text-white text-xs font-semibold cursor-default"
                >
                  Book Seat
                </button>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
