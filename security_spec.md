# Security Specification — Carrossel IA Firestore Rules

## 1. Data Invariants
1. **Default-Deny Catch-All**: Every path not explicitly matched is denied (`allow read, write: if false;`).
2. **Master Gate Parent Integrity**: No `projects/{projectId}` or `brandKits/{kitId}` document can be read or written unless the parent `/users/{userId}` document exists and `request.auth.uid == userId`.
3. **Verified Identity**: All writes and deletions require `request.auth != null` and `request.auth.token.email_verified == true`.
4. **Zero-Trust Ownership & Immutability**: `ownerId` and `createdAt` must match `request.auth.uid` and `request.time` on `create`, and are strictly immutable on `update`.
5. **Strict Top-Level & Nested Key Allowlists (Anti-Shadow-Write)**: `create` enforces `keys().hasAll(...) && keys().hasOnly(...)` on both top-level documents AND nested maps (`briefing`, `typography`, `tonality`, `carouselResult`, `slides[i]`, `customColors`); `update` enforces `isValid[Entity](incoming())` AND `incoming().diff(existing()).affectedKeys().hasOnly(...)`.
6. **Path Variable Hardening, Scheme Validation & Volumetric Bounds**: Single-doc operations validate IDs with `isValidId()` (`^[a-zA-Z0-9_\-]+$`, max 128 chars). `photoUrl` only accepts empty string or `https://` URLs; color fields strictly enforce `^#[0-9a-fA-F]{3,8}$`. Every string and bounded list (`slides` 2..12, `hashtags` 0..30) enforces strict size caps; heavy base64 images are explicitly rejected on both `briefing.globalBackgroundImageDataUrl` and `slides[i].customImageDataUrl`.
7. **PII Isolation & Bounded Query Enforcement**: `/users/{userId}` forbids `list` completely and restricts `get` strictly to `isOwner(userId)`. Subcollection `list` operations strictly verify `isOwner(userId)`, `request.query.limit != null && request.query.limit <= 100`, `resource.data.ownerId == request.auth.uid`, and `hasParentUser(userId)`. Subcollection `get` safely handles owner existence checks (`resource == null`) while enforcing `existing().ownerId == request.auth.uid` on existing documents.

## 2. Adversarial Payloads & Safeguards (All Attack Vectors Must Return PERMISSION_DENIED)
1. **Identity Spoofing on Create**: Creating `/users/alice/projects/proj-1` with `ownerId: "bob"` while authenticated as `alice`.
2. **Cross-Tenant Read/Write**: Reading or writing `/users/bob/projects/proj-1` while authenticated as `alice`.
3. **Unverified Email Write**: Creating or updating a project when `request.auth.token.email_verified == false`.
4. **Shadow/Ghost Field Injection on Create**: Creating a `CarouselProject` with an extra unauthorized key `isAdmin: true` or `planTier: "unlimited"`.
5. **Shadow/Ghost Field Injection on Update**: Updating a `CarouselProject` adding a ghost key `verifiedBadge: true`.
6. **Immutable Owner/CreatedAt Tampering**: Attempting to change `ownerId` or `createdAt` on an existing project or brand kit.
7. **Client-Forged Timestamp**: Supplying a client-generated timestamp instead of `request.time` for `createdAt` or `updatedAt`.
8. **ID Poisoning Attack**: Using an invalid or oversized document ID (`"../../admin"` or 200-character string) on `/users/alice/projects/{projectId}`.
9. **Oversized String / Denial-of-Wallet Payload**: Writing a `name` > 120 chars, `copySummary` > 2500 chars, `designBrief` > 1200 chars, `mentorSummary` > 1000 chars, or `voiceIntroScript` > 1000 chars.
10. **Unbounded Array Poisoning**: Writing `carouselResult.slides` with 13+ items or 0 items, or `carouselResult.hashtags` with 31+ items or non-string items.
11. **Orphaned Subcollection Write (Master Gate Bypass)**: Creating `/users/alice/projects/proj-1` before `/users/alice` exists.
12. **PII Directory Enumeration**: Calling `list` on `/users` to scrape user profiles, or `get` on `/users/bob` as `alice`.
13. **Nested Map Shadow-Key Injection**: Stuffing arbitrary unauthorized keys into `briefing`, `typography`, `tonality`, `carouselResult`, `slides[i]`, or `customColors`.
14. **Base64 Image Smuggling**: Persisting a heavy `data:image/...` blob inside `briefing.globalBackgroundImageDataUrl` or `slides[i].customImageDataUrl`.
15. **URL Scheme Injection in Profile Photo**: Writing `photoUrl: "javascript:alert(1)"` or `"data:text/html,..."` into `/users/{uid}`.
16. **CSS/String Injection in Color Fields**: Writing non-hex values into `customColors.*` or `typography.*Color`.
17. **Unbounded Collection Scan**: Executing `list` on `/users/{uid}/projects` or `/users/{uid}/brandKits` without a `limit(<= 100)` clause.
18. **Owner Existence Probe Safety**: Owner `getDoc` on a non-existent document (`resource == null`) succeeds safely without leaking cross-tenant data, while any non-owner probe is denied.
