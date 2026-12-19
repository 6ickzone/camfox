# Camfox

A dark-mode live stream aggregator built with React, Vite, Tailwind CSS, and Express/Serverless proxies, featuring an SEO editorial blog (`/blog`) and an interactive roleplay chat workspace (`/chat`).

## Features

- **Live Stream Directory (soon) (`/`)**: Responsive 5/4/2 grid with 16:9 lazy-loaded cards, `LIVE` and `HD` indicators, viewer counts, category tabs (`All`, `Girls`, `Couples`, `Guys`, `Trans`), clickable tags, 300ms debounced search, pagination, and a `localStorage`-persisted 18+ age verification modal.
- **Worker Video Feed (`/video`)**: Dedicated video grid and inline theater player powered by `https://luma.6ickzone.workers.dev/video`.
- **SEO Editorial Blog (`/blog`, `/blog/:slug`)**: Dark-mode article listing and reading layout with category filters, dynamic page titles/descriptions, share buttons, and related guides.
- **Roleplay Chat (`/chat`)**: Collapsible left sidebar with `localStorage`-persisted conversation history, persona switcher, image attachment uploads, interaction style selector (`Normal`, `Shorter`, `Detail`, `Creative`), and a server-side proxy (`/api/chat`) for `notrack-uncensored`.
- **Zero-VPS Proxies (`proxy/` & `worker-proxy/`)**: Includes ready-to-deploy CORS relay scripts for cPanel (`proxy/streams.php`, `proxy/chat.php`, `worker-proxy/streams.php`, `worker-proxy/video.php`), Cloudflare Pages / Vercel (`proxy/api/streams.js`, `proxy/api/chat.js`, `worker-proxy/api/streams.js`, `worker-proxy/api/video.js`), and a dedicated Cloudflare Worker connector (`worker-proxy/`) targeting `https://luma.6ickzone.workers.dev/` and `/video`.

## Quick Start

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables (copy `.env.example` to `.env` locally or set secrets in your hosting dashboard):
   ```env
   NOTRACK_API_KEY="your_notrack_api_key"
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build
   ```

## Connecting Your Stripchat Affiliate Account

Open `src/config/appConfig.js` and update the configuration once your Stripchat affiliate feed is approved:

- Set `AFFILIATE_ID` to your approved Stripchat affiliate ID.
- Set `USE_MOCK_DATA` to `false`.
- Set `PROXY_API_URL` to match your hosting setup:
  - **Cloudflare Worker (`worker-proxy/`)**: `https://luma.6ickzone.workers.dev/` (or `/worker-proxy/streams.php` / `/worker-proxy/api/streams`)
  - **cPanel / Shared Hosting**: `/proxy/streams.php`
  - **Vercel / Cloudflare Pages**: `/api/streams`

## Deploying Without a VPS

- **Vercel / Cloudflare Pages**: Deploy the Vite frontend (`npm run build` -> `dist/`) and copy `proxy/api/streams.js` and `proxy/api/chat.js` (or `worker-proxy/api/streams.js`) into your platform's `/api` (Vercel) or `/functions/api` (Cloudflare Pages) directory. Add `NOTRACK_API_KEY` in project Environment Variables.
- **cPanel / Cloud Hosting**: Upload the contents of `dist/`, `proxy/`, and `worker-proxy/` to `public_html/`, then set `NOTRACK_API_KEY` via `.htaccess` (`SetEnv NOTRACK_API_KEY your_key`) if using `/chat`.
