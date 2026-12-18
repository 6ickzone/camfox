import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight, Menu, X } from "lucide-react";
import { appConfig } from "../config/appConfig";

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const isVideos = location.pathname === "/" || location.pathname.startsWith("/video");
  const isLive = location.pathname.startsWith("/live");
  const isChat = location.pathname.startsWith("/chat");
  const isBlog = location.pathname.startsWith("/blog");

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single text element Brand Wordmark */}
        <Link
          to="/"
          className="font-display text-xl font-bold tracking-tight text-zinc-50 transition-colors hover:text-orange-400 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 rounded-md"
        >
          {appConfig.SITE_NAME}
        </Link>

        {/* Zone 2: 4 concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-400"
        >
          <Link
            to="/"
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-zinc-50 hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 rounded ${
              isVideos ? "text-zinc-50 underline" : ""
            }`}
          >
            Videos
          </Link>
          <Link
            to="/live"
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-zinc-50 hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 rounded ${
              isLive ? "text-zinc-50 underline" : ""
            }`}
          >
            Live Streams
          </Link>
          <Link
            to="/chat"
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-zinc-50 hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 rounded ${
              isChat ? "text-zinc-50 underline" : ""
            }`}
          >
            Roleplay Chat
          </Link>
          <Link
            to="/blog"
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-zinc-50 hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 rounded ${
              isBlog ? "text-zinc-50 underline" : ""
            }`}
          >
            Blog
          </Link>
        </nav>

        {/* Zone 3: 1 primary CTA action + Mobile menu trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/chat"
            className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-4 py-2 text-xs sm:text-sm font-semibold text-zinc-950 transition-colors hover:bg-orange-400 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
          >
            <span>Start Roleplay</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            className="inline-flex md:hidden items-center justify-center rounded-lg border border-zinc-800 p-2 text-zinc-300 hover:bg-zinc-900 hover:text-zinc-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-zinc-800/80 bg-zinc-950 px-4 py-3">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className={`w-full text-left rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isVideos
                  ? "bg-zinc-900 text-orange-400"
                  : "text-zinc-300 hover:bg-zinc-900 hover:text-zinc-50"
              }`}
            >
              Videos
            </Link>
            <Link
              to="/live"
              onClick={() => setMobileOpen(false)}
              className={`w-full text-left rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isLive
                  ? "bg-zinc-900 text-orange-400"
                  : "text-zinc-300 hover:bg-zinc-900 hover:text-zinc-50"
              }`}
            >
              Live Streams
            </Link>
            <Link
              to="/chat"
              onClick={() => setMobileOpen(false)}
              className={`w-full text-left rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isChat
                  ? "bg-zinc-900 text-orange-400"
                  : "text-zinc-300 hover:bg-zinc-900 hover:text-zinc-50"
              }`}
            >
              Roleplay Chat
            </Link>
            <Link
              to="/blog"
              onClick={() => setMobileOpen(false)}
              className={`w-full text-left rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isBlog
                  ? "bg-zinc-900 text-orange-400"
                  : "text-zinc-300 hover:bg-zinc-900 hover:text-zinc-50"
              }`}
            >
              Blog
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
