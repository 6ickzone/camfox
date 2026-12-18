/**
 * Cloudflare Worker Proxy Configuration
 * Target Worker URLs for live stream and video aggregation requests.
 */
export const WORKER_ORIGIN = "https://luma.6ickzone.workers.dev";
export const WORKER_TARGET_URL = `${WORKER_ORIGIN}/`;
export const WORKER_VIDEO_URL = `${WORKER_ORIGIN}/video`;

const ALLOWED_WORKER_PATHS = new Set(["/", "/video"]);

export const ALLOWED_QUERY_PARAMS = [
  "limit",
  "offset",
  "page",
  "category",
  "tag",
  "primaryTag",
  "modelsCountry",
  "userId",
  "search",
  "q",
  "source",
];

/**
 * Safely builds the target Worker URL with an allowlisted path ("/" or "/video")
 * and allowlisted query parameters.
 */
export function buildWorkerUrl(paramsInput = {}, path = "/") {
  const normalizedPath = path === "video" || path === "/video" ? "/video" : "/";
  if (!ALLOWED_WORKER_PATHS.has(normalizedPath)) {
    throw new Error("Unsupported worker endpoint path.");
  }

  const target = new URL(normalizedPath, WORKER_ORIGIN);
  const searchParams =
    paramsInput instanceof URLSearchParams
      ? paramsInput
      : new URLSearchParams(
          Object.entries(paramsInput).filter(
            ([, v]) => v !== undefined && v !== null && String(v).trim() !== ""
          )
        );

  for (const key of ALLOWED_QUERY_PARAMS) {
    const val = searchParams.get(key);
    if (val && val.trim() !== "") {
      target.searchParams.set(key, val.trim());
    }
  }

  if (!target.searchParams.has("limit")) {
    target.searchParams.set("limit", "30");
  }

  return target.toString();
}
