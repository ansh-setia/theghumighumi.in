/**
 * FAVICON GENERATOR FOR THEGHUMIGHUMI.IN
 * 
 * Renders frontend/public/favicon.svg into:
 * - favicon-16x16.png
 * - favicon-32x32.png
 * - favicon-48x48.png (Google Search multiple of 48px standard)
 * - favicon.png
 * - favicon-96x96.png
 * - favicon-192x192.png
 * - favicon-512x512.png
 * - apple-touch-icon.png (180x180)
 * - favicon.ico (multi-resolution container with 16, 32, 48)
 */

const fs = require("fs");
const path = require("path");

let puppeteer;
try {
  puppeteer = require("puppeteer");
} catch (e) {
  console.log("[Favicons] Puppeteer not installed. Skipping favicon generation.");
  process.exit(0);
}

const PUBLIC_DIR = path.resolve(__dirname, "../public");
const BUILD_DIR = path.resolve(__dirname, "../build");

function createIco(images) {
  // images = [{ width, height, buffer }]
  const count = images.length;
  const headerSize = 6;
  const entrySize = 16;
  let offset = headerSize + entrySize * count;

  const header = Buffer.alloc(headerSize);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type 1 = ICO
  header.writeUInt16LE(count, 4); // count

  const entries = [];
  const buffers = [];

  for (const img of images) {
    const entry = Buffer.alloc(entrySize);
    entry.writeUInt8(img.width >= 256 ? 0 : img.width, 0);
    entry.writeUInt8(img.height >= 256 ? 0 : img.height, 1);
    entry.writeUInt8(0, 2); // color count
    entry.writeUInt8(0, 3); // reserved
    entry.writeUInt16LE(1, 4); // planes
    entry.writeUInt16LE(32, 6); // bpp
    entry.writeUInt32LE(img.buffer.length, 8); // size
    entry.writeUInt32LE(offset, 12); // offset

    entries.push(entry);
    buffers.push(img.buffer);
    offset += img.buffer.length;
  }

  return Buffer.concat([header, ...entries, ...buffers]);
}

async function main() {
  console.log("=== GENERATING GOOGLE SEARCH COMPLIANT FAVICONS ===");
  const svgPath = path.join(PUBLIC_DIR, "favicon.svg");
  if (!fs.existsSync(svgPath)) {
    console.error("Error: favicon.svg not found at", svgPath);
    process.exit(1);
  }

  const svgContent = fs.readFileSync(svgPath, "utf8");

  let browser;
  try {
    browser = await puppeteer.launch({
      headless: "new",
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-gpu"],
    });
  } catch (err) {
    console.log("[Favicon] Unable to launch headless browser in this environment:", err.message);
    return;
  }

  const page = await browser.newPage();

  const resolutions = [
    { size: 16, name: "favicon-16x16.png" },
    { size: 32, name: "favicon-32x32.png" },
    { size: 48, name: "favicon-48x48.png" },
    { size: 96, name: "favicon-96x96.png" },
    { size: 180, name: "apple-touch-icon.png" },
    { size: 192, name: "favicon-192x192.png" },
    { size: 512, name: "favicon-512x512.png" },
  ];

  const icoImages = [];

  for (const item of resolutions) {
    await page.setViewport({ width: item.size, height: item.size });
    const html = `<!DOCTYPE html><html><body style="margin:0;padding:0;overflow:hidden;background:transparent;">${svgContent}</body></html>`;
    await page.setContent(html);

    const outPathPublic = path.join(PUBLIC_DIR, item.name);
    const pngBuffer = await page.screenshot({ omitBackground: true });
    fs.writeFileSync(outPathPublic, pngBuffer);
    console.log(`[Favicon] Generated ${item.name} (${item.size}x${item.size})`);

    if ([16, 32, 48].includes(item.size)) {
      icoImages.push({ width: item.size, height: item.size, buffer: pngBuffer });
    }
  }

  // Create favicon.png (48x48 for Google standard)
  const favicon48 = fs.readFileSync(path.join(PUBLIC_DIR, "favicon-48x48.png"));
  fs.writeFileSync(path.join(PUBLIC_DIR, "favicon.png"), favicon48);
  console.log("[Favicon] Generated favicon.png (48x48 standard)");

  // Create standard favicon.ico
  const icoBuffer = createIco(icoImages);
  fs.writeFileSync(path.join(PUBLIC_DIR, "favicon.ico"), icoBuffer);
  console.log("[Favicon] Generated multi-resolution favicon.ico (16, 32, 48px)");

  // If build/ directory exists, copy all to build/
  if (fs.existsSync(BUILD_DIR)) {
    const filesToCopy = [
      "favicon.ico",
      "favicon.png",
      "favicon-16x16.png",
      "favicon-32x32.png",
      "favicon-48x48.png",
      "favicon-96x96.png",
      "favicon-192x192.png",
      "favicon-512x512.png",
      "apple-touch-icon.png",
      "favicon.svg",
      "logo.svg",
    ];
    for (const f of filesToCopy) {
      const src = path.join(PUBLIC_DIR, f);
      const dest = path.join(BUILD_DIR, f);
      if (fs.existsSync(src)) {
        fs.copyFileSync(src, dest);
      }
    }
    console.log("[Favicon] Copied all favicon assets to build/");
  }

  await browser.close();
  console.log("=== FAVICON GENERATION COMPLETE ===");
}

main().catch((err) => {
  console.error("Error generating favicons:", err);
  process.exit(1);
});
