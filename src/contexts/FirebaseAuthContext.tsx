import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  deleteUser,
  getRedirectResult,
  inMemoryPersistence,
  onIdTokenChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { purgeAllUserCloudData } from '../utils/firebaseStudioSync';
import {
  configureAuthPersistenceWithFallback,
  executeDeleteAccountFlow,
  executeGooglePopupSignInFlow,
  executeGoogleRedirectSignInFlow,
  executeRefreshSessionFlow,
  executeResendVerificationFlow,
  executeSendPasswordResetFlow,
  executeSignInWithEmailFlow,
  executeSignUpWithEmailFlow,
  initializeAuthSession,
  type AuthPersistenceMode,
  type MappedAuthError,
} from '../utils/firebaseAuthLogic';

export interface FirebaseAuthContextValue {
  user: User | null;
  authReady: boolean;
  isSigningIn: boolean;
  authError: string | null;
  authErrorMeta: MappedAuthError | null;
  authNotice: string | null;
  authWarning: string | null;
  persistenceMode: AuthPersistenceMode;
  sessionRevision: number;
  signInWithGoogle: () => Promise<User | null>;
  signInWithGoogleRedirect: () => Promise<void>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<User | null>;
  signInWithEmail: (email: string, password: string) => Promise<User | null>;
  sendPasswordReset: (email: string) => Promise<boolean>;
  resendVerificationEmail: () => Promise<boolean>;
  refreshSession: () => Promise<boolean>;
  signOutUser: () => Promise<void>;
  deleteUserAccount: () => Promise<boolean>;
  clearAuthMessages: () => void;
}

const FirebaseAuthContext = createContext<FirebaseAuthContextValue>({
  user: null,
  authReady: false,
  isSigningIn: false,
  authError: null,
  authErrorMeta: null,
  authNotice: null,
  authWarning: null,
  persistenceMode: 'default',
  sessionRevision: 0,
  signInWithGoogle: async () => null,
  signInWithGoogleRedirect: async () => {},
  signUpWithEmail: async () => null,
  signInWithEmail: async () => null,
  sendPasswordReset: async () => false,
  resendVerificationEmail: async () => false,
  refreshSession: async () => false,
  signOutUser: async () => {},
  deleteUserAccount: async () => false,
  clearAuthMessages: () => {},
});

