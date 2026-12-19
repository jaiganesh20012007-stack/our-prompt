import React, { Suspense } from "react";
import { SearchView } from "@/features/search/SearchView";
import { MasonrySkeleton } from "@/components/prompts/MasonryGrid";

export default function SearchPage() {
  return (
    <Suspense fallback={<MasonrySkeleton count={8} />}>
      <SearchView />
    </Suspense>
  );
}
