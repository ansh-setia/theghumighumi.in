import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { inr } from "@/lib/api";
import { getPricingDetails, getCheapestPricingDetails } from "@/lib/earlyBird";
import EarlyBirdCountdown from "@/components/EarlyBirdCountdown";
import { Button } from "@/components/ui/button";
import { X, ArrowRight, MapPin } from "lucide-react";

export default function FeaturedPromoModal({ promoData, isPreview = false, onClosePreview }) {
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [floating, setFloating] = useState(false);

  const trip = promoData?.trip;
  const isActive = promoData?.active || isPreview;

  useEffect(() => {
    if (isPreview) {
      setOpen(true);
      return;
    }

    if (!isActive || !trip) return;

    // Check localStorage for dismissal re-display interval
    const dismissedAt = localStorage.getItem("ghumi_promo_dismissed_at");
    const now = Date.now();
    const redisplayHours = promoData?.config?.redisplay_hours || 24;
    const redisplayMs = redisplayHours * 60 * 60 * 1000;

    if (dismissedAt && now - parseInt(dismissedAt, 10) < redisplayMs) {
      setFloating(true);
      return;
    }

    // Fade in after 0.8 seconds
    const timer = setTimeout(() => {
      setOpen(true);
    }, 800);

    return () => clearTimeout(timer);
  }, [isActive, trip, isPreview, promoData]);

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

  const pricing = getCheapestPricingDetails(trip);

  const img = trip.images?.[0] || "https://images.pexels.com/photos/939726/pexels-photo-939726.jpeg";

  return (
    <>
      {/* FLOATING PROMOTIONAL BADGE (BOTTOM RIGHT) WHEN DISMISSED */}
      {floating && !open && !isPreview && (
        <div className="fixed bottom-6 right-6 z-40 animate-in slide-in-from-bottom-5 fade-in duration-300">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex items-center gap-3 p-3 pr-4 rounded-full bg-[hsl(150_25%_18%)] text-white shadow-xl border border-emerald-500/20 hover:-translate-y-1 hover:bg-[hsl(150_25%_22%)] transition-all cursor-pointer group"
          >
            <div className="h-8 w-8 rounded-full overflow-hidden border border-white/20 flex-shrink-0">
              <img src={img} alt={trip.name} className="h-full w-full object-cover" />
            </div>
            <div className="text-left space-y-0.5 min-w-0">
              <div className="text-[10px] font-medium text-emerald-300 uppercase tracking-wider">
                Featured Expedition
              </div>
              <div className="text-xs font-semibold truncate max-w-[130px] text-white">
                {trip.name}
              </div>
            </div>
            <ArrowRight className="h-3.5 w-3.5 text-emerald-300 group-hover:translate-x-1 transition-transform ml-0.5" />
          </button>
        </div>
      )}

      {/* LUXURY EDITORIAL PROMOTIONAL MODAL */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-md animate-in fade-in duration-300">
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
              className="absolute top-3.5 right-3.5 z-20 h-8 w-8 rounded-full bg-black/30 hover:bg-black/60 backdrop-blur-xs text-white flex items-center justify-center border border-white/10 transition-all cursor-pointer"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>

            {/* LEFT COLUMN: EDGE-TO-EDGE DESTINATION IMAGE WITH 2 SUBTLE OVERLAYS */}
            <div className="md:col-span-6 relative aspect-[16/10] md:aspect-auto md:h-full w-full overflow-hidden bg-muted">
              <img
                src={img}
                alt={trip.name}
                className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />

              {/* OVERLAY 1: TOP LEFT - EARLY BIRD ONLY */}
              {pricing.isEarlyBird && (
                <div className="absolute top-4 left-4 z-10 text-[10px] font-medium tracking-wider uppercase text-white/90 bg-black/40 backdrop-blur-xs px-2.5 py-1 rounded-full border border-white/15">
                  Early Bird
                </div>
              )}

              {/* OVERLAY 2: BOTTOM LEFT - DESTINATION LOCATION */}
              {trip.destination && (
                <div className="absolute bottom-4 left-4 z-10 text-xs font-semibold text-white tracking-wide flex items-center gap-1 drop-shadow-xs">
                  <MapPin className="h-3.5 w-3.5 text-emerald-300" />
                  <span>{trip.destination}</span>
                </div>
              )}
            </div>

            {/* RIGHT COLUMN: BOUTIQUE EDITORIAL CONTENT */}
            <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-between space-y-6 bg-card">
              <div className="space-y-4">
                {/* 1. TRIP NAME */}
                <h2 id="promo-title" className="font-display text-xl sm:text-2xl font-bold tracking-tight text-foreground leading-snug">
                  {trip.name}
                </h2>

                {/* 2. SHORT EDITORIAL DESCRIPTION (MAX 2 LINES) */}
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed line-clamp-2">
                  {trip.description || `One unforgettable day in the hills. Cafés • Breakfast • Activities • Sunset`}
                </p>
              </div>

              <div className="space-y-4 pt-2">
                {/* 3. CLEAN EDITORIAL PRICING */}
                <div className="space-y-1">
                  <div className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">From</div>
                  <div className="flex items-baseline gap-2 flex-wrap">
                    {pricing.isEarlyBird && pricing.basePrice > pricing.effectivePrice ? (
                      <>
                        <span className="text-2xl sm:text-3xl font-extrabold text-foreground font-mono tracking-tight">
                          {inr(pricing.effectivePrice)}
                        </span>
                        <span className="text-xs text-muted-foreground line-through font-mono">
                          {inr(pricing.basePrice)}
                        </span>
                        <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                          Save {pricing.discountPercent}%
                        </span>
                      </>
                    ) : (
                      <span className="text-2xl sm:text-3xl font-extrabold text-foreground font-mono tracking-tight">
                        {inr(pricing.effectivePrice)}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground">per person</div>
                </div>

                {/* 4. COUNTDOWN TYPOGRAPHY SENTENCE (NO CONTAINERS/GLOWS) */}
                {pricing.isEarlyBird && trip.offer_end && (
                  <EarlyBirdCountdown offerEnd={trip.offer_end} variant="sentence" className="text-xs text-muted-foreground font-medium pt-1" />
                )}

                {/* 5. CTA BUTTON: EXPLORE JOURNEY → */}
                <div className="space-y-2 pt-2">
                  <Button
                    type="button"
                    onClick={handleViewTrip}
                    className="w-full rounded-full h-11 bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_24%)] text-white font-semibold text-xs sm:text-sm transition-all shadow-xs hover:-translate-y-0.5 cursor-pointer"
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
