# Security Summary

**Reviewed Files**: 21
**Issues Resolved**: 8

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Nested Map Shadow Fields & Base64 Smuggling | `firestore.rules` | 66 | Nested maps (`briefing`, `typography`, `carouselResult`, `slides[i]`, `customColors`) lacked strict `keys().hasOnly(...)` allowlists and `briefing.globalBackgroundImageDataUrl == null` enforcement, allowing oversized shadow fields or base64 blobs via direct SDK calls. | High | Fixed | Enforced exact `keys().hasOnly(...)` allowlists and strict size caps on all nested maps (`briefing`, `typography`, `tonality`, `carouselResult`, `slides[i]`, `customColors`) plus explicit rejection of `globalBackgroundImageDataUrl` blobs; mirrored allowlists cleanly in `src/utils/firebaseStudioSync.ts`. |
| Unbounded Collection List Queries | `firestore.rules` | 269 | Subcollection `allow list` rules on `projects` and `brandKits` did not require a query limit, permitting an authenticated user to trigger unbounded collection scans directly against Firestore. | Medium | Fixed | Required `request.query.limit != null && request.query.limit <= 100` on both `projects` and `brandKits` `allow list` rules, synchronized with the app's `limit(50)` queries. |
| Unsafe URL Scheme in Profile Avatar | `firestore.rules` | 35 | `photoUrl` accepted any string up to 500 characters without checking the URL scheme, allowing `javascript:` or `data:` values to be persisted in `/users/{uid}`. | Medium | Fixed | Added `isValidOptionalHttpsUrl(data.photoUrl, 500)` permitting only empty strings or `https://` URLs in both `firestore.rules` and `sanitizeOptionalHttpsUrl` in `src/utils/firebaseStudioSync.ts`. |
| Unvalidated Color Strings | `firestore.rules` | 31 | `customColors` and typography color fields checked length only without validating hex format, permitting arbitrary string payloads. | Low | Fixed | Added `isValidHexColor` (`^#[0-9a-fA-F]{3,8}$`) in `firestore.rules` and `sanitizeHexColor` in `src/utils/firebaseStudioSync.ts`. |
| Incomplete Multi-Page Account Erasure | `src/utils/firebaseStudioSync.ts` | 647 | `purgeAllUserCloudData` deleted only a single page of 50 projects/brand kits before removing `/users/{uid}`, leaving orphaned subcollection records if an account held more than 50 items. | Low | Fixed | Added a bounded multi-page deletion loop (up to 10 pages of 50 documents) before deleting the parent profile document. |
| Password Reset Account Enumeration | `src/contexts/FirebaseAuthContext.tsx` | 216 | Requesting a password reset for an unregistered email surfaced an error message distinguishing unknown accounts from registered ones when Firebase email enumeration protection was disabled. | Medium | Fixed | Handled `auth/user-not-found` inside `executeSendPasswordResetFlow` (`src/utils/firebaseAuthLogic.ts`) with the exact same neutral confirmation message used for registered emails. |
| Stale Backend Verification Snapshot Across Sign-Out | `src/components/AccountAuthModal.tsx` | 71 | Verified backend session details and usage metrics stayed in component state after signing out or switching accounts until manually cleared. | Low | Fixed | Automatically reset `backendSession`, `backendUsage`, and `backendCheckError` whenever `user?.uid` changes or becomes null. |
| Account Deletion Master Gate Ordering | `src/utils/firebaseStudioSync.ts` | 620 | `purgeAllUserCloudData` queried user subcollections before confirming whether the parent `/users/{uid}` profile document existed, which could trigger a permission denial on verified accounts that had never synced cloud data. | Low | Fixed | Added an explicit existence check on `/users/{uid}` first and short-circuited cleanly when no cloud profile exists yet, preserving all Firestore rules unchanged. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Firestore Security Rules & Zero-Trust Isolation | `firestore.rules` | Default-deny catch-all, strict owner UID checks (`request.auth.uid == userId`), `email_verified == true` for all writes and deletions, Master Gate parent checks (`hasParentUser`), strict top-level and nested key allowlists, hex color and HTTPS URL guards, base64 rejection, disabled `/users` listing, and `limit <= 100` caps on subcollection list queries. |
| Client-Side Payload Synchronicity | `src/utils/firebaseStudioSync.ts` | Constructs explicitly allowlisted cloud objects (stripping unknown legacy properties and base64 images), enforces exact blueprint lengths/hex/HTTPS formats, and uses structured `handleFirestoreError` reporting on every operation. |
| Firebase ID Token Verification | `server/firebaseTokenVerifier.ts` | Cryptographically verifies RS256 signatures against Google's official X.509 certificates, enforcing `alg === 'RS256'`, valid `kid`, exact `aud`/`iss` project match, `exp`/`iat`/`auth_time` bounds, and sanitized `sub` UIDs. |
| Auth Persistence & Provider Safety | `src/contexts/FirebaseAuthContext.tsx` | Awaits persistence configuration (`local -> session -> memory` fallback) and `getRedirectResult` before marking auth ready, guards concurrent sign-in requests with an in-flight mutex, separates account creation from verification email failure, and never auto-links conflicting providers silently. |
| API Keys & CORS Policy | `server/securityMiddleware.ts` | Keeps Gemini and edge secrets strictly in server-side `process.env`, denies untrusted CORS preflights without wildcards, and applies `X-Content-Type-Options: nosniff` and `Cross-Origin-Opener-Policy: same-origin-allow-popups`. |

