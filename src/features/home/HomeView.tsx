"use client";

import React, { useCallback, useEffect, useState } from "react";
import { QueryDocumentSnapshot, DocumentData } from "firebase/firestore";
import {
  Flame,
  Clock,
  CopyCheck,
  RefreshCw,
  Database,
  Sparkles,
} from "lucide-react";
import { CATEGORIES, PAGE_SIZE } from "@/constants/categories";
import { promptRepository } from "@/repositories/promptRepository";
import { PromptItem, PromptSortBy } from "@/types";
import { MasonryGrid } from "@/components/prompts/MasonryGrid";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { isFirebaseConfigured } from "@/services/firebase/config";
import { cn } from "@/utils/cn";

const SORT_TABS: Array<{
  id: PromptSortBy;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "popular", label: "Trending", icon: Flame },
  { id: "latest", label: "Latest Uploads", icon: Clock },
  { id: "mostCopied", label: "Most Copied", icon: CopyCheck },
];

export function HomeView() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [sortBy, setSortBy] = useState<PromptSortBy>("popular");
  const [prompts, setPrompts] = useState<PromptItem[]>([]);
  const [lastDoc, setLastDoc] =
    useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [fromFallback, setFromFallback] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const loadInitial = useCallback(async () => {
    setLoading(true);
    try {
      const res = await promptRepository.getPromptsPage({
        category: selectedCategory,
        sortBy,
        lastDoc: null,
        offsetFallback: 0,
        pageSize: PAGE_SIZE,
      });
      setPrompts(res.items);
      setLastDoc(res.lastDoc);
      setHasMore(res.hasMore);
      setFromFallback(res.fromFallback);
    } catch {
      showToast("Failed to load prompts", "error");
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, sortBy, showToast]);

  useEffect(() => {
    let active = true;
    promptRepository
      .getPromptsPage({
        category: selectedCategory,
        sortBy,
        lastDoc: null,
        offsetFallback: 0,
        pageSize: PAGE_SIZE,
      })
      .then((res) => {
        if (!active) return;
        setPrompts(res.items);
        setLastDoc(res.lastDoc);
        setHasMore(res.hasMore);
        setFromFallback(res.fromFallback);
        setLoading(false);
      })
      .catch(() => {
        if (active) {
          showToast("Failed to load prompts", "error");
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [selectedCategory, sortBy, showToast]);

  const loadMore = useCallback(async () => {
    if (loading || !hasMore) return;
    setLoading(true);
    try {
      const res = await promptRepository.getPromptsPage({
        category: selectedCategory,
        sortBy,
        lastDoc,
        offsetFallback: prompts.length,
        pageSize: PAGE_SIZE,
      });
      setPrompts((prev) => {
        const existingIds = new Set(prev.map((p) => p.id));
        const uniqueNext = res.items.filter((p) => !existingIds.has(p.id));
        return [...prev, ...uniqueNext];
      });
      setLastDoc(res.lastDoc);
      setHasMore(res.hasMore);
    } finally {
      setLoading(false);
    }
  }, [hasMore, lastDoc, loading, prompts.length, selectedCategory, sortBy]);

  const handleSeedFirestore = async () => {
    if (!user) {
      showToast("Sign in first to seed Firestore with sample prompts", "info");
      return;
    }
    setSeeding(true);
    try {
      const res = await promptRepository.seedInitialDataset();
      showToast(
        `Migrated ${res.promptsSeeded} prompts & 20 categories to Cloud Firestore!`,
        "success"
      );
      await loadInitial();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to seed Firestore",
        "error"
      );
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Discovery Hero Header */}
      <section className="relative overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-gradient-to-br from-[#1E293B] via-[#1E293B] to-[#6366F1]/20 p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#6366F1]/15 px-3 py-1 text-xs font-semibold text-indigo-300 ring-1 ring-[#6366F1]/30">
              <Sparkles className="h-3.5 w-3.5 text-[#22C55E]" />
              <span>Community AI Prompt Library</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Discover. Copy. Create.
            </h1>
            <p className="max-w-2xl text-sm text-slate-400">
              Explore 115+ curated and community-uploaded AI image prompts. Copy
              exact prompts in one click, save favorites, and share your own
              creations.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {fromFallback && isFirebaseConfigured && user && (
              <button
                onClick={handleSeedFirestore}
                disabled={seeding}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#22C55E] px-4 py-2.5 text-xs font-semibold text-slate-950 shadow-lg transition hover:brightness-110 disabled:opacity-60"
              >
                <Database className="h-4 w-4" />
                <span>
                  {seeding
                    ? "Migrating 115+ Prompts..."
                    : "Seed Dataset to Firestore"}
                </span>
              </button>
            )}

            <button
              onClick={loadInitial}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-white/5 px-4 py-2.5 text-xs font-semibold transition hover:bg-white/10"
              title="Refresh feed"
            >
              <RefreshCw
                className={cn("h-4 w-4", loading && "animate-spin")}
              />
              <span>Refresh</span>
            </button>
          </div>
        </div>
      </section>

      {/* Sort & Category Filter Bar */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
            {SORT_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = sortBy === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setSortBy(tab.id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition",
                    active
                      ? "bg-[#6366F1] text-white shadow"
                      : "text-slate-400 hover:text-[var(--text-primary)]"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Recommended Categories Strip */}
        <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
          <button
            onClick={() => setSelectedCategory("All")}
            className={cn(
              "shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition",
              selectedCategory === "All"
                ? "bg-white text-slate-950 shadow"
                : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-slate-300 hover:border-[#6366F1]/50"
            )}
          >
            All Prompts
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.name)}
              className={cn(
                "shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition",
                selectedCategory === cat.name
                  ? "bg-[#6366F1] text-white shadow"
                  : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-slate-300 hover:border-[#6366F1]/50"
              )}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </section>

      {/* Pinterest-Style Masonry Grid */}
      <MasonryGrid
        prompts={prompts}
        loading={loading}
        hasMore={hasMore}
        onLoadMore={loadMore}
      />
    </div>
  );
}
