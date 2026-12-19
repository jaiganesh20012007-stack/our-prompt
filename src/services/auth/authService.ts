import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  updatePassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
  User,
} from "firebase/auth";
import {
  googleProvider,
  requireFirebaseAuth,
} from "@/services/firebase/config";
import { userRepository } from "@/repositories/userRepository";

export const authService = {
  async signUpWithEmail(
    email: string,
    password: string,
    displayName: string,
    username: string
  ): Promise<User> {
    const auth = requireFirebaseAuth();
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(credential.user, { displayName });
    await userRepository.createOrUpdateUserProfile({
      uid: credential.user.uid,
      email: credential.user.email || email,
      displayName,
      username: username.toLowerCase().replace(/[^a-z0-9_]/g, ""),
      photoURL: credential.user.photoURL || "",
    });
    return credential.user;
  },

  async loginWithEmail(email: string, password: string): Promise<User> {
    const auth = requireFirebaseAuth();
    const credential = await signInWithEmailAndPassword(auth, email, password);
    await userRepository.ensureUserProfile(credential.user);
    return credential.user;
  },

  async loginWithGoogle(): Promise<User> {
    const auth = requireFirebaseAuth();
    if (!googleProvider) {
      throw new Error("Google Auth provider is not initialized.");
    }
    const credential = await signInWithPopup(auth, googleProvider);
    await userRepository.ensureUserProfile(credential.user);
    return credential.user;
  },

  async logout(): Promise<void> {
    const auth = requireFirebaseAuth();
    await signOut(auth);
  },

  async resetPassword(email: string): Promise<void> {
    const auth = requireFirebaseAuth();
    await sendPasswordResetEmail(auth, email);
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    const auth = requireFirebaseAuth();
    const user = auth.currentUser;
    if (!user || !user.email) {
      throw new Error("No authenticated email user found.");
    }
    const credential = EmailAuthProvider.credential(user.email, currentPassword);
    await reauthenticateWithCredential(user, credential);
    await updatePassword(user, newPassword);
  },

  async updateAuthProfile(displayName: string, photoURL?: string): Promise<void> {
    const auth = requireFirebaseAuth();
    if (!auth.currentUser) throw new Error("Not authenticated.");
    await updateProfile(auth.currentUser, {
      displayName,
      ...(photoURL !== undefined ? { photoURL } : {}),
    });
  },
};
