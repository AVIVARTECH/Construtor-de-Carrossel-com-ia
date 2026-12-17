export type AuthProviderAction =
  | 'google'
  | 'google_redirect'
  | 'email_signin'
  | 'email_signup'
  | 'password_reset'
  | 'email_verification'
  | 'session_refresh'
  | 'account_delete'
  | 'signout';

export type AuthPersistenceMode = 'local' | 'session' | 'memory' | 'default';

export interface MappedAuthError {
  code: string;
  message: string;
  isSilent: boolean;
  isProviderDisabled: boolean;
  suggestRedirectFallback: boolean;
  isUnauthorizedDomain: boolean;
  isConflictDifferentCredential: boolean;
  isNetworkError: boolean;
  requiresRecentLogin: boolean;
}

export interface AuthValidationResult {
  valid: boolean;
  error?: string;
}

export interface SignUpValidationResult extends AuthValidationResult {
  name: string;
  email: string;
}

export interface SignInValidationResult extends AuthValidationResult {
  email: string;
}

export interface MinimalAuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  emailVerified: boolean;
  getIdToken: (forceRefresh?: boolean) => Promise<string>;
}

const PRACTICAL_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const AUTH_MIN_NAME_LENGTH = 2;
export const AUTH_MAX_NAME_LENGTH = 120;
export const AUTH_MIN_PASSWORD_LENGTH = 6;
export const AUTH_MAX_EMAIL_LENGTH = 254;

export function normalizeDisplayName(raw: string): string {
  return String(raw || '')
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, AUTH_MAX_NAME_LENGTH);
}

export function normalizeEmail(raw: string): string {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .slice(0, AUTH_MAX_EMAIL_LENGTH);
}

export function validateEmailAddress(raw: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const normalized = normalizeEmail(raw);
  if (!normalized || !PRACTICAL_EMAIL_REGEX.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'Informe um endereço de e-mail válido (ex: voce@empresa.com).',
    };
  }
  return { valid: true, normalized };
}

export function validateSignUpInputs(
  rawName: string,
  rawEmail: string,
  rawPassword: string
): SignUpValidationResult {
  const name = normalizeDisplayName(rawName);
  const emailCheck = validateEmailAddress(rawEmail);

  if (name.length < AUTH_MIN_NAME_LENGTH) {
    return {
      valid: false,
      name,
      email: emailCheck.normalized,
      error: `Informe seu nome completo (mínimo ${AUTH_MIN_NAME_LENGTH} caracteres).`,
    };
  }

  if (!emailCheck.valid) {
    return {
      valid: false,
      name,
      email: emailCheck.normalized,
      error: emailCheck.error,
    };
  }

  const password = String(rawPassword || '');
  if (password.length < AUTH_MIN_PASSWORD_LENGTH) {
    return {
      valid: false,
      name,
      email: emailCheck.normalized,
      error: `A senha deve ter no mínimo ${AUTH_MIN_PASSWORD_LENGTH} caracteres.`,
    };
  }

  if (password.trim().length === 0) {
    return {
      valid: false,
      name,
      email: emailCheck.normalized,
      error: 'A senha não pode conter apenas espaços em branco.',
    };
  }

  return {
    valid: true,
    name,
    email: emailCheck.normalized,
  };
}

export function validateSignInInputs(
  rawEmail: string,
  rawPassword: string
): SignInValidationResult {
  const emailCheck = validateEmailAddress(rawEmail);
  const password = String(rawPassword || '');

  if (!emailCheck.normalized && !password) {
    return {
      valid: false,
      email: '',
      error: 'Informe seu e-mail e senha para entrar.',
    };
  }

  if (!emailCheck.valid) {
    return {
      valid: false,
      email: emailCheck.normalized,
      error: emailCheck.error,
    };
  }

  if (!password) {
    return {
      valid: false,
      email: emailCheck.normalized,
      error: 'Informe sua senha para continuar.',
    };
  }

  return {
    valid: true,
    email: emailCheck.normalized,
  };
}

