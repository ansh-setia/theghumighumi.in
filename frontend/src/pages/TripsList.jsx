import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, ArrowRight, Clock, Users, Compass, ChevronDown, Check, CheckCircle2 } from "lucide-react";
import { api, inr, prefetchTripDetail } from "@/lib/api";
import { Input } from "@/components/ui/input";

import { isEarlyBirdActive, getPricingDetails, getCheapestPricingDetails } from "@/lib/earlyBird";
import SEO from "@/components/SEO";

export default function TripsList() {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [sortBy, setSortBy] = useState("default");
  const [isOpen, setIsOpen] = useState(false);

  const sortLabels = {
    default: "Latest Expeditions",
    "price-asc": "Price: Low to High",
    "price-desc": "Price: High to Low",
    "duration-asc": "Duration: Shortest First",
    "duration-desc": "Duration: Longest First",
  };

  useEffect(() => {
    api.get("/trips")
      .then(r => setTrips(r.data || []))
      .catch(() => setTrips([]))
      .finally(() => setLoading(false));
  }, []);

  // Dynamic category mapping based on keywords
  function getCategory(t) {
    const text = ((t.name || "") + " " + (t.destination || "") + " " + (t.description || "")).toLowerCase();
    if (text.includes("spiti") || text.includes("lahaul") || text.includes("manali") || text.includes("himalaya") || text.includes("mountain") || text.includes("altitude") || text.includes("trek")) {
      return "High Altitude";
    }
    if (text.includes("kerala") || text.includes("goa") || text.includes("backwaters") || text.includes("coast") || text.includes("sea")) {
      return "Coastal";
    }
    if (text.includes("rajasthan") || text.includes("fort") || text.includes("heritage") || text.includes("sand") || text.includes("jaipur")) {
      return "Cultural Heritage";
    }
    if (text.includes("national park") || text.includes("forest") || text.includes("wildlife") || text.includes("biodiversity") || text.includes("tiger") || text.includes("safari")) {
      return "Wildlife";
    }
    return "Expedition";
  }

  // Helper for dynamic difficulty mapping
  function getDifficulty(cat) {
    if (cat === "High Altitude") return "Challenging";
    if (cat === "Coastal" || cat === "Wildlife") return "Relaxed";
    return "Moderate";
  }

  // Helper for dynamic duration calculation
  function getDurationDays(t) {
    if (!t?.start_date || !t?.end_date) return 1;
    const start = new Date(t.start_date);
    const end = new Date(t.end_date);
    if (isNaN(start) || isNaN(end)) return 1;
    return Math.max(1, Math.round(Math.abs(end - start) / (1000 * 60 * 60 * 24)) + 1);
  }

  function getDurationLabel(t) {
    if (t?.estimated_duration && !t.estimated_duration.toLowerCase().includes("hr") && !t.estimated_duration.toLowerCase().includes("min")) {
      return t.estimated_duration;
    }
    const days = getDurationDays(t);
    const nights = Math.max(0, days - 1);
    return nights > 0 ? `${days}D / ${nights}N` : `${days} ${days === 1 ? "Day" : "Days"}`;
  }

  const filtered = trips.filter(t =>
    !q ||
    t.name.toLowerCase().includes(q.toLowerCase()) ||
    t.destination.toLowerCase().includes(q.toLowerCase())
  );

  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === "price-asc") {
      return getCheapestPricingDetails(a).effectivePrice - getCheapestPricingDetails(b).effectivePrice;
    }
    if (sortBy === "price-desc") {
      return getCheapestPricingDetails(b).effectivePrice - getCheapestPricingDetails(a).effectivePrice;
    }
    if (sortBy === "duration-asc") {
      return getDurationDays(a) - getDurationDays(b);
    }
    if (sortBy === "duration-desc") {
      return getDurationDays(b) - getDurationDays(a);
    }
    // Default: latest trip first on the top
    const da = new Date(a.start_date || a.created_at || 0).getTime();
    const db = new Date(b.start_date || b.created_at || 0).getTime();
    return db - da;
  });


  return (
    <div className="w-full bg-background text-foreground min-h-[calc(100vh-73px)] py-16">
      <SEO
        title="Upcoming Student Expeditions & Trips"
        description="Browse handpicked expeditions for university students across India. Transparent sharing pricing, certified trek leaders, and verified peer travel community."
        canonical="/trips"
      />
      <div className="mx-auto max-w-6xl px-6">
        
        {/* Header Section */}
        <header className="text-center mb-10 max-w-2xl mx-auto">
          <span className="label-caps text-muted-foreground/75 tracking-widest text-xs uppercase">All Expeditions</span>
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl text-foreground font-semibold mt-2 mb-4">
            Curated Journeys
          </h1>
          <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
            Travel the story, not just the distance. Hand-picked student experiences across the Indian subcontinent.
          </p>
        </header>

        {/* Search and Filter Row */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12 w-full max-w-lg mx-auto">
          {/* Search Box */}
          <div className="w-full sm:flex-grow">
            <Input
              data-testid="trips-search"
              placeholder="Search destination or trip…"
              value={q}
              onChange={e => setQ(e.target.value)}
              className="rounded-full h-10 border-border bg-card text-foreground text-sm focus-visible:ring-[hsl(150_25%_18%)] focus-visible:ring-offset-background transition-all duration-300 hover:border-foreground/35 hover:shadow-sm"
            />
          </div>

          {/* Premium Filter Dropdown */}
          <div className="relative w-full sm:w-64">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="flex items-center justify-between w-full h-10 px-5 rounded-full border border-border bg-card text-foreground text-sm font-semibold transition-all duration-300 hover:border-foreground/35 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-[hsl(150_25%_18%)]"
            >
              <span className="whitespace-nowrap truncate mr-2">{sortLabels[sortBy]}</span>
              <ChevronDown className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-250 ${isOpen ? "rotate-180" : ""}`} />
            </button>

            {isOpen && (
              <>
                {/* Backdrop overlay to close */}
                <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)} />
                
                {/* Options Panel */}
                <div className="absolute right-0 top-full mt-2 w-full min-w-[200px] bg-card border border-border rounded-2xl shadow-lg py-2 z-20 transition-all duration-200">
                  {Object.entries(sortLabels).map(([val, label]) => {
                    const isSelected = sortBy === val;
                    return (
                      <button
                        key={val}
                        onClick={() => {
                          setSortBy(val);
                          setIsOpen(false);
                        }}
                        className={`flex items-center justify-between w-full px-4 py-2.5 text-left text-xs font-semibold hover:bg-accent transition-colors ${
                          isSelected ? "text-primary bg-accent/50" : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <span>{label}</span>
                        {isSelected && <Check className="h-3.5 w-3.5 text-primary" />}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Trip Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[1, 2, 3].map((n) => (
              <div key={n} className="bg-card border border-border rounded-3xl p-6 animate-pulse space-y-4">
                <div className="aspect-[4/3] rounded-2xl bg-muted" />
                <div className="h-6 w-3/4 bg-muted rounded-md" />
                <div className="h-4 w-full bg-muted rounded-md" />
                <div className="h-10 w-full bg-muted rounded-xl" />
              </div>
            ))}
          </div>
        ) : sorted.length === 0 ? (
          <div className="bg-card border border-border rounded-3xl p-16 text-center text-muted-foreground" data-testid="trips-empty">
            No journeys match your selection.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {sorted.map(t => {
              const img = t.images?.[0] || "https://images.pexels.com/photos/939726/pexels-photo-939726.jpeg";
              const tripCat = getCategory(t);
              const difficulty = getDifficulty(tripCat);
              
              // Calculate dynamic duration
              const durationLabel = getDurationLabel(t);
              const todayStr = new Date().toISOString().slice(0, 10);
              const isCompleted = t.status === "completed" || (t.end_date && t.end_date.slice(0, 10) < todayStr);

              const startDate = t.start_date ? new Date(t.start_date) : null;
              const endDate = t.end_date ? new Date(t.end_date) : null;
              const hasValidDates = startDate && !isNaN(startDate.getTime()) && endDate && !isNaN(endDate.getTime());

              return (
                <Link
                  key={t.id}
                  to={`/trips/${t.slug || t.id}`}
                  onMouseEnter={() => prefetchTripDetail(t.slug || t.id)}
                  data-testid={`trip-list-card-${t.id}`}
                  className="card-lift group bg-card border border-border rounded-3xl overflow-hidden flex flex-col hover:-translate-y-1 transition-all duration-300 shadow-[0_8px_32px_rgba(15,47,42,0.03)] relative"
                >
                  {/* Card Image Wrapper */}
                  <div className="aspect-[4/3] relative overflow-hidden">
                    <img
                      src={img}
                      alt={t.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    {/* Category Label */}
                    <div className="absolute top-4 left-4 bg-background/90 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider text-primary border border-border/40">
                      {tripCat}
                    </div>

                    {/* Completed Badge Overlay */}
                    {isCompleted && (
                      <div className="absolute top-4 right-4 bg-emerald-950/90 text-white backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border border-emerald-500/30 flex items-center gap-1.5 shadow-md z-10">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                        <span>Completed</span>
                      </div>
                    )}
                  </div>

                  {/* Card Info Section */}
                  <div className="p-6 flex-grow flex flex-col">
                    <h2 className="font-display text-xl text-foreground font-semibold mb-2 group-hover:text-primary transition-colors">
                      {t.name}
                    </h2>
                    
                    {/* Meta info layout */}
                    <div className="flex items-center gap-4 text-muted-foreground text-xs mb-4 pb-4 border-b border-border/60">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {durationLabel}
                      </span>
                      <span className="flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" />
                        {t.max_students && t.max_students <= 20 ? "Small Group" : "Medium Group"}
                      </span>
                      <span className="flex items-center gap-1">
                        <Compass className="h-3.5 w-3.5" />
                        {difficulty}
                      </span>
                    </div>

                    {/* Price and Dates */}
                    <div className="mb-6 space-y-1">
                      {(() => {
                        const pricing = getCheapestPricingDetails(t);
                        return pricing.isEarlyBird && pricing.basePrice > pricing.effectivePrice ? (
                          <div className="flex flex-col">
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground font-semibold">From</span>
                              <span className="text-xs text-muted-foreground line-through font-mono">{inr(pricing.basePrice)}</span>
                              <span className="text-[10px] font-bold text-white bg-[hsl(150_25%_18%)] px-2 py-0.5 rounded-full uppercase tracking-wider">Early Bird</span>
                            </div>
                            <div className="text-xl font-extrabold text-foreground font-mono">
                              {inr(pricing.effectivePrice)}
                            </div>
                          </div>
                        ) : (
                          <div className="text-lg font-bold text-foreground">
                            From {inr(pricing.effectivePrice)}
                          </div>
                        );
                      })()}
                      {hasValidDates && (
                        <div className="text-xs text-muted-foreground">
                          {startDate.toLocaleDateString("en-IN", { month: "short", day: "numeric" })} - {endDate.toLocaleDateString("en-IN", { month: "short", day: "numeric" })}
                        </div>
                      )}
                    </div>


                    {/* CTA Details Button */}
                    <span className="font-semibold text-xs uppercase tracking-wider text-primary underline hover:opacity-80 transition-opacity mt-auto inline-flex items-center gap-1.5">
                      View Details 
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
