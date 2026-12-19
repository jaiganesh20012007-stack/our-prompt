import {
  ref,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
} from "firebase/storage";
import { requireStorage } from "@/services/firebase/config";
import {
  MAX_IMAGE_SIZE_BYTES,
  MAX_IMAGE_SIZE_MB,
  SUPPORTED_IMAGE_TYPES,
} from "@/constants/categories";

export function validateImageFile(file: File): string | null {
  if (!SUPPORTED_IMAGE_TYPES.includes(file.type)) {
    return "Unsupported format. Please upload JPG, JPEG, PNG, or WEBP.";
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return `Image exceeds ${MAX_IMAGE_SIZE_MB}MB limit. Please choose a smaller file.`;
  }
  return null;
}

export const storageService = {
  uploadPromptImage(
    userId: string,
    promptId: string,
    file: File,
    onProgress?: (percent: number) => void
  ): Promise<string> {
    const validationError = validateImageFile(file);
    if (validationError) {
      return Promise.reject(new Error(validationError));
    }

    const storage = requireStorage();
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const storageRef = ref(
      storage,
      `prompts/${userId}/${promptId}/original-image.${ext}`
    );

    return new Promise((resolve, reject) => {
      const uploadTask = uploadBytesResumable(storageRef, file, {
        contentType: file.type,
      });

      uploadTask.on(
        "state_changed",
        (snapshot) => {
          const pct = Math.round(
            (snapshot.bytesTransferred / snapshot.totalBytes) * 100
          );
          onProgress?.(pct);
        },
        (error) => {
          reject(error);
        },
        async () => {
          try {
            const url = await getDownloadURL(uploadTask.snapshot.ref);
            resolve(url);
          } catch (err) {
            reject(err);
          }
        }
      );
    });
  },

  async uploadAvatarImage(userId: string, file: File): Promise<string> {
    const validationError = validateImageFile(file);
    if (validationError) throw new Error(validationError);

    const storage = requireStorage();
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const avatarRef = ref(storage, `avatars/${userId}/avatar.${ext}`);
    const snapshot = await uploadBytesResumable(avatarRef, file, {
      contentType: file.type,
    });
    return getDownloadURL(snapshot.ref);
  },

  async deleteStorageUrl(downloadUrl: string): Promise<void> {
    if (!downloadUrl || !downloadUrl.includes("firebasestorage.googleapis.com")) {
      return;
    }
    try {
      const storage = requireStorage();
      const fileRef = ref(storage, downloadUrl);
      await deleteObject(fileRef);
    } catch {
      // Ignore if already deleted or external asset
    }
  },
};
