export interface PromptItem {
  id: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
  image: string;
  likes: number;
  copies: number;
  prompt: string;
  userId: string;
  username: string;
  userPhoto: string;
  createdAt: string;
  updatedAt: string;
  isPublic: boolean;
  /** Optional lowercase search keywords for efficient Firestore array-contains-any queries */
  searchKeywords?: string[];
  /** Optional aspect ratio hint for masonry cards */
  aspectRatio?: "portrait" | "square" | "landscape" | "tall";
}

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  promptCount: number;
  accentColor?: string;
}

export interface CollectionBoard {
  id: string;
  userId: string;
  name: string;
  description: string;
  promptIds: string[];
  coverImage?: string;
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  username: string;
  displayName: string;
  bio: string;
  photoURL: string;
  website?: string;
  totalUploads: number;
  totalLikes: number;
  totalSaved: number;
  createdAt: string;
  updatedAt: string;
}

export type ThemePreference = "dark" | "light" | "system";

export type PromptSortBy = "latest" | "popular" | "mostCopied";

export interface PromptFilterOptions {
  category?: string;
  sortBy?: PromptSortBy;
  searchQuery?: string;
  limitCount?: number;
}

export interface UploadPromptPayload {
  title: string;
  description: string;
  prompt: string;
  category: string;
  tags: string[];
  isPublic: boolean;
  imageFile: File;
}

export interface UpdatePromptPayload {
  title?: string;
  description?: string;
  prompt?: string;
  category?: string;
  tags?: string[];
  isPublic?: boolean;
  image?: string;
}
