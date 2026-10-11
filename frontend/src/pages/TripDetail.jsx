import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { api, formatErr, inr, fetchTripDetail } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { MapPin, Calendar, Users, Check, X, Route, Hotel, Bus, Sparkles, CheckCircle2, MessageCircle, User, Clock, ChevronDown, ChevronUp, Compass, ExternalLink, ShieldAlert, Star, Mail } from "lucide-react";
import MapView from "@/components/MapView";
import { useAuth } from "@/context/AuthContext";
import { toast } from "@/components/ui/sonner";
import { getPricingDetails, getCheapestPricingDetails } from "@/lib/earlyBird";
import EarlyBirdCountdown from "@/components/EarlyBirdCountdown";
import { Checkbox } from "@/components/ui/checkbox";
import { TermsAndConditionsModal } from "@/components/TermsAndConditionsModal";
import SEO from "@/components/SEO";

const GALLERY_FALLBACK = [
  "https://images.pexels.com/photos/939726/pexels-photo-939726.jpeg",
  "https://images.pexels.com/photos/2526025/pexels-photo-2526025.jpeg",
  "https://images.unsplash.com/photo-1537905569824-f89f14cceb68",
  "https://images.pexels.com/photos/20315033/pexels-photo-20315033.jpeg",
];

const FEATURED_IMAGES = [
  "https://images.pexels.com/photos/939726/pexels-photo-939726.jpeg",
  "https://images.pexels.com/photos/2526025/pexels-photo-2526025.jpeg",
  "https://images.unsplash.com/photo-1537905569824-f89f14cceb68",
  "https://images.pexels.com/photos/20315033/pexels-photo-20315033.jpeg",
  "https://images.pexels.com/photos/1659437/pexels-photo-1659437.jpeg",
  "https://images.pexels.com/photos/2387873/pexels-photo-2387873.jpeg",
];

const sharingOptions = (trip) => {
  if (!trip) return [];
  const keys = [
    { key: "quad", label: "Quad sharing" },
    { key: "triple", label: "Triple sharing" },
    { key: "double", label: "Double sharing" },
  ];

  const filtered = keys.filter((k) => {
    const hasBase = trip.sharing && trip.sharing[k.key] !== null && trip.sharing[k.key] !== undefined && Number(trip.sharing[k.key]) > 0;
    const hasEb = trip.early_bird_sharing && trip.early_bird_sharing[k.key] !== null && trip.early_bird_sharing[k.key] !== undefined && Number(trip.early_bird_sharing[k.key]) > 0;
    return Boolean(hasBase || hasEb);
  });

  if (filtered.length > 0) {
    return filtered.map((k) => {
      const details = getPricingDetails(trip, k.key);
      return {
        key: k.key,
        label: k.label,
        amount: details.effectivePrice,
        basePrice: details.basePrice,
        isEarlyBird: details.isEarlyBird,
        discountAmount: details.discountAmount,
        discountPercent: details.discountPercent,
      };
    });
  }

  const defaultDetails = getCheapestPricingDetails(trip);
  return [
    {
      key: defaultDetails.sharingType || "single",
      label: defaultDetails.label || "Standard",
      amount: defaultDetails.effectivePrice,
      basePrice: defaultDetails.basePrice,
      isEarlyBird: defaultDetails.isEarlyBird,
      discountAmount: defaultDetails.discountAmount,
      discountPercent: defaultDetails.discountPercent,
    },
  ];
};



