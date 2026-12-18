import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Film, MessageSquare } from "lucide-react";
import FoxLogo from "../components/FoxLogo";
import { appConfig } from "../config/appConfig";

export default function LiveComingSoonPage() {
  useEffect(() => {
    document.title = `Live Streams Coming Soon – ${appConfig.SITE_NAME}`;
    window.scrollTo({ top: 0 });
  }, []);

  return (
    <main className="mx-auto flex max-w-[1200px] flex-col items-center justify-center px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <section className="w-full max-w-2xl rounded-2xl border border-zinc-800/80 bg-zinc-900/50 px-6 py-12 text-center sm:px-12 sm:py-16">
        <div className="mx-auto flex justify-center">
          <FoxLogo className="h-32 w-32 sm:h-36 sm:w-36 drop-shadow-[0_12px_32px_rgba(249,115,22,0.28)]" />
        </div>

        <p className="mt-6 font-mono text-xs font-semibold tracking-widest text-orange-400 uppercase">
          Live Broadcasts · Coming Soon
        </p>

        <h1 className="mt-3 font-display text-3xl sm:text-4xl font-bold tracking-tight text-zinc-50 text-balance">
          Live Streams Are Launching Soon
        </h1>

        <p className="mx-auto mt-4 max-w-lg text-sm sm:text-base leading-relaxed text-zinc-400">
          We are finalizing our official partner broadcast feed for real-time HD rooms, instant
          category discovery, and direct creator streams. While live rooms prepare for launch,
          browse the full HD Video Catalog or jump into Roleplay Chat.
        </p>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            to="/"
            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-orange-400 whitespace-nowrap"
          >
            <Film className="h-4 w-4" aria-hidden="true" />
            <span>Browse Video Catalog</span>
          </Link>

          <Link
            to="/chat"
            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-950 px-5 py-2.5 text-sm font-medium text-zinc-200 transition-colors hover:border-zinc-600 hover:text-zinc-50 whitespace-nowrap"
          >
            <MessageSquare className="h-4 w-4" aria-hidden="true" />
            <span>Try Roleplay Chat</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-8 border-t border-zinc-800/80 pt-6 text-xs text-zinc-500">
          <span>HD Video Catalog Active</span>
          <span aria-hidden="true" className="mx-2">
            ·
          </span>
          <Link to="/blog" className="text-zinc-400 hover:text-orange-400 transition-colors">
            Read Creator Guides
          </Link>
        </div>
      </section>
    </main>
  );
}
