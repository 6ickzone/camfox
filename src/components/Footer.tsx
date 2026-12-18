import { Link } from "react-router-dom";
import { appConfig } from "../config/appConfig";

interface FooterProps {
  onOpenAgeModal: () => void;
}

export default function Footer({ onOpenAgeModal }: FooterProps) {
  return (
    <footer className="mt-16 border-t border-zinc-800/80 bg-zinc-950">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-4 py-10 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div>
          <Link
            to="/"
            className="font-display text-lg font-bold tracking-tight text-zinc-100 hover:text-orange-400 transition-colors"
          >
            {appConfig.SITE_NAME}
          </Link>
          <p className="mt-1.5 max-w-md text-xs leading-relaxed text-zinc-400">
            Curated HD video catalog, interactive roleplay chat, and editorial resource hub for
            creators. Strictly for visitors aged 18 and older.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-zinc-400">
          <Link to="/" className="hover:text-zinc-100 transition-colors whitespace-nowrap">
            Videos
          </Link>
          <Link to="/live" className="hover:text-zinc-100 transition-colors whitespace-nowrap">
            Live Streams (Soon)
          </Link>
          <Link to="/chat" className="hover:text-zinc-100 transition-colors whitespace-nowrap">
            Roleplay Chat
          </Link>
          <Link to="/blog" className="hover:text-zinc-100 transition-colors whitespace-nowrap">
            Blog &amp; Guides
          </Link>
          <button
            type="button"
            onClick={onOpenAgeModal}
            className="cursor-pointer text-zinc-400 hover:text-orange-400 transition-colors whitespace-nowrap"
          >
            18+ Disclaimer
          </button>
        </div>
      </div>

      <div className="border-t border-zinc-900">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-2 px-4 py-4 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>
            &copy; {new Date().getFullYear()} {appConfig.SITE_NAME}. All outbound media links to
            official partner catalogs.
          </span>
          <span>18+ Adults Only · Compliant Directory</span>
        </div>
      </div>
    </footer>
  );
}
