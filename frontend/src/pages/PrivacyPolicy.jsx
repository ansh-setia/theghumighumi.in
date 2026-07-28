import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ShieldCheck, Lock, Eye, FileText, ArrowLeft } from "lucide-react";

export default function PrivacyPolicy() {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  return (
    <div className="bg-[#FAF7F2] dark:bg-[#121E16] text-foreground min-h-screen pb-20 font-sans-inter">
      
      {/* HEADER SECTION */}
      <section className="p-3 sm:p-5 md:p-6 lg:p-8 bg-[#FAF7F2] dark:bg-[#121E16]">
        <div className="max-w-5xl mx-auto rounded-[24px] md:rounded-[32px] bg-[#1E3A29] text-white py-12 md:py-16 px-6 sm:px-10 text-center relative overflow-hidden shadow-xl">
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md border border-white/20 rounded-full px-4 py-1.5 text-xs font-semibold text-[#F5C754] uppercase tracking-widest mb-4">
            <ShieldCheck className="h-4 w-4" /> Data Protection & Trust
          </div>

          <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight font-display text-white">
            Privacy <span className="font-serif-playfair italic font-normal text-[#F5C754]">Policy</span>
          </h1>

          <p className="text-xs sm:text-sm text-white/80 max-w-lg mx-auto mt-3 font-light leading-relaxed">
            Last Updated: July 2026. Learn how Ghumi Ghumi protects student data, parent portal metrics, and personal information.
          </p>
        </div>
      </section>

      {/* CONTENT BODY */}
      <main className="max-w-4xl mx-auto px-6 py-8 space-y-10">
        
        <Link to="/" className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
        </Link>

        {/* INTRODUCTION */}
        <div className="p-6 sm:p-8 rounded-3xl bg-card border border-border/80 shadow-xs space-y-4">
          <h2 className="text-xl sm:text-2xl font-semibold font-display text-foreground flex items-center gap-2">
            <Lock className="h-5 w-5 text-[#1E3A29] dark:text-[#F5C754]" />
            1. Our Commitment to Privacy
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Ghumi Ghumi ("we," "our," or "us") is dedicated to safeguarding the privacy of our student travelers, parents, and community members. This Privacy Policy details how we collect, use, store, and protect your information across our website, mobile application, parent portal, and trip operations.
          </p>
        </div>

        {/* INFORMATION WE COLLECT */}
        <div className="p-6 sm:p-8 rounded-3xl bg-card border border-border/80 shadow-xs space-y-4">
          <h2 className="text-xl sm:text-2xl font-semibold font-display text-foreground flex items-center gap-2">
            <Eye className="h-5 w-5 text-[#1E3A29] dark:text-[#F5C754]" />
            2. Information We Collect
          </h2>

          <div className="space-y-3 text-sm text-muted-foreground">
            <div>
              <strong className="text-foreground font-semibold">A. Student Personal Data:</strong> Full name, institutional email address, phone number, emergency contacts, medical/dietary requirements, and student ID verification.
            </div>
            <div>
              <strong className="text-foreground font-semibold">B. Parent & Guardian Data:</strong> Parent name, verified phone number, email address, and relationship for parent portal access.
            </div>
            <div>
              <strong className="text-foreground font-semibold">C. Live Trip & Location Metrics:</strong> Real-time GPS coordinates, altitude checkpoints, and group photo updates collected exclusively during active expeditions for parent safety broadcasts.
            </div>
          </div>
        </div>

        {/* HOW WE USE YOUR DATA */}
        <div className="p-6 sm:p-8 rounded-3xl bg-card border border-border/80 shadow-xs space-y-4">
          <h2 className="text-xl sm:text-2xl font-semibold font-display text-foreground flex items-center gap-2">
            <FileText className="h-5 w-5 text-[#1E3A29] dark:text-[#F5C754]" />
            3. How We Use Your Information
          </h2>

          <ul className="list-disc list-inside space-y-2 text-sm text-muted-foreground leading-relaxed">
            <li>Facilitating trip bookings, itinerary updates, and student group matching.</li>
            <li>Providing real-time trip safety broadcasts and live location updates to verified parents.</li>
            <li>Ensuring wilderness medical readiness and emergency response coordination.</li>
            <li>Sending essential booking confirmations, safety briefs, and post-trip memories.</li>
          </ul>
        </div>

        {/* DATA SECURITY & SHARING */}
        <div className="p-6 sm:p-8 rounded-3xl bg-card border border-border/80 shadow-xs space-y-4">
          <h2 className="text-xl sm:text-2xl font-semibold font-display text-foreground">
            4. Data Protection & Non-Disclosure
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            We employ bank-grade encryption and strict access controls to protect your data. Ghumi Ghumi <strong>never sells, rents, or monetizes personal student or parent data</strong> to third-party advertisers. Information is only shared with verified wilderness medical partners or certified trip leaders strictly for safety and operational necessity during an active trek.
          </p>
        </div>

        {/* CONTACT FOR PRIVACY */}
        <div className="p-6 sm:p-8 rounded-3xl bg-[#EFECE6] dark:bg-[#1A2A20] border border-border/60 space-y-2">
          <h3 className="text-lg font-semibold font-serif text-[#1E3A29] dark:text-[#F8F6F2]">
            Questions About Your Data?
          </h3>
          <p className="text-xs text-[#2E2A27]/80 dark:text-[#F8F6F2]/80 leading-relaxed">
            For data correction, deletion requests, or privacy inquiries, contact our Data Protection Officer at:
          </p>
          <a href="mailto:ghumighumisite@gmail.com" className="inline-block text-sm font-bold text-[#1E3A29] dark:text-[#F5C754] hover:underline pt-1">
            ghumighumisite@gmail.com
          </a>
        </div>

      </main>
    </div>
  );
}
