import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight, ArrowUpRight, MapPin, Search, Users, Compass, BookOpen,
  ShieldCheck, Radio, Layers, Check, CheckCircle2, Star, ChevronRight
} from "lucide-react";
import { api, inr, prefetchTripDetail } from "@/lib/api";
import { getPricingDetails, getCheapestPricingDetails } from "@/lib/earlyBird";
import EarlyBirdCountdown from "@/components/EarlyBirdCountdown";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/context/AuthContext";
import Logo from "@/components/Logo";
import FeaturedPromoModal from "@/components/FeaturedPromoModal";
import SEO from "@/components/SEO";

const HERO_IMG = "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=2400&q=90";
const STORY_1 = "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1200&q=80";
const STORY_2 = "https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=1200&q=80";
const PARENT_IMG = "https://images.unsplash.com/photo-1508672019048-805c876b67e2?auto=format&fit=crop&w=900&q=80";
const DASH_MOCK = "https://images.pexels.com/photos/939726/pexels-photo-939726.jpeg?auto=compress&cs=tinysrgb&w=1200";
const BLOG_1 = "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1200&q=80";
const BLOG_2 = "https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=800&q=80";
const BLOG_3 = "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=1200&q=80";

const DESTINATIONS = ["Manali", "Kasauli", "Spiti", "Shimla", "Bir Billing", "Rishikesh"];

const DEFAULT_TRIPS = [
  {
    id: "shimla-kufri-2d-1n",
    slug: "shimla-kufri-2d-1n",
    name: "Shimla-Kufri 2D/1N Student Trip from Chandigarh",
    destination: "Shimla & Kufri",
    price: 3499,
    sharing: { quad: 3499, triple: 3999, double: 4499 },
    duration: "2D/1N",
    images: ["https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1200&q=80"]
  },
  {
    id: "kasauli-day-out-16aug",
    slug: "kasauli-day-out-16aug",
    name: "Kasauli Day Out 1 Day Student Trip from Chandigarh",
    destination: "Kasauli",
    price: 1899,
    sharing: { quad: 1899, triple: 1899, double: 1899 },
    duration: "1 Day",
    images: ["https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=1200&q=80"]
  }
];

const HOMEPAGE_FAQS = [
  {
    q: "Who is responsible for the group during a trip?",
    a: "Every trip has a certified trip leader who is responsible for the group. Their details are available through the trip information and, where applicable, via the Parent Portal."
  },
  {
    q: "Can my parents see where I am during the trip?",
    a: "The Parent Portal gives parents access to trip details, itinerary, and trip leader information. It is not a live GPS tracker — it's a transparency tool designed to give parents confidence in the trip."
  },
  {
    q: "Is Ghumi Ghumi suitable for girls travelling without family?",
    a: "Yes. Our trips are organised group experiences with certified trip leaders and structured itineraries. Many of our travellers are female students travelling with friends for the first time."
  },
  {
    q: "What happens in an emergency during a trip?",
    a: "Trip leaders are trained for emergency response and have support access throughout the trip. Emergency contact details are always shared with students before departure."
  }
];

function SectionLabel({ children }) {
  return <div className="label-caps text-[hsl(var(--moss))]/70 flex items-center justify-center gap-2">{children}</div>;
}

