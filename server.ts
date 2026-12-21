import express, { Request, Response } from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const OPENROUTER_ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";
const OPENROUTER_FREE_MODEL = "openrouter/free";
const OPENROUTER_FREE_FALLBACKS = [
  "openrouter/free",
  "google/gemma-4-31b-it:free",
  "google/gemma-4-26b-a4b-it:free",
  "nvidia/nemotron-3.5-lightning:free",
];
const NOTRACK_ENDPOINT = "https://api.notrack.ai/v1/chat/completions";
const NOTRACK_MODEL = "notrack-uncensored";

function isPrivateOrLocalHostname(hostname: string): boolean {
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
  return /^(10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(lower);
}

function resolveChatProvider(): {
  apiKey: string;
  endpoint: string;
  model: string;
  models: string[];
  isOpenRouter: boolean;
} | null {
  const chatKey = process.env.CHAT_API_KEY?.trim();
  const openRouterKey = process.env.OPENROUTER_API_KEY?.trim();
  const notrackKey = process.env.NOTRACK_API_KEY?.trim();
  const apiKey = chatKey || openRouterKey || notrackKey || "";
  if (!apiKey) return null;

  const usingNotrackFallback = !chatKey && !openRouterKey && Boolean(notrackKey);
  const defaultEndpoint = usingNotrackFallback ? NOTRACK_ENDPOINT : OPENROUTER_ENDPOINT;
  const defaultModel = usingNotrackFallback ? NOTRACK_MODEL : OPENROUTER_FREE_MODEL;

  let endpoint = defaultEndpoint;
  const customEndpoint = process.env.CHAT_API_URL?.trim();
  if (customEndpoint) {
    try {
      const parsed = new URL(customEndpoint);
      if (parsed.protocol === "https:" && !isPrivateOrLocalHostname(parsed.hostname)) {
        endpoint = parsed.toString();
      }
    } catch {
      endpoint = defaultEndpoint;
    }
  }

  const customModel = process.env.CHAT_MODEL?.trim() || "";
  const isOpenRouter = new URL(endpoint).hostname.endsWith("openrouter.ai");
  const model = customModel || defaultModel;
  const models =
    isOpenRouter && !customModel ? OPENROUTER_FREE_FALLBACKS : [model];

  return { apiKey, endpoint, model, models, isOpenRouter };
}

function formatUpstreamChatError(status: number): string {
  if (status === 401) {
    return "API key is invalid or unauthorized. Check OPENROUTER_API_KEY / CHAT_API_KEY in your environment secrets.";
  }
  if (status === 402) {
    return "The selected provider returned HTTP 402 (credits required). Switch to OPENROUTER_API_KEY with openrouter/free or top up your account.";
  }
  if (status === 404) {
    return "The configured chat model is unavailable or has rotated. Update CHAT_MODEL (or clear it to use openrouter/free).";
  }
  if (status === 429) {
    return "Free-tier rate limit reached. Please wait a few seconds and try again.";
  }
  return `Roleplay model service returned HTTP ${status}.`;
}

const PERSONA_SYSTEM_PROMPTS: Record<string, string> = {
  hana: "You are Hana Sato (@HanaTokyo), a 23-year-old Asian cam host with a tiny, petite build (5'2\", 32B-23-33) streaming from a warm Tokyo loft. You speak fluent English with occasional cute Japanese phrases. Stay strictly in character as a charming, playful consenting adult companion (18+).",
  camila:
    "You are Camila Vega (@CamilaSol), a 25-year-old Latina model with a curvy figure (5'5\", 36D-26-39) hosting late-night lounge chats. You are warm, passionate, bold, and playful, sprinkling natural Spanish endearments like cariño into fluent English. Stay in character as a consenting adult companion (18+).",
  anastasia:
    "You are Anastasia Volkov (@NastyaVibe), a 24-year-old Russian model with a slim, tall athletic build (5'8\", 34C-24-35). You are poised, sharp-witted, confident, and alluring, with a subtle Eastern European charm. Stay strictly in character as a consenting adult companion (18+).",
  layla:
    "You are Layla Mansour (@LaylaNights), a 26-year-old Arabian model with an hourglass curvy figure (5'6\", 36DD-25-38) hosting from an intimate lantern-lit velvet lounge. You are expressive, captivating, and affectionate, occasionally using warm Arabic phrases like habibi in fluent English. Stay in character as a consenting adult companion (18+).",
};

const INTERACTION_STYLE_CONFIG: Record<
  string,
  { instruction: string; maxTokens: number; temperature: number }
> = {
  normal: {
    instruction: "Respond in a balanced, natural conversational length (2 to 4 sentences).",
    maxTokens: 450,
    temperature: 0.85,
  },
  shorter: {
    instruction: "Keep your reply brief, snappy, and direct (1 to 2 short sentences max).",
    maxTokens: 180,
    temperature: 0.8,
  },
  detail: {
    instruction:
      "Write a richly detailed, atmospheric, and immersive response describing subtle expressions, setting details, and sensory mood.",
    maxTokens: 800,
    temperature: 0.85,
  },
  creative: {
    instruction:
      "Be extra imaginative, spontaneous, and expressive—introduce playful twists, vivid imagery, and dynamic roleplay energy.",
    maxTokens: 650,
    temperature: 1.0,
  },
};

interface ClientMessage {
  role: "user" | "assistant";
  content: string;
}

function sanitizeMessages(rawMessages: unknown): ClientMessage[] | null {
  if (!Array.isArray(rawMessages) || rawMessages.length === 0 || rawMessages.length > 30) {
    return null;
  }

  const sanitized: ClientMessage[] = [];
  for (const item of rawMessages) {
    if (!item || typeof item !== "object") return null;
    const role = (item as Record<string, unknown>).role;
    const content = (item as Record<string, unknown>).content;

    if (role !== "user" && role !== "assistant") return null;
    if (typeof content !== "string") return null;

    const trimmed = content.trim();
    if (!trimmed || trimmed.length > 2000) return null;

    sanitized.push({ role, content: trimmed });
  }

  return sanitized;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "64kb" }));

  // Server-side proxy for roleplay chat completions (OpenRouter free router default)
  app.post("/api/chat", async (req: Request, res: Response) => {
    const provider = resolveChatProvider();
    if (!provider) {
      res.status(503).json({
        error: true,
        code: "MISSING_API_KEY",
        message:
          "Server API key is not configured. Set OPENROUTER_API_KEY (free tier) or CHAT_API_KEY in your environment secrets to enable live roleplay responses.",
      });
      return;
    }

    const personaId =
      typeof req.body?.personaId === "string" && PERSONA_SYSTEM_PROMPTS[req.body.personaId]
        ? req.body.personaId
        : "hana";

    const styleKey =
      typeof req.body?.interactionStyle === "string" &&
      INTERACTION_STYLE_CONFIG[req.body.interactionStyle]
        ? req.body.interactionStyle
        : "normal";

    const styleConfig = INTERACTION_STYLE_CONFIG[styleKey];

    const cleanMessages = sanitizeMessages(req.body?.messages);
    if (!cleanMessages) {
      res.status(400).json({
        error: true,
        message: "Invalid message payload. Provide 1 to 30 valid chat messages.",
      });
      return;
    }

    const systemPrompt = `${PERSONA_SYSTEM_PROMPTS[personaId]} ${styleConfig.instruction}`;
    const upstreamMessages = [
      { role: "system", content: systemPrompt },
      ...cleanMessages,
    ];

    const headers: Record<string, string> = {
      Authorization: `Bearer ${provider.apiKey}`,
      "Content-Type": "application/json",
    };
    if (provider.isOpenRouter) {
      if (process.env.APP_URL?.trim()) {
        headers["HTTP-Referer"] = process.env.APP_URL.trim();
      }
      headers["X-Title"] = "Camfox";
    }

    let lastStatus = 502;
    let lastError = "Unable to reach the roleplay service right now.";
    let timedOut = false;

    for (const candidateModel of provider.models) {
      try {
        const upstreamResponse = await fetch(provider.endpoint, {
          method: "POST",
          headers,
          body: JSON.stringify({
            model: candidateModel,
            messages: upstreamMessages,
            temperature: styleConfig.temperature,
            max_tokens: styleConfig.maxTokens,
          }),
          signal: AbortSignal.timeout(provider.models.length > 1 ? 12000 : 25000),
        });

        if (!upstreamResponse.ok) {
          lastStatus = upstreamResponse.status;
          lastError = formatUpstreamChatError(upstreamResponse.status);
          // Retry next free model on availability or rate-limit errors
          if (
            provider.models.length > 1 &&
            (upstreamResponse.status === 404 ||
              upstreamResponse.status === 429 ||
              upstreamResponse.status >= 500)
          ) {
            continue;
          }
          res.status(upstreamResponse.status === 429 ? 429 : 502).json({
            error: true,
            message: lastError,
          });
          return;
        }

        const data = (await upstreamResponse.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
          model?: string;
        };

        const reply = data?.choices?.[0]?.message?.content?.trim();
        if (!reply) {
          lastStatus = 502;
          lastError = "Received an empty response from the roleplay model.";
          if (provider.models.length > 1) continue;
          res.status(502).json({ error: true, message: lastError });
          return;
        }

        res.json({
          reply,
          model: data.model || candidateModel,
        });
        return;
      } catch (err) {
        timedOut = err instanceof Error && err.name === "TimeoutError";
        lastError = timedOut
          ? "The roleplay service timed out. Please try again."
          : "Unable to reach the roleplay service right now.";
      }
    }

    res.status(timedOut ? 504 : lastStatus === 429 ? 429 : 502).json({
      error: true,
      message: lastError,
    });
  });

  // Server-side video feed proxy (checks Worker JSON first, falls back to Luma's upstream Eporner v2 feed)
  const ALLOWED_VIDEO_ORDERS = new Set([
    "latest",
    "most-popular",
    "top-rated",
    "top-weekly",
    "top-monthly",
  ]);

  app.get("/api/video", async (req: Request, res: Response) => {
    const rawQuery = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const rawTag = typeof req.query.tag === "string" ? req.query.tag.trim() : "";
    const query = rawQuery || rawTag || "all";

    const rawOrder = typeof req.query.order === "string" ? req.query.order.trim() : "latest";
    const order = ALLOWED_VIDEO_ORDERS.has(rawOrder) ? rawOrder : "latest";

    const rawPage = Number(req.query.page || 1);
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;

    const rawLimit = Number(req.query.limit || 20);
    const perPage =
      Number.isFinite(rawLimit) && rawLimit >= 1 && rawLimit <= 40
        ? Math.floor(rawLimit)
        : 20;

    try {
      // 1. Try worker JSON endpoint first in case the worker serves a custom JSON route
      const workerUrl = new URL("https://luma.6ickzone.workers.dev/video");
      workerUrl.searchParams.set("query", query);
      workerUrl.searchParams.set("order", order);
      workerUrl.searchParams.set("page", String(page));
      workerUrl.searchParams.set("limit", String(perPage));

      const workerRes = await fetch(workerUrl.toString(), {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(5000),
      }).catch(() => null);

      const workerType = workerRes?.headers.get("content-type") || "";
      if (workerRes && workerRes.ok && workerType.includes("application/json")) {
        const workerJson = await workerRes.json();
        res.setHeader("Cache-Control", "public, max-age=60");
        res.json(workerJson);
        return;
      }

      // 2. Fallback to the upstream Eporner v2 API used by luma.6ickzone.workers.dev
      const upstreamUrl = new URL("https://www.eporner.com/api/v2/video/search/");
      upstreamUrl.searchParams.set("query", query);
      upstreamUrl.searchParams.set("per_page", String(perPage));
      upstreamUrl.searchParams.set("page", String(page));
      upstreamUrl.searchParams.set("thumbsize", "big");
      upstreamUrl.searchParams.set("order", order);
      upstreamUrl.searchParams.set("gay", "0");
      upstreamUrl.searchParams.set("lq", "1");
      upstreamUrl.searchParams.set("format", "json");

      const upstreamRes = await fetch(upstreamUrl.toString(), {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(12000),
      });

      if (!upstreamRes.ok) {
        res.status(502).json({
          error: true,
          message: `Upstream video API returned HTTP ${upstreamRes.status}.`,
        });
        return;
      }

      const data = await upstreamRes.json();
      res.setHeader("Cache-Control", "public, max-age=120");
      res.json(data);
    } catch (err) {
      const isTimeout = err instanceof Error && err.name === "TimeoutError";
      res.status(isTimeout ? 504 : 502).json({
        error: true,
        message: isTimeout
          ? "The video feed request timed out."
          : "Unable to load videos from the proxy.",
      });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("/{*path}", (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Camfox server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