function formatTime12h(timeStr) {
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

function parseTimeToMinutes(timeStr) {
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

function sortItineraryItems(items) {
  return [...(items || [])].sort((a, b) => {
    if (a.day !== b.day) return a.day - b.day;
    return parseTimeToMinutes(a.scheduled_time) - parseTimeToMinutes(b.scheduled_time);
  });
}

const getDayDateString = (startDate, dayOffset) => {
  if (!startDate) return "";
  const d = new Date(startDate);
  d.setDate(d.getDate() + (dayOffset - 1));
  return d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
};

const getTimeOfDaySection = (timeStr) => {
  const mins = parseTimeToMinutes(timeStr);
  if (mins < 12 * 60) return "Morning";
  if (mins < 17 * 60) return "Afternoon";
  if (mins < 21 * 60) return "Evening";
  return "Night";
};

const getActivityCategory = (title = "", desc = "") => {
  const text = `${title} ${desc}`.toLowerCase();
  
  if (text.includes("bus") || text.includes("depart") || text.includes("travel") || text.includes("drive") || text.includes("transfer") || text.includes("cab") || text.includes("volvo") || text.includes("ride") || text.includes("road")) {
    return { icon: "🚌", category: "Travel", duration: "2 hrs", isFeatured: false };
  }
  if (text.includes("hotel") || text.includes("check-in") || text.includes("check in") || text.includes("stay") || text.includes("resort")) {
    return { icon: "🏨", category: "Stay", duration: "45 mins", isFeatured: false };
  }
  if (text.includes("breakfast") || text.includes("lunch") || text.includes("dinner") || text.includes("food") || text.includes("meal") || text.includes("pit stop") || text.includes("maggi") || text.includes("restaurant")) {
    return { icon: "🍽", category: "Meals", duration: "1 hr", isFeatured: false };
  }
  if (text.includes("trek") || text.includes("hike") || text.includes("trail") || text.includes("climb") || text.includes("summit") || text.includes("pass") || text.includes("kheerganga") || text.includes("tosh") || text.includes("chalal")) {
    return { icon: "🥾", category: "Trek", duration: "3 hrs", isFeatured: true };
  }
  if (text.includes("cafe") || text.includes("coffee") || text.includes("tea") || text.includes("chill") || text.includes("bakery")) {
    return { icon: "☕", category: "Cafe", duration: "1.5 hrs", isFeatured: true };
  }
  if (text.includes("bonfire") || text.includes("fire") || text.includes("campfire") || text.includes("barbecue") || text.includes("bbq")) {
    return { icon: "🔥", category: "Bonfire", duration: "2 hrs", isFeatured: true };
  }
  if (text.includes("photo") || text.includes("view") || text.includes("scenic") || text.includes("valley") || text.includes("waterfall") || text.includes("sightseeing") || text.includes("river")) {
    return { icon: "📸", category: "Sightseeing", duration: "1.5 hrs", isFeatured: true };
  }
  if (text.includes("sunrise") || text.includes("morning view") || text.includes("sunset")) {
    return { icon: "🌄", category: "Sunrise", duration: "1 hr", isFeatured: true };
  }
  if (text.includes("music") || text.includes("party") || text.includes("dj") || text.includes("dance")) {
    return { icon: "🎵", category: "Music", duration: "2.5 hrs", isFeatured: true };
  }
  if (text.includes("camp") || text.includes("tent")) {
    return { icon: "🏕", category: "Camping", duration: "Overnight", isFeatured: true };
  }
  return { icon: "🌲", category: "Experience", duration: "1 hr", isFeatured: false };
};

const getDayDateStringLong = (startDate, dayOffset) => {
  if (!startDate) return "";
  const d = new Date(startDate);
  d.setDate(d.getDate() + (dayOffset - 1));
  return d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short" });
};

function EditorialItinerary({ trip }) {
  const [expandedDays, setExpandedDays] = useState({ 1: true });
  const [activeDayNav, setActiveDayNav] = useState(1);

  let rawItems = trip.itinerary || [];
  if (rawItems.length === 0 && trip.activities && trip.activities.length > 0) {
    rawItems = trip.activities.map((actTitle, idx) => ({
      id: `synth-${idx}`,
      day: 1,
      scheduled_time: idx === 0 ? "09:00 AM" : idx === 1 ? "02:00 PM" : "07:00 PM",
      title: actTitle,
      description: "Guided group activity part of your Ghumi Ghumi expedition.",
    }));
  }

  if (rawItems.length === 0) {
    return (
      <div className="text-sm text-muted-foreground p-8 text-center border border-border/40 rounded-xl bg-card/40">
        Itinerary is currently being finalized by expedition leaders. Check back shortly.
      </div>
    );
  }

  const sortedItems = sortItineraryItems(rawItems);
  
  const dayGroups = {};
  sortedItems.forEach(item => {
    const d = item.day || 1;
    if (!dayGroups[d]) dayGroups[d] = [];
    dayGroups[d].push(item);
  });

  const dayNumbers = Object.keys(dayGroups).map(Number).sort((a, b) => a - b);

  const toggleDay = (dayNum) => {
    setExpandedDays(prev => ({ ...prev, [dayNum]: !prev[dayNum] }));
    setActiveDayNav(dayNum);
  };

  const scrollToDay = (dayNum) => {
    setExpandedDays(prev => ({ ...prev, [dayNum]: true }));
    setActiveDayNav(dayNum);
    const el = document.getElementById(`day-card-${dayNum}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="space-y-6">
      {/* MINIMAL EDITORIAL DAY SELECTOR */}
      <div className="sticky top-20 z-20 bg-background/95 backdrop-blur-md py-3.5 border-b border-border/40 mb-6">
        <div className="flex items-center gap-3 overflow-x-auto scrollbar-none py-1 px-1">
          {dayNumbers.map(dayNum => {
            const isActive = activeDayNav === dayNum;
            const dayDate = getDayDateString(trip.start_date, dayNum);
            return (
              <button
                key={dayNum}
                type="button"
                onClick={() => scrollToDay(dayNum)}
                className={`flex flex-col items-start px-5 py-2 rounded-full text-left transition-all duration-200 cursor-pointer whitespace-nowrap ${
                  isActive
                    ? "bg-[hsl(150_25%_18%)] dark:bg-[hsl(150_25%_25%)] text-white shadow-xs"
                    : "border border-border/80 bg-background text-muted-foreground hover:border-foreground/40 hover:text-foreground"
                }`}
              >
                <span className="text-xs font-semibold tracking-tight">Day {dayNum}</span>
                {dayDate && (
                  <span className={`text-[10px] ${isActive ? "opacity-80" : "text-muted-foreground/70"}`}>
                    {dayDate}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* MINIMAL ACCORDION DAY CARDS */}
      <div className="space-y-6">
        {dayNumbers.map(dayNum => {
          const items = dayGroups[dayNum] || [];
          const isExpanded = Boolean(expandedDays[dayNum]);
          const dayDateLong = getDayDateStringLong(trip.start_date, dayNum);
          
          // Subtle text highlights line
          const highlightsList = items
            .map(it => it.title)
            .slice(0, 4)
            .join(" • ");

          return (
            <div
              key={dayNum}
              id={`day-card-${dayNum}`}
              className="border border-border/60 rounded-2xl bg-card/40 backdrop-blur-xs overflow-hidden transition-all duration-250"
            >
              {/* EDITORIAL ACCORDION HEADER */}
              <button
                type="button"
                onClick={() => toggleDay(dayNum)}
                className="w-full text-left p-6 sm:p-7 flex items-center justify-between gap-6 hover:bg-muted/30 transition-colors duration-200 cursor-pointer"
                aria-expanded={isExpanded}
              >
                <div className="space-y-1 min-w-0">
                  <div className="text-xs font-medium uppercase tracking-widest text-muted-foreground font-mono">
                    Day {dayNum} {dayDateLong ? `· ${dayDateLong}` : ""}
                  </div>
                  <h3 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-foreground truncate">
                    {trip.destination ? `${trip.destination} Journey` : `Expedition Day ${dayNum}`}
                  </h3>
                  <p className="text-xs text-muted-foreground/80 font-normal">
                    {items.length} {items.length === 1 ? "Experience" : "Experiences"}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-full border border-border/80 bg-background flex items-center justify-center text-foreground/80 transition-transform duration-250">
                    {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </div>
                </div>
              </button>

              {/* CLEAN EXPANDABLE TIMELINE */}
              {isExpanded && (
                <div className="px-6 sm:px-10 pb-8 pt-4 border-t border-border/40 space-y-8 animate-in fade-in duration-200">
                  <ol className="relative border-l border-border/60 ml-2 sm:ml-3 space-y-8 pl-6 sm:pl-8 py-2">
                    {items.map((item) => (
                      <li key={item.id} className="relative group">
                        {/* SUBTLE CIRCULAR TIMELINE NODE */}
                        <span className="absolute -left-[30px] sm:-left-[38px] top-2 h-2.5 w-2.5 rounded-full border-2 border-background bg-foreground/40 group-hover:bg-primary transition-colors" />

                        <div className="space-y-1.5 max-w-3xl">
                          <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider font-mono">
                            {formatTime12h(item.scheduled_time)}
                          </div>
                          <h4 className="text-lg sm:text-xl font-bold tracking-tight text-foreground">
                            {item.title}
                          </h4>
                          {item.description && (
                            <p className="text-sm text-muted-foreground/85 font-normal leading-relaxed">
                              {item.description}
                            </p>
                          )}
                          {item.notes && (
                            <p className="text-xs text-muted-foreground/70 italic pt-1">
                              Note: {item.notes}
                            </p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ol>

                  {/* EDITORIAL HIGHLIGHTS FOOTER */}
                  {highlightsList && (
                    <div className="pt-6 border-t border-border/40 text-xs text-muted-foreground/80 flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-foreground uppercase tracking-wider text-[11px]">Highlights</span>
                      <span>—</span>
                      <span className="font-normal">{highlightsList}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const isProfileComplete = (prof) => {
  if (!prof) return false;
  const ageNum = parseInt(prof.age || 0);
  const cleanContact = String(prof.contact_number || "").replace(/\D/g, "").slice(-10);
  const cleanParent = String(prof.parent_contact_number || "").replace(/\D/g, "").slice(-10);
  return (
    Boolean(prof.full_name && String(prof.full_name).trim()) &&
    ageNum > 0 &&
    Boolean(prof.gender && String(prof.gender).trim()) &&
    Boolean(prof.blood_group && String(prof.blood_group).trim()) &&
    cleanContact.length === 10 && /^[6-9]\d{9}$/.test(cleanContact) &&
    cleanParent.length === 10 && /^[6-9]\d{9}$/.test(cleanParent) &&
    Boolean(prof.emergency_contact && String(prof.emergency_contact).trim())
  );
};

const formatShortDate = (dateStr) => {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  const day = d.getDate();
  const month = d.toLocaleString("en-IN", { month: "short" });
  
  const suffix = (n) => {
    if (n > 3 && n < 21) return "th";
    switch (n % 10) {
      case 1:  return "st";
      case 2:  return "nd";
      case 3:  return "rd";
      default: return "th";
    }
  };
  return `${day}${suffix(day)} ${month}`;
};

function BoutiqueReservationPanel({
  trip,
  chosen,
  opts,
  sharing,
  setSharing,
  selectedActivityIds,
  setSelectedActivityIds,
  paying,
  enrolledSuccess,
  isAlreadyEnrolled,
  startCheckout,
  user,
  nav,
  days,
  referralCodeInput,
  setReferralCodeInput,
  referralStatus,
  setReferralStatus,
  validatingRef,
  handleApplyReferralCode,
  agreedTerms,
  setAgreedTerms,
  setShowTcModal,
  isMobile = false,
  whatsappUrl,
  onViewConfirmation
}) {
  const maxSeats = trip.max_students || 30;
  const enrolled = trip.enrolled_count || 0;
  const isFull = enrolled >= maxSeats;
  const seatsLeft = Math.max(0, maxSeats - enrolled);

  const calcDays = (!trip?.start_date || !trip?.end_date) ? 1 : Math.max(1, Math.round(Math.abs(new Date(trip.end_date) - new Date(trip.start_date)) / 86400000) + 1);
  const durationText = (() => {
    if (trip?.estimated_duration && !trip.estimated_duration.toLowerCase().includes("hr") && !trip.estimated_duration.toLowerCase().includes("min")) {
      return trip.estimated_duration;
    }
    const nights = Math.max(0, calcDays - 1);
    return nights > 0 ? `${calcDays}D / ${nights}N` : `${calcDays} ${calcDays === 1 ? "Day" : "Days"}`;
  })();

  // Optional Activities & Quantity-Based Tiered Discount Calculations
  const optionalActivities = trip.optional_activities || [];
  const discountsEnabled = Boolean(trip.activity_discounts_enabled !== false);
  const rawTiers = trip.activity_discount_tiers || [];
  const discountTiers = rawTiers
    .filter(t => t && Number(t.min_activities) > 0 && Number(t.discount_amount) > 0)
    .sort((a, b) => Number(a.min_activities) - Number(b.min_activities));

  const selectedActs = optionalActivities.filter(a => selectedActivityIds.includes(a.id));
  const countSelected = selectedActs.length;
  const activitiesSubtotal = selectedActs.reduce((sum, a) => sum + Number(a.price || 0), 0);

  // Find highest applicable tier (descending)
  let appliedTier = null;
  let rawDiscount = 0;
  if (discountsEnabled && countSelected > 0) {
    const descTiers = [...discountTiers].sort((a, b) => Number(b.min_activities) - Number(a.min_activities));
    for (const t of descTiers) {
      if (countSelected >= Number(t.min_activities)) {
        appliedTier = t;
        rawDiscount = Number(t.discount_amount || 0);
        break;
      }
    }
  }

  // Guardrail: cap discount at subtotal so activities total never goes negative
  const discountAmount = Math.min(rawDiscount, activitiesSubtotal);
  const finalActivitiesCost = Math.max(0, activitiesSubtotal - discountAmount);

  const basePrice = Number(chosen?.amount || chosen?.effectivePrice || 0);
  const finalTotalPrice = basePrice + finalActivitiesCost;

  // Live Nudge computation
  const nextTier = discountTiers.find(t => Number(t.min_activities) > countSelected);
  const maxTier = discountTiers.length > 0 ? discountTiers[discountTiers.length - 1] : null;
  const isMaxTierReached = maxTier && countSelected >= Number(maxTier.min_activities);

  let nudgeMessage = "";
  if (discountsEnabled && discountTiers.length > 0) {
    if (countSelected === 0) {
      nudgeMessage = "Select 2 or more activities to unlock flat bundle savings!";
    } else if (isMaxTierReached) {
      nudgeMessage = `🎉 You've unlocked the best deal — flat ${inr(discountAmount)} off!`;
    } else if (appliedTier && nextTier) {
      const needed = Number(nextTier.min_activities) - countSelected;
      nudgeMessage = `You've unlocked ${inr(discountAmount)} off 🎉 — add ${needed} more for ${inr(nextTier.discount_amount)} off!`;
    } else if (nextTier) {
      const needed = Number(nextTier.min_activities) - countSelected;
      nudgeMessage = `Pick ${needed} more ${needed === 1 ? "activity" : "activities"} to unlock flat ${inr(nextTier.discount_amount)} off!`;
    }
  }

  const tierBannerSummary = discountTiers
    .map((t, idx) => {
      const isLast = idx === discountTiers.length - 1;
      return `Pick ${t.min_activities}${isLast && discountTiers.length > 1 ? "+" : ""}: Flat ${inr(t.discount_amount)} off`;
    })
    .join(" · ");

  const handleToggleActivity = (act) => {
    if (act.is_sold_out) return;
    if (selectedActivityIds.includes(act.id)) {
      setSelectedActivityIds(selectedActivityIds.filter(id => id !== act.id));
    } else {
      setSelectedActivityIds([...selectedActivityIds, act.id]);
    }
  };

  return (
    <div
      className="bg-[#FAF8F5] dark:bg-card border border-border/60 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6 transition-all duration-300"
      data-testid={isMobile ? "booking-panel-mobile" : "booking-panel-desktop"}
    >
      {/* 1. HEADER & HERO PRICE */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-muted-foreground">
          <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">BOOK YOUR SEAT</span>
          
          {/* AVAILABILITY / SEATS REMAINING URGENCY */}
          <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <span className={`h-2 w-2 rounded-full ${isFull ? "bg-rose-500" : "bg-emerald-500 animate-pulse"}`} />
            <span>{isFull ? "Fully Booked" : `${seatsLeft} Seats Left`}</span>
          </div>
        </div>

        <div className="pt-1">
          <div className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">Total Payable</div>
          <div className="flex items-baseline gap-3 flex-wrap">
            {/* HERO PRICE 48-56px */}
            <span className="font-display text-4xl sm:text-5xl font-extrabold text-foreground font-mono tracking-tight transition-all duration-300">
              {inr(finalTotalPrice)}
            </span>

            {/* BASE EARLY BIRD DISCOUNT */}
            {chosen?.isEarlyBird && chosen?.basePrice > (chosen?.amount || chosen?.effectivePrice) && (
              <div className="flex items-center gap-2">
                <span className="text-sm sm:text-base text-muted-foreground line-through font-mono">
                  {inr(chosen.basePrice + finalActivitiesCost)}
                </span>
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                  Save {chosen.discountPercent}%
                </span>
              </div>
            )}

            {/* TIER BUNDLE DISCOUNT SAVINGS BADGE */}
            {discountAmount > 0 && (
              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/30 flex items-center gap-1">
                <Sparkles className="h-3 w-3" /> Bundle Saves {inr(discountAmount)}
              </span>
            )}
          </div>
          <div className="text-xs text-muted-foreground mt-0.5">per person</div>

          {/* DYNAMIC BREAKDOWN SUMMARY */}
          {selectedActs.length > 0 && (
            <div className="mt-2.5 p-2.5 rounded-xl bg-card border border-border/80 text-xs font-mono space-y-1.5">
              <div className="flex justify-between text-muted-foreground">
                <span>Expedition Base:</span>
                <span>{inr(basePrice)}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Activities Subtotal ({selectedActs.length}):</span>
                <span>+{inr(activitiesSubtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-semibold">
                  <span>- Bundle Discount ({appliedTier ? `${appliedTier.min_activities}+ activities` : "Flat savings"}):</span>
                  <span>-{inr(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-primary font-bold pt-1 border-t border-border/50">
                <span>Total Activities Add-on:</span>
                <span>+{inr(finalActivitiesCost)}</span>
              </div>
            </div>
          )}
        </div>

        {/* 2. TINY TRIP SUMMARY UNDER PRICE */}
        <div className="pt-3 flex flex-wrap items-center gap-y-1.5 gap-x-3 text-xs text-muted-foreground/90 font-medium">
          <span className="flex items-center gap-1"><Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> {durationText} Expedition</span>
          <span className="flex items-center gap-1"><Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> Meals Included</span>
          <span className="flex items-center gap-1"><Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> Verified Guide</span>
        </div>
      </div>

      {/* 3. ONE ELEGANT STRIP & TYPOGRAPHY COUNTDOWN */}
      {chosen?.isEarlyBird && (
        <div className="p-3.5 rounded-2xl bg-amber-500/5 border border-amber-500/20 space-y-1.5">
          <div className="text-xs font-semibold text-amber-900 dark:text-amber-200 flex items-center justify-between">
            <span>Early Bird Offer • Save {inr(chosen.discountAmount)} ({chosen.discountPercent}%)</span>
          </div>
          {trip.offer_end && (
            <EarlyBirdCountdown offerEnd={trip.offer_end} variant="sentence" className="text-xs text-muted-foreground" />
          )}
        </div>
      )}

      {/* 4. CHOOSE SHARING (CLEAN SELECTABLE ROWS) - ONLY IF MULTIPLE OPTIONS */}
      {opts.length > 1 && (
        <div className="space-y-2.5">
          <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Choose Sharing</div>
          <div className="space-y-2">
            {opts.map((o) => {
              const isSelected = sharing === o.key;
              return (
                <button
                  key={o.key}
                  type="button"
                  data-testid={`${isMobile ? "sharing-mobile-" : "sharing-"}${o.key}`}
                  onClick={() => setSharing(o.key)}
                  className={`w-full text-left p-3.5 rounded-2xl border transition-all duration-200 flex items-center justify-between cursor-pointer ${
                    isSelected
                      ? "bg-[hsl(150_25%_18%)] text-white border-[hsl(150_25%_18%)] shadow-sm"
                      : "bg-card/70 hover:bg-card text-foreground border-border/70 hover:border-border"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div className={`h-4 w-4 rounded-full border flex items-center justify-center transition-colors ${
                      isSelected ? "border-white bg-white/20" : "border-muted-foreground/60"
                    }`}>
                      {isSelected && <span className="h-2 w-2 rounded-full bg-white" />}
                    </div>
                    <span className="text-xs sm:text-sm font-semibold">{o.label}</span>
                  </div>

                  <div className="flex items-baseline gap-1.5 font-mono text-xs sm:text-sm font-bold">
                    {o.isEarlyBird && o.basePrice > o.amount && (
                      <span className={`text-[11px] line-through font-normal ${isSelected ? "text-white/70" : "text-muted-foreground"}`}>
                        {inr(o.basePrice)}
                      </span>
                    )}
                    <span>{inr(o.amount)}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. OPTIONAL ACTIVITIES & FLAT TIERED DISCOUNT SELECTION */}
      {optionalActivities.length > 0 && (
        <div className="space-y-3 pt-2 border-t border-border/50" data-testid="optional-activities-section">
          <div className="flex items-center justify-between">
            <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider flex items-center gap-1.5">
              <Compass className="h-3.5 w-3.5 text-primary" />
              <span>Add Optional Activities</span>
            </div>
            {countSelected > 0 && (
              <Badge variant="secondary" className="text-[10px] font-mono px-2 py-0.5">
                {countSelected} selected
              </Badge>
            )}
          </div>

          {/* DYNAMIC PERSISTENT TIER BANNER */}
          {discountsEnabled && discountTiers.length > 0 && (
            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 space-y-1.5" data-testid="activity-tier-banner">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900 dark:text-amber-200">
                <Sparkles className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                <span className="leading-tight">
                  {tierBannerSummary}
                </span>
              </div>
              {/* LIVE NUDGE MESSAGE */}
              {nudgeMessage && (
                <p className="text-[11px] text-amber-800 dark:text-amber-300 font-medium">
                  {nudgeMessage}
                </p>
              )}
            </div>
          )}

          {/* FLAT ALWAYS-VISIBLE ACTIVITIES CHECKBOX CARDS LIST */}
          <div className="space-y-2 max-h-80 overflow-y-auto pr-0.5 scrollbar-none">
            {optionalActivities.map((act) => {
              const isSelected = selectedActivityIds.includes(act.id);
              const isSoldOut = act.is_sold_out;

              return (
                <button
                  key={act.id}
                  type="button"
                  disabled={isSoldOut}
                  onClick={() => handleToggleActivity(act)}
                  data-testid={`activity-card-${act.id}`}
                  className={`w-full text-left p-3 rounded-2xl border transition-all duration-200 flex items-center justify-between gap-2.5 ${
                    isSelected
                      ? "bg-[hsl(150_25%_18%)] text-white border-[hsl(150_25%_18%)] shadow-xs"
                      : isSoldOut
                      ? "bg-muted/40 border-border/40 opacity-60 cursor-not-allowed text-muted-foreground"
                      : "bg-card/70 hover:bg-card text-foreground border-border/70 hover:border-border cursor-pointer"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {/* CHECKBOX */}
                    <div className={`h-4 w-4 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                      isSelected
                        ? "border-white bg-white text-[hsl(150_25%_18%)]"
                        : "border-muted-foreground/60 bg-transparent"
                    }`}>
                      {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                    </div>

                    {/* THUMBNAIL */}
                    {act.image && (
                      <div className="h-9 w-9 rounded-lg overflow-hidden shrink-0 border border-border/50 bg-muted">
                        <img src={act.image} alt={act.name} className="h-full w-full object-cover" />
                      </div>
                    )}

                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-semibold truncate flex items-center gap-1.5 flex-wrap">
                        <span>{act.name}</span>
                        {isSoldOut && (
                          <Badge variant="destructive" className="text-[9px] py-0 px-1.5 h-4">
                            Sold Out
                          </Badge>
                        )}
                      </div>
                      {act.description && (
                        <div className={`text-[11px] truncate ${
                          isSelected ? "text-white/80" : "text-muted-foreground"
                        }`}>
                          {act.description}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="font-mono text-xs font-bold">
                      <span className={isSelected ? "text-white" : "text-foreground"}>
                        +{inr(act.price)}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* REFERRAL CODE SECTION (OPTIONAL - ATTRIBUTION ONLY) */}
      <div className="pt-2 pb-1 space-y-2 border-t border-border/50">
        <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
          <span>Referral Code (Optional)</span>
        </div>
        <p className="text-[11px] text-muted-foreground/80">
          Have a referral code? If someone invited you or shared this trip, enter their code.
        </p>
        <div className="flex items-center gap-2">
          <Input
            placeholder="Enter Referral Code"
            value={referralCodeInput || ""}
            onChange={(e) => {
              if (setReferralCodeInput) setReferralCodeInput(e.target.value.toUpperCase());
              if (setReferralStatus) setReferralStatus(null);
            }}
            className="h-9 text-xs rounded-xl font-mono uppercase tracking-wider bg-card border-border"
            data-testid="checkout-referral-input"
          />
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleApplyReferralCode}
            disabled={validatingRef || !(referralCodeInput || "").trim()}
            className="h-9 px-3.5 text-xs font-semibold rounded-xl border-border hover:bg-muted"
            data-testid="checkout-apply-referral-btn"
          >
            {validatingRef ? "Validating..." : "Apply"}
          </Button>
        </div>

        {referralStatus && (
          <div className="text-xs pt-1 flex items-center gap-1.5 font-medium">
            {referralStatus.valid ? (
              <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-semibold" data-testid="referral-success-msg">
                <CheckCircle2 className="h-3.5 w-3.5" /> ✅ Referral code applied
              </span>
            ) : (
              <span className="text-rose-600 dark:text-rose-400 flex items-center gap-1 font-semibold" data-testid="referral-error-msg">
                <X className="h-3.5 w-3.5 text-rose-500" /> ❌ Invalid referral code
              </span>
            )}
          </div>
        )}
      </div>

      {/* 5. CTA BUTTON & TRUST STRIP OR BOOKED CONFIRMATION */}
      <div className="space-y-3 pt-1">
        {/* MANDATORY TERMS & CONDITIONS CHECKBOX */}
        {(!isAlreadyEnrolled && !enrolledSuccess) && (
          <div className="pt-2 pb-1 space-y-1.5" data-testid="tc-section">
            <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-stone-100 dark:bg-stone-900/60 border border-border/80 transition-colors">
              <Checkbox
                id={`tc-agree-${isMobile ? "mobile" : "desktop"}`}
                checked={agreedTerms}
                onCheckedChange={(c) => setAgreedTerms(!!c)}
                className="mt-0.5 border-emerald-600 data-[state=checked]:bg-emerald-700 data-[state=checked]:text-white cursor-pointer"
                data-testid={`tc-checkbox-${isMobile ? "mobile" : "desktop"}`}
              />
              <div className="text-xs text-foreground/90 leading-tight">
                <label
                  htmlFor={`tc-agree-${isMobile ? "mobile" : "desktop"}`}
                  className="cursor-pointer font-medium select-none"
                >
                  I have read and agree to all the{" "}
                </label>
                <button
                  type="button"
                  onClick={() => setShowTcModal(true)}
                  className="text-emerald-700 dark:text-emerald-400 font-bold underline hover:text-emerald-800 transition-colors inline-flex items-center gap-0.5 cursor-pointer"
                  data-testid="view-tc-btn"
                >
                  Terms & Conditions & Disclaimer <ExternalLink className="h-3 w-3 inline ml-0.5" />
                </button>
                <span className="text-rose-500 font-bold ml-1">*</span>
              </div>
            </div>
            {!agreedTerms && (
              <p className="text-[11px] text-amber-700 dark:text-amber-400 flex items-center gap-1 font-medium pl-1">
                <ShieldAlert className="h-3.5 w-3.5 flex-shrink-0" />
                Selecting the checkbox is mandatory before booking.
              </p>
            )}
          </div>
        )}

        {(isAlreadyEnrolled || enrolledSuccess) ? (
          <div className="p-4 sm:p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-950 dark:text-emerald-200 space-y-3 animate-in fade-in duration-300" data-testid="already-booked-banner">
            <div className="flex items-center gap-2 font-display text-base sm:text-lg font-bold text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-5 w-5 flex-shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>🎉 Seat Reserved & Confirmed!</span>
            </div>
            <p className="text-xs text-foreground/90 leading-relaxed font-medium">
              See you on <strong>{formatShortDate(trip.start_date)}</strong>! Your seat for <strong>{trip.name}</strong> is confirmed.
            </p>
            <div className="pt-1 space-y-2">
              <a
                href={whatsappUrl || `https://wa.me/919149151900?text=${encodeURIComponent(`Hi Ghumi Ghumi Team! I have reserved my seat for ${trip.name}. My registered name is ${user?.full_name || 'Student'}. Please share the booking details!`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 h-11 rounded-full bg-[#25D366] hover:bg-[#20ba59] text-white font-bold text-xs sm:text-sm shadow-md hover:shadow-lg transition-all cursor-pointer"
              >
                <MessageCircle className="h-4 w-4 fill-current" />
                Open WhatsApp Trip Chat →
              </a>
              {onViewConfirmation && (
                <button
                  type="button"
                  onClick={onViewConfirmation}
                  className="w-full text-xs text-emerald-800 dark:text-emerald-300 hover:underline py-0.5 font-semibold text-center cursor-pointer block"
                >
                  View Booking Confirmation Details
                </button>
              )}
              <Button
                onClick={() => nav("/student")}
                size="sm"
                variant="outline"
                className="w-full rounded-full h-10 border-border text-foreground font-semibold text-xs transition-all cursor-pointer"
                data-testid="view-student-dashboard-btn"
              >
                View Student Dashboard & Itinerary →
              </Button>
            </div>
          </div>
        ) : (
          <Button
            data-testid={isMobile ? "book-now-btn-mobile" : "book-now-btn"}
            disabled={paying || trip.status === "completed" || isFull || !agreedTerms}
            onClick={startCheckout}
            size="lg"
            className="w-full rounded-full h-12 bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_24%)] text-white font-semibold text-sm transition-all shadow-md hover:-translate-y-0.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {paying ? "Reserving Seat…" : trip.status === "completed" ? "Trip Completed" : isFull ? "Fully Booked" : "Reserve Your Seat"}
            <Route className="h-4 w-4 ml-1.5" />
          </Button>
        )}

        <div className="text-center text-[11px] text-muted-foreground font-medium">
          Instant Confirmation • Email & WhatsApp Updates
        </div>

        {/* TRUST STRIP BELOW CTA */}
        <div className="pt-3 border-t border-border/50 space-y-1.5 text-xs text-muted-foreground/90">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
            <span>Verified Student Expedition</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
            <span>Secure Instant Reservation</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
            <span>Free Cancellation & 24/7 Support</span>
          </div>
        </div>
      </div>

      {/* 6. WHATSAPP & SUPPORT ROW */}
      <div className="pt-4 border-t border-border/50 flex items-center justify-between text-xs text-muted-foreground">
        <span className="font-medium text-foreground">Questions?</span>
        <a
          href="https://wa.me/919149151900"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-300 hover:underline cursor-pointer"
        >
          <MessageCircle className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          WhatsApp Trip Expert →
        </a>
      </div>

      {/* USER ACCOUNT NOTICE */}
      {!user && (
        <p className="text-[11px] text-muted-foreground text-center pt-1">
          <Link to="/register" className="text-primary font-semibold hover:underline">Create a student account</Link> to reserve your seat.
        </p>
      )}
      {user && user.role !== "student" && (
        <p className="text-[11px] text-destructive text-center pt-1" data-testid="wrong-role-notice">
          Signed in as <b>{user.role.replace("_", " ")}</b>. Only student accounts can book. Log out and <Link to="/register" className="text-primary font-semibold hover:underline">register as a student</Link>.
        </p>
      )}
    </div>
  );
}

export default function TripDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { user } = useAuth();
  const [trip, setTrip] = useState(null);
  const [sharing, setSharing] = useState("single");
  const [selectedActivityIds, setSelectedActivityIds] = useState([]);
  const [paying, setPaying] = useState(false);
  const [enrolledSuccess, setEnrolledSuccess] = useState(false);
  const [bookingSuccessData, setBookingSuccessData] = useState(null);
  const bookingSuccessDataRef = useRef(null);
  const [hasPendingProfilePrompt, setHasPendingProfilePrompt] = useState(false);
  const [waCountdown, setWaCountdown] = useState(3);
  const [autoRedirectStopped, setAutoRedirectStopped] = useState(false);
  const [heroImgIdx, setHeroImgIdx] = useState(0);

  // Mandatory Profile Completion Modal State
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [isAlreadyEnrolled, setIsAlreadyEnrolled] = useState(false);
  const [profileForm, setProfileForm] = useState({
    full_name: "",
    age: "",
    gender: "",
    blood_group: "",
    contact_number: "",
    parent_contact_number: "",
    emergency_contact: "",
    medical_conditions: "",
  });

  // Referral Code State
  const [referralCodeInput, setReferralCodeInput] = useState("");
  const [referralStatus, setReferralStatus] = useState(null);
  const [validatingRef, setValidatingRef] = useState(false);

  // Mandatory Terms & Conditions Checkbox State
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [showTcModal, setShowTcModal] = useState(false);

  // Reviews & Memories Public State
  const [publicReviews, setPublicReviews] = useState([]);
  const [reviewsStats, setReviewsStats] = useState({ total_reviews: 0, average_rating: 5.0 });
  const [publicMemories, setPublicMemories] = useState([]);
  const [loadingDetail, setLoadingDetail] = useState(true);
  const [detailError, setDetailError] = useState(null);

  useEffect(() => {
    if (trip?.id) {
      if (trip.reviews) {
        setPublicReviews(trip.reviews);
        setReviewsStats(trip.reviews_stats || { total_reviews: trip.reviews.length, average_rating: 5.0 });
      } else {
        api.get(`/trips/${trip.id}/reviews`).then(res => {
          setPublicReviews(res.data?.reviews || []);
          setReviewsStats(res.data?.statistics || { total_reviews: 0, average_rating: 5.0 });
        }).catch(() => {});
      }

      if (trip.memories) {
        setPublicMemories(trip.memories);
      } else {
        api.get(`/trips/${trip.id}/memories`).then(res => {
          setPublicMemories(res.data || []);
        }).catch(() => {});
      }
    }
  }, [trip?.id, trip?.reviews, trip?.reviews_stats, trip?.memories]);

  useEffect(() => {
    if (user && user.role === "student" && trip) {
      api.get("/me/student-profile").then(res => {
        const enrolledTrips = res.data?.trip_ids || [];
        if (enrolledTrips.includes(trip.id) || (trip.slug && enrolledTrips.includes(trip.slug))) {
          setIsAlreadyEnrolled(true);
        }
      }).catch(() => {});
    }
  }, [user, trip]);

  // Automatic countdown timer to redirect to WhatsApp when booking confirmation is active
  useEffect(() => {
    bookingSuccessDataRef.current = bookingSuccessData;
  }, [bookingSuccessData]);

  useEffect(() => {
    if (!enrolledSuccess || autoRedirectStopped) return;

    setWaCountdown(3);
    const timer = setInterval(() => {
      setWaCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          const waUrl = bookingSuccessDataRef.current?.whatsapp_url;
          if (waUrl) {
            try {
              window.location.href = waUrl;
            } catch (err) {
              console.error("WhatsApp redirect error:", err);
            }
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [enrolledSuccess, autoRedirectStopped]);

  useEffect(() => {
    if (!id) return;
    setLoadingDetail(true);
    setDetailError(null);

    fetchTripDetail(id)
      .then(t => {
        if (t && (t.id || t.name)) {
          setTrip(t);
          const canonicalSlug = t.slug || t.id;
          if (canonicalSlug && id !== canonicalSlug) {
            nav(`/trips/${canonicalSlug}`, { replace: true });
          }
          if (t.reviews) {
            setPublicReviews(t.reviews);
            setReviewsStats(t.reviews_stats || { total_reviews: t.reviews.length, average_rating: 5.0 });
          }
          if (t.memories) {
            setPublicMemories(t.memories);
          }
          setDetailError(null);

          const calculatedOpts = sharingOptions(t);
          const cheapestOpt = calculatedOpts.reduce((min, o) => (!min || o.amount < min.amount ? o : min), null);
          if (cheapestOpt) {
            setSharing(cheapestOpt.key);
          }

          document.title = `${t.name} — Ghumi Ghumi Student Expeditions`;
          
          let canonical = document.querySelector("link[rel='canonical']");
          if (!canonical) {
            canonical = document.createElement("link");
            canonical.setAttribute("rel", "canonical");
            document.head.appendChild(canonical);
          }
          canonical.setAttribute("href", `${window.location.origin}/trips/${t.slug || t.id}`);

          let schemaScript = document.getElementById("jsonld-trip-schema");
          if (!schemaScript) {
            schemaScript = document.createElement("script");
            schemaScript.id = "jsonld-trip-schema";
            schemaScript.type = "application/ld+json";
            document.head.appendChild(schemaScript);
          }
          schemaScript.text = JSON.stringify({
            "@context": "https://schema.org",
            "@type": "TouristTrip",
            "name": t.name,
            "description": t.description,
            "touristType": "Student Travelers",
            "offers": {
              "@type": "Offer",
              "price": t.price,
              "priceCurrency": "INR"
            },
            "url": `${window.location.origin}/trips/${t.slug || t.id}`
          });
        } else {
          setDetailError("Trip not found");
        }
      })
      .catch(err => {
        setDetailError(formatErr(err) || "Expedition not found");
      })
      .finally(() => {
        setLoadingDetail(false);
      });
  }, [id, nav]);

  if (loadingDetail) return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center p-10 text-center space-y-4">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      <p className="text-sm text-muted-foreground font-medium">Loading trip details…</p>
    </div>
  );

  if (detailError || !trip) return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 text-center space-y-4">
      <div className="bg-card border border-border rounded-3xl p-10 max-w-md mx-auto space-y-4 shadow-sm text-center">
        <h2 className="text-2xl font-bold font-display text-foreground">Expedition Not Found</h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          {detailError || "The expedition you requested could not be loaded or may no longer be active."}
        </p>
        <Button onClick={() => nav("/trips")} className="rounded-full bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] text-white px-6">
          Browse All Expeditions
        </Button>
      </div>
    </div>
  );

  const gallery = trip.images && trip.images.length ? trip.images : GALLERY_FALLBACK;
  const opts = sharingOptions(trip);
  const days = (!trip.start_date || !trip.end_date) ? 1 : Math.max(1, Math.round(Math.abs(new Date(trip.end_date) - new Date(trip.start_date)) / 86400000) + 1);
  const durationText = (() => {
    if (trip.estimated_duration && !trip.estimated_duration.toLowerCase().includes("hr") && !trip.estimated_duration.toLowerCase().includes("min")) {
      return trip.estimated_duration;
    }
    const nights = Math.max(0, days - 1);
    return nights > 0 ? `${days}D / ${nights}N` : `${days} ${days === 1 ? "Day" : "Days"}`;
  })();

  const todayStr = new Date().toISOString().slice(0, 10);
  const isCompleted = trip.status === "completed" || (trip.end_date && String(trip.end_date).slice(0, 10) < todayStr);
  const cheapestOption = opts.reduce((min, o) => (!min || o.amount < min.amount ? o : min), null);
  const chosen = opts.find(o => o.key === sharing) || cheapestOption || opts[0];


  const mapMarkers = [];
  const polyline = [];

  if (trip.departure_data?.latitude) {
    mapMarkers.push({ lat: trip.departure_data.latitude, lng: trip.departure_data.longitude, type: "departure", name: `Departure: ${trip.departure_data.name}` });
    polyline.push({ lat: trip.departure_data.latitude, lng: trip.departure_data.longitude });
  } else if (trip.departure_location) {
    mapMarkers.push({ ...trip.departure_location, type: "departure", name: `Departure · ${trip.departure_location.name || ""}` });
    polyline.push(trip.departure_location);
  }

  (trip.waypoints || []).forEach((w) => {
    mapMarkers.push({ lat: w.latitude, lng: w.longitude, type: w.type || "stop", name: w.name });
    polyline.push({ lat: w.latitude, lng: w.longitude });
  });

  (trip.checkpoints || []).forEach((c, i) => {
    mapMarkers.push({ ...c, type: "checkpoint", name: c.name || `Checkpoint ${i+1}` });
    polyline.push(c);
  });

  if (trip.destination_data?.latitude) {
    mapMarkers.push({ lat: trip.destination_data.latitude, lng: trip.destination_data.longitude, type: "destination", name: `Destination: ${trip.destination_data.name}` });
    polyline.push({ lat: trip.destination_data.latitude, lng: trip.destination_data.longitude });
  } else if (trip.destination_location) {
    mapMarkers.push({ ...trip.destination_location, type: "current", name: `Destination · ${trip.destination_location.name || ""}` });
    polyline.push(trip.destination_location);
  }

  const handleApplyReferralCode = async () => {
    if (!referralCodeInput.trim()) {
      setReferralStatus(null);
      return;
    }
    setValidatingRef(true);
    try {
      const res = await api.post("/referrals/validate", { code: referralCodeInput.trim() });
      if (res.data && res.data.valid) {
        setReferralStatus({ valid: true, code: res.data.code, name: res.data.name });
        toast.success("✅ Referral code applied");
      } else {
        setReferralStatus({ valid: false, message: res.data?.message || "Invalid referral code" });
        toast.error("❌ Invalid referral code");
      }
    } catch (err) {
      setReferralStatus({ valid: false, message: "Invalid referral code" });
      toast.error("❌ Invalid referral code");
    } finally {
      setValidatingRef(false);
    }
  };

  const executeCheckout = async () => {
    setPaying(true);
    try {
      const payload = {
        trip_id: trip?.id || id,
        sharing_type: sharing,
        activity_ids: selectedActivityIds,
        origin_url: window.location.origin,
      };
      if (referralStatus?.valid && referralStatus?.code) {
        payload.referral_code = referralStatus.code;
      }
      let checkoutData = null;
      try {
        const res = await api.post("/payments/checkout", payload);
        checkoutData = res.data;
      } catch (postErr) {
        console.warn("Backend checkout offline or network error. Using instant WhatsApp reservation fallback:", postErr);
        // Fallback reservation code so the student is NEVER blocked
        const fallbackRef = `GG-${Date.now().toString().slice(-6)}`;
        const studentName = user?.full_name || 'Student';
        const contactNum = user?.contact_number || '';
        const actsNote = selectedActivityIds.length > 0 ? ` (+${selectedActivityIds.length} activities)` : '';
        const fallbackMsg = `Hi Ghumi Ghumi Team! I want to reserve my seat for ${trip?.name || 'this trip'} (${sharing} sharing${actsNote}). My name is ${studentName}${contactNum ? `, phone: ${contactNum}` : ''}. Booking Ref: ${fallbackRef}. Please confirm my seat reservation!`;
        const waUrl = `https://wa.me/919149151900?text=${encodeURIComponent(fallbackMsg)}`;
        checkoutData = {
          session_id: fallbackRef,
          whatsapp_url: waUrl,
          offline_fallback: true,
        };
      }

      const defaultWaMsg = `Hi Ghumi Ghumi Team! I just reserved my seat for ${trip?.name || 'this trip'}. My registered name is ${user?.full_name || 'Student'}. Please share the booking details!`;
      const waUrl = checkoutData?.whatsapp_url || `https://wa.me/919149151900?text=${encodeURIComponent(defaultWaMsg)}`;
      
      const finalBookingData = { ...checkoutData, whatsapp_url: waUrl };
      setBookingSuccessData(finalBookingData);
      bookingSuccessDataRef.current = finalBookingData;
      setEnrolledSuccess(true);
      setIsAlreadyEnrolled(true);
      setWaCountdown(3);
      setAutoRedirectStopped(false);
      setTrip(prev => prev ? ({ ...prev, enrolled_count: (prev.enrolled_count || 0) + 1 }) : prev);

      toast.success("🎉 Seat Reserved! View booking confirmation below.");

      // Attempt immediate popup window. Even if modern browsers block this async popup,
      // the high-priority modal with the prominent WhatsApp button and countdown is active on-screen!
      try {
        window.open(waUrl, "_blank");
      } catch (err) {
        // silent fallback to modal action
      }

      // Check if student profile has missing fields to prompt AFTER confirmation is dismissed
      try {
        const { data: prof } = await api.get("/me/student-profile");
        if (!isProfileComplete(prof)) {
          setProfileForm({
            full_name: prof?.full_name || user?.full_name || "",
            age: prof?.age || "",
            gender: prof?.gender || "",
            blood_group: prof?.blood_group || "",
            contact_number: prof?.contact_number || user?.contact_number || "",
            parent_contact_number: prof?.parent_contact_number || "",
            emergency_contact: prof?.emergency_contact || "",
            medical_conditions: prof?.medical_conditions || "",
          });
          setHasPendingProfilePrompt(true);
        }
      } catch (err) {
        // silent fallback if profile fetch fails
      }
    } catch (e) {
      toast.error(formatErr(e));
    } finally {
      setPaying(false);
    }
  };

  const startCheckout = async () => {
    if (isAlreadyEnrolled || enrolledSuccess) {
      toast.info("You are already registered for this expedition!");
      return;
    }
    if (!agreedTerms) {
      toast.error("Please read and accept the Terms & Conditions and Disclaimer to proceed with booking.");
      return;
    }
    if (!user) {
      toast.info("Please sign in as a student to book");
      nav("/login?next=" + encodeURIComponent(`/trips/${id}`));
      return;
    }
    if (user.role !== "student") {
      toast.error(`Only student accounts can book trips. You're signed in as ${user.role.replace("_"," ")}. Please log out and register as a student.`);
      return;
    }

    await executeCheckout();
  };

  const handleSaveProfileAndEnroll = async (e) => {
    e.preventDefault();
    const ageNum = parseInt(profileForm.age || 0);
    const cleanContact = String(profileForm.contact_number || "").replace(/\D/g, "").slice(-10);
    const cleanParent = String(profileForm.parent_contact_number || "").replace(/\D/g, "").slice(-10);

    if (!profileForm.full_name.trim() || ageNum <= 0 || !profileForm.gender.trim() || !profileForm.blood_group.trim() || !profileForm.contact_number.trim() || !profileForm.parent_contact_number.trim() || !profileForm.emergency_contact.trim()) {
      toast.error("Please fill in all mandatory profile fields (Age, Gender, Blood group, Contact number, Parent contact number, Emergency contact)");
      return;
    }

    if (cleanContact.length !== 10 || !/^[6-9]\d{9}$/.test(cleanContact)) {
      toast.error("Please enter a valid 10-digit student contact number (e.g. 9876543210)");
      return;
    }

    if (cleanParent.length !== 10 || !/^[6-9]\d{9}$/.test(cleanParent)) {
      toast.error("Please enter a valid 10-digit parent contact number");
      return;
    }

    setSavingProfile(true);
    try {
      await api.patch("/me/student-profile", {
        ...profileForm,
        age: ageNum,
        contact_number: cleanContact,
        parent_contact_number: cleanParent
      });
      toast.success("Profile details saved successfully!");
      setShowProfileModal(false);
    } catch (err) {
      toast.error(formatErr(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const tripOgImage = trip.slug === "shimla-kufri-2d-1n" || trip.name?.toLowerCase().includes("shimla")
    ? "https://theghumighumi.in/og-shimla.jpg"
    : trip.slug === "kasauli-day-out-27-sep" || trip.slug === "kasauli-day-out-26-sep" || trip.slug === "kasauli-day-out-16aug" || trip.name?.toLowerCase().includes("kasauli")
    ? "https://theghumighumi.in/og-kasauli.jpg"
    : (typeof gallery[0] === "string" && gallery[0].startsWith("http")
        ? gallery[0]
        : typeof trip.images?.[0] === "string" && trip.images[0].startsWith("http")
        ? trip.images[0]
        : "https://theghumighumi.in/og-cover.jpg");

  const cleanTripName = (trip.name || "")
    .replace(/\s*\([^)]*(?:D|N|Day|Night)[^)]*\)/gi, "")
    .replace(/\s*-\s*\d+[a-zA-Z]+/g, "")
    .trim();
  const cleanDuration = (durationText || trip.duration || "").replace(/[()]/g, "").replace(/\s+/g, " ").trim();
  const originCity = trip.departure_location?.name || trip.departure_city || "Chandigarh";
  const tripPageTitle = `${cleanTripName} ${cleanDuration} Student Trip from ${originCity}`;
  
  const studentMetaDesc = (trip.slug === "shimla-kufri-2d-1n" || trip.name?.toLowerCase().includes("shimla"))
    ? "2D/1N student trip to Shimla and Kufri from Chandigarh starting ₹3,499. Transport, stay, meals, DJ night and a certified trip leader included. College trip sorted."
    : (trip.slug === "kasauli-day-out-27-sep" || trip.slug === "kasauli-day-out-26-sep" || trip.slug === "kasauli-day-out-16aug" || trip.name?.toLowerCase().includes("kasauli"))
    ? "1 Day student trip to Kasauli from Chandigarh starting ₹1,899. Round-trip transport, Gilbert Trail nature walk, snacks and certified trip leader included. College trip sorted."
    : `${cleanDuration} student trip to ${trip.destination || cleanTripName} from ${originCity} starting ₹${trip.price || 3499}. Transport, stay, meals and certified trip leader included. College trip sorted.`;

  return (
    <div className="w-full bg-background text-foreground min-h-[calc(100vh-73px)] py-10">
      <SEO
        title={tripPageTitle}
        description={studentMetaDesc}
        canonical={`/trips/${trip.slug || trip.id}`}
        image={tripOgImage}
        schema={{
          "@context": "https://schema.org",
          "@type": "TouristTrip",
          "name": cleanTripName || trip.name || "Student Expedition",
          "description": studentMetaDesc || trip.description || "Curated student group travel with certified trip leaders.",
          "touristType": "Student Travellers",
          "image": tripOgImage,
          "provider": {
            "@type": "TravelAgency",
            "name": "Ghumi Ghumi",
            "url": "https://theghumighumi.in"
          },
          "offers": {
            "@type": "Offer",
            "price": trip.price || 3499,
            "priceCurrency": "INR",
            "availability": "https://schema.org/InStock",
            "url": `https://theghumighumi.in/trips/${trip.slug || trip.id || 'shimla-kufri-2d-1n'}`
          }
        }}
      />
      <div className="mx-auto max-w-7xl px-6">
        <Link to="/trips" data-testid="back-to-trips" className="text-sm text-muted-foreground hover:text-foreground font-semibold transition-colors">← Back to trips</Link>

        {/* MANDATORY PROFILE COMPLETION MODAL */}
        {showProfileModal && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200" data-testid="mandatory-profile-modal">
            <div className="bg-card border border-border max-w-lg w-full rounded-2xl p-6 sm:p-8 shadow-2xl relative max-h-[90vh] overflow-y-auto space-y-4">
              <div className="flex items-center gap-3 border-b border-border pb-4">
                <div className="h-10 w-10 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold flex-shrink-0">
                  <User className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-xl font-bold text-foreground">🎉 Seat Reserved! Complete Pending Details</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Your seat for <strong>{trip.name}</strong> is reserved! Please complete your emergency contact and medical details so our team has your profile on file.
                  </p>
                </div>
              </div>

              <form onSubmit={handleSaveProfileAndEnroll} className="space-y-3" data-testid="enrollment-profile-form">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs">Full Name <span className="text-destructive">*</span></Label>
                    <Input required value={profileForm.full_name} onChange={e=>setProfileForm({...profileForm, full_name: e.target.value})} className="mt-1 text-xs sm:text-sm" data-testid="prof-input-fullname" />
                  </div>
                  <div>
                    <Label className="text-xs">Age <span className="text-destructive">*</span></Label>
                    <Input required type="number" min="1" max="100" value={profileForm.age} onChange={e=>setProfileForm({...profileForm, age: e.target.value})} className="mt-1 text-xs sm:text-sm" data-testid="prof-input-age" />
                  </div>
                  <div>
                    <Label className="text-xs">Gender <span className="text-destructive">*</span></Label>
                    <Input required placeholder="Male / Female / Other" value={profileForm.gender} onChange={e=>setProfileForm({...profileForm, gender: e.target.value})} className="mt-1 text-xs sm:text-sm" data-testid="prof-input-gender" />
                  </div>
                  <div>
                    <Label className="text-xs">Blood Group <span className="text-destructive">*</span></Label>
                    <Input required placeholder="O+, A+, B+, etc." value={profileForm.blood_group} onChange={e=>setProfileForm({...profileForm, blood_group: e.target.value})} className="mt-1 text-xs sm:text-sm" data-testid="prof-input-bloodgroup" />
                  </div>
                  <div>
                    <Label className="text-xs">Contact Number (10 digits) <span className="text-destructive">*</span></Label>
                    <Input
                      required
                      type="tel"
                      maxLength={10}
                      placeholder="e.g. 9876543210"
                      value={profileForm.contact_number}
                      onChange={e=>setProfileForm({...profileForm, contact_number: e.target.value.replace(/\D/g, "").slice(0, 10)})}
                      className="mt-1 text-xs sm:text-sm"
                      data-testid="prof-input-contact"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Parent Contact (10 digits) <span className="text-destructive">*</span></Label>
                    <Input
                      required
                      type="tel"
                      maxLength={10}
                      placeholder="e.g. 9876543210"
                      value={profileForm.parent_contact_number}
                      onChange={e=>setProfileForm({...profileForm, parent_contact_number: e.target.value.replace(/\D/g, "").slice(0, 10)})}
                      className="mt-1 text-xs sm:text-sm"
                      data-testid="prof-input-parentcontact"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Label className="text-xs">Emergency Contact <span className="text-destructive">*</span></Label>
                    <Input required placeholder="Name & contact number" value={profileForm.emergency_contact} onChange={e=>setProfileForm({...profileForm, emergency_contact: e.target.value})} className="mt-1 text-xs sm:text-sm" data-testid="prof-input-emergency" />
                  </div>
                  <div className="sm:col-span-2">
                    <Label className="text-xs">Medical Conditions / Allergies (Optional)</Label>
                    <Textarea placeholder="None or list conditions..." value={profileForm.medical_conditions} onChange={e=>setProfileForm({...profileForm, medical_conditions: e.target.value})} className="mt-1 text-xs sm:text-sm" rows={2} data-testid="prof-input-medical" />
                  </div>
                </div>

                <div className="pt-3 flex items-center justify-end gap-3 border-t border-border">
                  <Button type="button" variant="outline" onClick={() => setShowProfileModal(false)} className="rounded-full text-xs">
                    Do Later
                  </Button>
                  <Button type="submit" disabled={savingProfile} className="rounded-full bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] dark:bg-[hsl(150_25%_25%)] dark:hover:bg-[hsl(150_25%_32%)] text-white text-xs px-6" data-testid="prof-save-and-enroll-btn">
                    {savingProfile ? "Saving Details…" : "Save Details"}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ENROLLMENT SUCCESS & BOOKING CONFIRMATION MODAL OVERLAY */}
        {enrolledSuccess && (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="bg-card border border-border max-w-lg w-full rounded-3xl p-6 sm:p-8 shadow-2xl relative space-y-5 text-left max-h-[92vh] overflow-y-auto">
              
              {/* CELEBRATION HEADER */}
              <div className="text-center space-y-2">
                <div className="mx-auto w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/80 border-2 border-emerald-300 dark:border-emerald-700 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shadow-md">
                  <CheckCircle2 className="w-9 h-9" />
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
                  Seat Reserved Successfully! 🎉
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed max-w-sm mx-auto">
                  Your seat for <strong>{trip.name}</strong> is registered with Ghumi Ghumi Student Expeditions.
                </p>
              </div>

              {/* BOOKING DETAILS SUMMARY CARD */}
              <div className="p-4 rounded-2xl bg-muted/60 border border-border space-y-3 text-xs">
                <div className="flex items-center justify-between pb-2 border-b border-border/60">
                  <span className="text-muted-foreground uppercase tracking-wider text-[10px] font-semibold">Booking Reference</span>
                  <span className="font-mono font-bold text-primary text-xs">{bookingSuccessData?.session_id || "GG-CONFIRMED"}</span>
                </div>
                
                <div className="grid grid-cols-2 gap-3 text-foreground/90">
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Destination</span>
                    <span className="font-semibold text-xs">📍 {trip.destination}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Dates</span>
                    <span className="font-semibold text-xs">📅 {trip.start_date ? formatShortDate(trip.start_date) : "Upcoming"}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Room Sharing</span>
                    <span className="font-semibold text-xs">🛏️ {sharing.replace("_", " ").toUpperCase()}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Registered Student</span>
                    <span className="font-semibold text-xs truncate block">{user?.full_name || "Student"}</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-border/60 flex items-center gap-2 text-[11px] text-emerald-700 dark:text-emerald-300 font-medium">
                  <Mail className="h-3.5 w-3.5 shrink-0" />
                  <span>Confirmation receipt sent to <strong>{user?.email}</strong></span>
                </div>
              </div>

              {/* HERO WHATSAPP ACTION CALLOUT */}
              <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-center space-y-3">
                <div className="space-y-1">
                  <div className="text-xs sm:text-sm font-bold text-emerald-900 dark:text-emerald-200 flex items-center justify-center gap-1.5">
                    <MessageCircle className="h-4 w-4 text-emerald-600 dark:text-emerald-400 fill-current" />
                    Trip Coordinator & WhatsApp Group
                  </div>
                  <p className="text-[11px] text-emerald-800/80 dark:text-emerald-300/80 leading-relaxed">
                    Connect with our trek team to receive your WhatsApp group invite, pickup schedule, and packing list.
                  </p>
                </div>

                {/* COUNTDOWN NOTICE */}
                {waCountdown > 0 && !autoRedirectStopped && (
                  <div className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 flex items-center justify-center gap-1.5 bg-emerald-100/70 dark:bg-emerald-900/50 py-1 px-3 rounded-full w-fit mx-auto">
                    <span>Redirecting to WhatsApp in <strong>{waCountdown}s</strong>…</span>
                    <button
                      type="button"
                      onClick={() => setAutoRedirectStopped(true)}
                      className="underline text-emerald-800 dark:text-emerald-300 hover:text-foreground text-[10px] ml-1 cursor-pointer"
                    >
                      Stay here
                    </button>
                  </div>
                )}

                {/* PRIMARY WHATSAPP BUTTON */}
                <a
                  href={bookingSuccessData?.whatsapp_url || `https://wa.me/919149151900?text=${encodeURIComponent(`Hi Ghumi Ghumi Team! I just reserved my seat for ${trip.name}. My registered name is ${user?.full_name || 'Student'}. Please share the booking details!`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setAutoRedirectStopped(true)}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full h-12 bg-[#25D366] hover:bg-[#20ba59] text-white font-bold text-sm sm:text-base shadow-md hover:shadow-lg transition-all cursor-pointer"
                  data-testid="whatsapp-confirm-btn"
                >
                  <MessageCircle className="h-5 w-5 fill-current" />
                  Open WhatsApp Chat (+91 9149151900) →
                </a>
              </div>

              {/* ACTION BUTTONS */}
              <div className="space-y-2 pt-1">
                {hasPendingProfilePrompt ? (
                  <Button
                    onClick={() => {
                      setAutoRedirectStopped(true);
                      setEnrolledSuccess(false);
                      setShowProfileModal(true);
                    }}
                    className="w-full rounded-full h-11 bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] dark:bg-[hsl(150_25%_25%)] dark:hover:bg-[hsl(150_25%_32%)] text-white text-xs sm:text-sm font-semibold cursor-pointer"
                  >
                    Complete Profile (Emergency & Parent Contact) →
                  </Button>
                ) : (
                  <Button
                    onClick={() => {
                      setAutoRedirectStopped(true);
                      nav("/student");
                    }}
                    className="w-full rounded-full h-11 bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] dark:bg-[hsl(150_25%_25%)] dark:hover:bg-[hsl(150_25%_32%)] text-white text-xs sm:text-sm font-semibold cursor-pointer"
                  >
                    Go to Student Dashboard →
                  </Button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setAutoRedirectStopped(true);
                    setEnrolledSuccess(false);
                  }}
                  className="w-full text-center text-xs text-muted-foreground hover:text-foreground py-1 transition-colors cursor-pointer"
                >
                  Close & stay on trip page
                </button>
              </div>

            </div>
          </div>
        )}

        {/* HERO BANNER - FULLY OPTIMIZED FOR ALL DEVICE TYPES */}
        <div className="mt-4 sm:mt-6 space-y-3">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
            {/* MAIN FEATURED BANNER */}
            <div className="lg:col-span-8 rounded-2xl sm:rounded-3xl overflow-hidden aspect-[4/3] xs:aspect-[16/10] sm:aspect-[16/9] lg:aspect-[16/9] border border-border shadow-md relative group bg-muted">
              <img
                src={gallery[heroImgIdx] || gallery[0]}
                alt={trip.name}
                className="h-full w-full object-cover transition-all duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent pointer-events-none" />

              {/* OVERLAY BADGES & NAV ARROWS */}
              <div className="absolute bottom-3 left-3 right-3 sm:bottom-4 sm:left-4 sm:right-4 flex items-center justify-between z-10 text-white">
                <Badge className="bg-black/50 backdrop-blur-md border border-white/20 text-white text-xs px-3 py-1 font-sans font-medium">
                  {trip.destination} Expedition
                </Badge>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setHeroImgIdx(prev => (prev === 0 ? gallery.length - 1 : prev - 1))}
                    className="h-8 w-8 rounded-full bg-black/40 hover:bg-black/70 backdrop-blur-md border border-white/20 flex items-center justify-center text-white transition-all cursor-pointer"
                    aria-label="Previous photo"
                  >
                    ←
                  </button>
                  <span className="text-xs font-semibold bg-black/50 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/20">
                    {heroImgIdx + 1} / {gallery.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setHeroImgIdx(prev => (prev === gallery.length - 1 ? 0 : prev + 1))}
                    className="h-8 w-8 rounded-full bg-black/40 hover:bg-black/70 backdrop-blur-md border border-white/20 flex items-center justify-center text-white transition-all cursor-pointer"
                    aria-label="Next photo"
                  >
                    →
                  </button>
                </div>
              </div>
            </div>

            {/* DESKTOP SIDE GALLERY GRID */}
            <div className="hidden lg:grid lg:col-span-4 grid-cols-2 gap-3">
              {gallery.slice(0, 4).map((g, i) => (
                <div
                  key={i}
                  onClick={() => setHeroImgIdx(i)}
                  className={`rounded-2xl overflow-hidden aspect-square border shadow-sm cursor-pointer relative group transition-all duration-300 ${
                    heroImgIdx === i ? "ring-2 ring-primary border-primary scale-[1.02]" : "border-border hover:opacity-90"
                  }`}
                >
                  <img src={g} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" alt={`gallery-${i}`}/>
                  <div className="absolute inset-0 bg-black/20 group-hover:bg-transparent transition-colors" />
                </div>
              ))}
            </div>
          </div>

          {/* MOBILE & TABLET THUMBNAIL STRIP */}
          <div className="flex lg:hidden items-center gap-2.5 overflow-x-auto scrollbar-none py-1">
            {gallery.map((g, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setHeroImgIdx(i)}
                className={`h-16 w-24 sm:h-20 sm:w-28 rounded-xl overflow-hidden flex-shrink-0 border transition-all duration-200 cursor-pointer ${
                  heroImgIdx === i ? "ring-2 ring-primary border-primary scale-105" : "border-border opacity-70 hover:opacity-100"
                }`}
              >
                <img src={g} alt={`thumb-${i}`} className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        {/* ALREADY BOOKED STUDENT TOP BANNER */}
        {isAlreadyEnrolled && (
          <div className="mt-6 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-950 dark:text-emerald-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm animate-in fade-in duration-300">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold flex-shrink-0">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div>
                <h2 className="font-display text-base sm:text-lg font-bold text-emerald-800 dark:text-emerald-300">You've Booked This Expedition! 🎉</h2>
                <p className="text-xs sm:text-sm text-foreground/85 mt-0.5 font-medium">
                  See you on <strong>{formatShortDate(trip.start_date)}</strong>! Your seat for <strong>{trip.name}</strong> is reserved and confirmed.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 shrink-0 self-stretch sm:self-auto flex-wrap">
              <a
                href={bookingSuccessData?.whatsapp_url || `https://wa.me/919149151900?text=${encodeURIComponent(`Hi Ghumi Ghumi Team! I have reserved my seat for ${trip.name}. My name is ${user?.full_name || 'Student'}. Please share the booking details!`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#25D366] hover:bg-[#20ba59] text-white text-xs px-4 py-2 font-bold shadow-xs cursor-pointer"
              >
                <MessageCircle className="h-3.5 w-3.5 fill-current" />
                WhatsApp Chat
              </a>
              <Button
                onClick={() => nav("/student")}
                className="rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs px-5 py-2 font-semibold shadow-xs cursor-pointer"
              >
                My Student Dashboard →
              </Button>
            </div>
          </div>
        )}

        {/* HEADER */}
        <div className="mt-8">
          <div className="max-w-4xl">
            <span className="label-caps text-muted-foreground">Expedition</span>
            <h1 data-testid="trip-detail-name" className="mt-2 font-display text-4xl sm:text-5xl tracking-tight text-foreground font-semibold">{trip.name}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
              <span className="flex items-center gap-1"><MapPin className="h-4 w-4 text-[hsl(150_25%_18%)]"/>{trip.destination}</span>
              <span className="flex items-center gap-1"><Calendar className="h-4 w-4 text-[hsl(150_25%_18%)]"/>
                {trip.start_date && trip.end_date ? (
                  `${formatShortDate(trip.start_date)} → ${formatShortDate(trip.end_date)}`
                ) : (
                  "Dates TBA"
                )}
              </span>
              <Badge className="bg-card text-foreground border border-border hover:bg-card">{durationText}</Badge>
              <Badge className={`${isCompleted ? "bg-emerald-950 text-white border border-emerald-500/30" : "bg-[hsl(150_25%_18%)] text-white"} transition-colors`}>
                {isCompleted ? "Completed" : trip.status}
              </Badge>
            </div>
            <div className="mt-6 space-y-4 text-base sm:text-lg leading-relaxed text-foreground/90">
              <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">About this trip</h2>
              {trip.slug === "shimla-kufri-2d-1n" || trip.name?.toLowerCase().includes("shimla") ? (
                <>
                  <p>
                    Shimla + Kufri in 2 days — one of the most popular student trips from Chandigarh. Close enough that you're not wasting half the trip just travelling, far enough that it actually feels like a getaway.
                  </p>
                  <p>
                    This is a proper overnight trip. You get the mall road, the views from Kufri, a DJ night, and enough downtime to actually enjoy being there with your friends — without having to plan a single thing yourself.
                  </p>
                  <p>
                    Transport, stay, meals, a trip leader, and the full itinerary are sorted. You just need to convince your parents, pack your bag, and show up.
                  </p>
                </>
              ) : trip.slug === "kasauli-day-out-27-sep" || trip.slug === "kasauli-day-out-26-sep" || trip.slug === "kasauli-day-out-16aug" || trip.name?.toLowerCase().includes("kasauli") ? (
                <>
                  <p>
                    A day trip to Kasauli from Chandigarh — it's the easiest getaway when you want a break from campus without dealing with overnight permissions. Quick drive up, pine-scented air, and back before curfew.
                  </p>
                  <p>
                    You get the scenic Gilbert Trail walk, Christ Church heritage views, local market vibes, and quiet hill time with your friends — all with zero planning hassle.
                  </p>
                  <p>
                    Round-trip AC transport, nature walk, snacks, and a certified trip leader are all sorted. Pack your light jacket and let's go.
                  </p>
                </>
              ) : (
                <p>{trip.description}</p>
              )}
            </div>
          </div>
        </div>

        {/* FOR ACTIVE TRIPS: SHOW BOOKING PANELS & ITINERARY TABS */}
        {!isCompleted ? (
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-8">
              {/* MOBILE ONLY BOOKING PANEL */}
              <div className="block lg:hidden mt-8">
                <BoutiqueReservationPanel
                  trip={trip}
                  chosen={chosen}
                  opts={opts}
                  sharing={sharing}
                  setSharing={setSharing}
                  selectedActivityIds={selectedActivityIds}
                  setSelectedActivityIds={setSelectedActivityIds}
                  paying={paying}
                  enrolledSuccess={enrolledSuccess}
                  isAlreadyEnrolled={isAlreadyEnrolled}
                  startCheckout={startCheckout}
                  user={user}
                  nav={nav}
                  days={days}
                  referralCodeInput={referralCodeInput}
                  setReferralCodeInput={setReferralCodeInput}
                  referralStatus={referralStatus}
                  setReferralStatus={setReferralStatus}
                  validatingRef={validatingRef}
                  handleApplyReferralCode={handleApplyReferralCode}
                  agreedTerms={agreedTerms}
                  setAgreedTerms={setAgreedTerms}
                  setShowTcModal={setShowTcModal}
                  isMobile={true}
                  whatsappUrl={bookingSuccessData?.whatsapp_url}
                  onViewConfirmation={() => setEnrolledSuccess(true)}
                />
              </div>

              {/* TABS */}
              <Tabs defaultValue="itinerary" className="mt-10">
                <TabsList data-testid="trip-tabs" className="rounded-full bg-muted border border-border p-1 h-auto">
                  <TabsTrigger value="itinerary" data-testid="tab-itinerary" className="rounded-full px-4 py-2 text-xs font-semibold data-[state=active]:bg-[hsl(150_25%_18%)] dark:data-[state=active]:bg-[hsl(150_25%_25%)] data-[state=active]:text-white hover:bg-foreground/5 hover:text-foreground data-[state=active]:hover:bg-[hsl(150_25%_18%)] data-[state=active]:hover:text-white transition-all">Itinerary</TabsTrigger>
                  <TabsTrigger value="inclusions" data-testid="tab-inclusions" className="rounded-full px-4 py-2 text-xs font-semibold data-[state=active]:bg-[hsl(150_25%_18%)] dark:data-[state=active]:bg-[hsl(150_25%_25%)] data-[state=active]:text-white hover:bg-foreground/5 hover:text-foreground data-[state=active]:hover:bg-[hsl(150_25%_18%)] data-[state=active]:hover:text-white transition-all">Inclusions</TabsTrigger>
                  <TabsTrigger value="map" data-testid="tab-map" className="rounded-full px-4 py-2 text-xs font-semibold data-[state=active]:bg-[hsl(150_25%_18%)] dark:data-[state=active]:bg-[hsl(150_25%_25%)] data-[state=active]:text-white hover:bg-foreground/5 hover:text-foreground data-[state=active]:hover:bg-[hsl(150_25%_18%)] data-[state=active]:hover:text-white transition-all">Map</TabsTrigger>
                  <TabsTrigger value="travel" data-testid="tab-travel" className="rounded-full px-4 py-2 text-xs font-semibold data-[state=active]:bg-[hsl(150_25%_18%)] dark:data-[state=active]:bg-[hsl(150_25%_25%)] data-[state=active]:text-white hover:bg-foreground/5 hover:text-foreground data-[state=active]:hover:bg-[hsl(150_25%_18%)] data-[state=active]:hover:text-white transition-all">Travel</TabsTrigger>
                </TabsList>

                <TabsContent value="itinerary" className="mt-6">
                  <EditorialItinerary trip={trip} />
                </TabsContent>

                <TabsContent value="inclusions" className="mt-6 grid md:grid-cols-2 gap-6">
                  <Card className="bg-card border border-border rounded-md shadow-sm">
                    <CardContent className="p-6">
                      <span className="label-caps text-muted-foreground">Included</span>
                      <ul className="mt-4 space-y-2">
                        {(trip.inclusions || []).map((x,i) => (
                          <li key={i} className="flex gap-2 text-sm text-foreground/90"><Check className="h-4 w-4 text-[hsl(150_25%_18%)] mt-0.5"/>{x}</li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                  <Card className="bg-card border border-border rounded-md shadow-sm">
                    <CardContent className="p-6">
                      <span className="label-caps text-muted-foreground">Not included</span>
                      <ul className="mt-4 space-y-2">
                        {(trip.exclusions || []).map((x,i) => (
                          <li key={i} className="flex gap-2 text-sm text-muted-foreground"><X className="h-4 w-4 text-primary mt-0.5"/>{x}</li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                  {(trip.hotels || []).length > 0 && (
                    <Card className="bg-card border border-border rounded-md md:col-span-2 shadow-sm">
                      <CardContent className="p-6">
                        <span className="label-caps flex items-center gap-2 text-muted-foreground"><Hotel className="h-4 w-4 text-[hsl(150_25%_18%)]"/>Hotels & stay</span>
                        <ul className="mt-4 space-y-2">
                          {trip.hotels.map((h,i) => <li key={i} className="text-sm text-foreground/90">{h}</li>)}
                        </ul>
                      </CardContent>
                    </Card>
                  )}
                  <div className="md:col-span-2 pt-4 space-y-6 border-t border-border/60">
                    <div className="p-5 rounded-2xl bg-card border border-border space-y-2 shadow-2xs">
                      <h3 className="font-display text-base sm:text-lg font-bold text-foreground">
                        Will your parents approve this trip?
                      </h3>
                      <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                        Ghumi Ghumi's Parent Portal lets you share trip details, the itinerary, and trip leader information with your parents — so they have what they need to say yes.
                      </p>
                      <div className="pt-1">
                        <Link
                          to="/safety"
                          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-emerald-800 dark:text-emerald-300 hover:underline"
                        >
                          How we handle safety →
                        </Link>
                      </div>
                    </div>

                    <div className="p-5 rounded-2xl bg-card border border-border space-y-2 shadow-2xs">
                      <h3 className="font-display text-base sm:text-lg font-bold text-foreground">
                        Is this trip suitable for female students?
                      </h3>
                      <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                        Yes. This is an organised group trip with a certified trip leader, structured itinerary, and verified accommodation. Many of our travellers are female students travelling with friends. The Parent Portal is available for students who want to share trip details with their parents.
                      </p>
                      <div className="pt-1">
                        <Link
                          to="/safety"
                          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-emerald-800 dark:text-emerald-300 hover:underline"
                        >
                          Read more about how we approach student safety →
                        </Link>
                      </div>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="map" className="mt-6">
                  <MapView markers={mapMarkers} polylinePoints={polyline} height="440px"/>
                  <p className="mt-3 text-xs text-muted-foreground">Route shown is planned; trip details and itinerary are shared via the Parent Portal.</p>
                </TabsContent>

                <TabsContent value="travel" className="mt-6">
                  <Card className="bg-card border border-border rounded-md shadow-sm">
                    <CardContent className="p-6">
                      <span className="label-caps flex items-center gap-2 text-muted-foreground"><Bus className="h-4 w-4 text-[hsl(150_25%_18%)]"/>Travel details</span>
                      <p className="mt-4 text-sm whitespace-pre-wrap text-foreground/90">{trip.travel_details || "Details will be shared closer to departure."}</p>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </div>

            {/* DESKTOP STICKY SIDEBAR BOOKING PANEL */}
            <aside className="hidden lg:block lg:col-span-4">
              <div className="sticky top-24">
                <BoutiqueReservationPanel
                  trip={trip}
                  chosen={chosen}
                  opts={opts}
                  sharing={sharing}
                  setSharing={setSharing}
                  selectedActivityIds={selectedActivityIds}
                  setSelectedActivityIds={setSelectedActivityIds}
                  paying={paying}
                  enrolledSuccess={enrolledSuccess}
                  isAlreadyEnrolled={isAlreadyEnrolled}
                  startCheckout={startCheckout}
                  user={user}
                  nav={nav}
                  days={days}
                  referralCodeInput={referralCodeInput}
                  setReferralCodeInput={setReferralCodeInput}
                  referralStatus={referralStatus}
                  setReferralStatus={setReferralStatus}
                  validatingRef={validatingRef}
                  handleApplyReferralCode={handleApplyReferralCode}
                  agreedTerms={agreedTerms}
                  setAgreedTerms={setAgreedTerms}
                  setShowTcModal={setShowTcModal}
                  isMobile={false}
                  whatsappUrl={bookingSuccessData?.whatsapp_url}
                  onViewConfirmation={() => setEnrolledSuccess(true)}
                />
              </div>
            </aside>
          </div>
        ) : null}

        {/* FOR COMPLETED TRIPS: SHOW ONLY MEMORIES PHOTO GALLERY & REVIEWS */}
        {isCompleted && (
          <div className="mt-12 space-y-12 border-t border-border/80 pt-10">
            {/* COMPLETED BANNER */}
            <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-emerald-950 via-[hsl(150_25%_18%)] to-emerald-900 text-white shadow-xl space-y-3">
              <div className="flex items-center gap-2 text-[#C8A977] font-bold text-xs uppercase tracking-wider">
                <Sparkles className="h-4 w-4" /> Completed Expedition
              </div>
              <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight">
                The trip may be over. The memories aren't.
              </h2>
              <p className="text-sm text-white/80 max-w-2xl leading-relaxed">
                Real stories and moments captured by student travellers who completed the {trip.name} expedition.
              </p>
            </div>

            {/* TRIP MEMORIES GALLERY */}
            {publicMemories.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-xl font-bold text-foreground flex items-center gap-2">
                    📸 Expedition Memories & Photo Gallery
                  </h3>
                  <span className="text-xs text-muted-foreground font-medium">{publicMemories.length} Photos Captured</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
                  {publicMemories.map((mem) => (
                    <div key={mem.id} className="group relative rounded-2xl overflow-hidden aspect-square border border-border bg-card shadow-xs">
                      <img src={mem.image_url} alt={mem.caption || "Trip Memory"} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                      {mem.caption && (
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-3 flex items-end">
                          <p className="text-xs text-white font-medium line-clamp-2">{mem.caption}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TRAVELLER STORIES / REVIEWS SECTION */}
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-4">
                <div>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-foreground">
                    Authentic Traveller Stories
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Verified feedback from students who completed {trip.destination} expedition.
                  </p>
                </div>
                
                {reviewsStats.total_reviews > 0 && (
                  <div className="flex items-center gap-3 bg-muted/30 p-3 rounded-2xl border border-border/50 shrink-0">
                    <div className="text-2xl font-display font-bold text-foreground">
                      {reviewsStats.average_rating}
                    </div>
                    <div>
                      <div className="flex items-center text-[#C8A977]">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star key={s} className="h-4 w-4 fill-[#C8A977]" />
                        ))}
                      </div>
                      <div className="text-[11px] text-muted-foreground font-medium mt-0.5">
                        Based on {reviewsStats.total_reviews} traveller experiences
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {publicReviews.length === 0 ? (
                <Card className="p-8 text-center text-muted-foreground rounded-2xl border-dashed">
                  No published traveller reviews for this trip yet.
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {publicReviews.map((rev) => (
                    <Card key={rev.id} className="bg-card border border-border/80 rounded-2xl p-5 sm:p-6 space-y-3 shadow-xs">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-bold text-foreground text-sm flex items-center gap-2">
                            {rev.user_name}
                            <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 text-[10px]">
                              Verified Traveller
                            </Badge>
                          </div>
                          <div className="text-[11px] text-muted-foreground mt-0.5">
                            {trip.destination} Expedition · {formatShortDate(rev.created_at) || "Recent"}
                          </div>
                        </div>
                        <div className="flex items-center text-[#C8A977]">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star key={s} className={`h-3.5 w-3.5 ${s <= rev.rating ? "fill-[#C8A977]" : "text-muted-foreground/20"}`} />
                          ))}
                        </div>
                      </div>

                      <p className="text-xs sm:text-sm text-foreground/90 leading-relaxed italic bg-muted/20 p-3 rounded-xl border border-border/40">
                        "{rev.review}"
                      </p>

                      {rev.liked_most && (
                        <div className="text-xs text-emerald-800 dark:text-emerald-300 font-medium">
                          💚 <strong>Liked Most:</strong> {rev.liked_most}
                        </div>
                      )}

                      {rev.admin_response && (
                        <div className="p-3 rounded-xl bg-primary/10 border border-primary/20 text-xs space-y-0.5">
                          <div className="font-bold text-primary">Ghumi Ghumi Team:</div>
                          <p className="text-foreground/90 italic">{rev.admin_response}</p>
                        </div>
                      )}
                    </Card>
                  ))}
                </div>
              )}

              {/* CONVERSION CTA TO UPCOMING TRIPS */}
              <div className="p-8 rounded-3xl bg-muted/40 border border-border text-center space-y-4">
                <h3 className="font-display text-xl sm:text-2xl font-bold text-foreground">
                  Want to be part of the next one? 🎒
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto">
                  Upcoming university student expeditions are open for booking. Reserve your seat early!
                </p>
                <Link to="/trips">
                  <Button className="rounded-full bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] text-white text-xs px-8 h-11 font-semibold cursor-pointer">
                    Explore Upcoming Trips →
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* FULL TERMS & CONDITIONS DIALOG MODAL */}
      <TermsAndConditionsModal
        open={showTcModal}
        onOpenChange={setShowTcModal}
        onAccept={() => setAgreedTerms(true)}
      />
    </div>
  );
}
