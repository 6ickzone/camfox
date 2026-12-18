import { appConfig } from "../config/appConfig";
import mockModels from "../data/mockModels.json";

export const CATEGORIES = ["All", "Girls", "Couples", "Guys", "Trans"];

const GENDER_TO_CATEGORY = {
  female: "Girls",
  females: "Girls",
  girl: "Girls",
  girls: "Girls",
  couple: "Couples",
  couples: "Couples",
  male: "Guys",
  males: "Guys",
  guy: "Guys",
  guys: "Guys",
  trans: "Trans",
  tranny: "Trans",
};

/**
 * Safely appends affiliate tracking parameters to any stream URL.
 */
export function buildAffiliateUrl(rawUrl, affiliateId = appConfig.AFFILIATE_ID) {
  if (!rawUrl) return "#";
  try {
    const parsed = new URL(rawUrl);
    if (affiliateId) {
      parsed.searchParams.set("userId", affiliateId);
      parsed.searchParams.set("utm_source", appConfig.SITE_NAME.toLowerCase());
    }
    return parsed.toString();
  } catch {
    const separator = rawUrl.includes("?") ? "&" : "?";
    return affiliateId
      ? `${rawUrl}${separator}userId=${encodeURIComponent(affiliateId)}`
      : rawUrl;
  }
}

/**
 * Normalizes raw Stripchat API (or mock) JSON objects into a clean UI stream model.
 */
export function normalizeModel(raw) {
  const rawGender = String(raw?.gender || raw?.modelsCountry || "female").toLowerCase();
  const category = GENDER_TO_CATEGORY[rawGender] || "Girls";
  const rawTags = Array.isArray(raw?.tags) ? raw.tags : [];
  const cleanTags = rawTags
    .map((t) => String(t).trim().toLowerCase())
    .filter(Boolean)
    .slice(0, 3);

  const rawStreamUrl =
    raw?.streamUrl ||
    raw?.modelsPageUrl ||
    (raw?.username ? `https://stripchat.com/${raw.username}` : "#");

  return {
    id: raw?.id ?? raw?.username,
    username: String(raw?.username || "Creator"),
    previewUrl:
      raw?.previewUrl ||
      raw?.snapshotUrl ||
      raw?.popularSnapshotUrl ||
      "/src/assets/images/stream_studio_amber_1795751799312.jpg",
    streamUrl: buildAffiliateUrl(rawStreamUrl, appConfig.AFFILIATE_ID),
    viewersCount: Number(raw?.viewersCount ?? raw?.viewers ?? 0),
    tags: cleanTags,
    allTags: rawTags.map((t) => String(t).trim().toLowerCase()).filter(Boolean),
    category,
    isHd: Boolean(raw?.isHd ?? raw?.isHD ?? false),
    status: String(raw?.status || "public"),
    isLive: String(raw?.status || "public").toLowerCase() !== "offline",
  };
}

/**
 * Fetches live streams with category, tag, search, and pagination support.
 */
export async function fetchStreams({
  category = "All",
  tag = "",
  search = "",
  page = 1,
  limit = appConfig.ITEMS_PER_PAGE,
} = {}) {
  let rawList = [];

  if (appConfig.USE_MOCK_DATA) {
    // Light simulated latency for smooth skeleton loading transitions
    await new Promise((resolve) => setTimeout(resolve, 220));
    rawList = mockModels;
  } else {
    const params = new URLSearchParams();
    params.set("limit", String(limit));
    params.set("offset", String((Math.max(1, page) - 1) * limit));
    if (category && category !== "All") {
      params.set("category", category.toLowerCase());
    }
    if (tag) {
      params.set("tag", tag.toLowerCase());
    }
    if (search) {
      params.set("search", search.trim());
    }

    const endpoint = appConfig.PROXY_API_URL || appConfig.WORKER_PROXY_URL || appConfig.STRIPCHAT_API_URL;
    const separator = endpoint.includes("?") ? "&" : "?";
    const response = await fetch(`${endpoint}${separator}${params.toString()}`, {
      headers: { Accept: "application/json" },
    });

    if (!response.ok) {
      throw new Error(`Failed to load live streams (HTTP ${response.status})`);
    }

    const payload = await response.json();
    rawList = Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.models)
        ? payload.models
        : Array.isArray(payload?.data)
          ? payload.data
          : [];
  }

  const normalized = rawList.map(normalizeModel);

  // Compute category totals before applying the active category filter
  const categoryCounts = {
    All: normalized.length,
    Girls: 0,
    Couples: 0,
    Guys: 0,
    Trans: 0,
  };
  const tagFreq = new Map();

  for (const item of normalized) {
    if (categoryCounts[item.category] !== undefined) {
      categoryCounts[item.category] += 1;
    }
    for (const t of item.allTags) {
      tagFreq.set(t, (tagFreq.get(t) || 0) + 1);
    }
  }

  const popularTags = Array.from(tagFreq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([name]) => name);

  const normalizedSearch = search.trim().toLowerCase();
  const normalizedTag = tag.trim().toLowerCase();

  const filtered = normalized
    .filter((item) => {
      if (category && category !== "All" && item.category !== category) {
        return false;
      }
      if (normalizedTag && !item.allTags.includes(normalizedTag)) {
        return false;
      }
      if (normalizedSearch) {
        const matchUser = item.username.toLowerCase().includes(normalizedSearch);
        const matchTag = item.allTags.some((t) => t.includes(normalizedSearch));
        const matchCategory = item.category.toLowerCase().includes(normalizedSearch);
        if (!matchUser && !matchTag && !matchCategory) {
          return false;
        }
      }
      return true;
    })
    .sort((a, b) => b.viewersCount - a.viewersCount);

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * limit;
  const streams = filtered.slice(start, start + limit);

  return {
    streams,
    total,
    page: safePage,
    totalPages,
    popularTags,
    categoryCounts,
    topStream: normalized.slice().sort((a, b) => b.viewersCount - a.viewersCount)[0] || null,
  };
}
