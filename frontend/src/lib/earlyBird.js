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

  // Active if early bird price or any sharing early bird price is set
  const ebPrice = trip.early_bird_price;
  const ebSharing = trip.early_bird_sharing || {};
  const hasPrice =
    (ebPrice !== null && ebPrice !== undefined && Number(ebPrice) > 0) ||
    Object.values(ebSharing).some((v) => v !== null && v !== undefined && Number(v) > 0);

  return Boolean(hasPrice);
}

/**
 * Returns all valid non-zero base prices configured for this trip
 */
export function getTripAllValidPrices(trip) {
  if (!trip) return [];
  const prices = [];
  if (trip.price !== null && trip.price !== undefined && Number(trip.price) > 0) {
    prices.push(Number(trip.price));
  }
  if (trip.sharing) {
    ["quad", "triple", "double"].forEach((k) => {
      const val = trip.sharing[k];
      if (val !== null && val !== undefined && Number(val) > 0) {
        prices.push(Number(val));
      }
    });
  }
  return prices;
}

/**
 * Gets pricing details for a specific sharing option ('quad', 'triple', 'double').
 * If admin provided a specific base price for that sharing option or trip.price > 0, it uses that.
 * Otherwise, it uses the lowest available non-zero price so price is never 0.
 */
export function getPricingDetails(trip, sharingType = "quad") {
  if (!trip) {
    return {
      basePrice: 0,
      effectivePrice: 0,
      earlyBirdPrice: null,
      isEarlyBird: false,
      discountAmount: 0,
      discountPercent: 0,
      offerEnd: null,
    };
  }

  const allValidPrices = getTripAllValidPrices(trip);
  const lowestBasePrice =
    allValidPrices.length > 0
      ? Math.min(...allValidPrices)
      : Number(trip.price) > 0
      ? Number(trip.price)
      : 0;

  let basePrice = 0;
  if (trip.sharing && trip.sharing[sharingType] !== null && trip.sharing[sharingType] !== undefined && Number(trip.sharing[sharingType]) > 0) {
    basePrice = Number(trip.sharing[sharingType]);
  } else if (trip.price !== null && trip.price !== undefined && Number(trip.price) > 0) {
    basePrice = Number(trip.price);
  } else {
    basePrice = lowestBasePrice;
  }

  const active = isEarlyBirdActive(trip);

  let earlyBirdPrice = null;
  if (
    trip.early_bird_sharing &&
    trip.early_bird_sharing[sharingType] !== null &&
    trip.early_bird_sharing[sharingType] !== undefined &&
    Number(trip.early_bird_sharing[sharingType]) > 0
  ) {
    earlyBirdPrice = Number(trip.early_bird_sharing[sharingType]);
  } else if (trip.early_bird_price !== null && trip.early_bird_price !== undefined && Number(trip.early_bird_price) > 0) {
    earlyBirdPrice = Number(trip.early_bird_price);
  }

  const isEarlyBird =
    active &&
    earlyBirdPrice !== null &&
    earlyBirdPrice > 0 &&
    basePrice > 0 &&
    earlyBirdPrice < basePrice;

  const effectivePrice = isEarlyBird ? earlyBirdPrice : (basePrice > 0 ? basePrice : lowestBasePrice);
  const discountAmount = isEarlyBird ? Math.max(0, basePrice - earlyBirdPrice) : 0;
  const discountPercent = isEarlyBird && basePrice > 0 ? Math.round((discountAmount / basePrice) * 100) : 0;

  return {
    basePrice: basePrice > 0 ? basePrice : effectivePrice,
    effectivePrice,
    earlyBirdPrice,
    isEarlyBird,
    discountAmount,
    discountPercent,
    offerEnd: trip.offer_end || null,
  };
}

/**
 * Returns the cheapest available sharing pricing tier for a trip.
 * Completely excludes "single" sharing.
 */
export function getCheapestPricingDetails(trip) {
  if (!trip) {
    return {
      sharingType: "quad",
      label: "Quad sharing",
      basePrice: 0,
      effectivePrice: 0,
      earlyBirdPrice: null,
      isEarlyBird: false,
      discountAmount: 0,
      discountPercent: 0,
      offerEnd: null,
    };
  }

  const sharingKeys = [
    { key: "quad", label: "Quad sharing" },
    { key: "triple", label: "Triple sharing" },
    { key: "double", label: "Double sharing" },
  ];

  // Options that have a valid base price or early bird price
  const validOptions = sharingKeys.filter((k) => {
    const hasBase = trip.sharing && trip.sharing[k.key] !== null && trip.sharing[k.key] !== undefined && Number(trip.sharing[k.key]) > 0;
    const hasEb = trip.early_bird_sharing && trip.early_bird_sharing[k.key] !== null && trip.early_bird_sharing[k.key] !== undefined && Number(trip.early_bird_sharing[k.key]) > 0;
    return Boolean(hasBase || hasEb);
  });

  const optionsToCheck = validOptions.length > 0 ? validOptions : sharingKeys;

  let cheapest = null;
  for (const opt of optionsToCheck) {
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
    const fallbackDetails = getPricingDetails(trip, "quad");
    cheapest = {
      sharingType: "quad",
      label: "Quad sharing",
      ...fallbackDetails,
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
