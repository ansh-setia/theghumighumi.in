import { Link } from "react-router-dom";
import { ShieldCheck, Users, Calendar, PhoneCall, CheckCircle2, ChevronRight, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import SEO from "@/components/SEO";

const SAFETY_FAQS = [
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

export default function Safety() {
  return (
    <div className="bg-background text-foreground min-h-screen">
      <SEO
        title="Safe Student Travel in India | How Ghumi Ghumi Works"
        description="Ghumi Ghumi organises structured student group trips with certified trip leaders, transparent itineraries, and an optional Parent Portal. Designed with student safety in mind."
        canonical="/safety"
        image="https://www.theghumighumi.in/og-safety.jpg"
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
            }
          },
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "mainEntity": SAFETY_FAQS.map(faq => ({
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
      <section className="py-16 sm:py-24 px-5 sm:px-8 max-w-4xl mx-auto text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs font-semibold tracking-wide uppercase">
          <ShieldCheck className="h-4 w-4" /> Safety & Transparency
        </div>

        <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-foreground leading-[1.15]">
          Safe student travel — <br className="hidden sm:block" />
          <span className="text-emerald-700 dark:text-emerald-400">here's how we make it work</span>
        </h1>

        <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
          <strong>Travelling as a student comes with real concerns — for you and for your parents. Ghumi Ghumi is built around addressing those concerns without taking away the experience.</strong>
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Button asChild className="rounded-full bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] text-white px-7 h-11">
            <Link to="/trips">See upcoming trips →</Link>
          </Button>
          <Button asChild variant="outline" className="rounded-full border-border hover:bg-muted px-7 h-11">
            <Link to="/parent-login">Access Parent Portal</Link>
          </Button>
        </div>
      </section>

      {/* WHAT EVERY GHUMI GHUMI TRIP INCLUDES */}
      <section className="py-14 bg-muted/40 border-y border-border">
        <div className="max-w-5xl mx-auto px-5 sm:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
              What every Ghumi Ghumi trip includes
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="p-6 rounded-3xl bg-card border border-border space-y-3 shadow-2xs">
              <div className="h-10 w-10 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h3 className="font-display text-lg font-bold text-foreground">Certified trip leader</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Every group travels with a verified trip leader who is responsible for the group throughout the journey.
              </p>
            </div>

            <div className="p-6 rounded-3xl bg-card border border-border space-y-3 shadow-2xs">
              <div className="h-10 w-10 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                <Calendar className="h-5 w-5" />
              </div>
              <h3 className="font-display text-lg font-bold text-foreground">Structured itinerary</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                You know where you're going, when, and what's happening. No last-minute chaos.
              </p>
            </div>

            <div className="p-6 rounded-3xl bg-card border border-border space-y-3 shadow-2xs">
              <div className="h-10 w-10 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                <Users className="h-5 w-5" />
              </div>
              <h3 className="font-display text-lg font-bold text-foreground">Organised group travel</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                You travel with other verified students, not strangers. The group is the safety net.
              </p>
            </div>

            <div className="p-6 rounded-3xl bg-card border border-border space-y-3 shadow-2xs">
              <div className="h-10 w-10 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                <PhoneCall className="h-5 w-5" />
              </div>
              <h3 className="font-display text-lg font-bold text-foreground">24/7 response access</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Emergency contact is always available during the trip.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* THE PARENT PORTAL */}
      <section className="py-16 max-w-5xl mx-auto px-5 sm:px-8">
        <div className="rounded-3xl bg-[hsl(150_25%_18%)] text-white p-8 sm:p-12 space-y-5 relative overflow-hidden shadow-xl">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#C8A977]">Parent Portal</span>
          <h2 className="font-display text-3xl sm:text-4xl font-bold leading-tight">
            The Parent Portal
          </h2>
          <p className="text-sm sm:text-base text-white/90 leading-relaxed max-w-2xl">
            The Parent Portal is an optional feature students can choose to share with their parents. Depending on the trip, parents can access trip details, the itinerary, and trip leader information.
          </p>
          <p className="text-sm sm:text-base text-white/90 leading-relaxed max-w-2xl">
            It's designed to give parents enough visibility to feel comfortable — without turning the trip into a surveillance exercise. Students get the freedom to travel. Parents get the reassurance they need to say yes.
          </p>
          <div className="pt-2">
            <Button asChild className="rounded-full bg-[#C8A977] hover:bg-[#b59868] text-black font-semibold px-6 text-sm">
              <Link to="/parent-login">Access Parent Portal →</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* FOR FEMALE STUDENTS */}
      <section className="py-12 max-w-5xl mx-auto px-5 sm:px-8">
        <div className="rounded-3xl bg-card border border-border p-8 sm:p-10 space-y-4 shadow-xs">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-pink-500/10 border border-pink-500/25 text-pink-700 dark:text-pink-300 text-xs font-semibold">
            Solo & Group Travel
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
            For female students
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-3xl">
            Many of our travellers are young women navigating parental concerns around overnight or out-of-city travel. Ghumi Ghumi's organised group model, certified trip leaders, and transparent itineraries are designed to make student travel more accessible — including for students who face additional restrictions at home.
          </p>
        </div>
      </section>

      {/* FREQUENTLY ASKED QUESTIONS */}
      <section className="py-16 max-w-4xl mx-auto px-5 sm:px-8">
        <div className="text-center mb-10">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
            Frequently asked questions
          </h2>
          <p className="text-sm text-muted-foreground mt-2">
            Clear answers about safety, supervision, and transparency.
          </p>
        </div>

        <div className="space-y-4">
          {SAFETY_FAQS.map((faq, i) => (
            <div key={i} className="p-6 rounded-3xl bg-card border border-border space-y-2 shadow-2xs">
              <h3 className="font-bold text-base sm:text-lg text-foreground flex items-start gap-2.5">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>{faq.q}</span>
              </h3>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed pl-7.5">
                {faq.a}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* YOU MIGHT ALSO FIND THIS HELPFUL */}
      <section className="py-12 max-w-4xl mx-auto px-5 sm:px-8 border-t border-border/60">
        <div className="space-y-4">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
            You might also find this helpful
          </h2>
          <ul className="space-y-3 pt-2">
            <li>
              <Link
                to="/blog/how-to-convince-parents-for-college-trip"
                className="inline-flex items-center gap-2 text-sm sm:text-base font-medium text-foreground hover:text-primary transition-colors"
              >
                <ArrowRight className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>How to convince your parents for a college trip →</span>
              </Link>
            </li>
            <li>
              <Link
                to="/blog/college-trips-from-chandigarh"
                className="inline-flex items-center gap-2 text-sm sm:text-base font-medium text-foreground hover:text-primary transition-colors"
              >
                <ArrowRight className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>Best college trips from Chandigarh — destinations and budgets →</span>
              </Link>
            </li>
            <li>
              <Link
                to="/blog/safe-trips-for-female-students-india"
                className="inline-flex items-center gap-2 text-sm sm:text-base font-medium text-foreground hover:text-primary transition-colors"
              >
                <ArrowRight className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>Safe trips for female students in India →</span>
              </Link>
            </li>
          </ul>
        </div>
      </section>

      {/* CTA STRIP */}
      <section className="pb-20 max-w-4xl mx-auto px-5 sm:px-8 text-center">
        <div className="p-8 sm:p-10 rounded-3xl bg-muted/60 border border-border space-y-4">
          <h3 className="font-display text-2xl font-bold text-foreground">Ready to plan your trip?</h3>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto">
            Check out upcoming verified getaways or talk to our student travel team.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Button asChild className="rounded-full bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] text-white px-7">
              <Link to="/trips">See Upcoming Trips <ArrowRight className="h-4 w-4 ml-1" /></Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
