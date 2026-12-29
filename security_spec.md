# Security Specification — Maida & Mint Bakery Ledger

## 1. Data Invariants
1. **Strict Ownership**: Every document under `/users/{userId}` and `/users/{userId}/entries/{entryId}` belongs exclusively to `userId == request.auth.uid`.
2. **Verified Accounts**: All write operations require `request.auth != null && request.auth.token.email_verified == true`.
3. **Immutable Provenance**: `ownerId` and `createdAt` cannot be modified after creation.
4. **Server Timestamps**: `createdAt` (on create) and `updatedAt` (on create and update) must equal `request.time`.
5. **Bounded Payloads**: All strings, IDs, and rupee amounts are strictly bounded (`amount > 0 && amount <= 10000000`, `title.size() <= 120`, `note.size() <= 300`, `bakeryName.size() <= 80`).
6. **Zero Shadow Fields**: `hasAll` + `hasOnly` on create and `affectedKeys().hasOnly(...)` on update block undeclared fields.

## 2. Adversarial Payloads ("Dirty Dozen")
1. **Unauthenticated read**: `GET /users/alice/entries/e1` with `auth = null` -> `PERMISSION_DENIED`.
2. **Cross-tenant read**: `GET /users/alice/entries/e1` with `auth.uid = 'bob'` -> `PERMISSION_DENIED`.
3. **Cross-tenant list**: `LIST /users/alice/entries` with `auth.uid = 'bob'` -> `PERMISSION_DENIED`.
4. **Identity spoofing on create**: `CREATE /users/bob/entries/e1` with `ownerId: 'alice'` -> `PERMISSION_DENIED`.
5. **Unverified email write**: `CREATE /users/bob/entries/e1` with `email_verified: false` -> `PERMISSION_DENIED`.
6. **Shadow field injection**: `CREATE /users/bob/entries/e1` adding `isAdmin: true` -> `PERMISSION_DENIED`.
7. **Shadow field on update**: `UPDATE /users/bob/entries/e1` touching `ownerId` or `createdAt` -> `PERMISSION_DENIED`.
8. **Negative or zero amount**: `CREATE /users/bob/entries/e1` with `amount: -500` -> `PERMISSION_DENIED`.
9. **Oversized string poisoning**: `CREATE /users/bob/entries/e1` with 2KB `title` -> `PERMISSION_DENIED`.
10. **Invalid category enum**: `CREATE /users/bob/entries/e1` with `category: 'crypto'` -> `PERMISSION_DENIED`.
11. **Malformed date string**: `CREATE /users/bob/entries/e1` with `date: '2026/13/99'` -> `PERMISSION_DENIED`.
12. **Client-forged timestamp**: `CREATE /users/bob/entries/e1` with `createdAt: 2020-01-01T00:00:00Z` -> `PERMISSION_DENIED`.