export function extractFirebaseErrorCode(error: unknown): string {
  if (!error || typeof error !== 'object') return '';
  const maybeCode = (error as { code?: unknown }).code;
  return typeof maybeCode === 'string' ? maybeCode.trim() : '';
}

export function mapFirebaseAuthErrorDetailed(
  error: unknown,
  fallback: string,
  context: AuthProviderAction = 'email_signin'
): MappedAuthError {
  const code = extractFirebaseErrorCode(error);
  const base: MappedAuthError = {
    code,
    message: fallback,
    isSilent: false,
    isProviderDisabled: false,
    suggestRedirectFallback: false,
    isUnauthorizedDomain: false,
    isConflictDifferentCredential: false,
    isNetworkError: false,
    requiresRecentLogin: false,
  };

  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return {
        ...base,
        message: '',
        isSilent: true,
      };
    case 'auth/popup-blocked':
      return {
        ...base,
        message:
          'O navegador bloqueou a janela pop-up de login do Google. Permita pop-ups para este site ou use a opção abaixo para entrar por redirecionamento.',
        suggestRedirectFallback: true,
      };
    case 'auth/operation-not-supported-in-this-environment':
      return {
        ...base,
        message:
          'Este ambiente de navegador não suporta login em pop-up. Utilize a opção de redirecionamento do Google ou entre com e-mail e senha.',
        suggestRedirectFallback: true,
      };
    case 'auth/unauthorized-domain':
      return {
        ...base,
        message:
          'Este domínio ainda não está autorizado no Firebase Authentication. Adicione o domínio atual em Firebase Console > Authentication > Settings > Authorized domains.',
        isUnauthorizedDomain: true,
      };
    case 'auth/account-exists-with-different-credential':
      return {
        ...base,
        message:
          'Já existe uma conta cadastrada com este e-mail usando outro método de acesso (por exemplo, e-mail e senha). Por segurança, entre com o método original antes de vincular outro provedor.',
        isConflictDifferentCredential: true,
      };
    case 'auth/credential-already-in-use':
      return {
        ...base,
        message:
          'Esta credencial Google já está associada a outra conta. Utilize a conta original ou escolha outro e-mail.',
        isConflictDifferentCredential: true,
      };
    case 'auth/operation-not-allowed': {
      const isGoogleAction = context === 'google' || context === 'google_redirect';
      return {
        ...base,
        message: isGoogleAction
          ? 'O provedor Google ainda não está habilitado neste projeto Firebase. Ative em Firebase Console > Authentication > Sign-in method > Google.'
          : 'O login por E-mail e Senha ainda não está habilitado no Firebase Console deste projeto. Ative em Authentication > Sign-in method > E-mail/senha ou entre agora usando "Continuar com Google".',
        isProviderDisabled: true,
      };
    }
    case 'auth/email-already-in-use':
      return {
        ...base,
        message:
          'Este endereço de e-mail já está cadastrado. Acesse pela aba "Entrar" ou recupere sua senha.',
      };
    case 'auth/invalid-email':
      return {
        ...base,
        message: 'Endereço de e-mail inválido. Verifique o formato digitado.',
      };
    case 'auth/weak-password':
      return {
        ...base,
        message: 'A senha escolhida é muito fraca. Utilize pelo menos 6 caracteres combinando letras e números.',
      };
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return {
        ...base,
        message:
          'E-mail ou senha incorretos. Verifique seus dados ou utilize a aba "Recuperar" para redefinir sua senha.',
      };
    case 'auth/user-disabled':
      return {
        ...base,
        message:
          'Esta conta foi desativada. Entre em contato com o suporte ou acesse com outra conta.',
      };
    case 'auth/too-many-requests':
      return {
        ...base,
        message:
          'Muitas tentativas seguidas detectadas. Aguarde alguns minutos antes de tentar novamente.',
      };
    case 'auth/network-request-failed':
      return {
        ...base,
        message:
          'Falha de rede ao comunicar com o Firebase. Verifique sua conexão com a internet e tente novamente.',
        isNetworkError: true,
      };
    case 'auth/requires-recent-login':
      return {
        ...base,
        message:
          'Por segurança, encerre a sessão e faça login novamente antes de concluir esta ação sensível.',
        requiresRecentLogin: true,
      };
    case 'auth/user-token-expired':
    case 'auth/invalid-user-token':
      return {
        ...base,
        message: 'Sua sessão expirou. Faça login novamente para continuar.',
      };
    default:
      return base;
  }
}

