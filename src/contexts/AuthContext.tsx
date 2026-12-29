import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, runTransaction, serverTimestamp, updateDoc } from 'firebase/firestore';
import {
  auth,
  db,
  formatFirestoreError,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testConnection,
} from '../lib/firebase';
import type { UserProfile, UserRole } from '../../shared/types';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  role: UserRole;
  loading: boolean;
  authReady: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isInstructorOrAdmin: boolean;
  signInWithGoogle: () => Promise<UserProfile>;
  signInWithEmail: (email: string, password: string) => Promise<UserProfile>;
  registerWithEmail: (
    fullName: string,
    email: string,
    password: string
  ) => Promise<UserProfile>;
  resetPassword: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateOwnProfile: (updates: Partial<Pick<UserProfile, 'displayName' | 'bio' | 'specialization' | 'notificationsEnabled'>>) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function formatAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: string }).code)
      : '';

  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Google sign-in window was closed before completing authentication.';
    case 'auth/cancelled-popup-request':
      return 'Sign-in request was cancelled. Please try again.';
    case 'auth/popup-blocked':
      return 'Browser blocked the Google sign-in popup. Please allow popups for this site.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please verify your credentials.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Please choose a stronger password with at least 6 characters.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not yet enabled in the Firebase Console. Use Continue with Google or enable Email/Password under Authentication → Sign-in method.';
    case 'auth/unauthorized-domain':
      return 'This domain is not yet authorized in Firebase Authentication settings.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment before trying again.';
    default:
      if (error instanceof Error && error.message) {
        if (
          error.message.includes('FirestoreError') ||
          error.message.includes('permission') ||
          error.message.includes('operationType') ||
          error.message.includes('Missing or insufficient permissions')
        ) {
          return formatFirestoreError(error);
        }
        return error.message;
      }
      return 'Authentication could not be completed. Please try again.';
  }
}

interface ServerRoleResult {
  role: 'super_admin' | 'student';
  verified: boolean;
}

async function fetchServerAuthRole(fbUser: User): Promise<ServerRoleResult> {
  try {
    const idToken = await fbUser.getIdToken();
    const res = await fetch('/api/auth/me', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
    });
    if (!res.ok) {
      return { role: 'student', verified: false };
    }
    const data = (await res.json()) as { isAdmin?: boolean; role?: string };
    const isServerAdmin = data?.isAdmin === true && data?.role === 'super_admin';
    return {
      role: isServerAdmin ? 'super_admin' : 'student',
      verified: true,
    };
  } catch {
    // Fail closed to student when server verification cannot be reached
    return { role: 'student', verified: false };
  }
}

const inFlightProfileSyncs = new Map<string, Promise<UserProfile>>();

function sanitizePhotoUrl(rawUrl: string | null | undefined): string {
  if (!rawUrl) return '';
  const trimmed = rawUrl.trim();
  if (!trimmed.startsWith('https://')) return '';
  return trimmed.slice(0, 512);
}

