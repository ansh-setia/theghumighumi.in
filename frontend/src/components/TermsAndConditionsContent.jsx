import React from "react";
import { ShieldCheck, AlertTriangle, FileText, Scale } from "lucide-react";

export function TermsAndConditionsContent() {
  return (
    <div className="space-y-8 text-foreground/90 text-sm leading-relaxed">
      {/* HEADER NOTICE */}
      <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-950 dark:text-emerald-200 space-y-1.5">
        <div className="flex items-center gap-2 font-display text-base font-bold text-emerald-700 dark:text-emerald-400">
          <ShieldCheck className="h-5 w-5 flex-shrink-0" />
          <span>The Ghumi Ghumi — Official Terms & Conditions</span>
        </div>
        <p className="text-xs text-foreground/80 font-medium leading-normal">
          By registering for a trip with <strong>The Ghumi Ghumi</strong>, you acknowledge that you have read, understood, and agreed to the following Terms & Conditions and Disclaimer.
        </p>
      </div>

      {/* SECTIONS LIST */}
      <div className="space-y-6">
        {/* 1. Eligibility */}
        <section className="space-y-2 border-b border-border/60 pb-5">
          <h3 className="text-base font-bold text-foreground flex items-center gap-2">
            <span className="h-6 w-6 rounded-full bg-emerald-700 text-white text-xs flex items-center justify-center font-mono">1</span>
            Eligibility
          </h3>
          <ul className="list-disc list-inside space-y-1.5 pl-2 text-xs sm:text-sm text-muted-foreground">
            <li>Every participant must carry a valid Government-issued photo ID during the trip.</li>
            <li>Participants must provide accurate personal and emergency contact information while registering.</li>
          </ul>
        </section>

        {/* 2. Code of Conduct */}
        <section className="space-y-2 border-b border-border/60 pb-5">
          <h3 className="text-base font-bold text-foreground flex items-center gap-2">
            <span className="h-6 w-6 rounded-full bg-emerald-700 text-white text-xs flex items-center justify-center font-mono">2</span>
            Code of Conduct
          </h3>
          <ul className="list-disc list-inside space-y-1.5 pl-2 text-xs sm:text-sm text-muted-foreground">
            <li>Every traveler is expected to maintain respectful and responsible behavior throughout the trip.</li>
            <li>Misconduct, harassment, violence, abusive language, or behavior that disturbs fellow travelers or staff will not be tolerated.</li>
            <li>The Ghumi Ghumi reserves the right to remove any participant from the trip without any refund if they violate these guidelines.</li>
          </ul>
        </section>

        {/* 3. Alcohol, Drugs & Prohibited Items */}
        <section className="space-y-2 border-b border-border/60 pb-5">
          <h3 className="text-base font-bold text-rose-700 dark:text-rose-400 flex items-center gap-2">
            <span className="h-6 w-6 rounded-full bg-rose-700 text-white text-xs flex items-center justify-center font-mono">3</span>
            Alcohol, Drugs & Prohibited Items
          </h3>
          <ul className="list-disc list-inside space-y-1.5 pl-2 text-xs sm:text-sm text-muted-foreground">
            <li>Possession or consumption of illegal drugs, narcotics, banned substances, weapons, fireworks, explosives, or any prohibited items is strictly forbidden.</li>
            <li>Any participant found violating applicable laws or these policies will be removed from the trip immediately without any refund and may be reported to the relevant authorities.</li>
          </ul>
        </section>

        {/* 4. Safety & Responsibility */}
        <section className="space-y-2 border-b border-border/60 pb-5">
          <h3 className="text-base font-bold text-foreground flex items-center gap-2">
            <span className="h-6 w-6 rounded-full bg-emerald-700 text-white text-xs flex items-center justify-center font-mono">4</span>
            Safety & Responsibility
          </h3>
          <ul className="list-disc list-inside space-y-2 pl-2 text-xs sm:text-sm text-muted-foreground">
            <li>Participants are required to follow all instructions given by the Trip Leader/Trek Leader at all times.</li>
            <li className="font-semibold text-foreground">
              The Ghumi Ghumi is responsible for the safety and supervision of participants only while they are accompanying the designated Trip Leader/Trek Leader or participating in scheduled group activities.
            </li>
            <li>
              If a participant voluntarily separates from the group, leaves the designated route, ignores safety instructions, or undertakes independent activities without prior approval from the Trip Leader, <strong className="text-foreground">The Ghumi Ghumi shall not be liable for their safety, whereabouts, or any resulting consequences.</strong>
            </li>
            <li>Participants undertaking adventure or trekking activities do so with the understanding that such activities involve inherent risks.</li>
          </ul>
        </section>

        {/* 5. Personal Belongings */}
        <section className="space-y-2 border-b border-border/60 pb-5">
          <h3 className="text-base font-bold text-foreground flex items-center gap-2">
            <span className="h-6 w-6 rounded-full bg-emerald-700 text-white text-xs flex items-center justify-center font-mono">5</span>
            Personal Belongings
          </h3>
          <ul className="list-disc list-inside space-y-1.5 pl-2 text-xs sm:text-sm text-muted-foreground">
            <li>Participants are solely responsible for their personal belongings.</li>
            <li>The Ghumi Ghumi shall not be liable for any loss, theft, or damage to personal items during the trip.</li>
          </ul>
        </section>

        {/* 6. Property Damage */}
        <section className="space-y-2 border-b border-border/60 pb-5">
          <h3 className="text-base font-bold text-foreground flex items-center gap-2">
            <span className="h-6 w-6 rounded-full bg-emerald-700 text-white text-xs flex items-center justify-center font-mono">6</span>
            Property Damage
          </h3>
          <p className="text-xs sm:text-sm text-muted-foreground pl-2">
            Any damage caused by a participant to hotels, campsites, vehicles, equipment, or any third-party property must be compensated by the participant at the actual repair or replacement cost.
          </p>
        </section>

        {/* 7. Accommodation & Campsites */}
        <section className="space-y-2 border-b border-border/60 pb-5">
          <h3 className="text-base font-bold text-foreground flex items-center gap-2">
            <span className="h-6 w-6 rounded-full bg-emerald-700 text-white text-xs flex items-center justify-center font-mono">7</span>
            Accommodation & Campsites
          </h3>
          <ul className="list-disc list-inside space-y-1.5 pl-2 text-xs sm:text-sm text-muted-foreground">
            <li>Only registered participants are permitted to use accommodations arranged by The Ghumi Ghumi.</li>
            <li>Outside guests are not permitted unless explicitly approved by the management.</li>
            <li>Availability of amenities such as hot water, Wi-Fi, electricity, or mobile network may vary depending on the destination and cannot be guaranteed.</li>
          </ul>
        </section>

        {/* 8. Payments & Booking Confirmation */}
        <section className="space-y-2 border-b border-border/60 pb-5">
          <h3 className="text-base font-bold text-foreground flex items-center gap-2">
            <span className="h-6 w-6 rounded-full bg-emerald-700 text-white text-xs flex items-center justify-center font-mono">8</span>
            Payments & Booking Confirmation
          </h3>
          <ul className="list-disc list-inside space-y-1.5 pl-2 text-xs sm:text-sm text-muted-foreground">
            <li>A booking is confirmed only after the required payment has been successfully received.</li>
            <li>Prices are subject to change before confirmation of booking.</li>
          </ul>
        </section>

        {/* 9. Transportation */}
        <section className="space-y-2 border-b border-border/60 pb-5">
          <h3 className="text-base font-bold text-foreground flex items-center gap-2">
            <span className="h-6 w-6 rounded-full bg-emerald-700 text-white text-xs flex items-center justify-center font-mono">9</span>
            Transportation
          </h3>
          <ul className="list-disc list-inside space-y-1.5 pl-2 text-xs sm:text-sm text-muted-foreground">
            <li>While every effort is made to ensure smooth travel, unforeseen mechanical issues, traffic congestion, roadblocks, or weather conditions may cause delays.</li>
            <li>In the event of a vehicle breakdown, participants may be required to wait until repairs or alternative arrangements are made.</li>
            <li>Timings mentioned in itineraries are tentative and may change depending on ground conditions.</li>
          </ul>
        </section>

        {/* 10. Itinerary Changes */}
        <section className="space-y-2 border-b border-border/60 pb-5">
          <h3 className="text-base font-bold text-foreground flex items-center gap-2">
            <span className="h-6 w-6 rounded-full bg-emerald-700 text-white text-xs flex items-center justify-center font-mono">10</span>
            Itinerary Changes
          </h3>
          <ul className="list-disc list-inside space-y-1.5 pl-2 text-xs sm:text-sm text-muted-foreground">
            <li>The Ghumi Ghumi reserves the right to modify, reschedule, cancel, or alter the itinerary due to weather conditions, government restrictions, natural disasters, road closures, safety concerns, operational requirements, or any unforeseen circumstances.</li>
            <li>Decisions made by the Trip Leader regarding safety and itinerary are final and binding.</li>
          </ul>
        </section>

        {/* 11. Delays & Force Majeure */}
        <section className="space-y-2 border-b border-border/60 pb-5">
          <h3 className="text-base font-bold text-foreground flex items-center gap-2">
            <span className="h-6 w-6 rounded-full bg-emerald-700 text-white text-xs flex items-center justify-center font-mono">11</span>
            Delays & Force Majeure
          </h3>
          <p className="text-xs sm:text-sm text-muted-foreground pl-2 mb-2">
            The Ghumi Ghumi shall not be responsible for delays, cancellations, or additional expenses arising from circumstances beyond its control, including but not limited to:
          </p>
          <ul className="list-disc list-inside space-y-1 pl-6 text-xs sm:text-sm text-muted-foreground">
            <li>Weather conditions & Landslides</li>
            <li>Natural disasters & Political unrest</li>
            <li>Government restrictions & Strikes</li>
            <li>Traffic congestion & Vehicle breakdowns</li>
            <li>Any other force majeure event</li>
          </ul>
        </section>

        {/* 12. Medical Fitness */}
        <section className="space-y-2 border-b border-border/60 pb-5">
          <h3 className="text-base font-bold text-foreground flex items-center gap-2">
            <span className="h-6 w-6 rounded-full bg-emerald-700 text-white text-xs flex items-center justify-center font-mono">12</span>
            Medical Fitness
          </h3>
          <ul className="list-disc list-inside space-y-1.5 pl-2 text-xs sm:text-sm text-muted-foreground">
            <li>Participants are responsible for ensuring they are medically fit to undertake the trip.</li>
            <li>Any existing medical conditions, allergies, or health concerns must be disclosed before the trip.</li>
            <li>The Ghumi Ghumi reserves the right to refuse participation if a medical condition may pose a safety risk.</li>
          </ul>
        </section>

        {/* 13. Photography & Media */}
        <section className="space-y-2 border-b border-border/60 pb-5">
          <h3 className="text-base font-bold text-foreground flex items-center gap-2">
            <span className="h-6 w-6 rounded-full bg-emerald-700 text-white text-xs flex items-center justify-center font-mono">13</span>
            Photography & Media
          </h3>
          <ul className="list-disc list-inside space-y-1.5 pl-2 text-xs sm:text-sm text-muted-foreground">
            <li>Photographs and videos captured during the trip may be used by The Ghumi Ghumi for promotional, marketing, and social media purposes.</li>
            <li>Participants who do not wish to appear in promotional content should inform the organizers before the trip begins.</li>
          </ul>
        </section>

        {/* 14. Cancellations & Refunds */}
        <section className="space-y-2 border-b border-border/60 pb-5">
          <h3 className="text-base font-bold text-foreground flex items-center gap-2">
            <span className="h-6 w-6 rounded-full bg-emerald-700 text-white text-xs flex items-center justify-center font-mono">14</span>
            Cancellations & Refunds
          </h3>
          <ul className="list-disc list-inside space-y-1.5 pl-2 text-xs sm:text-sm text-muted-foreground">
            <li>Bookings once confirmed are subject to The Ghumi Ghumi's Cancellation & Refund Policy.</li>
            <li>Refund eligibility, if applicable, shall be determined according to the policy in effect at the time of booking.</li>
          </ul>
        </section>

        {/* 15. Environmental Responsibility */}
        <section className="space-y-2 border-b border-border/60 pb-5">
          <h3 className="text-base font-bold text-foreground flex items-center gap-2">
            <span className="h-6 w-6 rounded-full bg-emerald-700 text-white text-xs flex items-center justify-center font-mono">15</span>
            Environmental Responsibility
          </h3>
          <ul className="list-disc list-inside space-y-1.5 pl-2 text-xs sm:text-sm text-muted-foreground">
            <li>Participants are expected to respect nature, local communities, and public property.</li>
            <li>Littering, vandalism, or activities harmful to the environment are strictly prohibited.</li>
          </ul>
        </section>

        {/* 16. Acceptance */}
        <section className="space-y-2 border-b border-border/60 pb-5">
          <h3 className="text-base font-bold text-emerald-800 dark:text-emerald-400 flex items-center gap-2">
            <span className="h-6 w-6 rounded-full bg-emerald-700 text-white text-xs flex items-center justify-center font-mono">16</span>
            Acceptance
          </h3>
          <p className="text-xs sm:text-sm text-foreground/90 font-medium pl-2">
            By registering for a trip with The Ghumi Ghumi, every participant confirms that they understand the inherent risks associated with travel and adventure activities and voluntarily agrees to participate under these Terms & Conditions.
          </p>
        </section>
      </div>

      {/* DISCLAIMER BOX */}
      <div className="p-6 rounded-3xl bg-amber-500/10 border border-amber-500/30 space-y-3">
        <h3 className="text-base font-bold text-amber-900 dark:text-amber-300 flex items-center gap-2 font-display">
          <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 flex-shrink-0" />
          Official Disclaimer
        </h3>
        <div className="text-xs sm:text-sm text-muted-foreground space-y-2 leading-relaxed">
          <p>
            The information provided by <strong>The Ghumi Ghumi</strong> on its website, social media platforms, brochures, and promotional materials is intended for general informational purposes only.
          </p>
          <p>
            While every effort is made to ensure the accuracy of itineraries, prices, schedules, and destination information, these details may change without prior notice due to operational requirements or circumstances beyond our control.
          </p>
          <p>
            Images and videos used across our platforms may be captured during previous trips or used for representational purposes. Actual experiences may vary depending on weather, season, destination conditions, and operational factors.
          </p>
          <p>
            The Ghumi Ghumi shall not be held liable for losses, injuries, delays, or damages resulting from circumstances beyond its reasonable control.
          </p>
          <p className="pt-1 font-medium text-foreground">
            For any concerns regarding content, intellectual property, or media published by The Ghumi Ghumi, please contact us using the official contact details available on our website.
          </p>
        </div>
      </div>
    </div>
  );
}
