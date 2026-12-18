import { useState } from "react";
import { Eye, Video, ArrowUpRight } from "lucide-react";

export interface StreamItem {
  id: string | number;
  username: string;
  previewUrl: string;
  streamUrl: string;
  viewersCount: number;
  tags: string[];
  category: string;
  isHd: boolean;
  status: string;
  isLive: boolean;
}

interface StreamCardProps {
  stream: StreamItem;
  activeTag?: string;
  onTagSelect: (tag: string) => void;
}

export default function StreamCard({ stream, activeTag, onTagSelect }: StreamCardProps) {
  const [imgError, setImgError] = useState(false);

  const formattedViewers = new Intl.NumberFormat("en-US").format(stream.viewersCount);

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-zinc-800/80 bg-zinc-900/70 transition-colors duration-150 hover:border-zinc-700 hover:bg-zinc-900">
      {/* 16:9 Stream Preview */}
      <a
        href={stream.streamUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Watch live stream by ${stream.username} (${stream.category})`}
        className="relative block aspect-video w-full overflow-hidden bg-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
      >
        {!imgError ? (
          <img
            src={stream.previewUrl}
            alt={`Live stream preview for ${stream.username}`}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-zinc-900 via-zinc-950 to-zinc-900 p-4 text-center">
            <Video className="h-7 w-7 text-zinc-600" aria-hidden="true" />
            <span className="mt-1.5 text-xs font-medium text-zinc-400 truncate max-w-full">
              {stream.username}
            </span>
          </div>
        )}

        {/* Measured Gradient Scrim for guaranteed WCAG contrast */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/30"
        />

        {/* Top-left Status Badges: LIVE & HD */}
        <div className="absolute top-2 left-2 flex items-center gap-1.5">
          {stream.isLive && (
            <span className="inline-flex items-center rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase shadow-sm">
              LIVE
            </span>
          )}
          {stream.isHd && (
            <span className="inline-flex items-center rounded border border-white/15 bg-zinc-950/80 px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-zinc-100 uppercase backdrop-blur-sm">
              HD
            </span>
          )}
        </div>

        {/* Bottom-left Hover Hint & Bottom-right Viewer Count */}
        <div className="absolute inset-x-2.5 bottom-2 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-orange-300 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
            <span>Watch Live</span>
            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </span>

          <span className="inline-flex items-center gap-1 rounded bg-zinc-950/80 px-1.5 py-0.5 font-mono text-[11px] font-medium text-zinc-100 tabular-nums backdrop-blur-sm">
            <Eye className="h-3 w-3 text-zinc-400" aria-hidden="true" />
            <span>{formattedViewers}</span>
          </span>
        </div>
      </a>

      {/* Card Body: Username + Unboxed Metadata & Max 3 Tags */}
      <div className="flex flex-col gap-1 px-3 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <a
            href={stream.streamUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="truncate text-sm font-semibold text-zinc-100 transition-colors hover:text-orange-400 focus-visible:outline-none focus-visible:underline"
          >
            {stream.username}
          </a>
          <span className="shrink-0 text-[11px] font-medium text-zinc-400">
            {stream.category}
          </span>
        </div>

        {/* Up to 3 tags rendered as clean inline unboxed text */}
        <div className="flex items-center gap-1.5 overflow-hidden text-xs text-zinc-400">
          {stream.tags.slice(0, 3).map((tag, idx) => {
            const isActive = activeTag === tag;
            return (
              <span key={tag} className="inline-flex items-center gap-1.5 min-w-0">
                {idx > 0 && (
                  <span aria-hidden="true" className="text-zinc-600">
                    ·
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => onTagSelect(isActive ? "" : tag)}
                  className={`truncate cursor-pointer transition-colors hover:text-orange-400 focus-visible:outline-none focus-visible:underline ${
                    isActive ? "font-semibold text-orange-400" : "text-zinc-400"
                  }`}
                >
                  #{tag}
                </button>
              </span>
            );
          })}
        </div>
      </div>
    </article>
  );
}
