import {
  collection,
  getDocs,
  doc,
  setDoc,
  orderBy,
  query,
} from "firebase/firestore";
import { db, isFirebaseConfigured } from "@/services/firebase/config";
import { CATEGORIES } from "@/constants/categories";
import { CategoryItem } from "@/types";

export const categoryRepository = {
  async getCategories(): Promise<CategoryItem[]> {
    if (!isFirebaseConfigured || !db) {
      return CATEGORIES;
    }

    try {
      const q = query(collection(db, "categories"), orderBy("name", "asc"));
      const snap = await getDocs(q);
      if (snap.empty) {
        return CATEGORIES;
      }
      const fetched = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<CategoryItem, "id">),
      }));
      // Merge with default order/metadata if needed
      return fetched.length >= CATEGORIES.length ? fetched : CATEGORIES;
    } catch {
      return CATEGORIES;
    }
  },

  async seedCategories(): Promise<void> {
    if (!isFirebaseConfigured || !db) return;
    await Promise.all(
      CATEGORIES.map((cat) =>
        setDoc(doc(db!, "categories", cat.id), cat, { merge: true })
      )
    );
  },
};
