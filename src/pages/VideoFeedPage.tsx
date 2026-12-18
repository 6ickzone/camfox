import { useState, useEffect, useCallback } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Film,
  Play,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { appConfig } from "../config/appConfig";
import { fetchWorkerVideos, VIDEO_ORDERS } from "../services/videoApi";

interface VideoItem {
  id: string | number;
  title: string;
  creator: string;
  thumbnailUrl: string;
  videoUrl: string;
  embedUrl: string;
  isDirectVideo: boolean;
  duration: string;
  viewsCount: number;
  rate: string;
  added: string;
  tags: string[];
  isHd: boolean;
}

export default function VideoFeedPage() {
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [selectedVideo, setSelectedVideo] = useState<VideoItem | null>(null);
  const [order, setOrder] = useState<string>("latest");
  const [searchInput, setSearchInput] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");
  const [selectedTag, setSelectedTag] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = `${appConfig.SITE_NAME} – HD Video Catalog & Creator Hub`;
    window.scrollTo({ top: 0 });
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadVideos = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchWorkerVideos({
        search: debouncedSearch,
        tag: selectedTag,
        order,
        page,
        limit: 20,
      });
      setVideos(result.videos);
      setTotalPages(result.totalPages);
      setTotalCount(result.totalCount);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load videos right now."
      );
      setVideos([]);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, selectedTag, order, page]);

  useEffect(() => {
    loadVideos();
  }, [loadVideos]);

  const handleOrderChange = (nextOrder: string) => {
    setOrder(nextOrder);
    setPage(1);
  };

  const handleTagClick = (tag: string) => {
    setSelectedTag((prev) => (prev === tag ? "" : tag));
    setPage(1);
  };

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <main className="mx-auto max-w-[1440px] px-4 pt-6 pb-14 sm:px-6 lg:px-8">
      {/* Header */}
      <section className="flex flex-col gap-3 border-b border-zinc-800/80 pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-50 text-balance">
            HD Video Catalog
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Browse curated HD videos and stream directly in the inline player.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={loadVideos}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-zinc-700 hover:text-zinc-50 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>Refresh Feed</span>
          </button>
        </div>
      </section>

      {/* Filter Tabs + Search Bar */}
      <section aria-label="Filter and search videos" className="py-5 space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="tablist"
            aria-label="Sort videos"
            className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0"
          >
            {VIDEO_ORDERS.map((item) => {
              const active = order === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleOrderChange(item.value)}
                  className={`rounded-lg px-3.5 py-2 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
                    active
                      ? "bg-orange-500 text-zinc-950 font-semibold"
                      : "border border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700 hover:text-zinc-50"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-80 shrink-0">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-500"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search video title or keyword..."
              aria-label="Search video title or keyword"
              className="w-full rounded-lg border border-zinc-800 bg-zinc-900 py-2 pr-9 pl-9 text-sm text-zinc-100 placeholder:text-zinc-500 transition-colors focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                aria-label="Clear search query"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-zinc-400 hover:text-zinc-100 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400 font-mono tabular-nums">
          <span>
            <strong className="text-zinc-100">
              {new Intl.NumberFormat("en-US").format(totalCount)}
            </strong>{" "}
            videos indexed · Page <strong className="text-zinc-100">{page}</strong>
          </span>

          {selectedTag && (
            <button
              type="button"
              onClick={() => setSelectedTag("")}
              className="font-sans text-orange-400 hover:text-orange-300 cursor-pointer"
            >
              Active tag: #{selectedTag} (Clear)
            </button>
          )}
        </div>
      </section>

      {/* Inline Theater Player (Embed Iframe or Direct HTML5 Video) */}
      {selectedVideo && (
        <section
          aria-label="Video player"
          className="mb-8 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900"
        >
          <div className="flex items-center justify-between gap-4 border-b border-zinc-800 px-4 py-3">
            <div className="min-w-0">
              <h2 className="truncate font-display text-base font-semibold text-zinc-100">
                {selectedVideo.title}
              </h2>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                {selectedVideo.duration && <span>{selectedVideo.duration}</span>}
                {selectedVideo.viewsCount > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      {new Intl.NumberFormat("en-US").format(selectedVideo.viewsCount)} views
                    </span>
                  </>
                )}
                {selectedVideo.rate && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Rating {selectedVideo.rate}</span>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setSelectedVideo(null)}
                aria-label="Close video player"
                className="rounded-lg border border-zinc-800 p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="aspect-video w-full bg-black">
            {selectedVideo.isDirectVideo ? (
              <video
                key={selectedVideo.videoUrl}
                src={selectedVideo.videoUrl}
                poster={selectedVideo.thumbnailUrl}
                controls
                autoPlay
                playsInline
                className="h-full w-full"
              />
            ) : selectedVideo.embedUrl ? (
              <iframe
                key={selectedVideo.embedUrl}
                src={selectedVideo.embedUrl}
                title={selectedVideo.title}
                allow="autoplay; fullscreen"
                allowFullScreen
                className="h-full w-full border-0"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center">
                <Film className="h-10 w-10 text-zinc-500" aria-hidden="true" />
                <p className="mt-3 text-sm text-zinc-300">
                  Inline playback is unavailable for this video.
                </p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Content Grid */}
      {loading ? (
        <div
          aria-busy="true"
          aria-label="Loading videos"
          className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5"
        >
          {Array.from({ length: 15 }).map((_, idx) => (
            <div
              key={idx}
              className="overflow-hidden rounded-xl border border-zinc-800/70 bg-zinc-900/60"
            >
              <div className="aspect-video w-full animate-pulse bg-zinc-800/80" />
              <div className="space-y-2 px-3 py-2.5">
                <div className="h-4 w-3/4 animate-pulse rounded bg-zinc-800" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-zinc-800/60" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 px-6 py-14 text-center">
          <Film className="mx-auto h-8 w-8 text-zinc-500" aria-hidden="true" />
          <h2 className="mt-3 font-display text-lg font-semibold text-zinc-100">
            Unable to Load Video Feed
          </h2>
          <p className="mx-auto mt-1.5 max-w-lg text-sm text-zinc-400">{error}</p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={loadVideos}
              className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-orange-400 transition-colors cursor-pointer"
            >
              Try Again
            </button>
          </div>
        </div>
      ) : videos.length === 0 ? (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 px-6 py-16 text-center">
          <h2 className="font-display text-lg font-semibold text-zinc-100">
            No matching videos found
          </h2>
          <p className="mt-1.5 text-sm text-zinc-400">
            Try a different search keyword or reset your tag filter.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
          {videos.map((video) => (
            <article
              key={video.id}
              className="group flex flex-col overflow-hidden rounded-xl border border-zinc-800/80 bg-zinc-900/70 transition-colors hover:border-zinc-700 hover:bg-zinc-900"
            >
              <button
                type="button"
                onClick={() => {
                  setSelectedVideo(video);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                aria-label={`Play ${video.title}`}
                className="relative block aspect-video w-full overflow-hidden bg-zinc-950 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
              >
                <img
                  src={video.thumbnailUrl}
                  alt={video.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/25"
                />

                <div className="absolute top-2 left-2 flex items-center gap-1.5">
                  {video.isHd && (
                    <span className="inline-flex items-center rounded border border-white/15 bg-zinc-950/80 px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-zinc-100 uppercase backdrop-blur-sm">
                      HD
                    </span>
                  )}
                </div>

                <div className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-orange-500 text-zinc-950 shadow-lg">
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  </span>
                </div>

                <div className="absolute inset-x-2.5 bottom-2 flex items-center justify-between gap-2">
                  {video.duration ? (
                    <span className="rounded bg-zinc-950/80 px-1.5 py-0.5 font-mono text-[11px] font-medium text-zinc-100 tabular-nums">
                      {video.duration}
                    </span>
                  ) : (
                    <span />
                  )}

                  {video.viewsCount > 0 && (
                    <span className="inline-flex items-center gap-1 rounded bg-zinc-950/80 px-1.5 py-0.5 font-mono text-[11px] font-medium text-zinc-100 tabular-nums backdrop-blur-sm">
                      <Eye className="h-3 w-3 text-zinc-400" aria-hidden="true" />
                      <span>{new Intl.NumberFormat("en-US").format(video.viewsCount)}</span>
                    </span>
                  )}
                </div>
              </button>

              <div className="flex flex-col gap-1 px-3 py-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedVideo(video);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="truncate text-left text-sm font-semibold text-zinc-100 transition-colors hover:text-orange-400 cursor-pointer"
                >
                  {video.title}
                </button>

                {video.tags.length > 0 && (
                  <div className="flex items-center gap-1.5 overflow-hidden text-xs text-zinc-400">
                    {video.tags.map((tag, idx) => (
                      <span key={tag} className="inline-flex items-center gap-1.5 min-w-0">
                        {idx > 0 && (
                          <span aria-hidden="true" className="text-zinc-600">
                            ·
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleTagClick(tag)}
                          className={`truncate cursor-pointer transition-colors hover:text-orange-400 ${
                            selectedTag === tag ? "font-semibold text-orange-400" : ""
                          }`}
                        >
                          #{tag}
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Pagination */}
      {!loading && !error && totalPages > 1 && (
        <nav
          aria-label="Video pagination"
          className="mt-8 flex items-center justify-center gap-3 border-t border-zinc-800/80 pt-6"
        >
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => handlePageChange(page - 1)}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs sm:text-sm font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:text-zinc-50 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>Previous</span>
          </button>

          <span className="font-mono text-xs sm:text-sm text-zinc-400 tabular-nums">
            Page <strong className="text-zinc-100">{page}</strong>
          </span>

          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => handlePageChange(page + 1)}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs sm:text-sm font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:text-zinc-50 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
          >
            <span>Next</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </nav>
      )}
    </main>
  );
}
