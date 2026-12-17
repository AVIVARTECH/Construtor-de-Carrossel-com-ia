import test from 'node:test';
import assert from 'node:assert/strict';
import {
  NEUTRAL_PASSWORD_RESET_NOTICE,
  buildFirebaseConsoleAuthUrls,
  configureAuthPersistenceWithFallback,
  createAuthOperationGuard,
  executeDeleteAccountFlow,
  executeGooglePopupSignInFlow,
  executeGoogleRedirectSignInFlow,
  executeRefreshSessionFlow,
  executeResendVerificationFlow,
  executeSendPasswordResetFlow,
  executeSignInWithEmailFlow,
  executeSignUpWithEmailFlow,
  initializeAuthSession,
  mapFirebaseAuthErrorDetailed,
  normalizeDisplayName,
  normalizeEmail,
  resolveAuthBearerToken,
  validateSignInInputs,
  validateSignUpInputs,
  type MinimalAuthUser,
} from './firebaseAuthLogic';

function makeMockUser(overrides: Partial<MinimalAuthUser> = {}): MinimalAuthUser {
  return {
    uid: 'uid_creator_01',
    email: 'creator@maestros.ai',
    displayName: 'Ana Criadora',
    emailVerified: true,
    getIdToken: async () => 'mock-id-token',
    ...overrides,
  };
}

function makeFirebaseError(code: string, message = code): Error & { code: string } {
  const err = new Error(message) as Error & { code: string };
  err.code = code;
  return err;
}

// ---------- 1. CADASTRO (SIGN-UP) ----------

test('SignUp: valid registration creates user, normalizes whitespace, updates displayName, and sends verification email', async () => {
  const calls: string[] = [];
  const created = makeMockUser({ emailVerified: false, displayName: null });

  const result = await executeSignUpWithEmailFlow(
    { name: '  Maria   Silva  ', email: '  MARIA@Empresa.COM  ', password: 'Password123' },
    {
      createUser: async (email, password) => {
        calls.push(`create:${email}:${password.length}`);
        return { user: created };
      },
      updateDisplayName: async (u, displayName) => {
        calls.push(`profile:${displayName}`);
        u.displayName = displayName;
      },
      sendVerification: async () => {
        calls.push('verify');
      },
      reloadUser: async () => {
        calls.push('reload');
      },
      getCurrentUser: () => created,
    }
  );

  assert.equal(result.accountCreated, true);
  assert.equal(result.verificationEmailSent, true);
  assert.equal(result.error, null);
  assert.equal(result.warning, null);
  assert.ok(result.notice?.includes('Conta criada com sucesso'));
  assert.equal(result.user?.displayName, 'Maria Silva');
  assert.deepEqual(calls, ['create:maria@empresa.com:11', 'profile:Maria Silva', 'verify', 'reload']);
});

test('SignUp: rejects empty name, invalid email, weak password, and whitespace-only password before calling Firebase', async () => {
  let firebaseCalled = false;
  const neverCalled = {
    createUser: async () => {
      firebaseCalled = true;
      return { user: makeMockUser() };
    },
    updateDisplayName: async () => {},
    sendVerification: async () => {},
    reloadUser: async () => {},
    getCurrentUser: () => null,
  };

  const emptyName = await executeSignUpWithEmailFlow(
    { name: '   ', email: 'ok@empresa.com', password: 'password123' },
    neverCalled
  );
  assert.equal(emptyName.accountCreated, false);
  assert.equal(emptyName.error?.code, 'validation/invalid-input');

  const invalidEmail = await executeSignUpWithEmailFlow(
    { name: 'Ana Silva', email: 'email-invalido@dominio', password: 'password123' },
    neverCalled
  );
  assert.equal(invalidEmail.accountCreated, false);
  assert.equal(invalidEmail.error?.code, 'validation/invalid-input');

  const weakPassword = await executeSignUpWithEmailFlow(
    { name: 'Ana Silva', email: 'ok@empresa.com', password: '123' },
    neverCalled
  );
  assert.equal(weakPassword.accountCreated, false);
  assert.equal(weakPassword.error?.code, 'validation/invalid-input');

  const spacesOnlyPassword = await executeSignUpWithEmailFlow(
    { name: 'Ana Silva', email: 'ok@empresa.com', password: '      ' },
    neverCalled
  );
  assert.equal(spacesOnlyPassword.accountCreated, false);
  assert.equal(spacesOnlyPassword.error?.code, 'validation/invalid-input');

  assert.equal(firebaseCalled, false);
});

