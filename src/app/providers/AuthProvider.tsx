/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { db, signOutUser, subscribeToAuthChanges } from '../../firebase/config';
import type { RoleType, UserProfile } from '../../shared/types';

export interface AuthUser {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: RoleType | null;
}

export interface AuthContextValue {
  user: AuthUser | null;
  profile: UserProfile | null;
  loading: boolean;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfileForUid = useCallback(async (uid: string, fallbackEmail: string, fallbackName: string, fallbackPhoto?: string, claimRole?: RoleType | null) => {
    const userRef = doc(db, 'users', uid);
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data() as UserProfile;
      setProfile({ ...data, uid: snap.id });
      setUser({
        uid,
        email: data.email || fallbackEmail,
        displayName: data.displayName || fallbackName,
        photoURL: data.photoURL || fallbackPhoto,
        role: data.role ?? claimRole ?? null,
      });
    } else {
      setProfile(null);
      setUser({
        uid,
        email: fallbackEmail,
        displayName: fallbackName,
        photoURL: fallbackPhoto,
        role: claimRole ?? null,
      });
    }
  }, []);

  useEffect(() => {
    let profileUnsub: (() => void) | null = null;

    const authUnsub = subscribeToAuthChanges((firebaseUser) => {
      void (async () => {
        if (profileUnsub) {
          profileUnsub();
          profileUnsub = null;
        }

        if (!firebaseUser) {
          setUser(null);
          setProfile(null);
          setLoading(false);
          return;
        }

        setLoading(true);
        let claimRole: RoleType | null = null;
        try {
          const tokenResult = await firebaseUser.getIdTokenResult();
          const roleClaim = tokenResult.claims?.role;
          if (roleClaim === 'teacher' || roleClaim === 'student') {
            claimRole = roleClaim;
          }
        } catch {
          // Ignore token claim fetch failure
        }

        const userRef = doc(db, 'users', firebaseUser.uid);
        profileUnsub = onSnapshot(
          userRef,
          (snap) => {
            if (snap.exists()) {
              const data = snap.data() as UserProfile;
              setProfile({ ...data, uid: snap.id });
              setUser({
                uid: firebaseUser.uid,
                email: data.email || firebaseUser.email || '',
                displayName: data.displayName || firebaseUser.displayName || 'User',
                photoURL: data.photoURL || firebaseUser.photoURL || undefined,
                role: data.role ?? claimRole ?? null,
              });
            } else {
              setProfile(null);
              setUser({
                uid: firebaseUser.uid,
                email: firebaseUser.email || '',
                displayName: firebaseUser.displayName || 'User',
                photoURL: firebaseUser.photoURL || undefined,
                role: claimRole ?? null,
              });
            }
            setLoading(false);
          },
          () => {
            setUser({
              uid: firebaseUser.uid,
              email: firebaseUser.email || '',
              displayName: firebaseUser.displayName || 'User',
              photoURL: firebaseUser.photoURL || undefined,
              role: claimRole ?? null,
            });
            setLoading(false);
          }
        );
      })();
    });

    return () => {
      authUnsub();
      if (profileUnsub) profileUnsub();
    };
  }, []);

  const signOut = async () => {
    await signOutUser();
    setUser(null);
    setProfile(null);
  };

  const refreshUser = useCallback(async () => {
    if (!user) return;
    await loadProfileForUid(user.uid, user.email, user.displayName, user.photoURL, user.role);
  }, [user, loadProfileForUid]);

  return (
    <AuthContext.Provider value={{ user, profile, loading, signOut, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuthContext = () => useAuth();
