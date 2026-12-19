"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Plus, FolderHeart, Check } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { collectionRepository } from "@/repositories/collectionRepository";
import { PromptItem } from "@/types";

interface AddToCollectionModalProps {
  prompt: PromptItem;
  open: boolean;
  onClose: () => void;
}

export function AddToCollectionModal({
  prompt,
  open,
  onClose,
}: AddToCollectionModalProps) {
  const { user, collections, refreshUserData } = useAuth();
  const { showToast } = useToast();
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);

  const handleToggleCollection = async (
    collectionId: string,
    alreadyIn: boolean
  ) => {
    try {
      if (alreadyIn) {
        await collectionRepository.removePromptFromCollection(
          collectionId,
          prompt.id
        );
        showToast("Removed from collection", "info");
      } else {
        await collectionRepository.addPromptToCollection(
          collectionId,
          prompt.id,
          prompt.image
        );
        showToast("Added to collection", "success");
      }
      await refreshUserData();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to update collection",
        "error"
      );
    }
  };

  const handleCreateAndAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newName.trim()) return;
    setCreating(true);
    try {
      const created = await collectionRepository.createCollection(
        user.uid,
        newName.trim(),
        "",
        false
      );
      await collectionRepository.addPromptToCollection(
        created.id,
        prompt.id,
        prompt.image
      );
      setNewName("");
      await refreshUserData();
      showToast(`Added to "${created.name}"`, "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not create collection",
        "error"
      );
    } finally {
      setCreating(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border border-white/10 bg-[var(--bg-surface)] p-6 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <FolderHeart className="h-5 w-5 text-[#6366F1]" />
                <h3 className="text-lg font-bold">Save to Collection</h3>
              </div>
              <button
                onClick={onClose}
                className="rounded-full p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {!user ? (
              <p className="py-6 text-center text-sm text-slate-400">
                Sign in to organize prompts into personal collections.
              </p>
            ) : (
              <>
                <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                  {collections.length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-400">
                      No collections yet. Create your first board below!
                    </p>
                  ) : (
                    collections.map((col) => {
                      const inCol = col.promptIds.includes(prompt.id);
                      return (
                        <button
                          key={col.id}
                          onClick={() => handleToggleCollection(col.id, inCol)}
                          className="flex w-full items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-white/5 px-4 py-3 text-left transition hover:border-[#6366F1]/50"
                        >
                          <div>
                            <div className="text-sm font-semibold">
                              {col.name}
                            </div>
                            <div className="text-xs text-slate-400">
                              {col.promptIds.length} prompts
                            </div>
                          </div>
                          <div
                            className={`flex h-6 w-6 items-center justify-center rounded-full ${
                              inCol
                                ? "bg-[#22C55E] text-slate-950"
                                : "border border-white/20"
                            }`}
                          >
                            {inCol && <Check className="h-3.5 w-3.5" />}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>

                <form
                  onSubmit={handleCreateAndAdd}
                  className="mt-4 flex gap-2 border-t border-[var(--border-subtle)] pt-4"
                >
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="New collection name..."
                    className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm outline-none focus:border-[#6366F1]"
                  />
                  <button
                    type="submit"
                    disabled={creating || !newName.trim()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#6366F1] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    <Plus className="h-4 w-4" />
                    Create
                  </button>
                </form>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
