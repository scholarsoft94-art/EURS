# Meridian Security Specification

## 1. Data Invariants

1. Public job postings (`/jobs/{jobId}`) never contain personal PII such as applicant emails or phone numbers.
2. Only verified authenticated users (`request.auth.token.email_verified == true`) may create, edit, or delete job postings, and strictly where `ownerId == request.auth.uid`.
3. Job board `list` queries on `/jobs` only expose documents with `status == 'open'` (or listings owned by the signed-in caller), blocking unauthenticated scraping of closed drafts.
4. Candidate profiles (`/users/{userId}`), saved roles (`/users/{userId}/savedJobs/{jobId}`), and applications (`/users/{userId}/applications/{applicationId}`) are strictly private to `userId == request.auth.uid`.
5. `ownerId` and `createdAt` are immutable on every collection. All timestamps must equal `request.time`.
6. Once an application transitions to `status == 'Withdrawn'`, its `status` is locked and cannot be reverted to an active or `Offer` stage.
7. Document IDs match `^[a-zA-Z0-9_\-]+$` and are bounded to 128 characters.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Identity Spoofing on Job Create**: Signed-in user `alice` creates `/jobs/job-1` with `{ "ownerId": "bob", ... }`. Expected: `PERMISSION_DENIED`.
2. **Shadow Field Injection on Job Create**: Signed-in user creates `/jobs/job-2` with extra key `"isVerified": true`. Expected: `PERMISSION_DENIED`.
3. **Unverified Email Write**: Signed-in user with `email_verified: false` creates `/jobs/job-3`. Expected: `PERMISSION_DENIED`.
4. **Negative or Inverted Salary Range**: Creating `/jobs/job-4` with `salaryMin: 200000, salaryMax: 100000`. Expected: `PERMISSION_DENIED`.
5. **Oversized Array Poisoning**: Creating `/jobs/job-5` with 25 items in `responsibilities` (max 12). Expected: `PERMISSION_DENIED`.
6. **ID Poisoning**: Creating `/jobs/invalid id!@#$%`. Expected: `PERMISSION_DENIED`.
7. **Cross-User PII Read**: User `alice` reads `/users/bob`. Expected: `PERMISSION_DENIED`.
8. **Blanket User Listing**: User `alice` executes `list` query on `/users`. Expected: `PERMISSION_DENIED`.
9. **Cross-User Application Read**: User `alice` reads or lists `/users/bob/applications`. Expected: `PERMISSION_DENIED`.
10. **Terminal State Reversal**: User `alice` updates an application from `status: "Withdrawn"` to `status: "Offer"`. Expected: `PERMISSION_DENIED`.
11. **Timestamp Forgery**: Creating a saved job with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`. Expected: `PERMISSION_DENIED`.
12. **Value Poisoning on Update**: Owner updates `/jobs/job-1` `title` to `12345` (number) or a 500-char string. Expected: `PERMISSION_DENIED`.
