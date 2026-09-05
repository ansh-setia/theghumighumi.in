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
    name: "Shimla-Kufri (2D/1N)",
    destination: "Shimla & Kufri, Himachal Pradesh",
    duration: "2D / 1N",
    price: 3499,
    description: "A high-altitude student expedition across colonial ridge trails, pine forests, and alpine cedar glades.",
    image: `${DOMAIN}/og-shimla.jpg`,
    inclusions: [
      "AC Semi-Sleeper Volvo travel",
      "Stay in deluxe mountain resort",
      "All meals included (Breakfast & Dinner)",
      "Local guided tour & bonfire night",
      "Certified trek leader & 24/7 safety response"
    ],
  },
  "kasauli-day-out-16aug": {
    name: "Kasauli Day Out - 16Aug",
    destination: "Kasauli, Himachal Pradesh",
    duration: "1 Day",
    price: 1899,
    description: "A day-long exploration of heritage pine forest nature walks, Christ Church, and Gilbert Trail.",
    image: `${DOMAIN}/og-kasauli.jpg`,
    inclusions: [
      "Comfortable round-trip AC transportation",
      "Guided nature walk on Gilbert Trail",
      "Evening snacks & refreshments",
      "Certified trek leader support"
    ],
  },
};

// Route-specific content catalog (student-voiced, keyword-rich)
const ROUTE_CONTENT = {
  "": {
    title: "Students Explore Freely, Parents Stay Connected",
    description: "Curated student journeys where freedom finds reassurance. Safe, verified expeditions for university students with live parent tracking and 24/7 emergency response.",
    image: `${DOMAIN}/og-cover.jpg`,
    heading: "Students Explore Freely, Parents Stay Connected.",
    subheading: "India's First Curated Student Travel Platform.",
    content: `
      <section>
        <p>Curated student journeys where freedom finds reassurance. Trusted by 500+ university student travellers across India with verified 24/7 emergency response center access and real-time parent GPS portal.</p>
        
        <h2>Featured Student Expeditions</h2>
        <ul>
          <li><strong>Shimla-Kufri Expedition (2D / 1N):</strong> From ₹3,499. High-altitude mountain retreat across colonial ridge trails, deluxe resort stay, Volvo travel, and alpine bonfires.</li>
          <li><strong>Kasauli Day Out (1 Day):</strong> From ₹1,899. Pine forest nature walks on Gilbert Trail, heritage views, and college crew day trips.</li>
        </ul>

        <h2>Why University Students & Parents Choose Ghumi Ghumi</h2>
        <ul>
          <li><strong>24/7 Response Center:</strong> Live operations desk continuously monitoring route status, weather, and transport milestones.</li>
          <li><strong>The Parent Portal:</strong> Secure access for parents with live GPS check-ins, accommodation contact details, and direct trek captain communication.</li>
          <li><strong>Female Traveller Safety:</strong> Strict zero-tolerance harassment codes, verified stays, gender-segregated dorm options, and female trek marshals.</li>
          <li><strong>Verified Peer Community:</strong> Travel exclusively with verified university students from colleges across India.</li>
          <li><strong>Transparent Student Pricing:</strong> Early bird rates and quad/triple/double sharing options with no hidden booking fees.</li>
        </ul>

        <h2>Frequently Asked Questions</h2>
        <dl>
          <dt><strong>How does Ghumi Ghumi ensure student safety on trips?</strong></dt>
          <dd>Every expedition includes certified trek leaders trained in Wilderness First Aid, 24/7 medical response desk access, vetted accommodations, and our proprietary Parent Portal.</dd>
          <dt><strong>Can parents track students during the journey?</strong></dt>
          <dd>Yes. Parents receive a secure login code to view live milestone check-ins, accommodation details, and direct contact with trip leaders.</dd>
          <dt><strong>Who travels on Ghumi Ghumi trips?</strong></dt>
          <dd>Our expeditions are curated exclusively for university students and young adults seeking verified, safe community travel experiences across India.</dd>
        </dl>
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
          <li><strong>Shimla-Kufri (2D/1N):</strong> From ₹3,499. High-altitude mountain retreat across colonial trails and alpine glades.</li>
          <li><strong>Kasauli Day Out:</strong> From ₹1,899. Pine forest nature walks, Gilbert Trail, and heritage churches.</li>
        </ul>
      </section>
    `,
  },
  "safety": {
    title: "Student Travel Safety & Parent Portal",
    description: "Learn how Ghumi Ghumi ensures 100% student safety across India with 24/7 emergency response, female-friendly security, certified trek leaders, and real-time Parent GPS portal.",
    image: `${DOMAIN}/og-safety.jpg`,
    heading: "Where Student Freedom Meets Total Reassurance",
    subheading: "Our 4 Pillars of Student Travel Safety & Parent Transparency",
    content: `
      <section>
        <p>We built Ghumi Ghumi so university students can explore India fearlessly while parents enjoy complete peace of mind. Every journey is engineered with medical backups, verified leaders, and real-time connectivity.</p>
        
        <h2>Our 4 Pillars of Student Safety</h2>
        <ol>
          <li><strong>Female Traveller Safety & Vetted Peers:</strong> Over 45% of our travellers are young women. We enforce strict anti-harassment codes, vetted female-friendly stays, gender-separated rooms, and verified college ID checks.</li>
          <li><strong>24/7 Operations Desk & Emergency Response:</strong> Our operations team tracks every vehicle and trail milestone with on-call medical response partners in Shimla, Manali, Rishikesh, and Delhi.</li>
          <li><strong>The Dedicated Parent Portal:</strong> Live journey milestones, hotel contact numbers, trip leader phone numbers, and daily photo check-ins accessible via a private Parent Access Code.</li>
          <li><strong>Certified Mountain Leaders & First Aid:</strong> Trek captains carry Wilderness First Aid kits, pulse oximeters, and emergency medication.</li>
        </ol>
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
    title: "Why Kasauli is the Ultimate Weekend Reset from College Burnout",
    description: "A student guide to pine trails, roadside maggi, and escaping semester exams in the Shivalik hills.",
    image: `${DOMAIN}/og-kasauli.jpg`,
    heading: "Ditching Semester Stress for Pine Forests and Ridge Sunsets",
    subheading: "A Student's Guide to Kasauli • 3 Days",
    content: `
      <article>
        <p>Between back-to-back 8:30 AM lectures, assignment deadlines, and hostel food fatigue, there comes a point in the semester where your brain simply begs for an exit. That’s how five of us ended up booking the Ghumi Ghumi weekend escape to Kasauli. Just four hours from Chandigarh and Delhi, the moment the bus hit the pine-covered bends of the Shivalik hills, the campus noise completely melted away.</p>
        <p>We spent mornings hiking the dirt tracks of Gilbert Nature Trail—watching the morning mist roll over deep green valleys—and evenings huddled around roadside stalls sipping steaming adrak chai and sharing honest life stories. With vetted group stays, certified trek captains handling every detail, and our parents relaxed thanks to live updates on the Parent Portal, we had zero anxiety. If you need a pocket-friendly weekend to recharge your mental battery with good humans, Kasauli is it.</p>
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
    content: "<p>Ghumi Ghumi is committed to protecting the privacy and security of our student travellers and parents. Emergency contact numbers and GPS location data are strictly safeguarded.</p>",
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
  "description": "India's First Curated Student Travel Platform. Safe, verified expeditions for university students with live parent tracking and 24/7 emergency response.",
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
      "name": "How does Ghumi Ghumi ensure student safety on trips?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Every Ghumi Ghumi expedition includes certified trek leaders, 24/7 medical response access, vetted accommodation, and an exclusive Parent Portal with real-time GPS check-ins and photo updates."
      }
    },
    {
      "@type": "Question",
      "name": "Can parents track students during the trip?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Yes. Parents receive a secure login code to our dedicated Parent Portal, which displays live trek status, verified milestone updates, accommodation details, and direct contact with trip leaders."
      }
    },
    {
      "@type": "Question",
      "name": "Who travels on Ghumi Ghumi trips?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Our trips are exclusively curated for university students and young adults seeking verified, safe community travel experiences across India."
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
    ? `${trip.name} (${trip.duration}) — Ghumi Ghumi Student Expeditions`
    : routeData
    ? `${routeData.title} | Ghumi Ghumi`
    : `${route.charAt(0).toUpperCase() + route.slice(1)} | Ghumi Ghumi`;

  const description = trip
    ? `${trip.description} Verified university student expedition starting from ₹${trip.price}. Includes ${trip.inclusions.slice(0, 2).join(", ")}.`
    : routeData
    ? routeData.description
    : "Curated student journeys where freedom finds reassurance. Safe, verified expeditions for university students with live parent tracking and 24/7 response.";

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
    schemaBlock = `<script type="application/ld+json">${JSON.stringify(FAQ_SCHEMA)}</script>`;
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
    <meta property="og:title" content="${title}">
    <meta property="og:description" content="${description}">
    <meta property="og:image" content="${image}">
    <meta property="og:image:secure_url" content="${image}">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:type" content="image/jpeg">

    <!-- Twitter Card -->
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:url" content="${canonicalUrl}">
    <meta name="twitter:title" content="${title}">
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
          <h1>${trip.name}</h1>
          <p><strong>Destination:</strong> ${trip.destination}</p>
          <p><strong>Duration:</strong> ${trip.duration}</p>
          <p><strong>Starting Price:</strong> ₹${trip.price}</p>
        </header>
        <section>
          <h2>About This Expedition</h2>
          <p>${trip.description}</p>
          <h3>Inclusions</h3>
          <ul>${trip.inclusions.map((i) => `<li>${i}</li>`).join("")}</ul>
          <p><em>Verified University Student Expedition • Certified Mountain Captains & 24/7 Operations Desk</em></p>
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
  // Remove previously injected metadata & schema block if re-running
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
