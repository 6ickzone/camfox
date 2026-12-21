/**
 * Vercel Serverless Function: GET /api/streams
 * Same-origin proxy for Stripchat affiliate / public live stream feeds.
 */

const AFFILIATE_UPSTREAM_URL = "https://go.stripchat.com/api/models";
const PUBLIC_FRONT_UPSTREAM_URL = "https://stripchat.com/api/front/models";
const ALLOWED_PARAMS = [
  "limit",
  "offset",
  "category",
  "tag",
  "primaryTag",
  "modelsCountry",
  "userId",
];

function buildUpstreamUrl(queryObj = {}) {
  const usePublicFront = queryObj.source === "public";
  const target = new URL(
    usePublicFront ? PUBLIC_FRONT_UPSTREAM_URL : AFFILIATE_UPSTREAM_URL
  );

  for (const key of ALLOWED_PARAMS) {
    const raw = queryObj[key];
    if (typeof raw === "string" && raw.trim() !== "") {
      const value = raw.trim().slice(0, 100);
      if (usePublicFront && key === "category" && !queryObj.primaryTag) {
        target.searchParams.set("primaryTag", value);
      } else {
        target.searchParams.set(key, value);
      }
    }
  }

  const rawLimit = Number(target.searchParams.get("limit") || 30);
  const safeLimit =
    Number.isFinite(rawLimit) && rawLimit >= 1 && rawLimit <= 100
      ? Math.floor(rawLimit)
      : 30;
  target.searchParams.set("limit", String(safeLimit));

  return target.toString();
}

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: true, message: "Method not allowed." });
  }

  try {
    const targetUrl = buildUpstreamUrl(req.query);
    const upstreamRes = await fetch(targetUrl, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "User-Agent": "Mozilla/5.0 (compatible; CamfoxAggregator/1.0)",
      },
      signal: AbortSignal.timeout(12000),
    });

    if (!upstreamRes.ok) {
      return res.status(502).json({
        error: true,
        message: `Upstream streams API returned HTTP ${upstreamRes.status}.`,
      });
    }

    const data = await upstreamRes.json();
    res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=30");
    return res.status(200).json(data);
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === "TimeoutError";
    return res.status(isTimeout ? 504 : 502).json({
      error: true,
      message: isTimeout
        ? "The live stream feed request timed out."
        : "Failed to fetch live stream data.",
    });
  }
}
