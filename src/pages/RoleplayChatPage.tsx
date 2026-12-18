import {
  useState,
  useEffect,
  useRef,
  FormEvent,
  KeyboardEvent,
  ChangeEvent,
} from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Trash2,
  Send,
  AlertCircle,
  ImagePlus,
  X,
  MessageSquare,
} from "lucide-react";
import { roleplayPersonas } from "../data/roleplayPersonas";
import { appConfig } from "../config/appConfig";

type InteractionStyle = "normal" | "shorter" | "detail" | "creative";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  imageUrl?: string;
}

interface ChatSession {
  id: string;
  title: string;
  personaId: string;
  interactionStyle: InteractionStyle;
  updatedAt: number;
  messages: ChatMessage[];
}

const SESSIONS_STORAGE_KEY = "camfox_roleplay_sessions_v1";
const ACTIVE_SESSION_STORAGE_KEY = "camfox_roleplay_active_session_v1";
const SAFE_DATA_IMAGE_RE = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/;

const LEGACY_PERSONA_MAP: Record<string, string> = {
  maya: "hana",
  sienna: "camila",
  aria: "anastasia",
  elena: "layla",
};

const INTERACTION_STYLES: Array<{ value: InteractionStyle; label: string }> = [
  { value: "normal", label: "Normal" },
  { value: "shorter", label: "Shorter" },
  { value: "detail", label: "Detail" },
  { value: "creative", label: "Creative" },
];

function getPersonaById(id: string) {
  const mappedId = LEGACY_PERSONA_MAP[id] || id;
  return roleplayPersonas.find((p) => p.id === mappedId) || roleplayPersonas[0];
}

