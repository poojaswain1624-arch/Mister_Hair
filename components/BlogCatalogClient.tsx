"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import type { PublicBlogSummary } from "@/lib/blog-service";

const PAGE_SIZE = 12;

export function BlogCatalogClient({ posts }: { posts: PublicBlogSummary[] }) {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [query, setQuery] = useState<string>("");
  const [page, setPage] = useState<number>(1);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of posts) {
      counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
    }
    return [
      { name: "All", count: posts.length },
      ...Array.from(counts.entries())
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .map(([name, count]) => ({ name, count })),
    ];
  }, [posts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((post) => {
      if (selectedCategory !== "All" && post.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        post.excerpt.toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q) ||
        post.author.toLowerCase().includes(q)
      );
    });
  }, [posts, selectedCategory, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visiblePosts = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const handleCategoryChange = (cat: string) => {
    setSelectedCategory(cat);
    setPage(1);
  };

  const handleQueryChange = (val: string) => {
    setQuery(val);
    setPage(1);
  };

  return (
    <div className="mx-auto max-w-7xl px-6 sm:px-8">
      {posts.length > 6 && (
        <div className="mb-10 space-y-5">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="relative w-full sm:max-w-md">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1B1612]/45"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => handleQueryChange(e.target.value)}
                placeholder="Search hair transplant, PRP, city, recovery..."
                className="h-11 w-full rounded-full border border-[#1B1612]/15 bg-white pl-11 pr-4 text-sm text-[#1B1612] placeholder:text-[#1B1612]/45 focus:border-[#A44E24] focus:outline-none focus:ring-2 focus:ring-[#A44E24]/15"
              />
            </div>

            <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#1B1612]/60">
              Showing {visiblePosts.length} of {filtered.length}{" "}
              {filtered.length === 1 ? "article" : "articles"}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => {
              const active = selectedCategory === cat.name;
              return (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() => handleCategoryChange(cat.name)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-[#1B1612] text-[#FBF8F3]"
                      : "border border-[#1B1612]/15 bg-[#F3EBDF]/70 text-[#1B1612]/80 hover:border-[#A44E24]/40 hover:bg-[#F3EBDF]"
                  }`}
                >
                  {cat.name} ({cat.count})
                </button>
              );
            })}
          </div>
        </div>
      )}

      {visiblePosts.length === 0 ? (
        <div className="rounded-[24px] border border-[#1B1612]/10 bg-[#F3EBDF]/50 px-6 py-14 text-center">
          <p className="font-display text-2xl font-medium text-[#1B1612]">
            No articles matched your search.
          </p>
          <p className="mt-2 text-sm text-[#1B1612]/70">
            Try clearing your search filter or browsing another clinical topic.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("All");
              setQuery("");
              setPage(1);
            }}
            className="mt-5 rounded-full bg-[#1B1612] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#FBF8F3] hover:bg-[#A44E24]"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid gap-8 md:grid-cols-3">
          {visiblePosts.map((post) => (
            <Link
              key={post.slug}
              href={`/blog/${post.slug}`}
              className="group flex flex-col overflow-hidden rounded-[24px] border border-[#1B1612]/10 bg-[#F3EBDF]/55 p-5 transition-transform duration-300 ease-out hover:-translate-y-1.5 hover:border-[#A44E24]/40 hover:bg-[#F3EBDF]"
            >
              <div className="relative aspect-[3/2] w-full overflow-hidden rounded-[18px] bg-[#1B1612]">
                <Image
                  src={post.image}
                  alt={post.imageAlt}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                />
              </div>

              <div className="mt-5 flex flex-1 flex-col">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#A44E24]">
                  {post.category} · {post.readTime}
                </p>
                <h2 className="mt-2 font-display text-2xl font-medium leading-snug text-[#1B1612]">
                  {post.title}
                </h2>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-[#1B1612]/75">
                  {post.excerpt}
                </p>
                <p className="mt-5 border-t border-[#1B1612]/10 pt-4 text-xs text-[#1B1612]/65">
                  {post.author} · {post.publishedAt}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-14 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex h-10 items-center gap-1 rounded-full border border-[#1B1612]/15 bg-white px-4 text-xs font-semibold text-[#1B1612] transition-colors hover:bg-[#F3EBDF] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Previous</span>
          </button>

          {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => {
            const active = pageNum === safePage;
            return (
              <button
                key={pageNum}
                type="button"
                onClick={() => setPage(pageNum)}
                className={`h-10 min-w-10 rounded-full px-3 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-[#1B1612] text-[#FBF8F3]"
                    : "border border-[#1B1612]/15 bg-white text-[#1B1612]/80 hover:bg-[#F3EBDF]"
                }`}
              >
                {pageNum}
              </button>
            );
          })}

          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex h-10 items-center gap-1 rounded-full border border-[#1B1612]/15 bg-white px-4 text-xs font-semibold text-[#1B1612] transition-colors hover:bg-[#F3EBDF] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span>Next</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
