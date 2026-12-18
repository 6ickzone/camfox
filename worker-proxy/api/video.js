/**
 * Serverless Relay for Worker /video + Luma Eporner v2 Upstream Feed
 * Compatible with Cloudflare Pages Functions (/functions/api/video.js)
 * and Vercel Serverless Functions (/api/video.js).
 */

import { buildWorkerUrl } from "../config.js";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept",
  "Content-Type": "application/json; charset=utf-8",
};

const ALLOWED_ORDERS = new Set([
  "latest",
  "most-popular",
  "top-rated",
  "top-weekly",
  "top-monthly",
]);

async function fetchVideoFeed(searchParams) {
  // 1. Check Worker /video if it returns JSON
  try {
    const workerUrl = buildWorkerUrl(searchParams, "/video");
    const workerRes = await fetch(workerUrl, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "User-Agent": "CamfoxWorkerVideoRelay/1.0",
      },
      signal: AbortSignal.timeout(5000),
    });

    const contentType = workerRes.headers.get("content-type") || "";
    if (workerRes.ok && contentType.includes("application/json")) {
      return await workerRes.json();
    }
  } catch {
    // Fall through to Luma's upstream JSON API
  }

  // 2. Fetch directly from Luma's upstream Eporner v2 JSON API
  const rawQuery = searchParams.get("search") || searchParams.get("tag") || "all";
  const query = rawQuery.trim() || "all";
  const rawOrder = (searchParams.get("order") || "latest").trim();
  const order = ALLOWED_ORDERS.has(rawOrder) ? rawOrder : "latest";
  const pageNum = Math.max(1, Math.floor(Number(searchParams.get("page") || 1)) || 1);
  const perPage = Math.min(
    40,
    Math.max(1, Math.floor(Number(searchParams.get("limit") || 20)) || 20)
  );

  const upstream = new URL("https://www.eporner.com/api/v2/video/search/");
  upstream.searchParams.set("query", query);
  upstream.searchParams.set("per_page", String(perPage));
  upstream.searchParams.set("page", String(pageNum));
  upstream.searchParams.set("thumbsize", "big");
  upstream.searchParams.set("order", order);
  upstream.searchParams.set("gay", "0");
  upstream.searchParams.set("lq", "1");
  upstream.searchParams.set("format", "json");

  const response = await fetch(upstream.toString(), {
    method: "GET",
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(12000),
  });

  if (!response.ok) {
    throw new Error(`Upstream video API returned HTTP ${response.status}`);
  }

  return response.json();
}

export async function onRequest(context) {
  const { request } = context;

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (request.method !== "GET") {
    return new Response(JSON.stringify({ error: true, message: "Method not allowed." }), {
      status: 405,
      headers: CORS_HEADERS,
    });
  }

  try {
    const reqUrl = new URL(request.url);
    const data = await fetchVideoFeed(reqUrl.searchParams);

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
        message: "Failed to fetch video feed.",
        detail: error?.message || "Unknown error",
      }),
      { status: 502, headers: CORS_HEADERS }
    );
  }
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Accept");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method !== "GET") {
    return res.status(405).json({ error: true, message: "Method not allowed." });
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

    const data = await fetchVideoFeed(searchParams);

    res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=30");
    return res.status(200).json(data);
  } catch (error) {
    return res.status(502).json({
      error: true,
      message: "Failed to fetch video feed.",
      detail: error?.message || "Unknown error",
    });
  }
}
