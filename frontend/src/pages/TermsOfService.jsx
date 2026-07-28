import { useEffect } from "react";
import { Link } from "react-router-dom";
import { FileCheck, Compass, AlertCircle, Scale, ArrowLeft } from "lucide-react";

export default function TermsOfService() {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  return (
    <div className="bg-[#FAF7F2] dark:bg-[#121E16] text-foreground min-h-screen pb-20 font-sans-inter">
      
      {/* HEADER SECTION */}
      <section className="p-3 sm:p-5 md:p-6 lg:p-8 bg-[#FAF7F2] dark:bg-[#121E16]">
        <div className="max-w-5xl mx-auto rounded-[24px] md:rounded-[32px] bg-[#1E3A29] text-white py-12 md:py-16 px-6 sm:px-10 text-center relative overflow-hidden shadow-xl">
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md border border-white/20 rounded-full px-4 py-1.5 text-xs font-semibold text-[#F5C754] uppercase tracking-widest mb-4">
            <Scale className="h-4 w-4" /> Legal Framework
          </div>

          <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight font-display text-white">
            Terms of <span className="font-serif-playfair italic font-normal text-[#F5C754]">Service</span>
          </h1>

          <p className="text-xs sm:text-sm text-white/80 max-w-lg mx-auto mt-3 font-light leading-relaxed">
            Last Updated: July 2026. Guidelines and agreements governing Ghumi Ghumi trip bookings, student conduct, and parent reassurance services.
          </p>
        </div>
      </section>

      {/* CONTENT BODY */}
      <main className="max-w-4xl mx-auto px-6 py-8 space-y-10">
        
        <Link to="/" className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
        </Link>

        {/* ACCEPTANCE OF TERMS */}
        <div className="p-6 sm:p-8 rounded-3xl bg-card border border-border/80 shadow-xs space-y-4">
          <h2 className="text-xl sm:text-2xl font-semibold font-display text-foreground flex items-center gap-2">
            <FileCheck className="h-5 w-5 text-[#1E3A29] dark:text-[#F5C754]" />
            1. Acceptance of Terms
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            By accessing or using the Ghumi Ghumi platform, enrolling in an expedition, or using our parent portal services, you agree to comply with and be bound by these Terms of Service. If you are under 18 years of age, your parent or legal guardian must review and approve your registration.
          </p>
        </div>

        {/* BOOKING & PAYMENT POLICY */}
        <div className="p-6 sm:p-8 rounded-3xl bg-card border border-border/80 shadow-xs space-y-4">
          <h2 className="text-xl sm:text-2xl font-semibold font-display text-foreground flex items-center gap-2">
            <Compass className="h-5 w-5 text-[#1E3A29] dark:text-[#F5C754]" />
            2. Direct Booking & Contact Follow-Up
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Ghumi Ghumi offers direct, instant trip reservations. Upon enrolling for an itinerary:
          </p>
          <ul className="list-disc list-inside space-y-2 text-sm text-muted-foreground leading-relaxed">
            <li>Your booking request is logged as <strong>Pending Contact</strong>.</li>
            <li>Our dedicated travel coordinator will contact you via WhatsApp (+91 9149151900) or phone to verify student documentation and finalize departure details.</li>
            <li>No payment details are required prior to direct verification and onboarding.</li>
          </ul>
        </div>

        {/* STUDENT CONDUCT & SAFETY PROTOCOLS */}
        <div className="p-6 sm:p-8 rounded-3xl bg-card border border-border/80 shadow-xs space-y-4">
          <h2 className="text-xl sm:text-2xl font-semibold font-display text-foreground flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-[#1E3A29] dark:text-[#F5C754]" />
            3. Student Conduct & Wilderness Guidelines
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Ghumi Ghumi experiences are built on mutual respect, environmental stewardship, and community safety. Travelers must adhere to certified trek leader instructions, wilderness leave-no-trace principles, and local community customs at all times.
          </p>
        </div>

        {/* CANCELLATIONS & MODIFICATIONS */}
        <div className="p-6 sm:p-8 rounded-3xl bg-card border border-border/80 shadow-xs space-y-4">
          <h2 className="text-xl sm:text-2xl font-semibold font-display text-foreground">
            4. Trip Modifications & Force Majeure
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            In high-altitude or remote regions (such as Spiti, Kasauli, or Meghalaya), itineraries may be adjusted due to extreme weather, road blockages, or safety advisories. Safety is our non-negotiable priority; certified trek leaders hold absolute authority to re-route or alter schedules to preserve traveler safety.
          </p>
        </div>

        {/* CONTACT LEGAL */}
        <div className="p-6 sm:p-8 rounded-3xl bg-[#EFECE6] dark:bg-[#1A2A20] border border-border/60 space-y-2">
          <h3 className="text-lg font-semibold font-serif text-[#1E3A29] dark:text-[#F8F6F2]">
            Legal Questions & Inquiries
          </h3>
          <p className="text-xs text-[#2E2A27]/80 dark:text-[#F8F6F2]/80 leading-relaxed">
            For questions regarding our Terms of Service or legal notices, reach out to:
          </p>
          <a href="mailto:ghumighumisite@gmail.com" className="inline-block text-sm font-bold text-[#1E3A29] dark:text-[#F5C754] hover:underline pt-1">
            ghumighumisite@gmail.com
          </a>
        </div>

      </main>
    </div>
  );
}
