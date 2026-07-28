import { Link, useNavigate } from "react-router-dom";
import { Mountain, ShieldCheck, Compass, Sparkles, Award, ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Membership() {
  const navigate = useNavigate();

  const benefits = [
    {
      icon: Compass,
      title: "Early Bird Trek Access",
      desc: "Reserve your slot on limited-capacity student expeditions 24 hours before public launch."
    },
    {
      icon: ShieldCheck,
      title: "Parent Safety Portal & Live SOS",
      desc: "Real-time updates, verified trek leader logs, and direct emergency safety reporting."
    },
    {
      icon: Sparkles,
      title: "Member-Only Discounts",
      desc: "Special rates on high-altitude treks, rental gear, and accredited safety workshops."
    },
    {
      icon: Award,
      title: "Expedition Passport & Certification",
      desc: "Digital achievements, verified trek logs, and official student expedition certificates."
    }
  ];

  return (
    <div className="page-bg min-h-screen pb-20">
      {/* Hero Banner Section */}
      <section className="relative overflow-hidden bg-[#1E3A29] text-white py-20 px-6">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#FAF7F2_1px,transparent_1px)] [background-size:16px_16px]" />
        <div className="relative mx-auto max-w-4xl text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 text-white/90 text-xs font-semibold uppercase tracking-widest border border-white/15">

            Limited-Time Membership Pass
          </div>

          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-[#F8F6F2]">
            Elevate Your Student Expedition Experience
          </h1>

          <p className="text-lg md:text-xl text-[#F8F6F2]/80 max-w-2xl mx-auto font-light leading-relaxed">
            Claim your free Ghumi Ghumi Membership today to unlock exclusive trek slots, parent live-tracking, gear discounts, and certified mountain safety.
          </p>

          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button
              onClick={() => navigate("/register")}
              size="lg"
              className="rounded-full bg-[#E57A44] hover:bg-[#D46933] text-white font-semibold px-8 h-12 text-base transition-all shadow-lg hover:shadow-xl"
            >
              Claim Free Membership <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
            <Link
              to="/trips"
              className="text-[#F8F6F2]/80 hover:text-white text-sm font-medium transition-colors"
            >
              Explore Upcoming Trips →
            </Link>
          </div>
        </div>
      </section>

      {/* Benefits Grid */}
      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <h2 className="text-3xl font-bold tracking-tight text-foreground">
            Why Join Ghumi Ghumi Membership?
          </h2>
          <p className="text-muted-foreground mt-3 text-base">
            Designed specifically for student travelers, parent peace of mind, and expedition enthusiasts.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {benefits.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                className="surface-card p-6 rounded-2xl border border-border/80 hover:border-primary/40 transition-all duration-300 hover:-translate-y-1 shadow-sm hover:shadow-md flex flex-col items-start"
              >
                <div className="w-12 h-12 rounded-xl bg-[#1E3A29]/10 text-[#1E3A29] dark:bg-white/10 dark:text-amber-300 flex items-center justify-center mb-5">
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">
                  {item.title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>

        {/* Feature Comparison Box */}
        <div className="mt-16 bg-[#1E3A29]/5 dark:bg-white/5 rounded-3xl p-8 md:p-12 border border-[#1E3A29]/15 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="space-y-4 max-w-xl">
            <span className="text-xs uppercase font-bold tracking-wider text-[#1E3A29] dark:text-amber-300">
              Instant Activation
            </span>
            <h3 className="text-2xl md:text-3xl font-bold text-foreground">
              Ready to start your journey?
            </h3>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Sign up in under 60 seconds to activate your complimentary member perks immediately. No hidden charges or renewal fees.
            </p>
            <div className="flex flex-wrap gap-4 text-xs font-semibold text-foreground pt-2">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> 100% Free Signup
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Instant Access
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Student Friendly
              </span>
            </div>
          </div>

          <Button
            onClick={() => navigate("/register")}
            size="lg"
            className="rounded-full bg-[#1E3A29] hover:bg-[#163021] text-white px-8 h-12 text-base font-semibold shadow-md whitespace-nowrap"
          >
            Register Today →
          </Button>
        </div>
      </section>
    </div>
  );
}
