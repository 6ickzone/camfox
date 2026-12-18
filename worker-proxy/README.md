# Worker Proxy Connector (`https://luma.6ickzone.workers.dev/`)

This folder provides ready-to-use connectors and relay handlers targeting your Cloudflare Worker proxy at `https://luma.6ickzone.workers.dev/` and its `/video` endpoint (`https://luma.6ickzone.workers.dev/video`).

## Included Files

- `config.js` — Fixed target Worker URLs (`WORKER_TARGET_URL`, `WORKER_VIDEO_URL`) and allowlisted query parameter builder (`buildWorkerUrl`).
- `client.js` — Direct JS helpers (`fetchFromWorkerProxy` for `/` and `fetchVideosFromWorkerProxy` for `/video`).
- `api/streams.js` — Serverless relay for `/` compatible with Vercel (`/api/streams`) and Cloudflare Pages (`/functions/api/streams`).
- `api/video.js` — Serverless relay for `/video` compatible with Vercel (`/api/video`) and Cloudflare Pages (`/functions/api/video`).
- `streams.php` — Lightweight cPanel PHP cURL relay for `/` with 60-second file caching.
- `video.php` — Lightweight cPanel PHP cURL relay for `/video` with 60-second file caching.

## Usage in Camfox

To route Camfox live stream and `/video` requests through the Cloudflare Worker, check `src/config/appConfig.js`:

```js
export const appConfig = {
  SITE_NAME: "Camfox",
  USE_MOCK_DATA: false,
  PROXY_API_URL: "https://luma.6ickzone.workers.dev/",
  WORKER_VIDEO_URL: "https://luma.6ickzone.workers.dev/video",
  // Or route through the relays in this folder:
  // PROXY_API_URL: "/worker-proxy/streams.php",
  // WORKER_VIDEO_URL: "/worker-proxy/video.php",
};
```
