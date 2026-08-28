/**
 * Early Bird & Dynamic Discount Pricing Engine for Ghumi Ghumi
 * Designed for future scalability (Flash Sale, Festival Offer, Coupons, Member Pricing).
 */

export function isEarlyBirdActive(trip) {
  if (!trip || !trip.early_bird_enabled) return false;

  const now = new Date();

  if (trip.offer_start) {
    const start = new Date(trip.offer_start);
    if (now < start) return false;
  }

  if (trip.offer_end) {
    const end = new Date(trip.offer_end);
    if (now > end) return false;
  }

  // Active if price or any sharing price is set
  const ebPrice = trip.early_bird_price;
  const ebSharing = trip.early_bird_sharing || {};
  const hasPrice = (ebPrice && ebPrice > 0) || Object.values(ebSharing).some((v) => v && v > 0);

  return Boolean(hasPrice);
}

export function getPricingDetails(trip, sharingType = "single") {
  if (!trip) {
    return {
      basePrice: 0,
      effectivePrice: 0,
      isEarlyBird: false,
      discountAmount: 0,
      discountPercent: 0,
    };
  }

  let basePrice = trip.price || 0;
  if (sharingType !== "single" && trip.sharing && trip.sharing[sharingType]) {
    basePrice = trip.sharing[sharingType];
  }

  const active = isEarlyBirdActive(trip);

  let earlyBirdPrice = null;
  if (sharingType === "single" && trip.early_bird_price) {
    earlyBirdPrice = trip.early_bird_price;
  } else if (sharingType !== "single" && trip.early_bird_sharing && trip.early_bird_sharing[sharingType]) {
    earlyBirdPrice = trip.early_bird_sharing[sharingType];
  } else if (trip.early_bird_price && sharingType === "single") {
    earlyBirdPrice = trip.early_bird_price;
  }

  const isEarlyBird = active && earlyBirdPrice !== null && earlyBirdPrice < basePrice;
  const effectivePrice = isEarlyBird ? earlyBirdPrice : basePrice;
  const discountAmount = isEarlyBird ? Math.max(0, basePrice - earlyBirdPrice) : 0;
  const discountPercent = isEarlyBird && basePrice > 0 ? Math.round((discountAmount / basePrice) * 100) : 0;

  return {
    basePrice,
    effectivePrice,
    earlyBirdPrice,
    isEarlyBird,
    discountAmount,
    discountPercent,
    offerEnd: trip.offer_end || null,
  };
}

export function getCheapestPricingDetails(trip) {
  if (!trip) {
    return {
      sharingType: "single",
      label: "Single (per head)",
      basePrice: 0,
      effectivePrice: 0,
      isEarlyBird: false,
      discountAmount: 0,
      discountPercent: 0,
      offerEnd: null,
    };
  }

  const sharingKeys = [
    { key: "single", label: "Single (per head)" },
    { key: "double", label: "Double sharing" },
    { key: "triple", label: "Triple sharing" },
    { key: "quad", label: "Quad sharing" },
  ];

  const validOptions = sharingKeys.filter((k) => {
    if (k.key === "single") return true;
    const hasBaseSharing = trip.sharing && trip.sharing[k.key] && trip.sharing[k.key] > 0;
    const hasEbSharing = trip.early_bird_sharing && trip.early_bird_sharing[k.key] && trip.early_bird_sharing[k.key] > 0;
    return hasBaseSharing || hasEbSharing;
  });

  let cheapest = null;
  for (const opt of validOptions) {
    const details = getPricingDetails(trip, opt.key);
    if (details.effectivePrice > 0) {
      if (!cheapest || details.effectivePrice < cheapest.effectivePrice) {
        cheapest = {
          sharingType: opt.key,
          label: opt.label,
          ...details,
        };
      }
    }
  }

  if (!cheapest) {
    const singleDetails = getPricingDetails(trip, "single");
    cheapest = {
      sharingType: "single",
      label: "Single (per head)",
      ...singleDetails,
    };
  }

  return cheapest;
}

export function getCountdownTime(offerEndStr) {
  if (!offerEndStr) return null;
  const end = new Date(offerEndStr).getTime();
  const now = new Date().getTime();
  const diff = end - now;

  if (diff <= 0) return null;

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  const secs = Math.floor((diff % (1000 * 60)) / 1000);

  return { days, hours, mins, secs, diff };
}

