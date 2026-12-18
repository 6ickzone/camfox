/**
 * Camfox Serverless Roleplay Chat Proxy (Notrack Uncensored)
 * Ready for Cloudflare Pages Functions (/functions/api/chat.js)
 * or Vercel Serverless Functions (/api/chat.js).
 *
 * Configure `NOTRACK_API_KEY` in your Cloudflare Pages or Vercel Environment Variables.
 */

const NOTRACK_ENDPOINT = "https://api.notrack.ai/v1/chat/completions";
const NOTRACK_MODEL = "notrack-uncensored";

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

/**
 * Cloudflare Pages Functions handler
 */
export async function onRequestPost(context) {
  const apiKey = context.env?.NOTRACK_API_KEY?.trim();
  if (!apiKey) {
    return new Response(
      JSON.stringify({
        error: true,
        code: "MISSING_API_KEY",
        message: "NOTRACK_API_KEY is not configured in Cloudflare environment variables.",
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
    typeof body?.personaId === "string" && PERSONA_SYSTEM_PROMPTS[body.personaId]
      ? body.personaId
      : "hana";
  const styleKey =
    typeof body?.interactionStyle === "string" &&
    INTERACTION_STYLE_CONFIG[body.interactionStyle]
      ? body.interactionStyle
      : "normal";
  const styleConfig = INTERACTION_STYLE_CONFIG[styleKey];

  const messages = sanitizeMessages(body?.messages);
  if (!messages) {
    return new Response(
      JSON.stringify({ error: true, message: "Provide 1 to 30 valid chat messages." }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  try {
    const systemPrompt = `${PERSONA_SYSTEM_PROMPTS[personaId]} ${styleConfig.instruction}`;
    const upstream = await fetch(NOTRACK_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: NOTRACK_MODEL,
        messages: [{ role: "system", content: systemPrompt }, ...messages],
        temperature: styleConfig.temperature,
        max_tokens: styleConfig.maxTokens,
      }),
    });

    if (!upstream.ok) {
      return new Response(
        JSON.stringify({ error: true, message: `Upstream error HTTP ${upstream.status}` }),
        { status: 502, headers: { "Content-Type": "application/json" } }
      );
    }

    const data = await upstream.json();
    const reply = data?.choices?.[0]?.message?.content?.trim();
    if (!reply) {
      return new Response(
        JSON.stringify({ error: true, message: "Empty response from model." }),
        { status: 502, headers: { "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ reply, model: data.model || NOTRACK_MODEL }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch {
    return new Response(
      JSON.stringify({ error: true, message: "Unable to reach Notrack API." }),
      { status: 502, headers: { "Content-Type": "application/json" } }
    );
  }
}

/**
 * Vercel Serverless Function handler
 */
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: true, message: "Method not allowed." });
  }

  const apiKey = process.env.NOTRACK_API_KEY?.trim();
  if (!apiKey) {
    return res.status(503).json({
      error: true,
      code: "MISSING_API_KEY",
      message: "NOTRACK_API_KEY is not configured in Vercel environment variables.",
    });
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

  const messages = sanitizeMessages(req.body?.messages);
  if (!messages) {
    return res.status(400).json({ error: true, message: "Provide 1 to 30 valid chat messages." });
  }

  try {
    const systemPrompt = `${PERSONA_SYSTEM_PROMPTS[personaId]} ${styleConfig.instruction}`;
    const upstream = await fetch(NOTRACK_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: NOTRACK_MODEL,
        messages: [{ role: "system", content: systemPrompt }, ...messages],
        temperature: styleConfig.temperature,
        max_tokens: styleConfig.maxTokens,
      }),
    });

    if (!upstream.ok) {
      return res.status(502).json({ error: true, message: `Upstream error HTTP ${upstream.status}` });
    }

    const data = await upstream.json();
    const reply = data?.choices?.[0]?.message?.content?.trim();
    if (!reply) {
      return res.status(502).json({ error: true, message: "Empty response from model." });
    }

    return res.status(200).json({ reply, model: data.model || NOTRACK_MODEL });
  } catch {
    return res.status(502).json({ error: true, message: "Unable to reach Notrack API." });
  }
}
