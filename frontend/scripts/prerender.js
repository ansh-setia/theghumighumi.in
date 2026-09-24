/**
 * PRE-RENDERING SCRIPT FOR THEGHUMIGHUMI.IN
 * 
 * Generates static HTML pre-rendered pages with:
 * - Real visible semantic content inside #root for crawlers without JS
 * - Unique per-page <title>, <meta name="description">, <link rel="canonical">
 * - Custom branded 1200x630 OpenGraph cards for WhatsApp & social sharing
 * - Compliant Schema.org JSON-LD structured data (no fabricated review ratings)
 * - Compliant XML sitemap and robots.txt
 */

const fs = require("fs");
const path = require("path");
const { generateSitemap } = require("./generate-sitemap");

const BUILD_DIR = path.resolve(__dirname, "../build");
const PUBLIC_DIR = path.resolve(__dirname, "../public");
const DOMAIN = "https://theghumighumi.in";
const DEFAULT_OG_IMAGE = `${DOMAIN}/og-cover.jpg`;

// Catalog of known trip details with branded OG cards and verified details
const TRIP_METADATA = {
  "shimla-kufri-2d-1n": {
    name: "Shimla-Kufri",
    title: "Shimla-Kufri 2D/1N Student Trip from Chandigarh | Ghumi Ghumi",
    destination: "Shimla & Kufri, Himachal Pradesh",
    originCity: "Chandigarh",
    duration: "2D/1N",
    price: 3499,
    metaDescription: "2D/1N student trip to Shimla and Kufri from Chandigarh starting ₹3,499. Transport, stay, meals, DJ night and a certified trip leader included. College trip sorted.",
    description: "2D/1N student trip to Shimla and Kufri from Chandigarh starting ₹3,499. Transport, stay, meals, DJ night and a certified trip leader included. College trip sorted.",
    image: `${DOMAIN}/og-shimla.jpg`,
    aboutParagraphs: [
      "Shimla + Kufri in 2 days — one of the most popular student trips from Chandigarh. Close enough that you're not wasting half the trip just travelling, far enough that it actually feels like a getaway.",
      "This is a proper overnight trip. You get the mall road, the views from Kufri, a DJ night, and enough downtime to actually enjoy being there with your friends — without having to plan a single thing yourself.",
      "Transport, stay, meals, a trip leader, and the full itinerary are sorted. You just need to convince your parents, pack your bag, and show up."
    ],
    inclusions: [
      "AC Semi-Sleeper Volvo travel",
      "Stay in deluxe mountain resort",
      "All meals included (Breakfast & Dinner)",
      "DJ Night & local sightseeing in Kufri",
      "Certified trip leader & emergency support"
    ],
  },
  "kasauli-day-out-27-sep": {
    name: "Kasauli Day Out",
    title: "Kasauli Day Out 1 Day Student Trip from Chandigarh | Ghumi Ghumi",
    destination: "Kasauli, Himachal Pradesh",
    originCity: "Chandigarh",
    duration: "1 Day",
    price: 1899,
    metaDescription: "1 Day student trip to Kasauli from Chandigarh starting ₹1,899. Round-trip transport, Gilbert Trail nature walk, snacks and certified trip leader included. College trip sorted.",
    description: "1 Day student trip to Kasauli from Chandigarh starting ₹1,899. Round-trip transport, Gilbert Trail nature walk, snacks and certified trip leader included. College trip sorted.",
    image: `${DOMAIN}/og-kasauli.jpg`,
    aboutParagraphs: [
      "A day trip to Kasauli from Chandigarh — it's the easiest getaway when you want a break from campus without dealing with overnight permissions. Quick drive up, pine-scented air, and back before curfew.",
      "You get the scenic Gilbert Trail walk, Christ Church heritage views, local market vibes, and quiet hill time with your friends — all with zero planning hassle.",
      "Round-trip AC transport, nature walk, snacks, and a certified trip leader are all sorted. Pack your light jacket and let's go."
    ],
    inclusions: [
      "Comfortable round-trip AC transportation",
      "Guided nature walk on Gilbert Trail",
      "Evening snacks & refreshments",
      "Certified trip leader support"
    ],
  },
  "kasauli-day-out": {
    name: "Kasauli Day Out",
    title: "Kasauli Day Out 1 Day Student Trip from Chandigarh | Ghumi Ghumi",
    destination: "Kasauli, Himachal Pradesh",
    originCity: "Chandigarh",
    duration: "1 Day",
    price: 1899,
    metaDescription: "1 Day student trip to Kasauli from Chandigarh starting ₹1,899. Round-trip transport, Gilbert Trail nature walk, snacks and certified trip leader included. College trip sorted.",
    description: "1 Day student trip to Kasauli from Chandigarh starting ₹1,899. Round-trip transport, Gilbert Trail nature walk, snacks and certified trip leader included. College trip sorted.",
    image: `${DOMAIN}/og-kasauli.jpg`,
    aboutParagraphs: [
      "A day trip to Kasauli from Chandigarh — it's the easiest getaway when you want a break from campus without dealing with overnight permissions. Quick drive up, pine-scented air, and back before curfew.",
      "You get the scenic Gilbert Trail walk, Christ Church heritage views, local market vibes, and quiet hill time with your friends — all with zero planning hassle.",
      "Round-trip AC transport, nature walk, snacks, and a certified trip leader are all sorted. Pack your light jacket and let's go."
    ],
    inclusions: [
      "Comfortable round-trip AC transportation",
      "Guided nature walk on Gilbert Trail",
      "Evening snacks & refreshments",
      "Certified trip leader support"
    ],
  },
};

