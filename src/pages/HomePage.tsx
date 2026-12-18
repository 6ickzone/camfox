import { useState, useEffect, useCallback } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search, X, ChevronLeft, ChevronRight, ArrowRight, RotateCcw } from "lucide-react";
import { CATEGORIES, fetchStreams } from "../services/api";
import { appConfig } from "../config/appConfig";
import { mockArticles } from "../data/mockArticles";
import StreamCard, { StreamItem } from "../components/StreamCard";
import StreamSkeletonGrid from "../components/StreamSkeletonGrid";

interface HomePageProps {
  onTopStreamChange?: (url: string) => void;
}

export default function HomePage({ onTopStreamChange }: HomePageProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlCategory = searchParams.get("category") || "All";
  const initialCategory = CATEGORIES.includes(urlCategory) ? urlCategory : "All";

  const [category, setCategory] = useState<string>(initialCategory);
  const [selectedTag, setSelectedTag] = useState<string>("");
  const [searchInput, setSearchInput] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");
  const [page, setPage] = useState<number>(1);

  const [streams, setStreams] = useState<StreamItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [popularTags, setPopularTags] = useState<string[]>([]);
  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>({
    All: 0,
    Girls: 0,
    Couples: 0,
    Guys: 0,
    Trans: 0,
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Sync category state when URL query params change (e.g. Navbar or Footer links)
  useEffect(() => {
    const nextCat = searchParams.get("category") || "All";
    const validCat = CATEGORIES.includes(nextCat) ? nextCat : "All";
    setCategory(validCat);
    setPage(1);
  }, [searchParams]);

  // Update document title for home route
  useEffect(() => {
    document.title = `${appConfig.SITE_NAME} – Live Stream Aggregator & Creator Guides`;
  }, []);

  // 300ms search debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadStreams = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchStreams({
        category,
        tag: selectedTag,
        search: debouncedSearch,
        page,
        limit: appConfig.ITEMS_PER_PAGE,
      });

      setStreams(result.streams);
      setTotal(result.total);
      setTotalPages(result.totalPages);
      setPopularTags(result.popularTags);
      setCategoryCounts(result.categoryCounts);

      if (result.topStream?.streamUrl && onTopStreamChange) {
        onTopStreamChange(result.topStream.streamUrl);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong while loading live streams."
      );
    } finally {
      setLoading(false);
    }
  }, [category, selectedTag, debouncedSearch, page, onTopStreamChange]);

  useEffect(() => {
    loadStreams();
  }, [loadStreams]);

  const handleCategoryChange = (nextCategory: string) => {
    setCategory(nextCategory);
    setPage(1);
    if (nextCategory === "All") {
      searchParams.delete("category");
      setSearchParams(searchParams, { replace: true });
    } else {
      setSearchParams({ category: nextCategory }, { replace: true });
    }
  };

  const handleTagSelect = (tag: string) => {
    setSelectedTag((prev) => (prev === tag ? "" : tag));
    setPage(1);
  };

  const handleResetFilters = () => {
    setCategory("All");
    setSelectedTag("");
    setSearchInput("");
    setDebouncedSearch("");
    setPage(1);
    setSearchParams({}, { replace: true });
  };

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const hasActiveFilters =
    category !== "All" || selectedTag !== "" || debouncedSearch.trim() !== "";

  return (
    <main className="mx-auto max-w-[1440px] px-4 pt-6 pb-12 sm:px-6 lg:px-8">
      {/* Page Title & Live Count Header */}
      <section className="flex flex-col gap-3 pb-6 border-b border-zinc-800/80 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-50 text-balance">
            Live Broadcast Directory
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Browse active HD rooms filtered instantly by category, interest tag, or creator name.
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs text-zinc-400 font-mono tabular-nums shrink-0">
          <span>
            <strong className="text-zinc-100">{total}</strong> rooms online
          </span>
          <span aria-hidden="true" className="text-zinc-700">
            /
          </span>
          <span>
            Page <strong className="text-zinc-100">{page}</strong> of {totalPages}
          </span>
        </div>
      </section>

      {/* Filter Toolbar: Categories + Debounced Search */}
      <section aria-label="Filter and search live streams" className="py-5 space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Category Segmented Tabs */}
          <div
            role="tablist"
            aria-label="Stream categories"
            className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0"
          >
            {CATEGORIES.map((cat) => {
              const isActive = category === cat;
              const count = categoryCounts[cat] ?? 0;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleCategoryChange(cat)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
                    isActive
                      ? "bg-orange-500 text-zinc-950 font-semibold"
                      : "bg-zinc-900 text-zinc-300 border border-zinc-800 hover:border-zinc-700 hover:text-zinc-50"
                  }`}
                >
                  <span>{cat}</span>
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      isActive ? "text-zinc-950/80" : "text-zinc-500"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search Input (300ms Debounced) */}
          <div className="relative w-full lg:w-80 shrink-0">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-500"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search username or tag..."
              aria-label="Search username or tag"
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

        {/* Popular Tags Quick Filter Strip */}
        {popularTags.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
            <span className="shrink-0 font-medium text-zinc-500">Popular tags:</span>
            {popularTags.map((tag) => {
              const active = selectedTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => handleTagSelect(tag)}
                  className={`rounded-md px-2.5 py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
                    active
                      ? "bg-orange-500/15 text-orange-400 border border-orange-500/40 font-semibold"
                      : "bg-zinc-900/80 text-zinc-400 border border-zinc-800/80 hover:border-zinc-700 hover:text-zinc-200"
                  }`}
                >
                  #{tag}
                </button>
              );
            })}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="ml-auto inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-zinc-300 hover:text-orange-400 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Reset Filters</span>
              </button>
            )}
          </div>
        )}
      </section>

      {/* Main Content Area: Skeleton / Error / Empty / 5-4-2 Responsive Grid */}
      <section aria-label="Live stream listings">
        {loading ? (
          <StreamSkeletonGrid count={appConfig.ITEMS_PER_PAGE} />
        ) : error ? (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 px-6 py-14 text-center">
            <p className="text-sm font-medium text-red-400">{error}</p>
            <button
              type="button"
              onClick={loadStreams}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-orange-400 transition-colors cursor-pointer"
            >
              Try Again
            </button>
          </div>
        ) : streams.length === 0 ? (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 px-6 py-16 text-center">
            <h2 className="font-display text-lg font-semibold text-zinc-100">
              No matching rooms found
            </h2>
            <p className="mt-1.5 text-sm text-zinc-400">
              Try adjusting your search keywords or switching categories to discover active streams.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-orange-400 transition-colors cursor-pointer"
            >
              Show All Rooms
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
            {streams.map((stream) => (
              <StreamCard
                key={stream.id}
                stream={stream}
                activeTag={selectedTag}
                onTagSelect={handleTagSelect}
              />
            ))}
          </div>
        )}
      </section>

      {/* Pagination Controls */}
      {!loading && !error && totalPages > 1 && (
        <nav
          aria-label="Pagination"
          className="mt-8 flex items-center justify-center gap-2 border-t border-zinc-800/80 pt-6"
        >
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => handlePageChange(page - 1)}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs sm:text-sm font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:text-zinc-50 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>Previous</span>
          </button>

          <div className="flex items-center gap-1">
            {Array.from({ length: totalPages }).map((_, idx) => {
              const p = idx + 1;
              const isCurrent = p === page;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => handlePageChange(p)}
                  aria-current={isCurrent ? "page" : undefined}
                  className={`h-9 min-w-9 rounded-lg px-3 font-mono text-xs sm:text-sm font-medium tabular-nums transition-colors cursor-pointer ${
                    isCurrent
                      ? "bg-orange-500 text-zinc-950 font-semibold"
                      : "border border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700 hover:text-zinc-50"
                  }`}
                >
                  {p}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => handlePageChange(page + 1)}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs sm:text-sm font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:text-zinc-50 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
          >
            <span>Next</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </nav>
      )}

      {/* Compact Editorial Blog Preview Strip for Internal SEO */}
      <section className="mt-16 border-t border-zinc-800/80 pt-10">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-zinc-50">
              Editorial Picks &amp; Creator Guides
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              Studio camera setups, three-point lighting tips, zero-VPS proxy guides, and platform insights.
            </p>
          </div>
          <Link
            to="/blog"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-orange-400 hover:text-orange-300 transition-colors whitespace-nowrap shrink-0"
          >
            <span>View All Articles</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
          {mockArticles.slice(0, 3).map((article) => (
            <Link
              key={article.id}
              to={`/blog/${article.slug}`}
              className="group flex flex-col overflow-hidden rounded-xl border border-zinc-800/80 bg-zinc-900/60 transition-colors hover:border-zinc-700 hover:bg-zinc-900"
            >
              <div className="aspect-video w-full overflow-hidden bg-zinc-950">
                <img
                  src={article.coverImage}
                  alt={article.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                />
              </div>
              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-center gap-2 text-xs text-zinc-400">
                  <span className="font-medium text-orange-400">{article.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{article.readTime}</span>
                </div>
                <h3 className="mt-2 font-display text-base font-semibold leading-snug text-zinc-100 group-hover:text-orange-400 transition-colors">
                  {article.title}
                </h3>
                <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-zinc-400">
                  {article.excerpt}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
