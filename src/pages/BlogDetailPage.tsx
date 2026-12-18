import { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Check, Copy, Share2, Tv } from "lucide-react";
import { getArticleBySlug, getRelatedArticles } from "../data/mockArticles";
import { appConfig } from "../config/appConfig";

export default function BlogDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [copied, setCopied] = useState(false);

  const article = slug ? getArticleBySlug(slug) : null;
  const related = slug ? getRelatedArticles(slug, 3) : [];

  useEffect(() => {
    window.scrollTo({ top: 0 });
    setCopied(false);

    if (article) {
      document.title = `${article.title} – ${appConfig.SITE_NAME}`;
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) {
        metaDesc.setAttribute("content", article.excerpt);
      }
    } else {
      document.title = `Article Not Found – ${appConfig.SITE_NAME}`;
    }
  }, [article]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  if (!article) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
        <h1 className="font-display text-2xl font-bold text-zinc-50">
          Article Not Found
        </h1>
        <p className="mt-2 text-sm text-zinc-400">
          The guide you requested may have moved or the URL is incorrect.
        </p>
        <Link
          to="/blog"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-orange-400 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to All Articles</span>
        </Link>
      </main>
    );
  }

  const shareUrl = typeof window !== "undefined" ? window.location.href : "";
  const xShareHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(article.title)}&url=${encodeURIComponent(shareUrl)}`;
  const waShareHref = `https://wa.me/?text=${encodeURIComponent(`${article.title} — ${shareUrl}`)}`;

  return (
    <main className="mx-auto max-w-[1200px] px-4 pt-8 pb-16 sm:px-6 lg:px-8">
      {/* Breadcrumb Navigation */}
      <nav
        aria-label="Breadcrumb"
        className="mx-auto max-w-3xl flex flex-wrap items-center gap-2 text-xs text-zinc-400"
      >
        <Link to="/" className="hover:text-zinc-100 transition-colors">
          Home
        </Link>
        <span aria-hidden="true">/</span>
        <Link to="/blog" className="hover:text-zinc-100 transition-colors">
          Blog
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-zinc-200 truncate">{article.category}</span>
      </nav>

      {/* Article Container */}
      <article className="mx-auto mt-6 max-w-3xl">
        {/* Unboxed Editorial Metadata */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
          <span className="font-semibold text-orange-400">{article.category}</span>
          <span aria-hidden="true">·</span>
          <span>{article.publishedAt}</span>
          <span aria-hidden="true">·</span>
          <span>{article.readTime}</span>
          <span aria-hidden="true">·</span>
          <span>By {article.author}</span>
        </div>

        <h1 className="mt-3 font-display text-3xl sm:text-4xl font-bold leading-tight tracking-tight text-zinc-50 text-balance">
          {article.title}
        </h1>

        <p className="mt-4 text-base sm:text-lg leading-relaxed text-zinc-300">
          {article.excerpt}
        </p>

        {/* Share Toolbar */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-y border-zinc-800/80 py-3.5">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <Share2 className="h-4 w-4 text-zinc-500" aria-hidden="true" />
            <span>Share this guide:</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-zinc-700 hover:text-zinc-50 cursor-pointer whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-orange-400" aria-hidden="true" />
                  <span className="text-orange-400">Link Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy Link</span>
                </>
              )}
            </button>

            <a
              href={xShareHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-zinc-700 hover:text-zinc-50 whitespace-nowrap"
            >
              Share on X
            </a>

            <a
              href={waShareHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-zinc-700 hover:text-zinc-50 whitespace-nowrap"
            >
              WhatsApp
            </a>
          </div>
        </div>

        {/* Cover Image */}
        <figure className="mt-8 overflow-hidden rounded-xl border border-zinc-800/80 bg-zinc-900">
          <img
            src={article.coverImage}
            alt={article.title}
            referrerPolicy="no-referrer"
            className="aspect-video w-full object-cover"
          />
        </figure>

        {/* Article Prose */}
        <div className="mt-8 space-y-6 text-base leading-[1.75] text-zinc-300">
          {article.content.map((paragraph, idx) => (
            <p key={idx}>{paragraph}</p>
          ))}
        </div>

        {/* Topic Keywords (clean unboxed text) */}
        <div className="mt-10 flex flex-wrap items-center gap-2 border-t border-zinc-800/80 pt-6 text-xs text-zinc-400">
          <span className="font-medium text-zinc-500">Related topics:</span>
          {article.tags.map((tag, idx) => (
            <span key={tag} className="inline-flex items-center gap-2">
              {idx > 0 && <span aria-hidden="true">·</span>}
              <span className="text-zinc-300">#{tag}</span>
            </span>
          ))}
        </div>

        {/* Back to Video Catalog Callout */}
        <div className="mt-10 flex flex-col gap-4 rounded-xl border border-zinc-800 bg-zinc-900/70 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-zinc-50">
              Explore the HD Video Catalog
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              Head back to the main Camfox catalog to watch curated HD videos right now.
            </p>
          </div>
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-orange-400 whitespace-nowrap shrink-0"
          >
            <Tv className="h-4 w-4" aria-hidden="true" />
            <span>Browse Videos</span>
          </Link>
        </div>
      </article>

      {/* Related Articles */}
      {related.length > 0 && (
        <section aria-label="Related articles" className="mt-16 border-t border-zinc-800/80 pt-10">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-zinc-50">
              Recommended Guides
            </h2>
            <Link
              to="/blog"
              className="text-sm font-semibold text-orange-400 hover:text-orange-300 transition-colors"
            >
              All Articles
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
            {related.map((item) => (
              <Link
                key={item.id}
                to={`/blog/${item.slug}`}
                className="group flex flex-col overflow-hidden rounded-xl border border-zinc-800/80 bg-zinc-900/60 transition-colors hover:border-zinc-700 hover:bg-zinc-900"
              >
                <div className="aspect-video w-full overflow-hidden bg-zinc-950">
                  <img
                    src={item.coverImage}
                    alt={item.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-center gap-2 text-xs text-zinc-400">
                    <span className="font-medium text-orange-400">{item.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.readTime}</span>
                  </div>
                  <h3 className="mt-2 font-display text-base font-semibold leading-snug text-zinc-100 group-hover:text-orange-400 transition-colors">
                    {item.title}
                  </h3>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
