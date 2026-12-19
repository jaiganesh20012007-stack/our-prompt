"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import { auth, isFirebaseConfigured } from "@/services/firebase/config";
import { userRepository } from "@/repositories/userRepository";
import { promptRepository } from "@/repositories/promptRepository";
import { collectionRepository } from "@/repositories/collectionRepository";
import { CollectionBoard, UserProfile } from "@/types";
import { useToast } from "@/contexts/ToastContext";

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  likedIds: Set<string>;
  savedIds: Set<string>;
  collections: CollectionBoard[];
  recentlyViewedIds: string[];
  refreshUserData: () => Promise<void>;
  toggleLike: (promptId: string) => Promise<number>;
  toggleSave: (promptId: string) => Promise<boolean>;
  trackViewedPrompt: (promptId: string) => void;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  profile: null,
  loading: true,
  likedIds: new Set(),
  savedIds: new Set(),
  collections: [],
  recentlyViewedIds: [],
  refreshUserData: async () => {},
  toggleLike: async () => 0,
  toggleSave: async () => false,
  trackViewedPrompt: () => {},
});

const RECENTLY_VIEWED_KEY = "ourprompt_recently_viewed";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(() => Boolean(isFirebaseConfigured && auth));
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [collections, setCollections] = useState<CollectionBoard[]>([]);
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const raw = localStorage.getItem(RECENTLY_VIEWED_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return [];
  });
  const { showToast } = useToast();

  const loadUserData = useCallback(async (currentUser: User | null) => {
    if (!currentUser) {
      setProfile(null);
      setLikedIds(new Set());
      setSavedIds(new Set());
      setCollections([]);
      return;
    }

    try {
      const [userProfile, likes, saves, cols] = await Promise.all([
        userRepository.ensureUserProfile(currentUser),
        userRepository.getLikedPromptIds(currentUser.uid),
        userRepository.getSavedPromptIds(currentUser.uid),
        collectionRepository.getUserCollections(currentUser.uid),
      ]);
      setProfile(userProfile);
      setLikedIds(new Set(likes));
      setSavedIds(new Set(saves));
      setCollections(cols);
    } catch {
      // Ignore transient errors
    }
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      await loadUserData(firebaseUser);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [loadUserData]);

  const refreshUserData = useCallback(async () => {
    await loadUserData(user);
  }, [loadUserData, user]);

  const toggleLike = useCallback(
    async (promptId: string): Promise<number> => {
      if (!user) {
        showToast("Please sign in to like prompts.", "info");
        return 0;
      }

      const wasLiked = likedIds.has(promptId);
      // Optimistic update
      setLikedIds((prev) => {
        const next = new Set(prev);
        if (wasLiked) next.delete(promptId);
        else next.add(promptId);
        return next;
      });

      try {
        const res = await promptRepository.toggleLikePrompt(promptId, user.uid);
        return res.likesDelta;
      } catch (err) {
        // Revert on failure
        setLikedIds((prev) => {
          const next = new Set(prev);
          if (wasLiked) next.add(promptId);
          else next.delete(promptId);
          return next;
        });
        showToast(
          err instanceof Error ? err.message : "Failed to update like.",
          "error"
        );
        return 0;
      }
    },
    [likedIds, showToast, user]
  );

  const toggleSave = useCallback(
    async (promptId: string): Promise<boolean> => {
      if (!user) {
        showToast("Please sign in to save prompts to your library.", "info");
        return false;
      }

      const wasSaved = savedIds.has(promptId);
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (wasSaved) next.delete(promptId);
        else next.add(promptId);
        return next;
      });

      try {
        const saved = await userRepository.toggleSavePrompt(
          user.uid,
          promptId,
          wasSaved
        );
        showToast(
          saved ? "Saved to your Library" : "Removed from Library",
          "success"
        );
        return saved;
      } catch (err) {
        setSavedIds((prev) => {
          const next = new Set(prev);
          if (wasSaved) next.add(promptId);
          else next.delete(promptId);
          return next;
        });
        showToast(
          err instanceof Error ? err.message : "Failed to save prompt.",
          "error"
        );
        return wasSaved;
      }
    },
    [savedIds, showToast, user]
  );

  const trackViewedPrompt = useCallback((promptId: string) => {
    setRecentlyViewedIds((prev) => {
      const next = [promptId, ...prev.filter((id) => id !== promptId)].slice(
        0,
        24
      );
      try {
        localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        likedIds,
        savedIds,
        collections,
        recentlyViewedIds,
        refreshUserData,
        toggleLike,
        toggleSave,
        trackViewedPrompt,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