test('SignUp: maps auth/email-already-in-use and auth/weak-password cleanly without false success', async () => {
  const alreadyInUse = await executeSignUpWithEmailFlow(
    { name: 'Carlos Lima', email: 'carlos@empresa.com', password: 'Password123' },
    {
      createUser: async () => {
        throw makeFirebaseError('auth/email-already-in-use');
      },
      updateDisplayName: async () => {},
      sendVerification: async () => {},
      reloadUser: async () => {},
      getCurrentUser: () => null,
    }
  );
  assert.equal(alreadyInUse.accountCreated, false);
  assert.equal(alreadyInUse.notice, null);
  assert.equal(alreadyInUse.error?.code, 'auth/email-already-in-use');
  assert.ok(alreadyInUse.error?.message.includes('já está cadastrado'));

  const weakFromServer = await executeSignUpWithEmailFlow(
    { name: 'Carlos Lima', email: 'carlos@empresa.com', password: 'Password123' },
    {
      createUser: async () => {
        throw makeFirebaseError('auth/weak-password');
      },
      updateDisplayName: async () => {},
      sendVerification: async () => {},
      reloadUser: async () => {},
      getCurrentUser: () => null,
    }
  );
  assert.equal(weakFromServer.accountCreated, false);
  assert.equal(weakFromServer.error?.code, 'auth/weak-password');
});

test('SignUp: separates account creation success from verification email failure (never shows false success)', async () => {
  const created = makeMockUser({ emailVerified: false });

  const result = await executeSignUpWithEmailFlow(
    { name: 'Joana Costa', email: 'joana@empresa.com', password: 'Password123' },
    {
      createUser: async () => ({ user: created }),
      updateDisplayName: async () => {},
      sendVerification: async () => {
        throw makeFirebaseError('auth/too-many-requests');
      },
      reloadUser: async () => {},
      getCurrentUser: () => created,
    }
  );

  assert.equal(result.accountCreated, true);
  assert.equal(result.verificationEmailSent, false);
  assert.equal(result.notice, null);
  assert.equal(result.error, null);
  assert.ok(result.warning?.includes('não foi possível enviar o e-mail de verificação'));
  assert.ok(result.warning?.includes('Reenviar E-mail de Verificação'));
});

// ---------- 2. LOGIN (SIGN-IN) & PASSWORD RESET ----------

test('SignIn: valid verified login, unverified account warning, wrong password, user not found, operation-not-allowed, and network error', async () => {
  // Valid verified login
  const verifiedUser = makeMockUser({ emailVerified: true });
  const okRes = await executeSignInWithEmailFlow(
    { email: '  Creator@Maestros.AI ', password: 'Password123' },
    { signIn: async () => ({ user: verifiedUser }) }
  );
  assert.equal(okRes.user?.uid, verifiedUser.uid);
  assert.equal(okRes.error, null);
  assert.equal(okRes.warning, null);
  assert.ok(okRes.notice?.includes('sucesso'));

  // Unverified email account login surfaces clear verification warning
  const unverifiedUser = makeMockUser({ emailVerified: false });
  const unverifiedRes = await executeSignInWithEmailFlow(
    { email: 'pending@maestros.ai', password: 'Password123' },
    { signIn: async () => ({ user: unverifiedUser }) }
  );
  assert.equal(unverifiedRes.user?.uid, unverifiedUser.uid);
  assert.equal(unverifiedRes.error, null);
  assert.ok(unverifiedRes.warning?.includes('aguarda verificação'));

  // Wrong password
  const wrongPwd = await executeSignInWithEmailFlow(
    { email: 'user@maestros.ai', password: 'wrong' },
    {
      signIn: async () => {
        throw makeFirebaseError('auth/wrong-password');
      },
    }
  );
  assert.equal(wrongPwd.user, null);
  assert.equal(wrongPwd.error?.code, 'auth/wrong-password');

  // Non-existent user
  const notFound = await executeSignInWithEmailFlow(
    { email: 'ghost@maestros.ai', password: 'Password123' },
    {
      signIn: async () => {
        throw makeFirebaseError('auth/user-not-found');
      },
    }
  );
  assert.equal(notFound.user, null);
  assert.equal(notFound.error?.code, 'auth/user-not-found');
  assert.equal(notFound.error?.message, wrongPwd.error?.message);

  // auth/operation-not-allowed (provider disabled in Firebase Console)
  const opNotAllowed = await executeSignInWithEmailFlow(
    { email: 'user@maestros.ai', password: 'Password123' },
    {
      signIn: async () => {
        throw makeFirebaseError('auth/operation-not-allowed');
      },
    }
  );
  assert.equal(opNotAllowed.user, null);
  assert.equal(opNotAllowed.error?.isProviderDisabled, true);
  assert.ok(opNotAllowed.error?.message.includes('Firebase Console'));

  // Network failure
  const networkFail = await executeSignInWithEmailFlow(
    { email: 'user@maestros.ai', password: 'Password123' },
    {
      signIn: async () => {
        throw makeFirebaseError('auth/network-request-failed');
      },
    }
  );
  assert.equal(networkFail.user, null);
  assert.equal(networkFail.error?.isNetworkError, true);
});