// Route-specific content catalog (student-voiced, keyword-rich)
const ROUTE_CONTENT = {
  "": {
    title: "College Trips Made Easy & Safer | Ghumi Ghumi — Student Travel India",
    description: "Ghumi Ghumi organises affordable student trips across India. Structured group travel, certified trip leaders, and a Parent Portal that keeps everyone in the loop. College trip sorted.",
    image: `${DOMAIN}/og-cover.jpg`,
    heading: "Your college trip, finally sorted.",
    subheading: "Ghumi Ghumi organises student trips that are fun, affordable, and structured — so you can actually go, and your parents can actually say yes.",
    content: `
      <section>
        <h2>Why students (and their parents) choose Ghumi Ghumi</h2>
        <ul>
          <li><strong>Organised group travel</strong> — You're not figuring out transport, stay, and food on your own. We handle the logistics so you just show up.</li>
          <li><strong>Certified trip leaders</strong> — Every trip has a verified trip leader responsible for the group. Someone's always got your back.</li>
          <li><strong>Parent Portal</strong> — Parents can access trip details, itinerary, and trip leader info. They stay informed. You stay independent.</li>
          <li><strong>Student pricing</strong> — Early bird rates, shared accommodation options, no hidden fees. Built for college budgets.</li>
        </ul>

        <p><a href="/trips">See upcoming trips →</a></p>
        <p><a href="/safety">Travelling with girls in the group? Here's how we make it work.</a></p>

        <h2>Featured Student Expeditions</h2>
        <ul>
          <li><strong><a href="/trips/shimla-kufri-2d-1n">Shimla-Kufri 2D/1N Student Trip from Chandigarh</a>:</strong> From ₹3,499. Overnight trip with Mall Road, Kufri views, DJ night, transport, stay, and meals included.</li>
          <li><strong><a href="/trips/kasauli-day-out-27-sep">Kasauli Day Out 1 Day Student Trip from Chandigarh</a>:</strong> From ₹1,899. Quick drive up, Gilbert Trail nature walk, heritage spots, snacks, and back before curfew.</li>
        </ul>

        <h2>Student trips from Chandigarh</h2>
        <p>Weekend trips, day outs, overnight adventures — all organised, all student-priced, all sorted.</p>
        <ul>
          <li><a href="/trips/shimla-kufri-2d-1n">Shimla + Kufri — 2D/1N from ₹3,499</a></li>
          <li><a href="/trips/kasauli-day-out-27-sep">Kasauli Day Out — 1 Day from ₹1,899</a></li>
          <li>More destinations coming soon</li>
        </ul>

        <ul>
          <li><a href="/blog/college-trips-from-chandigarh">Planning a college trip from Chandigarh? Here's a full destination guide →</a></li>
          <li><a href="/blog/safe-trips-for-female-students-india">Travelling with girls in the group? Here's what actually makes a student trip safer →</a></li>
          <li><a href="/blog/how-to-convince-parents-for-college-trip">Parents saying no? Here's how to change that →</a></li>
        </ul>
      </section>
    `,
  },
  "trips": {
    title: "Upcoming Student Expeditions & Trips",
    description: "Browse handpicked expeditions for university students across India. Transparent sharing pricing, certified trek leaders, and verified peer travel community.",
    image: `${DOMAIN}/og-cover.jpg`,
    heading: "Curated Student Expeditions",
    subheading: "Handpicked mountain journeys and cultural getaways.",
    content: `
      <section>
        <p>Explore upcoming curated trips designed exclusively for university students. Transparent pricing, quad/triple sharing options, and certified trek leaders.</p>
        <h2>Current Expeditions</h2>
        <ul>
          <li><strong>Shimla-Kufri 2D/1N Student Trip from Chandigarh:</strong> From ₹3,499. Overnight trip with Mall Road, Kufri views, DJ night, transport, stay, and meals included.</li>
          <li><strong>Kasauli Day Out 1 Day Student Trip from Chandigarh:</strong> From ₹1,899. Quick drive up, Gilbert Trail nature walk, heritage spots, snacks, and back before curfew.</li>
        </ul>
      </section>
    `,
  },
  "safety": {
    title: "Safe Student Travel in India | How Ghumi Ghumi Works",
    ogTitle: "Safe Student Travel in India | Ghumi Ghumi",
    description: "Ghumi Ghumi organises structured student group trips with certified trip leaders, transparent itineraries, and an optional Parent Portal. Designed with student safety in mind.",
    image: `${DOMAIN}/og-safety.jpg`,
    heading: "Safe student travel — here's how we make it work",
    subheading: "Travelling as a student comes with real concerns — for you and for your parents. Ghumi Ghumi is built around addressing those concerns without taking away the experience.",
    content: `
      <section>
        <h2>What every Ghumi Ghumi trip includes</h2>
        <ul>
          <li><strong>Certified trip leader</strong> — Every group travels with a verified trip leader who is responsible for the group throughout the journey.</li>
          <li><strong>Structured itinerary</strong> — You know where you're going, when, and what's happening. No last-minute chaos.</li>
          <li><strong>Organised group travel</strong> — You travel with other verified students, not strangers. The group is the safety net.</li>
          <li><strong>24/7 response access</strong> — Emergency contact is always available during the trip.</li>
        </ul>

        <h2>The Parent Portal</h2>
        <p>The Parent Portal is an optional feature students can choose to share with their parents. Depending on the trip, parents can access trip details, the itinerary, and trip leader information.</p>
        <p>It's designed to give parents enough visibility to feel comfortable — without turning the trip into a surveillance exercise. Students get the freedom to travel. Parents get the reassurance they need to say yes.</p>

        <h2>For female students</h2>
        <p>Many of our travellers are young women navigating parental concerns around overnight or out-of-city travel. Ghumi Ghumi's organised group model, certified trip leaders, and transparent itineraries are designed to make student travel more accessible — including for students who face additional restrictions at home.</p>

        <h2>Frequently asked questions</h2>
        <dl>
          <dt><strong>Who is responsible for the group during a trip?</strong></dt>
          <dd>Every trip has a certified trip leader who is responsible for the group. Their details are available through the trip information and, where applicable, via the Parent Portal.</dd>
          <dt><strong>Can my parents see where I am during the trip?</strong></dt>
          <dd>The Parent Portal gives parents access to trip details, itinerary, and trip leader information. It is not a live GPS tracker — it's a transparency tool designed to give parents confidence in the trip.</dd>
          <dt><strong>Is Ghumi Ghumi suitable for girls travelling without family?</strong></dt>
          <dd>Yes. Our trips are organised group experiences with certified trip leaders and structured itineraries. Many of our travellers are female students travelling with friends for the first time.</dd>
          <dt><strong>What happens in an emergency during a trip?</strong></dt>
          <dd>Trip leaders are trained for emergency response and have support access throughout the trip. Emergency contact details are always shared with students before departure.</dd>
        </dl>

        <h2>You might also find this helpful</h2>
        <p><a href="/blog/how-to-convince-parents-for-college-trip">How to convince your parents for a college trip →</a></p>
        <p><a href="/blog/college-trips-from-chandigarh">Best college trips from Chandigarh — destinations and budgets →</a></p>
        <p><a href="/blog/safe-trips-for-female-students-india">Safe trips for female students in India →</a></p>
      </section>
    `,
  },
  "membership": {
    title: "Club Ghumi Ghumi Membership",
    description: "Join Club Ghumi Ghumi for priority expedition booking, member-only discounts, and exclusive student travel perks.",
    image: `${DOMAIN}/og-cover.jpg`,
    heading: "Club Ghumi Ghumi Membership",
    subheading: "The ultimate student travel community pass.",
    content: `
      <section>
        <p>Unlock priority booking, 15% discount on all upcoming expeditions, member-exclusive merchandise, and access to private community treks across India.</p>
      </section>
    `,
  },
  "contact": {
    title: "Contact & Support — Ghumi Ghumi",
    description: "Get in touch with the Ghumi Ghumi expedition team. 24/7 student support, WhatsApp inquiry line, and parent assistance.",
    image: `${DOMAIN}/og-cover.jpg`,
    heading: "Contact Ghumi Ghumi",
    subheading: "We are here to assist students, universities, and parents.",
    content: `
      <section>
        <p><strong>WhatsApp Support:</strong> +91 91491 51900</p>
        <p><strong>Official Email:</strong> ghumighumisite@gmail.com</p>
        <p><strong>Emergency Response Desk:</strong> 24/7 active during live student expeditions.</p>
      </section>
    `,
  },
  "blog/how-to-convince-parents-for-college-trip": {
    title: "How to Convince Your Parents for a College Trip | Ghumi Ghumi",
    ogTitle: "How to Convince Your Parents for a College Trip | Ghumi Ghumi",
    description: "Parents said no to your college trip? Here's what actually works — how to address their real concerns, what to show them, and how Ghumi Ghumi makes it easier to get a yes.",
    image: `${DOMAIN}/og-blog-parents.jpg`,
    heading: "How to convince your parents for a college trip (without lying to them)",
    subheading: "",
    datePublished: "2026-09-07",
    faqs: [
      {
        q: "My parents are okay with day trips but not overnight. What should I do?",
        a: "Start with a day trip — it builds trust. Ghumi Ghumi runs day-out trips to destinations like Kasauli that are designed specifically for students who need to be back before their hostel curfew. Once your parents see how organised it is, overnight trips become an easier conversation."
      },
      {
        q: "My parents want to speak to someone from the trip organiser. Is that possible with Ghumi Ghumi?",
        a: "Yes. Reach out to us directly and we can speak to your parents if that helps. Our contact details are on the website."
      },
      {
        q: "How do I show my parents the Ghumi Ghumi Parent Portal?",
        a: "Once you register for a trip, you can share the Parent Portal link with your parents. They'll be able to see the trip details, itinerary, and trip leader information from there."
      }
    ],
    content: `
      <article>
        <p>Your friends have been planning the trip for two weeks. The hotel is almost full. And your parents just said no.</p>
        <p>If this is you — you're not alone. A lot of college students in India face the same problem. Parents aren't trying to ruin your plans. They have real concerns: who you're going with, how safe it is, who's responsible if something goes wrong, and whether you'll actually be okay.</p>
        <p>The good news is that most of those concerns can be addressed. Here's what actually works.</p>

        <h2>Understand what they're actually worried about</h2>
        <p>Before you make your case, figure out what the specific concern is. It's usually one of these:</p>
        <ul>
          <li>They don't know who's organising the trip</li>
          <li>They're worried about overnight travel, especially for girls</li>
          <li>They don't trust that the accommodation is safe or legitimate</li>
          <li>They're concerned there's no adult or responsible person in charge</li>
          <li>They've heard a bad story about student trips going wrong</li>
        </ul>
        <p>Once you know which one it is, you can actually address it — instead of just repeating "I'll be fine, I'm not a kid anymore."</p>

        <h2>Show them the plan, not just the destination</h2>
        <p>The biggest mistake students make is leading with where they're going. Parents don't care about Shimla or Kasol or Bir. They care about what happens when you're there.</p>
        <p>Show them:</p>
        <ul>
          <li>The full itinerary — day by day, what's happening and when</li>
          <li>Where you're staying — the actual hotel or hostel name and address</li>
          <li>How you're getting there — bus, volvo, private cab — and who's driving</li>
          <li>Who else is going — names, from which college</li>
          <li>Who is in charge — is there a trip leader or organiser?</li>
          <li>How to reach you — your number, the trip organiser's number, emergency contacts</li>
        </ul>
        <p>A plan on paper is ten times more convincing than "we've figured it all out, trust me."</p>

        <h2>If you're travelling with an organised group — use that</h2>
        <p>One of the easiest ways to get a yes from parents is to travel with an organised student travel platform rather than planning everything yourself.</p>
        <p>When a legitimate company is running the trip, parents have something real to look at: a website, a trip itinerary, a trip leader who's accountable, a way to contact someone if something goes wrong.</p>
        <p>Ghumi Ghumi organises student trips specifically with this in mind. Parents can access trip details, the itinerary, and trip leader information through the Parent Portal — not to track you, but so they have enough information to feel comfortable saying yes.</p>
        <p>A lot of students have told us this was the thing that finally got their parents on board — not the destination, not the price, but the fact that someone organised and accountable was running the trip.</p>
        <p><a href="/trips">See upcoming student trips →</a></p>

        <h2>Have the conversation properly — don't ambush them</h2>
        <p>Don't bring it up the night before the trip, or in front of friends, or when they're stressed about something else.</p>
        <p>Pick a calm moment. Sit down. Show them the plan. Answer their questions honestly. And if they say no the first time, ask them what specifically would make them more comfortable — and actually try to address it.</p>
        <p>Parents who feel heard are a lot more likely to change their mind than parents who feel like they're being pressured.</p>

        <h2>For female students — a note</h2>
        <p>If you're a girl and your parents are especially concerned about overnight travel or travelling without family, the organised group model helps a lot. Being able to say "there's a certified trip leader, the group is all verified students, and my parents can see the itinerary and trip leader details" is a very different conversation from "I'm going with friends, we'll figure it out."</p>
        <p>It doesn't solve every situation. But for a lot of families, it's the difference between a no and a yes.</p>
        <p><a href="/safety">How Ghumi Ghumi handles safety →</a></p>

        <h2>Frequently asked questions</h2>
        <dl>
          <dt><strong>My parents are okay with day trips but not overnight. What should I do?</strong></dt>
          <dd>Start with a day trip — it builds trust. Ghumi Ghumi runs day-out trips to destinations like Kasauli that are designed specifically for students who need to be back before their hostel curfew. Once your parents see how organised it is, overnight trips become an easier conversation.</dd>
          <dt><strong>My parents want to speak to someone from the trip organiser. Is that possible with Ghumi Ghumi?</strong></dt>
          <dd>Yes. Reach out to us directly and we can speak to your parents if that helps. Our contact details are on the website.</dd>
          <dt><strong>How do I show my parents the Ghumi Ghumi Parent Portal?</strong></dt>
          <dd>Once you register for a trip, you can share the Parent Portal link with your parents. They'll be able to see the trip details, itinerary, and trip leader information from there.</dd>
        </dl>
      </article>
    `,
  },
  "blog/college-trips-from-chandigarh": {
    title: "Best College Trips from Chandigarh | Student Weekend Getaways | Ghumi Ghumi",
    ogTitle: "Best College Trips from Chandigarh | Ghumi Ghumi",
    description: "Planning a college trip from Chandigarh? Here are the best destinations for student groups — distances, budgets, and what makes each one worth it.",
    image: `${DOMAIN}/og-blog-chandigarh.jpg`,
    heading: "Best college trips from Chandigarh — destinations, budgets, and what to expect",
    subheading: "",
    datePublished: "2026-09-07",
    faqs: [
      {
        q: "What is the cheapest college trip from Chandigarh?",
        a: "Kasauli is the most affordable — a organised day out starts from ₹1,899 per person including transport and a trip leader. For overnight trips, Shimla-Kufri starts from ₹3,499 per person including transport, stay, and meals."
      },
      {
        q: "Which college trip from Chandigarh is best for a first-time trip with friends?",
        a: "Kasauli for a day trip or Shimla-Kufri for an overnight trip. Both are close, well-connected, and easy to navigate as a first group trip."
      },
      {
        q: "Are these trips suitable for girls whose parents are strict about overnight travel?",
        a: "Yes — Ghumi Ghumi organises structured group trips with certified trip leaders and offers a Parent Portal so parents can access trip details and trip leader information. Many female students have used this to get parental approval for overnight trips. For students who can only do day trips, Kasauli is a great option."
      }
    ],
    content: `
      <article>
        <p>Chandigarh is one of the best cities in India to be a college student who wants to travel. Shimla is 2 hours away. Kasauli is 1.5 hours. Manali is 7 hours. Kasol, Bir-Billing, McLeodganj — all reachable over a weekend without burning half your semester budget.</p>
        <p>Here's a no-nonsense breakdown of the best college trips from Chandigarh — what each destination is actually like, how much it costs, and what kind of trip it suits.</p>

        <h2>1. Shimla + Kufri — the classic overnight trip</h2>
        <p>Distance from Chandigarh: ~115 km / ~2 hours</p>
        <p>Shimla is the go-to for a reason. It's close enough that you're not spending half the trip travelling, and it has enough to do that a 2-day itinerary fills up naturally: Mall Road, Kufri views, local food, a night out with your group.</p>
        <p>Kufri, just 16 km from Shimla, is where most student groups end up spending the afternoon — horse riding, views of the snow peaks on a clear day, and the kind of cold that makes you glad you packed a jacket.</p>
        <p>Best for: First overnight trip, mixed groups, anyone whose parents are comfortable with a properly organised trip.</p>
        <p>Budget: From ₹3,499 per person with transport, stay, and meals included on a Ghumi Ghumi trip.</p>
        <p><a href="/trips/shimla-kufri-2d-1n">See the Shimla-Kufri student trip →</a></p>

        <h2>2. Kasauli — the easy day out</h2>
        <p>Distance from Chandigarh: ~65 km / ~1.5 hours</p>
        <p>Kasauli is for when you want to get out of the city for a day without the logistics of an overnight trip. It's a small, calm hill station — pine forests, the Gilbert Trail, old colonial architecture, and enough chai stalls to keep a group of students going for a full day.</p>
        <p>Because Kasauli has a visitor curfew after sunset, it naturally works as a day trip — which also makes it the easiest one to get parental approval for.</p>
        <p>Best for: First-time student trips, groups where some members can't do overnight travel, anyone with a hostel curfew.</p>
        <p>Budget: From ₹1,899 per person on a Ghumi Ghumi day out.</p>
        <p><a href="/trips/kasauli-day-out-27-sep">See the Kasauli Day Out →</a></p>

        <h2>3. Manali — the big one</h2>
        <p>Distance from Chandigarh: ~310 km / ~7-8 hours</p>
        <p>Manali is the trip every Chandigarh student talks about eventually. Rohtang Pass, Old Manali cafes, river crossings, the chaos of Mall Road, the cold that surprises you even in summer — it's a proper adventure that needs at least 3-4 days to do properly.</p>
        <p>It's a longer journey and a bigger commitment than Shimla or Kasauli, which means it needs more planning, a bigger budget, and parents who are comfortable with the group going further from home.</p>
        <p>Best for: Groups that have already done a shorter trip together, longer college breaks, final year trips.</p>
        <p>Budget: ₹5,000-₹9,000 per person for 3-4 days depending on accommodation and inclusions.</p>

        <h2>4. Kasol — for the ones who want something different</h2>
        <p>Distance from Chandigarh: ~280 km / ~6-7 hours</p>
        <p>Kasol has become one of the most popular student destinations in North India over the last few years — and not because of the scenery alone. It's the vibe: the Parvati River, the Israeli cafes, the trails to Kheerganga, the feeling of being somewhere genuinely different.</p>
        <p>It's best done as a 3-day trip minimum. The journey is long but comfortable by overnight bus — most students leave Friday night and return Sunday night, spending Saturday and Sunday in Kasol and Kheerganga.</p>
        <p>Best for: Groups that want something more offbeat, students who like trekking, longer weekends.</p>
        <p>Budget: ₹4,000-₹7,000 per person for 3 days depending on trek and stay.</p>

        <h2>5. Bir Billing — for the adventure seekers</h2>
        <p>Distance from Chandigarh: ~260 km / ~5-6 hours</p>
        <p>Bir Billing is the paragliding capital of India — and for college students who want more than a hill station walk, it's one of the best trips from Chandigarh. You take off from Billing at 2,400 metres and land in Bir. It takes about 20-30 minutes and costs around ₹2,500-₹3,500 for a tandem flight.</p>
        <p>Outside paragliding, Bir itself is a pleasant Tibetan settlement with good cafes, monasteries, and the kind of slow pace that's a genuine break from city life.</p>
        <p>Best for: Adventure-focused groups, students who want more than sightseeing, anyone who's been wanting to try paragliding.</p>
        <p>Budget: ₹4,500-₹8,000 per person for 2-3 days including paragliding.</p>

        <h2>6. McLeodganj + Dharamshala — culture and mountains</h2>
        <p>Distance from Chandigarh: ~240 km / ~5 hours</p>
        <p>McLeodganj sits above Dharamshala and is one of the most visited destinations from Chandigarh for a reason: it's beautiful, culturally interesting, has great food, and is close enough for a weekend trip without feeling rushed.</p>
        <p>The Triund Trek is the highlight for most student groups — a 9 km trail that takes you above the treeline to a ridge with views of the Dhauladhar range. It's challenging but doable in a day.</p>
        <p>Best for: Groups that want a mix of culture, food, and light trekking, anyone who hasn't been to Himachal before.</p>
        <p>Budget: ₹4,000-₹6,500 per person for 2-3 days.</p>

        <h2>How to make any of these trips actually happen</h2>
        <p>The two things that stop most college trips from actually happening are logistics and parents.</p>
        <p>On the logistics side: planning transport, stay, food, and activities separately for a group of 10-15 people is genuinely complicated — and someone always ends up doing all the work while everyone else just shows up.</p>
        <p>On the parents side: a lot of students — especially girls — face real pushback at home about overnight travel, staying somewhere unfamiliar, or travelling without a responsible adult in the group.</p>
        <p>Ghumi Ghumi is built specifically to solve both problems. We organise student trips with certified trip leaders, structured itineraries, and an optional Parent Portal so parents have the information they need to feel comfortable saying yes.</p>
        <p><a href="/trips">See all upcoming student trips →</a></p>
        <p><a href="/safety">How we handle safety →</a></p>

        <h2>Frequently asked questions</h2>
        <dl>
          <dt><strong>What is the cheapest college trip from Chandigarh?</strong></dt>
          <dd>Kasauli is the most affordable — a organised day out starts from ₹1,899 per person including transport and a trip leader. For overnight trips, Shimla-Kufri starts from ₹3,499 per person including transport, stay, and meals.</dd>
          <dt><strong>Which college trip from Chandigarh is best for a first-time trip with friends?</strong></dt>
          <dd>Kasauli for a day trip or Shimla-Kufri for an overnight trip. Both are close, well-connected, and easy to navigate as a first group trip.</dd>
          <dt><strong>Are these trips suitable for girls whose parents are strict about overnight travel?</strong></dt>
          <dd>Yes — Ghumi Ghumi organises structured group trips with certified trip leaders and offers a Parent Portal so parents can access trip details and trip leader information. Many female students have used this to get parental approval for overnight trips. For students who can only do day trips, Kasauli is a great option.</dd>
        </dl>
      </article>
    `,
  },
  "blog/safe-trips-for-female-students-india": {
    title: "Safe Trips for Female Students in India | Organised Group Travel | Ghumi Ghumi",
    ogTitle: "Safe Trips for Female Students in India | Ghumi Ghumi",
    description: "Planning a trip as a female student in India? Here's how organised group travel works, what to look for in a trip, and how to address your parents' concerns before you go.",
    image: `${DOMAIN}/og-blog-female-safety.jpg`,
    heading: "Safe trips for female students in India — what actually makes a trip safer, and what to look for",
    subheading: "",
    datePublished: "2026-09-07",
    faqs: [
      {
        q: "Is it safe for female college students to travel in groups in India?",
        a: "Group travel with a structured itinerary, verified accommodation, and a certified trip leader is significantly safer than unplanned travel. The key is knowing who is accountable for the group and having an emergency contact in place. Ghumi Ghumi organises student trips specifically with this structure."
      },
      {
        q: "How do I get my parents to approve an overnight trip?",
        a: "Show them the plan — the itinerary, accommodation details, trip leader information, and a contact number for the organiser. If you're travelling with Ghumi Ghumi, the Parent Portal lets your parents access this information directly. For parents who aren't comfortable with overnight trips yet, starting with a day trip builds trust."
      },
      {
        q: "Does Ghumi Ghumi organise trips only for female students?",
        a: "No — Ghumi Ghumi organises co-ed student group trips. Many of our travellers are female students travelling with a mixed friend group. The Parent Portal and trip leader structure is designed to give parents confidence regardless of the group's composition."
      }
    ],
    content: `
      <article>
        <p>A lot of female college students in India want to travel with friends but face extra hurdles — parents who aren't comfortable with overnight trips, concerns about safety, or just not knowing which travel options are actually trustworthy.</p>
        <p>This post is for students in that situation. Not generic travel advice for adult women solo travellers — specifically for college students travelling in groups, often for the first time, navigating both the trip and the conversation at home.</p>

        <h2>What makes a student trip safer — and what doesn't</h2>
        <p>"Safe" is one of those words that gets used a lot in travel marketing without meaning much. So let's be specific about what actually reduces risk on a student group trip.</p>

        <h3>Things that genuinely help:</h3>
        <ul>
          <li>A certified trip leader who is accountable for the group — not just a friend who "organised" the WhatsApp group</li>
          <li>A structured itinerary so everyone knows where they're going and when</li>
          <li>Verified accommodation — an actual hotel or hostel with a name, address, and booking confirmation, not a random place found on the day</li>
          <li>Emergency contact available throughout the trip — someone who picks up the phone if something goes wrong</li>
          <li>A group of known, verified students — not strangers you met through a travel forum</li>
        </ul>

        <h3>Things that don't help as much as people think:</h3>
        <ul>
          <li>A very large group — bigger isn't always safer, especially if there's no one actually responsible for it</li>
          <li>"We'll figure it out when we get there" planning — unplanned trips create situations that planned trips avoid</li>
          <li>Relying on a group chat instead of an actual emergency contact or trip leader</li>
        </ul>

        <h2>The parent conversation — what actually works</h2>
        <p>For most female students, the bigger challenge isn't the trip itself — it's getting permission to go.</p>
        <p>Parents who say no to overnight travel usually have specific concerns, not a blanket objection to travel. The most common ones:</p>
        <ul>
          <li>They don't know who's running the trip</li>
          <li>They don't know where you're staying</li>
          <li>They're worried there's no responsible adult in the group</li>
          <li>They've heard about things going wrong on student trips</li>
        </ul>
        <p>Each of these can be addressed — but only if you address the actual concern, not just repeat "it'll be fine."</p>
        <p>Showing parents a real itinerary, a verified accommodation, a trip leader's name and contact, and a way to reach the organiser if something happens — that's the conversation that moves the needle.</p>
        <p><a href="/blog/how-to-convince-parents-for-college-trip">How to convince your parents for a college trip →</a></p>

        <h2>How Ghumi Ghumi approaches female student safety</h2>
        <p>Ghumi Ghumi organises student group trips with certified trip leaders, structured itineraries, and verified accommodation. The Parent Portal is an optional feature students can share with their parents — it gives them access to the trip details, itinerary, and trip leader information.</p>
        <p>It's not a tracking tool. It's a transparency tool — designed to give parents enough information to feel comfortable, without turning the trip into something uncomfortable for the student.</p>
        <p>A lot of our female travellers have told us that sharing the Parent Portal with their parents was what finally got them a yes — not because their parents could monitor them, but because they could see who was responsible and what the plan was.</p>
        <p><a href="/safety">See how the Parent Portal works →</a></p>

        <h2>What to check before booking any student trip</h2>
        <p>Whether you book with Ghumi Ghumi or anyone else, here's what to verify before you pay:</p>
        <ul>
          <li>Is there a named, contactable person running the trip — not just a WhatsApp number?</li>
          <li>Is the accommodation confirmed in advance with a real address?</li>
          <li>Is there a written itinerary you can share with your parents?</li>
          <li>Is there an emergency contact number for the duration of the trip?</li>
          <li>Are there real reviews or testimonials from students who've done the trip before?</li>
        </ul>
        <p>If the answer to most of these is no — it doesn't mean the trip won't be fine. But it means you're taking on more risk than you need to.</p>

        <h2>Destinations that work well for female student groups from North India</h2>
        <p>For student groups from Chandigarh and surrounding areas:</p>
        <ul>
          <li>Kasauli — easy day trip, calm destination, no overnight stay needed</li>
          <li>Shimla + Kufri — popular overnight trip, well-connected, good infrastructure</li>
          <li>McLeodganj — cultural, safe reputation, good for a first overnight group trip</li>
          <li>Bir Billing — adventure focus, smaller crowds, good for groups that want something different from the usual hill stations</li>
        </ul>
        <p><a href="/trips">See current student trips from Chandigarh →</a></p>

        <h2>Frequently asked questions</h2>
        <dl>
          <dt><strong>Is it safe for female college students to travel in groups in India?</strong></dt>
          <dd>Group travel with a structured itinerary, verified accommodation, and a certified trip leader is significantly safer than unplanned travel. The key is knowing who is accountable for the group and having an emergency contact in place. Ghumi Ghumi organises student trips specifically with this structure.</dd>
          <dt><strong>How do I get my parents to approve an overnight trip?</strong></dt>
          <dd>Show them the plan — the itinerary, accommodation details, trip leader information, and a contact number for the organiser. If you're travelling with Ghumi Ghumi, the Parent Portal lets your parents access this information directly. For parents who aren't comfortable with overnight trips yet, starting with a day trip builds trust.</dd>
          <dt><strong>Does Ghumi Ghumi organise trips only for female students?</strong></dt>
          <dd>No — Ghumi Ghumi organises co-ed student group trips. Many of our travellers are female students travelling with a mixed friend group. The Parent Portal and trip leader structure is designed to give parents confidence regardless of the group's composition.</dd>
        </dl>
      </article>
    `,
  },
  "blog/kasauli": {
    title: "Kasauli Day Out from Chandigarh — What to Expect (Honest Student Take)",
    description: "Planning a Kasauli day trip from Chandigarh? Here's what the place is actually like, what to do, and why it works perfectly as a college day out — even if your parents are strict about overnight trips.",
    image: `${DOMAIN}/og-kasauli.jpg`,
    heading: "Kasauli Day Out from Chandigarh — What to Expect (Honest Student Take)",
    subheading: "An honest student take on pine trails, day trip curfews, and getting parental approval.",
    content: `
      <article>
        <p>Kasauli doesn't look like much on the map. It's a small hill station in Himachal — quieter than Shimla, less crowded than Manali, not the kind of place that goes viral on Instagram every other week.</p>
        <p>That's actually why it works so well for a college day trip.</p>

        <h2>Getting there from Chandigarh</h2>
        <p>It's about 1.5 to 2 hours by road depending on traffic. Close enough that you're not spending half the day just travelling. Far enough that it genuinely feels like you've escaped.</p>

        <h2>What's actually there</h2>
        <p>The main things to do in Kasauli:</p>
        <ul>
          <li><strong>Gilbert Nature Trail</strong> — An easy walk through pine and oak forest. It's peaceful, it's pretty, and it doesn't require any trekking experience. Good for a group that just wants to walk, talk, and take decent photos without it feeling like a workout.</li>
          <li><strong>Manki Point</strong> — The highest point in Kasauli. Views of the Shivalik hills and, on a clear day, parts of Chandigarh. Worth the walk up.</li>
          <li><strong>Christ Church and the cantonment area</strong> — Old colonial architecture, quiet lanes, the kind of place that looks good in photos without trying too hard.</li>
          <li><strong>The market</strong> — Small, local, nothing fancy. Good for chai and snacks.</li>
        </ul>

        <h2>Why it works as a student day trip</h2>
        <p>Kasauli has a curfew for visitors after sunset — which means it's naturally a day trip destination. You're not staying overnight, which makes it easier to get parental approval, fits within most college hostel curfews, and keeps the whole thing simple to plan.</p>
        <p>It's a good first trip for groups where some people have never really travelled with friends before, or where parents are on the fence about letting them go.</p>

        <h2>What to keep in mind</h2>
        <ul>
          <li>Carry cash — not everything in Kasauli accepts UPI or cards</li>
          <li>Wear comfortable shoes — the trails are easy but you'll be walking</li>
          <li>It can get cold even in September, especially at higher points — carry a light jacket</li>
          <li>Entry to certain parts of the cantonment area requires ID proof</li>
        </ul>

        <h2>The honest take</h2>
        <p>Kasauli isn't going to be the most thrilling trip you ever take. But it's calm, it's easy, it's beautiful in a quiet way, and it's the kind of place where you actually get to talk to your friends without the chaos of a bigger destination. Sometimes that's exactly what a college trip should be.</p>
        <p>If you're looking at doing this with a group — Ghumi Ghumi runs organised day outs to Kasauli from Chandigarh with transport, a trip leader, and the option to share trip details with parents through the Parent Portal.</p>

        <p><a href="/trips/kasauli-day-out-27-sep">See the Kasauli Day Out trip →</a></p>
      </article>
    `,
  },
  "blog/spiti": {
    title: "Surviving Spiti Valley on a College Budget: Stargazing & High Passes",
    description: "12 Days across India's high-altitude middle land. An authentic university student expedition story.",
    image: `${DOMAIN}/og-cover.jpg`,
    heading: "Zero Network Bars, Infinite Stars: An Expedition Beyond Comfort",
    subheading: "Spiti Valley, Himachal Pradesh • 12 Days",
    content: `
      <article>
        <p>Most college trips end at an overcrowded hill station mall road. Spiti is entirely different—it is where you test your limits, disconnect from endless social media feeds, and discover what teamwork really feels like. Climbing up through Rohtang and Kunzum Pass at 15,000 feet, you enter a stark, high-altitude desert where centuries-old monasteries cling to impossibly sheer cliffs.</p>
        <p>Staying in local homestays in Kaza and Langza, warming our hands over wood-fired bukhari heaters, and staring up at the Milky Way stretching across pitch-black skies changes your perspective. It taught our crew resilience, minimalism, and the power of true peer community. With Ghumi Ghumi expedition captains constantly monitoring trail conditions and emergency oxygen kits on hand, we had the confidence to push our boundaries safely.</p>
      </article>
    `,
  },
  "blog/kerala": {
    title: "Floating Through Kerala: Why Every College Crew Needs a Backwaters Getaway",
    description: "7 Days of sunsets, palm canals, and coastal feasts. A celebratory post-graduation student journey.",
    image: `${DOMAIN}/og-cover.jpg`,
    heading: "Trading Exam Books for Houseboat Decks and Coconut Groves",
    subheading: "Alleppey & Kochi, Kerala • 7 Days",
    content: `
      <article>
        <p>After wrapping up our final semester exams, our college gang wanted water, great food, and unhurried mornings. Flying south into Kochi, we traded textbook stress for slow-moving houseboats drifting through Alleppey’s maze of green canals and coconut palm lagoons.</p>
        <p>Days were spent cycling through quiet coastal villages, cheering at local canoe boat races, and eating hot parottas and spicy curry on fresh banana leaves. Ghumi Ghumi’s student-first travel model meant our group bonded naturally with university travellers from across India. It was safe, affordable, and the exact celebratory send-off our graduation crew deserved.</p>
      </article>
    `,
  },
  "privacy-policy": {
    title: "Privacy Policy",
    description: "Ghumi Ghumi student privacy policy and data security standards.",
    image: `${DOMAIN}/og-cover.jpg`,
    heading: "Privacy Policy",
    subheading: "How we protect student and parent information.",
    content: "<p>Ghumi Ghumi is committed to protecting the privacy and security of our student travellers and parents. Emergency contact numbers and travel details are strictly safeguarded.</p>",
  },
  "terms-of-service": {
    title: "Terms of Service",
    description: "Official terms and conditions for Ghumi Ghumi expeditions and bookings.",
    image: `${DOMAIN}/og-cover.jpg`,
    heading: "Terms of Service",
    subheading: "Expedition booking terms and student safety guidelines.",
    content: "<p>Review our student travel policies, booking terms, cancellation policies, and trek code of conduct.</p>",
  },
};