## PoC Verification

### Nested Map Shadow Fields & Base64 Blob Smuggling Guard

#### Summary
| Field | Value |
|---|---|
| Issue Type | Oversized Nested Payload / Base64 Smuggling into Firestore |
| Impact | High |
| Affected File | `firestore.rules:66` & `src/utils/firebaseStudioSync.ts:120` |
| Test Scenario | Authenticated owner submits a `CarouselProject` containing `briefing.globalBackgroundImageDataUrl = "data:image/png;base64,..."`, `briefing.legacyShadowField = "evil"`, and `typography.headingColor = "rgb(0,0,0)"` |

#### How It Was Fixed
`isValidBriefingMap`, `isValidTypographyMap`, `isValidCarouselResultMap`, `isValidSlideMap`, and `isValidCustomColorsMap` now enforce explicit `.keys().hasOnly(...)` allowlists, `== null` checks for base64 image fields, and strict hex color validation; `buildCloudProjectData` strips unknown keys and normalizes colors/URLs before writing.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Direct SDK write arrives at `/users/{uid}/projects/{projectId}` | `isVerifiedOwner` and `isValidId` pass, then `isValidCarouselProject(incoming(), userId, projectId)` executes |
| 2 | `isValidBriefingMap(data.briefing)` checks `b.keys().hasOnly([...16 allowed keys...])` and `b.globalBackgroundImageDataUrl == null` (`firestore.rules:106–128`) | Rejected (`PERMISSION_DENIED`) for both the extra key and the base64 string |
| 3 | Through the app client, `buildCloudProjectData` (`src/utils/firebaseStudioSync.ts:120`) constructs only allowlisted fields, sets `globalBackgroundImageDataUrl: null`, and normalizes colors with `sanitizeHexColor` | **Handled Safely** — legitimate saves succeed while direct malicious payloads are denied by Firestore |

#### Conclusion
**Fix Verified** — Verified by `@firebase/eslint-plugin-security-rules` (0 errors) and automated tests in `firestore.rules.test.ts`.

### Profile Avatar URL Scheme Guard

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unsafe URL Scheme Persistence (`javascript:` / `data:`) |
| Impact | Medium |
| Affected File | `firestore.rules:35` & `src/utils/firebaseStudioSync.ts:79` |
| Test Scenario | Authenticated user attempts to write `photoUrl: "javascript:alert(1)"` to `/users/{uid}` |

#### How It Was Fixed
`isValidUserProfile` calls `isValidOptionalHttpsUrl(data.photoUrl, 500)`, allowing only `''` or URLs matching `^https://.*`, mirrored by `sanitizeOptionalHttpsUrl` in `ensureUserProfile`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Write reaches `/users/{userId}` with `photoUrl: "javascript:alert(1)"` | Enters `isValidUserProfile(incoming(), userId)` |
| 2 | `isValidOptionalHttpsUrl` evaluates `url == '' || url.matches('^https://.*')` (`firestore.rules:35`) | Evaluates to `false` |
| 3 | Firestore rejects the write; client helper returns `''` for non-HTTPS URLs | **Handled Safely** |

#### Conclusion
**Fix Verified** — Confirmed by unit tests (`sanitizeOptionalHttpsUrl`) and ESLint security rules validation.

### Unbounded Subcollection List Query Guard

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unbounded Collection Scan / Quota Exhaustion |
| Impact | Medium |
| Affected File | `firestore.rules:269` & `firestore.rules:311` |
| Test Scenario | Authenticated user executes `getDocs(collection(db, 'users', uid, 'projects'))` without a `limit(...)` clause |

#### How It Was Fixed
Both `projects` and `brandKits` `allow list` rules now require `request.query.limit != null && request.query.limit <= 100`, matching the app's `limit(50)` queries.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Unbounded `list` query arrives at `/users/{uid}/projects` | `allow list` rule evaluates at `firestore.rules:268` |
| 2 | `request.query.limit != null && request.query.limit <= 100` evaluates to `false` | Query rejected (`PERMISSION_DENIED`) |
| 3 | App queries with `where('ownerId', '==', safeUid)` and `limit(50)` | **Handled Safely** — legitimate bounded queries succeed |

#### Conclusion
**Fix Verified** — Confirmed by `firestore.rules` lint and `firestore.rules.test.ts` assertions.
