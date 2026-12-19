"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Mail, Lock, User, AtSign, Sparkles } from "lucide-react";
import { authService } from "@/services/auth/authService";
import { useToast } from "@/contexts/ToastContext";
import { APP_NAME } from "@/constants/categories";

export default function SignUpPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      showToast("Password must be at least 6 characters", "error");
      return;
    }
    setLoading(true);
    try {
      await authService.signUpWithEmail(
        email.trim(),
        password,
        displayName.trim(),
        username.trim() || displayName.trim()
      );
      showToast("Account created! Welcome to OurPrompt.", "success");
      router.push("/home");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not create account",
        "error"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setLoading(true);
    try {
      await authService.loginWithGoogle();
      showToast("Signed in with Google", "success");
      router.push("/home");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Google Sign-In failed",
        "error"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0F172A] px-4 py-10 text-white">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md space-y-6 rounded-3xl border border-white/10 bg-[#1E293B] p-8 shadow-2xl"
      >
        <div className="flex flex-col items-center text-center">
          <Link href="/home" className="mb-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icons/logo.svg"
              alt="OurPrompt"
              className="h-14 w-14 rounded-2xl shadow-lg"
            />
          </Link>
          <h1 className="text-2xl font-bold">Join {APP_NAME}</h1>
          <p className="text-xs text-slate-400">
            Save, organize, and share your AI image prompts.
          </p>
        </div>

        <form onSubmit={handleSignUp} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Display Name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full rounded-2xl border border-white/10 bg-[#0F172A] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#6366F1]"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Username
              </label>
              <div className="relative">
                <AtSign className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="alex_ai"
                  className="w-full rounded-2xl border border-white/10 bg-[#0F172A] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#6366F1]"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Email Address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-2xl border border-white/10 bg-[#0F172A] py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#6366F1]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Password (min 6 chars)
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-2xl border border-white/10 bg-[#0F172A] py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#6366F1]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#22C55E] py-3 text-sm font-semibold text-slate-950 shadow-lg transition hover:brightness-110 disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" />
            <span>{loading ? "Creating Account..." : "Create Account"}</span>
          </button>
        </form>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-white/10" />
          <span className="mx-3 text-xs text-slate-400">or</span>
          <div className="flex-grow border-t border-white/10" />
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={loading}
          className="flex w-full items-center justify-center gap-2.5 rounded-2xl border border-white/10 bg-white/5 py-3 text-sm font-semibold transition hover:bg-white/10 disabled:opacity-50"
        >
          <span>Sign Up with Google</span>
        </button>

        <p className="text-center text-xs text-slate-400">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-[#6366F1] hover:underline"
          >
            Sign In
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