export interface PersistenceCandidates<TPersistence = unknown> {
  local: TPersistence;
  session: TPersistence;
  memory: TPersistence;
}

/**
 * Configures Firebase Auth persistence with deterministic fallback:
 * browserLocalPersistence -> browserSessionPersistence -> inMemoryPersistence.
 * Always completes before auth-dependent listeners/operations start.
 */
export async function configureAuthPersistenceWithFallback<TAuth, TPersistence>(
  authInstance: TAuth,
  setPersistenceFn: (auth: TAuth, persistence: TPersistence) => Promise<void>,
  candidates: PersistenceCandidates<TPersistence>
): Promise<{ mode: AuthPersistenceMode; fallbackUsed: boolean }> {
  const ordered: Array<{ mode: AuthPersistenceMode; persistence: TPersistence }> = [
    { mode: 'local', persistence: candidates.local },
    { mode: 'session', persistence: candidates.session },
    { mode: 'memory', persistence: candidates.memory },
  ];

  for (let i = 0; i < ordered.length; i += 1) {
    const candidate = ordered[i];
    try {
      await setPersistenceFn(authInstance, candidate.persistence);
      return {
        mode: candidate.mode,
        fallbackUsed: i > 0,
      };
    } catch {
      // Continue to next persistence fallback
    }
  }

  return { mode: 'default', fallbackUsed: true };
}

export interface AuthBootstrapDeps<TAuth, TUser extends MinimalAuthUser, TPersistence> {
  auth: TAuth;
  setPersistence: (auth: TAuth, persistence: TPersistence) => Promise<void>;
  persistenceCandidates: PersistenceCandidates<TPersistence>;
  getRedirectResult: (auth: TAuth) => Promise<{ user: TUser } | null>;
  onIdTokenChanged: (auth: TAuth, callback: (user: TUser | null) => void) => () => void;
  onUserChange: (user: TUser | null) => void;
  onReady: (persistenceMode: AuthPersistenceMode) => void;
  onRedirectError: (mapped: MappedAuthError) => void;
  onRedirectSuccess?: (user: TUser) => void;
}

/**
 * Initializes Firebase Auth safely without race conditions:
 * 1. Configures persistence (with fallback) FIRST.
 * 2. Processes any pending Google redirect return via getRedirectResult.
 * 3. Subscribes to onIdTokenChanged and only signals authReady once the initial auth state resolves.
 */
export function initializeAuthSession<TAuth, TUser extends MinimalAuthUser, TPersistence>(
  deps: AuthBootstrapDeps<TAuth, TUser, TPersistence>
): () => void {
  let disposed = false;
  let unsubscribeAuth: (() => void) | null = null;

  (async () => {
    const persistenceResult = await configureAuthPersistenceWithFallback(
      deps.auth,
      deps.setPersistence,
      deps.persistenceCandidates
    );
    if (disposed) return;

    try {
      const redirectResult = await deps.getRedirectResult(deps.auth);
      if (disposed) return;
      if (redirectResult?.user) {
        deps.onUserChange(redirectResult.user);
        deps.onRedirectSuccess?.(redirectResult.user);
      }
    } catch (error: unknown) {
      if (disposed) return;
      const mapped = mapFirebaseAuthErrorDetailed(
        error,
        'Não foi possível concluir o retorno do login com Google. Tente entrar novamente.',
        'google_redirect'
      );
      if (!mapped.isSilent && mapped.message) {
        deps.onRedirectError(mapped);
      }
    }

    if (disposed) return;

    let readyEmitted = false;
    unsubscribeAuth = deps.onIdTokenChanged(deps.auth, (nextUser) => {
      if (disposed) return;
      deps.onUserChange(nextUser);
      if (!readyEmitted) {
        readyEmitted = true;
        deps.onReady(persistenceResult.mode);
      }
    });
  })();

  return () => {
    disposed = true;
    if (unsubscribeAuth) {
      unsubscribeAuth();
      unsubscribeAuth = null;
    }
  };
}

