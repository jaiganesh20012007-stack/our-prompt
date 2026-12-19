"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Heart, Bookmark, Copy, Check, User as UserIcon } from "lucide-react";
import { PromptItem } from "@/types";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { promptRepository } from "@/repositories/promptRepository";
import { formatCount } from "@/utils/format";
import { cn } from "@/utils/cn";

interface PromptCardProps {
  prompt: PromptItem;
  index?: number;
}

export function PromptCard({ prompt, index = 0 }: PromptCardProps) {
  const { likedIds, savedIds, toggleLike, toggleSave } = useAuth();
  const { showToast } = useToast();
  const [likeDelta, setLikeDelta] = useState(0);
  const [copied, setCopied] = useState(false);

  const isLiked = likedIds.has(prompt.id);
  const isSaved = savedIds.has(prompt.id);
  const displayLikes = Math.max(0, prompt.likes + likeDelta);

  const handleLike = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const delta = await toggleLike(prompt.id);
    if (delta !== 0) {
      setLikeDelta((prev) => prev + delta);
    }
  };

  const handleSave = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    await toggleSave(prompt.id);
  };

  const handleCopy = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(prompt.prompt);
      setCopied(true);
      showToast("Prompt copied successfully", "success");
      promptRepository.incrementCopyCount(prompt.id);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast("Could not copy prompt to clipboard", "error");
    }
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.03, 0.35) }}
      className="masonry-item group relative overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-md transition-all duration-300 hover:-translate-y-0.5 hover:border-[#6366F1]/40 hover:shadow-xl hover:shadow-[#6366F1]/10"
    >
      <Link href={`/prompt/${encodeURIComponent(prompt.id)}`} className="block">
        <div className="relative overflow-hidden bg-slate-900">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={prompt.image}
            alt={prompt.title}
            loading="lazy"
            className="w-full h-auto object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />

          {/* Top Category Pill */}
          <div className="pointer-events-none absolute left-3 top-3">
            <span className="inline-flex items-center rounded-full bg-slate-950/70 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md ring-1 ring-white/10">
              {prompt.category}
            </span>
          </div>

          {/* Hover Quick Actions */}
          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-transparent p-3 pt-10 opacity-100 sm:opacity-0 transition-opacity duration-200 sm:group-hover:opacity-100">
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#6366F1] px-3 py-1.5 text-xs font-semibold text-white shadow-lg transition hover:brightness-110 active:scale-95"
              title="Copy AI Prompt"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#22C55E]" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>

            <button
              onClick={handleSave}
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold backdrop-blur-md transition active:scale-95",
                isSaved
                  ? "bg-[#22C55E] text-slate-950"
                  : "bg-slate-900/80 text-white ring-1 ring-white/20 hover:bg-slate-800"
              )}
              title={isSaved ? "Saved" : "Save Prompt"}
            >
              <Bookmark
                className={cn("h-3.5 w-3.5", isSaved && "fill-current")}
              />
              <span>{isSaved ? "Saved" : "Save"}</span>
            </button>
          </div>
        </div>

        {/* Card Footer */}
        <div className="space-y-2.5 p-3.5">
          <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-[var(--text-primary)]">
            {prompt.title}
          </h3>

          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#6366F1]/20 ring-1 ring-white/10">
                {prompt.userPhoto ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={prompt.userPhoto}
                    alt={prompt.username}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <UserIcon className="h-3.5 w-3.5 text-indigo-300" />
                )}
              </div>
              <span className="truncate text-xs text-slate-400">
                @{prompt.username}
              </span>
            </div>

            <button
              onClick={handleLike}
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium transition",
                isLiked
                  ? "bg-rose-500/15 text-rose-400"
                  : "text-slate-400 hover:bg-white/5 hover:text-rose-400"
              )}
              aria-label="Like prompt"
            >
              <Heart
                className={cn("h-3.5 w-3.5", isLiked && "fill-current")}
              />
              <span>{formatCount(displayLikes)}</span>
            </button>
          </div>
        </div>
      </Link>
    </motion.article>
  );
}
