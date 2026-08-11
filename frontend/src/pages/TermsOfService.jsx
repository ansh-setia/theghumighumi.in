import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Scale, ArrowLeft } from "lucide-react";
import { TermsAndConditionsContent } from "@/components/TermsAndConditionsContent";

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
            Official guidelines, policies, and disclaimer governing Ghumi Ghumi trip registrations and student safety.
          </p>
        </div>
      </section>

      {/* CONTENT BODY */}
      <main className="max-w-4xl mx-auto px-6 py-8 space-y-8">
        
        <Link to="/" className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
        </Link>

        <div className="p-6 sm:p-8 rounded-3xl bg-card border border-border/80 shadow-xs">
          <TermsAndConditionsContent />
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
