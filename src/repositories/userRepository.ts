import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  getDocs,
  deleteDoc,
  query,
  orderBy,
  limit,
  increment,
} from "firebase/firestore";
import { User } from "firebase/auth";
import { db, isFirebaseConfigured, requireFirestore } from "@/services/firebase/config";
import { UserProfile } from "@/types";

export const userRepository = {
  async ensureUserProfile(user: User): Promise<UserProfile> {
    const firestore = requireFirestore();
    const userRef = doc(firestore, "users", user.uid);
    const snap = await getDoc(userRef);

    if (snap.exists()) {
      return snap.data() as UserProfile;
    }

    const now = new Date().toISOString();
    const baseUsername = (
      user.displayName ||
      user.email?.split("@")[0] ||
      `creator_${user.uid.slice(0, 6)}`
    )
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, "");

    const profile: UserProfile = {
      uid: user.uid,
      email: user.email || "",
      username: baseUsername || `user_${user.uid.slice(0, 5)}`,
      displayName: user.displayName || baseUsername || "Creator",
      bio: "AI visual creator & prompt explorer on OurPrompt.",
      photoURL: user.photoURL || "",
      totalUploads: 0,
      totalLikes: 0,
      totalSaved: 0,
      createdAt: now,
      updatedAt: now,
    };

    await setDoc(userRef, profile);
    return profile;
  },

  async createOrUpdateUserProfile(
    partial: Partial<UserProfile> & { uid: string }
  ): Promise<void> {
    const firestore = requireFirestore();
    const userRef = doc(firestore, "users", partial.uid);
    const snap = await getDoc(userRef);
    const now = new Date().toISOString();

    if (!snap.exists()) {
      const profile: UserProfile = {
        uid: partial.uid,
        email: partial.email || "",
        username: partial.username || `user_${partial.uid.slice(0, 5)}`,
        displayName: partial.displayName || "Creator",
        bio: partial.bio || "AI visual creator & prompt explorer on OurPrompt.",
        photoURL: partial.photoURL || "",
        totalUploads: 0,
        totalLikes: 0,
        totalSaved: 0,
        createdAt: now,
        updatedAt: now,
      };
      await setDoc(userRef, profile);
    } else {
      await updateDoc(userRef, {
        ...partial,
        updatedAt: now,
      });
    }
  },

  async getUserProfile(userId: string): Promise<UserProfile | null> {
    if (!isFirebaseConfigured || !db) return null;
    const snap = await getDoc(doc(db, "users", userId));
    if (!snap.exists()) return null;
    return snap.data() as UserProfile;
  },

  async getLikedPromptIds(userId: string): Promise<string[]> {
    if (!isFirebaseConfigured || !db) return [];
    const snap = await getDocs(collection(db, "users", userId, "likedPrompts"));
    return snap.docs.map((d) => d.id);
  },

  async getSavedPromptIds(userId: string): Promise<string[]> {
    if (!isFirebaseConfigured || !db) return [];
    const snap = await getDocs(collection(db, "users", userId, "savedPrompts"));
    return snap.docs.map((d) => d.id);
  },

  async toggleSavePrompt(
    userId: string,
    promptId: string,
    currentlySaved: boolean
  ): Promise<boolean> {
    const firestore = requireFirestore();
    const saveRef = doc(firestore, "users", userId, "savedPrompts", promptId);
    const userRef = doc(firestore, "users", userId);

    if (currentlySaved) {
      await deleteDoc(saveRef);
      await updateDoc(userRef, { totalSaved: increment(-1) }).catch(() => {});
      return false;
    } else {
      await setDoc(saveRef, {
        promptId,
        savedAt: new Date().toISOString(),
      });
      await updateDoc(userRef, { totalSaved: increment(1) }).catch(() => {});
      return true;
    }
  },

  async getRecentSearches(userId: string): Promise<string[]> {
    if (!isFirebaseConfigured || !db) return [];
    const q = query(
      collection(db, "users", userId, "recentSearches"),
      orderBy("searchedAt", "desc"),
      limit(10)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => (d.data().term as string) || "").filter(Boolean);
  },

  async saveRecentSearch(userId: string, term: string): Promise<void> {
    if (!isFirebaseConfigured || !db || !term.trim()) return;
    const clean = term.trim().toLowerCase();
    const ref = doc(db, "users", userId, "recentSearches", encodeURIComponent(clean));
    await setDoc(ref, {
      term: term.trim(),
      searchedAt: new Date().toISOString(),
    });
  },

  async clearRecentSearches(userId: string): Promise<void> {
    if (!isFirebaseConfigured || !db) return;
    const snap = await getDocs(collection(db, "users", userId, "recentSearches"));
    await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
  },
};
