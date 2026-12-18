import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { mockArticles } from "../data/mockArticles";
import { appConfig } from "../config/appConfig";

export default function BlogListPage() {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

  useEffect(() => {
    document.title = `Blog & Live Streaming Guides – ${appConfig.SITE_NAME}`;
    window.scrollTo({ top: 0 });
  }, []);

  const categories = [
    "All",
    ...Array.from(new Set(mockArticles.map((article) => article.category))),
  ];

  const filteredArticles =
    selectedCategory === "All"
      ? mockArticles
      : mockArticles.filter((article) => article.category === selectedCategory);

  const featuredArticle = filteredArticles[0];
  const remainingArticles = filteredArticles.slice(1);

  return (
    <main className="mx-auto max-w-[1200px] px-4 pt-8 pb-16 sm:px-6 lg:px-8">
      {/* Blog Header */}
      <header className="border-b border-zinc-800/80 pb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-zinc-50 text-balance">
          Editorial &amp; Live Streaming Guides
        </h1>
        <p className="mt-2 max-w-2xl text-base leading-relaxed text-zinc-400">
          In-depth articles on studio camera gear, lighting craft, live cam platform growth, and
          serverless aggregator architecture.
        </p>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Article categories"
          className="mt-6 flex items-center gap-2 overflow-x-auto pb-1"
        >
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-lg px-3.5 py-2 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
                  active
                    ? "bg-orange-500 text-zinc-950 font-semibold"
                    : "border border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700 hover:text-zinc-50"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </header>

      {/* Featured Article Split Card */}
      {featuredArticle && (
        <section aria-label="Featured article" className="mt-8">
          <Link
            to={`/blog/${featuredArticle.slug}`}
            className="group grid grid-cols-1 overflow-hidden rounded-xl border border-zinc-800/80 bg-zinc-900/60 transition-colors hover:border-zinc-700 hover:bg-zinc-900 lg:grid-cols-12 lg:items-stretch"
          >
            <div className="aspect-video w-full overflow-hidden bg-zinc-950 lg:col-span-7 lg:aspect-auto lg:h-full">
              <img
                src={featuredArticle.coverImage}
                alt={featuredArticle.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
              />
            </div>
            <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-5">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                  <span className="font-semibold text-orange-400">
                    {featuredArticle.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{featuredArticle.publishedAt}</span>
                  <span aria-hidden="true">·</span>
                  <span>{featuredArticle.readTime}</span>
                </div>

                <h2 className="mt-3 font-display text-2xl font-bold leading-snug text-zinc-50 text-balance group-hover:text-orange-400 transition-colors">
                  {featuredArticle.title}
                </h2>

                <p className="mt-3 text-sm leading-relaxed text-zinc-400">
                  {featuredArticle.excerpt}
                </p>
              </div>

              <div className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-orange-400 group-hover:text-orange-300">
                <span>Read Full Guide</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </div>
            </div>
          </Link>
        </section>
      )}

      {/* Article Grid */}
      {remainingArticles.length > 0 && (
        <section aria-label="Latest articles" className="mt-8">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {remainingArticles.map((article) => (
              <article
                key={article.id}
                className="group flex flex-col overflow-hidden rounded-xl border border-zinc-800/80 bg-zinc-900/60 transition-colors hover:border-zinc-700 hover:bg-zinc-900"
              >
                <Link
                  to={`/blog/${article.slug}`}
                  className="block aspect-video w-full overflow-hidden bg-zinc-950"
                >
                  <img
                    src={article.coverImage}
                    alt={article.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                  />
                </Link>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                      <span className="font-medium text-orange-400">{article.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{article.publishedAt}</span>
                      <span aria-hidden="true">·</span>
                      <span>{article.readTime}</span>
                    </div>

                    <Link to={`/blog/${article.slug}`}>
                      <h2 className="mt-2.5 font-display text-lg font-semibold leading-snug text-zinc-100 group-hover:text-orange-400 transition-colors">
                        {article.title}
                      </h2>
                    </Link>

                    <p className="mt-2 text-sm leading-relaxed text-zinc-400 line-clamp-3">
                      {article.excerpt}
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-zinc-800/70">
                    <Link
                      to={`/blog/${article.slug}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-200 hover:text-orange-400 transition-colors"
                    >
                      <span>Read Article</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
