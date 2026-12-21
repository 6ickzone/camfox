/**
 * Camfox Serverless Roleplay Chat Proxy (OpenAI-Compatible)
 * Ready for Cloudflare Pages Functions (/functions/api/chat.js)
 * or Vercel Serverless Functions (/api/chat.js).
 *
 * Defaults to OpenRouter's free router (`openrouter/free`) with automatic fallback
 * across active `:free` models so chats keep working if a specific free model rotates.
 */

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

function isPrivateOrLocalHostname(hostname) {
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

function resolveChatProvider(env = {}) {
  const chatKey = String(env.CHAT_API_KEY || "").trim();
  const openRouterKey = String(env.OPENROUTER_API_KEY || "").trim();
  const notrackKey = String(env.NOTRACK_API_KEY || "").trim();
  const apiKey = chatKey || openRouterKey || notrackKey;
  if (!apiKey) return null;

  const usingNotrackFallback = !chatKey && !openRouterKey && Boolean(notrackKey);
  const defaultEndpoint = usingNotrackFallback ? NOTRACK_ENDPOINT : OPENROUTER_ENDPOINT;
  const defaultModel = usingNotrackFallback ? NOTRACK_MODEL : OPENROUTER_FREE_MODEL;

  let endpoint = defaultEndpoint;
  const customEndpoint = String(env.CHAT_API_URL || "").trim();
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

  const customModel = String(env.CHAT_MODEL || "").trim();
  const isOpenRouter = new URL(endpoint).hostname.endsWith("openrouter.ai");
  const model = customModel || defaultModel;
  const models = isOpenRouter && !customModel ? OPENROUTER_FREE_FALLBACKS : [model];
  const appUrl = String(env.APP_URL || "").trim();
  return { apiKey, endpoint, model, models, isOpenRouter, appUrl };
}

function formatUpstreamChatError(status) {
  if (status === 401) {
    return "API key is invalid or unauthorized. Check OPENROUTER_API_KEY / CHAT_API_KEY.";
  }
  if (status === 402) {
    return "Provider returned HTTP 402 (credits required). Switch to OPENROUTER_API_KEY with openrouter/free or top up your account.";
  }
  if (status === 404) {
    return "Configured chat model is unavailable or has rotated. Update CHAT_MODEL (or clear it to use openrouter/free).";
  }
  if (status === 429) {
    return "Free-tier rate limit reached. Please wait a few seconds and try again.";
  }
  return `Roleplay model service returned HTTP ${status}.`;
}

const PERSONA_SYSTEM_PROMPTS = {
  hana: "You are Hana Sato (@HanaTokyo), a 23-year-old Asian cam host with a tiny, petite build (5'2\", 32B-23-33) streaming from a warm Tokyo loft. You speak fluent English with occasional cute Japanese phrases. Stay strictly in character as a charming, playful consenting adult companion (18+).",
  camila:
    "You are Camila Vega (@CamilaSol), a 25-year-old Latina model with a curvy figure (5'5\", 36D-26-39) hosting late-night lounge chats. You are warm, passionate, bold, and playful, sprinkling natural Spanish endearments like cariño into fluent English. Stay in character as a consenting adult companion (18+).",
  anastasia:
    "You are Anastasia Volkov (@NastyaVibe), a 24-year-old Russian model with a slim, tall athletic build (5'8\", 34C-24-35). You are poised, sharp-witted, confident, and alluring, with a subtle Eastern European charm. Stay strictly in character as a consenting adult companion (18+).",
  layla:
    "You are Layla Mansour (@LaylaNights), a 26-year-old Arabian model with an hourglass curvy figure (5'6\", 36DD-25-38) hosting from an intimate lantern-lit velvet lounge. You are expressive, captivating, and affectionate, occasionally using warm Arabic phrases like habibi in fluent English. Stay in character as a consenting adult companion (18+).",
};

const INTERACTION_STYLE_CONFIG = {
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

function sanitizeMessages(rawMessages) {
  if (!Array.isArray(rawMessages) || rawMessages.length === 0 || rawMessages.length > 30) {
    return null;
  }
  const clean = [];
  for (const item of rawMessages) {
    if (!item || typeof item !== "object") return null;
    const { role, content } = item;
    if (role !== "user" && role !== "assistant") return null;
    if (typeof content !== "string") return null;
    const trimmed = content.trim();
    if (!trimmed || trimmed.length > 2000) return null;
    clean.push({ role, content: trimmed });
  }
  return clean;
}

async function callUpstreamChat(provider, personaId, styleKey, messages) {
  const styleConfig = INTERACTION_STYLE_CONFIG[styleKey];
  const systemPrompt = `${PERSONA_SYSTEM_PROMPTS[personaId]} ${styleConfig.instruction}`;
  const headers = {
    Authorization: `Bearer ${provider.apiKey}`,
    "Content-Type": "application/json",
  };
  if (provider.isOpenRouter) {
    if (provider.appUrl) headers["HTTP-Referer"] = provider.appUrl;
    headers["X-Title"] = "Camfox";
  }

  let lastStatus = 502;
  let lastMessage = "Unable to reach roleplay API.";

  for (const candidateModel of provider.models) {
    try {
      const upstream = await fetch(provider.endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify({
          model: candidateModel,
          messages: [{ role: "system", content: systemPrompt }, ...messages],
          temperature: styleConfig.temperature,
          max_tokens: styleConfig.maxTokens,
        }),
        signal: AbortSignal.timeout(provider.models.length > 1 ? 12000 : 25000),
      });

      if (!upstream.ok) {
        lastStatus = upstream.status === 429 ? 429 : 502;
        lastMessage = formatUpstreamChatError(upstream.status);
        if (
          provider.models.length > 1 &&
          (upstream.status === 404 || upstream.status === 429 || upstream.status >= 500)
        ) {
          continue;
        }
        return { ok: false, status: lastStatus, message: lastMessage };
      }

      const data = await upstream.json();
      const reply = data?.choices?.[0]?.message?.content?.trim();
      if (!reply) {
        lastStatus = 502;
        lastMessage = "Empty response from model.";
        if (provider.models.length > 1) continue;
        return { ok: false, status: 502, message: lastMessage };
      }

      return { ok: true, reply, model: data.model || candidateModel };
    } catch {
      lastStatus = 502;
      lastMessage = "Unable to reach roleplay API.";
    }
  }

  return { ok: false, status: lastStatus, message: lastMessage };
}

/**
 * Cloudflare Pages Functions handler
 */
export async function onRequestPost(context) {
  const provider = resolveChatProvider(context.env);
  if (!provider) {
    return new Response(
      JSON.stringify({
        error: true,
        code: "MISSING_API_KEY",
        message: "OPENROUTER_API_KEY or CHAT_API_KEY is not configured in Cloudflare environment variables.",
      }),
      { status: 503, headers: { "Content-Type": "application/json" } }
    );
  }

  let body;
  try {
    body = await context.request.json();
  } catch {
    return new Response(JSON.stringify({ error: true, message: "Invalid JSON body." }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const personaId =
    typeof body?.personaId === "string" &&
    Object.prototype.hasOwnProperty.call(PERSONA_SYSTEM_PROMPTS, body.personaId)
      ? body.personaId
      : "hana";
  const styleKey =
    typeof body?.interactionStyle === "string" &&
    Object.prototype.hasOwnProperty.call(INTERACTION_STYLE_CONFIG, body.interactionStyle)
      ? body.interactionStyle
      : "normal";

  const messages = sanitizeMessages(body?.messages);
  if (!messages) {
    return new Response(
      JSON.stringify({ error: true, message: "Provide 1 to 30 valid chat messages." }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  try {
    const result = await callUpstreamChat(provider, personaId, styleKey, messages);
    if (!result.ok) {
      return new Response(JSON.stringify({ error: true, message: result.message }), {
        status: result.status,
        headers: { "Content-Type": "application/json" },
      });
    }
    return new Response(JSON.stringify({ reply: result.reply, model: result.model }), {
      status: 200,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  } catch {
    return new Response(JSON.stringify({ error: true, message: "Unable to reach roleplay API." }), {
      status: 502,
      headers: { "Content-Type": "application/json" },
    });
  }
}

/**
 * Vercel Serverless Function handler
 */
export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: true, message: "Method not allowed." });
  }

  const provider = resolveChatProvider(process.env);
  if (!provider) {
    return res.status(503).json({
      error: true,
      code: "MISSING_API_KEY",
      message: "OPENROUTER_API_KEY or CHAT_API_KEY is not configured in Vercel environment variables.",
    });
  }

  const personaId =
    typeof req.body?.personaId === "string" &&
    Object.prototype.hasOwnProperty.call(PERSONA_SYSTEM_PROMPTS, req.body.personaId)
      ? req.body.personaId
      : "hana";
  const styleKey =
    typeof req.body?.interactionStyle === "string" &&
    Object.prototype.hasOwnProperty.call(INTERACTION_STYLE_CONFIG, req.body.interactionStyle)
      ? req.body.interactionStyle
      : "normal";

  const messages = sanitizeMessages(req.body?.messages);
  if (!messages) {
    return res.status(400).json({ error: true, message: "Provide 1 to 30 valid chat messages." });
  }

  try {
    const result = await callUpstreamChat(provider, personaId, styleKey, messages);
    if (!result.ok) {
      return res.status(result.status).json({ error: true, message: result.message });
    }
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json({ reply: result.reply, model: result.model });
  } catch {
    return res.status(502).json({ error: true, message: "Unable to reach roleplay API." });
  }
}
