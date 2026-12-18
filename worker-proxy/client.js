import { buildWorkerUrl } from "./config.js";

/**
 * Direct client/Node helper to fetch live stream JSON from the Cloudflare Worker proxy.
 * Target: https://luma.6ickzone.workers.dev/
 */
export async function fetchFromWorkerProxy(params = {}) {
  const url = buildWorkerUrl(params, "/");

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    throw new Error(`Worker proxy returned HTTP ${response.status}`);
  }

  return response.json();
}

/**
 * Direct client/Node helper to fetch video feed JSON from the Cloudflare Worker /video endpoint.
 * Target: https://luma.6ickzone.workers.dev/video
 */
export async function fetchVideosFromWorkerProxy(params = {}) {
  const url = buildWorkerUrl(params, "/video");

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    throw new Error(`Worker /video proxy returned HTTP ${response.status}`);
  }

  return response.json();
}

export default fetchFromWorkerProxy;
