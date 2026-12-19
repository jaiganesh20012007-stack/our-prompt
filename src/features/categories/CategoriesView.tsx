"use client";

import React, { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, LayoutGrid } from "lucide-react";
import { categoryRepository } from "@/repositories/categoryRepository";
import { promptRepository } from "@/repositories/promptRepository";
import { CategoryItem, PromptItem } from "@/types";
import { MasonryGrid } from "@/components/prompts/MasonryGrid";

export function CategoriesView() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const selected = searchParams.get("selected");

  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [prompts, setPrompts] = useState<PromptItem[]>([]);
  const [loadingPrompts, setLoadingPrompts] = useState(false);

  useEffect(() => {
    categoryRepository.getCategories().then(setCategories);
  }, []);

  useEffect(() => {
    if (!selected) return;
    let active = true;
    const frame = requestAnimationFrame(() => setLoadingPrompts(true));
    promptRepository
      .getPromptsPage({ category: selected, sortBy: "popular", pageSize: 40 })
      .then((res) => {
        if (active) {
          setPrompts(res.items);
          setLoadingPrompts(false);
        }
      });
    return () => {
      active = false;
      cancelAnimationFrame(frame);
    };
  }, [selected]);

  if (selected) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push("/categories")}
            className="inline-flex items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium hover:border-[#6366F1]"
          >
            <ArrowLeft className="h-4 w-4" />
            All Categories
          </button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{selected}</h1>
            <p className="text-xs text-slate-400">
              {prompts.length} prompts in this category
            </p>
          </div>
        </div>

        <MasonryGrid prompts={prompts} loading={loadingPrompts} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#6366F1]">
          <LayoutGrid className="h-4 w-4" />
          <span>Explore Styles</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Browse Prompt Categories
        </h1>
        <p className="text-sm text-slate-400">
          Pick a visual discipline to explore curated and community AI prompts.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {categories.map((cat, idx) => (
          <motion.button
            key={cat.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: Math.min(idx * 0.02, 0.3) }}
            onClick={() =>
              router.push(`/categories?selected=${encodeURIComponent(cat.name)}`)
            }
            className="group relative h-52 overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-left shadow-lg transition hover:-translate-y-1 hover:border-[#6366F1]/50"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={cat.image}
              alt={cat.name}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/50 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-white">{cat.name}</h2>
                <span className="rounded-full bg-[#6366F1]/80 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm">
                  {cat.promptCount}+
                </span>
              </div>
              <p className="mt-1 line-clamp-2 text-xs text-slate-300">
                {cat.description}
              </p>
            </div>
          </motion.button>
        ))}
      </div>
    </div>
  );
}
