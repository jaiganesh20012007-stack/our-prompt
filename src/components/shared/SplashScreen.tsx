"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { APP_NAME, APP_TAGLINE } from "@/constants/categories";

interface SplashScreenProps {
  onComplete?: () => void;
  durationMs?: number;
}

export function SplashScreen({
  onComplete,
  durationMs = 1500,
}: SplashScreenProps) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false);
      onComplete?.();
    }, durationMs);
    return () => clearTimeout(timer);
  }, [durationMs, onComplete]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.03 }}
          transition={{ duration: 0.45, ease: "easeInOut" }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#0F172A] text-white"
        >
          {/* Ambient radial glow */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute left-1/2 top-1/2 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#6366F1]/20 blur-[120px]" />
            <div className="absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/3 -translate-y-1/3 rounded-full bg-[#22C55E]/15 blur-[100px]" />
          </div>

          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.55, ease: "easeOut" }}
            className="relative flex flex-col items-center gap-5 px-6 text-center"
          >
            <div className="relative flex h-24 w-24 items-center justify-center rounded-3xl bg-[#1E293B] p-3 shadow-2xl shadow-[#6366F1]/25 ring-1 ring-white/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icons/logo.svg"
                alt="OurPrompt Logo"
                className="h-full w-full object-contain"
              />
            </div>

            <div className="space-y-1.5">
              <h1 className="bg-gradient-to-r from-white via-indigo-200 to-[#22C55E] bg-clip-text text-4xl font-extrabold tracking-tight text-transparent sm:text-5xl">
                {APP_NAME}
              </h1>
              <p className="text-sm font-medium tracking-[0.22em] text-slate-400 uppercase">
                {APP_TAGLINE}
              </p>
            </div>

            <div className="mt-4 h-1 w-36 overflow-hidden rounded-full bg-white/10">
              <motion.div
                initial={{ x: "-100%" }}
                animate={{ x: "0%" }}
                transition={{ duration: durationMs / 1000 - 0.15, ease: "easeInOut" }}
                className="h-full w-full rounded-full bg-gradient-to-r from-[#6366F1] to-[#22C55E]"
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
