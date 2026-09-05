import { useState } from "react";
import { Link } from "react-router-dom";
import { Mail, ShieldCheck, Users, MessageCircle, Phone, Instagram, Check, Copy } from "lucide-react";
import { toast } from "sonner";

const CONTACT_HERO = "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=2400&q=90";

export default function Contact() {
  const [copiedEmail, setCopiedEmail] = useState(false);

  const copyEmail = () => {
    navigator.clipboard.writeText("ghumighumisite@gmail.com");
    setCopiedEmail(true);
    toast.success("Email copied to clipboard!");
    setTimeout(() => setCopiedEmail(false), 2500);
  };

  return (
    <div className="bg-[#FAF7F2] dark:bg-[#121E16] text-foreground min-h-screen pb-20 font-sans-inter">

      {/* HERO SECTION (MATCHING HOME.JSX HERO STRUCTURE & RADIUS) */}
      <section className="p-3 sm:p-5 md:p-6 lg:p-8 bg-[#FAF7F2] dark:bg-[#121E16]">
        <div className="min-h-[42vh] md:min-h-[48vh] max-w-7xl mx-auto rounded-[28px] md:rounded-[32px] overflow-hidden relative border border-white/20 shadow-2xl flex flex-col items-center justify-center py-12 md:py-16 px-4 sm:px-8 text-center group">
          
          {/* Full-width Immersive Background Image */}
          <img
            src={CONTACT_HERO}
            alt="Mountains"
            className="object-cover w-full h-full absolute inset-0 transition-transform duration-1000 ease-out group-hover:scale-105"
          />
          
          {/* Layered Gradient Overlay (Matching Home.jsx) */}
          <div className="absolute inset-0 bg-gradient-to-b from-[#1E3A29]/85 via-[#1E3A29]/45 to-[#1E3A29]/90 backdrop-brightness-95 pointer-events-none" />

          {/* FLOATING GLASS BADGE */}
          <div className="relative z-10 inline-flex items-center gap-2 bg-white/15 backdrop-blur-md border border-white/25 rounded-[14px] shadow-lg px-4 py-2 text-xs md:text-sm font-medium text-[#F8F6F2] mb-4 hover:bg-white/20 transition-all cursor-default">
            <span className="text-[#F5C754]">✨</span>
            <span>Always Here For Students & Parents</span>
          </div>

          {/* HEADLINE WITH MATCHING PLAYFAIR DISPLAY + GOLD ACCENT */}
          <h1 className="relative z-10 text-[38px] sm:text-5xl md:text-6xl lg:text-[68px] leading-[1.12] md:leading-[1.14] tracking-tight font-semibold text-[#F8F6F2] max-w-3xl text-center">
            We are here to <br className="hidden sm:block" />
            <span className="font-serif-playfair italic font-normal text-[#F5C754] drop-shadow-[0_2px_12px_rgba(245,199,84,0.35)]">
              Help.
            </span>
          </h1>

          {/* TAGLINE */}
          <p className="relative z-10 text-base sm:text-lg md:text-xl font-serif-playfair italic font-normal text-[#F8F6F2]/95 tracking-wide mt-3 max-w-xl">
            Questions about trips, safety, or bookings? Connect with us directly.
          </p>

        </div>
      </section>

      {/* 3-COLUMN CONTACT CARDS MATCHING REFERENCE SCREENSHOT */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 md:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* CARD 1: GENERAL INQUIRIES */}
          <div className="rounded-[24px] bg-[#EFECE6] dark:bg-[#1A2A20] p-8 md:p-10 border border-border/40 shadow-xs flex flex-col justify-between transition-all hover:-translate-y-1">
            <div>
              {/* Soft Mint Circular Icon */}
              <div className="h-10 w-10 rounded-full bg-[#D4EBE0] dark:bg-emerald-900/50 flex items-center justify-center text-[#1E3A29] dark:text-[#F5C754] mb-6">
                <Mail className="h-5 w-5" />
              </div>

              {/* Title */}
              <h2 className="font-serif text-2xl font-semibold text-[#1E3A29] dark:text-[#F8F6F2]">
                General Inquiries
              </h2>

              {/* Description */}
              <p className="text-sm text-[#2E2A27]/75 dark:text-[#F8F6F2]/75 leading-relaxed mt-3 mb-8">
                Questions about our trips, booking process, or student community?
              </p>
            </div>

            {/* Contact Details Footer */}
            <div className="space-y-1.5 pt-4 border-t border-[#1E3A29]/10 dark:border-white/10">
              <a
                href="mailto:ghumighumisite@gmail.com"
                className="block font-bold text-sm text-[#1E3A29] dark:text-[#F5C754] hover:underline"
              >
                ghumighumisite@gmail.com
              </a>
              <a
                href="https://wa.me/919149151900"
                target="_blank"
                rel="noopener noreferrer"
                className="block text-sm font-medium text-[#1E3A29]/90 dark:text-[#F8F6F2]/90 hover:underline"
              >
                +91 9149151900
              </a>
            </div>
          </div>

          {/* CARD 2: FOR PARENTS */}
          <div className="rounded-[24px] bg-[#EFECE6] dark:bg-[#1A2A20] p-8 md:p-10 border border-border/40 shadow-xs flex flex-col justify-between transition-all hover:-translate-y-1">
            <div>
              {/* Soft Mint Circular Icon */}
              <div className="h-10 w-10 rounded-full bg-[#D4EBE0] dark:bg-emerald-900/50 flex items-center justify-center text-[#1E3A29] dark:text-[#F5C754] mb-6">
                <ShieldCheck className="h-5 w-5" />
              </div>

              {/* Title */}
              <h2 className="font-serif text-2xl font-semibold text-[#1E3A29] dark:text-[#F8F6F2]">
                For Parents
              </h2>

              {/* Description */}
              <p className="text-sm text-[#2E2A27]/75 dark:text-[#F8F6F2]/75 leading-relaxed mt-3 mb-8">
                Dedicated support for safety, Parent Portal access, and trip itinerary verification.
              </p>
            </div>

            {/* Contact Details Footer */}
            <div className="space-y-1.5 pt-4 border-t border-[#1E3A29]/10 dark:border-white/10">
              <a
                href="mailto:ghumighumisite@gmail.com"
                className="block font-bold text-sm text-[#1E3A29] dark:text-[#F5C754] hover:underline"
              >
                ghumighumisite@gmail.com
              </a>
              <a
                href="https://wa.me/919826480940"
                target="_blank"
                rel="noopener noreferrer"
                className="block text-sm font-medium text-[#1E3A29]/90 dark:text-[#F8F6F2]/90 hover:underline"
              >
                +91 9826480940
              </a>
            </div>
          </div>

          {/* CARD 3: PARTNERSHIPS & COMMUNITY */}
          <div className="rounded-[24px] bg-[#EFECE6] dark:bg-[#1A2A20] p-8 md:p-10 border border-border/40 shadow-xs flex flex-col justify-between transition-all hover:-translate-y-1">
            <div>
              {/* Soft Mint Circular Icon */}
              <div className="h-10 w-10 rounded-full bg-[#D4EBE0] dark:bg-emerald-900/50 flex items-center justify-center text-[#1E3A29] dark:text-[#F5C754] mb-6">
                <Users className="h-5 w-5" />
              </div>

              {/* Title */}
              <h2 className="font-serif text-2xl font-semibold text-[#1E3A29] dark:text-[#F8F6F2]">
                Partnerships & Socials
              </h2>

              {/* Description */}
              <p className="text-sm text-[#2E2A27]/75 dark:text-[#F8F6F2]/75 leading-relaxed mt-3 mb-8">
                Collaborate with us to bring sustainable travel to more student communities.
              </p>
            </div>

            {/* Contact Details Footer */}
            <div className="space-y-1 pt-4 border-t border-[#1E3A29]/10 dark:border-white/10">
              <div className="flex items-center gap-1.5 text-xs text-[#2E2A27]/65 dark:text-[#F8F6F2]/65 font-medium">
                <Instagram className="h-3.5 w-3.5 text-[#1E3A29] dark:text-[#F5C754]" />
                <span>Instagram</span>
              </div>
              <a
                href="https://instagram.com/theghumighumi"
                target="_blank"
                rel="noopener noreferrer"
                className="block font-bold text-sm text-[#1E3A29] dark:text-[#F5C754] hover:underline"
              >
                @theghumighumi
              </a>
            </div>
          </div>

        </div>
      </section>

      {/* MINIMAL PARENT REASSURANCE FOOTER BANNER (MATCHING HOME.JSX CTA SECTION) */}
      <section className="mx-auto max-w-6xl px-6 pb-16">
        <div className="rounded-3xl bg-[#1E3A29] text-white py-12 px-6 text-center space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#F5C754] uppercase tracking-widest">
            <ShieldCheck className="h-4 w-4" /> Safety First
          </div>
          <h2 className="font-display text-3xl sm:text-4xl tracking-tight">Need immediate parent or student assistance?</h2>
          <p className="text-sm text-white/80 max-w-xl mx-auto">
            Our trip leaders and support team are active 24/7 during all ongoing student expeditions across India.
          </p>
          <div className="pt-2 flex items-center justify-center gap-3 flex-wrap">
            <a
              href="https://wa.me/919149151900"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-white text-[#1E3A29] hover:bg-white/90 h-11 px-6 text-sm font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <MessageCircle className="h-4 w-4" /> Chat on WhatsApp (+91 9149151900)
            </a>
            <Link
              to="/parent-login"
              className="rounded-full border border-white/40 text-white px-6 h-11 text-sm font-medium hover:bg-white/10 transition-colors inline-flex items-center justify-center"
            >
              Parent Portal
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
}