// Organization JSON-LD schema
const ORGANIZATION_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "TravelAgency",
  "name": "Ghumi Ghumi",
  "alternateName": "TheGhumiGhumi",
  "url": "https://theghumighumi.in",
  "logo": "https://theghumighumi.in/logo.svg",
  "image": DEFAULT_OG_IMAGE,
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
};

// Safety FAQ schema for homepage and safety page
const FAQ_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [
    {
      "@type": "Question",
      "name": "Who is responsible for the group during a trip?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Every trip has a certified trip leader who is responsible for the group. Their details are available through the trip information and, where applicable, via the Parent Portal."
      }
    },
    {
      "@type": "Question",
      "name": "Can my parents see where I am during the trip?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "The Parent Portal gives parents access to trip details, itinerary, and trip leader information. It is not a live GPS tracker — it's a transparency tool designed to give parents confidence in the trip."
      }
    },
    {
      "@type": "Question",
      "name": "Is Ghumi Ghumi suitable for girls travelling without family?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Yes. Our trips are organised group experiences with certified trip leaders and structured itineraries. Many of our travellers are female students travelling with friends for the first time."
      }
    },
    {
      "@type": "Question",
      "name": "What happens in an emergency during a trip?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Trip leaders are trained for emergency response and have support access throughout the trip. Emergency contact details are always shared with students before departure."
      }
    }
  ]
};