test('PasswordReset: returns neutral confirmation on auth/user-not-found to prevent account enumeration, while surfacing real network errors', async () => {
  const okReset = await executeSendPasswordResetFlow('exists@maestros.ai', {
    sendResetEmail: async () => {},
  });
  assert.equal(okReset.ok, true);
  assert.equal(okReset.notice, NEUTRAL_PASSWORD_RESET_NOTICE);

  const missingReset = await executeSendPasswordResetFlow('unknown@maestros.ai', {
    sendResetEmail: async () => {
      throw makeFirebaseError('auth/user-not-found');
    },
  });
  assert.equal(missingReset.ok, true);
  assert.equal(missingReset.error, null);
  assert.equal(missingReset.notice, NEUTRAL_PASSWORD_RESET_NOTICE);

  const networkReset = await executeSendPasswordResetFlow('exists@maestros.ai', {
    sendResetEmail: async () => {
      throw makeFirebaseError('auth/network-request-failed');
    },
  });
  assert.equal(networkReset.ok, false);
  assert.equal(networkReset.error?.isNetworkError, true);
});

// ---------- 3. GOOGLE AUTH (POPUP, ERRORS, REDIRECT CONTINGENCY) ----------

test('Google Auth: popup success ensures persistence first; handles popup-blocked, popup-closed, unauthorized-domain, and credential conflicts cleanly', async () => {
  const order: string[] = [];
  const googleUser = makeMockUser({ uid: 'google_uid_99', emailVerified: true });

  const success = await executeGooglePopupSignInFlow({
    ensurePersistence: async () => {
      order.push('persistence');
    },
    signInWithPopup: async () => {
      order.push('popup');
      return { user: googleUser };
    },
  });
  assert.equal(success.user?.uid, 'google_uid_99');
  assert.deepEqual(order, ['persistence', 'popup']);

  // Popup blocked -> suggests redirect fallback
  const blocked = await executeGooglePopupSignInFlow({
    ensurePersistence: async () => {},
    signInWithPopup: async () => {
      throw makeFirebaseError('auth/popup-blocked');
    },
  });
  assert.equal(blocked.user, null);
  assert.equal(blocked.error?.suggestRedirectFallback, true);

  // Popup closed by user -> silent reset (no error banner)
  const closed = await executeGooglePopupSignInFlow({
    ensurePersistence: async () => {},
    signInWithPopup: async () => {
      throw makeFirebaseError('auth/popup-closed-by-user');
    },
  });
  assert.equal(closed.user, null);
  assert.equal(closed.error, null);

  // Unauthorized domain
  const unauthDomain = await executeGooglePopupSignInFlow({
    ensurePersistence: async () => {},
    signInWithPopup: async () => {
      throw makeFirebaseError('auth/unauthorized-domain');
    },
  });
  assert.equal(unauthDomain.error?.isUnauthorizedDomain, true);
  assert.ok(unauthDomain.error?.message.includes('Authorized domains'));

  // Account exists with different credential (no silent auto-link)
  const conflict = await executeGooglePopupSignInFlow({
    ensurePersistence: async () => {},
    signInWithPopup: async () => {
      throw makeFirebaseError('auth/account-exists-with-different-credential');
    },
  });
  assert.equal(conflict.error?.isConflictDifferentCredential, true);
  assert.ok(conflict.error?.message.includes('outro método de acesso'));

  // Google provider disabled produces Google-specific message (not email/password message)
  const googleDisabled = mapFirebaseAuthErrorDetailed(
    makeFirebaseError('auth/operation-not-allowed'),
    'fallback',
    'google'
  );
  assert.equal(googleDisabled.isProviderDisabled, true);
  assert.ok(googleDisabled.message.includes('provedor Google'));
});