async function syncUserProfile(fbUser: User, explicitName?: string): Promise<UserProfile> {
  const existingPromise = inFlightProfileSyncs.get(fbUser.uid);
  if (existingPromise) {
    return existingPromise;
  }

  const syncTask = (async (): Promise<UserProfile> => {
    // Ensure fresh ID token & claims (including email_verified) are ready before Firestore write
    try {
      await fbUser.getIdToken();
    } catch {
      // Proceed with existing token if refresh is temporarily unavailable
    }

    const userRef = doc(db, 'users', fbUser.uid);
    const serverRole = await fetchServerAuthRole(fbUser);
    const authoritativeRole: UserRole = serverRole.role;

    try {
      const result = await runTransaction(db, async (tx) => {
        const existingSnap = await tx.get(userRef);

        if (!existingSnap.exists()) {
          const displayName = (
            explicitName ||
            fbUser.displayName ||
            fbUser.email?.split('@')[0] ||
            'OBSIDIAN Learner'
          )
            .trim()
            .slice(0, 120);

          const newProfile: UserProfile = {
            uid: fbUser.uid,
            displayName,
            email: (fbUser.email || 'user@obsidian.local').trim().slice(0, 254),
            photoURL: sanitizePhotoUrl(fbUser.photoURL),
            role: authoritativeRole,
            bio: '',
            specialization: 'Foundations Track',
            suspended: false,
            emailVerified: Boolean(fbUser.emailVerified),
            notificationsEnabled: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          tx.set(userRef, newProfile);
          return newProfile;
        }

        const data = existingSnap.data() as UserProfile;
        const canMutateSchema =
          typeof data.uid === 'string' &&
          data.createdAt !== undefined &&
          typeof data.suspended === 'boolean' &&
          typeof data.role === 'string';

        if (canMutateSchema) {
          // Automatically downgrade stale privileged roles outside the server allowlist
          if (
            serverRole.verified &&
            authoritativeRole === 'student' &&
            data.role !== 'student'
          ) {
            tx.update(userRef, {
              role: 'student',
              emailVerified: Boolean(fbUser.emailVerified),
              updatedAt: serverTimestamp(),
            });
          } else if (
            serverRole.verified &&
            authoritativeRole === 'super_admin' &&
            data.role !== 'super_admin'
          ) {
            // Ensure authorized administrator profile reflects super_admin role
            tx.update(userRef, {
              role: 'super_admin',
              updatedAt: serverTimestamp(),
            });
          } else if (data.emailVerified !== Boolean(fbUser.emailVerified)) {
            tx.update(userRef, {
              emailVerified: Boolean(fbUser.emailVerified),
              updatedAt: serverTimestamp(),
            });
          }
        }

        return {
          ...data,
          uid: fbUser.uid,
          // Strictly enforce server-verified role (fail closed to student)
          role: authoritativeRole,
          emailVerified: Boolean(fbUser.emailVerified),
        };
      });

      return result;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${fbUser.uid}`);
    }
  })().finally(() => {
    inFlightProfileSyncs.delete(fbUser.uid);
  });

  inFlightProfileSyncs.set(fbUser.uid, syncTask);
  return syncTask;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setUser(fbUser);
      if (fbUser) {
        try {
          const synced = await syncUserProfile(fbUser);
          setProfile(synced);
        } catch {
          setProfile({
            uid: fbUser.uid,
            displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'Learner',
            email: fbUser.email || '',
            photoURL: fbUser.photoURL || '',
            role: 'student',
            suspended: false,
            emailVerified: fbUser.emailVerified,
          });
        }
      } else {
        setProfile(null);
      }
      setAuthReady(true);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const signInWithGoogle = useCallback(async () => {
    const credential = await signInWithPopup(auth, googleProvider);
    const synced = await syncUserProfile(credential.user);
    setUser(credential.user);
    setProfile(synced);
    return synced;
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
    const synced = await syncUserProfile(credential.user);
    setUser(credential.user);
    setProfile(synced);
    return synced;
  }, []);

  const registerWithEmail = useCallback(
    async (fullName: string, email: string, password: string) => {
      const credential = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );
      await updateProfile(credential.user, { displayName: fullName.trim() });
      try {
        await sendEmailVerification(credential.user);
      } catch {
        // Verification email best-effort
      }
      const synced = await syncUserProfile(credential.user, fullName.trim());
      setUser(credential.user);
      setProfile(synced);
      return synced;
    },
    []
  );

  const resetPassword = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const resendVerification = useCallback(async () => {
    if (auth.currentUser) {
      await sendEmailVerification(auth.currentUser);
    }
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
    setUser(null);
    setProfile(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    const synced = await syncUserProfile(auth.currentUser);
    setProfile(synced);
  }, []);

  const updateOwnProfile = useCallback(
    async (
      updates: Partial<
        Pick<UserProfile, 'displayName' | 'bio' | 'specialization' | 'notificationsEnabled'>
      >
    ) => {
      if (!auth.currentUser) return;
      const uid = auth.currentUser.uid;
      const cleanUpdates: Record<string, unknown> = {
        updatedAt: serverTimestamp(),
      };
      if (updates.displayName !== undefined) {
        const cleanName = updates.displayName.trim().slice(0, 120);
        if (!cleanName) {
          throw new Error('Display name cannot be empty.');
        }
        cleanUpdates.displayName = cleanName;
      }
      if (updates.bio !== undefined) {
        cleanUpdates.bio = updates.bio.trim().slice(0, 500);
      }
      if (updates.specialization !== undefined) {
        cleanUpdates.specialization = updates.specialization.trim().slice(0, 120);
      }
      if (updates.notificationsEnabled !== undefined) {
        cleanUpdates.notificationsEnabled = Boolean(updates.notificationsEnabled);
      }
      try {
        await updateDoc(doc(db, 'users', uid), cleanUpdates);
        if (typeof cleanUpdates.displayName === 'string') {
          await updateProfile(auth.currentUser, {
            displayName: cleanUpdates.displayName,
          });
        }
        setProfile((prev) => (prev ? { ...prev, ...updates } : prev));
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
      }
    },
    []
  );

  const role: UserRole = profile?.role === 'super_admin' ? 'super_admin' : 'student';
  const isSuperAdmin = role === 'super_admin';
  const isAdmin = role === 'super_admin';
  const isInstructorOrAdmin = role === 'super_admin';

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        role,
        loading,
        authReady,
        isAdmin,
        isSuperAdmin,
        isInstructorOrAdmin,
        signInWithGoogle,
        signInWithEmail,
        registerWithEmail,
        resetPassword,
        resendVerification,
        logout,
        refreshProfile,
        updateOwnProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
