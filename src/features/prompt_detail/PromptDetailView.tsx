"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Copy,
  Check,
  Heart,
  Bookmark,
  Share2,
  FolderPlus,
  Calendar,
  Tag,
  Sparkles,
  Trash2,
  Edit3,
  User as UserIcon,
  Lock,
  Globe,
} from "lucide-react";
import { PromptItem } from "@/types";
import { promptRepository } from "@/repositories/promptRepository";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { formatCount, formatRelativeDate } from "@/utils/format";
import { AddToCollectionModal } from "@/components/collections/AddToCollectionModal";
import { MasonryGrid } from "@/components/prompts/MasonryGrid";
import { CATEGORY_NAMES } from "@/constants/categories";
import { cn } from "@/utils/cn";

export function PromptDetailView({ promptId }: { promptId: string }) {
  const router = useRouter();
  const { user, likedIds, savedIds, toggleLike, toggleSave, trackViewedPrompt } =
    useAuth();
  const { showToast } = useToast();

  const [prompt, setPrompt] = useState<PromptItem | null>(null);
  const [related, setRelated] = useState<PromptItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [collectionModalOpen, setCollectionModalOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Edit form state
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editPromptText, setEditPromptText] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editTags, setEditTags] = useState("");
  const [editPublic, setEditPublic] = useState(true);
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      const data = await promptRepository.getPromptById(promptId);
      if (!active) return;
      setPrompt(data);
      setLoading(false);

      if (data) {
        trackViewedPrompt(data.id);
        setEditTitle(data.title);
        setEditDesc(data.description);
        setEditPromptText(data.prompt);
        setEditCategory(data.category);
        setEditTags(data.tags.join(", "));
        setEditPublic(data.isPublic);

        const rel = await promptRepository.getPromptsPage({
          category: data.category,
          sortBy: "popular",
          pageSize: 9,
        });
        if (active) {
          setRelated(rel.items.filter((p) => p.id !== data.id).slice(0, 8));
        }
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [promptId, trackViewedPrompt]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl animate-pulse space-y-6">
        <div className="h-8 w-32 rounded-full bg-slate-800" />
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="h-[520px] rounded-3xl bg-slate-800" />
          <div className="space-y-4">
            <div className="h-8 w-3/4 rounded-xl bg-slate-800" />
            <div className="h-24 rounded-2xl bg-slate-800" />
            <div className="h-52 rounded-2xl bg-slate-800" />
          </div>
        </div>
      </div>
    );
  }

  if (!prompt) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center">
        <h2 className="text-xl font-bold">Prompt not found</h2>
        <p className="mt-2 text-sm text-slate-400">
          This prompt may have been deleted or set to private by its creator.
        </p>
        <Link
          href="/home"
          className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-[#6366F1] px-5 py-2.5 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>
      </div>
    );
  }

  const isOwner = user?.uid === prompt.userId;
  const isLiked = likedIds.has(prompt.id);
  const isSaved = savedIds.has(prompt.id);

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(prompt.prompt);
      setCopied(true);
      setPrompt((prev) =>
        prev ? { ...prev, copies: prev.copies + 1 } : prev
      );
      showToast("Prompt copied successfully", "success");
      await promptRepository.incrementCopyCount(prompt.id);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast("Failed to copy prompt", "error");
    }
  };

  const handleLike = async () => {
    const delta = await toggleLike(prompt.id);
    if (delta !== 0) {
      setPrompt((prev) =>
        prev ? { ...prev, likes: Math.max(0, prev.likes + delta) } : prev
      );
    }
  };

  const handleShare = async () => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${prompt.title} — OurPrompt`,
          text: `Check out this AI image prompt on OurPrompt: ${prompt.title}`,
          url: shareUrl,
        });
        return;
      } catch {
        // User cancelled or unsupported; fallback to copy
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast("Prompt link copied to clipboard", "success");
    } catch {
      showToast("Could not share prompt link", "error");
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isOwner) return;
    setSavingEdit(true);
    try {
      const parsedTags = editTags
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean);
      await promptRepository.updatePrompt(prompt.id, user.uid, {
        title: editTitle.trim(),
        description: editDesc.trim(),
        prompt: editPromptText.trim(),
        category: editCategory,
        tags: parsedTags,
        isPublic: editPublic,
      });
      setPrompt((prev) =>
        prev
          ? {
              ...prev,
              title: editTitle.trim(),
              description: editDesc.trim(),
              prompt: editPromptText.trim(),
              category: editCategory,
              tags: parsedTags,
              isPublic: editPublic,
            }
          : prev
      );
      setEditing(false);
      showToast("Prompt updated successfully", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to update prompt",
        "error"
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async () => {
    if (!user || !isOwner) return;
    if (!window.confirm("Delete this prompt permanently?")) return;
    setDeleting(true);
    try {
      await promptRepository.deletePrompt(prompt.id, user.uid, prompt.image);
      showToast("Prompt deleted", "info");
      router.push("/profile");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to delete prompt",
        "error"
      );
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-12">
      <div className="flex items-center justify-between gap-4">
        <button
          onClick={() => router.back()}
          className="inline-flex items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium transition hover:border-[#6366F1]/50"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back</span>
        </button>

        {isOwner && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setEditing((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold transition hover:border-[#6366F1]"
            >
              <Edit3 className="h-3.5 w-3.5" />
              <span>{editing ? "Cancel Edit" : "Edit"}</span>
            </button>
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-rose-500/15 px-3.5 py-2 text-xs font-semibold text-rose-400 transition hover:bg-rose-500/25 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{deleting ? "Deleting..." : "Delete"}</span>
            </button>
          </div>
        )}
      </div>

      {/* Main Hero + Details Split */}
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Hero Image */}
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.35 }}
          className="lg:col-span-6"
        >
          <div className="overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-slate-950 shadow-2xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={prompt.image}
              alt={prompt.title}
              className="w-full h-auto max-h-[78vh] object-contain mx-auto"
            />
          </div>
        </motion.div>

        {/* Prompt Info & Actions */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.05 }}
          className="lg:col-span-6 space-y-6"
        >
          {editing ? (
            <form
              onSubmit={handleSaveEdit}
              className="space-y-4 rounded-3xl border border-[#6366F1]/40 bg-[var(--bg-surface)] p-6"
            >
              <h2 className="text-lg font-bold">Edit Prompt</h2>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-400">
                  Title
                </label>
                <input
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  required
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-sm outline-none focus:border-[#6366F1]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-400">
                  Description
                </label>
                <textarea
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  rows={2}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-sm outline-none focus:border-[#6366F1]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-400">
                  Original AI Prompt
                </label>
                <textarea
                  value={editPromptText}
                  onChange={(e) => setEditPromptText(e.target.value)}
                  rows={5}
                  required
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2.5 font-mono text-xs outline-none focus:border-[#6366F1]"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-400">
                    Category
                  </label>
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-sm outline-none focus:border-[#6366F1]"
                  >
                    {CATEGORY_NAMES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-400">
                    Visibility
                  </label>
                  <select
                    value={editPublic ? "public" : "private"}
                    onChange={(e) => setEditPublic(e.target.value === "public")}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-sm outline-none focus:border-[#6366F1]"
                  >
                    <option value="public">Public</option>
                    <option value="private">Private</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-400">
                  Tags (comma-separated)
                </label>
                <input
                  value={editTags}
                  onChange={(e) => setEditTags(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-sm outline-none focus:border-[#6366F1]"
                />
              </div>
              <button
                type="submit"
                disabled={savingEdit}
                className="w-full rounded-2xl bg-[#6366F1] py-3 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-50"
              >
                {savingEdit ? "Saving Changes..." : "Save Changes"}
              </button>
            </form>
          ) : (
            <>
              {/* Category + Visibility + Date */}
              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  href={`/categories?selected=${encodeURIComponent(
                    prompt.category
                  )}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#6366F1]/15 px-3.5 py-1 text-xs font-semibold text-indigo-300 ring-1 ring-[#6366F1]/30 hover:bg-[#6366F1]/25"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {prompt.category}
                </Link>

                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-xs text-slate-400">
                  {prompt.isPublic ? (
                    <>
                      <Globe className="h-3 w-3 text-[#22C55E]" /> Public
                    </>
                  ) : (
                    <>
                      <Lock className="h-3 w-3 text-amber-400" /> Private
                    </>
                  )}
                </span>

                <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                  <Calendar className="h-3.5 w-3.5" />
                  {formatRelativeDate(prompt.createdAt)}
                </span>
              </div>

              {/* Title & Description */}
              <div className="space-y-2">
                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  {prompt.title}
                </h1>
                {prompt.description && (
                  <p className="text-sm leading-relaxed text-slate-400">
                    {prompt.description}
                  </p>
                )}
              </div>

              {/* Creator Card */}
              <Link
                href={
                  prompt.userId === "ourprompt-curator"
                    ? "/home"
                    : `/profile/${prompt.userId}`
                }
                className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 transition hover:border-[#6366F1]/40"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-[#6366F1]/20 ring-1 ring-white/10">
                    {prompt.userPhoto ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={prompt.userPhoto}
                        alt={prompt.username}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <UserIcon className="h-5 w-5 text-indigo-300" />
                    )}
                  </div>
                  <div>
                    <div className="text-sm font-semibold">
                      @{prompt.username}
                    </div>
                    <div className="text-xs text-slate-400">Prompt Creator</div>
                  </div>
                </div>
                <span className="rounded-full bg-white/5 px-3 py-1 text-xs font-medium text-slate-300">
                  View Creator
                </span>
              </Link>

              {/* Action Bar */}
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  onClick={handleCopyPrompt}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#6366F1] to-indigo-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-[#6366F1]/30 transition hover:brightness-110 active:scale-95"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4 text-[#22C55E]" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      <span>Copy Prompt ({formatCount(prompt.copies)})</span>
                    </>
                  )}
                </button>

                <button
                  onClick={handleLike}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm font-semibold transition active:scale-95",
                    isLiked
                      ? "border-rose-500/40 bg-rose-500/15 text-rose-400"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-rose-500/40"
                  )}
                >
                  <Heart className={cn("h-4 w-4", isLiked && "fill-current")} />
                  <span>{formatCount(prompt.likes)}</span>
                </button>

                <button
                  onClick={() => toggleSave(prompt.id)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm font-semibold transition active:scale-95",
                    isSaved
                      ? "border-[#22C55E]/40 bg-[#22C55E]/15 text-[#22C55E]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[#22C55E]/40"
                  )}
                >
                  <Bookmark
                    className={cn("h-4 w-4", isSaved && "fill-current")}
                  />
                  <span>{isSaved ? "Saved" : "Save"}</span>
                </button>

                <button
                  onClick={() => setCollectionModalOpen(true)}
                  className="inline-flex items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-sm font-semibold transition hover:border-[#6366F1]/50"
                  title="Add to Collection"
                >
                  <FolderPlus className="h-4 w-4" />
                </button>

                <button
                  onClick={handleShare}
                  className="inline-flex items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-sm font-semibold transition hover:border-[#6366F1]/50"
                  title="Share Prompt"
                >
                  <Share2 className="h-4 w-4" />
                </button>
              </div>

              {/* Syntax-Highlight-Style Prompt Code Box */}
              <div className="overflow-hidden rounded-3xl border border-indigo-500/25 bg-[#0B1120] shadow-xl">
                <div className="flex items-center justify-between border-b border-white/10 bg-white/5 px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#22C55E]/80" />
                    <span className="ml-2 font-mono text-xs font-medium text-slate-400">
                      original-prompt.txt
                    </span>
                  </div>
                  <button
                    onClick={handleCopyPrompt}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1 text-xs font-medium text-indigo-300 transition hover:bg-white/20"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#22C55E]" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy
                      </>
                    )}
                  </button>
                </div>
                <pre className="max-h-96 overflow-y-auto whitespace-pre-wrap break-words p-5 font-mono text-xs leading-relaxed text-indigo-100/95 sm:text-sm">
                  {prompt.prompt}
                </pre>
              </div>

              {/* Tags */}
              {prompt.tags.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <Tag className="h-4 w-4 text-slate-400" />
                  {prompt.tags.map((tag) => (
                    <Link
                      key={tag}
                      href={`/search?q=${encodeURIComponent(tag)}`}
                      className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-medium text-slate-300 transition hover:border-[#6366F1]/50 hover:text-white"
                    >
                      #{tag}
                    </Link>
                  ))}
                </div>
              )}
            </>
          )}
        </motion.div>
      </div>

      {/* Related Prompts */}
      {related.length > 0 && (
        <section className="space-y-4 pt-4">
          <h2 className="text-xl font-bold">
            More in <span className="text-[#6366F1]">{prompt.category}</span>
          </h2>
          <MasonryGrid prompts={related} />
        </section>
      )}

      <AddToCollectionModal
        prompt={prompt}
        open={collectionModalOpen}
        onClose={() => setCollectionModalOpen(false)}
      />
    </div>
  );
}
