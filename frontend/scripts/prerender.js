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
      "Shimla + Kufri in 2 days — it's one of the most popular student trips from Chandigarh, and honestly it makes sense. Close enough that you're not wasting half the trip just travelling, far enough that it actually feels like a getaway.",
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
  "kasauli-day-out-16aug": {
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
          <li><strong><a href="/trips/kasauli-day-out-16aug">Kasauli Day Out 1 Day Student Trip from Chandigarh</a>:</strong> From ₹1,899. Quick drive up, Gilbert Trail nature walk, heritage spots, snacks, and back before curfew.</li>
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
        <p>Travelling as a student comes with real concerns — for you and for your parents. Ghumi Ghumi is built around addressing those concerns without taking away the experience.</p>
        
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

        <p><a href="/trips/kasauli-day-out-16aug">See the Kasauli Day Out trip →</a></p>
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
  // Compliant Schema: NO fabricated review count or rating
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "TouristTrip",
        "@id": `${DOMAIN}/trips/${slug}#trip`,
        "name": trip.name,
        "description": trip.description,
        "touristType": "Student Travellers",
        "image": trip.image,
        "offers": {
          "@type": "Offer",
          "price": trip.price,
          "priceCurrency": "INR",
          "availability": "https://schema.org/InStock",
          "url": `${DOMAIN}/trips/${slug}`
        }
      },
      {
        "@type": "Product",
        "@id": `${DOMAIN}/trips/${slug}#product`,
        "name": trip.name,
        "description": trip.description,
        "image": trip.image,
        "brand": {
          "@type": "Brand",
          "name": "Ghumi Ghumi"
        },
        "offers": {
          "@type": "Offer",
          "price": trip.price,
          "priceCurrency": "INR",
          "availability": "https://schema.org/InStock",
          "url": `${DOMAIN}/trips/${slug}`
        }
      }
    ]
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
    schemaBlock = `<script type="application/ld+json">${JSON.stringify(ORGANIZATION_SCHEMA)}</script>`;
  } else if (route === "safety") {
    schemaBlock = `<script type="application/ld+json">${JSON.stringify(ORGANIZATION_SCHEMA)}</script>\n<script type="application/ld+json">${JSON.stringify(FAQ_SCHEMA)}</script>`;
  } else if (trip) {
    schemaBlock = `<script type="application/ld+json">${JSON.stringify(createTripSchema(slug, trip))}</script>`;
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
          <p><a href="/safety">Travelling as a group with female students? See how we handle safety →</a></p>
        </section>
      </main>
    `;
  } else if (routeData) {
    visibleContent = `
      <main style="padding: 2rem; max-width: 900px; margin: auto; font-family: system-ui, -apple-system, sans-serif;">
        <header>
          <h1>${routeData.heading}</h1>
          <p><strong>${routeData.subheading}</strong></p>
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
}

function cleanHtml(rawHtml) {
  let cleaned = rawHtml;
  // Reset #root back to empty container
  cleaned = cleaned.replace(/<div id="root">[\s\S]*?<\/div>/, '<div id="root"></div>');
  // Remove any template meta description, canonical, OG, and Twitter tags
  cleaned = cleaned.replace(/<meta name="description" content="[^"]*"\s*\/?>\s*/gi, "");
  cleaned = cleaned.replace(/<link rel="canonical" href="[^"]*"\s*\/?>\s*/gi, "");
  cleaned = cleaned.replace(/<!-- Primary Meta Tags -->[\s\S]*?(?=<script|<\/head>)/gi, "");
  // Remove any leftover duplicate schema scripts
  cleaned = cleaned.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/gi, "");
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
    "og-safety.jpg"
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
