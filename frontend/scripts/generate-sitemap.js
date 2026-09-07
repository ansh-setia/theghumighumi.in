/**
 * SITEMAP GENERATOR FOR THEGHUMIGHUMI.IN
 * Generates standards-compliant XML sitemap listing all live and completed trips,
 * blogs, and core public pages.
 */

const fs = require("fs");
const path = require("path");
const http = require("http");

const DOMAIN = "https://www.theghumighumi.in";
const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || "http://localhost:8000";

const STATIC_ROUTES = [
  { path: "", priority: "1.0", changefreq: "daily" },
  { path: "trips", priority: "0.9", changefreq: "daily" },
  { path: "safety", priority: "0.8", changefreq: "monthly" },
  { path: "membership", priority: "0.7", changefreq: "weekly" },
  { path: "contact", priority: "0.6", changefreq: "monthly" },
  { path: "blog/how-to-convince-parents-for-college-trip", priority: "0.8", changefreq: "monthly" },
  { path: "blog/college-trips-from-chandigarh", priority: "0.8", changefreq: "monthly" },
  { path: "blog/safe-trips-for-female-students-india", priority: "0.8", changefreq: "monthly" },
  { path: "blog/kasauli", priority: "0.7", changefreq: "monthly" },
  { path: "blog/kerala", priority: "0.7", changefreq: "monthly" },
  { path: "blog/spiti", priority: "0.7", changefreq: "monthly" },
  { path: "privacy-policy", priority: "0.3", changefreq: "yearly" },
  { path: "terms-of-service", priority: "0.3", changefreq: "yearly" },
];

// Fallback trip slugs for offline builds
const SEED_TRIP_SLUGS = [
  "shimla-kufri-2d-1n",
  "kasauli-day-out-16aug",
];

async function fetchTripsFromBackend() {
  return new Promise((resolve) => {
    try {
      const url = new URL(`${BACKEND_URL}/api/trips`);
      const req = http.get(url, { timeout: 4000 }, (res) => {
        let raw = "";
        res.on("data", (chunk) => (raw += chunk));
        res.on("end", () => {
          try {
            const data = JSON.parse(raw);
            if (Array.isArray(data) && data.length > 0) {
              const slugs = data.map((t) => t.slug || t.id).filter(Boolean);
              return resolve(slugs);
            }
          } catch (e) {}
          resolve(SEED_TRIP_SLUGS);
        });
      });
      req.on("error", () => resolve(SEED_TRIP_SLUGS));
      req.on("timeout", () => {
        req.destroy();
        resolve(SEED_TRIP_SLUGS);
      });
    } catch (e) {
      resolve(SEED_TRIP_SLUGS);
    }
  });
}

async function generateSitemap() {
  const tripSlugs = await fetchTripsFromBackend();
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

  const allUrls = [
    ...STATIC_ROUTES.map((r) => ({
      loc: r.path ? `${DOMAIN}/${r.path}` : `${DOMAIN}/`,
      lastmod: today,
      changefreq: r.changefreq,
      priority: r.priority,
    })),
    ...tripSlugs.map((slug) => ({
      loc: `${DOMAIN}/trips/${slug}`,
      lastmod: today,
      changefreq: "weekly",
      priority: "0.85",
    })),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allUrls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join("\n")}
</urlset>`;

  const publicPath = path.resolve(__dirname, "../public/sitemap.xml");
  const buildPath = path.resolve(__dirname, "../build/sitemap.xml");

  try {
    fs.writeFileSync(publicPath, xml, "utf8");
    console.log(`[Sitemap] Generated public/sitemap.xml with ${allUrls.length} URLs`);
  } catch (e) {
    console.warn("[Sitemap] Could not write to public/sitemap.xml:", e.message);
  }

  try {
    if (fs.existsSync(path.resolve(__dirname, "../build"))) {
      fs.writeFileSync(buildPath, xml, "utf8");
      console.log(`[Sitemap] Generated build/sitemap.xml with ${allUrls.length} URLs`);
    }
  } catch (e) {}

  return allUrls;
}

if (require.main === module) {
  generateSitemap();
}

module.exports = { generateSitemap, STATIC_ROUTES };