const PERSISTENCE_CANDIDATES = {
  local: browserLocalPersistence,
  session: browserSessionPersistence,
  memory: inMemoryPersistence,
};

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authErrorMeta, setAuthErrorMeta] = useState<MappedAuthError | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [authWarning, setAuthWarning] = useState<string | null>(null);
  const [persistenceMode, setPersistenceMode] = useState<AuthPersistenceMode>('default');
  const [sessionRevision, setSessionRevision] = useState(0);

  // Prevents concurrent auth operations (e.g. rapid double-clicks or racing Google + Email actions)
  const inFlightAuthRef = useRef(false);
  // Guarantees setPersistence completes before any user-triggered sign-in/sign-up operation
  const persistencePromiseRef = useRef<Promise<AuthPersistenceMode> | null>(null);

  const ensurePersistenceReady = useCallback(async (): Promise<void> => {
    if (!persistencePromiseRef.current) {
      persistencePromiseRef.current = configureAuthPersistenceWithFallback(
        auth,
        setPersistence,
        PERSISTENCE_CANDIDATES
      ).then((res) => {
        setPersistenceMode(res.mode);
        return res.mode;
      });
    }
    await persistencePromiseRef.current;
  }, []);

  useEffect(() => {
    const wrappedSetPersistence = async (
      authInstance: typeof auth,
      persistence: typeof browserLocalPersistence
    ) => {
      await setPersistence(authInstance, persistence);
    };

    const persistenceInit = configureAuthPersistenceWithFallback(
      auth,
      wrappedSetPersistence,
      PERSISTENCE_CANDIDATES
    ).then((res) => {
      setPersistenceMode(res.mode);
      return res.mode;
    });
    persistencePromiseRef.current = persistenceInit;

    const dispose = initializeAuthSession({
      auth,
      setPersistence: async () => {
        await persistenceInit;
      },
      persistenceCandidates: PERSISTENCE_CANDIDATES,
      getRedirectResult: (authInstance) => getRedirectResult(authInstance),
      onIdTokenChanged: (authInstance, cb) => onIdTokenChanged(authInstance, cb),
      onUserChange: (nextUser) => {
        setUser(nextUser);
        setSessionRevision((prev) => prev + 1);
      },
      onReady: (mode) => {
        setPersistenceMode((prev) => (prev === 'default' ? mode : prev));
        setAuthReady(true);
      },
      onRedirectSuccess: () => {
        setAuthError(null);
        setAuthErrorMeta(null);
        setAuthWarning(null);
        setAuthNotice('Sessão Google restaurada com sucesso após redirecionamento.');
      },
      onRedirectError: (mapped) => {
        setAuthError(mapped.message || null);
        setAuthErrorMeta(mapped);
        setAuthNotice(null);
      },
    });

    return dispose;
  }, []);

  const clearAuthMessages = useCallback(() => {
    setAuthError(null);
    setAuthErrorMeta(null);
    setAuthNotice(null);
    setAuthWarning(null);
  }, []);

  const applyError = useCallback((mapped: MappedAuthError | null) => {
    if (!mapped || mapped.isSilent || !mapped.message) {
      setAuthError(null);
      setAuthErrorMeta(null);
      return;
    }
    setAuthError(mapped.message);
    setAuthErrorMeta(mapped);
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<User | null> => {
    if (inFlightAuthRef.current) return null;
    inFlightAuthRef.current = true;
    setIsSigningIn(true);
    setAuthError(null);
    setAuthErrorMeta(null);
    setAuthNotice(null);
    setAuthWarning(null);

    try {
      const result = await executeGooglePopupSignInFlow({
        ensurePersistence: ensurePersistenceReady,
        signInWithPopup: () => signInWithPopup(auth, googleProvider),
      });

      if (result.user) {
        setUser(result.user);
        setSessionRevision((prev) => prev + 1);
        setAuthNotice(result.notice);
        return result.user;
      }

      applyError(result.error);
      return null;
    } finally {
      inFlightAuthRef.current = false;
      setIsSigningIn(false);
    }
  }, [applyError, ensurePersistenceReady]);

  const signInWithGoogleRedirect = useCallback(async (): Promise<void> => {
    if (inFlightAuthRef.current) return;
    inFlightAuthRef.current = true;
    setIsSigningIn(true);
    setAuthError(null);
    setAuthErrorMeta(null);
    setAuthNotice(null);
    setAuthWarning(null);

    try {
      const result = await executeGoogleRedirectSignInFlow({
        ensurePersistence: ensurePersistenceReady,
        signInWithRedirect: () => signInWithRedirect(auth, googleProvider),
      });

      if (!result.initiated) {
        applyError(result.error);
      }
    } finally {
      inFlightAuthRef.current = false;
      setIsSigningIn(false);
    }
  }, [applyError, ensurePersistenceReady]);

  const signUpWithEmail = useCallback(
    async (name: string, email: string, password: string): Promise<User | null> => {
      if (inFlightAuthRef.current) return null;
      inFlightAuthRef.current = true;
      setIsSigningIn(true);
      setAuthError(null);
      setAuthErrorMeta(null);
      setAuthNotice(null);
      setAuthWarning(null);

      try {
        await ensurePersistenceReady();
        const result = await executeSignUpWithEmailFlow(
          { name, email, password },
          {
            createUser: (cleanEmail, rawPassword) =>
              createUserWithEmailAndPassword(auth, cleanEmail, rawPassword),
            updateDisplayName: (createdUser, displayName) =>
              updateProfile(createdUser, { displayName }),
            sendVerification: (createdUser) => sendEmailVerification(createdUser),
            reloadUser: (createdUser) => reload(createdUser),
            getCurrentUser: () => auth.currentUser,
          }
        );

        if (result.user) {
          setUser(result.user);
          setSessionRevision((prev) => prev + 1);
          setAuthNotice(result.notice);
          setAuthWarning(result.warning);
          return result.user;
        }

        applyError(result.error);
        return null;
      } finally {
        inFlightAuthRef.current = false;
        setIsSigningIn(false);
      }
    },
    [applyError, ensurePersistenceReady]
  );

  const signInWithEmail = useCallback(
    async (email: string, password: string): Promise<User | null> => {
      if (inFlightAuthRef.current) return null;
      inFlightAuthRef.current = true;
      setIsSigningIn(true);
      setAuthError(null);
      setAuthErrorMeta(null);
      setAuthNotice(null);
      setAuthWarning(null);

      try {
        await ensurePersistenceReady();
        const result = await executeSignInWithEmailFlow(
          { email, password },
          {
            signIn: (cleanEmail, rawPassword) =>
              signInWithEmailAndPassword(auth, cleanEmail, rawPassword),
          }
        );

        if (result.user) {
          setUser(result.user);
          setSessionRevision((prev) => prev + 1);
          setAuthNotice(result.notice);
          setAuthWarning(result.warning);
          return result.user;
        }

        applyError(result.error);
        return null;
      } finally {
        inFlightAuthRef.current = false;
        setIsSigningIn(false);
      }
    },
    [applyError, ensurePersistenceReady]
  );

  const sendPasswordReset = useCallback(
    async (email: string): Promise<boolean> => {
      if (inFlightAuthRef.current) return false;
      inFlightAuthRef.current = true;
      setIsSigningIn(true);
      setAuthError(null);
      setAuthErrorMeta(null);
      setAuthNotice(null);
      setAuthWarning(null);

      try {
        const result = await executeSendPasswordResetFlow(email, {
          sendResetEmail: (cleanEmail) => sendPasswordResetEmail(auth, cleanEmail),
        });
        if (result.ok) {
          setAuthNotice(result.notice);
          return true;
        }
        applyError(result.error);
        return false;
      } finally {
        inFlightAuthRef.current = false;
        setIsSigningIn(false);
      }
    },
    [applyError]
  );

  const resendVerificationEmail = useCallback(async (): Promise<boolean> => {
    if (inFlightAuthRef.current) return false;
    inFlightAuthRef.current = true;
    setIsSigningIn(true);
    setAuthError(null);
    setAuthErrorMeta(null);
    setAuthNotice(null);
    setAuthWarning(null);

    try {
      const result = await executeResendVerificationFlow({
        getCurrentUser: () => auth.currentUser,
        sendVerification: (current) => sendEmailVerification(current),
      });
      if (result.ok) {
        setAuthNotice(result.notice);
        return true;
      }
      applyError(result.error);
      return false;
    } finally {
      inFlightAuthRef.current = false;
      setIsSigningIn(false);
    }
  }, [applyError]);

  const refreshSession = useCallback(async (): Promise<boolean> => {
    if (inFlightAuthRef.current) return false;
    inFlightAuthRef.current = true;
    setIsSigningIn(true);
    setAuthError(null);
    setAuthErrorMeta(null);
    setAuthNotice(null);
    setAuthWarning(null);

    try {
      const result = await executeRefreshSessionFlow({
        getCurrentUser: () => auth.currentUser,
        reloadUser: (current) => reload(current),
      });
      if (result.ok && result.user) {
        setUser(result.user);
        setSessionRevision((prev) => prev + 1);
        setAuthNotice(result.notice);
        setAuthWarning(result.warning);
        return true;
      }
      applyError(result.error);
      return false;
    } finally {
      inFlightAuthRef.current = false;
      setIsSigningIn(false);
    }
  }, [applyError]);

  const signOutUser = useCallback(async () => {
    if (inFlightAuthRef.current) return;
    inFlightAuthRef.current = true;
    setIsSigningIn(true);
    setAuthError(null);
    setAuthErrorMeta(null);
    setAuthNotice(null);
    setAuthWarning(null);

    try {
      await signOut(auth);
      setUser(null);
      setSessionRevision((prev) => prev + 1);
    } catch {
      setAuthError('Não foi possível encerrar a sessão agora.');
    } finally {
      inFlightAuthRef.current = false;
      setIsSigningIn(false);
    }
  }, []);

  const deleteUserAccount = useCallback(async (): Promise<boolean> => {
    if (inFlightAuthRef.current) return false;
    inFlightAuthRef.current = true;
    setIsSigningIn(true);
    setAuthError(null);
    setAuthErrorMeta(null);
    setAuthNotice(null);
    setAuthWarning(null);

    try {
      const result = await executeDeleteAccountFlow({
        getCurrentUser: () => auth.currentUser,
        purgeCloudData: (uid) => purgeAllUserCloudData(uid),
        deleteAuthUser: (current) => deleteUser(current),
      });

      if (result.ok) {
        setUser(null);
        setSessionRevision((prev) => prev + 1);
        setAuthNotice(result.notice);
        return true;
      }
      applyError(result.error);
      return false;
    } finally {
      inFlightAuthRef.current = false;
      setIsSigningIn(false);
    }
  }, [applyError]);

  const value = useMemo<FirebaseAuthContextValue>(
    () => ({
      user,
      authReady,
      isSigningIn,
      authError,
      authErrorMeta,
      authNotice,
      authWarning,
      persistenceMode,
      sessionRevision,
      signInWithGoogle,
      signInWithGoogleRedirect,
      signUpWithEmail,
      signInWithEmail,
      sendPasswordReset,
      resendVerificationEmail,
      refreshSession,
      signOutUser,
      deleteUserAccount,
      clearAuthMessages,
    }),
    [
      user,
      authReady,
      isSigningIn,
      authError,
      authErrorMeta,
      authNotice,
      authWarning,
      persistenceMode,
      sessionRevision,
      signInWithGoogle,
      signInWithGoogleRedirect,
      signUpWithEmail,
      signInWithEmail,
      sendPasswordReset,
      resendVerificationEmail,
      refreshSession,
      signOutUser,
      deleteUserAccount,
      clearAuthMessages,
    ]
  );

  return <FirebaseAuthContext.Provider value={value}>{children}</FirebaseAuthContext.Provider>;
};

export function useFirebaseAuth(): FirebaseAuthContextValue {
  return useContext(FirebaseAuthContext);
}
