# Software Requirements Specification (SRS) & System Architecture

**Product:** Digital Pen Tech Official Website & Digital Services Marketplace  
**Organization:** Digital Pen Tech (`digitalpentech@gmail.com` · WhatsApp `08069256356`)  
**Market & Settlement:** Nigeria · `NGN` · `Africa/Lagos`

---

## 1. Functional Requirements (FR)

| ID | Module | Specification |
| :--- | :--- | :--- |
| **FR-01** | Public Brand & Catalogue | Display Digital Pen Tech's 9 official engineering service pillars and flagship company provider profile alongside marketplace vendor listings. |
| **FR-02** | Marketplace Search & Filters | Support keyword search plus filtering by category, provider type (`official`, `business`, `individual`), verified status, live availability, delivery window, maximum NGN price, and minimum rating with transparent sorting. |
| **FR-03** | Side-by-Side Comparison | Allow visitors and customers to compare up to 3 selected services side-by-side across verification, starting NGN price, delivery days, packages, experience, and verified ratings. |
| **FR-04** | Multi-Role Workspace | Authenticated users operate as Customers, Independent Providers (Freelancer or Registered Business), or Administrators with role switching for customer/provider workflows and email-gated admin privileges. |
| **FR-05** | Enquiry & Quotation Flow | Customers submit structured enquiries with min/max NGN budgets and target timelines; providers submit itemised quotations; accepting a quotation atomically transitions enquiry + quotation + booked project in a Firestore transaction. |
| **FR-06** | Direct Booking & Calendar Check | Customers book fixed/package services directly; booking validates availability dates against provider blocked/booked slots before creating the project record. |
| **FR-07** | Milestone Tracking & Review | Providers update milestones and submit final deliverable links; customers approve milestones, request revisions, or mark projects `completed`. Only completed projects unlock one 1:1 verified review. |
| **FR-08** | Messaging & Notifications | Participant-restricted conversation threads (`customerUid` / `providerUid`) and user-scoped notification feeds. |
| **FR-09** | Financial & Commission Ledger | Integer-kobo commission math (`calculateCommission`) avoids floating-point drift; supports server-side Paystack checkout (when `PAYSTACK_SECRET_KEY` is configured) or verified bank transfer reconciliation and provider payout requests. |
| **FR-10** | Admin Governance & Audit | Administrators approve/reject services, review provider NIN/CAC verification submissions, verify payments, process payouts, resolve disputes, update commission/banners, and inspect immutable audit logs. |

---

## 2. Non-Functional & Security Requirements (NFR / SEC)

| ID | Category | Specification |
| :--- | :--- | :--- |
| **NFR-01** | Currency & Locale Integrity | All monetary calculations use integer kobo conversion and `Africa/Lagos` date formatting (`NGN`). |
| **NFR-02** | Performance & Responsiveness | Responsive mobile-first layout (`375px` to `1440px`), single-row sticky navigation header, non-blocking real-time Firestore subscriptions. |
| **SEC-01** | Identity & Verification | Firestore write rules enforce `request.auth != null && request.auth.token.email_verified == true`. |
| **SEC-02** | Least-Privilege RBAC | Users cannot self-escalate to `admin`, alter `accountStatus`, or self-approve `isVerified` / `approvalStatus`. |
| **SEC-03** | Input & URL Sanitization | All URLs rendered in links pass `sanitizeExternalUrl` (`http:` / `https:` / relative `/`), blocking `javascript:` and `data:`. All forms validate via Zod before Firestore/API calls. |
| **SEC-04** | Server Secret Isolation | `PAYSTACK_SECRET_KEY` stays strictly server-side (`server.ts`); Paystack webhooks require HMAC-SHA512 `crypto.timingSafeEqual` verification; `/api/*` endpoints apply sliding-window rate limiting. |
| **SEC-05** | Audit Immutability | `/auditLogs` permits admin creation only; updates and deletes are unconditionally denied (`allow update, delete: if false`). |

---

## 3. System Architecture

