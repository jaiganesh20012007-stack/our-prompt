import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  increment,
  writeBatch,
  runTransaction,
  QueryDocumentSnapshot,
  DocumentData,
  QueryConstraint,
} from "firebase/firestore";
import {
  db,
  isFirebaseConfigured,
  requireFirestore,
} from "@/services/firebase/config";
import { storageService } from "@/services/storage/storageService";
import { SEED_PROMPTS } from "@/data/seedPrompts";
import { CATEGORIES, PAGE_SIZE } from "@/constants/categories";
import {
  PromptItem,
  PromptSortBy,
  UpdatePromptPayload,
  UploadPromptPayload,
} from "@/types";
import { buildSearchKeywords } from "@/utils/format";

export interface PaginatedPromptsResult {
  items: PromptItem[];
  lastDoc: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
  fromFallback: boolean;
}

function sortSeedPrompts(list: PromptItem[], sortBy: PromptSortBy): PromptItem[] {
  const copy = [...list];
  if (sortBy === "popular") {
    return copy.sort((a, b) => b.likes - a.likes);
  }
  if (sortBy === "mostCopied") {
    return copy.sort((a, b) => b.copies - a.copies);
  }
  return copy.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export const promptRepository = {
  async getPromptsPage(options: {
    category?: string;
    sortBy?: PromptSortBy;
    lastDoc?: QueryDocumentSnapshot<DocumentData> | null;
    offsetFallback?: number;
    pageSize?: number;
  }): Promise<PaginatedPromptsResult> {
    const {
      category,
      sortBy = "latest",
      lastDoc = null,
      offsetFallback = 0,
      pageSize = PAGE_SIZE,
    } = options;

    if (!isFirebaseConfigured || !db) {
      const filtered =
        category && category !== "All"
          ? SEED_PROMPTS.filter(
              (p) => p.category.toLowerCase() === category.toLowerCase()
            )
          : SEED_PROMPTS;
      const sorted = sortSeedPrompts(filtered, sortBy);
      const slice = sorted.slice(offsetFallback, offsetFallback + pageSize);
      return {
        items: slice,
        lastDoc: null,
        hasMore: offsetFallback + pageSize < sorted.length,
        fromFallback: true,
      };
    }

    try {
      const constraints: QueryConstraint[] = [where("isPublic", "==", true)];

      if (category && category !== "All") {
        constraints.push(where("category", "==", category));
      }

      if (sortBy === "popular") {
        constraints.push(orderBy("likes", "desc"));
      } else if (sortBy === "mostCopied") {
        constraints.push(orderBy("copies", "desc"));
      } else {
        constraints.push(orderBy("createdAt", "desc"));
      }

      if (lastDoc) {
        constraints.push(startAfter(lastDoc));
      }

      constraints.push(limit(pageSize));

      const q = query(collection(db, "prompts"), ...constraints);
      const snap = await getDocs(q);

      // If Firestore has no documents yet on first page, serve seed dataset
      if (snap.empty && !lastDoc && offsetFallback === 0) {
        const filtered =
          category && category !== "All"
            ? SEED_PROMPTS.filter(
                (p) => p.category.toLowerCase() === category.toLowerCase()
              )
            : SEED_PROMPTS;
        const sorted = sortSeedPrompts(filtered, sortBy);
        return {
          items: sorted.slice(0, pageSize),
          lastDoc: null,
          hasMore: sorted.length > pageSize,
          fromFallback: true,
        };
      }

      const items: PromptItem[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<PromptItem, "id">),
      }));

      return {
        items,
        lastDoc: snap.docs[snap.docs.length - 1] || null,
        hasMore: snap.docs.length === pageSize,
        fromFallback: false,
      };
    } catch {
      // Fallback to seed prompts if composite index is still building or offline
      const filtered =
        category && category !== "All"
          ? SEED_PROMPTS.filter(
              (p) => p.category.toLowerCase() === category.toLowerCase()
            )
          : SEED_PROMPTS;
      const sorted = sortSeedPrompts(filtered, sortBy);
      const slice = sorted.slice(offsetFallback, offsetFallback + pageSize);
      return {
        items: slice,
        lastDoc: null,
        hasMore: offsetFallback + pageSize < sorted.length,
        fromFallback: true,
      };
    }
  },

  async getPromptById(id: string): Promise<PromptItem | null> {
    if (isFirebaseConfigured && db) {
      try {
        const snap = await getDoc(doc(db, "prompts", id));
        if (snap.exists()) {
          return {
            id: snap.id,
            ...(snap.data() as Omit<PromptItem, "id">),
          };
        }
      } catch {
        // Fall through to seed check
      }
    }
    return SEED_PROMPTS.find((p) => p.id === id) || null;
  },

  async getPromptsByIds(ids: string[]): Promise<PromptItem[]> {
    if (!ids.length) return [];
    const results = await Promise.all(ids.map((id) => this.getPromptById(id)));
    return results.filter((p): p is PromptItem => p !== null);
  },

  async getUserPrompts(
    userId: string,
    includePrivate: boolean
  ): Promise<PromptItem[]> {
    if (!isFirebaseConfigured || !db) return [];
    const constraints: QueryConstraint[] = [where("userId", "==", userId)];
    if (!includePrivate) {
      constraints.push(where("isPublic", "==", true));
    }
    constraints.push(orderBy("createdAt", "desc"));

    const q = query(collection(db, "prompts"), ...constraints);
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<PromptItem, "id">),
    }));
  },

  async searchPrompts(options: {
    queryText: string;
    category?: string;
    sortBy?: PromptSortBy;
  }): Promise<PromptItem[]> {
    const { queryText, category, sortBy = "popular" } = options;
    const clean = queryText.trim().toLowerCase();
    const tokens = clean
      .replace(/[^a-z0-9\s-]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length >= 2)
      .slice(0, 10);

    if (isFirebaseConfigured && db && tokens.length > 0) {
      try {
        const constraints: QueryConstraint[] = [
          where("isPublic", "==", true),
          where("searchKeywords", "array-contains-any", tokens),
          limit(40),
        ];
        const q = query(collection(db, "prompts"), ...constraints);
        const snap = await getDocs(q);

        if (!snap.empty) {
          let items = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<PromptItem, "id">),
          }));

          if (category && category !== "All") {
            items = items.filter(
              (p) => p.category.toLowerCase() === category.toLowerCase()
            );
          }
          return sortSeedPrompts(items, sortBy);
        }
      } catch {
        // Fallback below
      }
    }

    // Client-side filtered fallback on seed dataset
    let pool = SEED_PROMPTS;
    if (category && category !== "All") {
      pool = pool.filter(
        (p) => p.category.toLowerCase() === category.toLowerCase()
      );
    }
    if (clean) {
      pool = pool.filter((p) => {
        const haystack = [
          p.title,
          p.description,
          p.category,
          p.username,
          ...p.tags,
        ]
          .join(" ")
          .toLowerCase();
        return haystack.includes(clean);
      });
    }
    return sortSeedPrompts(pool, sortBy);
  },

  async getTrendingSearches(): Promise<string[]> {
    const page = await this.getPromptsPage({ sortBy: "popular", pageSize: 12 });
    const tagCounts = new Map<string, number>();
    page.items.forEach((p) => {
      p.tags.forEach((tag) => {
        tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
      });
    });
    const sorted = Array.from(tagCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([tag]) => tag)
      .slice(0, 8);
    return sorted.length
      ? sorted
      : ["cinematic", "streetwear", "luxury", "portrait", "3d-render", "minimalist"];
  },

  async createPrompt(
    user: { uid: string; username: string; userPhoto: string },
    payload: UploadPromptPayload,
    onProgress?: (percent: number) => void
  ): Promise<PromptItem> {
    const firestore = requireFirestore();
    const newDocRef = doc(collection(firestore, "prompts"));
    const promptId = newDocRef.id;

    const imageUrl = await storageService.uploadPromptImage(
      user.uid,
      promptId,
      payload.imageFile,
      onProgress
    );

    const now = new Date().toISOString();
    const cleanTags = payload.tags
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean)
      .slice(0, 15);

    const promptDoc: PromptItem = {
      id: promptId,
      title: payload.title.trim(),
      description: payload.description.trim(),
      category: payload.category,
      tags: cleanTags,
      image: imageUrl,
      likes: 0,
      copies: 0,
      prompt: payload.prompt.trim(),
      userId: user.uid,
      username: user.username,
      userPhoto: user.userPhoto,
      createdAt: now,
      updatedAt: now,
      isPublic: payload.isPublic,
      aspectRatio: "portrait",
      searchKeywords: buildSearchKeywords(
        payload.title,
        payload.category,
        cleanTags,
        user.username
      ),
    };

    await setDoc(newDocRef, promptDoc);
    await updateDoc(doc(firestore, "users", user.uid), {
      totalUploads: increment(1),
      updatedAt: now,
    }).catch(() => {});

    return promptDoc;
  },

  async updatePrompt(
    promptId: string,
    userId: string,
    payload: UpdatePromptPayload
  ): Promise<void> {
    const firestore = requireFirestore();
    const ref = doc(firestore, "prompts", promptId);
    const snap = await getDoc(ref);
    if (!snap.exists()) throw new Error("Prompt not found.");
    const existing = snap.data() as PromptItem;
    if (existing.userId !== userId) {
      throw new Error("Unauthorized: You can only edit your own prompts.");
    }

    const nextTitle = payload.title ?? existing.title;
    const nextCategory = payload.category ?? existing.category;
    const nextTags = payload.tags ?? existing.tags;

    await updateDoc(ref, {
      ...payload,
      searchKeywords: buildSearchKeywords(
        nextTitle,
        nextCategory,
        nextTags,
        existing.username
      ),
      updatedAt: new Date().toISOString(),
    });
  },

  async deletePrompt(
    promptId: string,
    userId: string,
    imageUrl?: string
  ): Promise<void> {
    const firestore = requireFirestore();
    const ref = doc(firestore, "prompts", promptId);
    const snap = await getDoc(ref);
    if (!snap.exists()) throw new Error("Prompt not found.");
    const existing = snap.data() as PromptItem;
    if (existing.userId !== userId) {
      throw new Error("Unauthorized: You can only delete your own prompts.");
    }

    await deleteDoc(ref);
    if (imageUrl || existing.image) {
      await storageService.deleteStorageUrl(imageUrl || existing.image);
    }
    await updateDoc(doc(firestore, "users", userId), {
      totalUploads: increment(-1),
    }).catch(() => {});
  },

  async toggleLikePrompt(
    promptId: string,
    userId: string
  ): Promise<{ liked: boolean; likesDelta: number }> {
    const firestore = requireFirestore();
    const likeRef = doc(firestore, "users", userId, "likedPrompts", promptId);
    const promptRef = doc(firestore, "prompts", promptId);

    return runTransaction(firestore, async (tx) => {
      const likeSnap = await tx.get(likeRef);
      const promptSnap = await tx.get(promptRef);

      if (likeSnap.exists()) {
        tx.delete(likeRef);
        if (promptSnap.exists()) {
          tx.update(promptRef, {
            likes: increment(-1),
            updatedAt: new Date().toISOString(),
          });
        }
        return { liked: false, likesDelta: -1 };
      } else {
        tx.set(likeRef, { promptId, likedAt: new Date().toISOString() });
        if (promptSnap.exists()) {
          tx.update(promptRef, {
            likes: increment(1),
            updatedAt: new Date().toISOString(),
          });
        }
        return { liked: true, likesDelta: 1 };
      }
    });
  },

  async incrementCopyCount(promptId: string): Promise<void> {
    if (!isFirebaseConfigured || !db) return;
    try {
      const promptRef = doc(db, "prompts", promptId);
      const snap = await getDoc(promptRef);
      if (snap.exists()) {
        await updateDoc(promptRef, {
          copies: increment(1),
          updatedAt: new Date().toISOString(),
        });
      }
    } catch {
      // Ignore for unseeded fallback prompts
    }
  },

  async seedInitialDataset(): Promise<{ promptsSeeded: number }> {
    const firestore = requireFirestore();

    // Seed categories
    const catBatch = writeBatch(firestore);
    for (const cat of CATEGORIES) {
      catBatch.set(doc(firestore, "categories", cat.id), cat, { merge: true });
    }
    await catBatch.commit();

    // Seed prompts in batches of 400
    const chunkSize = 400;
    for (let i = 0; i < SEED_PROMPTS.length; i += chunkSize) {
      const batch = writeBatch(firestore);
      const chunk = SEED_PROMPTS.slice(i, i + chunkSize);
      for (const item of chunk) {
        batch.set(doc(firestore, "prompts", item.id), item, { merge: true });
      }
      await batch.commit();
    }

    return { promptsSeeded: SEED_PROMPTS.length };
  },
};