export interface SignUpFlowResult<TUser extends MinimalAuthUser> {
  user: TUser | null;
  accountCreated: boolean;
  verificationEmailSent: boolean;
  notice: string | null;
  warning: string | null;
  error: MappedAuthError | null;
}

/**
 * Executes Email/Password account registration cleanly while strictly separating:
 * - Input validation failure
 * - Account creation failure (Firebase Auth error)
 * - Account created + verification email sent (true success)
 * - Account created + verification email failed (explicit warning, NEVER false success)
 */
export async function executeSignUpWithEmailFlow<TUser extends MinimalAuthUser>(
  params: { name: string; email: string; password: string },
  deps: {
    createUser: (email: string, password: string) => Promise<{ user: TUser }>;
    updateDisplayName: (user: TUser, displayName: string) => Promise<void>;
    sendVerification: (user: TUser) => Promise<void>;
    reloadUser: (user: TUser) => Promise<void>;
    getCurrentUser: () => TUser | null;
  }
): Promise<SignUpFlowResult<TUser>> {
  const validation = validateSignUpInputs(params.name, params.email, params.password);
  if (!validation.valid) {
    return {
      user: null,
      accountCreated: false,
      verificationEmailSent: false,
      notice: null,
      warning: null,
      error: {
        code: 'validation/invalid-input',
        message: validation.error || 'Verifique os dados informados para o cadastro.',
        isSilent: false,
        isProviderDisabled: false,
        suggestRedirectFallback: false,
        isUnauthorizedDomain: false,
        isConflictDifferentCredential: false,
        isNetworkError: false,
        requiresRecentLogin: false,
      },
    };
  }

  let createdUser: TUser;
  try {
    const credential = await deps.createUser(validation.email, params.password);
    createdUser = credential.user;
  } catch (error: unknown) {
    return {
      user: null,
      accountCreated: false,
      verificationEmailSent: false,
      notice: null,
      warning: null,
      error: mapFirebaseAuthErrorDetailed(
        error,
        'Não foi possível concluir o cadastro agora. Tente novamente.',
        'email_signup'
      ),
    };
  }

  try {
    await deps.updateDisplayName(createdUser, validation.name);
  } catch {
    // Non-fatal: displayName can be refreshed later without invalidating the created account
  }

  let verificationEmailSent = false;
  let verificationFailureReason: string | null = null;
  try {
    await deps.sendVerification(createdUser);
    verificationEmailSent = true;
  } catch (verifyError: unknown) {
    const mappedVerify = mapFirebaseAuthErrorDetailed(
      verifyError,
      'Não foi possível enviar o e-mail de verificação automaticamente.',
      'email_verification'
    );
    verificationFailureReason = mappedVerify.message;
  }

  try {
    await deps.reloadUser(createdUser);
  } catch {
    // Keep createdUser reference if reload is transiently unavailable
  }

  const resolvedUser = deps.getCurrentUser() ?? createdUser;

  if (verificationEmailSent) {
    return {
      user: resolvedUser,
      accountCreated: true,
      verificationEmailSent: true,
      notice:
        'Conta criada com sucesso! Enviamos um link de confirmação para o seu e-mail. Confirme-o e clique em "Renovar Sessão" para liberar a sincronização na nuvem.',
      warning: null,
      error: null,
    };
  }

  return {
    user: resolvedUser,
    accountCreated: true,
    verificationEmailSent: false,
    notice: null,
    warning: `Sua conta foi criada, mas não foi possível enviar o e-mail de verificação agora (${verificationFailureReason || 'erro temporário'}). Clique em "Reenviar E-mail de Verificação" abaixo para tentar novamente.`,
    error: null,
  };
}

export interface SignInFlowResult<TUser extends MinimalAuthUser> {
  user: TUser | null;
  notice: string | null;
  warning: string | null;
  error: MappedAuthError | null;
}

