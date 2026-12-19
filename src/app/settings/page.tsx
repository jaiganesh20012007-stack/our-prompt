"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Moon,
  Sun,
  Monitor,
  User,
  KeyRound,
  LogOut,
  Shield,
  FileText,
  Info,
} from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { authService } from "@/services/auth/authService";
import { APP_NAME, APP_TAGLINE } from "@/constants/categories";
import { ThemePreference } from "@/types";
import { cn } from "@/utils/cn";

export default function SettingsPage() {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [changingPw, setChangingPw] = useState(false);

  const themeOptions: Array<{
    id: ThemePreference;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "dark", label: "Dark Mode", icon: Moon },
    { id: "light", label: "Light Mode", icon: Sun },
    { id: "system", label: "System", icon: Monitor },
  ];

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPw.length < 6) {
      showToast("New password must be at least 6 characters", "error");
      return;
    }
    setChangingPw(true);
    try {
      await authService.changePassword(currentPw, newPw);
      setCurrentPw("");
      setNewPw("");
      showToast("Password updated successfully", "success");
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Could not change password (Google accounts manage passwords via Google).",
        "error"
      );
    } finally {
      setChangingPw(false);
    }
  };

  const handleLogout = async () => {
    await authService.logout();
    showToast("Signed out", "info");
    router.push("/home");
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Settings
        </h1>
        <p className="text-sm text-slate-400">
          Customize your theme, account security, and preferences.
        </p>
      </div>

      {/* Appearance */}
      <section className="space-y-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <h2 className="text-base font-bold">Appearance</h2>
        <div className="grid grid-cols-3 gap-3">
          {themeOptions.map((opt) => {
            const Icon = opt.icon;
            const active = theme === opt.id;
            return (
              <button
                key={opt.id}
                onClick={() => setTheme(opt.id)}
                className={cn(
                  "flex flex-col items-center justify-center gap-2 rounded-2xl border p-4 text-xs font-semibold transition",
                  active
                    ? "border-[#6366F1] bg-[#6366F1]/15 text-[#6366F1] dark:text-indigo-300"
                    : "border-[var(--border-subtle)] text-slate-400 hover:border-[#6366F1]/40"
                )}
              >
                <Icon className="h-5 w-5" />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Account Settings */}
      {user && (
        <section className="space-y-5 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold">Account</h2>
            <Link
              href="/profile"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/5 px-3 py-1.5 text-xs font-semibold hover:bg-white/10"
            >
              <User className="h-3.5 w-3.5" /> Edit Profile
            </Link>
          </div>

          <form
            onSubmit={handleChangePassword}
            className="space-y-3 border-t border-[var(--border-subtle)] pt-4"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
              <KeyRound className="h-4 w-4 text-[#6366F1]" />
              <span>Change Password</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="password"
                required
                value={currentPw}
                onChange={(e) => setCurrentPw(e.target.value)}
                placeholder="Current password"
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-sm outline-none focus:border-[#6366F1]"
              />
              <input
                type="password"
                required
                minLength={6}
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                placeholder="New password (min 6 chars)"
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-sm outline-none focus:border-[#6366F1]"
              />
            </div>
            <button
              type="submit"
              disabled={changingPw}
              className="rounded-xl bg-[#6366F1] px-4 py-2 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-50"
            >
              {changingPw ? "Updating..." : "Update Password"}
            </button>
          </form>

          <div className="border-t border-[var(--border-subtle)] pt-4">
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-2xl bg-rose-500/15 px-4 py-2.5 text-xs font-semibold text-rose-400 hover:bg-rose-500/25"
            >
              <LogOut className="h-4 w-4" />
              <span>Logout</span>
            </button>
          </div>
        </section>
      )}

      {/* About, Privacy, Terms */}
      <section className="space-y-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#6366F1]" />
          <div>
            <h3 className="text-sm font-bold">About {APP_NAME}</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              {APP_NAME} ({APP_TAGLINE}) is a community-powered AI image prompt
              discovery and sharing platform built with Next.js, TypeScript,
              Tailwind CSS, and Firebase.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 border-t border-[var(--border-subtle)] pt-4">
          <Shield className="mt-0.5 h-5 w-5 shrink-0 text-[#22C55E]" />
          <div>
            <h3 className="text-sm font-bold">Privacy Policy</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Authentication, profile data, collections, and prompt uploads are
              protected by Firebase Authentication and strict Firestore &amp;
              Storage Security Rules. Private prompts and private collections
              are only accessible to their owner.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 border-t border-[var(--border-subtle)] pt-4">
          <FileText className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
          <div>
            <h3 className="text-sm font-bold">Terms &amp; Conditions</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Creators retain ownership of their uploaded prompts and images. By
              publishing a public prompt, you allow community members to view
              and copy the prompt text for creative inspiration.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
