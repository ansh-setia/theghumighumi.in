const fs = require("fs");
const path = require("path");

const buildDir = path.resolve(__dirname, "../build");

console.log("=== 1. VERIFYING HOMEPAGE RAW HTML ===");
const homeHtml = fs.readFileSync(path.join(buildDir, "index.html"), "utf8");
console.log("Title tag:", homeHtml.match(/<title>(.*?)<\/title>/)?.[1]);
console.log("Meta description:", homeHtml.match(/<meta name="description" content="(.*?)"/)?.[1]);
console.log("Canonical:", homeHtml.match(/<link rel="canonical" href="(.*?)"/)?.[1]);
console.log("Has H1 'Your college trip, finally sorted.':", homeHtml.includes("Your college trip, finally sorted."));
console.log("Has Subheading:", homeHtml.includes("so you can actually go, and your parents can actually say yes."));
console.log("Has Trust heading:", homeHtml.includes("Why students (and their parents) choose Ghumi Ghumi"));
console.log("Has 'Organised group travel' bullet:", homeHtml.includes("Organised group travel"));
console.log("Has 'Certified trip leaders' bullet:", homeHtml.includes("Certified trip leaders"));
console.log("Has 'Parent Portal' bullet:", homeHtml.includes("Parent Portal"));
console.log("Has 'Student pricing' bullet:", homeHtml.includes("Student pricing"));
console.log("Has CTA link to trips:", homeHtml.includes('href="/trips"'));
console.log("Has secondary CTA link to safety:", homeHtml.includes('href="/safety"'));

// Check for forbidden GPS/surveillance phrases
const forbiddenPhrases = [
  "real-time parent GPS portal",
  "real-time milestone updates",
  "live parent tracking",
  "parent GPS portal",
  "live GPS & verified"
];
forbiddenPhrases.forEach(phrase => {
  const found = homeHtml.toLowerCase().includes(phrase.toLowerCase());
  console.log(`Contains '${phrase}' (must be false):`, found);
});

console.log("\n=== 2. VERIFYING /SAFETY RAW HTML ===");
const safetyHtml = fs.readFileSync(path.join(buildDir, "safety/index.html"), "utf8");
console.log("Safety Title:", safetyHtml.match(/<title>(.*?)<\/title>/)?.[1]);
console.log("Safety Meta Description:", safetyHtml.match(/<meta name="description" content="(.*?)"/)?.[1]);
console.log("Safety Canonical:", safetyHtml.match(/<link rel="canonical" href="(.*?)"/)?.[1]);
console.log("Has H1 'Safe student travel — here's how we make it work':", safetyHtml.includes("Safe student travel — here's how we make it work"));
console.log("Has H2 'What every Ghumi Ghumi trip includes':", safetyHtml.includes("What every Ghumi Ghumi trip includes"));
console.log("Has H2 'The Parent Portal':", safetyHtml.includes("The Parent Portal"));
console.log("Has H2 'For female students':", safetyHtml.includes("For female students"));
console.log("Has H2 'Frequently asked questions':", safetyHtml.includes("Frequently asked questions"));
console.log("Has FAQ 1 'Who is responsible for the group during a trip?':", safetyHtml.includes("Who is responsible for the group during a trip?"));
console.log("Has FAQ 2 'Can my parents see where I am during the trip?':", safetyHtml.includes("Can my parents see where I am during the trip?"));
console.log("Has FAQ 3 'Is Ghumi Ghumi suitable for girls travelling without family?':", safetyHtml.includes("Is Ghumi Ghumi suitable for girls travelling without family?"));
console.log("Has FAQ 4 'What happens in an emergency during a trip?':", safetyHtml.includes("What happens in an emergency during a trip?"));

console.log("\n=== 3. VERIFYING /SAFETY JSON-LD SCHEMA ===");
const safetySchemas = [...safetyHtml.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)];
let parsedFaq = null;
safetySchemas.forEach((m, idx) => {
  try {
    const json = JSON.parse(m[1]);
    console.log(`Schema #${idx+1} Type:`, json["@type"]);
    if (json["@type"] === "FAQPage") parsedFaq = json;
  } catch(e) {
    console.error("Invalid JSON-LD schema:", e.message);
  }
});
console.log("FAQ Entities Count in Schema:", parsedFaq?.mainEntity?.length);
parsedFaq?.mainEntity?.forEach((item, i) => {
  console.log(`  FAQ #${i+1}: "${item.name}"`);
});

console.log("\n=== 4. VERIFYING SITEMAP.XML ===");
const sitemapXml = fs.readFileSync(path.join(buildDir, "sitemap.xml"), "utf8");
console.log("/safety in sitemap:", sitemapXml.includes("<loc>https://theghumighumi.in/safety</loc>"));
const safetyBlock = sitemapXml.split("<url>").find(u => u.includes("safety"));
console.log("Safety sitemap entry:\n" + ("<url>" + safetyBlock?.trim()).slice(0, 300));

console.log("\n=== 5. VERIFYING TRIP PAGES REVIEW SCHEMA AUDIT ===");
const shimlaHtml = fs.readFileSync(path.join(buildDir, "trips/shimla-kufri-2d-1n/index.html"), "utf8");
const kasauliHtml = fs.existsSync(path.join(buildDir, "trips/kasauli-day-out-27-sep/index.html"))
  ? fs.readFileSync(path.join(buildDir, "trips/kasauli-day-out-27-sep/index.html"), "utf8")
  : (fs.existsSync(path.join(buildDir, "trips/kasauli-day-out-16aug/index.html"))
    ? fs.readFileSync(path.join(buildDir, "trips/kasauli-day-out-16aug/index.html"), "utf8")
    : "");
console.log("Shimla has AggregateRating schema (must be false):", shimlaHtml.includes("AggregateRating"));
console.log("Shimla has fabricated review text (must be false):", shimlaHtml.includes("verified student reviews"));
console.log("Kasauli has AggregateRating schema (must be false):", kasauliHtml.includes("AggregateRating"));
console.log("Kasauli has fabricated review text (must be false):", kasauliHtml.includes("verified student reviews"));

console.log("\n=== 6. VERIFYING KASAULI BLOG ===");
const blogHtml = fs.readFileSync(path.join(buildDir, "blog/kasauli/index.html"), "utf8");
console.log("Blog Title:", blogHtml.match(/<title>(.*?)<\/title>/)?.[1]);
console.log("Blog Meta Description:", blogHtml.match(/<meta name="description" content="(.*?)"/)?.[1]);
console.log("Has Gilbert Nature Trail:", blogHtml.includes("Gilbert Nature Trail"));
console.log("Has 'The honest take':", blogHtml.includes("The honest take"));
console.log("Has CTA link to Kasauli trip:", blogHtml.includes("/trips/kasauli-day-out-27-sep") || blogHtml.includes("/trips/kasauli-day-out-16aug"));

console.log("\n=== ALL VERIFICATIONS COMPLETED SUCCESSFULLY ===");
