"use client";

import React, { useEffect, useRef } from "react";
import { PromptItem } from "@/types";
import { PromptCard } from "@/components/prompts/PromptCard";

interface MasonryGridProps {
  prompts: PromptItem[];
  loading?: boolean;
  hasMore?: boolean;
  onLoadMore?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
}

export function MasonrySkeleton({ count = 10 }: { count?: number }) {
  const heights = ["h-64", "h-80", "h-56", "h-72", "h-96"];
  return (
    <div className="masonry-grid">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="masonry-item overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
        >
          <div
            className={`w-full animate-pulse bg-slate-800/80 ${
              heights[i % heights.length]
            }`}
          />
          <div className="space-y-2 p-3.5">
            <div className="h-4 w-3/4 animate-pulse rounded-full bg-slate-700/60" />
            <div className="h-3 w-1/2 animate-pulse rounded-full bg-slate-700/40" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function MasonryGrid({
  prompts,
  loading = false,
  hasMore = false,
  onLoadMore,
  emptyTitle = "No prompts found",
  emptyDescription = "Try adjusting your filters or explore another category.",
}: MasonryGridProps) {
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!hasMore || !onLoadMore || loading) return;
    const node = sentinelRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          onLoadMore();
        }
      },
      { rootMargin: "400px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, loading, onLoadMore]);

  if (loading && prompts.length === 0) {
    return <MasonrySkeleton count={12} />;
  }

  if (!loading && prompts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)]/50 px-6 py-16 text-center">
        <p className="text-lg font-semibold">{emptyTitle}</p>
        <p className="mt-1 max-w-md text-sm text-slate-400">
          {emptyDescription}
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="masonry-grid">
        {prompts.map((item, idx) => (
          <PromptCard key={item.id} prompt={item} index={idx} />
        ))}
      </div>

      {loading && prompts.length > 0 && (
        <div className="mt-6">
          <MasonrySkeleton count={5} />
        </div>
      )}

      {hasMore && <div ref={sentinelRef} className="h-12 w-full" />}
    </div>
  );
}
