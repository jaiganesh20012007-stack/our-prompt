"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  Heart,
  Clock,
  Upload,
  FolderHeart,
  LogIn,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { promptRepository } from "@/repositories/promptRepository";
import { PromptItem } from "@/types";
import { MasonryGrid } from "@/components/prompts/MasonryGrid";
import { cn } from "@/utils/cn";

type LibraryTab = "saved" | "liked" | "recent" | "uploads";

export default function LibraryPage() {
  const { user, savedIds, likedIds, recentlyViewedIds, collections } =
    useAuth();
  const [tab, setTab] = useState<LibraryTab>("saved");
  const [prompts, setPrompts] = useState<PromptItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      let items: PromptItem[] = [];
      if (tab === "saved") {
        items = await promptRepository.getPromptsByIds(Array.from(savedIds));
      } else if (tab === "liked") {
        items = await promptRepository.getPromptsByIds(Array.from(likedIds));
      } else if (tab === "recent") {
        items = await promptRepository.getPromptsByIds(recentlyViewedIds);
      } else if (tab === "uploads" && user) {
        items = await promptRepository.getUserPrompts(user.uid, true);
      }
      if (active) {
        setPrompts(items);
        setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [likedIds, recentlyViewedIds, savedIds, tab, user]);

  const tabs: Array<{
    id: LibraryTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }> = [
    { id: "saved", label: "Saved", icon: Bookmark, count: savedIds.size },
    { id: "liked", label: "Liked", icon: Heart, count: likedIds.size },
    {
      id: "recent",
      label: "Recently Viewed",
      icon: Clock,
      count: recentlyViewedIds.length,
    },
    { id: "uploads", label: "My Uploads", icon: Upload },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Personal Library
          </h1>
          <p className="text-sm text-slate-400">
            Your saved prompts, liked inspirations, and personal uploads.
          </p>
        </div>

        <Link
          href="/collections"
          className="inline-flex items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold hover:border-[#6366F1]"
        >
          <FolderHeart className="h-4 w-4 text-[#6366F1]" />
          <span>{collections.length} Collections</span>
        </Link>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                "inline-flex shrink-0 items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-semibold transition",
                active
                  ? "bg-[#6366F1] text-white shadow"
                  : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-slate-300 hover:border-[#6366F1]/40"
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{t.label}</span>
              {t.count !== undefined && (
                <span className="rounded-full bg-black/25 px-2 py-0.5 text-[10px]">
                  {t.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {!user && tab !== "recent" ? (
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center">
          <h2 className="text-lg font-bold">Sign in to sync your Library</h2>
          <p className="mt-1 text-sm text-slate-400">
            Your saved prompts, likes, and uploads are securely stored in Cloud
            Firestore.
          </p>
          <Link
            href="/login"
            className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-[#6366F1] px-5 py-2.5 text-sm font-semibold text-white"
          >
            <LogIn className="h-4 w-4" /> Sign In
          </Link>
        </div>
      ) : (
        <MasonryGrid
          prompts={prompts}
          loading={loading}
          emptyTitle="Nothing here yet"
          emptyDescription="Explore the Home feed to save, like, or upload prompts."
        />
      )}
    </div>
  );
}