export default function Home() {
  const { user, logout } = useAuth();
  const [trips, setTrips] = useState(DEFAULT_TRIPS);
  const [promoData, setPromoData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [destIndex, setDestIndex] = useState(0);
  const [selectedSearchDest, setSelectedSearchDest] = useState("");
  const nav = useNavigate();

  const dashPath =
    user?.role === "admin" ? "/admin"
      : user?.role === "trek_leader" ? "/trek-leader"
        : user?.role === "student" ? "/student"
          : "/";

  const [featuredReviews, setFeaturedReviews] = useState([]);

  useEffect(() => {
    api.get("/trips")
      .then(r => setTrips(r.data && r.data.length > 0 ? r.data : DEFAULT_TRIPS))
      .catch(() => setTrips(DEFAULT_TRIPS))
      .finally(() => setLoading(false));
    api.get("/featured-promo").then(r => setPromoData(r.data)).catch(() => {});
    api.get("/reviews/featured").then(r => setFeaturedReviews(r.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setDestIndex((prev) => (prev + 1) % DESTINATIONS.length);
    }, 2500);
    return () => clearInterval(interval);
  }, []);

  const featured = trips.slice(0, 2);
  const blogTrips = trips.slice(0, 3);

  return (
    <div className="bg-background text-foreground">
      <SEO
        title="College Trips Made Easy & Safer | Ghumi Ghumi — Student Travel India"
        description="Ghumi Ghumi organises affordable student trips across India. Structured group travel, certified trip leaders, and a Parent Portal that keeps everyone in the loop. College trip sorted."
        canonical="/"
        image="https://www.theghumighumi.in/og-cover.jpg"
        schema={[
          {
            "@context": "https://schema.org",
            "@type": "TravelAgency",
            "name": "Ghumi Ghumi",
            "alternateName": "TheGhumiGhumi",
            "url": "https://www.theghumighumi.in",
            "logo": "https://www.theghumighumi.in/logo.svg",
            "image": "https://www.theghumighumi.in/og-cover.jpg",
            "description": "Ghumi Ghumi organises affordable student trips across India. Structured group travel, certified trip leaders, and a Parent Portal that keeps everyone in the loop.",
            "telephone": "+919149151900",
            "email": "ghumighumisite@gmail.com",
            "priceRange": "₹1,499 - ₹12,999",
            "address": {
              "@type": "PostalAddress",
              "addressCountry": "IN"
            },
            "sameAs": [
              "https://instagram.com/theghumighumi"
            ]
          },
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "mainEntity": HOMEPAGE_FAQS.map(faq => ({
              "@type": "Question",
              "name": faq.q,
              "acceptedAnswer": {
                "@type": "Answer",
                "text": faq.a
              }
            }))
          }
        ]}
      />

      {/* HERO SECTION */}
      <section className="p-2.5 sm:p-5 md:p-6 lg:p-8 bg-[#FAF7F2] dark:bg-[#121E16]">
        <div className="relative max-w-7xl mx-auto rounded-[22px] sm:rounded-[28px] md:rounded-[32px] overflow-hidden border border-white/20 shadow-2xl flex flex-col items-center justify-center py-8 sm:py-16 md:py-20 px-3 sm:px-8 md:px-12 text-center group">

          {/* Full-width Immersive Background Image */}
          <img
            src={HERO_IMG}
            alt="Students trekking through mountains during golden hour"
            fetchPriority="high"
            className="object-cover w-full h-full absolute inset-0 transition-transform duration-1000 ease-out group-hover:scale-105"
          />

          {/* Layered Gradient Overlay (Dark bottom, lighter center, slightly darker top) */}
          <div className="absolute inset-0 bg-gradient-to-b from-[#1E3A29]/85 via-[#1E3A29]/45 to-[#1E3A29]/92 backdrop-brightness-95 pointer-events-none" />

          {/* FLOATING GLASS CARDS */}
          {/* Top Right Floating Card */}
          <div className="absolute top-4 right-4 md:top-10 md:right-10 z-20 animate-float-slow hidden sm:flex items-center gap-3 bg-white/12 backdrop-blur-md border border-white/25 shadow-xl rounded-2xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-left text-white">
            <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-full bg-[#C8A977]/20 border border-[#C8A977]/40 flex items-center justify-center text-[#C8A977]">
              <Star className="h-4 w-4 sm:h-5 sm:w-5 fill-[#C8A977]" />
            </div>
            <div>
              <div className="font-bold text-xs sm:text-sm leading-none flex items-center gap-1 text-[#F8F6F2]">
                4.7 <span className="text-[#C8A977]">★</span>
              </div>
              <div className="text-[10px] sm:text-[11px] text-[#F8F6F2]/80 mt-1 font-sans-inter">100+ Student Reviews</div>
            </div>
          </div>

          {/* Bottom Left Floating Card */}
          <div className="absolute bottom-6 left-4 md:bottom-12 md:left-10 z-20 animate-float-reverse hidden sm:flex items-center gap-3 bg-white/12 backdrop-blur-md border border-white/25 shadow-xl rounded-2xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-left text-white">
            <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-full bg-[#FAF7F2]/15 border border-white/30 flex items-center justify-center text-white">
              <Compass className="h-4 w-4 sm:h-5 sm:w-5 text-[#C8A977]" />
            </div>
            <div>
              <div className="font-bold text-xs sm:text-sm leading-none text-[#F8F6F2]">50+ Trips</div>
              <div className="text-[10px] sm:text-[11px] text-[#F8F6F2]/80 mt-1 font-sans-inter font-light">Completed Across India</div>
            </div>
          </div>

          {/* Bottom Right Floating Card */}
          <div className="absolute bottom-6 right-4 md:bottom-12 md:right-10 z-20 animate-float-subtle hidden lg:flex items-center gap-3 bg-white/12 backdrop-blur-md border border-white/25 shadow-xl rounded-2xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-left text-white">
            <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-full bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300">
              <ShieldCheck className="h-4 w-4 sm:h-5 sm:w-5 text-emerald-300" />
            </div>
            <div>
              <div className="font-bold text-xs sm:text-sm leading-none text-[#F8F6F2]">Safe & Verified</div>
              <div className="text-[10px] sm:text-[11px] text-[#F8F6F2]/80 mt-1 font-sans-inter font-light">Parent Portal & Verified Crew</div>
            </div>
          </div>

          {/* MOBILE TRUST STATS PILLS (FOR VIEWPORTS < 640px) */}
          <div className="flex sm:hidden flex-wrap items-center justify-center gap-2 relative z-10 mb-4 pt-1">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-[11px] text-[#F8F6F2] font-medium shadow-sm">
              <Star className="h-3 w-3 fill-[#C8A977] text-[#C8A977]" /> 4.7 ★ (100+ Reviews)
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-[11px] text-[#F8F6F2] font-medium shadow-sm">
              <Compass className="h-3 w-3 text-[#C8A977]" /> 50+ Expeditions
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-[11px] text-[#F8F6F2] font-medium shadow-sm">
              <ShieldCheck className="h-3 w-3 text-emerald-300" /> Parent Portal & Verified
            </span>
          </div>

          {/* HERO CONTENT CONTAINER (NATURAL DOCUMENT FLOW) */}
          <div className="relative z-10 flex flex-col items-center justify-center w-full max-w-4xl mx-auto py-2 sm:py-4">

            {/* TOP FLOATING GLASS BADGE WITH AVATARS */}
            <div className="inline-flex items-center gap-2 sm:gap-3 bg-white/15 backdrop-blur-md border border-white/25 rounded-[14px] shadow-lg px-3 sm:px-4 py-1.5 sm:py-2 text-[11px] sm:text-xs md:text-sm font-medium text-[#F8F6F2] mb-3 sm:mb-5 hover:bg-white/20 transition-all cursor-default">
              <span>College Trips Made Easy & Safer</span>
              <div className="flex -space-x-1.5 sm:-space-x-2 overflow-hidden items-center ml-0.5 sm:ml-1 border-l border-white/20 pl-1.5 sm:pl-2">
                <img className="inline-block h-5 w-5 sm:h-6 sm:w-6 rounded-full ring-1 ring-white/60 object-cover" src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80" alt="Student" />
                <img className="inline-block h-5 w-5 sm:h-6 sm:w-6 rounded-full ring-1 ring-white/60 object-cover" src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&q=80" alt="Student" />
                <img className="inline-block h-5 w-5 sm:h-6 sm:w-6 rounded-full ring-1 ring-white/60 object-cover" src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=100&q=80" alt="Student" />
                <img className="inline-block h-5 w-5 sm:h-6 sm:w-6 rounded-full ring-1 ring-white/60 object-cover" src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=100&q=80" alt="Student" />
              </div>
            </div>

            {/* HEADLINE WITH RESPONSIVE FLUID TYPOGRAPHY */}
            <h1 className="text-[28px] xs:text-3xl sm:text-5xl md:text-6xl lg:text-[72px] leading-[1.14] sm:leading-[1.12] md:leading-[1.14] tracking-tight font-semibold text-[#F8F6F2] max-w-3xl text-center px-1">
              Your college trip, <br className="hidden sm:block" />
              finally <span className="font-serif-playfair italic font-normal text-[#F5C754] drop-shadow-[0_2px_12px_rgba(245,199,84,0.35)]">sorted.</span>
            </h1>

            {/* APPROVED SUBHEADING */}
            <p className="text-xs sm:text-base md:text-lg lg:text-xl font-normal text-[#F8F6F2]/95 tracking-wide mt-2 sm:mt-3 mb-1 max-w-2xl leading-relaxed">
              Ghumi Ghumi organises student trips that are fun, affordable, and structured — so you can actually go, and your parents can actually say yes.
            </p>

            {/* EDITORIAL TRENDING DESTINATION ROTATOR */}
            <div className="mt-2 sm:mt-3 text-xs sm:text-base md:text-lg font-medium text-[#F8F6F2]/88 flex items-center justify-center gap-1.5 sm:gap-2 tracking-wide font-sans-inter">
              <span className="text-[#F8F6F2]/75">Currently Trending</span>
              <div className="relative inline-block overflow-hidden h-7 sm:h-8 px-1 min-w-[100px] sm:min-w-[120px] text-center">
                <span
                  key={destIndex}
                  className="inline-block font-serif-playfair italic font-normal text-[#F5C754] drop-shadow-[0_1px_8px_rgba(245,199,84,0.3)] text-base sm:text-lg md:text-xl transition-all duration-500 transform animate-in fade-in slide-in-from-bottom-3"
                >
                  [ {DESTINATIONS[destIndex]} ]
                </span>
              </div>
            </div>

            {/* CTA BUTTONS (PRIMARY + SECONDARY ROUTING TO /SAFETY) */}
            <div className="mt-5 sm:mt-7 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 w-full sm:w-auto px-4 sm:px-0">
              <Button
                data-testid="hero-explore-trips"
                onClick={() => nav("/trips")}
                className="w-full sm:w-auto rounded-full bg-[#C9A44B] hover:bg-[#B8933A] text-[#1E2F24] border border-[#D9BF7A] h-11 sm:h-12 px-7 sm:px-9 text-xs sm:text-sm md:text-base font-bold shadow-[0_8px_24px_rgba(201,164,75,0.18)] hover:shadow-[0_12px_28px_rgba(201,164,75,0.3)] transition-all duration-300 hover:-translate-y-1 hover:scale-[1.03] flex items-center justify-center gap-2 group cursor-pointer"
              >
                <span>See upcoming trips →</span>
              </Button>

              <Link
                to="/safety"
                data-testid="hero-safety-secondary-cta"
                className="w-full sm:w-auto rounded-full bg-white/12 hover:bg-white/20 text-white border border-white/35 h-11 sm:h-12 px-5 sm:px-6 text-xs sm:text-sm font-medium backdrop-blur-md shadow-lg transition-all duration-300 hover:-translate-y-0.5 flex items-center justify-center text-center leading-tight"
              >
                Travelling with girls in the group? Here's how we make it work.
              </Link>
            </div>

          </div>

          {/* SCROLL CUE AT BOTTOM CENTER */}
          <div
            onClick={() => window.scrollTo({ top: window.innerHeight * 0.85, behavior: "smooth" })}
            className="mt-6 sm:mt-8 z-20 flex flex-col items-center gap-0.5 text-[#F8F6F2]/70 hover:text-white transition-colors cursor-pointer group"
          >
            <span className="text-[9px] sm:text-[10px] uppercase tracking-widest font-sans-inter">Scroll to explore</span>
            <ChevronRight className="h-3.5 w-3.5 rotate-90 animate-bounce text-[#C8A977]" />
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="mx-auto max-w-6xl px-4 sm:px-6 py-12 sm:py-16 md:py-20 text-center">
        <h2 className="font-display text-2xl sm:text-3xl md:text-4xl tracking-tight text-foreground">How Ghumi Ghumi Works</h2>
        <div className="mt-10 sm:mt-16 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6 sm:gap-8 lg:gap-10">
          {[
            { icon: Search, title: "Choose Trip", desc: "Browse curated paths across the globe." },
            { icon: Users, title: "Join Community", desc: "Student verification and leader matching." },
            { icon: Compass, title: "Travel Together", desc: "Expert-led exploration with dedicated group support." },
            { icon: ShieldCheck, title: "Parents Stay Updated", desc: "Trip itinerary and leader contact via the Parent Portal." },
            { icon: BookOpen, title: "Return With Stories", desc: "Return with memories and a digital logbook." },
          ].map((s, i) => (
            <div key={i} className={`flex flex-col items-center text-center ${i === 4 ? "col-span-2 sm:col-span-1" : ""}`} data-testid={`how-step-${i}`}>
              <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-full border border-border flex items-center justify-center">
                <s.icon className="h-4 w-4 sm:h-5 sm:w-5 text-foreground/80" strokeWidth={1.5} />
              </div>
              <div className="mt-3 sm:mt-4 text-xs sm:text-sm font-semibold text-foreground">{s.title}</div>
              <div className="mt-1 text-[11px] sm:text-xs text-muted-foreground max-w-[140px] leading-relaxed">{s.desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* WHY CHOOSE GHUMI GHUMI - 4 CORE PILLARS */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-12 sm:py-16 border-t border-border/60">
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
          <span className="label-caps text-emerald-800 dark:text-emerald-400 font-semibold tracking-wider">Student-First Travel</span>
          <h2 className="mt-2 font-display text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-foreground">
            Why students (and their parents) choose Ghumi Ghumi
          </h2>
          <p className="mt-3 text-sm sm:text-base text-muted-foreground">
            Everything you need to travel independently — with the structure and safety your parents need to say yes.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="p-6 rounded-3xl bg-card border border-border space-y-3 shadow-2xs">
            <div className="h-10 w-10 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
              <Compass className="h-5 w-5" />
            </div>
            <h3 className="font-display text-lg font-bold text-foreground">Organised group travel</h3>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              You're not figuring out transport, stay, and food on your own. We handle the logistics so you just show up.
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-card border border-border space-y-3 shadow-2xs">
            <div className="h-10 w-10 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h3 className="font-display text-lg font-bold text-foreground">Certified trip leaders</h3>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Every trip has a verified trip leader responsible for the group. Someone's always got your back.
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-card border border-border space-y-3 shadow-2xs">
            <div className="h-10 w-10 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
              <Users className="h-5 w-5" />
            </div>
            <h3 className="font-display text-lg font-bold text-foreground">Parent Portal</h3>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Parents can access trip details, itinerary, and trip leader info. They stay informed. You stay independent.
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-card border border-border space-y-3 shadow-2xs">
            <div className="h-10 w-10 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
              <Star className="h-5 w-5" />
            </div>
            <h3 className="font-display text-lg font-bold text-foreground">Student pricing</h3>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Early bird rates, shared accommodation options, no hidden fees. Built for college budgets.
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4 text-xs sm:text-sm font-semibold">
          <Link to="/trips" className="text-emerald-800 dark:text-emerald-300 hover:underline inline-flex items-center gap-1">
            See upcoming trips <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <span className="text-muted-foreground">•</span>
          <Link to="/safety" className="text-emerald-800 dark:text-emerald-300 hover:underline inline-flex items-center gap-1">
            Travelling with girls in the group? Here's how we make it work <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* FEATURED EXPEDITION SPOTLIGHT PROMOTION SECTION */}
      {promoData?.active && promoData?.trip && (
        <section className="mx-auto max-w-6xl px-4 sm:px-6 py-6 sm:py-8" data-testid="homepage-featured-promo-section">
          <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-[hsl(150_25%_14%)] via-[hsl(150_25%_18%)] to-emerald-900 text-white border border-emerald-500/30 shadow-2xl p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center group">
            <div className="lg:col-span-7 space-y-4 z-10">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="bg-[#C8A977] text-black font-bold text-xs px-3 py-1 uppercase tracking-wider">
                  ⭐ Featured Expedition
                </Badge>
                {promoData.trip.destination && (
                  <Badge className="bg-white/10 text-white border border-white/20 text-xs px-3 py-1 font-medium">
                    📍 {promoData.trip.destination}
                  </Badge>
                )}
              </div>

              <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-white leading-tight">
                {promoData.trip.name}
              </h2>

              <p className="text-xs sm:text-sm text-white/80 leading-relaxed line-clamp-2 max-w-xl">
                {promoData.trip.description || "An exclusive student expedition. Reserve your seat early to lock in special pricing."}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link to={`/trips/${promoData.trip.slug || promoData.trip.id}`}>
                  <Button className="rounded-full bg-[#CE4C34] hover:bg-[#b03d27] text-white text-xs sm:text-sm px-8 h-12 font-bold shadow-md transition-all cursor-pointer">
                    Explore Featured Trip →
                  </Button>
                </Link>
                <div className="text-xs text-white/80 font-medium">
                  Starting from <span className="font-mono text-lg font-bold text-[#C8A977]">{inr(getCheapestPricingDetails(promoData.trip).effectivePrice)}</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 relative aspect-[16/10] sm:aspect-[4/3] rounded-2xl overflow-hidden border border-white/20 shadow-xl group-hover:scale-[1.02] transition-transform duration-500">
              <img
                src={promoData.trip.images?.[0] || STORY_1}
                alt={promoData.trip.name}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
            </div>
          </div>
        </section>
      )}

      {/* STORIES NOT DESTINATIONS */}
      <section id="stories" className="mx-auto max-w-6xl px-4 sm:px-6 py-12 sm:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 sm:mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl md:text-4xl tracking-tight text-foreground">Stories, not destinations.</h2>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">Browse our most sought-after experiences.</p>
          </div>
          <Link to="/trips" data-testid="stories-view-all" className="text-xs sm:text-sm font-medium text-foreground hover:text-primary transition-colors inline-flex items-center gap-1">
            View all stories <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2].map((n) => (
              <div key={n} className="bg-card border border-border/60 rounded-2xl sm:rounded-3xl p-5 animate-pulse space-y-4">
                <div className="aspect-[16/10] rounded-xl sm:rounded-2xl bg-muted" />
                <div className="h-6 w-3/4 bg-muted rounded-md" />
                <div className="h-4 w-full bg-muted rounded-md" />
                <div className="h-10 w-full bg-muted rounded-xl" />
              </div>
            ))}
          </div>
        ) : featured.length === 0 ? (
          <div className="bg-card border border-border/60 rounded-2xl sm:rounded-3xl p-10 text-center text-muted-foreground">
            <p className="text-sm font-medium">No active expeditions available right now.</p>
            <p className="text-xs text-muted-foreground/75 mt-1">Check back soon or contact us to inquire about upcoming trips.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {featured.map((t, i) => {
                const pricing = getCheapestPricingDetails(t);
                const todayStr = new Date().toISOString().slice(0, 10);
                const isCompleted = t.status === "completed" || (t.end_date && t.end_date.slice(0, 10) < todayStr);

                return (
                  <Link
                    key={t.id}
                    to={`/trips/${t.slug || t.id}`}
                    onMouseEnter={() => prefetchTripDetail(t.slug || t.id)}
                    data-testid={`story-card-${i}`}
                    className="group block card-lift bg-card border border-border/60 rounded-2xl sm:rounded-3xl p-5 hover:border-primary/40 transition-all duration-200 shadow-xs hover:-translate-y-1"
                  >
                    {/* 16:10 ASPECT RATIO IMAGE BANNER WITH 2 SUBTLE OVERLAYS */}
                    <div className="aspect-[16/10] rounded-xl sm:rounded-2xl overflow-hidden border border-border/40 relative bg-muted">
                      <img
                        src={t.images?.[0] || STORY_1}
                        alt={t.name}
                        loading="lazy"
                        className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />

                      {/* OVERLAY 1: COMPLETED / EARLY BIRD */}
                      {isCompleted ? (
                        <div className="absolute top-3.5 right-3.5 z-10 text-[10px] font-bold tracking-wider uppercase text-white bg-emerald-950/90 backdrop-blur-xs px-2.5 py-1 rounded-full border border-emerald-500/30 flex items-center gap-1 shadow-md">
                          <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                          <span>Completed</span>
                        </div>
                      ) : pricing.isEarlyBird && (
                        <div className="absolute top-3.5 left-3.5 z-10 text-[10px] font-medium tracking-wider uppercase text-white/90 bg-black/40 backdrop-blur-xs px-2.5 py-1 rounded-full border border-white/15">
                          Early Bird
                        </div>
                      )}

                    {/* OVERLAY 2: BOTTOM LEFT - DESTINATION */}
                    {t.destination && (
                      <div className="absolute bottom-3.5 left-3.5 z-10 text-xs font-semibold text-white tracking-wide flex items-center gap-1 drop-shadow-xs">
                        <MapPin className="h-3.5 w-3.5 text-emerald-300" />
                        <span>{t.destination}</span>
                      </div>
                    )}
                  </div>

                  {/* CARD DETAILS */}
                  <div className="mt-5 space-y-3">
                    <h3 className="font-display text-lg sm:text-xl font-bold text-foreground tracking-tight group-hover:text-primary transition-colors">
                      {t.name}
                    </h3>

                    {/* SHORT EDITORIAL DESCRIPTION (MAX 2 LINES) */}
                    <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2 leading-relaxed">
                      {t.description || `One unforgettable day in the hills. Cafés • Breakfast • Activities • Sunset`}
                    </p>

                    {/* PRICING & EARLY BIRD DETAILS */}
                    <div className="pt-3 border-t border-border/50 space-y-2">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="space-y-0.5">
                          <div className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">From</div>
                          <div className="flex items-baseline gap-2">
                            {pricing.isEarlyBird && pricing.basePrice > pricing.effectivePrice ? (
                              <>
                                <span className="text-xl sm:text-2xl font-extrabold text-foreground font-mono tracking-tight">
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
                              <span className="text-xl sm:text-2xl font-extrabold text-foreground font-mono tracking-tight">
                                {inr(pricing.effectivePrice)}
                              </span>
                            )}
                            <span className="text-xs text-muted-foreground">/ person</span>
                          </div>
                        </div>

                        <div className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[hsl(150_25%_18%)] group-hover:bg-[hsl(150_25%_24%)] text-white text-xs font-semibold transition-all shadow-xs group-hover:-translate-y-0.5">
                          Explore Journey <ArrowRight className="h-3.5 w-3.5 ml-0.5" />
                        </div>
                      </div>

                      {/* COUNTDOWN TYPOGRAPHY SENTENCE (NO CONTAINERS/GLOWS) */}
                      {pricing.isEarlyBird && t.offer_end && (
                        <EarlyBirdCountdown offerEnd={t.offer_end} variant="sentence" className="text-xs text-muted-foreground font-medium pt-1" />
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* STUDENT TRIPS FROM CHANDIGARH */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-14 border-t border-border/60">
        <div className="max-w-3xl">
          <h2 className="font-display text-2xl sm:text-3xl md:text-4xl tracking-tight text-foreground font-bold">
            Student trips from Chandigarh
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground mt-2 leading-relaxed">
            Weekend trips, day outs, overnight adventures — all organised, all student-priced, all sorted.
          </p>
        </div>

        {/* Destination links */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          <Link
            to="/trips/shimla-kufri-2d-1n"
            className="p-5 rounded-2xl bg-card border border-border hover:border-primary/50 transition-all shadow-2xs group flex flex-col justify-between"
          >
            <div>
              <div className="text-xs uppercase tracking-wider text-[#C8A977] font-semibold">Overnight Trip</div>
              <h3 className="text-base font-bold text-foreground mt-1 group-hover:text-primary transition-colors">
                Shimla + Kufri
              </h3>
              <p className="text-xs text-muted-foreground mt-1">2D/1N from ₹3,499</p>
            </div>
            <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-foreground group-hover:text-primary">
              View trip details <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </Link>

          <Link
            to="/trips/kasauli-day-out-16aug"
            className="p-5 rounded-2xl bg-card border border-border hover:border-primary/50 transition-all shadow-2xs group flex flex-col justify-between"
          >
            <div>
              <div className="text-xs uppercase tracking-wider text-[#C8A977] font-semibold">Day Out</div>
              <h3 className="text-base font-bold text-foreground mt-1 group-hover:text-primary transition-colors">
                Kasauli Day Out
              </h3>
              <p className="text-xs text-muted-foreground mt-1">1 Day from ₹1,899</p>
            </div>
            <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-foreground group-hover:text-primary">
              View trip details <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </Link>

          <div className="p-5 rounded-2xl bg-muted/40 border border-dashed border-border/80 flex flex-col justify-center items-center text-center">
            <span className="text-sm font-semibold text-muted-foreground">More destinations coming soon</span>
            <span className="text-xs text-muted-foreground/75 mt-1">Manali, Bir Billing, Kasol</span>
          </div>
        </div>

        {/* Blog links */}
        <div className="mt-8 pt-6 border-t border-border/50 space-y-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Student Guides & Advice</div>
          <ul className="space-y-2.5">
            <li>
              <Link
                to="/blog/college-trips-from-chandigarh"
                className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-foreground hover:text-primary transition-colors"
              >
                <ArrowRight className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>Planning a college trip from Chandigarh? Here's a full destination guide →</span>
              </Link>
            </li>
            <li>
              <Link
                to="/blog/safe-trips-for-female-students-india"
                className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-foreground hover:text-primary transition-colors"
              >
                <ArrowRight className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>Travelling with girls in the group? Here's what actually makes a student trip safer →</span>
              </Link>
            </li>
            <li>
              <Link
                to="/blog/how-to-convince-parents-for-college-trip"
                className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-foreground hover:text-primary transition-colors"
              >
                <ArrowRight className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>Parents saying no? Here's how to change that →</span>
              </Link>
            </li>
          </ul>
        </div>
      </section>

      {/* WHY STUDENTS (AND THEIR PARENTS) CHOOSE GHUMI GHUMI */}
      <section className="bg-muted py-12 sm:py-16 md:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center mb-10 sm:mb-14">
            <h2 className="font-display text-2xl sm:text-3xl md:text-4xl tracking-tight text-foreground">Why students (and their parents) choose Ghumi Ghumi</h2>
            <p className="text-xs sm:text-sm text-muted-foreground mt-2 max-w-md mx-auto">Structured group travel with independent freedom for students and reassurance for parents.</p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            <div className="rounded-2xl sm:rounded-3xl overflow-hidden aspect-[16/10] sm:aspect-[4/3] lg:aspect-auto lg:min-h-[440px] border border-border h-full">
              <img src={PARENT_IMG} alt="student traveler" className="h-full w-full object-cover" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
              {[
                { icon: Users, title: "Organised group travel", desc: "You're not figuring out transport, stay, and food on your own. We handle the logistics so you just show up." },
                { icon: ShieldCheck, title: "Certified trip leaders", desc: "Every trip has a verified trip leader responsible for the group. Someone's always got your back." },
                { icon: Compass, title: "Parent Portal", desc: "Parents can access trip details, itinerary, and trip leader info. They stay informed. You stay independent." },
                { icon: Star, title: "Student pricing", desc: "Early bird rates, shared accommodation options, no hidden fees. Built for college budgets." },
              ].map((f, i) => (
                <div key={i} className="rounded-2xl bg-card border border-border p-4 sm:p-5 flex flex-col justify-between h-full" data-testid={`parent-feature-${i}`}>
                  <div>
                    <div className="h-9 w-9 rounded-full border border-border flex items-center justify-center">
                      <f.icon className="h-4 w-4 text-foreground" strokeWidth={1.5} />
                    </div>
                    <div className="mt-3 font-semibold text-xs sm:text-sm text-foreground">{f.title}</div>
                  </div>
                  <p className="mt-2 text-[11px] sm:text-xs text-muted-foreground leading-relaxed">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* WHY PARENTS TRUST — DARK SECTION */}
      <section className="bg-[hsl(150_25%_15%)] text-white py-12 sm:py-16 md:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10 items-center">
          <div>
            <div className="label-caps text-white/60">SAFETY FIRST</div>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl md:text-4xl tracking-tight">Why Parents Trust Ghumi Ghumi</h2>
            <p className="mt-3 sm:mt-4 text-xs sm:text-sm text-white/70 max-w-md leading-relaxed">
              We've reimagined student travel from the ground up with structured group logistics and trip leader accountability. Parents can access trip details, verified itineraries, and leader profiles through the Parent Portal for complete peace of mind.
            </p>
            <div className="mt-6 sm:mt-8 space-y-3 sm:space-y-4">
              {[
                "24/7 Response Center access",
                "Verified medical support on call",
                "Secure end-to-end communication",
              ].map((t, i) => (
                <div key={i} className="flex items-center gap-3 text-xs sm:text-sm">
                  <Check className="h-4 w-4 text-[hsl(10_66%_58%)] shrink-0" />
                  <span>{t}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-2xl sm:rounded-3xl overflow-hidden aspect-[16/10] sm:aspect-[4/3] border border-white/10 shadow-2xl">
            <img src={DASH_MOCK} alt="parent dashboard mock" className="h-full w-full object-cover" />
          </div>
        </div>
      </section>

      {/* TESTIMONIALS & TRAVELLER STORIES */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-12 sm:py-16 md:py-20 space-y-6">
        <div className="text-center space-y-2">
          <SectionLabel>VERIFIED TRAVELLER STORIES</SectionLabel>
          <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-foreground">
            Stories From The Trail
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto">
            Authentic experiences shared by students who completed Ghumi Ghumi expeditions.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5 sm:gap-6">
          {(featuredReviews.length > 0 ? featuredReviews.slice(0, 3) : [
            { review: "Ghumi Ghumi didn't just show me new places; it gave me the space to find my own perspective. The community is unmatched.", user_name: "Aarav Sharma", trip_name: "Kasauli Expedition", rating: 5 },
            { review: "The Parent Portal gave us complete peace of mind. Knowing the verified itinerary, certified leader details, and having direct contact made saying yes easy.", user_name: "Dr. Meera Iyer", trip_name: "Parent Portal User", rating: 5 },
            { review: "The attention to detail in the itineraries is cinematic. It feels like traveling through a curated journal.", user_name: "Karan Johar", trip_name: "Manali Trek", rating: 5 },
          ]).map((t, i) => (
            <div key={i} className="rounded-2xl bg-card border border-border p-5 sm:p-6 shadow-xs flex flex-col justify-between" data-testid={`testimonial-${i}`}>
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex gap-0.5 text-[#C8A977]">
                    {[0, 1, 2, 3, 4].map(k => (
                      <Star key={k} className={`h-3.5 w-3.5 ${k < (t.rating || 5) ? "fill-[#C8A977]" : "text-muted-foreground/20"}`} />
                    ))}
                  </div>
                  <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 text-[10px]">
                    Verified Traveller
                  </Badge>
                </div>
                <p className="mt-3 sm:mt-4 text-xs sm:text-sm text-foreground leading-relaxed italic">"{t.review || t.quote}"</p>
              </div>
              <div className="mt-5 sm:mt-6 pt-3 border-t border-border/50">
                <div className="text-xs sm:text-sm font-bold text-foreground">{t.user_name || t.name}</div>
                <div className="text-[11px] sm:text-xs text-muted-foreground font-medium">{t.trip_name || t.role}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Blogs */}
      <section id="Blogs" className="mx-auto max-w-6xl px-4 sm:px-6 py-12 sm:py-16">
        <div className="text-center mb-8 sm:mb-10">
          <h2 className="font-display text-2xl sm:text-3xl md:text-4xl tracking-tight text-foreground">Blogs</h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-2">Hand-picked journeys designed for deep immersion and personal growth.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          {[
            { id: "kasauli", img: BLOG_1, title: "Kasauli Day Out from Chandigarh — What to Expect (Honest Student Take)", desc: "Planning a Kasauli day trip from Chandigarh? Here's what the place is actually like, what to do, and why it works perfectly as a college day out." },
            { id: "kerala", img: BLOG_2, title: "Backwaters & Biodiversity", desc: "Exploring the delicate ecosystem of Kerala's lush coast." },
            { id: "spiti", img: BLOG_3, title: "The High Altitudes of Spiti", desc: "A 12-day meditation on space and spirit in the middle land." },
          ].map((b, i) => (
            <article key={i} className="group" data-testid={`blog-${i}`}>
              <div className="aspect-[4/3] sm:aspect-[4/5] rounded-2xl sm:rounded-3xl overflow-hidden border border-border">
                <img src={b.img} alt={b.title} className="h-full w-full object-cover group-hover:scale-105" style={{ transition: "transform .6s ease" }} />
              </div>
              <h3 className="mt-3 sm:mt-4 font-display text-base sm:text-lg text-foreground tracking-tight">{b.title}</h3>
              <p className="mt-1 text-xs sm:text-sm text-muted-foreground">{b.desc}</p>
              <Link to={`/blog/${b.id}`} className="mt-2 inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                Read More <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </article>
          ))}
        </div>
      </section>

      {/* FREQUENTLY ASKED QUESTIONS */}
      <section className="mx-auto max-w-4xl px-4 sm:px-6 py-12 sm:py-16 border-t border-border/60">
        <div className="text-center mb-10">
          <span className="label-caps text-emerald-800 dark:text-emerald-400 font-semibold tracking-wider">Got Questions?</span>
          <h2 className="mt-2 font-display text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-foreground">
            Frequently asked questions
          </h2>
        </div>
        <div className="space-y-4">
          {HOMEPAGE_FAQS.map((faq, i) => (
            <div key={i} className="p-5 rounded-2xl bg-card border border-border space-y-2 shadow-2xs">
              <h3 className="font-display text-base sm:text-lg font-bold text-foreground">
                {faq.q}
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                {faq.a}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA STRIP */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 pb-12 sm:pb-16 md:pb-20">
        <div className="rounded-2xl sm:rounded-3xl bg-[hsl(150_25%_15%)] text-white py-10 sm:py-16 px-4 sm:px-6 text-center">
          <h2 className="font-display text-3xl sm:text-4xl md:text-5xl tracking-tight">Your next story starts here.</h2>
          <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row items-center justify-center gap-3 w-full sm:w-auto">
            <Button data-testid="cta-get-started" onClick={() => nav("/register")} className="w-full sm:w-auto rounded-full bg-white text-[hsl(150_25%_15%)] hover:bg-white/90 h-11 px-6 text-sm font-semibold">
              Get Started
            </Button>
            <button data-testid="cta-request-catalog" onClick={() => nav("/trips")} className="w-full sm:w-auto rounded-full border border-white/40 text-white px-6 h-11 text-sm font-medium hover:bg-white/10 transition-colors">
              Request a Catalog
            </button>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-border bg-muted">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 text-sm">
          <div>
            <div className="font-display text-xl font-bold text-foreground tracking-tight flex items-center gap-2">
              <Logo className="h-7 w-7" />
              Ghumi Ghumi
            </div>
            <p className="mt-3 text-xs text-muted-foreground max-w-xs">Travel curated for students, secured for parents. Redefining the journey.</p>
          </div>
          <div>
            <div className="label-caps text-muted-foreground text-xs font-semibold">EXPLORE</div>
            <div className="mt-3 space-y-2 text-xs sm:text-sm">
              <Link to="/trips" className="block text-foreground hover:text-primary transition-colors">Trips</Link>
              <a href="/#stories" onClick={(e) => { e.preventDefault(); document.getElementById("stories")?.scrollIntoView({ behavior: "smooth" }); }} className="block text-foreground hover:text-primary transition-colors">Stories</a>
              <a href="/#how" onClick={(e) => { e.preventDefault(); document.getElementById("how")?.scrollIntoView({ behavior: "smooth" }); }} className="block text-foreground hover:text-primary transition-colors">Destinations</a>
            </div>
          </div>
          <div>
            <div className="label-caps text-muted-foreground text-xs font-semibold">SUPPORT</div>
            <div className="mt-3 space-y-2 text-xs sm:text-sm">
              <a href="/#how" onClick={(e) => { e.preventDefault(); document.getElementById("how")?.scrollIntoView({ behavior: "smooth" }); }} className="block text-foreground hover:text-primary transition-colors">How It Works</a>
              <Link to="/contact" className="block text-foreground hover:text-primary transition-colors">Contact Us</Link>
              <Link to="/register" className="block text-foreground hover:text-primary transition-colors">Careers</Link>
            </div>
          </div>
          <div>
            <div className="label-caps text-muted-foreground text-xs font-semibold">LEGAL</div>
            <div className="mt-3 space-y-2 text-xs sm:text-sm">
              <Link to="/privacy-policy" className="block text-foreground hover:text-primary transition-colors">Privacy Policy</Link>
              <Link to="/terms-of-service" className="block text-foreground hover:text-primary transition-colors">Terms of Service</Link>
            </div>
          </div>
        </div>
        <div className="border-t border-border">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 py-4 text-xs text-muted-foreground">© 2026 Ghumi Ghumi. All rights reserved.</div>
        </div>
      </footer>

      {/* FEATURED TRIP HOMEPAGE PROMOTION MODAL & FLOATING WIDGET */}
      <FeaturedPromoModal promoData={promoData} />
    </div>
  );
}
