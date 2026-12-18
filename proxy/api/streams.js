/**
 * Camfox Serverless Anti-CORS Proxy
 * Ready to deploy on Cloudflare Pages Functions (/functions/api/streams.js)
 * or Vercel Serverless Functions (/api/streams.js).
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

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept",
  "Content-Type": "application/json; charset=utf-8",
};

function buildUpstreamUrl(searchParams) {
  const usePublicFront = searchParams.get("source") === "public";
  const target = new URL(
    usePublicFront ? PUBLIC_FRONT_UPSTREAM_URL : AFFILIATE_UPSTREAM_URL
  );

  for (const key of ALLOWED_PARAMS) {
    const value = searchParams.get(key);
    if (value && value.trim() !== "") {
      if (usePublicFront && key === "category" && !searchParams.has("primaryTag")) {
        target.searchParams.set("primaryTag", value.trim());
      } else {
        target.searchParams.set(key, value.trim());
      }
    }
  }

  if (!target.searchParams.has("limit")) {
    target.searchParams.set("limit", "30");
  }

  return target.toString();
}

async function fetchUpstreamStreams(targetUrl) {
  const response = await fetch(targetUrl, {
    headers: {
      Accept: "application/json",
      "User-Agent": "Mozilla/5.0 (compatible; CamfoxAggregator/1.0)",
    },
  });

  if (!response.ok) {
    throw new Error(`Upstream API returned HTTP ${response.status}`);
  }

  return response.json();
}

/**
 * Cloudflare Pages Functions handler (Web Fetch Standard)
 */
export async function onRequest(context) {
  const { request } = context;

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  try {
    const reqUrl = new URL(request.url);
    const targetUrl = buildUpstreamUrl(reqUrl.searchParams);
    const data = await fetchUpstreamStreams(targetUrl);

    return new Response(JSON.stringify(data), {
      status: 200,
      headers: {
        ...CORS_HEADERS,
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=30",
      },
    });
  } catch (error) {
    return new Response(
      JSON.stringify({
        error: true,
        message: "Failed to fetch live stream data from upstream Stripchat API.",
        detail: error?.message || "Unknown error",
      }),
      { status: 502, headers: CORS_HEADERS }
    );
  }
}

/**
 * Vercel Serverless Function handler (Node.js runtime)
 */
export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Accept");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  try {
    const searchParams = new URLSearchParams();
    if (req.query && typeof req.query === "object") {
      for (const [key, val] of Object.entries(req.query)) {
        if (typeof val === "string") {
          searchParams.set(key, val);
        }
      }
    }

    const targetUrl = buildUpstreamUrl(searchParams);
    const data = await fetchUpstreamStreams(targetUrl);

    res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=30");
    return res.status(200).json(data);
  } catch (error) {
    return res.status(502).json({
      error: true,
      message: "Failed to fetch live stream data from upstream Stripchat API.",
      detail: error?.message || "Unknown error",
    });
  }
}
