import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { inr } from "@/lib/api";
import { getPricingDetails } from "@/lib/earlyBird";
import EarlyBirdCountdown from "@/components/EarlyBirdCountdown";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { X, Sparkles, ArrowRight, MapPin, Users, Flame } from "lucide-react";

export default function FeaturedPromoModal({ promoData, isPreview = false, onClosePreview }) {
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [floating, setFloating] = useState(false);

  const trip = promoData?.trip;
  const config = promoData?.config;
  const isActive = promoData?.active || isPreview;

  useEffect(() => {
    if (isPreview) {
      setOpen(true);
      return;
    }

    if (!isActive || !trip) return;

    // Check localStorage for 24h dismissal
    const dismissedAt = localStorage.getItem("ghumi_promo_dismissed_at");
    const now = Date.now();
    const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;

    if (dismissedAt && now - parseInt(dismissedAt, 10) < TWENTY_FOUR_HOURS) {
      setFloating(true);
      return;
    }

    // Fade in after 0.8 seconds
    const timer = setTimeout(() => {
      setOpen(true);
    }, 800);

    return () => clearTimeout(timer);
  }, [isActive, trip, isPreview]);

  const dismissModal = () => {
    setOpen(false);
    if (!isPreview) {
      setFloating(true);
      localStorage.setItem("ghumi_promo_dismissed_at", Date.now().toString());
    } else if (onClosePreview) {
      onClosePreview();
    }
  };

  // Handle ESC key press
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && open) {
        dismissModal();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleViewTrip = () => {
    setOpen(false);
    setFloating(false);
    if (trip) {
      nav(`/trips/${trip.slug || trip.id}`);
    }
  };

  if (!isActive || !trip) return null;

  const pricing = getPricingDetails(trip, "single");
  const img = trip.images?.[0] || "https://images.pexels.com/photos/939726/pexels-photo-939726.jpeg";
  const enrolled = trip.enrolled_count || 0;
  const maxSeats = trip.max_students || 30;
  const seatsLeft = Math.max(1, maxSeats - enrolled);

  return (
    <>
      {/* FLOATING PROMOTIONAL BADGE (BOTTOM RIGHT) WHEN DISMISSED */}
      {floating && !open && !isPreview && (
        <div className="fixed bottom-6 right-6 z-40 animate-in slide-in-from-bottom-5 fade-in duration-300">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex items-center gap-3 p-3.5 pr-5 rounded-full bg-[hsl(150_25%_18%)] text-white shadow-2xl border border-emerald-500/30 hover:scale-105 hover:bg-[hsl(150_25%_22%)] transition-all cursor-pointer group"
          >
            <div className="h-9 w-9 rounded-full overflow-hidden border border-white/20 flex-shrink-0">
              <img src={img} alt={trip.name} className="h-full w-full object-cover" />
            </div>
            <div className="text-left space-y-0.5 min-w-0">
              <div className="flex items-center gap-1.5 text-[10px] font-bold text-amber-300 uppercase tracking-wider">
                <Sparkles className="h-3 w-3" /> Featured Expedition
              </div>
              <div className="text-xs font-bold truncate max-w-[140px] text-white">
                {trip.name}
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-emerald-300 group-hover:translate-x-1 transition-transform ml-1" />
          </button>
        </div>
      )}

      {/* FULL FEATURED TRIP PROMOTIONAL MODAL */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-md animate-in fade-in duration-300">
          <div
            className="relative w-full max-w-lg bg-card border border-border/80 rounded-3xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-300 space-y-0"
            role="dialog"
            aria-modal="true"
            aria-labelledby="promo-title"
          >
            {/* CLOSE BUTTON */}
            <button
              type="button"
              onClick={dismissModal}
              className="absolute top-4 right-4 z-20 h-9 w-9 rounded-full bg-black/40 hover:bg-black/70 backdrop-blur-md text-white flex items-center justify-center border border-white/20 transition-all cursor-pointer"
              aria-label="Close Promotion"
            >
              <X className="h-4 w-4" />
            </button>

            {/* FEATURED DESTINATION BANNER */}
            <div className="relative aspect-[16/9] w-full overflow-hidden bg-muted">
              <img
                src={img}
                alt={trip.name}
                className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

              {/* OVERLAY BADGES */}
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between z-10 text-white">
                <Badge className="bg-[hsl(150_25%_18%)] text-white text-xs px-3 py-1 font-semibold tracking-wider rounded-full border border-emerald-400/30 flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" /> FEATURED PROMOTION
                </Badge>

                {seatsLeft <= 15 && (
                  <Badge variant="outline" className="bg-black/60 backdrop-blur-md text-white border-amber-400/50 text-[11px] font-semibold flex items-center gap-1">
                    <Flame className="h-3.5 w-3.5 text-amber-400 fill-amber-400" /> Only {seatsLeft} Seats Left
                  </Badge>
                )}
              </div>
            </div>

            {/* MODAL CONTENT */}
            <div className="p-6 sm:p-8 space-y-5">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  <MapPin className="h-3.5 w-3.5 text-primary" /> {trip.destination} Expedition
                </div>
                <h2 id="promo-title" className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-foreground leading-tight">
                  {trip.name}
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed line-clamp-2">
                  {trip.description}
                </p>
              </div>

              {/* PRICING & EARLY BIRD ENGINE */}
              <div className="p-4 rounded-2xl bg-muted/40 border border-border/60 space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="space-y-0.5">
                    <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Special Expedition Rate</div>
                    <div className="flex items-baseline gap-2.5">
                      {pricing.isEarlyBird ? (
                        <>
                          <span className="text-sm text-muted-foreground line-through font-mono">
                            {inr(pricing.basePrice)}
                          </span>
                          <span className="text-2xl sm:text-3xl font-extrabold text-foreground font-mono">
                            {inr(pricing.effectivePrice)}
                          </span>
                          <Badge variant="outline" className="text-[10px] font-semibold text-emerald-600 border-emerald-500/30">
                            {pricing.discountPercent}% OFF
                          </Badge>
                        </>
                      ) : (
                        <span className="text-2xl sm:text-3xl font-extrabold text-foreground font-mono">
                          {inr(pricing.basePrice)}
                        </span>
                      )}
                      <span className="text-xs text-muted-foreground font-medium">per person</span>
                    </div>
                  </div>

                  {pricing.isEarlyBird && (
                    <Badge className="bg-[hsl(150_25%_18%)] text-white text-[10px] font-bold tracking-wider px-2.5 py-1 rounded-full">
                      EARLY BIRD
                    </Badge>
                  )}
                </div>

                {/* LIVE COUNTDOWN TIMER */}
                {pricing.isEarlyBird && trip.offer_end && (
                  <div className="pt-2 border-t border-border/40">
                    <EarlyBirdCountdown offerEnd={trip.offer_end} className="w-full justify-center py-2" />
                  </div>
                )}
              </div>

              {/* TWO ACTION BUTTONS: VIEW TRIP & MAYBE LATER */}
              <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
                <Button
                  type="button"
                  onClick={handleViewTrip}
                  size="lg"
                  className="w-full sm:flex-1 rounded-full h-12 bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] text-white font-semibold shadow-md transition-all text-sm"
                  data-testid="promo-view-trip-btn"
                >
                  View Trip Details <ArrowRight className="h-4 w-4 ml-1.5" />
                </Button>

                <Button
                  type="button"
                  onClick={dismissModal}
                  variant="ghost"
                  size="lg"
                  className="w-full sm:w-auto rounded-full h-12 text-muted-foreground hover:text-foreground font-medium text-xs cursor-pointer"
                  data-testid="promo-maybe-later-btn"
                >
                  Maybe Later
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
