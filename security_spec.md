# Security Specification — Carrossel IA Firestore Rules

## 1. Data Invariants
1. **Default-Deny Catch-All**: Every path not explicitly matched is denied (`allow read, write: if false;`).
2. **Master Gate Parent Integrity**: No `projects/{projectId}` or `brandKits/{kitId}` document can be read or written unless the parent `/users/{userId}` document exists and `request.auth.uid == userId`.
3. **Verified Identity**: All writes require `request.auth != null` and `request.auth.token.email_verified == true`.
4. **Zero-Trust Ownership & Immutability**: `ownerId` and `createdAt` must match `request.auth.uid` and `request.time` on `create`, and are strictly immutable on `update`.
5. **Strict Key Allowlists (Anti-Shadow-Write)**: `create` enforces `keys().hasAll(...) && keys().hasOnly(...)`; `update` enforces `isValid[Entity](incoming())` AND `incoming().diff(existing()).affectedKeys().hasOnly(...)`.
6. **Path Variable Hardening & Volumetric Bounds**: Single-doc operations validate IDs with `isValidId()` (`^[a-zA-Z0-9_\-]+$`, max 128 chars). Every string and bounded list (`slides` 2..12, `hashtags` 0..30) enforces strict size caps; heavy base64 images are never persisted to Firestore.
7. **PII Isolation & Query Enforcement**: `/users/{userId}` forbids `list` completely and restricts `get` strictly to `isOwner(userId)`. Subcollection `list` operations strictly verify `isOwner(userId)` AND `resource.data.ownerId == request.auth.uid`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Identity Spoofing on Create**: Creating `/users/alice/projects/proj-1` with `ownerId: "bob"` while authenticated as `alice`.
2. **Cross-Tenant Read/Write**: Reading or writing `/users/bob/projects/proj-1` while authenticated as `alice`.
3. **Unverified Email Write**: Creating or updating a project when `request.auth.token.email_verified == false`.
4. **Shadow/Ghost Field Injection on Create**: Creating a `CarouselProject` with an extra unauthorized key `isAdmin: true` or `planTier: "unlimited"`.
5. **Shadow/Ghost Field Injection on Update**: Updating a `CarouselProject` adding a ghost key `verifiedBadge: true`.
6. **Immutable Owner/CreatedAt Tampering**: Attempting to change `ownerId` or `createdAt` on an existing project or brand kit.
7. **Client-Forged Timestamp**: Supplying a client-generated timestamp instead of `request.time` for `createdAt` or `updatedAt`.
8. **ID Poisoning Attack**: Using an invalid or oversized document ID (`"../../admin"` or 200-character string) on `/users/alice/projects/{projectId}`.
9. **Oversized String / Denial-of-Wallet Payload**: Writing a `name` > 120 chars or `copySummary` > 2500 chars or `designBrief` > 1200 chars.
10. **Unbounded Array Poisoning**: Writing `carouselResult.slides` with 13+ items or 0 items, or `carouselResult.hashtags` with 31+ items or non-string first item.
11. **Orphaned Subcollection Write (Master Gate Bypass)**: Creating `/users/alice/projects/proj-1` before `/users/alice` exists.
12. **PII Directory Enumeration**: Calling `list` on `/users` to scrape user profiles, or `get` on `/users/bob` as `alice`.
