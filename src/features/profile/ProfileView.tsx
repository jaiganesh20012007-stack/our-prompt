"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  User as UserIcon,
  Edit3,
  Camera,
  Heart,
  Bookmark,
  Image as ImageIcon,
  PlusSquare,
  LogIn,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { userRepository } from "@/repositories/userRepository";
import { promptRepository } from "@/repositories/promptRepository";
import { storageService } from "@/services/storage/storageService";
import { authService } from "@/services/auth/authService";
import { PromptItem, UserProfile } from "@/types";
import { MasonryGrid } from "@/components/prompts/MasonryGrid";

export function ProfileView({ targetUserId }: { targetUserId?: string }) {
  const { user, profile: myProfile, savedIds, refreshUserData } = useAuth();
  const { showToast } = useToast();
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const effectiveUid = targetUserId || user?.uid;
  const isOwnProfile = Boolean(user && effectiveUid === user.uid);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [uploads, setUploads] = useState<PromptItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);

  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!effectiveUid) {
        setLoading(false);
        return;
      }
      setLoading(true);
      const [prof, userPrompts] = await Promise.all([
        isOwnProfile && myProfile
          ? Promise.resolve(myProfile)
          : userRepository.getUserProfile(effectiveUid),
        promptRepository.getUserPrompts(effectiveUid, isOwnProfile),
      ]);
      if (!active) return;
      setProfile(prof);
      setUploads(userPrompts);
      if (prof) {
        setDisplayName(prof.displayName);
        setUsername(prof.username);
        setBio(prof.bio);
      }
      setLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, [effectiveUid, isOwnProfile, myProfile]);

  const handleAvatarChange = async (file: File | undefined) => {
    if (!file || !user) return;
    try {
      const url = await storageService.uploadAvatarImage(user.uid, file);
      await userRepository.createOrUpdateUserProfile({
        uid: user.uid,
        photoURL: url,
      });
      await authService.updateAuthProfile(
        displayName || user.displayName || "Creator",
        url
      );
      setProfile((prev) => (prev ? { ...prev, photoURL: url } : prev));
      await refreshUserData();
      showToast("Profile photo updated", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to update photo",
        "error"
      );
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      const cleanUsername = username.toLowerCase().replace(/[^a-z0-9_]/g, "");
      await userRepository.createOrUpdateUserProfile({
        uid: user.uid,
        displayName: displayName.trim(),
        username: cleanUsername,
        bio: bio.trim(),
      });
      await authService.updateAuthProfile(displayName.trim());
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              displayName: displayName.trim(),
              username: cleanUsername,
              bio: bio.trim(),
            }
          : prev
      );
      await refreshUserData();
      setEditing(false);
      showToast("Profile updated", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not save profile",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  if (!effectiveUid) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center">
        <UserIcon className="mx-auto h-12 w-12 text-[#6366F1]" />
        <h1 className="mt-4 text-2xl font-bold">Creator Profile</h1>
        <p className="mt-2 text-sm text-slate-400">
          Sign in to view your profile, manage your uploaded prompts, and track
          your stats.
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

  const totalLikesReceived = uploads.reduce((sum, p) => sum + (p.likes || 0), 0);

  return (
    <div className="space-y-8">
      {/* Profile Header Card */}
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-5">
            <div className="relative">
              <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-[#6366F1]/20 ring-2 ring-[#6366F1]/40 sm:h-24 sm:w-24">
                {profile?.photoURL ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={profile.photoURL}
                    alt={profile.displayName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <UserIcon className="h-10 w-10 text-indigo-300" />
                )}
              </div>
              {isOwnProfile && (
                <>
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => handleAvatarChange(e.target.files?.[0])}
                    className="hidden"
                  />
                  <button
                    onClick={() => avatarInputRef.current?.click()}
                    className="absolute -bottom-1 -right-1 rounded-full bg-[#6366F1] p-2 text-white shadow-lg hover:brightness-110"
                    title="Change Profile Image"
                  >
                    <Camera className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
            </div>

            <div className="space-y-1">
              <h1 className="text-2xl font-bold">
                {profile?.displayName || "Creator"}
              </h1>
              <p className="text-sm text-indigo-400">
                @{profile?.username || "creator"}
              </p>
              <p className="max-w-lg text-sm text-slate-400">
                {profile?.bio || "AI visual creator on OurPrompt."}
              </p>
            </div>
          </div>

          {isOwnProfile && (
            <div className="flex flex-wrap gap-2.5">
              <button
                onClick={() => setEditing((v) => !v)}
                className="inline-flex items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-white/5 px-4 py-2.5 text-xs font-semibold hover:border-[#6366F1]"
              >
                <Edit3 className="h-3.5 w-3.5" />
                {editing ? "Cancel" : "Edit Profile"}
              </button>
              <Link
                href="/upload"
                className="inline-flex items-center gap-2 rounded-2xl bg-[#6366F1] px-4 py-2.5 text-xs font-semibold text-white"
              >
                <PlusSquare className="h-3.5 w-3.5" />
                Upload Prompt
              </Link>
            </div>
          )}
        </div>

        {/* Stats */}
        <div className="mt-6 grid grid-cols-3 gap-3 border-t border-[var(--border-subtle)] pt-6">
          <div className="rounded-2xl bg-[var(--bg-primary)]/60 p-3.5 text-center">
            <div className="flex items-center justify-center gap-1.5 text-xs text-slate-400">
              <ImageIcon className="h-3.5 w-3.5 text-[#6366F1]" />
              <span>Uploads</span>
            </div>
            <div className="mt-1 text-xl font-bold">{uploads.length}</div>
          </div>
          <div className="rounded-2xl bg-[var(--bg-primary)]/60 p-3.5 text-center">
            <div className="flex items-center justify-center gap-1.5 text-xs text-slate-400">
              <Heart className="h-3.5 w-3.5 text-rose-400" />
              <span>Likes</span>
            </div>
            <div className="mt-1 text-xl font-bold">{totalLikesReceived}</div>
          </div>
          <div className="rounded-2xl bg-[var(--bg-primary)]/60 p-3.5 text-center">
            <div className="flex items-center justify-center gap-1.5 text-xs text-slate-400">
              <Bookmark className="h-3.5 w-3.5 text-[#22C55E]" />
              <span>Saved</span>
            </div>
            <div className="mt-1 text-xl font-bold">
              {isOwnProfile ? savedIds.size : profile?.totalSaved || 0}
            </div>
          </div>
        </div>

        {editing && (
          <form
            onSubmit={handleSaveProfile}
            className="mt-6 space-y-4 border-t border-[var(--border-subtle)] pt-6"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-400">
                  Display Name
                </label>
                <input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  required
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-sm outline-none focus:border-[#6366F1]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-400">
                  Username
                </label>
                <input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-sm outline-none focus:border-[#6366F1]"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">
                Bio
              </label>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={2}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-sm outline-none focus:border-[#6366F1]"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="rounded-2xl bg-[#22C55E] px-6 py-2.5 text-sm font-semibold text-slate-950 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Profile"}
            </button>
          </form>
        )}
      </section>

      {/* User's Uploaded Prompts */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold">
          {isOwnProfile ? "My Uploaded Prompts" : "Public Uploads"}
        </h2>
        <MasonryGrid
          prompts={uploads}
          loading={loading}
          emptyTitle="No uploads yet"
          emptyDescription={
            isOwnProfile
              ? "Upload your first AI-generated image and original prompt to showcase it here."
              : "This creator hasn't published any public prompts yet."
          }
        />
      </section>
    </div>
  );
}