function createFreshSession(
  personaId = roleplayPersonas[0].id,
  interactionStyle: InteractionStyle = "normal"
): ChatSession {
  const persona = getPersonaById(personaId);
  return {
    id: `chat-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: `Chat with ${persona.name}`,
    personaId: persona.id,
    interactionStyle,
    updatedAt: Date.now(),
    messages: [
      {
        id: `${persona.id}-greeting-${Date.now()}`,
        role: "assistant",
        content: persona.greeting,
      },
    ],
  };
}

function isValidImageDataUrl(url: unknown): url is string {
  return typeof url === "string" && SAFE_DATA_IMAGE_RE.test(url);
}

function loadSavedSessions(): ChatSession[] {
  try {
    const raw = localStorage.getItem(SESSIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (s) =>
          s &&
          typeof s.id === "string" &&
          typeof s.personaId === "string" &&
          Array.isArray(s.messages)
      )
      .map((s) => ({
        id: s.id,
        title: typeof s.title === "string" ? s.title : "Saved Chat",
        personaId: getPersonaById(s.personaId).id,
        interactionStyle: INTERACTION_STYLES.some((opt) => opt.value === s.interactionStyle)
          ? s.interactionStyle
          : "normal",
        updatedAt: typeof s.updatedAt === "number" ? s.updatedAt : Date.now(),
        messages: s.messages
          .filter(
            (m: unknown) =>
              m &&
              typeof m === "object" &&
              ((m as ChatMessage).role === "user" || (m as ChatMessage).role === "assistant") &&
              typeof (m as ChatMessage).content === "string"
          )
          .map((m: ChatMessage) => ({
            id: typeof m.id === "string" ? m.id : `msg-${Math.random()}`,
            role: m.role,
            content: m.content,
            imageUrl: isValidImageDataUrl(m.imageUrl) ? m.imageUrl : undefined,
          })),
      }));
  } catch {
    return [];
  }
}

function formatSessionTime(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(timestamp));
  } catch {
    return "";
  }
}

async function compressImageFile(file: File): Promise<string> {
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === "string"
        ? resolve(reader.result)
        : reject(new Error("Could not read image file."));
    reader.onerror = () => reject(new Error("Failed to read image file."));
    reader.readAsDataURL(file);
  });

  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 800;
      let { width, height } = img;
      if (width <= maxDim && height <= maxDim && rawDataUrl.length < 350_000) {
        resolve(rawDataUrl);
        return;
      }

      if (width > height && width > maxDim) {
        height = Math.round((height * maxDim) / width);
        width = maxDim;
      } else if (height > maxDim) {
        width = Math.round((width * maxDim) / height);
        height = maxDim;
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      const compressed = canvas.toDataURL("image/jpeg", 0.82);
      resolve(compressed);
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

export default function RoleplayChatPage() {
  const [sessions, setSessions] = useState<ChatSession[]>(() => {
    const saved = loadSavedSessions();
    return saved.length > 0 ? saved : [createFreshSession()];
  });

  const [activeSessionId, setActiveSessionId] = useState<string>(() => {
    try {
      const savedActive = localStorage.getItem(ACTIVE_SESSION_STORAGE_KEY);
      const savedList = loadSavedSessions();
      if (savedActive && savedList.some((s) => s.id === savedActive)) {
        return savedActive;
      }
      return savedList[0]?.id || "";
    } catch {
      return "";
    }
  });

  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [input, setInput] = useState<string>("");
  const [pendingImage, setPendingImage] = useState<string | null>(null);
  const [sending, setSending] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeSession =
    sessions.find((s) => s.id === activeSessionId) || sessions[0];
  const activePersona = getPersonaById(activeSession.personaId);

  useEffect(() => {
    if (activeSession && activeSession.id !== activeSessionId) {
      setActiveSessionId(activeSession.id);
    }
  }, [activeSession, activeSessionId]);

  useEffect(() => {
    try {
      localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(sessions));
      if (activeSession?.id) {
        localStorage.setItem(ACTIVE_SESSION_STORAGE_KEY, activeSession.id);
      }
    } catch {
      // Ignore quota errors gracefully
    }
  }, [sessions, activeSession?.id]);

  useEffect(() => {
    document.title = `Roleplay Chat – ${appConfig.SITE_NAME}`;
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeSession?.id, activeSession?.messages.length, sending]);

  const handleNewChat = (personaId = activePersona.id) => {
    const created = createFreshSession(personaId, activeSession.interactionStyle);
    setSessions((prev) => [created, ...prev]);
    setActiveSessionId(created.id);
    setPendingImage(null);
    setErrorMsg(null);
    setInput("");
  };

  const handleSelectSession = (sessionId: string) => {
    setActiveSessionId(sessionId);
    setPendingImage(null);
    setErrorMsg(null);
  };

  const handleDeleteSession = (sessionId: string) => {
    setSessions((prev) => {
      const remaining = prev.filter((s) => s.id !== sessionId);
      if (remaining.length === 0) {
        const fresh = createFreshSession();
        setActiveSessionId(fresh.id);
        return [fresh];
      }
      if (activeSessionId === sessionId) {
        setActiveSessionId(remaining[0].id);
      }
      return remaining;
    });
    setErrorMsg(null);
  };

  const handlePersonaChange = (personaId: string) => {
    if (activeSession.messages.length <= 1) {
      const nextPersona = getPersonaById(personaId);
      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeSession.id
            ? {
                ...s,
                personaId: nextPersona.id,
                title: `Chat with ${nextPersona.name}`,
                updatedAt: Date.now(),
                messages: [
                  {
                    id: `${nextPersona.id}-greeting-${Date.now()}`,
                    role: "assistant",
                    content: nextPersona.greeting,
                  },
                ],
              }
            : s
        )
      );
      setErrorMsg(null);
    } else {
      handleNewChat(personaId);
    }
  };

  const handleStyleChange = (style: InteractionStyle) => {
    setSessions((prev) =>
      prev.map((s) =>
        s.id === activeSession.id ? { ...s, interactionStyle: style } : s
      )
    );
  };

  const handleImagePick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) {
      setErrorMsg("Please select a PNG, JPG, WEBP, or GIF image.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg("Image file must be under 5 MB.");
      return;
    }

    try {
      const compressedDataUrl = await compressImageFile(file);
      if (!isValidImageDataUrl(compressedDataUrl)) {
        throw new Error("Unsupported image format.");
      }
      setPendingImage(compressedDataUrl);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not attach the selected image."
      );
    }
  };

  const sendMessage = async (textToSend: string, imageToAttach = pendingImage) => {
    const trimmed = textToSend.trim();
    if ((!trimmed && !imageToAttach) || sending) return;

    const targetSessionId = activeSession.id;
    const targetPersona = activePersona;
    const targetStyle = activeSession.interactionStyle;

    const displayContent = trimmed || "Shared a photo.";
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: displayContent,
      imageUrl: isValidImageDataUrl(imageToAttach) ? imageToAttach : undefined,
    };

    const nextMessages = [...activeSession.messages, userMsg];
    const hasUserTurnBefore = activeSession.messages.some((m) => m.role === "user");
    const nextTitle = hasUserTurnBefore
      ? activeSession.title
      : trimmed
        ? trimmed.slice(0, 38) + (trimmed.length > 38 ? "..." : "")
        : `Photo to ${targetPersona.name}`;

    setSessions((prev) =>
      prev.map((s) =>
        s.id === targetSessionId
          ? {
              ...s,
              title: nextTitle,
              updatedAt: Date.now(),
              messages: nextMessages,
            }
          : s
      )
    );

    setInput("");
    setPendingImage(null);
    setErrorMsg(null);
    setSending(true);

    try {
      const apiMessages = nextMessages.slice(-20).map((m) => ({
        role: m.role,
        content: m.imageUrl
          ? `[User attached an image]\n${m.content}`
          : m.content,
      }));

      const response = await fetch(appConfig.CHAT_API_URL || "/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          personaId: targetPersona.id,
          interactionStyle: targetStyle,
          messages: apiMessages,
        }),
      });

      const payload = (await response.json().catch(() => null)) as {
        reply?: string;
        message?: string;
      } | null;

      if (!response.ok || !payload?.reply) {
        throw new Error(
          payload?.message || `Unable to generate a reply (HTTP ${response.status}).`
        );
      }

      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: payload.reply,
      };

      setSessions((prev) =>
        prev.map((s) =>
          s.id === targetSessionId
            ? {
                ...s,
                updatedAt: Date.now(),
                messages: [...s.messages, assistantMsg],
              }
            : s
        )
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Something went wrong while contacting the roleplay service."
      );
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendMessage(input, pendingImage);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input, pendingImage);
    }
  };

  return (
    <main className="mx-auto max-w-[1440px] px-4 pt-5 pb-12 sm:px-6 lg:px-8">
      {/* Top Page Header */}
      <div className="flex flex-col gap-3 border-b border-zinc-800/80 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-zinc-100 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Videos</span>
          </Link>
          <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-50 text-balance">
            Interactive Roleplay Chat
          </h1>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setSidebarOpen((prev) => !prev)}
            aria-expanded={sidebarOpen}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:text-zinc-50 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
          >
            {sidebarOpen ? (
              <>
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
                <span>Hide Sidebar</span>
              </>
            ) : (
              <>
                <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
                <span>Chat History ({sessions.length})</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleNewChat()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-orange-400 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Chat</span>
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="mt-5 flex flex-col gap-5 lg:flex-row lg:items-stretch">
        {/* Collapsible Left Sidebar: Models + Chat History */}
        {sidebarOpen && (
          <aside
            aria-label="Chat history and models"
            className="flex w-full shrink-0 flex-col gap-5 rounded-xl border border-zinc-800/80 bg-zinc-900/60 p-4 lg:w-80"
          >
            <button
              type="button"
              onClick={() => handleNewChat()}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-xs font-semibold text-zinc-100 transition-colors hover:border-orange-500/50 hover:text-orange-400 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>New Chat</span>
            </button>

            {/* Model Personas */}
            <div>
              <h2 className="text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
                Select Model
              </h2>
              <div className="mt-2 space-y-2">
                {roleplayPersonas.map((persona) => {
                  const isCurrent = persona.id === activePersona.id;
                  return (
                    <button
                      key={persona.id}
                      type="button"
                      onClick={() => handlePersonaChange(persona.id)}
                      className={`flex w-full items-center gap-3 rounded-lg border p-2.5 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
                        isCurrent
                          ? "border-orange-500/60 bg-zinc-950 text-zinc-100"
                          : "border-zinc-800/80 bg-zinc-950/40 text-zinc-300 hover:border-zinc-700 hover:text-zinc-100"
                      }`}
                    >
                      <img
                        src={persona.avatar}
                        alt={persona.name}
                        referrerPolicy="no-referrer"
                        className="h-10 w-10 shrink-0 rounded-lg object-cover bg-zinc-900"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-xs font-semibold text-zinc-100">
                            {persona.name}
                          </span>
                          <span className="shrink-0 font-mono text-[11px] text-zinc-400 tabular-nums">
                            {persona.age}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-zinc-400">
                          {persona.origin} · {persona.bodySize}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Saved Conversation Sessions */}
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="flex items-center justify-between">
                <h2 className="text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
                  Saved Conversations
                </h2>
                <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
                  {sessions.length}
                </span>
              </div>

              <div className="mt-2 max-h-72 lg:max-h-[300px] space-y-1.5 overflow-y-auto pr-1">
                {sessions.map((session) => {
                  const sessionPersona = getPersonaById(session.personaId);
                  const isActive = session.id === activeSession.id;
                  return (
                    <div
                      key={session.id}
                      className={`group flex items-center gap-2 rounded-lg border p-2 transition-colors ${
                        isActive
                          ? "border-orange-500/50 bg-zinc-950"
                          : "border-zinc-800/70 bg-zinc-950/40 hover:border-zinc-700"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectSession(session.id)}
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer focus-visible:outline-none"
                      >
                        <MessageSquare
                          className={`h-4 w-4 shrink-0 ${
                            isActive ? "text-orange-400" : "text-zinc-500"
                          }`}
                          aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1">
                          <p
                            className={`truncate text-xs font-medium ${
                              isActive ? "text-zinc-100" : "text-zinc-300"
                            }`}
                          >
                            {session.title}
                          </p>
                          <p className="mt-0.5 truncate text-[11px] text-zinc-500">
                            {sessionPersona.name} · {formatSessionTime(session.updatedAt)}
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteSession(session.id)}
                        aria-label={`Delete conversation ${session.title}`}
                        title="Delete conversation"
                        className="shrink-0 rounded-md p-1.5 text-zinc-500 opacity-80 transition-colors hover:bg-zinc-800 hover:text-red-400 hover:opacity-100 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </aside>
        )}

        {/* Main Chat Panel */}
        <section
          aria-label="Chat conversation"
          className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-zinc-800/80 bg-zinc-900/60 min-h-[580px] max-h-[78vh]"
        >
          {/* Active Model Profile + Interaction Style Dropdown Header */}
          <div className="border-b border-zinc-800/80 bg-zinc-900 px-4 py-3.5 sm:px-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <img
                  src={activePersona.avatar}
                  alt={activePersona.name}
                  referrerPolicy="no-referrer"
                  className="h-12 w-12 shrink-0 rounded-lg object-cover bg-zinc-950"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-zinc-100">
                    <span className="truncate">{activePersona.name}</span>
                    <span aria-hidden="true" className="text-zinc-600">
                      ·
                    </span>
                    <span className="font-mono text-xs font-normal text-zinc-400 truncate">
                      @{activePersona.handle}
                    </span>
                  </div>
                  {/* Unboxed Model Profile Details */}
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-400">
                    <span className="font-medium text-orange-400">{activePersona.origin}</span>
                    <span aria-hidden="true">·</span>
                    <span>Body: {activePersona.bodySize}</span>
                    <span aria-hidden="true">·</span>
                    <span>Height: {activePersona.height}</span>
                    <span aria-hidden="true">·</span>
                    <span>Age: {activePersona.age}</span>
                    <span aria-hidden="true" className="hidden sm:inline">
                      ·
                    </span>
                    <span className="hidden sm:inline">
                      Measurements: {activePersona.measurements}
                    </span>
                    <span aria-hidden="true" className="hidden md:inline">
                      ·
                    </span>
                    <span className="hidden md:inline">
                      Languages: {activePersona.languages}
                    </span>
                  </div>
                </div>
              </div>

              {/* Interaction Style Dropdown */}
              <div className="flex items-center gap-2 shrink-0">
                <label
                  htmlFor="interaction-style-select"
                  className="text-xs font-medium text-zinc-400 whitespace-nowrap"
                >
                  Style:
                </label>
                <select
                  id="interaction-style-select"
                  value={activeSession.interactionStyle}
                  onChange={(e) => handleStyleChange(e.target.value as InteractionStyle)}
                  className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-100 transition-colors hover:border-zinc-600 focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500 cursor-pointer"
                >
                  {INTERACTION_STYLES.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Scrollable Messages */}
          <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
            {activeSession.messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] sm:max-w-[75%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      isUser
                        ? "bg-orange-500 text-zinc-950 font-medium"
                        : "border border-zinc-800 bg-zinc-950/80 text-zinc-200"
                    }`}
                  >
                    {msg.imageUrl && isValidImageDataUrl(msg.imageUrl) && (
                      <div className="mb-2 overflow-hidden rounded-lg bg-black/20">
                        <img
                          src={msg.imageUrl}
                          alt="Uploaded attachment"
                          className="max-h-64 w-auto rounded-lg object-contain"
                        />
                      </div>
                    )}
                    {msg.content}
                  </div>
                </div>
              );
            })}

            {sending && (
              <div className="flex justify-start">
                <div className="rounded-xl border border-zinc-800 bg-zinc-950/80 px-4 py-3 text-xs font-medium text-zinc-400">
                  {activePersona.name} is typing...
                </div>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-950/30 px-4 py-3 text-xs leading-relaxed text-red-200"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-red-400"
                  aria-hidden="true"
                />
                <span>{errorMsg}</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Starter Prompts */}
          {activeSession.messages.length <= 1 && (
            <div className="flex flex-wrap items-center gap-2 border-t border-zinc-800/60 bg-zinc-950/40 px-4 py-2.5 sm:px-5">
              <span className="text-xs font-medium text-zinc-500">Try a prompt:</span>
              {activePersona.starters.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={sending}
                  onClick={() => sendMessage(prompt, null)}
                  className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-300 transition-colors hover:border-zinc-700 hover:text-orange-400 cursor-pointer disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          {/* Pending Image Attachment Preview */}
          {pendingImage && (
            <div className="flex items-center gap-3 border-t border-zinc-800/80 bg-zinc-950/70 px-4 py-2.5 sm:px-5">
              <div className="relative">
                <img
                  src={pendingImage}
                  alt="Selected attachment preview"
                  className="h-14 w-14 rounded-lg border border-zinc-700 object-cover"
                />
                <button
                  type="button"
                  onClick={() => setPendingImage(null)}
                  aria-label="Remove attached image"
                  className="absolute -top-1.5 -right-1.5 rounded-full bg-zinc-900 p-0.5 text-zinc-200 border border-zinc-700 hover:text-red-400 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
              <span className="text-xs text-zinc-400">
                Image ready to post with your next message.
              </span>
            </div>
          )}

          {/* Message Composer with Small Image Upload Icon */}
          <form
            onSubmit={handleSubmit}
            className="flex items-end gap-2.5 border-t border-zinc-800/80 bg-zinc-900 p-3 sm:p-4"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleImagePick}
              aria-label="Upload image to chat"
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={sending}
              title="Attach image"
              aria-label="Attach image"
              className="inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-300 transition-colors hover:border-zinc-700 hover:text-orange-400 disabled:opacity-40 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
            >
              <ImagePlus className="h-4 w-4" aria-hidden="true" />
            </button>

            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`Message ${activePersona.name}...`}
              aria-label={`Message ${activePersona.name}`}
              maxLength={2000}
              className="max-h-32 min-h-[42px] flex-1 resize-none rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
            />
            <button
              type="submit"
              disabled={(!input.trim() && !pendingImage) || sending}
              className="inline-flex h-[42px] items-center justify-center gap-1.5 rounded-lg bg-orange-500 px-4 text-sm font-semibold text-zinc-950 transition-colors hover:bg-orange-400 disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
            >
              <span>Send</span>
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
