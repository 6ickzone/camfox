import { appConfig } from "../config/appConfig";

const ALLOWED_EMBED_HOSTS = new Set([
  "www.eporner.com",
  "eporner.com",
  "luma.6ickzone.workers.dev",
]);

export const VIDEO_ORDERS = [
  { value: "latest", label: "Latest" },
  { value: "most-popular", label: "Most Popular" },
  { value: "top-rated", label: "Top Rated" },
  { value: "top-weekly", label: "Weekly" },
  { value: "top-monthly", label: "Monthly" },
];

export function isSafeHttpUrl(rawUrl) {
  if (typeof rawUrl !== "string") return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/src/assets/")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function isAllowedEmbedUrl(rawUrl) {
  if (typeof rawUrl !== "string") return false;
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === "https:" && ALLOWED_EMBED_HOSTS.has(parsed.hostname);
  } catch {
    return false;
  }
}

function formatDuration(raw) {
  if (typeof raw?.length_min === "string" && raw.length_min.trim()) {
    return raw.length_min.trim();
  }
  if (typeof raw?.duration === "string" && raw.duration.trim()) {
    return raw.duration.trim();
  }
  const seconds = Number(raw?.length_sec ?? raw?.duration);
  if (!Number.isFinite(seconds) || seconds <= 0) return "";
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  return hrs > 0
    ? `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
    : `${mins}:${String(secs).padStart(2, "0")}`;
}

function isPlayableDirectMedia(url) {
  if (!isSafeHttpUrl(url)) return false;
  return /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url);
}

export function normalizeVideoItem(raw, index = 0) {
  const rawThumb =
    raw?.default_thumb?.src ||
    raw?.thumbnail ||
    raw?.thumbnailUrl ||
    raw?.previewUrl ||
    raw?.poster ||
    raw?.cover ||
    "";

  const rawDirectMedia =
    raw?.videoUrl || raw?.mp4Url || raw?.mp4 || raw?.src || raw?.mediaUrl || "";

  const rawEmbed = raw?.embed || raw?.embedUrl || "";

  const rawTags = Array.isArray(raw?.tags)
    ? raw.tags
    : typeof raw?.keywords === "string"
      ? raw.keywords.split(",").map((k) => k.trim())
      : [];

  const tags = rawTags
    .map((t) => String(t).trim().toLowerCase())
    .filter(Boolean)
    .slice(0, 3);

  const safeVideoUrl = isSafeHttpUrl(rawDirectMedia) ? rawDirectMedia.trim() : "";
  const safeEmbedUrl = isAllowedEmbedUrl(rawEmbed) ? rawEmbed.trim() : "";
  const safeThumbUrl = isSafeHttpUrl(rawThumb)
    ? rawThumb.trim()
    : "/src/assets/images/stream_studio_amber_1795751799312.jpg";

  return {
    id: raw?.id ?? raw?.slug ?? `video-${index}`,
    title: String(raw?.title || raw?.name || raw?.username || `Video #${index + 1}`),
    creator: String(raw?.creator || raw?.author || raw?.username || "Camfox Video"),
    thumbnailUrl: safeThumbUrl,
    videoUrl: safeVideoUrl,
    embedUrl: safeEmbedUrl,
    isDirectVideo: isPlayableDirectMedia(safeVideoUrl),
    duration: formatDuration(raw),
    viewsCount: Number(raw?.views ?? raw?.viewsCount ?? raw?.viewersCount ?? 0),
    rate: raw?.rate ? String(raw.rate) : "",
    added: raw?.added ? String(raw.added) : "",
    tags,
    isHd: Boolean(raw?.isHd ?? raw?.isHD ?? raw?.hd ?? true),
  };
}

/**
 * Fetches videos via /api/video (which routes through the server proxy / worker),
 * with an automatic direct CORS-enabled fallback to Eporner API v2 for static deployments.
 */
export async function fetchWorkerVideos({
  search = "",
  tag = "",
  order = "latest",
  page = 1,
  limit = 20,
} = {}) {
  const safePage = Math.max(1, Math.floor(Number(page) || 1));
  const safeLimit = Math.min(40, Math.max(1, Math.floor(Number(limit) || 20)));
  const queryText = search.trim() || tag.trim() || "all";

  let payload = null;

  // 1. Primary path: local/serverless /api/video proxy
  try {
    const proxyEndpoint = appConfig.VIDEO_API_URL || "/api/video";
    const proxyUrl = new URL(
      proxyEndpoint,
      typeof window !== "undefined" ? window.location.origin : "http://localhost:3000"
    );
    proxyUrl.searchParams.set("limit", String(safeLimit));
    proxyUrl.searchParams.set("page", String(safePage));
    proxyUrl.searchParams.set("order", order);
    if (queryText && queryText !== "all") {
      proxyUrl.searchParams.set("search", queryText);
    }

    const res = await fetch(proxyUrl.toString(), {
      method: "GET",
      headers: { Accept: "application/json" },
    });

    const contentType = res.headers.get("content-type") || "";
    if (res.ok && contentType.includes("application/json")) {
      payload = await res.json();
    }
  } catch {
    // Fall back to direct CORS-enabled upstream feed below
  }

  // 2. Fallback path for pure static hosting (Eporner v2 sends Access-Control-Allow-Origin: *)
  if (!payload) {
    const directUrl = new URL("https://www.eporner.com/api/v2/video/search/");
    directUrl.searchParams.set("query", queryText);
    directUrl.searchParams.set("per_page", String(safeLimit));
    directUrl.searchParams.set("page", String(safePage));
    directUrl.searchParams.set("thumbsize", "big");
    directUrl.searchParams.set("order", order);
    directUrl.searchParams.set("gay", "0");
    directUrl.searchParams.set("lq", "1");
    directUrl.searchParams.set("format", "json");

    const directRes = await fetch(directUrl.toString(), {
      method: "GET",
      headers: { Accept: "application/json" },
    });

    if (!directRes.ok) {
      throw new Error(`Video API returned HTTP ${directRes.status}`);
    }
    payload = await directRes.json();
  }

  const rawList = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.videos)
      ? payload.videos
      : Array.isArray(payload?.items)
        ? payload.items
        : Array.isArray(payload?.results)
          ? payload.results
          : Array.isArray(payload?.data)
            ? payload.data
            : [];

  const videos = rawList.map((item, idx) => normalizeVideoItem(item, idx));
  const totalPages = Math.max(
    1,
    Math.min(500, Number(payload?.total_pages) || (videos.length >= safeLimit ? safePage + 1 : safePage))
  );
  const totalCount = Number(payload?.total_count) || videos.length;

  return {
    videos,
    page: safePage,
    totalPages,
    totalCount,
  };
}
