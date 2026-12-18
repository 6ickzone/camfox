/**
 * Serverless Relay for https://luma.6ickzone.workers.dev/
 * Compatible with Cloudflare Pages Functions and Vercel Serverless Functions.
 */

import { buildWorkerUrl } from "../config.js";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept",
  "Content-Type": "application/json; charset=utf-8",
};

async function forwardToWorker(searchParams) {
  const targetUrl = buildWorkerUrl(searchParams);

  const response = await fetch(targetUrl, {
    method: "GET",
    headers: {
      Accept: "application/json",
      "User-Agent": "CamfoxWorkerRelay/1.0",
    },
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    throw new Error(`Worker upstream returned HTTP ${response.status}`);
  }

  return response.json();
}

/**
 * Cloudflare Pages Functions handler
 */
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
    const data = await forwardToWorker(reqUrl.searchParams);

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
        message: "Failed to fetch data from the Cloudflare Worker proxy.",
        detail: error?.message || "Unknown error",
      }),
      { status: 502, headers: CORS_HEADERS }
    );
  }
}

/**
 * Vercel Serverless Function handler
 */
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

    const data = await forwardToWorker(searchParams);

    res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=30");
    return res.status(200).json(data);
  } catch (error) {
    return res.status(502).json({
      error: true,
      message: "Failed to fetch data from the Cloudflare Worker proxy.",
      detail: error?.message || "Unknown error",
    });
  }
}
