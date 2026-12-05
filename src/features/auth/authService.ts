import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';
import {
  auth,
  db,
  resetPassword,
  signIn,
  signOutUser,
  signUpWithEmail,
} from '../../firebase/config';
import type { RoleType, UserProfile } from '../../shared/types';

export const authService = {
  async login(email: string, password: string) {
    return signIn(email, password);
  },

  async signup(email: string, password: string, displayName: string, role: RoleType) {
    const credential = await signUpWithEmail(email, password, displayName);
    const uid = credential.user.uid;
    const userRef = doc(db, 'users', uid);

    const profileData: Omit<UserProfile, 'createdAt' | 'updatedAt'> = {
      uid,
      email,
      displayName,
      role,
      taughtCourseIds: role === 'teacher' ? [] : undefined,
      taughtSectionIds: role === 'teacher' ? [] : undefined,
      enrolledSectionIds: role === 'student' ? [] : undefined,
    };

    const cleanProfile = Object.fromEntries(
      Object.entries(profileData).filter(([, v]) => v !== undefined)
    );

    await setDoc(userRef, {
      ...cleanProfile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return credential.user;
  },

  async completeRoleSelection(
    uid: string,
    email: string,
    displayName: string,
    role: RoleType
  ) {
    const userRef = doc(db, 'users', uid);
    const existing = await getDoc(userRef);

    if (existing.exists()) {
      const data = existing.data();
      if (data.role) {
        return;
      }
      await updateDoc(userRef, {
        role,
        updatedAt: serverTimestamp(),
      });
      return;
    }

    await setDoc(userRef, {
      uid,
      email,
      displayName: displayName || 'User',
      role,
      ...(role === 'teacher'
        ? { taughtCourseIds: [], taughtSectionIds: [] }
        : { enrolledSectionIds: [] }),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  },

  async updateDisplayName(uid: string, displayName: string) {
    if (auth.currentUser && auth.currentUser.uid === uid) {
      await updateProfile(auth.currentUser, { displayName });
    }
    const userRef = doc(db, 'users', uid);
    await updateDoc(userRef, {
      displayName,
      updatedAt: serverTimestamp(),
    });
  },

  async updatePhotoUrl(uid: string, photoURL: string) {
    if (auth.currentUser && auth.currentUser.uid === uid) {
      await updateProfile(auth.currentUser, { photoURL });
    }
    const userRef = doc(db, 'users', uid);
    await updateDoc(userRef, {
      photoURL,
      updatedAt: serverTimestamp(),
    });
  },

  async sendPasswordReset(email: string) {
    return resetPassword(email);
  },

  async logout() {
    return signOutUser();
  },
};
