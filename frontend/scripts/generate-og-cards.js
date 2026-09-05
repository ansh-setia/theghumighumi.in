/**
 * BRANDED OPEN GRAPH CARD GENERATOR FOR THEGHUMIGHUMI.IN
 * 
 * Generates official 1200x630 social share cards for WhatsApp, Facebook, and Twitter:
 * - public/og-cover.jpg (Main platform card)
 * - public/og-shimla.jpg (Shimla-Kufri expedition card)
 * - public/og-kasauli.jpg (Kasauli Day Out card)
 * - public/og-safety.jpg (Safety & Parent Portal card)
 */

const fs = require("fs");
const path = require("path");
let puppeteer;
try {
  puppeteer = require("puppeteer");
} catch (e) {
  console.log("[OG Card] Puppeteer not installed. Skipping card generation.");
  process.exit(0);
}

const PUBLIC_DIR = path.resolve(__dirname, "../public");
const BUILD_DIR = path.resolve(__dirname, "../build");

const CARDS = [
  {
    fileName: "og-cover.jpg",
    title: "Your college trip, finally sorted.",
    category: "COLLEGE TRIPS MADE EASY & SAFER",
    tagline: "Structured group travel, certified trip leaders, and a Parent Portal that keeps everyone in the loop.",
    chips: ["Organised Group Travel", "Certified Trip Leaders", "Parent Portal", "Student Pricing"],
    accent: "#C8A977"
  },
  {
    fileName: "og-shimla.jpg",
    title: "Shimla-Kufri Student Expedition",
    category: "UPCOMING EXPEDITION • 2D / 1N",
    tagline: "High-altitude mountain retreat across colonial ridge trails, pine forests & alpine cedar glades. From ₹3,499.",
    chips: ["Volvo Travel", "Deluxe Mountain Resort", "All Meals Included", "Bonfire Night", "Certified Leader"],
    accent: "#00E5A3"
  },
  {
    fileName: "og-kasauli.jpg",
    title: "Kasauli Day Out — Nature & Heritage",
    category: "WEEKEND GETAWAY • 1 DAY",
    tagline: "Heritage pine forest nature walks, Gilbert Trail, and mountain sunsets with your college crew. From ₹1,899.",
    chips: ["AC Transportation", "Gilbert Trail Walk", "Verified College Group", "Trek Captain"],
    accent: "#00F2FE"
  },
  {
    fileName: "og-safety.jpg",
    title: "Safe Student Travel in India",
    category: "HOW GHUMI GHUMI WORKS",
    tagline: "Structured student group trips with certified trip leaders, transparent itineraries, and an optional Parent Portal.",
    chips: ["Female Student Safety", "Parent Portal", "Certified Trip Leaders", "Structured Itineraries"],
    accent: "#C8A977"
  }
];

function cardHtml(card) {
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@400;600;700;800&family=Inter:wght@400;500;600&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1200px;
    height: 630px;
    background: radial-gradient(circle at 85% 20%, #1c4a36 0%, #0c2017 60%, #081610 100%);
    color: #F8F6F2;
    font-family: 'Inter', sans-serif;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 70px 80px;
    position: relative;
    overflow: hidden;
  }
  .grid-pattern {
    position: absolute;
    inset: 0;
    background-image: radial-gradient(rgba(200, 169, 119, 0.12) 1px, transparent 1px);
    background-size: 32px 32px;
    opacity: 0.6;
    pointer-events: none;
  }
  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    position: relative;
    z-index: 10;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 16px;
  }
  .logo-circle {
    width: 52px;
    height: 52px;
    border-radius: 16px;
    background: #143527;
    border: 1px solid rgba(255,255,255,0.2);
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .brand-name {
    font-family: 'Outfit', sans-serif;
    font-size: 32px;
    font-weight: 800;
    color: #FFFFFF;
    letter-spacing: -0.5px;
  }
  .brand-domain {
    font-size: 16px;
    color: rgba(255,255,255,0.6);
    font-weight: 500;
  }
  .category-badge {
    background: rgba(200, 169, 119, 0.15);
    border: 1px solid rgba(200, 169, 119, 0.4);
    color: ${card.accent};
    padding: 8px 20px;
    border-radius: 999px;
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 1.5px;
    text-transform: uppercase;
  }
  .content {
    position: relative;
    z-index: 10;
    max-width: 980px;
    margin-top: 10px;
  }
  .title {
    font-family: 'Outfit', sans-serif;
    font-size: 56px;
    font-weight: 800;
    line-height: 1.15;
    letter-spacing: -1px;
    color: #FFFFFF;
    margin-bottom: 20px;
  }
  .tagline {
    font-size: 22px;
    line-height: 1.45;
    color: rgba(248, 246, 242, 0.85);
    font-weight: 400;
    max-width: 900px;
  }
  .footer {
    display: flex;
    align-items: center;
    gap: 14px;
    flex-wrap: wrap;
    position: relative;
    z-index: 10;
  }
  .chip {
    background: rgba(255, 255, 255, 0.08);
    backdrop-filter: blur(10px);
    border: 1px solid rgba(255, 255, 255, 0.16);
    padding: 10px 22px;
    border-radius: 999px;
    font-size: 15px;
    font-weight: 600;
    color: #F8F6F2;
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: ${card.accent};
  }
</style>
</head>
<body>
  <div class="grid-pattern"></div>
  <div class="header">
    <div class="brand">
      <div class="logo-circle">
        <svg width="30" height="30" viewBox="0 0 500 500">
          <g fill="none" stroke="${card.accent}" stroke-width="40" stroke-linecap="round" stroke-linejoin="round">
            <path d="M 310 135 A 185 185 0 1 0 360 335 L 265 335" />
            <path d="M 110 300 L 175 245 L 240 200 L 315 270" />
          </g>
        </svg>
      </div>
      <div>
        <div class="brand-name">Ghumi Ghumi</div>
        <div class="brand-domain">theghumighumi.in</div>
      </div>
    </div>
    <div class="category-badge">${card.category}</div>
  </div>

  <div class="content">
    <h1 class="title">${card.title}</h1>
    <p class="tagline">${card.tagline}</p>
  </div>

  <div class="footer">
    ${card.chips.map(chip => `<div class="chip"><span class="dot"></span>${chip}</div>`).join("")}
  </div>
</body>
</html>`;
}

async function main() {
  console.log("=== GENERATING BRANDED OPEN GRAPH SOCIAL CARDS (1200x630) ===");
  let browser;
  try {
    browser = await puppeteer.launch({
      headless: "new",
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-gpu"]
    });
  } catch (err) {
    console.log("[OG Card] Headless browser unavailable in this environment:", err.message);
    return;
  }

  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 630 });

  for (const card of CARDS) {
    await page.setContent(cardHtml(card));
    // Wait slightly for Google Fonts to render
    await new Promise(r => setTimeout(r, 400));
    
    const outPublic = path.join(PUBLIC_DIR, card.fileName);
    await page.screenshot({ path: outPublic, type: "jpeg", quality: 90 });
    console.log(`[OG Card] Generated: public/${card.fileName}`);

    if (fs.existsSync(BUILD_DIR)) {
      const outBuild = path.join(BUILD_DIR, card.fileName);
      fs.copyFileSync(outPublic, outBuild);
    }
  }

  await browser.close();
  console.log("=== OG CARDS GENERATION COMPLETE ===");
}

main().catch(err => {
  console.error("Error generating OG cards:", err);
  process.exit(1);
});