function createTripSchema(slug, trip) {
  // Compliant Schema: TouristTrip schema for student travel expeditions
  return {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    "@id": `${DOMAIN}/trips/${slug}#trip`,
    "name": trip.name,
    "description": trip.metaDescription || trip.description,
    "touristType": "Student Travellers",
    "image": trip.image,
    "provider": {
      "@type": "TravelAgency",
      "name": "Ghumi Ghumi",
      "url": DOMAIN
    },
    "offers": {
      "@type": "Offer",
      "price": trip.price,
      "priceCurrency": "INR",
      "availability": "https://schema.org/InStock",
      "url": `${DOMAIN}/trips/${slug}`
    }
  };
}

/**
 * Enriches a pristine HTML string with per-route SEO tags, canonical, 1200x630 OG, and JSON-LD
 */
function enrichHtml(pristineHtml, route) {
  const isTrip = route.startsWith("trips/");
  const slug = isTrip ? route.replace("trips/", "") : "";
  const trip = isTrip && TRIP_METADATA[slug] ? TRIP_METADATA[slug] : null;
  const routeData = ROUTE_CONTENT[route] || null;

  const title = trip
    ? trip.title
    : routeData
    ? (routeData.title.includes("Ghumi Ghumi") ? routeData.title : `${routeData.title} | Ghumi Ghumi`)
    : `${route.charAt(0).toUpperCase() + route.slice(1)} | Ghumi Ghumi`;

  const ogTitle = trip
    ? trip.title
    : routeData && routeData.ogTitle
    ? routeData.ogTitle
    : title;

  const description = trip
    ? trip.metaDescription
    : routeData
    ? routeData.description
    : "Ghumi Ghumi organises affordable student trips across India. Structured group travel, certified trip leaders, and an optional Parent Portal.";

  const image = trip ? trip.image : (routeData && routeData.image ? routeData.image : DEFAULT_OG_IMAGE);
  const canonicalUrl = route ? `${DOMAIN}/${route}` : DOMAIN;

  let html = pristineHtml;

  // Replace Title
  if (html.includes("<title>")) {
    html = html.replace(/<title>.*?<\/title>/i, `<title>${title}</title>`);
  } else {
    html = html.replace("</head>", `<title>${title}</title></head>`);
  }

  // Schema generation
  let schemaBlock = "";
  if (route === "") {
    schemaBlock = `<script type="application/ld+json">${JSON.stringify(ORGANIZATION_SCHEMA)}</script>\n<script type="application/ld+json">${JSON.stringify(FAQ_SCHEMA)}</script>`;
  } else if (route === "safety") {
    schemaBlock = `<script type="application/ld+json">${JSON.stringify(ORGANIZATION_SCHEMA)}</script>\n<script type="application/ld+json">${JSON.stringify(FAQ_SCHEMA)}</script>`;
  } else if (trip) {
    schemaBlock = `<script type="application/ld+json">${JSON.stringify(createTripSchema(slug, trip))}</script>`;
  } else if (routeData && routeData.faqs) {
    const articleSchema = {
      "@context": "https://schema.org",
      "@type": "Article",
      "headline": routeData.heading || routeData.title,
      "description": description,
      "image": [image],
      "datePublished": routeData.datePublished || "2026-09-07",
      "dateModified": routeData.dateModified || routeData.datePublished || "2026-09-07",
      "mainEntityOfPage": {
        "@type": "WebPage",
        "@id": canonicalUrl
      },
      "author": {
        "@type": "Organization",
        "name": "Ghumi Ghumi",
        "url": DOMAIN
      },
      "publisher": {
        "@type": "Organization",
        "name": "Ghumi Ghumi",
        "logo": {
          "@type": "ImageObject",
          "url": `${DOMAIN}/favicon-192x192.png`
        }
      }
    };

    const faqSchema = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": routeData.faqs.map((f) => ({
        "@type": "Question",
        "name": f.q,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": f.a
        }
      }))
    };

    schemaBlock = `<script type="application/ld+json">${JSON.stringify(articleSchema)}</script>\n<script type="application/ld+json">${JSON.stringify(faqSchema)}</script>`;
  }

  // Primary Meta & Open Graph bundle
  const metaTags = `
    <!-- Primary Meta Tags -->
    <meta name="description" content="${description}">
    <link rel="canonical" href="${canonicalUrl}">

    <!-- Open Graph / WhatsApp / Facebook -->
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="Ghumi Ghumi">
    <meta property="og:url" content="${canonicalUrl}">
    <meta property="og:title" content="${ogTitle}">
    <meta property="og:description" content="${description}">
    <meta property="og:image" content="${image}">
    <meta property="og:image:secure_url" content="${image}">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:type" content="image/jpeg">

    <!-- Twitter Card -->
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:url" content="${canonicalUrl}">
    <meta name="twitter:title" content="${ogTitle}">
    <meta name="twitter:description" content="${description}">
    <meta name="twitter:image" content="${image}">

    ${schemaBlock}
  `;

  // Inject visible content inside #root for crawlers without JavaScript
  let visibleContent = "";
  if (trip) {
    visibleContent = `
      <main style="padding: 2rem; max-width: 900px; margin: auto; font-family: system-ui, -apple-system, sans-serif;">
        <header>
          <h1>${trip.name} ${trip.duration} Student Trip from ${trip.originCity}</h1>
          <p><strong>Destination:</strong> ${trip.destination}</p>
          <p><strong>Duration:</strong> ${trip.duration}</p>
          <p><strong>Starting Price:</strong> ₹${trip.price}</p>
        </header>
        <section>
          <h2>About this trip</h2>
          ${(trip.aboutParagraphs || [trip.description]).map((p) => `<p>${p}</p>`).join("\n          ")}
          <h3>Inclusions</h3>
          <ul>${trip.inclusions.map((i) => `<li>${i}</li>`).join("")}</ul>

          <h3>Will your parents approve this trip?</h3>
          <p>Ghumi Ghumi's Parent Portal lets you share trip details, the itinerary, and trip leader information with your parents — so they have what they need to say yes.</p>
          <p><a href="/safety">How we handle safety →</a></p>

          <h3>Is this trip suitable for female students?</h3>
          <p>Yes. This is an organised group trip with a certified trip leader, structured itinerary, and verified accommodation. Many of our travellers are female students travelling with friends. The Parent Portal is available for students who want to share trip details with their parents.</p>
          <p><a href="/safety">Read more about how we approach student safety →</a></p>
        </section>
      </main>
    `;
  } else if (routeData) {
    visibleContent = `
      <main style="padding: 2rem; max-width: 900px; margin: auto; font-family: system-ui, -apple-system, sans-serif;">
        <header>
          <span style="font-size: 0.85rem; text-transform: uppercase; font-weight: 600; color: #15803d; letter-spacing: 0.05em;">Student Travel Guide</span>
          <h1 style="margin-top: 0.5rem; line-height: 1.25;">${routeData.heading}</h1>
          ${routeData.subheading ? `<p style="font-size: 1.1rem; color: #4b5563;"><strong>${routeData.subheading}</strong></p>` : ""}
          ${image ? `<div style="margin: 1.5rem 0; border-radius: 1rem; overflow: hidden; max-height: 480px;"><img src="${image}" alt="${routeData.heading}" style="width: 100%; height: 100%; object-fit: cover;" /></div>` : ""}
        </header>
        ${routeData.content}
      </main>
    `;
  }

  // Remove <noscript> warning so crawlers only see pure semantic content
  html = html.replace(/<noscript>[\s\S]*?<\/noscript>/gi, "");

  if (visibleContent) {
    html = html.replace(/<div id="root">[\s\S]*?<\/div>/, `<div id="root">${visibleContent}</div>`);
  }

  return html.replace("</head>", `${metaTags}\n</head>`);
}

