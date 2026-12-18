# Firestore Security Specification

## 1. Data Invariants
1. **Strict Ownership Isolation**: Every user profile (`users/{userId}`) and user subcollection (`creations`, `imageHistory`, `watchlist`, `gameStats`, `activity`) is readable and writable exclusively by the authenticated owner (`request.auth.uid == userId`) or a verified admin (`isAdmin()`).
2. **PII Isolation**: `users/{userId}` stores `email`, so `allow list` on `/users` is denied for non-admins and `allow get` is restricted strictly to `isOwner(userId) || isAdmin()`.
3. **Immutable Ownership & Timestamps**: `uid`, `ownerId`, and `createdAt` cannot be modified after creation (`incoming().createdAt == existing().createdAt`). Creation timestamps and update timestamps must equal `request.time`.
4. **No Self-Assigned Privileges**: No `role` or `isAdmin` field exists on `UserProfile`; admin membership lives separately in `/admins/{userId}` and can only be read by the owner or an existing admin, and bootstrapped strictly by verified email `nuriddinlegend0101@gmail.com` with `email_verified == true`.
5. **Bounded Payloads & Path Hardening**: All path variables are validated by `isValidId()` (`^[a-zA-Z0-9_\-]+$`, `<= 128` chars), all strings have strict `.size()` bounds, and all arrays have `.size() <= MAX` limits.

## 2. Dirty Dozen Adversarial Payloads (All Must Return PERMISSION_DENIED)
1. Unauthenticated read on `/users/alice`.
2. Authenticated `bob` reading `/users/alice` (cross-user PII read).
3. Authenticated `bob` running `list` on `/users` collection.
4. Authenticated `alice` creating `/users/alice` with an extra shadow field `isAdmin: true`.
5. Authenticated `alice` creating `/users/alice` with spoofed `uid: "bob"`.
6. Authenticated `alice` updating `/users/alice` to mutate `createdAt` or `uid`.
7. Authenticated `alice` creating `/users/alice` with `createdAt` not equal to `request.time`.
8. Authenticated `bob` creating `/users/alice/creations/c1` with `ownerId: "bob"` (subcollection cross-owner write).
9. Authenticated `alice` creating `/users/alice/creations/c1` with a 5KB `summary` exceeding 2000 chars.
10. Authenticated `alice` creating `/users/alice/imageHistory/img1` with unvalidated giant `svgMarkup` (> 32000 chars).
11. Authenticated user with `email == "nuriddinlegend0101@gmail.com"` and `email_verified == false` attempting admin write (spoof test).
12. Authenticated `alice` writing a 200-char doc ID to `/users/alice/watchlist/<200-char-id>` (path ID poisoning).
