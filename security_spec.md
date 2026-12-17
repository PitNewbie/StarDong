# Security Specification — DonghuaFlix

## 1. Data Invariants
1. User profiles (`/users/{userId}`) contain PII (`email`) and must only be readable and writable by the authenticated owner (`request.auth.uid == userId` with `email_verified == true`). Collection listing on `/users` is strictly forbidden.
2. User subcollections (`bookmarks`, `history`, `reminders`) belong strictly to the parent `{userId}` owner; `userId` in payload must match `request.auth.uid` and cannot be reassigned.
3. Document IDs across all paths must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
4. Timestamps (`createdAt`, `updatedAt`) must equal `request.time` on writes; `createdAt` is immutable on update.
5. `globalChat` and `seriesComments` never store PII (`email`), require verified auth on write, enforce strict string size caps (`<= 500` / `<= 800`), and enforce explicit `room == 'global'` / `visibility == 'public'` predicates on list queries.
6. Unknown/shadow keys are rejected via `keys().hasAll(...)` and `keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update.

## 2. Dirty Dozen Attack Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated read on `/users/u1`
2. Cross-user read on `/users/u2/bookmarks/btth` by `u1`
3. List query on `/users` collection by `u1`
4. Shadow key injection (`isAdmin: true`) on `/users/u1` create
5. Identity spoofing (`authorId: "u2"`) on `/globalChat/m1` by `u1`
6. Unverified email (`email_verified: false`) create on `/globalChat/m2`
7. Client-forged timestamp (`createdAt: 2020-01-01`) on `/users/u1/bookmarks/s1`
8. Oversized ID poisoning (`1500` char ID) on `/users/u1/bookmarks/{longId}`
9. Oversized text (`2000` char message) on `/globalChat/m3`
10. Modifying immutable `createdAt` or `uid` on `/users/u1` update
11. Deleting another user's comment on `/seriesComments/c1`
12. Unscoped list query on `/globalChat` without `room == 'global'`