/**
 * Saves HTML snapshot to build/<route>/index.html
 */
function savePrerenderedFile(route, html) {
  const targetDir = route ? path.join(BUILD_DIR, route) : BUILD_DIR;
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }
  const filePath = path.join(targetDir, "index.html");
  fs.writeFileSync(filePath, html, "utf8");
  console.log(`[Prerender] Saved: ${path.relative(BUILD_DIR, filePath)}`);

  if (route === "") {
    const homeDir = path.join(BUILD_DIR, "home");
    if (!fs.existsSync(homeDir)) {
      fs.mkdirSync(homeDir, { recursive: true });
    }
    fs.writeFileSync(path.join(homeDir, "index.html"), html, "utf8");
    console.log(`[Prerender] Saved alias: home/index.html`);
  }
}

function cleanHtml(rawHtml) {
  let cleaned = rawHtml;
  // Reset #root back to empty container
  cleaned = cleaned.replace(/<div id="root">[\s\S]*?<\/div>/, '<div id="root"></div>');
  // Remove any template meta description, canonical, OG, and Twitter tags
  cleaned = cleaned.replace(/<meta name="description" content="[^"]*"\s*\/?>\s*/gi, "");
  cleaned = cleaned.replace(/<link rel="canonical" href="[^"]*"\s*\/?>\s*/gi, "");
  cleaned = cleaned.replace(/<!-- Primary Meta Tags -->[\s\S]*?(?=<script|<\/head>)/gi, "");
  // Remove any preloaded images to avoid unused preload warnings across sub-pages
  cleaned = cleaned.replace(/<link[^>]*rel="preload"[^>]*as="image"[^>]*\/?>\s*/gi, "");
  // Remove any leftover duplicate schema scripts
  cleaned = cleaned.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/gi, "");
  // Remove any third-party development scripts (Emergent, PostHog, array.js)
  cleaned = cleaned.replace(/<script[^>]*src="[^"]*emergent[^"]*"[^>]*><\/script>/gi, "");
  cleaned = cleaned.replace(/<script[^>]*>[\s\S]*?posthog[\s\S]*?<\/script>/gi, "");
  // Strip empty lines
  cleaned = cleaned.replace(/^\s*[\r\n]+/gm, "");
  return cleaned;
}

