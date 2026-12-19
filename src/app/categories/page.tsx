import React, { Suspense } from "react";
import { CategoriesView } from "@/features/categories/CategoriesView";

export default function CategoriesPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-3xl bg-slate-800/60" />}>
      <CategoriesView />
    </Suspense>
  );
}
