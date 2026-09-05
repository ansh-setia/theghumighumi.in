import { Link } from "react-router-dom";
import { ShieldCheck, Lock, Users, Radio, PhoneCall, HeartHandshake, MapPin, Eye, ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import SEO from "@/components/SEO";

const SAFETY_FAQS = [
  {
    q: "How does Ghumi Ghumi ensure the safety of female student travellers?",
    a: "Every expedition includes vetted accommodations with secure room locks, verified trek leaders trained in emergency protocols, zero-tolerance harassment policies, and gender-segregated dorm options. Female marshals or co-leads accompany group trips."
  },
  {
    q: "What is the Parent Portal and how does it work?",
    a: "The Parent Portal gives parents direct, real-time insight into the trip without intruding on the student's independence. Parents log in with their secure trip code to view verified GPS milestone check-ins, accommodation contacts, daily schedules, and direct phone contact for the trip leaders."
  },
  {
    q: "How does the 24/7 Response Center handle emergencies?",
    a: "Our central operations desk actively tracks every live expedition from departure to return. In case of weather disruptions, road closures, or medical needs, our team coordinates directly with local medical centers, transport backups, and parents within minutes."
  },
  {
    q: "Are trek leaders certified in first aid?",
    a: "Yes. All Ghumi Ghumi trek leaders are certified in Wilderness First Aid, CPR, and mountain navigation. Every vehicle and trek kit carries extensive medical supplies including oxygen monitors and altitude medicine."
  }
];

export default function Safety() {
  return (
    <div className="bg-background text-foreground min-h-screen">
      <SEO
        title="Student Travel Safety & Parent Portal"
        description="Learn how Ghumi Ghumi ensures 100% student safety across India with 24/7 emergency response, female-friendly security, certified trek leaders, and real-time Parent GPS portal."
        canonical="/safety"
        image="https://theghumighumi.in/og-safety.jpg"
        schema={{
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
        }}
      />

      {/* HERO SECTION */}
      <section className="py-16 sm:py-24 px-4 sm:px-6 max-w-5xl mx-auto text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs font-semibold tracking-wide uppercase">
          <ShieldCheck className="h-4 w-4" /> Safety, Trust & Reassurance
        </div>
        <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-foreground leading-tight">
          Where Student Freedom Finds <span className="text-emerald-700 dark:text-emerald-400">Total Reassurance</span>.
        </h1>
        <p className="text-base sm:text-lg text-muted-foreground max-w-3xl mx-auto leading-relaxed">
          We built Ghumi Ghumi so university students can explore India fearlessly while parents enjoy complete peace of mind. Every journey is engineered with medical backups, verified leaders, and real-time connectivity.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Button asChild className="rounded-full bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] text-white px-7">
            <Link to="/parent-login">Access Parent Portal →</Link>
          </Button>
          <Button asChild variant="outline" className="rounded-full border-border hover:bg-muted px-7">
            <a href="https://wa.me/919149151900" target="_blank" rel="noopener noreferrer">
              Chat on WhatsApp Support
            </a>
          </Button>
        </div>
      </section>

      {/* 4 PILLARS OF SAFETY */}
      <section className="py-12 bg-muted/40 border-y border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-foreground">Our 4 Pillars of Student Safety</h2>
            <p className="text-sm text-muted-foreground mt-2">Comprehensive protection standards implemented across every journey.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Pillar 1 */}
            <div className="p-6 rounded-2xl bg-card border border-border space-y-3 shadow-xs">
              <div className="h-10 w-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                <Users className="h-5 w-5" />
              </div>
              <h3 className="font-display text-lg font-bold text-foreground">Female Traveller Safety & Vetted Peers</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Over 45% of our travellers are young women. We enforce strict anti-harassment codes, vetted female-friendly stays, gender-separated rooms, and verified college ID checks for every participant.
              </p>
            </div>

            {/* Pillar 2 */}
            <div className="p-6 rounded-2xl bg-card border border-border space-y-3 shadow-xs">
              <div className="h-10 w-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                <Radio className="h-5 w-5" />
              </div>
              <h3 className="font-display text-lg font-bold text-foreground">24/7 Operations Desk & Emergency Response</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Our operations team tracks every vehicle and trail milestone. We have on-call medical response partners and reserve transport ready in Shimla, Manali, Rishikesh, and Delhi.
              </p>
            </div>

            {/* Pillar 3 */}
            <div className="p-6 rounded-2xl bg-card border border-border space-y-3 shadow-xs">
              <div className="h-10 w-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                <Eye className="h-5 w-5" />
              </div>
              <h3 className="font-display text-lg font-bold text-foreground">The Dedicated Parent Portal</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Parents don't have to call nervously every hour. With one secure code, parents see live journey milestones, hotel contact numbers, trip leader phone numbers, and daily photo check-ins.
              </p>
            </div>

            {/* Pillar 4 */}
            <div className="p-6 rounded-2xl bg-card border border-border space-y-3 shadow-xs">
              <div className="h-10 w-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h3 className="font-display text-lg font-bold text-foreground">Certified Mountain Leaders & First Aid</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Trek captains carry Wilderness First Aid kits, pulse oximeters, and emergency medication. No student is left behind on any trail; sweeps and leads accompany every segment.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* PARENT PORTAL SPOTLIGHT */}
      <section className="py-16 max-w-5xl mx-auto px-4 sm:px-6">
        <div className="rounded-3xl bg-[hsl(150_25%_18%)] text-white p-8 sm:p-12 space-y-6 relative overflow-hidden">
          <div className="max-w-2xl space-y-4">
            <span className="text-xs font-semibold uppercase tracking-widest text-[#C8A977]">Parent Portal System</span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold leading-tight">
              A Direct Window For Families, Without Spoiling The Adventure.
            </h2>
            <p className="text-sm sm:text-base text-white/80 leading-relaxed">
              When a student enrols in a trip, the family receives a private Parent Access Code. Through the portal, parents can verify hotel credentials, view the live trek status, and contact the trek captain directly at any time.
            </p>
            <div className="pt-2">
              <Button asChild className="rounded-full bg-[#C8A977] hover:bg-[#b59868] text-black font-semibold px-6 text-sm">
                <Link to="/parent-login">Log In To Parent Portal →</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* FREQUENTLY ASKED QUESTIONS */}
      <section className="py-16 max-w-4xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-10">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-foreground">Parent & Safety Questions Answered</h2>
          <p className="text-sm text-muted-foreground mt-2">Transparent policies for peace of mind.</p>
        </div>

        <div className="space-y-4">
          {SAFETY_FAQS.map((faq, i) => (
            <div key={i} className="p-5 rounded-2xl bg-card border border-border space-y-2 shadow-2xs">
              <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                {faq.q}
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed pl-6">
                {faq.a}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
