"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  FolderHeart,
  Plus,
  Trash2,
  Edit3,
  ArrowLeft,
  Lock,
  Globe,
  LogIn,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { collectionRepository } from "@/repositories/collectionRepository";
import { promptRepository } from "@/repositories/promptRepository";
import { CollectionBoard, PromptItem } from "@/types";
import { MasonryGrid } from "@/components/prompts/MasonryGrid";

export default function CollectionsPage() {
  const { user, collections, refreshUserData } = useAuth();
  const { showToast } = useToast();

  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newPublic, setNewPublic] = useState(false);
  const [creating, setCreating] = useState(false);

  const [activeBoard, setActiveBoard] = useState<CollectionBoard | null>(null);
  const [boardPrompts, setBoardPrompts] = useState<PromptItem[]>([]);
  const [loadingBoard, setLoadingBoard] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState("");

  const openBoard = (board: CollectionBoard) => {
    setActiveBoard(board);
    setLoadingBoard(true);
    promptRepository.getPromptsByIds(board.promptIds).then((items) => {
      setBoardPrompts(items);
      setLoadingBoard(false);
    });
  };

  const closeBoard = () => {
    setActiveBoard(null);
    setBoardPrompts([]);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newName.trim()) return;
    setCreating(true);
    try {
      await collectionRepository.createCollection(
        user.uid,
        newName.trim(),
        newDesc.trim(),
        newPublic
      );
      setNewName("");
      setNewDesc("");
      await refreshUserData();
      showToast("Collection board created", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to create collection",
        "error"
      );
    } finally {
      setCreating(false);
    }
  };

  const handleRename = async (id: string) => {
    if (!renameText.trim()) return;
    try {
      await collectionRepository.renameCollection(id, renameText.trim());
      setRenamingId(null);
      await refreshUserData();
      showToast("Collection renamed", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Rename failed",
        "error"
      );
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this collection board?")) return;
    try {
      await collectionRepository.deleteCollection(id);
      if (activeBoard?.id === id) setActiveBoard(null);
      await refreshUserData();
      showToast("Collection deleted", "info");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Delete failed",
        "error"
      );
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center">
        <FolderHeart className="mx-auto h-12 w-12 text-[#6366F1]" />
        <h1 className="mt-4 text-2xl font-bold">Your Prompt Collections</h1>
        <p className="mt-2 text-sm text-slate-400">
          Sign in to organize prompts into Pinterest-style boards like Portrait
          Ideas, Cinematic Shots, or Marketing Prompts.
        </p>
        <Link
          href="/login"
          className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-[#6366F1] px-5 py-2.5 text-sm font-semibold text-white"
        >
          <LogIn className="h-4 w-4" /> Sign In
        </Link>
      </div>
    );
  }

  if (activeBoard) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={closeBoard}
              className="inline-flex items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium hover:border-[#6366F1]"
            >
              <ArrowLeft className="h-4 w-4" />
              All Boards
            </button>
            <div>
              <h1 className="text-2xl font-bold">{activeBoard.name}</h1>
              <p className="text-xs text-slate-400">
                {activeBoard.promptIds.length} saved prompts
              </p>
            </div>
          </div>
        </div>

        <MasonryGrid
          prompts={boardPrompts}
          loading={loadingBoard}
          emptyTitle="This board is empty"
          emptyDescription="Open any prompt and click the folder icon to add it to this board."
        />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Collections
        </h1>
        <p className="text-sm text-slate-400">
          Organize your favorite AI prompts into custom boards.
        </p>
      </div>

      {/* Create New Board Form */}
      <form
        onSubmit={handleCreate}
        className="grid gap-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:grid-cols-12"
      >
        <input
          type="text"
          required
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Board name (e.g. Cinematic Portraits)"
          className="sm:col-span-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-2.5 text-sm outline-none focus:border-[#6366F1]"
        />
        <input
          type="text"
          value={newDesc}
          onChange={(e) => setNewDesc(e.target.value)}
          placeholder="Optional description..."
          className="sm:col-span-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-2.5 text-sm outline-none focus:border-[#6366F1]"
        />
        <button
          type="button"
          onClick={() => setNewPublic((v) => !v)}
          className="sm:col-span-2 flex items-center justify-center gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2.5 text-xs font-semibold"
        >
          {newPublic ? (
            <>
              <Globe className="h-3.5 w-3.5 text-[#22C55E]" /> Public
            </>
          ) : (
            <>
              <Lock className="h-3.5 w-3.5 text-amber-400" /> Private
            </>
          )}
        </button>
        <button
          type="submit"
          disabled={creating || !newName.trim()}
          className="sm:col-span-2 flex items-center justify-center gap-1.5 rounded-2xl bg-[#6366F1] px-4 py-2.5 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Create
        </button>
      </form>

      {/* Boards Grid */}
      {collections.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[var(--border-subtle)] p-12 text-center">
          <p className="text-base font-semibold">No collections yet</p>
          <p className="mt-1 text-xs text-slate-400">
            Create your first board above to start organizing prompts.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {collections.map((board) => (
            <div
              key={board.id}
              className="group overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] transition hover:border-[#6366F1]/50"
            >
              <button
                onClick={() => openBoard(board)}
                className="relative block h-44 w-full overflow-hidden bg-slate-900 text-left"
              >
                {board.coverImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={board.coverImage}
                    alt={board.name}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#6366F1]/20 to-[#22C55E]/10">
                    <FolderHeart className="h-12 w-12 text-[#6366F1]/60" />
                  </div>
                )}
                <div className="absolute right-3 top-3 rounded-full bg-slate-950/75 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur">
                  {board.isPublic ? "Public" : "Private"}
                </div>
              </button>

              <div className="p-4">
                {renamingId === board.id ? (
                  <div className="flex gap-2">
                    <input
                      value={renameText}
                      onChange={(e) => setRenameText(e.target.value)}
                      className="flex-1 rounded-xl border border-[#6366F1] bg-[var(--bg-primary)] px-3 py-1.5 text-sm outline-none"
                    />
                    <button
                      onClick={() => handleRename(board.id)}
                      className="rounded-xl bg-[#22C55E] px-3 py-1.5 text-xs font-semibold text-slate-950"
                    >
                      Save
                    </button>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-2">
                    <div
                      onClick={() => openBoard(board)}
                      className="cursor-pointer"
                    >
                      <h2 className="font-bold">{board.name}</h2>
                      <p className="text-xs text-slate-400">
                        {board.promptIds.length} prompts
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <button
                        onClick={() => {
                          setRenamingId(board.id);
                          setRenameText(board.name);
                        }}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                        aria-label="Rename collection"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(board.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-400"
                        aria-label="Delete collection"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