test('Google Auth: redirect contingency runs persistence first and handles redirect initiation errors', async () => {
  const steps: string[] = [];
  const initiated = await executeGoogleRedirectSignInFlow({
    ensurePersistence: async () => {
      steps.push('persistence');
    },
    signInWithRedirect: async () => {
      steps.push('redirect');
    },
  });
  assert.equal(initiated.initiated, true);
  assert.equal(initiated.error, null);
  assert.deepEqual(steps, ['persistence', 'redirect']);

  const failed = await executeGoogleRedirectSignInFlow({
    ensurePersistence: async () => {},
    signInWithRedirect: async () => {
      throw makeFirebaseError('auth/unauthorized-domain');
    },
  });
  assert.equal(failed.initiated, false);
  assert.equal(failed.error?.isUnauthorizedDomain, true);
});

// ---------- 4. SESSÃO, PERSISTÊNCIA E RECUPERAÇÃO ----------

test('Persistence fallback degrades cleanly from local -> session -> memory -> default', async () => {
  const attempted: string[] = [];
  const res = await configureAuthPersistenceWithFallback(
    { name: 'mockAuth' },
    async (_auth, persistence: string) => {
      attempted.push(persistence);
      if (persistence !== 'memory') {
        throw new Error('Storage restricted in private mode');
      }
    },
    { local: 'local', session: 'session', memory: 'memory' }
  );

  assert.deepEqual(attempted, ['local', 'session', 'memory']);
  assert.equal(res.mode, 'memory');
  assert.equal(res.fallbackUsed, true);
});

test('initializeAuthSession executes setPersistence -> getRedirectResult -> onIdTokenChanged in strict order and recovers redirect session', async () => {
  const timeline: string[] = [];
  const redirectUser = makeMockUser({ uid: 'uid_redirect_recovered' });
  const seenUsers: Array<string | null> = [];
  let readyMode: string | null = null;
  let redirectSuccessUid: string | null = null;

  const dispose = initializeAuthSession({
    auth: {},
    setPersistence: async () => {
      await new Promise((r) => setTimeout(r, 10));
      timeline.push('persistence');
    },
    persistenceCandidates: { local: 'local', session: 'session', memory: 'memory' },
    getRedirectResult: async () => {
      timeline.push('redirectResult');
      return { user: redirectUser };
    },
    onIdTokenChanged: (_auth, cb) => {
      timeline.push('onIdTokenChanged');
      cb(redirectUser);
      return () => {
        timeline.push('unsubscribe');
      };
    },
    onUserChange: (u) => {
      seenUsers.push(u?.uid ?? null);
    },
    onReady: (mode) => {
      readyMode = mode;
      timeline.push('ready');
    },
    onRedirectSuccess: (u) => {
      redirectSuccessUid = u.uid;
    },
    onRedirectError: () => {
      timeline.push('redirectError');
    },
  });

  await new Promise((r) => setTimeout(r, 35));
  dispose();

  assert.deepEqual(timeline, [
    'persistence',
    'redirectResult',
    'onIdTokenChanged',
    'ready',
    'unsubscribe',
  ]);
  assert.equal(readyMode, 'local');
  assert.equal(redirectSuccessUid, 'uid_redirect_recovered');
  assert.ok(seenUsers.includes('uid_redirect_recovered'));
});

test('initializeAuthSession surfaces redirect errors without blocking authReady', async () => {
  let capturedErrorCode = '';
  let isReady = false;

  const dispose = initializeAuthSession({
    auth: {},
    setPersistence: async () => {},
    persistenceCandidates: { local: 'local', session: 'session', memory: 'memory' },
    getRedirectResult: async () => {
      throw makeFirebaseError('auth/unauthorized-domain');
    },
    onIdTokenChanged: (_auth, cb) => {
      cb(null);
      return () => {};
    },
    onUserChange: () => {},
    onReady: () => {
      isReady = true;
    },
    onRedirectError: (mapped) => {
      capturedErrorCode = mapped.code;
    },
  });

  await new Promise((r) => setTimeout(r, 20));
  dispose();

  assert.equal(capturedErrorCode, 'auth/unauthorized-domain');
  assert.equal(isReady, true);
});

