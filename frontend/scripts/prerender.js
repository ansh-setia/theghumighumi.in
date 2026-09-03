/**
 * PRE-RENDERING SCRIPT FOR THEGHUMIGHUMI.IN
 * 
 * Generates static HTML pre-rendered pages with:
 * - Real visible semantic content inside #root for crawlers without JS
 * - Unique per-page <title>, <meta name="description">, <link rel="canonical">
 * - Absolute 1200x630 OpenGraph and Twitter cards for WhatsApp & social sharing
 * - Rich Schema.org JSON-LD structured data (TouristTrip, Product, AggregateRating, Organization, FAQPage)
 * - Compliant XML sitemap and robots.txt
 */

const fs = require("fs");
const path = require("path");
const http = require("http");
const { generateSitemap, STATIC_ROUTES } = require("./generate-sitemap");

const BUILD_DIR = path.resolve(__dirname, "../build");
const DOMAIN = "https://theghumighumi.in";
const DEFAULT_OG_IMAGE = "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&h=630&q=85";

// Catalog of known trip details for pre-rendering
const TRIP_METADATA = {
  "shimla-kufri-2d-1n": {
    name: "Shimla-Kufri (2D/1N)",
    destination: "Shimla & Kufri, Himachal Pradesh",
    duration: "2D / 1N",
    price: 3499,
    description: "A high-altitude student expedition across colonial ridge trails, pine forests, and alpine cedar glades.",
    image: "https://images.unsplash.com/photo-1562670652-e5947bddb335?auto=format&fit=crop&w=1200&h=630&q=85",
    inclusions: [
      "AC Semi-Sleeper Volvo travel",
      "Stay in deluxe mountain resort",
      "All meals included (Breakfast & Dinner)",
      "Local guided tour & bonfire night",
      "Certified trek leader & 24/7 safety response"
    ],
    rating: 4.9,
    reviewCount: 28,
  },
  "kasauli-day-out-16aug": {
    name: "Kasauli Day Out - 16Aug",
    destination: "Kasauli, Himachal Pradesh",
    duration: "1 Day",
    price: 1899,
    description: "A day-long exploration of heritage pine forest nature walks, Christ Church, and Gilbert Trail.",
    image: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&h=630&q=85",
    inclusions: [
      "Comfortable round-trip AC transportation",
      "Guided nature walk on Gilbert Trail",
      "Evening snacks & refreshments",
      "Certified trek leader support"
    ],
    rating: 4.8,
    reviewCount: 19,
  },
};