export async function executeSignInWithEmailFlow<TUser extends MinimalAuthUser>(
  params: { email: string; password: string },
  deps: {
    signIn: (email: string, password: string) => Promise<{ user: TUser }>;
  }
): Promise<SignInFlowResult<TUser>> {
  const validation = validateSignInInputs(params.email, params.password);
  if (!validation.valid) {
    return {
      user: null,
      notice: null,
      warning: null,
      error: {
        code: 'validation/invalid-input',
        message: validation.error || 'Informe um e-mail e senha válidos.',
        isSilent: false,
        isProviderDisabled: false,
        suggestRedirectFallback: false,
        isUnauthorizedDomain: false,
        isConflictDifferentCredential: false,
        isNetworkError: false,
        requiresRecentLogin: false,
      },
    };
  }

  try {
    const credential = await deps.signIn(validation.email, params.password);
    const signedUser = credential.user;
    if (!signedUser.emailVerified) {
      return {
        user: signedUser,
        notice: null,
        warning:
          'Login realizado! Seu e-mail ainda aguarda verificação. Confirme o link na sua caixa de entrada e clique em "Renovar Sessão" para ativar o salvamento na nuvem.',
        error: null,
      };
    }
    return {
      user: signedUser,
      notice: 'Sessão iniciada com sucesso.',
      warning: null,
      error: null,
    };
  } catch (error: unknown) {
    return {
      user: null,
      notice: null,
      warning: null,
      error: mapFirebaseAuthErrorDetailed(
        error,
        'Não foi possível entrar com e-mail e senha agora. Tente novamente.',
        'email_signin'
      ),
    };
  }
}

export const NEUTRAL_PASSWORD_RESET_NOTICE =
  'Se este endereço de e-mail estiver cadastrado, você receberá um link de redefinição de senha em instantes. Verifique também sua caixa de spam.';

export interface PasswordResetFlowResult {
  ok: boolean;
  notice: string | null;
  error: MappedAuthError | null;
}

export async function executeSendPasswordResetFlow(
  rawEmail: string,
  deps: {
    sendResetEmail: (email: string) => Promise<void>;
  }
): Promise<PasswordResetFlowResult> {
  const validation = validateEmailAddress(rawEmail);
  if (!validation.valid) {
    return {
      ok: false,
      notice: null,
      error: {
        code: 'validation/invalid-email',
        message: 'Informe um e-mail válido para receber o link de recuperação.',
        isSilent: false,
        isProviderDisabled: false,
        suggestRedirectFallback: false,
        isUnauthorizedDomain: false,
        isConflictDifferentCredential: false,
        isNetworkError: false,
        requiresRecentLogin: false,
      },
    };
  }

  try {
    await deps.sendResetEmail(validation.normalized);
    return {
      ok: true,
      notice: NEUTRAL_PASSWORD_RESET_NOTICE,
      error: null,
    };
  } catch (error: unknown) {
    const code = extractFirebaseErrorCode(error);
    // Avoid disclosing whether an email exists in Firebase Auth when enumeration protection is off
    if (code === 'auth/user-not-found') {
      return {
        ok: true,
        notice: NEUTRAL_PASSWORD_RESET_NOTICE,
        error: null,
      };
    }

    return {
      ok: false,
      notice: null,
      error: mapFirebaseAuthErrorDetailed(
        error,
        'Não foi possível enviar o e-mail de recuperação agora. Tente novamente.',
        'password_reset'
      ),
    };
  }
}

export async function executeGooglePopupSignInFlow<TUser extends MinimalAuthUser>(deps: {
  ensurePersistence: () => Promise<void>;
  signInWithPopup: () => Promise<{ user: TUser }>;
}): Promise<SignInFlowResult<TUser>> {
  try {
    await deps.ensurePersistence();
    const credential = await deps.signInWithPopup();
    return {
      user: credential.user,
      notice: 'Conectado com sua conta Google.',
      warning: null,
      error: null,
    };
  } catch (error: unknown) {
    const mapped = mapFirebaseAuthErrorDetailed(
      error,
      'Não foi possível entrar com sua conta Google agora. Tente novamente.',
      'google'
    );
    return {
      user: null,
      notice: null,
      warning: null,
      error: mapped.isSilent ? null : mapped,
    };
  }
}