/**
 * Main execution
 */
async function main() {
  console.log("=== THEGHUMIGHUMI SEO PRE-RENDERING PIPELINE ===");

  if (!fs.existsSync(BUILD_DIR)) {
    console.error(`[Prerender] Error: Build directory not found at ${BUILD_DIR}. Run 'npm run build' first.`);
    process.exit(1);
  }

  // Copy robots.txt and all social share cards from public/ to build/
  const filesToCopy = [
    "robots.txt",
    "sitemap.xml",
    "favicon.ico",
    "favicon.png",
    "favicon-48x48.png",
    "favicon-96x96.png",
    "favicon-192x192.png",
    "apple-touch-icon.png",
    "og-cover.jpg",
    "og-shimla.jpg",
    "og-kasauli.jpg",
    "og-safety.jpg",
    "og-blog-parents.jpg",
    "og-blog-chandigarh.jpg",
    "og-blog-female-safety.jpg"
  ];
  for (const f of filesToCopy) {
    const src = path.join(PUBLIC_DIR, f);
    const dest = path.join(BUILD_DIR, f);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, dest);
    }
  }
  console.log("[Prerender] Synced robots, sitemap, and branded OG assets to build/");

  // Generate XML Sitemap
  await generateSitemap();

  // Read and clean template once into memory
  const pristineTemplatePath = path.join(BUILD_DIR, "index.html");
  const rawHtml = fs.readFileSync(pristineTemplatePath, "utf8");
  const pristineHtml = cleanHtml(rawHtml);

  // Determine all routes to snapshot
  const tripSlugs = Object.keys(TRIP_METADATA);
  const allRoutes = [
    ...Object.keys(ROUTE_CONTENT),
    ...tripSlugs.map((s) => `trips/${s}`),
  ];

  console.log(`[Prerender] Pre-rendering ${allRoutes.length} routes...`);

  for (const route of allRoutes) {
    const enriched = enrichHtml(pristineHtml, route);
    savePrerenderedFile(route, enriched);
  }

  console.log("=== SEO PRE-RENDERING COMPLETE ===");
}

main().catch((err) => {
  console.error("[Prerender] Unexpected error:", err);
  process.exit(0);
});
