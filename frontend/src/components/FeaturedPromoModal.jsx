import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { inr } from "@/lib/api";
import { getCheapestPricingDetails } from "@/lib/earlyBird";
import EarlyBirdCountdown from "@/components/EarlyBirdCountdown";
import { Button } from "@/components/ui/button";
import { X, ArrowRight, MapPin } from "lucide-react";

export default function FeaturedPromoModal({ promoData, isPreview = false, onClosePreview }) {
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [floating, setFloating] = useState(false);

  const trip = promoData?.trip;
  const isActive = Boolean(promoData?.active || isPreview);

  useEffect(() => {
    if (isPreview) {
      setOpen(true);
      setFloating(false);
      return;
    }

    if (!isActive || !trip) {
      setOpen(false);
      setFloating(false);
      return;
    }

    // Check localStorage for dismissal re-display interval scoped to trip
    const dismissedKey = `ghumi_promo_dismissed_${trip.id || "default"}`;
    const dismissedAt = localStorage.getItem(dismissedKey);
    const now = Date.now();
    const redisplayHours = promoData?.config?.redisplay_hours || 24;
    const redisplayMs = redisplayHours * 60 * 60 * 1000;

    if (dismissedAt && now - parseInt(dismissedAt, 10) < redisplayMs) {
      setFloating(true);
      setOpen(false);
      return;
    }

    // Fade in modal after 800ms
    const timer = setTimeout(() => {
      setOpen(true);
      setFloating(false);
    }, 800);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive, trip?.id, isPreview, promoData?.config?.updated_at]);

  const dismissModal = () => {
    setOpen(false);
    if (!isPreview && trip) {
      setFloating(true);
      localStorage.setItem(`ghumi_promo_dismissed_${trip.id || "default"}`, Date.now().toString());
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

  const pricing = getCheapestPricingDetails(trip);
  const img = trip.images?.[0] || "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1200&q=80";

  return (
    <>
      {/* FLOATING PROMOTIONAL BADGE (BOTTOM RIGHT) WHEN DISMISSED */}
      {floating && !open && !isPreview && (
        <div className="fixed bottom-6 right-6 z-40 animate-in slide-in-from-bottom-5 fade-in duration-300">
          <button
            type="button"
            onClick={() => {
              setOpen(true);
              setFloating(false);
            }}
            className="flex items-center gap-3 p-2.5 sm:p-3 pr-4 rounded-full bg-[hsl(150_25%_18%)] text-white shadow-2xl border border-emerald-500/30 hover:-translate-y-1 hover:bg-[hsl(150_25%_24%)] transition-all cursor-pointer group"
            title="View Featured Expedition"
          >
            <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-full overflow-hidden border border-white/20 shrink-0">
              <img src={img} alt={trip.name} className="h-full w-full object-cover" />
            </div>
            <div className="text-left space-y-0.5 min-w-0">
              <div className="text-[10px] font-bold text-[#C8A977] uppercase tracking-wider">
                ⭐ Featured Expedition
              </div>
              <div className="text-xs font-semibold truncate max-w-[140px] text-white">
                {trip.name}
              </div>
            </div>
            <ArrowRight className="h-3.5 w-3.5 text-emerald-300 group-hover:translate-x-1 transition-transform ml-0.5" />
          </button>
        </div>
      )}

      {/* LUXURY EDITORIAL PROMOTIONAL MODAL */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/70 backdrop-blur-md animate-in fade-in duration-300">
          <div
            className="relative w-full max-w-3xl bg-card border border-border/60 rounded-2xl md:rounded-3xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200 grid grid-cols-1 md:grid-cols-12 group"
            role="dialog"
            aria-modal="true"
            aria-labelledby="promo-title"
          >
            {/* ELEGANT CLOSE BUTTON */}
            <button
              type="button"
              onClick={dismissModal}
              className="absolute top-3.5 right-3.5 z-20 h-8 w-8 rounded-full bg-black/40 hover:bg-black/70 backdrop-blur-xs text-white flex items-center justify-center border border-white/20 transition-all cursor-pointer"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>

            {/* LEFT COLUMN: EDGE-TO-EDGE DESTINATION IMAGE WITH SUBTLE OVERLAYS */}
            <div className="md:col-span-6 relative aspect-[16/10] md:aspect-auto md:h-full w-full overflow-hidden bg-muted">
              <img
                src={img}
                alt={trip.name}
                className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30" />

              {/* OVERLAY 1: TOP LEFT - EARLY BIRD ONLY */}
              {pricing.isEarlyBird && (
                <div className="absolute top-4 left-4 z-10 text-[10px] font-bold tracking-wider uppercase text-white bg-emerald-700/90 backdrop-blur-xs px-2.5 py-1 rounded-full border border-emerald-400/30">
                  Early Bird Deal
                </div>
              )}

              {/* OVERLAY 2: BOTTOM LEFT - DESTINATION LOCATION */}
              {trip.destination && (
                <div className="absolute bottom-4 left-4 z-10 text-xs font-semibold text-white tracking-wide flex items-center gap-1 drop-shadow-md">
                  <MapPin className="h-3.5 w-3.5 text-emerald-300" />
                  <span>{trip.destination}</span>
                </div>
              )}
            </div>

            {/* RIGHT COLUMN: BOUTIQUE EDITORIAL CONTENT */}
            <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-between space-y-5 bg-card">
              <div className="space-y-3">
                <div className="text-[10px] font-bold text-[#C8A977] uppercase tracking-wider">
                  ⭐ Featured Student Expedition
                </div>

                {/* 1. TRIP NAME */}
                <h2 id="promo-title" className="font-display text-xl sm:text-2xl font-bold tracking-tight text-foreground leading-snug">
                  {trip.name}
                </h2>

                {/* 2. SHORT EDITORIAL DESCRIPTION */}
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed line-clamp-3">
                  {trip.description || "One unforgettable student expedition in the hills. Cafés • Breakfast • Activities • Bonfire • Sunset."}
                </p>
              </div>

              <div className="space-y-4 pt-1">
                {/* 3. CLEAN EDITORIAL PRICING */}
                <div className="space-y-1 bg-muted/40 p-3 rounded-xl border border-border/50">
                  <div className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">Starting from</div>
                  <div className="flex items-baseline gap-2 flex-wrap">
                    {pricing.isEarlyBird && pricing.basePrice > pricing.effectivePrice ? (
                      <>
                        <span className="text-2xl sm:text-3xl font-extrabold text-foreground font-mono tracking-tight">
                          {inr(pricing.effectivePrice)}
                        </span>
                        <span className="text-xs text-muted-foreground line-through font-mono">
                          {inr(pricing.basePrice)}
                        </span>
                        <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                          Save {pricing.discountPercent}%
                        </span>
                      </>
                    ) : (
                      <span className="text-2xl sm:text-3xl font-extrabold text-foreground font-mono tracking-tight">
                        {inr(pricing.effectivePrice)}
                      </span>
                    )}
                    <span className="text-xs text-muted-foreground">/ person</span>
                  </div>
                </div>

                {/* 4. COUNTDOWN TYPOGRAPHY SENTENCE */}
                {pricing.isEarlyBird && trip.offer_end && (
                  <EarlyBirdCountdown offerEnd={trip.offer_end} variant="sentence" className="text-xs text-muted-foreground font-medium" />
                )}

                {/* 5. CTA BUTTON: EXPLORE JOURNEY → */}
                <div className="space-y-2 pt-1">
                  <Button
                    type="button"
                    onClick={handleViewTrip}
                    className="w-full rounded-full h-11 bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_24%)] text-white font-semibold text-xs sm:text-sm transition-all shadow-md hover:-translate-y-0.5 cursor-pointer"
                    data-testid="promo-view-trip-btn"
                  >
                    Explore Journey <ArrowRight className="h-3.5 w-3.5 ml-1" />
                  </Button>

                  <div className="text-center">
                    <button
                      type="button"
                      onClick={dismissModal}
                      className="text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                      data-testid="promo-maybe-later-btn"
                    >
                      Maybe Later
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
