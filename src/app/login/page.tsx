"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Mail, Lock, ArrowRight, KeyRound, ArrowLeft } from "lucide-react";
import { authService } from "@/services/auth/authService";
import { useToast } from "@/contexts/ToastContext";
import { APP_NAME, APP_TAGLINE } from "@/constants/categories";

export default function LoginPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authService.loginWithEmail(email.trim(), password);
      showToast("Welcome back to OurPrompt!", "success");
      router.push("/home");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Invalid email or password",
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

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    try {
      await authService.resetPassword(email.trim());
      setResetSent(true);
      showToast("Password reset email sent!", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not send reset email",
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
          <h1 className="text-2xl font-bold">{APP_NAME}</h1>
          <p className="text-xs tracking-widest text-slate-400 uppercase">
            {APP_TAGLINE}
          </p>
        </div>

        {resetMode ? (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div className="space-y-1 text-center">
              <KeyRound className="mx-auto h-7 w-7 text-[#6366F1]" />
              <h2 className="text-lg font-bold">Reset Password</h2>
              <p className="text-xs text-slate-400">
                Enter your account email and we&apos;ll send a reset link.
              </p>
            </div>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-2xl border border-white/10 bg-[#0F172A] py-3 pl-10 pr-4 text-sm outline-none focus:border-[#6366F1]"
              />
            </div>
            {resetSent && (
              <p className="rounded-xl bg-[#22C55E]/15 p-3 text-xs text-[#22C55E]">
                Reset link sent! Check your inbox and spam folder.
              </p>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-2xl bg-[#6366F1] py-3 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-50"
            >
              {loading ? "Sending..." : "Send Reset Link"}
            </button>
            <button
              type="button"
              onClick={() => {
                setResetMode(false);
                setResetSent(false);
              }}
              className="flex w-full items-center justify-center gap-1.5 text-xs text-slate-400 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Login
            </button>
          </form>
        ) : (
          <>
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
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
                    className="w-full rounded-2xl border border-white/10 bg-[#0F172A] py-3 pl-10 pr-4 text-sm outline-none focus:border-[#6366F1]"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-medium text-slate-300">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setResetMode(true)}
                    className="text-xs font-medium text-indigo-400 hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-2xl border border-white/10 bg-[#0F172A] py-3 pl-10 pr-4 text-sm outline-none focus:border-[#6366F1]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#6366F1] py-3 text-sm font-semibold text-white shadow-lg shadow-[#6366F1]/30 transition hover:brightness-110 disabled:opacity-50"
              >
                <span>{loading ? "Signing in..." : "Sign In"}</span>
                <ArrowRight className="h-4 w-4" />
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
              <span>Continue with Google</span>
            </button>

            <div className="space-y-2 text-center text-xs text-slate-400">
              <p>
                Don&apos;t have an account?{" "}
                <Link
                  href="/signup"
                  className="font-semibold text-[#22C55E] hover:underline"
                >
                  Create Account
                </Link>
              </p>
              <p>
                <Link href="/home" className="hover:text-white hover:underline">
                  Browse public prompts without signing in →
                </Link>
              </p>
            </div>
          </>
        )}
      </motion.div>
    </div>
  );
}
