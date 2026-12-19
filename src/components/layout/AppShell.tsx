"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Home,
  Search,
  LayoutGrid,
  FolderHeart,
  Bookmark,
  PlusSquare,
  Settings,
  LogIn,
  LogOut,
  User as UserIcon,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { authService } from "@/services/auth/authService";
import { useToast } from "@/contexts/ToastContext";
import { APP_NAME, APP_TAGLINE } from "@/constants/categories";
import { cn } from "@/utils/cn";
import { FirebaseBanner } from "@/components/shared/FirebaseBanner";

const MAIN_NAV = [
  { label: "Home", href: "/home", icon: Home },
  { label: "Search", href: "/search", icon: Search },
  { label: "Categories", href: "/categories", icon: LayoutGrid },
  { label: "Collections", href: "/collections", icon: FolderHeart },
  { label: "Library", href: "/library", icon: Bookmark },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, profile } = useAuth();
  const { showToast } = useToast();
  const [quickQuery, setQuickQuery] = useState("");

  const isAuthPage = pathname === "/login" || pathname === "/signup";

  const handleLogout = async () => {
    try {
      await authService.logout();
      showToast("Signed out successfully", "info");
      router.push("/home");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to sign out",
        "error"
      );
    }
  };

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = quickQuery.trim();
    router.push(q ? `/search?q=${encodeURIComponent(q)}` : "/search");
  };

  if (isAuthPage) {
    return <main className="min-h-screen">{children}</main>;
  }

  return (
    <div className="flex min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 lg:w-72 md:flex-col md:fixed md:inset-y-0 z-30 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 backdrop-blur-xl">
        <div className="flex h-full flex-col justify-between p-5">
          <div className="space-y-6">
            {/* Brand Header */}
            <Link
              href="/home"
              className="flex items-center gap-3 rounded-2xl p-2 transition hover:bg-white/5"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0F172A] p-1.5 ring-1 ring-white/10 shadow-lg shadow-[#6366F1]/20">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/icons/logo.svg"
                  alt="OurPrompt"
                  className="h-full w-full"
                />
              </div>
              <div>
                <div className="text-lg font-bold tracking-tight">
                  {APP_NAME}
                </div>
                <div className="text-[11px] font-medium text-slate-400">
                  {APP_TAGLINE}
                </div>
              </div>
            </Link>

            {/* Upload Prompt Primary CTA */}
            <Link
              href="/upload"
              className="flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#6366F1] to-indigo-500 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-[#6366F1]/30 transition hover:brightness-110 active:scale-[0.98]"
            >
              <PlusSquare className="h-5 w-5" />
              <span>Upload Prompt</span>
            </Link>

            {/* 5 Main Navigation Sections */}
            <nav className="space-y-1.5" aria-label="Main Navigation">
              {MAIN_NAV.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href ||
                  (item.href === "/home" && pathname === "/");
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-3.5 rounded-2xl px-4 py-3 text-sm font-medium transition-all",
                      active
                        ? "bg-[#6366F1]/15 text-[#6366F1] dark:text-indigo-300 ring-1 ring-[#6366F1]/30"
                        : "text-slate-400 hover:bg-white/5 hover:text-[var(--text-primary)]"
                    )}
                  >
                    <Icon className="h-5 w-5 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Bottom User & Settings Section */}
          <div className="space-y-2 border-t border-[var(--border-subtle)] pt-4">
            <Link
              href="/settings"
              className={cn(
                "flex items-center gap-3.5 rounded-2xl px-4 py-2.5 text-sm font-medium transition",
                pathname === "/settings"
                  ? "bg-[#6366F1]/15 text-indigo-300"
                  : "text-slate-400 hover:bg-white/5 hover:text-[var(--text-primary)]"
              )}
            >
              <Settings className="h-5 w-5" />
              <span>Settings</span>
            </Link>

            {user ? (
              <div className="space-y-2 pt-1">
                <Link
                  href="/profile"
                  className={cn(
                    "flex items-center gap-3 rounded-2xl p-2.5 transition",
                    pathname.startsWith("/profile")
                      ? "bg-[#6366F1]/15 ring-1 ring-[#6366F1]/30"
                      : "hover:bg-white/5"
                  )}
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#6366F1]/20 text-indigo-300 ring-1 ring-white/10">
                    {profile?.photoURL || user.photoURL ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={profile?.photoURL || user.photoURL || ""}
                        alt={profile?.displayName || "Profile"}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <UserIcon className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold">
                      {profile?.displayName || user.displayName || "Creator"}
                    </div>
                    <div className="truncate text-xs text-slate-400">
                      @{profile?.username || "creator"}
                    </div>
                  </div>
                </Link>
                <button
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 rounded-2xl px-4 py-2.5 text-sm font-medium text-rose-400 transition hover:bg-rose-500/10"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Link
                  href="/login"
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-white/5 px-3 py-2.5 text-xs font-semibold transition hover:bg-white/10"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Login
                </Link>
                <Link
                  href="/signup"
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-[#22C55E] px-3 py-2.5 text-xs font-semibold text-slate-950 transition hover:brightness-110"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col md:pl-64 lg:pl-72">
        {/* Top Bar (Mobile & Desktop Quick Search) */}
        <header className="sticky top-0 z-20 border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]/85 backdrop-blur-xl">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
            <Link href="/home" className="flex items-center gap-2.5 md:hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icons/logo.svg"
                alt="OurPrompt"
                className="h-8 w-8 rounded-xl"
              />
              <span className="text-base font-bold tracking-tight">
                {APP_NAME}
              </span>
            </Link>

            <form
              onSubmit={handleQuickSearch}
              className="relative flex-1 max-w-xl"
            >
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder="Search AI prompts, styles, tags, or creators..."
                className="w-full rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2 pl-10 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-[#6366F1] focus:ring-2 focus:ring-[#6366F1]/25"
              />
            </form>

            <div className="flex items-center gap-2">
              <Link
                href="/upload"
                className="flex md:hidden items-center justify-center rounded-full bg-[#6366F1] p-2.5 text-white shadow-md shadow-[#6366F1]/30"
                aria-label="Upload Prompt"
              >
                <PlusSquare className="h-4 w-4" />
              </Link>
              {user ? (
                <Link
                  href="/profile"
                  className="flex md:hidden h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-[#1E293B] ring-1 ring-white/10"
                  aria-label="Profile"
                >
                  {profile?.photoURL || user.photoURL ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={profile?.photoURL || user.photoURL || ""}
                      alt="Profile"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <UserIcon className="h-4 w-4 text-indigo-300" />
                  )}
                </Link>
              ) : (
                <Link
                  href="/login"
                  className="hidden sm:inline-flex md:hidden items-center gap-1.5 rounded-full bg-[#6366F1] px-3.5 py-1.5 text-xs font-semibold text-white"
                >
                  Login
                </Link>
              )}
              <Link
                href="/settings"
                className="flex md:hidden items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 text-slate-300"
                aria-label="Settings"
              >
                <Settings className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-24 pt-5 sm:px-6 md:pb-10">
          <FirebaseBanner />
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-0 inset-x-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-xl md:hidden"
      >
        <div className="grid grid-cols-5 py-1.5">
          {MAIN_NAV.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href ||
              (item.href === "/home" && pathname === "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 py-1.5 text-[11px] font-medium transition",
                  active ? "text-[#6366F1]" : "text-slate-400"
                )}
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
