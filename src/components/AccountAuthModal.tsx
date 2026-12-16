import React, { useEffect, useState } from 'react';
import {
  X,
  LogIn,
  LogOut,
  UserPlus,
  KeyRound,
  ShieldCheck,
  RefreshCw,
  Trash2,
  MailCheck,
  AlertTriangle,
  Activity,
} from 'lucide-react';
import { useFirebaseAuth } from '../contexts/FirebaseAuthContext';
import { apiFetch, safeParseResponseJson } from '../utils/apiClient';

interface AccountAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  cloudSyncState: 'idle' | 'syncing' | 'synced' | 'error';
  onSyncNowToCloud?: () => void;
}

interface VerifiedBackendSession {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  role: string;
  permissions: string[];
  expiresAtIso: string;
}

interface BackendUsageSummary {
  windowDateUtc: string;
  totalCalls: number;
  dailyLimit: number;
  remainingCalls: number;
}

export const AccountAuthModal: React.FC<AccountAuthModalProps> = ({
  isOpen,
  onClose,
  cloudSyncState,
  onSyncNowToCloud,
}) => {
  const {
    user,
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
  } = useFirebaseAuth();

  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const [isCheckingBackend, setIsCheckingBackend] = useState(false);
  const [backendSession, setBackendSession] = useState<VerifiedBackendSession | null>(null);
  const [backendUsage, setBackendUsage] = useState<BackendUsageSummary | null>(null);
  const [backendCheckError, setBackendCheckError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) {
      setShowDeleteConfirm(false);
      setDeleteConfirmText('');
      setBackendCheckError(null);
    }
  }, [isOpen]);

  const handleVerifyBackendSession = async () => {
    setIsCheckingBackend(true);
    setBackendCheckError(null);
    try {
      const [meRes, usageRes] = await Promise.all([
        apiFetch('/api/auth/me'),
        apiFetch('/api/usage/me'),
      ]);
      const meJson = await safeParseResponseJson<{
        authenticated?: boolean;
        user?: VerifiedBackendSession;
        error?: string;
      }>(meRes);
      const usageJson = await safeParseResponseJson<{
        usage?: BackendUsageSummary;
      }>(usageRes);

      if (!meRes.ok || !meJson?.user) {
        setBackendSession(null);
        setBackendCheckError(meJson?.error || 'Não foi possível validar o token no servidor.');
      } else {
        setBackendSession(meJson.user);
        setBackendUsage(usageJson?.usage ?? null);
      }
    } catch {
      setBackendCheckError('Erro de comunicação ao verificar sessão no servidor.');
    } finally {
      setIsCheckingBackend(false);
    }
  };

  if (!isOpen) return null;

  const handleEmailFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (mode === 'login') {
        const signed = await signInWithEmail(email, password);
        if (signed) {
          setPassword('');
        }
      } else if (mode === 'register') {
        const created = await signUpWithEmail(name, email, password);
        if (created) {
          setPassword('');
        }
      } else {
        await sendPasswordReset(email);
      }
    } catch {
      // Handled inside FirebaseAuthContext state
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Conta, Autenticação e Privacidade"
      data-testid="account-auth-modal"
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-4"
    >
      <button
        type="button"
        aria-label="Fechar janela de conta"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm cursor-pointer"
      />

      <div className="relative z-10 w-full md:max-w-lg max-h-[90vh] bg-slate-950 border border-slate-800 rounded-t-2xl md:rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-slate-800 bg-slate-900/90">
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-semibold text-slate-100">
              {user ? 'Minha Conta & Segurança' : 'Entrar ou Criar Conta'}
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5 truncate">
              Firebase Authentication · Sincronização segura e isolamento por usuário
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg bg-slate-800 text-slate-300 hover:text-slate-100 hover:bg-slate-700 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {authError && (
            <div
              role="alert"
              className="text-xs text-rose-200 bg-rose-950/50 border border-rose-500/40 rounded-xl px-3.5 py-2.5 leading-relaxed"
            >
              {authError}
            </div>
          )}

          {authNotice && (
            <div
              role="status"
              className="text-xs text-emerald-200 bg-emerald-950/40 border border-emerald-500/40 rounded-xl px-3.5 py-2.5 leading-relaxed"
            >
              {authNotice}
            </div>
          )}

          {!user ? (
            <div className="space-y-4">
              {/* Primary Google Auth CTA */}
              <button
                type="button"
                disabled={isSigningIn}
                onClick={async () => {
                  clearAuthMessages();
                  await signInWithGoogle();
                }}
                data-testid="auth-modal-google-btn"
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 disabled:opacity-60 transition-colors cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>{isSigningIn ? 'Conectando...' : 'Continuar com Google'}</span>
              </button>

              <div className="flex items-center gap-3 text-[11px] text-slate-500">
                <span className="h-px flex-1 bg-slate-800" />
                <span>ou utilize e-mail e senha</span>
                <span className="h-px flex-1 bg-slate-800" />
              </div>

              {/* Auth Mode Tabs */}
              <div
                role="tablist"
                className="grid grid-cols-3 gap-1 p-1 bg-slate-900 border border-slate-800 rounded-lg"
              >
                {(
                  [
                    { id: 'login', label: 'Entrar' },
                    { id: 'register', label: 'Criar Conta' },
                    { id: 'reset', label: 'Recuperar' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={mode === tab.id}
                    onClick={() => {
                      clearAuthMessages();
                      setMode(tab.id);
                    }}
                    className={`min-h-[36px] px-2 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      mode === tab.id
                        ? 'bg-slate-800 text-amber-300 font-semibold'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Email / Password Form */}
              <form onSubmit={handleEmailFormSubmit} className="space-y-3">
                {mode === 'register' && (
                  <div className="space-y-1">
                    <label
                      htmlFor="auth-name"
                      className="block text-xs font-medium text-slate-300"
                    >
                      Nome completo
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      required
                      maxLength={120}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Seu nome ou nome do estúdio"
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2.5 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                )}

                <div className="space-y-1">
                  <label
                    htmlFor="auth-email"
                    className="block text-xs font-medium text-slate-300"
                  >
                    E-mail
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="voce@empresa.com"
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2.5 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>

                {mode !== 'reset' && (
                  <div className="space-y-1">
                    <label
                      htmlFor="auth-password"
                      className="block text-xs font-medium text-slate-300"
                    >
                      Senha
                    </label>
                    <input
                      id="auth-password"
                      type="password"
                      required
                      minLength={6}
                      autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mínimo 6 caracteres"
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2.5 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSigningIn}
                  data-testid="auth-modal-submit-btn"
                  className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-slate-800 text-slate-100 border border-slate-700 hover:bg-slate-700 disabled:opacity-60 cursor-pointer"
                >
                  {mode === 'register' ? (
                    <UserPlus className="w-4 h-4 text-amber-400" />
                  ) : mode === 'reset' ? (
                    <KeyRound className="w-4 h-4 text-amber-400" />
                  ) : (
                    <LogIn className="w-4 h-4 text-amber-400" />
                  )}
                  <span>
                    {isSigningIn
                      ? 'Processando...'
                      : mode === 'register'
                      ? 'Criar Conta com E-mail'
                      : mode === 'reset'
                      ? 'Enviar Link de Recuperação'
                      : 'Entrar com E-mail'}
                  </span>
                </button>
              </form>

              <p className="text-[11px] text-slate-500 leading-relaxed">
                Transparência LGPD: armazenamos apenas UID, nome de exibição, foto de perfil (opcional) e os carrosséis/kits que você sincronizar. Você pode exportar ou excluir seus dados a qualquer momento.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Authenticated User Profile Card */}
              <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-3">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'Avatar do usuário'}
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 rounded-full border border-slate-700 object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 font-semibold text-sm flex items-center justify-center shrink-0">
                      {(user.displayName || user.email || 'M').slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-slate-100 truncate">
                      {user.displayName || 'Criador do Estúdio'}
                    </div>
                    <div className="text-xs text-slate-400 truncate">{user.email}</div>
                    <div className="text-[11px] font-mono text-slate-500 truncate mt-0.5">
                      UID: {user.uid}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800 text-[11px]">
                  <div>
                    <span className="text-slate-500 block">Status da conta</span>
                    <span className={user.emailVerified ? 'text-emerald-400 font-medium' : 'text-amber-300 font-medium'}>
                      {user.emailVerified ? 'E-mail verificado' : 'Verificação pendente'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Sincronização Firestore</span>
                    <span className="text-slate-200 font-medium">
                      {cloudSyncState === 'syncing'
                        ? 'Sincronizando...'
                        : cloudSyncState === 'synced'
                        ? 'Ativa e atualizada'
                        : cloudSyncState === 'error'
                        ? 'Erro parcial (local salvo)'
                        : 'Aguardando verificação'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Conta criada em</span>
                    <span className="text-slate-300">
                      {user.metadata.creationTime
                        ? new Date(user.metadata.creationTime).toLocaleDateString('pt-BR')
                        : '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Último acesso</span>
                    <span className="text-slate-300">
                      {user.metadata.lastSignInTime
                        ? new Date(user.metadata.lastSignInTime).toLocaleString('pt-BR', {
                            day: '2-digit',
                            month: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : '—'}
                    </span>
                  </div>
                </div>

                {!user.emailVerified && (
                  <div className="bg-amber-950/30 border border-amber-500/35 rounded-lg p-3 space-y-2">
                    <p className="text-[11px] text-amber-200 leading-relaxed">
                      Para proteger seus projetos no Firestore, confirme o link enviado ao seu e-mail e depois clique em &ldquo;Renovar Sessão&rdquo;.
                    </p>
                    <button
                      type="button"
                      disabled={isSigningIn}
                      onClick={() => void resendVerificationEmail()}
                      className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer"
                    >
                      <MailCheck className="w-3.5 h-3.5" />
                      <span>Reenviar E-mail de Verificação</span>
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    disabled={isSigningIn}
                    onClick={() => void refreshSession()}
                    className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 text-slate-200 border border-slate-700 hover:bg-slate-700 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isSigningIn ? 'animate-spin' : ''}`} />
                    <span>Renovar Sessão</span>
                  </button>

                  {onSyncNowToCloud && user.emailVerified && (
                    <button
                      type="button"
                      disabled={cloudSyncState === 'syncing'}
                      onClick={onSyncNowToCloud}
                      className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 text-emerald-300 border border-emerald-500/40 hover:bg-slate-700 cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Sincronizar Nuvem</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={async () => {
                      await signOutUser();
                      onClose();
                    }}
                    data-testid="auth-modal-signout-btn"
                    className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700 cursor-pointer ml-auto"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sair</span>
                  </button>
                </div>
              </div>

              {/* Backend Identity & Usage Audit Check */}
              <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                    <Activity className="w-4 h-4 text-amber-400" />
                    <span>Validação no Backend &amp; Consumo de IA</span>
                  </div>
                  <button
                    type="button"
                    disabled={isCheckingBackend}
                    onClick={() => void handleVerifyBackendSession()}
                    data-testid="btn-verify-backend-session"
                    className="min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-800 text-amber-300 border border-slate-700 hover:bg-slate-700 cursor-pointer"
                  >
                    {isCheckingBackend ? 'Verificando...' : 'Verificar Agora'}
                  </button>
                </div>

                {backendCheckError && (
                  <p className="text-[11px] text-rose-300">{backendCheckError}</p>
                )}

                {backendSession && (
                  <div className="text-[11px] text-slate-300 bg-slate-950 border border-slate-800 rounded-lg p-3 space-y-1 font-mono">
                    <div>Token verificado pelo servidor: SIM ({backendSession.role})</div>
                    <div>Permissões: {backendSession.permissions.join(', ')}</div>
                    {backendUsage && (
                      <div>
                        Consumo IA hoje ({backendUsage.windowDateUtc}): {backendUsage.totalCalls} /{' '}
                        {backendUsage.dailyLimit} chamadas
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* LGPD Account Deletion */}
              <div className="bg-rose-950/20 border border-rose-500/30 rounded-xl p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-rose-300">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>Privacidade &amp; Exclusão de Conta (LGPD)</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Você tem direito à exclusão definitiva da sua conta e de todos os projetos e Kits de Marca sincronizados no Firestore.
                </p>

                {!showDeleteConfirm ? (
                  <button
                    type="button"
                    onClick={() => setShowDeleteConfirm(true)}
                    className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-500/15 text-rose-300 border border-rose-500/40 hover:bg-rose-500/25 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Excluir Conta e Dados na Nuvem</span>
                  </button>
                ) : (
                  <div className="space-y-2 pt-1">
                    <p className="text-[11px] text-rose-200">
                      Digite <strong>EXCLUIR</strong> para confirmar a remoção permanente:
                    </p>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={deleteConfirmText}
                        onChange={(e) => setDeleteConfirmText(e.target.value)}
                        placeholder="EXCLUIR"
                        className="flex-1 bg-slate-950 border border-rose-500/40 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={deleteConfirmText.trim().toUpperCase() !== 'EXCLUIR' || isSigningIn}
                        onClick={async () => {
                          const ok = await deleteUserAccount();
                          if (ok) {
                            setShowDeleteConfirm(false);
                            setDeleteConfirmText('');
                          }
                        }}
                        className="min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-500 text-white hover:bg-rose-400 disabled:opacity-50 cursor-pointer"
                      >
                        Confirmar Exclusão
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