export async function executeGoogleRedirectSignInFlow(deps: {
  ensurePersistence: () => Promise<void>;
  signInWithRedirect: () => Promise<void>;
}): Promise<{ initiated: boolean; error: MappedAuthError | null }> {
  try {
    await deps.ensurePersistence();
    await deps.signInWithRedirect();
    return { initiated: true, error: null };
  } catch (error: unknown) {
    const mapped = mapFirebaseAuthErrorDetailed(
      error,
      'Não foi possível iniciar o redirecionamento para o login Google.',
      'google_redirect'
    );
    return {
      initiated: false,
      error: mapped.isSilent ? null : mapped,
    };
  }
}

export interface RefreshSessionFlowResult<TUser extends MinimalAuthUser> {
  ok: boolean;
  user: TUser | null;
  emailVerified: boolean;
  notice: string | null;
  warning: string | null;
  error: MappedAuthError | null;
}

export async function executeRefreshSessionFlow<TUser extends MinimalAuthUser>(deps: {
  getCurrentUser: () => TUser | null;
  reloadUser: (user: TUser) => Promise<void>;
}): Promise<RefreshSessionFlowResult<TUser>> {
  const current = deps.getCurrentUser();
  if (!current) {
    return {
      ok: false,
      user: null,
      emailVerified: false,
      notice: null,
      warning: null,
      error: {
        code: 'auth/no-current-user',
        message: 'Nenhuma sessão ativa encontrada. Faça login novamente.',
        isSilent: false,
        isProviderDisabled: false,
        suggestRedirectFallback: false,
        isUnauthorizedDomain: false,
        isConflictDifferentCredential: false,
        isNetworkError: false,
        requiresRecentLogin: false,
      },
    };
  }

  try {
    await deps.reloadUser(current);
    const refreshed = deps.getCurrentUser() ?? current;
    await refreshed.getIdToken(true);
    if (refreshed.emailVerified) {
      return {
        ok: true,
        user: refreshed,
        emailVerified: true,
        notice: 'Sessão renovada! E-mail verificado e sincronização na nuvem liberada.',
        warning: null,
        error: null,
      };
    }
    return {
      ok: true,
      user: refreshed,
      emailVerified: false,
      notice: null,
      warning:
        'Sessão atualizada, mas o e-mail ainda consta como não verificado. Clique no link recebido na sua caixa de entrada e tente novamente.',
      error: null,
    };
  } catch (error: unknown) {
    return {
      ok: false,
      user: null,
      emailVerified: false,
      notice: null,
      warning: null,
      error: mapFirebaseAuthErrorDetailed(
        error,
        'Não foi possível renovar sua sessão agora. Tente entrar novamente.',
        'session_refresh'
      ),
    };
  }
}

export async function executeResendVerificationFlow<TUser extends MinimalAuthUser>(deps: {
  getCurrentUser: () => TUser | null;
  sendVerification: (user: TUser) => Promise<void>;
}): Promise<{ ok: boolean; notice: string | null; error: MappedAuthError | null }> {
  const current = deps.getCurrentUser();
  if (!current) {
    return {
      ok: false,
      notice: null,
      error: {
        code: 'auth/no-current-user',
        message: 'Faça login na sua conta antes de solicitar o reenvio da verificação.',
        isSilent: false,
        isProviderDisabled: false,
        suggestRedirectFallback: false,
        isUnauthorizedDomain: false,
        isConflictDifferentCredential: false,
        isNetworkError: false,
        requiresRecentLogin: false,
      },
    };
  }

  if (current.emailVerified) {
    return {
      ok: true,
      notice: 'Seu e-mail já está verificado.',
      error: null,
    };
  }

  try {
    await deps.sendVerification(current);
    return {
      ok: true,
      notice:
        'Novo link de verificação enviado! Confirme seu e-mail na caixa de entrada e clique em "Renovar Sessão".',
      error: null,
    };
  } catch (error: unknown) {
    return {
      ok: false,
      notice: null,
      error: mapFirebaseAuthErrorDetailed(
        error,
        'Não foi possível reenviar o e-mail de verificação agora. Aguarde um instante e tente novamente.',
        'email_verification'
      ),
    };
  }
}

