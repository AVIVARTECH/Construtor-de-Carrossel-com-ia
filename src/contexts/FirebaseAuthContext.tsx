import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  deleteUser,
  onIdTokenChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { purgeAllUserCloudData } from '../utils/firebaseStudioSync';

export interface FirebaseAuthContextValue {
  user: User | null;
  authReady: boolean;
  isSigningIn: boolean;
  authError: string | null;
  authNotice: string | null;
  signInWithGoogle: () => Promise<User | null>;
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
  authNotice: null,
  signInWithGoogle: async () => null,
  signUpWithEmail: async () => null,
  signInWithEmail: async () => null,
  sendPasswordReset: async () => false,
  resendVerificationEmail: async () => false,
  refreshSession: async () => false,
  signOutUser: async () => {},
  deleteUserAccount: async () => false,
  clearAuthMessages: () => {},
});

function mapFirebaseAuthError(error: unknown, fallback: string): string {
  const code = (error as { code?: string })?.code || '';
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return '';
    case 'auth/popup-blocked':
      return 'O navegador bloqueou a janela de login do Google. Permita pop-ups e tente novamente.';
    case 'auth/email-already-in-use':
      return 'Este endereço de e-mail já está cadastrado. Tente entrar ou recuperar sua senha.';
    case 'auth/invalid-email':
      return 'Endereço de e-mail inválido. Verifique o formato digitado.';
    case 'auth/weak-password':
      return 'A senha precisa ter pelo menos 6 caracteres.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'E-mail ou senha incorretos. Verifique seus dados ou use "Recuperar senha".';
    case 'auth/too-many-requests':
      return 'Muitas tentativas seguidas. Aguarde alguns minutos antes de tentar novamente.';
    case 'auth/network-request-failed':
      return 'Falha de conexão com o Firebase. Verifique sua internet e tente novamente.';
    case 'auth/operation-not-allowed':
      return 'O provedor E-mail/Senha ainda não foi ativado neste projeto Firebase. Ative em Firebase Console > Authentication > Sign-in method > E-mail/senha, ou utilize "Entrar com Google".';
    case 'auth/requires-recent-login':
      return 'Por segurança, saia e faça login novamente antes de excluir sua conta permanentemente.';
    default:
      return fallback;
  }
}

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  useEffect(() => {
    void setPersistence(auth, browserLocalPersistence).catch(() => {
      // Fallback gracefully if browser restricts persistent storage (e.g. private iframe)
    });

    const unsubscribe = onIdTokenChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const clearAuthMessages = useCallback(() => {
    setAuthError(null);
    setAuthNotice(null);
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<User | null> => {
    setIsSigningIn(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      return cred.user;
    } catch (error: unknown) {
      const mapped = mapFirebaseAuthError(
        error,
        'Não foi possível entrar com sua conta Google agora. Tente novamente.'
      );
      setAuthError(mapped || null);
      return null;
    } finally {
      setIsSigningIn(false);
    }
  }, []);

  const signUpWithEmail = useCallback(
    async (name: string, email: string, password: string): Promise<User | null> => {
      const cleanName = name.trim();
      const cleanEmail = email.trim();
      if (!cleanName || cleanName.length < 2) {
        setAuthError('Informe seu nome (mínimo 2 caracteres).');
        return null;
      }
      if (!cleanEmail || !cleanEmail.includes('@')) {
        setAuthError('Informe um e-mail válido.');
        return null;
      }
      if (password.length < 6) {
        setAuthError('A senha deve ter no mínimo 6 caracteres.');
        return null;
      }

      setIsSigningIn(true);
      setAuthError(null);
      setAuthNotice(null);
      try {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        await updateProfile(cred.user, { displayName: cleanName.slice(0, 120) });
        await sendEmailVerification(cred.user).catch(() => {
          // Non-fatal if verification email dispatch throttles
        });
        await reload(cred.user).catch(() => {});
        setUser(auth.currentUser);
        setAuthNotice(
          'Conta criada! Enviamos um link de confirmação para o seu e-mail para ativar a sincronização na nuvem.'
        );
        return cred.user;
      } catch (error: unknown) {
        const mapped = mapFirebaseAuthError(
          error,
          'Não foi possível concluir o cadastro agora. Tente novamente.'
        );
        setAuthError(mapped || null);
        return null;
      } finally {
        setIsSigningIn(false);
      }
    },
    []
  );

  const signInWithEmail = useCallback(
    async (email: string, password: string): Promise<User | null> => {
      const cleanEmail = email.trim();
      if (!cleanEmail || !password) {
        setAuthError('Informe seu e-mail e senha para entrar.');
        return null;
      }
      setIsSigningIn(true);
      setAuthError(null);
      setAuthNotice(null);
      try {
        const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
        return cred.user;
      } catch (error: unknown) {
        const mapped = mapFirebaseAuthError(
          error,
          'Não foi possível entrar com e-mail e senha agora. Tente novamente.'
        );
        setAuthError(mapped || null);
        return null;
      } finally {
        setIsSigningIn(false);
      }
    },
    []
  );

  const sendPasswordReset = useCallback(async (email: string): Promise<boolean> => {
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setAuthError('Informe um e-mail válido para receber o link de recuperação.');
      return false;
    }
    setIsSigningIn(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      setAuthNotice(
        'Se este e-mail estiver cadastrado, você receberá instruções de redefinição de senha em instantes.'
      );
      return true;
    } catch (error: unknown) {
      const mapped = mapFirebaseAuthError(
        error,
        'Não foi possível enviar o e-mail de recuperação agora.'
      );
      setAuthError(mapped || null);
      return false;
    } finally {
      setIsSigningIn(false);
    }
  }, []);

  const resendVerificationEmail = useCallback(async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    setIsSigningIn(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      await sendEmailVerification(auth.currentUser);
      setAuthNotice('Novo link de verificação enviado! Confirme seu e-mail e clique em "Atualizar Sessão".');
      return true;
    } catch (error: unknown) {
      const mapped = mapFirebaseAuthError(
        error,
        'Não foi possível reenviar o e-mail de verificação agora.'
      );
      setAuthError(mapped || null);
      return false;
    } finally {
      setIsSigningIn(false);
    }
  }, []);

  const refreshSession = useCallback(async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    setIsSigningIn(true);
    setAuthError(null);
    try {
      await reload(auth.currentUser);
      await auth.currentUser.getIdToken(true);
      setUser(auth.currentUser);
      setAuthNotice('Credencial de sessão renovada com sucesso.');
      return true;
    } catch (error: unknown) {
      const mapped = mapFirebaseAuthError(
        error,
        'Não foi possível renovar sua sessão agora. Tente entrar novamente.'
      );
      setAuthError(mapped || null);
      return false;
    } finally {
      setIsSigningIn(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    setAuthNotice(null);
    try {
      await signOut(auth);
    } catch {
      setAuthError('Não foi possível encerrar a sessão agora.');
    }
  }, []);

  const deleteUserAccount = useCallback(async (): Promise<boolean> => {
    const current = auth.currentUser;
    if (!current) return false;
    setIsSigningIn(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      if (current.emailVerified) {
        await purgeAllUserCloudData(current.uid);
      }
      await deleteUser(current);
      setUser(null);
      setAuthNotice('Sua conta e dados na nuvem foram removidos permanentemente (LGPD).');
      return true;
    } catch (error: unknown) {
      const mapped = mapFirebaseAuthError(
        error,
        'Não foi possível excluir sua conta agora. Tente sair e entrar novamente antes de repetir.'
      );
      setAuthError(mapped || null);
      return false;
    } finally {
      setIsSigningIn(false);
    }
  }, []);

  const value = useMemo<FirebaseAuthContextValue>(
    () => ({
      user,
      authReady,
      isSigningIn,
      authError,
      authNotice,
      signInWithGoogle,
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
      authNotice,
      signInWithGoogle,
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
