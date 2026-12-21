# Camfox

A dark-mode HD video catalog, interactive roleplay chat workspace, and editorial SEO blog built with React, Vite, Tailwind CSS, and serverless API endpoints—ready to deploy on **Vercel** with an automated GitHub Actions workflow.

## Features

- **HD Video Catalog (`/`, `/video`)**: Responsive video grid with lazy-loaded 16:9 thumbnails, sorting (`Latest`, `Most Popular`, `Top Rated`, `Weekly`, `Monthly`), clickable tag filters, 300ms debounced search, pagination, and an inline theater player served via `/api/video`.
- **Live Streams (`/live`)**: Branded coming-soon landing page ready to connect to your Stripchat affiliate feed when approved.
- **Roleplay Chat (`/chat`)**: Collapsible left sidebar with `localStorage`-persisted chat history, 4 adult personas (`Asian`, `Latina`, `Russian`, `Arabian` with profile info), image attachment uploads, interaction style selector (`Normal`, `Shorter`, `Detail`, `Creative`), and server-side `/api/chat` proxy defaulting to OpenRouter's free router (`openrouter/free` with automatic fallback across active `:free` models), plus optional `CHAT_MODEL` override (e.g. `cognitivecomputations/dolphin-mistral-24b-venice-edition` for paid uncensored).
- **SEO Editorial Blog (`/blog`, `/blog/:slug`)**: Dark-mode article index and reader layout with category filters, dynamic titles/descriptions, share buttons, and related guides.
- **Age Gate**: `localStorage`-persisted 18+ confirmation modal.
- **Vercel Serverless Backend (`/api/*`)**: Built-in root-level functions for `/api/video`, `/api/chat`, and `/api/streams`—no VPS required.

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in your server-side secrets:
   ```env
   OPENROUTER_API_KEY=your_openrouter_api_key
   # Optional overrides (any OpenAI-compatible uncensored provider):
   CHAT_API_KEY=
   CHAT_API_URL=
   CHAT_MODEL=
   NOTRACK_API_KEY=
   WORKER_VIDEO_URL=
   ```
   > Keep private API keys and backend endpoints server-side only (never prefix with `VITE_`).
3. Run the development server (Express + Vite on port `3000`):
   ```bash
   npm run dev
   ```
4. Typecheck and build for production:
   ```bash
   npm run lint
   npm run build
   ```

## Deploy to Vercel

This repository includes `vercel.json`, `.vercelignore`, root serverless functions in `/api/`, and a GitHub Actions workflow in `.github/workflows/deploy-vercel.yml`.

### Option 1: Vercel Git Integration (Fastest)

1. Push this repository to GitHub.
2. Open [Vercel](https://vercel.com/new) and import your repository.
3. Vercel automatically detects `vercel.json` (`Vite` preset, build command `npm run build`, output directory `dist`).
4. Add Environment Variables in **Project Settings → Environment Variables**:
   - `OPENROUTER_API_KEY` *(recommended free tier for `/chat` live replies)*
   - `CHAT_MODEL` *(optional override if a `:free` model ID rotates)*
   - `CHAT_API_URL` / `CHAT_API_KEY` *(optional overrides for any OpenAI-compatible uncensored provider)*
   - `WORKER_VIDEO_URL` *(optional HTTPS JSON override for `/api/video`)*
5. Click **Deploy**.

### Option 2: Automated GitHub Actions Workflow

The included workflow `.github/workflows/deploy-vercel.yml` automatically:
- Runs `npm run lint` and `npm run build` on every push and pull request targeting `main`.
- Deploys **Preview** builds for pull requests (from the same repo).
- Deploys **Production** builds on every push to `main` (and manual `workflow_dispatch`).

Setup steps:
1. Link your local folder to Vercel to get your project IDs:
   ```bash
   npx vercel link
   ```
   Open the generated `.vercel/project.json` to copy `orgId` and `projectId`.
2. Create an access token in **Vercel → Account Settings → Tokens**.
3. Add these secrets in **GitHub → Repository Settings → Secrets and variables → Actions**:
   - `VERCEL_TOKEN`
   - `VERCEL_ORG_ID`
   - `VERCEL_PROJECT_ID`
4. Add `OPENROUTER_API_KEY` (and optional `CHAT_MODEL`, `CHAT_API_URL`, `CHAT_API_KEY`, `WORKER_VIDEO_URL`) in **Vercel → Project Settings → Environment Variables**.
5. Push to `main` to trigger the deployment.

## Project Structure

```text
├── .github/workflows/
│   └── deploy-vercel.yml   # Automated lint, build, preview & prod Vercel deploy
├── api/
│   ├── chat.js             # POST /api/chat (Notrack roleplay proxy)
│   ├── streams.js          # GET /api/streams (Stripchat affiliate/public proxy)
│   └── video.js            # GET /api/video (Backend video feed proxy + fallback)
├── proxy/                  # Optional cPanel / Cloudflare Pages relay templates
├── worker-proxy/           # Optional external worker relay templates
├── src/
│   ├── components/         # Navbar, Footer, FoxLogo, AgeDisclaimerModal
│   ├── config/             # appConfig.js (centralized client config)
│   ├── data/               # Personas, blog articles, sample stream schema
│   ├── pages/              # VideoFeed, LiveComingSoon, RoleplayChat, Blog
│   └── services/           # API normalizers & helpers
├── server.ts               # Local Express + Vite dev/self-hosted server
├── vercel.json             # Vercel build, SPA rewrites & headers
├── .vercelignore           # Excludes non-Vercel files from deployment
└── .env.example            # Environment variable template (no secrets)
```

## Connecting Your Stripchat Affiliate Account

Open `src/config/appConfig.js` once your affiliate feed is approved:

- Set `AFFILIATE_ID` to your Stripchat affiliate ID.
- Set `USE_MOCK_DATA` to `false`.
- Keep `PROXY_API_URL` as `"/api/streams"` on Vercel (or `"/proxy/streams.php"` on cPanel).

## Alternative Hosting (No VPS)

- **Cloudflare Pages**: Build `dist/` with `npm run build` and copy `proxy/api/streams.js`, `proxy/api/chat.js`, and `worker-proxy/api/video.js` into `functions/api/`. Configure `OPENROUTER_API_KEY` (and optional `CHAT_MODEL`) in Cloudflare environment variables.
- **cPanel / Shared Hosting**: Upload `dist/` and `proxy/` into `public_html/`, then configure `OPENROUTER_API_KEY` via `.htaccess` (`SetEnv OPENROUTER_API_KEY your_key`).