export async function executeDeleteAccountFlow<TUser extends MinimalAuthUser>(deps: {
  getCurrentUser: () => TUser | null;
  purgeCloudData: (uid: string) => Promise<unknown>;
  deleteAuthUser: (user: TUser) => Promise<void>;
}): Promise<{ ok: boolean; notice: string | null; error: MappedAuthError | null }> {
  const current = deps.getCurrentUser();
  if (!current) {
    return {
      ok: false,
      notice: null,
      error: {
        code: 'auth/no-current-user',
        message: 'Nenhuma conta autenticada encontrada para exclusão.',
        isSilent: false,
        isProviderDisabled: false,
        suggestRedirectFallback: false,
        isUnauthorizedDomain: false,
        isConflictDifferentCredential: false,
        isNetworkError: false,
        requiresRecentLogin: false,
      },
    };
  }

  try {
    if (current.emailVerified) {
      await deps.purgeCloudData(current.uid);
    }
    await deps.deleteAuthUser(current);
    return {
      ok: true,
      notice: 'Sua conta e os dados sincronizados na nuvem foram removidos permanentemente (LGPD).',
      error: null,
    };
  } catch (error: unknown) {
    return {
      ok: false,
      notice: null,
      error: mapFirebaseAuthErrorDetailed(
        error,
        'Não foi possível excluir sua conta agora. Saia, entre novamente e repita a operação.',
        'account_delete'
      ),
    };
  }
}

export interface AuthOperationGuard {
  isBusy: () => boolean;
  runExclusive: <T>(operation: () => Promise<T>, fallbackWhenBusy: T) => Promise<T>;
}

/**
 * Prevents concurrent authentication requests (e.g. rapid double-clicks or racing Google + Email actions)
 * from creating duplicate popups, conflicting state transitions, or race conditions.
 */
export function createAuthOperationGuard(): AuthOperationGuard {
  let active = false;
  return {
    isBusy: () => active,
    runExclusive: async <T>(operation: () => Promise<T>, fallbackWhenBusy: T): Promise<T> => {
      if (active) {
        return fallbackWhenBusy;
      }
      active = true;
      try {
        return await operation();
      } finally {
        active = false;
      }
    },
  };
}

export interface FirebaseConsoleAuthUrls {
  providersUrl: string;
  authorizedDomainsUrl: string;
}

const VALID_FIREBASE_PROJECT_ID = /^[a-z][a-z0-9-]{4,62}$/;

/**
 * Builds strict, safe Firebase Console deep links for Authentication providers and Authorized domains.
 * Returns null if the projectId is empty, a remix placeholder, or malformed.
 */
export function buildFirebaseConsoleAuthUrls(
  projectId: string | null | undefined
): FirebaseConsoleAuthUrls | null {
  const clean = typeof projectId === 'string' ? projectId.trim() : '';
  if (!clean || clean === 'remixed-project-id' || !VALID_FIREBASE_PROJECT_ID.test(clean)) {
    return null;
  }
  const base = `https://console.firebase.google.com/project/${encodeURIComponent(clean)}/authentication`;
  return {
    providersUrl: `${base}/providers`,
    authorizedDomainsUrl: `${base}/settings`,
  };
}

export interface TokenBearingAuthLike {
  currentUser: { getIdToken: (forceRefresh?: boolean) => Promise<string> } | null;
  authStateReady?: () => Promise<void>;
}

/**
 * Resolves the current Firebase ID Token after awaiting persisted auth state hydration,
 * preventing unauthenticated race conditions immediately after page reloads.
 */
export async function resolveAuthBearerToken(
  authLike: TokenBearingAuthLike,
  forceRefresh = false
): Promise<string | null> {
  try {
    if (typeof authLike.authStateReady === 'function') {
      await authLike.authStateReady();
    }
    const user = authLike.currentUser;
    if (!user) return null;
    return await user.getIdToken(forceRefresh);
  } catch {
    return null;
  }
}