test('Session refresh reloads user, forces ID token refresh, handles unverified/verified transitions, unavailable session, and expired tokens', async () => {
  let forcedRefreshCalled = false;
  const userObj = makeMockUser({
    emailVerified: false,
    getIdToken: async (force?: boolean) => {
      forcedRefreshCalled = Boolean(force);
      return 'fresh-token';
    },
  });

  // Transition from unverified -> verified after reload
  const refreshed = await executeRefreshSessionFlow({
    getCurrentUser: () => userObj,
    reloadUser: async (u) => {
      u.emailVerified = true;
    },
  });
  assert.equal(refreshed.ok, true);
  assert.equal(refreshed.emailVerified, true);
  assert.equal(forcedRefreshCalled, true);
  assert.ok(refreshed.notice?.includes('E-mail verificado'));

  // Session unavailable (logged out)
  const noSession = await executeRefreshSessionFlow({
    getCurrentUser: () => null,
    reloadUser: async () => {},
  });
  assert.equal(noSession.ok, false);
  assert.equal(noSession.error?.code, 'auth/no-current-user');

  // Expired user token
  const expired = await executeRefreshSessionFlow({
    getCurrentUser: () => userObj,
    reloadUser: async () => {
      throw makeFirebaseError('auth/user-token-expired');
    },
  });
  assert.equal(expired.ok, false);
  assert.ok(expired.error?.message.includes('sessão expirou'));
});

test('Resend verification email guards unauthenticated and already-verified accounts cleanly', async () => {
  const noUser = await executeResendVerificationFlow({
    getCurrentUser: () => null,
    sendVerification: async () => {},
  });
  assert.equal(noUser.ok, false);

  let sentCount = 0;
  const alreadyVerified = await executeResendVerificationFlow({
    getCurrentUser: () => makeMockUser({ emailVerified: true }),
    sendVerification: async () => {
      sentCount += 1;
    },
  });
  assert.equal(alreadyVerified.ok, true);
  assert.equal(sentCount, 0);

  const pendingResend = await executeResendVerificationFlow({
    getCurrentUser: () => makeMockUser({ emailVerified: false }),
    sendVerification: async () => {
      sentCount += 1;
    },
  });
  assert.equal(pendingResend.ok, true);
  assert.equal(sentCount, 1);
});

// ---------- 5. SEGURANÇA & EXCLUSÃO DE CONTA ----------

test('Account deletion respects authenticated identity, purges Firestore only for verified users, and maps auth/requires-recent-login', async () => {
  // Unauthenticated cannot delete
  const unauth = await executeDeleteAccountFlow({
    getCurrentUser: () => null,
    purgeCloudData: async () => {
      throw new Error('Must not purge when unauthenticated');
    },
    deleteAuthUser: async () => {
      throw new Error('Must not delete when unauthenticated');
    },
  });
  assert.equal(unauth.ok, false);
  assert.equal(unauth.error?.code, 'auth/no-current-user');

  // Verified user purges only their own authenticated UID before deleting Auth account
  const events: string[] = [];
  const verified = makeMockUser({ uid: 'uid_owner_777', emailVerified: true });
  const deletedVerified = await executeDeleteAccountFlow({
    getCurrentUser: () => verified,
    purgeCloudData: async (uid) => {
      events.push(`purge:${uid}`);
    },
    deleteAuthUser: async (u) => {
      events.push(`delete:${u.uid}`);
    },
  });
  assert.equal(deletedVerified.ok, true);
  assert.deepEqual(events, ['purge:uid_owner_777', 'delete:uid_owner_777']);

  // Unverified user skips Firestore purge (blocked by rules) and deletes Auth account cleanly
  const unverifiedEvents: string[] = [];
  const unverified = makeMockUser({ uid: 'uid_unverified_888', emailVerified: false });
  const deletedUnverified = await executeDeleteAccountFlow({
    getCurrentUser: () => unverified,
    purgeCloudData: async (uid) => {
      unverifiedEvents.push(`purge:${uid}`);
    },
    deleteAuthUser: async (u) => {
      unverifiedEvents.push(`delete:${u.uid}`);
    },
  });
  assert.equal(deletedUnverified.ok, true);
  assert.deepEqual(unverifiedEvents, ['delete:uid_unverified_888']);

  // Requires recent login
  const recentRequired = await executeDeleteAccountFlow({
    getCurrentUser: () => verified,
    purgeCloudData: async () => {},
    deleteAuthUser: async () => {
      throw makeFirebaseError('auth/requires-recent-login');
    },
  });
  assert.equal(recentRequired.ok, false);
  assert.equal(recentRequired.error?.requiresRecentLogin, true);
});

