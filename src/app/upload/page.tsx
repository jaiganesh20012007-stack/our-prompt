"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  UploadCloud,
  X,
  RefreshCw,
  Sparkles,
  Globe,
  Lock,
  LogIn,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { promptRepository } from "@/repositories/promptRepository";
import { validateImageFile } from "@/services/storage/storageService";
import { CATEGORY_NAMES } from "@/constants/categories";

export default function UploadPage() {
  const router = useRouter();
  const { user, profile, refreshUserData } = useAuth();
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [dragActive, setDragActive] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [promptText, setPromptText] = useState("");
  const [category, setCategory] = useState(CATEGORY_NAMES[0]);
  const [tagsInput, setTagsInput] = useState("");
  const [isPublic, setIsPublic] = useState(true);

  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleFileSelected = (file: File | undefined) => {
    if (!file) return;
    const err = validateImageFile(file);
    if (err) {
      showToast(err, "error");
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleRemoveImage = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImageFile(null);
    setPreviewUrl("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast("Please sign in to upload prompts.", "info");
      return;
    }
    if (!imageFile) {
      showToast("Please select an AI-generated image to upload.", "error");
      return;
    }

    setUploading(true);
    setProgress(5);
    try {
      const tags = tagsInput
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean);

      const created = await promptRepository.createPrompt(
        {
          uid: user.uid,
          username:
            profile?.username ||
            user.displayName?.toLowerCase().replace(/\s+/g, "_") ||
            "creator",
          userPhoto: profile?.photoURL || user.photoURL || "",
        },
        {
          title,
          description,
          prompt: promptText,
          category,
          tags,
          isPublic,
          imageFile,
        },
        (pct) => setProgress(pct)
      );

      await refreshUserData();
      showToast("Prompt published successfully!", "success");
      router.push(`/prompt/${encodeURIComponent(created.id)}`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Upload failed. Please try again.",
        "error"
      );
      setUploading(false);
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center">
        <UploadCloud className="mx-auto h-12 w-12 text-[#6366F1]" />
        <h1 className="mt-4 text-2xl font-bold">Sign in to Upload</h1>
        <p className="mt-2 text-sm text-slate-400">
          Share your AI-generated artwork and original prompts with the
          OurPrompt community.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-2xl bg-[#6366F1] px-5 py-2.5 text-sm font-semibold text-white"
          >
            <LogIn className="h-4 w-4" />
            Sign In
          </Link>
          <Link
            href="/signup"
            className="inline-flex items-center gap-2 rounded-2xl bg-[#22C55E] px-5 py-2.5 text-sm font-semibold text-slate-950"
          >
            Create Account
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Upload AI Image &amp; Prompt
        </h1>
        <p className="text-sm text-slate-400">
          Images are stored securely in Firebase Storage and synced with Cloud
          Firestore.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid gap-6 lg:grid-cols-12"
      >
        {/* Drag & Drop Image Upload */}
        <div className="lg:col-span-5">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/jpg,image/png,image/webp"
            onChange={(e) => handleFileSelected(e.target.files?.[0])}
            className="hidden"
          />

          {previewUrl ? (
            <div className="relative overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-slate-950">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt="Upload preview"
                className="w-full h-auto max-h-[460px] object-contain"
              />
              <div className="absolute right-3 top-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-full bg-slate-900/85 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur hover:bg-slate-800"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Replace
                </button>
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  className="rounded-full bg-rose-600/90 p-1.5 text-white hover:bg-rose-500"
                  aria-label="Remove image"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                handleFileSelected(e.dataTransfer.files?.[0]);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`flex h-80 cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-dashed p-6 text-center transition ${
                dragActive
                  ? "border-[#6366F1] bg-[#6366F1]/10"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[#6366F1]/60"
              }`}
            >
              <UploadCloud className="h-12 w-12 text-[#6366F1]" />
              <p className="mt-3 text-sm font-semibold">
                Drag &amp; drop your AI image here
              </p>
              <p className="mt-1 text-xs text-slate-400">
                or click to browse (JPG, JPEG, PNG, WEBP · Max 10MB)
              </p>
            </div>
          )}
        </div>

        {/* Prompt Metadata Form */}
        <div className="space-y-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 lg:col-span-7">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">
              Prompt Title *
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Cyberpunk Rainy Neon Alleyway"
              className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-2.5 text-sm outline-none focus:border-[#6366F1]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">
              Short Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Briefly describe the visual style, mood, or model used..."
              className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-2.5 text-sm outline-none focus:border-[#6366F1]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">
              Original AI Prompt *
            </label>
            <textarea
              required
              minLength={5}
              rows={5}
              value={promptText}
              onChange={(e) => setPromptText(e.target.value)}
              placeholder="Paste the exact prompt you used to generate this image..."
              className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-3 font-mono text-xs outline-none focus:border-[#6366F1]"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-2.5 text-sm outline-none focus:border-[#6366F1]"
              >
                {CATEGORY_NAMES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Visibility
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setIsPublic(true)}
                  className={`flex items-center justify-center gap-1.5 rounded-2xl border py-2.5 text-xs font-semibold transition ${
                    isPublic
                      ? "border-[#22C55E] bg-[#22C55E]/15 text-[#22C55E]"
                      : "border-[var(--border-subtle)] text-slate-400"
                  }`}
                >
                  <Globe className="h-3.5 w-3.5" /> Public
                </button>
                <button
                  type="button"
                  onClick={() => setIsPublic(false)}
                  className={`flex items-center justify-center gap-1.5 rounded-2xl border py-2.5 text-xs font-semibold transition ${
                    !isPublic
                      ? "border-amber-400 bg-amber-400/15 text-amber-300"
                      : "border-[var(--border-subtle)] text-slate-400"
                  }`}
                >
                  <Lock className="h-3.5 w-3.5" /> Private
                </button>
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">
              Tags (comma-separated)
            </label>
            <input
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="cinematic, neon, 8k, photorealistic"
              className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-2.5 text-sm outline-none focus:border-[#6366F1]"
            />
          </div>

          {uploading && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-medium text-indigo-300">
                <span>Uploading to Firebase Storage...</span>
                <span>{progress}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-white/10">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  className="h-full rounded-full bg-gradient-to-r from-[#6366F1] to-[#22C55E]"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={uploading}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#6366F1] to-indigo-500 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#6366F1]/30 transition hover:brightness-110 disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4" />
            <span>{uploading ? "Publishing..." : "Publish Prompt"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
