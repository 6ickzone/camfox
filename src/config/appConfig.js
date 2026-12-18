/**
 * Centralized Camfox application configuration.
 *
 * For public deployment with your Stripchat Affiliate account:
 * 1. Fill in your Stripchat Affiliate ID in `AFFILIATE_ID`.
 * 2. Set `USE_MOCK_DATA` to `false`.
 * 3. Point `PROXY_API_URL` to `/proxy/streams.php` (cPanel), `/api/streams` (Vercel / Cloudflare Pages),
 *    or `https://luma.6ickzone.workers.dev/` (Cloudflare Worker proxy via `worker-proxy/`).
 */
export const appConfig = {
  SITE_NAME: "Camfox",
  USE_MOCK_DATA: true,
  STRIPCHAT_API_URL: "https://go.stripchat.com/api/models",
  PROXY_API_URL: "/api/streams",
  WORKER_PROXY_URL: "https://luma.6ickzone.workers.dev/",
  WORKER_VIDEO_URL: "https://luma.6ickzone.workers.dev/video",
  VIDEO_API_URL: "/api/video",
  CHAT_API_URL: "/api/chat",
  AFFILIATE_ID: "",
  ITEMS_PER_PAGE: 15,
};

export default appConfig;
