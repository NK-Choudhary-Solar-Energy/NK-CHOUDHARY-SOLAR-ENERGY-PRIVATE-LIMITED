# Security Specification — NK Choudhary Solar Energy Firestore

## 1. Data Invariants
1. **Verified Single Owner**: Administrative actions (`config/site` writes, `leads` reads/updates/deletes, `reviews` approval/edits/deletes, `analytics/global` reads/resets) require `request.auth != null && request.auth.token.email_verified == true && request.auth.token.email == 'shashibaichoudhary@gmail.com'`.
2. **PII Isolation (`leads`)**: Customer phone numbers, names, addresses, and notes are write-only for public visitors (`create` with `status == 'new'` and `createdAt == request.time`). No non-owner can `get`, `list`, `update`, or `delete` leads.
3. **Review Moderation (`reviews`)**: Public `get` and `list` are strictly restricted to `resource.data.approved == true`. Public `create` is strictly forced to `approved == false` with `createdAt == request.time`. Only the verified owner can publish (`approved == true`), edit, or delete reviews.
4. **Live Site Config (`config/site`)**: Public `get` only (no collection listing). Only the verified owner can write validated URLs, digits-only WhatsApp number, bounded strings, and server timestamp `updatedAt == request.time`.
5. **Tamper-Resistant Counters (`analytics/global`)**: Public visitors cannot read, decrement, or overwrite counters. On `update`, a public caller may modify **exactly 1** allowed counter field by **exactly +1**. On `create`, the sum of all 9 counters must equal `1`. Only the verified owner can `get` or reset counters.
6. **Path & Payload Hardening**: Every single-document operation validates `isValidId(id)` (`^[a-zA-Z0-9_\\-]+$`, max 128 chars). Every validation helper enforces `hasAll` + `hasOnly`, strict types, `.size()` bounds on every string, and immutable `createdAt`.
7. **Default Deny**: First rule inside `match /databases/{database}/documents` is `match /{document=**} { allow read, write: if false; }`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Spoofed Owner Email (unverified)**: Auth token has `email: 'shashibaichoudhary@gmail.com'`, `email_verified: false` reading `/leads`.
2. **Lead PII Enumeration**: Signed-in non-owner or anonymous visitor calling `list` on `/leads`.
3. **Lead Shadow Field Injection**: Public `create` on `/leads/{id}` containing extra field `"isAdmin": true`.
4. **Lead Status Bypass**: Public `create` on `/leads/{id}` setting `"status": "closed"`.
5. **Lead Timestamp Spoof**: Public `create` on `/leads/{id}` setting `"createdAt": "2020-01-01T00:00:00Z"` instead of `request.time`.
6. **Self-Approved Public Review**: Public `create` on `/reviews/{id}` setting `"approved": true`.
7. **Unapproved Review Leak**: Public visitor calling `list` on `/reviews` without `where('approved', '==', true)` or `get` on an unapproved review doc.
8. **Review Rating Poisoning**: Public `create` on `/reviews/{id}` setting `"rating": 99` or `"rating": "5"`.
9. **Analytics Mass Inflation**: Public `update` on `/analytics/global` setting `"visits": 999999` or incrementing 2 fields in one write.
10. **Analytics Decrement / Read**: Public visitor reading `/analytics/global` or setting `"quoteSubmits": 0`.
11. **SiteConfig Hijack**: Non-owner attempting to update `/config/site` phone or `mapsUrl`.
12. **Resource Poisoning / Invalid ID**: Public `create` on `/leads/{1500_char_id}` or `/reviews/{id}` with 5000-character `comment` or `javascript:alert(1)` in `config/site.mapsUrl`.

## 3. Red Team Audit Checklist
- Identity Spoofing: Blocked (`isOwner()` requires `email_verified == true` and exact owner email match).
- Shadow Updates: Blocked (`hasAll`/`hasOnly` on create + `affectedKeys().hasOnly(...)` on update).
- Value Poisoning: Blocked (`isValid*()` runs on every create and update with strict types, ranges, regex, and `.size()` limits).
- Query Trust Leak: Blocked (`reviews` `allow list` checks `existing().approved == true || isOwner()`; `leads` `allow list` checks `isOwner()`).
- Null Pointer Safety: Verified (`incoming()` / `request.resource` never referenced in `read` or `delete`).
