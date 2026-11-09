# Stackforge Security Specification

## 1. Data Invariants
- `users/{userId}`: Only the authenticated user matching `request.auth.uid == userId` can create or modify their own profile.
- `leaderboard/{userId}`: Keyed by user ID to prevent spamming documents. Only the authenticated user matching `request.auth.uid == userId` can create or update their own personal best score.
- `runs/{runId}`: Document can only be created by an authenticated user matching `request.auth.uid == incoming().userId`. Once created, run records are immutable (no updates, no tampering).
- Global: Unauthenticated users have no write access. Public read access to leaderboard and public profile statistics so any player can inspect standings and ranks.

## 2. The "Dirty Dozen" Payloads (Attacks to Block)
1. **Unauthenticated Profile Creation**: Write to `/users/{userId}` with `request.auth == null` -> DENIED.
2. **User Spoofing Profile**: User `uid_A` tries to write to `/users/uid_B` -> DENIED.
3. **Ghost Fields Injection**: User sends `{ "isAdmin": true, "ghostKey": "malicious" }` into `/users/{userId}` -> DENIED (strict keys validation).
4. **Denial of Wallet String Injection**: User sends 500KB string for `displayName` -> DENIED (max size 32 enforced).
5. **Score Hijack**: User `uid_A` tries to overwrite `/leaderboard/uid_B` with fake 0 score -> DENIED.
6. **Negative Score Injection**: User sends `score: -500` -> DENIED (must be positive number).
7. **Negative Floor Height**: User sends `height: -10` -> DENIED.
8. **Tampering with Historic Runs**: User attempts `update` on an existing `/runs/{runId}` -> DENIED (runs are append-only / immutable).
9. **Deleting Competitor's Score**: User `uid_A` attempts to `delete` `/leaderboard/uid_B` -> DENIED.
10. **Path Traversal / Malformed ID Poisoning**: Document ID containing invalid characters or length > 128 -> DENIED.
11. **Spoofed User ID in Run**: User `uid_A` writes run with `userId: "uid_B"` -> DENIED (must match auth.uid).
12. **Blanket Query Scraping**: Unauthorized client queries attempting to access internal admin structures -> DENIED.
