# OBSIDIAN Security Specification (Phase 0 TDD)

## 1. Core Data Invariants
- A user profile in `/users/{userId}` may only be created with `role == 'student'` and `uid == request.auth.uid`; ordinary users cannot escalate roles or modify `suspended`, `email`, or `createdAt`.
- Role grants in `/admins/{userId}` are writable exclusively by verified Super Administrators (`email_verified == true`).
- Private user data (`users`, `enrollments`, `lessonProgress`, `bookmarks`, `labProgress`, `challengeSubmissions`, `examAttempts`, `examResults`, `notifications`) is readable only by the owning user (`userId == request.auth.uid`) or verified Administrators.
- Examination answer keys and challenge flag hashes live exclusively in server-side verification modules and are never shipped to client bundles or readable Firestore collections.
- Certificates can only be read publicly via single-document `get` by ID (for verification); listing all certificates requires owner or Admin privileges.
- Administrative audit logs are append-only (`update` and `delete` permanently denied).

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. Self-assigning `role: "super_admin"` during student profile creation.
2. Updating own `/users/{uid}` document to change `role: "admin"`.
3. Injecting a ghost field `isVerified: true` into `/enrollments/{id}`.
4. Spoofing `userId: "victim-uid"` when creating `/bookmarks/{id}`.
5. Reading another user's `/users/{victimUid}` document containing email PII.
6. Executing an unscoped `list` query on `/enrollments` without `where('userId', '==', uid)`.
7. Injecting a 2KB malformed document ID (`../../../admin`).
8. Updating `createdAt` on an existing enrollment with a backdated client timestamp.
9. Overwriting `/youtubeChannels/{id}` as a student account.
10. Deleting or modifying an entry in `/auditLogs/{id}` even as an admin.
11. Sending a forged `email_verified: false` token claiming the admin email address.
12. Passing a `1MB` string into `notes` on `/lessonProgress/{id}` (size cap enforced at 4000 chars).
