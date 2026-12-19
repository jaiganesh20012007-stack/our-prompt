"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search as SearchIcon, TrendingUp, History, X, Trash2 } from "lucide-react";
import { CATEGORIES } from "@/constants/categories";
import { promptRepository } from "@/repositories/promptRepository";
import { userRepository } from "@/repositories/userRepository";
import { useAuth } from "@/contexts/AuthContext";
import { PromptItem, PromptSortBy } from "@/types";
import { MasonryGrid } from "@/components/prompts/MasonryGrid";
import { cn } from "@/utils/cn";

const LOCAL_RECENT_KEY = "ourprompt_recent_searches";

export function SearchView() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") || "";
  const { user } = useAuth();

  const [queryText, setQueryText] = useState(initialQuery);
  const [category, setCategory] = useState("All");
  const [sortBy, setSortBy] = useState<PromptSortBy>("popular");
  const [results, setResults] = useState<PromptItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [trending, setTrending] = useState<string[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  useEffect(() => {
    const q = searchParams.get("q") || "";
    const frame = requestAnimationFrame(() => setQueryText(q));
    return () => cancelAnimationFrame(frame);
  }, [searchParams]);

  useEffect(() => {
    promptRepository.getTrendingSearches().then(setTrending);
  }, []);

  useEffect(() => {
    async function loadRecents() {
      if (user) {
        const cloud = await userRepository.getRecentSearches(user.uid);
        setRecentSearches(cloud);
      } else {
        try {
          const raw = localStorage.getItem(LOCAL_RECENT_KEY);
          if (raw) setRecentSearches(JSON.parse(raw));
        } catch {
          // Ignore
        }
      }
    }
    loadRecents();
  }, [user]);

  const recordSearch = useCallback(
    async (term: string) => {
      const clean = term.trim();
      if (!clean) return;
      setRecentSearches((prev) => {
        const next = [clean, ...prev.filter((t) => t !== clean)].slice(0, 8);
        try {
          localStorage.setItem(LOCAL_RECENT_KEY, JSON.stringify(next));
        } catch {
          // Ignore
        }
        return next;
      });
      if (user) {
        await userRepository.saveRecentSearch(user.uid, clean);
      }
    },
    [user]
  );

  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoading(true);
      const data = await promptRepository.searchPrompts({
        queryText,
        category,
        sortBy,
      });
      setResults(data);
      setLoading(false);
    }, 250);
    return () => clearTimeout(timer);
  }, [category, queryText, sortBy]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    recordSearch(queryText);
  };

  const handleClearRecents = async () => {
    setRecentSearches([]);
    localStorage.removeItem(LOCAL_RECENT_KEY);
    if (user) {
      await userRepository.clearRecentSearches(user.uid);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Search AI Prompts
        </h1>
        <p className="text-sm text-slate-400">
          Instant search across prompt titles, categories, tags, and creators.
        </p>
      </div>

      {/* Search Bar */}
      <form onSubmit={handleSubmit} className="relative">
        <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={queryText}
          onChange={(e) => setQueryText(e.target.value)}
          placeholder="Search e.g. 'cyberpunk', 'luxury watch', 'anime', 'minimalist'..."
          className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-3.5 pl-12 pr-12 text-sm outline-none transition focus:border-[#6366F1] focus:ring-2 focus:ring-[#6366F1]/25"
        />
        {queryText && (
          <button
            type="button"
            onClick={() => setQueryText("")}
            className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-white/10"
            aria-label="Clear search"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </form>

      {/* Trending & Recent Searches */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 p-4">
          <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <TrendingUp className="h-4 w-4 text-[#22C55E]" />
            <span>Trending Searches</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {trending.map((term) => (
              <button
                key={term}
                onClick={() => {
                  setQueryText(term);
                  recordSearch(term);
                }}
                className="rounded-full border border-[var(--border-subtle)] bg-white/5 px-3 py-1 text-xs font-medium transition hover:border-[#6366F1] hover:text-indigo-300"
              >
                #{term}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 p-4">
          <div className="mb-2.5 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <History className="h-4 w-4 text-[#6366F1]" />
              <span>Recent Searches</span>
            </div>
            {recentSearches.length > 0 && (
              <button
                onClick={handleClearRecents}
                className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-rose-400"
              >
                <Trash2 className="h-3 w-3" /> Clear
              </button>
            )}
          </div>
          {recentSearches.length === 0 ? (
            <p className="text-xs text-slate-500">No recent searches yet.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {recentSearches.map((term) => (
                <button
                  key={term}
                  onClick={() => setQueryText(term)}
                  className="rounded-full border border-[var(--border-subtle)] bg-white/5 px-3 py-1 text-xs font-medium transition hover:border-[#6366F1]"
                >
                  {term}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold outline-none focus:border-[#6366F1]"
          >
            <option value="All">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>

          <div className="flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
            {(["popular", "latest"] as PromptSortBy[]).map((mode) => (
              <button
                key={mode}
                onClick={() => setSortBy(mode)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                  sortBy === mode
                    ? "bg-[#6366F1] text-white"
                    : "text-slate-400 hover:text-white"
                )}
              >
                {mode === "popular" ? "Most Popular" : "Latest"}
              </button>
            ))}
          </div>
        </div>

        <span className="text-xs text-slate-400">
          {loading ? "Searching..." : `${results.length} prompts found`}
        </span>
      </div>

      <MasonryGrid
        prompts={results}
        loading={loading}
        emptyTitle="No matching prompts"
        emptyDescription="Try a broader keyword like 'portrait', 'luxury', or 'cinematic'."
      />
    </div>
  );
}
