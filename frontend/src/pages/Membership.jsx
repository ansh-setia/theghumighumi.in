import { Link, useNavigate } from "react-router-dom";
import { Mountain, ShieldCheck, Compass, Sparkles, Award, ArrowRight, CheckCircle2, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Membership() {
  const navigate = useNavigate();

  const benefits = [
    {
      icon: Compass,
      title: "Early Bird Trek Access",
      desc: "Reserve your slot on limited-capacity student expeditions 24 hours before public launch.",
      tag: "Priority Booking"
    },
    {
      icon: ShieldCheck,
      title: "Parent Safety Portal & SOS Contact",
      desc: "Trip updates, verified trek leader logs, and direct emergency safety reporting.",
      tag: "Safety & Support"
    },
    {
      icon: Sparkles,
      title: "Member-Only Discounts",
      desc: "Special rates on high-altitude treks, rental gear, and accredited safety workshops.",
      tag: "Exclusive Rates"
    },
    {
      icon: Award,
      title: "Expedition Passport & Certification",
      desc: "Digital achievements, verified trek logs, and official student expedition certificates.",
      tag: "Certificates"
    }
  ];

  return (
    <div className="page-bg min-h-screen pb-16 sm:pb-24">
      {/* HERO BANNER SECTION - FULLY RESPONSIVE */}
      <section className="relative overflow-hidden bg-[#1E3A29] text-white py-12 sm:py-16 md:py-24 px-4 sm:px-6 md:px-8">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#FAF7F2_1px,transparent_1px)] [background-size:16px_16px]" />
        <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-emerald-500/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-amber-500/15 blur-3xl pointer-events-none" />

        <div className="relative mx-auto max-w-4xl text-center space-y-4 sm:space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/12 text-white text-xs font-semibold uppercase tracking-widest border border-white/20 shadow-xs">
            <Zap className="h-3.5 w-3.5 text-amber-300 fill-amber-300" />
            Limited-Time Membership Pass
          </div>

          <h1 className="text-2xl xs:text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-[#F8F6F2] leading-tight font-display">
            Elevate Your Student Expedition Experience
          </h1>

          <p className="text-xs sm:text-base md:text-lg text-[#F8F6F2]/85 max-w-2xl mx-auto font-light leading-relaxed px-2">
            Claim your free Ghumi Ghumi Membership today to unlock exclusive trek slots, Parent Portal access, gear discounts, and certified mountain safety.
          </p>

          <div className="pt-2 sm:pt-4 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 w-full max-w-md mx-auto sm:max-w-none">
            <Button
              onClick={() => navigate("/register")}
              size="lg"
              className="w-full sm:w-auto rounded-full bg-[#E57A44] hover:bg-[#D46933] text-white font-semibold px-8 h-12 text-sm sm:text-base transition-all shadow-lg hover:shadow-xl hover:scale-[1.02] flex items-center justify-center gap-2"
            >
              Claim Free Membership <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
            <Link
              to="/trips"
              className="w-full sm:w-auto text-[#F8F6F2]/80 hover:text-white text-xs sm:text-sm font-medium transition-colors py-2 text-center"
            >
              Explore Upcoming Trips →
            </Link>
          </div>
        </div>
      </section>

      {/* BENEFITS GRID - MULTI-DEVICE GRID */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-16">
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-14 space-y-2">
          <span className="text-xs uppercase font-bold tracking-widest text-primary/80 bg-primary/10 px-3 py-1 rounded-full">
            Membership Perks
          </span>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-foreground font-display pt-1">
            Why Join Ghumi Ghumi Membership?
          </h2>
          <p className="text-muted-foreground text-xs sm:text-base leading-relaxed">
            Designed specifically for student travelers, parent peace of mind, and expedition enthusiasts.
          </p>
        </div>

        <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {benefits.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                className="surface-card p-5 sm:p-6 rounded-2xl border border-border/80 hover:border-primary/40 transition-all duration-300 hover:-translate-y-1 shadow-xs hover:shadow-md flex flex-col justify-between group bg-card"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-[#1E3A29]/10 text-[#1E3A29] dark:bg-white/10 dark:text-amber-300 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                      <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
                    </div>
                    <span className="text-[10px] font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                      {item.tag}
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-foreground mb-1.5 group-hover:text-primary transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* INSTANT ACTIVATION BANNER */}
        <div className="mt-10 sm:mt-16 bg-[#1E3A29]/5 dark:bg-white/5 rounded-2xl sm:rounded-3xl p-6 sm:p-10 md:p-12 border border-[#1E3A29]/15 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 sm:gap-8">
          <div className="space-y-3 max-w-xl">
            <span className="text-[10px] sm:text-xs uppercase font-bold tracking-wider text-[#1E3A29] dark:text-amber-300 bg-[#1E3A29]/10 dark:bg-amber-300/10 px-2.5 py-1 rounded-full inline-block">
              Instant Activation
            </span>
            <h3 className="text-xl sm:text-2xl md:text-3xl font-bold text-foreground font-display">
              Ready to start your journey?
            </h3>
            <p className="text-muted-foreground text-xs sm:text-sm leading-relaxed">
              Sign up in under 60 seconds to activate your complimentary member perks immediately. No hidden charges or renewal fees.
            </p>
            <div className="flex flex-wrap gap-3 sm:gap-4 text-xs font-semibold text-foreground pt-1">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" /> 100% Free Signup
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" /> Instant Access
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" /> Student Friendly
              </span>
            </div>
          </div>

          <Button
            onClick={() => navigate("/register")}
            size="lg"
            className="w-full md:w-auto rounded-full bg-[#1E3A29] hover:bg-[#163021] text-white px-8 h-12 text-sm sm:text-base font-semibold shadow-md transition-all hover:scale-[1.02] flex items-center justify-center gap-2"
          >
            Register Today →
          </Button>
        </div>
      </section>
    </div>
  );
}
