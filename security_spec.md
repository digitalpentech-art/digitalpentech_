# Digital Pen Tech — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants

1. **Identity & Privilege Escalation Prevention**: Users may register with roles `customer`, `provider_individual`, or `provider_business`. No client write may ever grant `role: 'admin'`, `isVerified: true`, `isFeatured: true`, or `isFlagship: true`.
2. **PII Isolation**: User records in `/users/{userId}`, verification documents in `/providerVerifications/{id}`, financial records in `/payments/{id}`, and `/payouts/{id}` are strictly restricted to the owning UID and verified administrators.
3. **Provider Ownership**: A service (`/services/{id}`), portfolio item (`/portfolios/{id}`), or availability slot (`/providerAvailability/{id}`) can only be created/edited by the verified owner of the referenced `/providers/{providerId}` document or an administrator.
4. **Verified Review Integrity**: A review in `/reviews/{reviewId}` MUST match `reviewId == projectId`, reference an existing project in `/projects/{projectId}` where `status == 'completed'` and `customerUid == request.auth.uid`.
5. **Terminal State Locking**: Once a project reaches `completed`, `cancelled`, or `refunded`, only an administrator can mutate it.
6. **Participant-Only Messaging**: Messages in `/conversations/{conversationId}/messages/{messageId}` require reading the parent `/conversations/{conversationId}` via `get()` to verify the caller is `customerUid` or `providerUid` (or admin).
7. **Server-Side Temporal Integrity**: All `createdAt` and `updatedAt` fields must match `request.time` on creation/update.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Admin Self-Escalation**: `create /users/attacker1` with `{ role: 'admin', accountStatus: 'active' }` -> `PERMISSION_DENIED`.
2. **Shadow Field Injection on Provider**: `update /providers/p1` with `{ displayName: 'New', isVerified: true }` -> `PERMISSION_DENIED`.
3. **Unverified Email Write**: `create /enquiries/e1` when `request.auth.token.email_verified == false` -> `PERMISSION_DENIED`.
4. **Cross-Tenant Service Edit**: Provider B attempts `update /services/sA` owned by Provider A -> `PERMISSION_DENIED`.
5. **Fake Review on Incomplete Project**: Customer creates `/reviews/proj1` when `/projects/proj1.status == 'in_progress'` -> `PERMISSION_DENIED`.
6. **Spoofed Sender in Chat**: User A creates `/conversations/c1/messages/m1` with `senderUid: 'userB'` -> `PERMISSION_DENIED`.
7. **Unauthorized Chat Eavesdrop**: User C calls `get /conversations/c1/messages/m1` -> `PERMISSION_DENIED`.
8. **Blanket User Scrape**: Signed-in user calls `list /users` -> `PERMISSION_DENIED`.
9. **Path ID Poisoning**: User attempts `create /services/${'a'.repeat(300)}` -> `PERMISSION_DENIED`.
10. **Payload Exhaustion**: User creates `/services/s1` with `detailedDescription` > 4000 chars -> `PERMISSION_DENIED`.
11. **Terminal Project Tampering**: Customer updates `/projects/p_done` (`status: 'completed'`) back to `'refunded'` -> `PERMISSION_DENIED`.
12. **Audit Log Tampering**: User or Admin attempts `delete /auditLogs/log1` -> `PERMISSION_DENIED`.
