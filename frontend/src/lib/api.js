import axios from "axios";

const API_BASE = (process.env.REACT_APP_BACKEND_URL || "").replace(/\/+$/, "");

export const api = axios.create({
  baseURL: API_BASE ? `${API_BASE}/api` : "/api",
  headers: { "Content-Type": "application/json" },
  timeout: 12000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("gg_token") || localStorage.getItem("gg_parent_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const setUserToken = (t) => localStorage.setItem("gg_token", t);
export const setParentToken = (t) => localStorage.setItem("gg_parent_token", t);
export const clearTokens = () => {
  localStorage.removeItem("gg_token");
  localStorage.removeItem("gg_parent_token");
  localStorage.removeItem("gg_user");
  localStorage.removeItem("gg_parent_trip");
};

export const formatErr = (e) => {
  const d = e?.response?.data?.detail;
  if (typeof d === "string") return d;
  if (Array.isArray(d)) return d.map((x) => x.msg || JSON.stringify(x)).join(" ");
  if (e?.code === "ECONNABORTED" || e?.message?.includes("timeout")) {
    return "Server took too long to respond. Please try again.";
  }
  if (e?.message === "Network Error") {
    return "Network connection issue. Please check your connection.";
  }
  return e?.message || "Something went wrong";
};

export const inr = (n) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(n || 0));

// Response Promise cache for trip detail prefetching on hover & instant loads
const tripDetailCache = new Map();

const legacySlugMap = (idOrSlug) => {
  if (idOrSlug === "shimla-kufri-2d-1n") {
    return "shimla-kufri";
  }
  if (idOrSlug === "kasauli-day-out" || idOrSlug === "kasauli-day-out-16aug" || idOrSlug === "kasauli-day-out-26-sep") {
    return "kasauli-day-out-27-sep";
  }
  return idOrSlug;
};

export const prefetchTripDetail = (idOrSlug) => {
  const effectiveId = legacySlugMap(idOrSlug);
  if (!effectiveId || tripDetailCache.has(effectiveId)) return;
  const promise = api.get(`/trips/${effectiveId}`).then((r) => r.data);
  tripDetailCache.set(effectiveId, promise);
  promise.catch(() => tripDetailCache.delete(effectiveId));
};

export const fetchTripDetail = (idOrSlug) => {
  const effectiveId = legacySlugMap(idOrSlug);
  if (tripDetailCache.has(effectiveId)) {
    return tripDetailCache.get(effectiveId);
  }
  const promise = api.get(`/trips/${effectiveId}`).then((r) => r.data);
  tripDetailCache.set(effectiveId, promise);
  promise.catch(() => tripDetailCache.delete(effectiveId));
  return promise;
};

