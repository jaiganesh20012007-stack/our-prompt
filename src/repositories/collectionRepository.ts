import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  arrayUnion,
  arrayRemove,
} from "firebase/firestore";
import { db, isFirebaseConfigured, requireFirestore } from "@/services/firebase/config";
import { CollectionBoard } from "@/types";

export const collectionRepository = {
  async getUserCollections(userId: string): Promise<CollectionBoard[]> {
    if (!isFirebaseConfigured || !db) return [];
    const q = query(
      collection(db, "collections"),
      where("userId", "==", userId),
      orderBy("updatedAt", "desc")
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<CollectionBoard, "id">),
    }));
  },

  async getCollectionById(collectionId: string): Promise<CollectionBoard | null> {
    if (!isFirebaseConfigured || !db) return null;
    const snap = await getDoc(doc(db, "collections", collectionId));
    if (!snap.exists()) return null;
    return {
      id: snap.id,
      ...(snap.data() as Omit<CollectionBoard, "id">),
    };
  },

  async createCollection(
    userId: string,
    name: string,
    description = "",
    isPublic = false
  ): Promise<CollectionBoard> {
    const firestore = requireFirestore();
    const now = new Date().toISOString();
    const payload: Omit<CollectionBoard, "id"> = {
      userId,
      name: name.trim(),
      description: description.trim(),
      promptIds: [],
      isPublic,
      createdAt: now,
      updatedAt: now,
    };
    const docRef = await addDoc(collection(firestore, "collections"), payload);
    return { id: docRef.id, ...payload };
  },

  async renameCollection(
    collectionId: string,
    name: string,
    description?: string
  ): Promise<void> {
    const firestore = requireFirestore();
    await updateDoc(doc(firestore, "collections", collectionId), {
      name: name.trim(),
      ...(description !== undefined ? { description: description.trim() } : {}),
      updatedAt: new Date().toISOString(),
    });
  },

  async deleteCollection(collectionId: string): Promise<void> {
    const firestore = requireFirestore();
    await deleteDoc(doc(firestore, "collections", collectionId));
  },

  async addPromptToCollection(
    collectionId: string,
    promptId: string,
    coverImage?: string
  ): Promise<void> {
    const firestore = requireFirestore();
    await updateDoc(doc(firestore, "collections", collectionId), {
      promptIds: arrayUnion(promptId),
      ...(coverImage ? { coverImage } : {}),
      updatedAt: new Date().toISOString(),
    });
  },

  async removePromptFromCollection(
    collectionId: string,
    promptId: string
  ): Promise<void> {
    const firestore = requireFirestore();
    await updateDoc(doc(firestore, "collections", collectionId), {
      promptIds: arrayRemove(promptId),
      updatedAt: new Date().toISOString(),
    });
  },
};
