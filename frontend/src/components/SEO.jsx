import { useEffect } from "react";

const SITE_URL = "https://www.theghumighumi.in";
const DEFAULT_TITLE = "College Trips Made Easy & Safer | Ghumi Ghumi — Student Travel India";
const DEFAULT_DESC = "Ghumi Ghumi organises affordable student trips across India. Structured group travel, certified trip leaders, and a Parent Portal that keeps everyone in the loop. College trip sorted.";
const DEFAULT_IMAGE = "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&h=630&q=85";

function setOrUpdateMeta(attributeName, attributeValue, content) {
  let element = document.querySelector(`meta[${attributeName}="${attributeValue}"]`);
  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attributeName, attributeValue);
    document.head.appendChild(element);
  }
  element.setAttribute("content", content || "");
}

function setOrUpdateLink(rel, href) {
  let element = document.querySelector(`link[rel="${rel}"]`);
  if (!element) {
    element = document.createElement("link");
    element.setAttribute("rel", rel);
    document.head.appendChild(element);
  }
  element.setAttribute("href", href || "");
}

export default function SEO({
  title,
  description = DEFAULT_DESC,
  canonical,
  image = DEFAULT_IMAGE,
  type = "website",
  schema = null,
}) {
  const fullTitle = title ? (title.includes("Ghumi Ghumi") ? title : `${title} | Ghumi Ghumi`) : DEFAULT_TITLE;
  const fullUrl = canonical ? (canonical.startsWith("http") ? canonical : `${SITE_URL}${canonical}`) : SITE_URL;
  const fullImage = image && image.startsWith("http") ? image : `${SITE_URL}${image || DEFAULT_IMAGE}`;

  useEffect(() => {
    // 1. Title
    document.title = fullTitle;

    // 2. Primary Meta Tags
    setOrUpdateMeta("name", "description", description);
    setOrUpdateLink("canonical", fullUrl);

    // 3. Open Graph (WhatsApp, Facebook, LinkedIn)
    setOrUpdateMeta("property", "og:type", type);
    setOrUpdateMeta("property", "og:site_name", "Ghumi Ghumi");
    setOrUpdateMeta("property", "og:url", fullUrl);
    setOrUpdateMeta("property", "og:title", fullTitle);
    setOrUpdateMeta("property", "og:description", description);
    setOrUpdateMeta("property", "og:image", fullImage);
    setOrUpdateMeta("property", "og:image:secure_url", fullImage);
    setOrUpdateMeta("property", "og:image:width", "1200");
    setOrUpdateMeta("property", "og:image:height", "630");
    setOrUpdateMeta("property", "og:image:type", "image/jpeg");

    // 4. Twitter Card
    setOrUpdateMeta("name", "twitter:card", "summary_large_image");
    setOrUpdateMeta("name", "twitter:title", fullTitle);
    setOrUpdateMeta("name", "twitter:description", description);
    setOrUpdateMeta("name", "twitter:image", fullImage);

    // 5. JSON-LD Structured Data
    if (schema) {
      let script = document.getElementById("gg-seo-jsonld");
      if (!script) {
        script = document.createElement("script");
        script.id = "gg-seo-jsonld";
        script.type = "application/ld+json";
        document.head.appendChild(script);
      }
      try {
        script.textContent = JSON.stringify(schema);
      } catch (e) {
        console.error("Failed to serialize JSON-LD schema:", e);
      }
    }
  }, [fullTitle, description, fullUrl, fullImage, type, schema]);

  return null;
}