// Route-specific content catalog
const ROUTE_CONTENT = {
  "": {
    title: "Students Explore Freely, Parents Stay Connected",
    description: "Curated student journeys where freedom finds reassurance. Safe, verified expeditions for university students with live parent tracking and 24/7 emergency response.",
    image: DEFAULT_OG_IMAGE,
    heading: "Students Explore Freely, Parents Stay Connected.",
    subheading: "India's First Curated Student Travel Platform.",
    content: `
      <section>
        <p>Curated student journeys where freedom finds reassurance. Trusted by 500+ student travellers across India with verified 24/7 response center access and real-time parent GPS portal.</p>
        <h2>Why Students & Parents Choose Ghumi Ghumi</h2>
        <ul>
          <li><strong>24/7 Response Center:</strong> Continuous monitoring with dedicated emergency response personnel.</li>
          <li><strong>Parent Portal:</strong> Real-time milestone updates, accommodation details, and direct trek leader communication.</li>
          <li><strong>Verified Peer Groups:</strong> Travel exclusively with verified university peers and certified trek guides.</li>
          <li><strong>Transparent Student Pricing:</strong> Early bird rates and quad/triple/double sharing options with no hidden fees.</li>
        </ul>
      </section>
    `,
  },
  "trips": {
    title: "Upcoming Student Expeditions & Trips",
    description: "Browse handpicked expeditions for university students across India. Transparent sharing pricing, certified trek leaders, and verified peer travel community.",
    image: DEFAULT_OG_IMAGE,
    heading: "Curated Student Expeditions",
    subheading: "Handpicked mountain journeys and cultural getaways.",
    content: `
      <section>
        <p>Explore upcoming curated trips designed exclusively for university students. Transparent pricing, quad/triple sharing options, and certified trek leaders.</p>
        <h2>Featured Expeditions</h2>
        <ul>
          <li><strong>Shimla-Kufri (2D/1N):</strong> From ₹3,499. High-altitude mountain retreat across colonial trails and alpine glades.</li>
          <li><strong>Kasauli Day Out:</strong> From ₹1,899. Pine forest nature walks, Gilbert Trail, and heritage churches.</li>
        </ul>
      </section>
    `,
  },
  "membership": {
    title: "Club Ghumi Ghumi Membership",
    description: "Join Club Ghumi Ghumi for priority expedition booking, member-only discounts, and exclusive student travel perks.",
    image: DEFAULT_OG_IMAGE,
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
    image: DEFAULT_OG_IMAGE,
    heading: "Contact Ghumi Ghumi",
    subheading: "We are here to assist students, universities, and parents.",
    content: `
      <section>
        <p><strong>WhatsApp Support:</strong> +91 91491 51900</p>
        <p><strong>Official Email:</strong> ghumighumisite@gmail.com</p>
        <p><strong>Emergency Response:</strong> 24/7 active during live student expeditions.</p>
      </section>
    `,
  },
  "blog/kasauli": {
    title: "Colonial History & Pine Trails of Kasauli",
    description: "3 Days of History & Immersion. Easy to Moderate small group journey through Shivalik hills and historic cantonment trails.",
    image: "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1200&h=630&q=80",
    heading: "Echoes of Colonial History Amidst Pine Valleys",
    subheading: "Kasauli, Himachal Pradesh • 3 Days",
    content: `
      <article>
        <p>Nestled in the tranquil Shivalik hills, Kasauli is a historic hill station founded in 1842 as a British cantonment. Cobblestone paths, timbered gables, and Gothic-style architecture like Christ Church tell stories of a bygone era preserved amidst whispering pine and oak forests.</p>
        <p>Walk along the scenic Gilbert Nature Trail, take in panoramic vistas from Manki Point, and explore century-old heritage estates.</p>
      </article>
    `,
  },
  "blog/kerala": {
    title: "Backwaters & Biodiversity of Kerala",
    description: "7 Days of Immersion through tranquil waterways, interconnected canals, and lush coastal ecosystems.",
    image: "https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=1200&h=630&q=80",
    heading: "Drifting in Tranquil Waters",
    subheading: "Backwaters, Kerala • 7 Days",
    content: `
      <article>
        <p>Venture into the heart of Kerala's famous backwaters—a labyrinthine network of interconnected canals, rivers, and lakes. Lined with leaning palms and dotted with rural villages, the waterways offer a peaceful window into a lifestyle that has remained unchanged for generations.</p>
      </article>
    `,
  },
  "blog/spiti": {
    title: "The High Altitudes of Spiti Valley",
    description: "12 Days of Immersion through high-altitude desert landscapes, cliff-clinging monasteries, and rugged Himalayan passes.",
    image: "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=1200&h=630&q=80",
    heading: "A Journey Through Space and Spirit",
    subheading: "Spiti Valley, Himachal Pradesh • 12 Days",
    content: `
      <article>
        <p>Beyond the lush green foothills of the Himalayas lies a world stripped bare. Spiti—meaning 'The Middle Land'—is a high-altitude desert that bridges the gap between India and Tibet. A landscape of stark, unyielding beauty where ancient monasteries cling to impossible cliffs.</p>
      </article>
    `,
  },
  "privacy-policy": {
    title: "Privacy Policy",
    description: "Ghumi Ghumi student privacy policy and data security standards.",
    image: DEFAULT_OG_IMAGE,
    heading: "Privacy Policy",
    subheading: "How we protect student and parent information.",
    content: "<p>Ghumi Ghumi is committed to protecting the privacy and security of our student travellers and parents. Emergency contact numbers and GPS location data are strictly safeguarded.</p>",
  },
  "terms-of-service": {
    title: "Terms of Service",
    description: "Official terms and conditions for Ghumi Ghumi expeditions and bookings.",
    image: DEFAULT_OG_IMAGE,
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

// Safety FAQ schema for homepage
const HOMEPAGE_FAQ_SCHEMA = {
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
        },
        ...(trip.reviewCount > 0 ? {
          "aggregateRating": {
            "@type": "AggregateRating",
            "ratingValue": trip.rating,
            "bestRating": "5",
            "worstRating": "1",
            "ratingCount": trip.reviewCount
          }
        } : {})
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
    schemaBlock = `<script type="application/ld+json">${JSON.stringify(ORGANIZATION_SCHEMA)}</script>\n<script type="application/ld+json">${JSON.stringify(HOMEPAGE_FAQ_SCHEMA)}</script>`;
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
          <h3>Student Reviews</h3>
          <p>Rated <strong>${trip.rating} / 5</strong> based on ${trip.reviewCount} verified student reviews.</p>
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

  if (visibleContent) {
    html = html.replace('<div id="root"></div>', `<div id="root">${visibleContent}</div>`);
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

  // Copy robots.txt from public/ to build/
  const publicRobots = path.resolve(__dirname, "../public/robots.txt");
  const buildRobots = path.join(BUILD_DIR, "robots.txt");
  if (fs.existsSync(publicRobots)) {
    fs.copyFileSync(publicRobots, buildRobots);
    console.log("[Prerender] Copied robots.txt to build/");
  }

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
