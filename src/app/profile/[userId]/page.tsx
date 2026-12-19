import React from "react";
import { ProfileView } from "@/features/profile/ProfileView";

export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId } = await params;
  return <ProfileView targetUserId={decodeURIComponent(userId)} />;
}
