/**
 * Vercel Serverless Function: GET /api/video
 * Fetches the HD video catalog through the configured backend feed,
 * with automatic upstream fallback to Eporner v2 JSON API.
 *
 * Optional server-side env var:
 *   WORKER_VIDEO_URL (HTTPS endpoint returning JSON, never prefixed with VITE_)
 */

const DEFAULT_WORKER_VIDEO_URL = "https://luma.6ickzone.workers.dev/video";
const UPSTREAM_VIDEO_API = "https://www.eporner.com/api/v2/video/search/";

const ALLOWED_VIDEO_ORDERS = new Set([
  "latest",
  "most-popular",
  "top-rated",
  "top-weekly",
  "top-monthly",
]);

function isPrivateOrLocalHostname(hostname) {
  const lower = hostname.toLowerCase();
  if (
    lower === "localhost" ||
    lower === "127.0.0.1" ||
    lower === "::1" ||
    lower === "0.0.0.0" ||
    lower.endsWith(".local") ||
    lower.endsWith(".internal")
  ) {
    return true;
  }
  if (/^10\./.test(lower)) return true;
  if (/^192\.168\./.test(lower)) return true;
  if (/^169\.254\./.test(lower)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(lower)) return true;
  return false;
}

function getSafeWorkerEndpoint() {
  const raw = (process.env.WORKER_VIDEO_URL || "").trim();
  if (!raw) return DEFAULT_WORKER_VIDEO_URL;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:") return DEFAULT_WORKER_VIDEO_URL;
    if (isPrivateOrLocalHostname(parsed.hostname)) return DEFAULT_WORKER_VIDEO_URL;
    return parsed.toString();
  } catch {
    return DEFAULT_WORKER_VIDEO_URL;
  }
}

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: true, message: "Method not allowed." });
  }

  const rawQuery = typeof req.query?.search === "string" ? req.query.search.trim() : "";
  const rawTag = typeof req.query?.tag === "string" ? req.query.tag.trim() : "";
  const query = (rawQuery || rawTag || "all").slice(0, 120);

  const rawOrder = typeof req.query?.order === "string" ? req.query.order.trim() : "latest";
  const order = ALLOWED_VIDEO_ORDERS.has(rawOrder) ? rawOrder : "latest";

  const rawPage = Number(req.query?.page || 1);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.min(500, Math.floor(rawPage)) : 1;

  const rawLimit = Number(req.query?.limit || 20);
  const perPage =
    Number.isFinite(rawLimit) && rawLimit >= 1 && rawLimit <= 40
      ? Math.floor(rawLimit)
      : 20;

  try {
    // 1. Check backend worker JSON endpoint first
    const workerUrl = new URL(getSafeWorkerEndpoint());
    workerUrl.searchParams.set("query", query);
    workerUrl.searchParams.set("order", order);
    workerUrl.searchParams.set("page", String(page));
    workerUrl.searchParams.set("limit", String(perPage));

    const workerRes = await fetch(workerUrl.toString(), {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(5000),
    }).catch(() => null);

    const workerType = workerRes?.headers.get("content-type") || "";
    if (workerRes && workerRes.ok && workerType.includes("application/json")) {
      const workerJson = await workerRes.json();
      res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=30");
      return res.status(200).json(workerJson);
    }

    // 2. Fallback to upstream Eporner v2 JSON API
    const upstreamUrl = new URL(UPSTREAM_VIDEO_API);
    upstreamUrl.searchParams.set("query", query);
    upstreamUrl.searchParams.set("per_page", String(perPage));
    upstreamUrl.searchParams.set("page", String(page));
    upstreamUrl.searchParams.set("thumbsize", "big");
    upstreamUrl.searchParams.set("order", order);
    upstreamUrl.searchParams.set("gay", "0");
    upstreamUrl.searchParams.set("lq", "1");
    upstreamUrl.searchParams.set("format", "json");

    const upstreamRes = await fetch(upstreamUrl.toString(), {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(12000),
    });

    if (!upstreamRes.ok) {
      return res.status(502).json({
        error: true,
        message: `Upstream video API returned HTTP ${upstreamRes.status}.`,
      });
    }

    const data = await upstreamRes.json();
    res.setHeader("Cache-Control", "public, s-maxage=120, stale-while-revalidate=60");
    return res.status(200).json(data);
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === "TimeoutError";
    return res.status(isTimeout ? 504 : 502).json({
      error: true,
      message: isTimeout
        ? "The video feed request timed out."
        : "Unable to load videos right now.",
    });
  }
}
