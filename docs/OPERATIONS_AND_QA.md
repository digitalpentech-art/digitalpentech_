# Operations, Security, Deployment & QA Guide

**Platform:** Digital Pen Tech Studio & Marketplace  
**Official Contact:** `digitalpentech@gmail.com` · WhatsApp `08069256356`

---

## 1. User, Provider & Administrator Guides

### Customers
1. Browse Digital Pen Tech's 9 official service categories (`Home`, `Services`) or inspect registered providers (`Providers`).
2. Add up to 3 listings to the **Compare** tray to review NGN starting prices, packages, verification badges, and delivery timelines side by side.
3. Click **Continue with Google** (`Get Started`) to authenticate with a verified Google account.
4. Submit a structured **Request Quotation** or **Book Service Now** (with date availability validation), track milestones and payments in **Workspace -> Customer**, message providers directly, and publish a **Verified Review** once a project reaches `completed`.

### Independent Service Providers (Freelancers & Registered Businesses)
1. Sign in with Google and switch your workspace role to **Provider** (`Freelancer` or `Business Agency`).
2. Complete your public provider profile, technical skills, NGN rates, and availability calendar (`Provider Workspace`).
3. Submit **NIN / CAC verification details** for administrator approval.
4. Create service listings (pending admin moderation before public visibility), publish portfolio case studies, respond to enquiries with itemised NGN quotations, update project milestones, and request NGN payouts (`accountNumberLast4` masked).

### Platform Administrators
- Admin privileges are restricted via Firestore rules (`isAdminEmail()`) to authorized administrator email accounts (`muhammadibrahimvws@gmail.com`, `digitalpentech@gmail.com`).
- Signing in as an admin automatically runs `ensureOfficialSeeded` idempotently so the 9 official categories, Digital Pen Tech flagship provider profile, official services, and platform settings exist in Firestore.
- Use **Workspace -> Admin** to approve/reject pending services, verify provider NIN/CAC applications, reconcile bank-transfer payments, process payouts, resolve disputes, set platform commission rates (`%`), and review immutable audit logs.

---

## 2. Security Assessment & Controls

| Control Area | Implementation |
| :--- | :--- |
| **Authentication** | Firebase Auth Google Sign-In; all Firestore write rules require `request.auth.token.email_verified == true`. |
| **Access Control (RBAC)** | Strict ownership and participant checks in `firestore.rules`; non-admins cannot set `role: "admin"`, `isVerified: true`, or `approvalStatus: "approved"`. |
| **Financial Integrity** | Integer-kobo math (`calculateCommission`) eliminates IEEE-754 drift; Paystack webhook signatures verified via HMAC-SHA512 `crypto.timingSafeEqual`. |
| **XSS & Injection Prevention** | Zod runtime schemas validate input bounds; `sanitizeExternalUrl` blocks `javascript:` and `data:` schemes; React renders escaped text by default. |
| **API Rate Limiting & Headers** | Express `/api/*` rate-limited to 120 req/min per IP with `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy`. |
| **Security Rules Verification** | Validated with `npx eslint firestore.rules` (`@firebase/eslint-plugin-security-rules`) and mapped against the 12 adversarial payloads in `firestore.rules.test.ts`. |

---

## 3. Deployment, Backup & Maintenance

- **Production Container:** Build and run via `Dockerfile` + `docker-compose.yml` exposing port `3000` (`npm run build && npm start`).
- **CI Pipeline:** `.github/workflows/ci.yml` executes `npm run lint`, `npm test`, `npx eslint firestore.rules`, and `npm run build`.
- **Backup & Recovery:** Enable scheduled Cloud Firestore managed exports in Google Cloud / Firebase Console for disaster recovery. Exported payment and audit log collections remain immutable on write.
- **Maintenance:** Review `auditLogs`, pending provider verifications, and `contactMessages` regularly from the Admin Workspace. Keep `PAYSTACK_SECRET_KEY` rotated via server secrets without committing keys to source control.

---

## 4. Known Limitations & Roadmap

- **Paystack Server Secret:** Live card/transfer initialization and verification require `PAYSTACK_SECRET_KEY` in server environment secrets. Without it, `/api/payments/paystack/initialize` returns HTTP `503` and customers record bank transfer references for manual admin reconciliation.
- **Planned Enhancements:** Automated Paystack Transfer recipient payouts, downloadable PDF tax invoices, and automated Firestore Emulator integration tests in CI.

---

## 5. Verified QA & Test Results

Executed locally against the built codebase on `2026-11-25`:

1. **Automated Unit & Schema Test Suite (`npm test` -> `tsx --test tests/core.test.ts`):**
   - Result: **10 passed, 0 failed** (`calculateCommission` integer-kobo math, `formatNgn`, `sanitizeExternalUrl`, `slugify` & `generateSafeId`, `addDaysIso`, `enquiryFormSchema`, `serviceFormSchema`, `contactFormSchema`, `computeTransparentRankScore`, `DIRTY_DOZEN_ASSERTIONS` matrix completeness, and `buildPrintableInvoiceHtml` HTML-escaping & NGN receipt generation).
2. **TypeScript Static Analysis (`npm run lint` -> `tsc --noEmit`):**
   - Result: **Passed (exit code 0, zero errors)**.
3. **Production Bundle (`npm run build` -> `vite build`):**
   - Result: **Passed (compiled `dist/` cleanly with all 5 generated brand/service images)**.
4. **Firestore Rules Lint (`npx eslint firestore.rules`):**
   - Result: **Passed (exit code 0)** and deployed via `deploy_firebase`.
5. **Live Express Server Smoke Check (`http://127.0.0.1:3000`):**
   - `GET /api/health` -> `200 OK` (`timezone: "Africa/Lagos"`, `currency: "NGN"`, `paystackConfigured: false`)
   - `GET /api/openapi.json` -> `200 OK` (OpenAPI 3.0.3 schema served)
   - `POST /api/payments/paystack/initialize` (no key configured) -> `503`
   - `GET /` -> `200 OK`