```
+-------------------------------------------------------------------+
| React 19 + TypeScript SPA (Vite 8 + Tailwind CSS v4)              |
|  - Public Discovery: Home, Services, Providers, Compare, Contact  |
|  - Workspaces: Customer, Provider, Admin                          |
|  - Validation: Zod schemas + integer-kobo financial formatters    |
+------------------------+------------------------+-----------------+
                         |                        |
         HTTPS /api/*    |                        | Firebase SDK
                         v                        v
+----------------------------------+  +-----------------------------+
| Express Server (server.ts)       |  | Firebase Auth & Firestore   |
|  - Rate Limiter (120 req/min)    |  |  - Google OAuth Sign-In     |
|  - /api/health & /openapi.json   |  |  - firestore.rules RBAC     |
|  - /api/payments/paystack/*      |  |  - 21 typed collections     |
|  - HMAC-SHA512 Webhook Check     |  |  - Atomic Transactions      |
+----------------+-----------------+  +-----------------------------+
                 |
                 v
     [Paystack REST API (NGN)]
```

---

## 4. Database Design & Collection Schema

Canonical entity definitions live in `/firebase-blueprint.json` and security enforcement in `/firestore.rules`:

| Collection | Visibility | Primary Key / Relationship |
| :--- | :--- | :--- |
| `/users/{uid}` | Owner or Admin | `uid` matches Auth UID; stores `role`, `accountStatus` |
| `/categories/{id}` | Public Read / Admin Write | 9 official Digital Pen Tech categories |
| `/providers/{id}` | Public Read / Owner+Admin Write | `ownerUid` links to `/users/{uid}`; `accountType` (`official`, `business`, `individual`) |
| `/providerVerifications/{id}` | Owner + Admin | Stores NIN/CAC submission awaiting admin approval |
| `/providerAvailability/{id}` | Public Read / Owner Write | `providerId`, `date` (`YYYY-MM-DD`), `status` |
| `/services/{id}` | Approved+Active Public / Owner+Admin | `providerId`, `categoryId`, `packages[]`, `approvalStatus` |
| `/portfolios/{id}` | Public Read / Owner Write | `providerId`, `categoryId`, `projectUrl` |
| `/favorites/{id}` | Customer Owner Only | `customerUid`, `providerId` |
| `/enquiries/{id}` | Customer + Provider + Admin | `customerUid`, `providerId`, `providerUid` |
| `/quotations/{id}` | Customer + Provider + Admin | `enquiryId`, `totalAmountNgn`, `lineItems[]` |
| `/projects/{id}` | Customer + Provider + Admin | `quotationId`/`serviceId`, `milestones[]`, `paymentStatus`, `status` |
| `/conversations/{id}` + `/messages/{id}` | Customer + Provider Participants | Participant UID check via `get()` on parent conversation |
| `/reviews/{projectId}` | Published Public / Verified Customer Create | 1:1 with completed `/projects/{projectId}` |
| `/payments/{id}` | Customer + Provider + Admin | Integer NGN `grossAmountNgn`, `commissionNgn`, `providerNetNgn` |
| `/payouts/{id}` | Provider Owner + Admin | Masked `accountNumberLast4`, status lifecycle |
| `/disputes/{id}` | Parties + Reporter + Admin | Escalation and resolution tracking |
| `/notifications/{id}` | Recipient + Admin | User-scoped alerts |
| `/auditLogs/{id}` | Admin Create+Read (Immutable) | Administrative governance ledger |
| `/platformSettings/{id}` | Public Read / Admin Write | `commissionPercent`, `announcementBanner`, `marketplaceOpen` |
| `/contactMessages/{id}` | Public Create / Admin Manage | Public enquiries to `digitalpentech@gmail.com` desk |

---

## 5. API Endpoints (`server.ts` & `/api/openapi.json`)

- `GET /api/health` — Returns service readiness, `Africa/Lagos` timezone, `NGN` currency, and boolean `paystackConfigured`.
- `GET /api/openapi.json` — Serves the live OpenAPI 3.0.3 JSON specification.
- `POST /api/payments/paystack/initialize` — Validates request via Zod, initializes NGN kobo checkout with Paystack when configured (`503` otherwise).
- `GET /api/payments/paystack/verify/:reference` — Verifies transaction reference server-side against Paystack API.
- `POST /api/payments/paystack/webhook` — Verifies `x-paystack-signature` via HMAC-SHA512 `timingSafeEqual`.