test('Input normalizers and validators sanitize edge cases consistently', () => {
  assert.equal(normalizeDisplayName('  João   da   Silva  '), 'João da Silva');
  assert.equal(normalizeEmail('  User.Name@Example.COM '), 'user.name@example.com');
  assert.equal(validateSignUpInputs('AB', 'a@b.co', '123456').valid, true);
  assert.equal(validateSignInInputs('', '').valid, false);
  assert.equal(validateSignInInputs('ok@site.com', '').valid, false);
  assert.equal(validateSignInInputs('ok@site.com', 'secret').valid, true);
});

test('AuthOperationGuard prevents concurrent duplicate sign-in calls and releases cleanly after completion or error', async () => {
  const guard = createAuthOperationGuard();
  let invocationCount = 0;

  let releaseFirst!: () => void;
  const firstPromise = guard.runExclusive(async () => {
    invocationCount += 1;
    await new Promise<void>((resolve) => {
      releaseFirst = resolve;
    });
    return 'first-session';
  }, null);

  assert.equal(guard.isBusy(), true);

  // Overlapping concurrent attempt must be ignored cleanly without invoking a second Firebase call
  const secondResult = await guard.runExclusive(async () => {
    invocationCount += 1;
    return 'duplicate-session';
  }, null);

  assert.equal(secondResult, null);
  assert.equal(invocationCount, 1);

  releaseFirst();
  assert.equal(await firstPromise, 'first-session');
  assert.equal(guard.isBusy(), false);

  // Guard must also unlock cleanly if an auth operation throws unexpectedly
  await assert.rejects(
    guard.runExclusive(async () => {
      throw new Error('transient error');
    }, null)
  );
  assert.equal(guard.isBusy(), false);
});

test('buildFirebaseConsoleAuthUrls validates projectId safely and rejects malformed or placeholder IDs', () => {
  const valid = buildFirebaseConsoleAuthUrls('augmented-imagery-nv0ns');
  assert.deepEqual(valid, {
    providersUrl:
      'https://console.firebase.google.com/project/augmented-imagery-nv0ns/authentication/providers',
    authorizedDomainsUrl:
      'https://console.firebase.google.com/project/augmented-imagery-nv0ns/authentication/settings',
  });

  assert.equal(buildFirebaseConsoleAuthUrls('remixed-project-id'), null);
  assert.equal(buildFirebaseConsoleAuthUrls(''), null);
  assert.equal(buildFirebaseConsoleAuthUrls('bad/../../inject'), null);
  assert.equal(buildFirebaseConsoleAuthUrls('javascript:alert(1)'), null);
});

test('resolveAuthBearerToken awaits authStateReady before reading currentUser ID token', async () => {
  const order: string[] = [];
  const authMock: {
    currentUser: { getIdToken: (forceRefresh?: boolean) => Promise<string> } | null;
    authStateReady: () => Promise<void>;
  } = {
    currentUser: null,
    authStateReady: async () => {
      order.push('authStateReady');
      await new Promise((r) => setTimeout(r, 10));
      authMock.currentUser = {
        getIdToken: async (force?: boolean) => {
          order.push(`getIdToken:${Boolean(force)}`);
          return 'restored-jwt-token';
        },
      };
    },
  };

  const token = await resolveAuthBearerToken(authMock, false);
  assert.equal(token, 'restored-jwt-token');
  assert.deepEqual(order, ['authStateReady', 'getIdToken:false']);

  const emptyToken = await resolveAuthBearerToken({
    currentUser: null,
    authStateReady: async () => {},
  });
  assert.equal(emptyToken, null);
});


