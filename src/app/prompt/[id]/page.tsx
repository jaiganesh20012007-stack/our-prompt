import React from "react";
import { PromptDetailView } from "@/features/prompt_detail/PromptDetailView";

export default async function PromptDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <PromptDetailView promptId={decodeURIComponent(id)} />;
}
