# Digital Pen Tech — Engineering Studio & Digital Services Marketplace

[![License: Proprietary](https://img.shields.io/badge/License-Proprietary-blue.svg)](LICENSE)
[![TypeScript: Strict](https://img.shields.io/badge/TypeScript-5.x%20Strict-blue?logo=typescript)](https://www.typescriptlang.org/)
[![React: 19](https://img.shields.io/badge/React-19.0-61DAFB?logo=react)](https://react.dev/)
[![Vite: 8](https://img.shields.io/badge/Vite-8.x-646CFF?logo=vite)](https://vitejs.dev/)
[![Tailwind CSS: v4](https://img.shields.io/badge/Tailwind_CSS-v4.x-38B2AC?logo=tailwind-css)](https://tailwindcss.com/)
[![Firebase: Cloud Firestore](https://img.shields.io/badge/Firebase-Firestore%20%26%20Auth-FFA611?logo=firebase)](https://firebase.google.com/)
[![Express: 4.x](https://img.shields.io/badge/Backend-Express%20%2B%20TSX-000000?logo=express)](https://expressjs.com/)
[![Payments: Paystack NGN](https://img.shields.io/badge/Escrow-Paystack%20NGN%20%28₦%29-00C3F7)](https://paystack.com/)
[![Alerts: Termii & SendGrid](https://img.shields.io/badge/Alerts-Termii%20SMS%20%7C%20SendGrid%20%7C%20WhatsApp-20C997)](https://termii.com/)
[![Tests: 11/11 Passing](https://img.shields.io/badge/Unit%20Tests-11%2F11%20Pass-brightgreen)](#testing--verification)
[![Security Rules: Validated](https://img.shields.io/badge/Firestore%20Rules-ESLint%20Validated-success)](#security--governance)

> **"Digital Pen Tech — Engineering the Future."**  
> A high-performance dual-engine digital platform combining an **Official Software Engineering Agency Studio** with an **Enterprise-Grade Multi-Vendor Freelance & Agency Marketplace**, purpose-built for the Nigerian and African technology ecosystem.

---

## 📑 Table of Contents

1. [Executive Summary](#executive-summary)
2. [Dual Operating Model](#dual-operating-model)
3. [Key Architectural Pillars](#key-architectural-pillars)
   - [1. Intellectual Property Protection & Sandbox Showcase](#1-intellectual-property-protection--sandbox-showcase)
   - [2. Multi-Channel Transactional Alert Pipeline](#2-multi-channel-transactional-alert-pipeline)
   - [3. Strict Provider Moderation & CAC/NIN Verification](#3-strict-provider-moderation--cacnin-verification)
   - [4. Escrow Milestone Payments & Paystack Integration](#4-escrow-milestone-payments--paystack-integration)
   - [5. Transparent Marketplace Ranking Engine](#5-transparent-marketplace-ranking-engine)
   - [6. "Dirty Dozen" Firestore Security Rules Architecture](#6-dirty-dozen-firestore-security-rules-architecture)
4. [System Architecture & Data Flow](#system-architecture--data-flow)
5. [Role-Based Workspaces](#role-based-workspaces)
   - [Customer Workspace](#customer-workspace)
   - [Provider Studio & Agency Workspace](#provider-studio--agency-workspace)
   - [Admin Command Center](#admin-command-center)
6. [Technology Stack](#technology-stack)
7. [REST API Specification](#rest-api-specification)
8. [Database Schema & Collections](#database-schema--collections)
9. [Installation & Local Development](#installation--local-development)
10. [Environment Variables](#environment-variables)
11. [Testing & Verification](#testing--verification)
12. [Security, Invariants & Anti-Exploit Design](#security-invariants--anti-exploit-design)
13. [Official Support & Contacts](#official-support--contacts)

---

## Executive Summary

**Digital Pen Tech** bridges the gap between enterprise software engineering standards and client protection. Built for founders, SMEs, corporations, and academic institutions in Nigeria (`Africa/Lagos` timezone, `NGN ₦` currency), the platform solves three systemic issues in freelancing and tech contracting:

1. **Source Code & IP Theft:** Service providers frequently lose proprietary intellectual property when forced to share raw GitHub/GitLab repositories with clients before final payment. Digital Pen Tech implements read-only interactive sandbox previews, system design architecture diagrams, and proactive repository link masking.
2. **Communication Delays & Missed Milestones:** Tech project delays stem from missed emails and detached communication. Digital Pen Tech connects an automated transactional alert pipeline across Nigerian Telecommunications SMS (Termii), transactional email (SendGrid), and pre-formatted direct WhatsApp alerts (`08069256356`).
3. **Escrow & Quality Insecurity:** Clients worry about unverified providers running away with deposits, while providers worry about clients defaulting on delivery. The platform implements milestone-based escrow contracts, exact integer-kobo financial calculations, government CAC/NIN verification audits, and verifiable post-completion reviews.

---

## Dual Operating Model

The application operates as two synchronized pillars within a unified codebase:

```
┌────────────────────────────────────────────────────────────────────────┐
│                        DIGITAL PEN TECH ECOSYSTEM                      │
├───────────────────────────────────┬────────────────────────────────────┤
│   OFFICIAL ENGINEERING STUDIO     │     MULTI-VENDOR MARKETPLACE       │
├───────────────────────────────────┼────────────────────────────────────┤
│ • 9 Flagship Engineering Solutions│ • Vetted Nigerian Freelancers & Cos│
│ • Direct Corporate Enquiries      │ • Custom Service Listing Packages  │
│ • Guaranteed In-House SLA & Scope │ • Transparent Public Provider Rank │
│ • Enterprise Architecture Audits  │ • Milestone Escrow Contracts       │
│ • Official WhatsApp Direct Support│ • Admin Verified Review Enforcement│
└───────────────────────────────────┴────────────────────────────────────┘
```

### The 9 Official Engineering Solutions
1. **Web Application Development** — React, Next.js, Node.js, Cloud APIs, Responsive PWAs.
2. **Mobile App Development** — Cross-platform Android & iOS applications, offline sync.
3. **Custom Software Solutions** — Bespoke enterprise CRM, ERP, and operations management.
4. **Business Automation Systems** — Workflow engines, billing pipelines, accounting integrations.
5. **Database Design & Management** — High-availability PostgreSQL, Firestore, query optimization.
6. **CBT & Examination Systems** — Computer-based testing suites with anti-cheat mechanics.
7. **UI/UX Design & Prototyping** — High-fidelity Figma user journeys, interactive design systems.
8. **Final Year Project Development** — Research prototypes, academic simulations, defense decks.
9. **Project Documentation & Technical Support** — IEEE specs, deployment manuals, maintenance SLAs.

---

## Key Architectural Pillars

### 1. Intellectual Property Protection & Sandbox Showcase
* **No Raw Repository Leaks:** Service providers are discouraged and warned against posting raw GitHub/GitLab links. If a repository link is entered, the platform displays an alert warning of IP theft risks.
* **Public Profile Masking:** Public visitors and prospective clients see a secure *"Proprietary Code Protected"* badge instead of cloneable repository URLs.
* **Interactive Project Showcase Modal (`ProjectShowcaseModal.tsx`):**
  - **Architecture & System Design Tab:** High-level interactive diagram illustrating client tier, API gateway, database engine, and security invariants.
  - **Full-Resolution Screenshot Gallery:** Lightbox carousel with high-resolution deliverables and technology tags.
  - **Hosted Read-Only Sandbox Preview:** Safe sandboxed `<iframe>` (`sandbox="allow-scripts allow-same-origin allow-forms"`) pointing to deployed demo environments, preventing code downloads while proving production functionality.

### 2. Multi-Channel Transactional Alert Pipeline
The backend (`server.ts`) and client library (`src/lib/alerts.ts`) feature a dispatch pipeline that ensures zero communication gaps:

* **Nigerian SMS Gateway (Termii):** Direct SMS delivery to 9mobile, Airtel, MTN, and Glo numbers using alphanumeric sender IDs.
* **Transactional Email (SendGrid / SMTP):** HTML/text formatted receipts, quotation updates, and audit alerts.
* **Direct WhatsApp Deep-Links:** Verified formatting with Nigerian phone number normalization (`08069256356` / `2348069256356`), sending pre-filled status and tracking links.
* **Automated Trigger Points:**
  - Quotation Submitted & Quotation Accepted.
  - Milestone Deliverable Submitted for Review.
  - Payment Escrow Verified & Digital Receipt Issued.
  - CAC / NIN Verification Audit Result (Approved / Action Required).
  - Service Listing Moderation (Published / Revisions Requested).

### 3. Strict Provider Moderation & CAC/NIN Verification
To eliminate spam and fraudulent actors, provider profiles and services pass through administrative compliance audits:
* **Identity Accreditation:**
  - National Identity Number (`individual_nin`).
  - CAC Registered Business Name (`cac_business_name` - BN).
  - CAC Limited Liability Company (`cac_limited` - RC).
* **Audit Dashboard (`AdminWorkspace.tsx`):**
  - Verification queue with status filters (`pending`, `approved`, `rejected`).
  - Verification checklist covering official CAC registry lookup, identity reference match, and portfolio proof.
  - Custom moderator feedback notes dispatched instantly to the provider via transactional alerts.
  - Instant badge revocation capabilities if terms are violated.

### 4. Escrow Milestone Payments & Paystack Integration
* **Integer-Kobo Financial Math:** All monetary figures are calculated and stored in integer kobo (`₦1.00 = 100 kobo`) to eliminate IEEE-754 floating-point drift:
  $$\text{Gross Kobo} = \text{Commission Kobo} + \text{Provider Net Kobo}$$
* **Paystack Server-Side Boundary:**
  - Checkout initialization (`/api/payments/paystack/initialize`) returning Paystack authorization URLs.
  - Server-side verification (`/api/payments/paystack/verify/:reference`) directly querying Paystack REST API.
  - Webhook endpoint (`/api/payments/paystack/webhook`) with HMAC-SHA512 signature validation.
* **Bank Transfer Fallback:** When online card payments are unavailable, clients can submit bank transfer transaction references for administrator verification.
* **Printable Invoices:** Client-side HTML invoice generator (`invoiceGenerator.ts`) creating professional NGN receipts with official business metadata and tax notes.

### 5. Transparent Marketplace Ranking Engine
Service listings are ranked using a deterministic, transparent formula (`src/lib/ranking.ts`):
$$\text{Score} = (\text{Verified} \times 40) + (\text{Flagship} \times 30) + (\text{Rating} \times 10) + \min(\text{Reviews} \times 3, 20) + (\text{Active} \times 5)$$
* Providers cannot purchase synthetic ranking boosts.
* Ratings derive strictly from closed, verified client projects.
* Flagship Digital Pen Tech studio services maintain guaranteed service-level agreements.

### 6. "Dirty Dozen" Firestore Security Rules Architecture
The Firestore security rules (`firestore.rules`) enforce 12 non-negotiable adversarial security checks validated via `@firebase/eslint-plugin-security-rules`:

| # | Invariant | Threat Mitigated |
| :---: | :--- | :--- |
| **1** | User profile UID binding (`request.auth.uid == userId`) | Prevents profile hijacking |
| **2** | Provider profile owner lock | Prevents modifying other developers' rates & bios |
| **3** | Admin verification badge lock (`isVerified`, `isFlagship`) | Prevents self-awarding verified status |
| **4** | Service listing owner isolation | Prevents editing or deleting competing services |
| **5** | Enquiry access restricted to client & target provider | Protects proprietary project briefs & budgets |
| **6** | Quotation price tamper lock once accepted | Eliminates retroactive price changes |
| **7** | Project status state machine enforcement | Prevents skipping escrow payment or review stages |
| **8** | Review submission restricted to completed projects | Eliminates fabricated reviews and rating fraud |
| **9** | Conversation thread encryption & participant isolation | Prevents eavesdropping on customer-provider chats |
| **10** | Immutable financial payment records | Prevents falsifying payment receipts or amounts |
| **11** | Payout request ownership & non-negative bounds | Prevents fraudulent withdrawals |
| **12** | Admin-only audit log writes & platform fee adjustments | Guarantees non-repudiation of administrative actions |

---

## System Architecture & Data Flow

```
                     ┌─────────────────────────────────────────┐
                     │               WEB BROWSER               │
                     │  React 19 SPA · Tailwind v4 · Lucide    │
                     └────┬───────────────────────────────┬────┘
                          │                               │
            (Firestore Client SDK)              (REST / Express API)
                          │                               │
                          ▼                               ▼
     ┌───────────────────────────────┐     ┌───────────────────────────────┐
     │        CLOUD FIRESTORE        │     │       NODE / EXPRESS API      │
     │  Rules-Enforced Persistent DB │     │         (server.ts)           │
     │                               │     ├───────────────────────────────┤
     │ • users      • enquiries      │     │ • /api/health                 │
     │ • providers  • quotations     │     │ • /api/openapi.json           │
     │ • services   • projects       │     │ • /api/payments/paystack/*    │
     │ • portfolios • payments       │     │ • /api/alerts/*               │
     │ • reviews    • auditLogs      │     │ • Rate Limiter & Security     │
     └───────────────────────────────┘     └───────┬───────────────┬───────┘
                                                   │               │
                                   ┌───────────────┘               └───────────────┐
                                   ▼                                               ▼
                    ┌─────────────────────────────┐                 ┌─────────────────────────────┐
                    │      PAYSTACK GATEWAY       │                 │  TRANSACTIONAL NOTIFICATIONS │
                    │ • NGN Checkout Init         │                 │ • Termii SMS (NG Telcos)    │
                    │ • Reference Verification    │                 │ • SendGrid Email            │
                    │ • Webhook HMAC Validation   │                 │ • WhatsApp (2348069256356)  │
                    └─────────────────────────────┘                 └─────────────────────────────┘
```

---

## Role-Based Workspaces

The application features three dedicated role workspaces, accessible via `/#workspace`:

### Customer Workspace
* **Active Orders & Milestones:** Track live development progress, review milestone deliverables, and inspect sandbox environments.
* **Direct Messaging:** Real-time messaging panel to communicate directly with assigned engineering teams.
* **Approvals & Releases:** Approve completed milestones to authorize escrow payouts.
* **Verified Reviews:** Submit star ratings and detailed feedback post-project completion.
* **Invoices:** View and download printable NGN receipts for accounting.

### Provider Studio & Agency Workspace
* **Profile Management:** Edit technical skills, bio, WhatsApp contact, and team size.
* **CAC / NIN Verification Portal:** Submit and track government verification credentials with real-time audit feedback.
* **Service Catalogue Publisher:** Create and package tiered pricing options (Basic, Standard, Premium).
* **Portfolio & Sandbox Manager:** Upload project case studies with image galleries and architecture diagrams. Includes proactive repository leak warnings.
* **Quotation Builder:** Issue custom, itemized proposals in response to customer project briefs.
* **Payout Withdrawals:** Request withdrawals to verified Nigerian bank accounts.

### Admin Command Center
*(Restricted to platform administrators: `muhammadibrahimvws@gmail.com`, `digitalpentech@gmail.com`)*
* **Platform KPI Cards:** Total transaction volume (NGN), gross revenue, platform commission, active projects, and verified providers.
* **Verification Auditing Suite:** Review registration documents, execute compliance checklists, approve/reject applications, and send audit notes.
* **Service Moderation:** Quality review of incoming provider services with feature toggles and revision feedback.
* **Escrow Financial Reconciliation:** Verify bank transfers, confirm Paystack references, and release provider payouts.
* **Transactional Alert Telemetry:** Live monitor for Termii SMS, SendGrid, and WhatsApp dispatch logs.
* **Platform Controls:** Adjust marketplace commission rate (default 10%), manage announcement banners, and toggle marketplace status.
* **Tamper-Evident Audit Trail:** Detailed log of all administrative actions with actor UIDs and timestamps.

---

## Technology Stack

| Layer | Technologies & Tools |
| :--- | :--- |
| **Frontend Framework** | [React 19](https://react.dev/), [TypeScript 5](https://www.typescriptlang.org/) |
| **Build Tooling** | [Vite 8](https://vitejs.dev/) with `@vitejs/plugin-react` |
| **Styling & Design System** | [Tailwind CSS v4](https://tailwindcss.com/) with `@tailwindcss/vite`, CSS custom properties |
| **Icons & Visuals** | [Lucide React](https://lucide.dev/), SVG illustration patterns |
| **Server & API Boundary** | [Express 4](https://expressjs.com/), [tsx](https://github.com/privatenumber/tsx), Node.js HTTP/HTTPS |
| **Database & Auth** | [Google Cloud Firestore](https://firebase.google.com/docs/firestore), [Firebase Auth](https://firebase.google.com/docs/auth) |
| **Security Rules Engine** | `@firebase/eslint-plugin-security-rules`, static AST security linting |
| **Schema Validation** | [Zod 4](https://zod.dev/) (dual client & server input boundary validation) |
| **Payment Gateway** | [Paystack REST API](https://paystack.com/docs/api/) (NGN Card, Bank Transfer, USSD) |
| **Transactional Messaging**| [Termii SMS](https://termii.com/), [SendGrid Email](https://sendgrid.com/), WhatsApp Business API |
| **Testing** | Node.js native test runner (`node:test`, `node:assert/strict`) |

---

## REST API Specification

The Express backend exposes REST endpoints documented via live OpenAPI 3.0 at `/api/openapi.json`:

### System & Health
* `GET /api/health` — Platform status, timezone (`Africa/Lagos`), currency (`NGN`), and gateway readiness.
* `GET /api/openapi.json` — Complete OpenAPI 3.0 specification.

### Payment & Escrow
* `POST /api/payments/paystack/initialize` — Initializes a Paystack checkout transaction.
  - Body: `{ email, amountNgn, projectId, paymentType, callbackUrl? }`
  - Returns: `{ authorizationUrl, reference, accessCode }`
* `GET /api/payments/paystack/verify/:reference` — Server-side verification of Paystack reference.
  - Returns: `{ verified: boolean, amountNgn, channel, paidAt, reference }`
* `POST /api/payments/paystack/webhook` — Paystack webhook endpoint with HMAC-SHA512 verification (`x-paystack-signature`).

### Transactional Alerts
* `GET /api/alerts/config` — Status of SMS, Email, and WhatsApp gateways.
* `GET /api/alerts/history` — Recent transactional alert dispatch logs (last 50 items).
* `POST /api/alerts/send` — Dispatches an alert through configured gateways.
  - Body: `{ recipientName, recipientEmail?, recipientPhone?, alertType, title, body, actionUrl? }`
* `POST /api/alerts/test` — Admin-only test dispatch for pipeline verification.

---

## Database Schema & Collections

Cloud Firestore stores marketplace state across 15 structured collections:

| Collection Path | Purpose | Key Fields |
| :--- | :--- | :--- |
| `/users/{uid}` | User profiles & system roles | `displayName`, `email`, `role`, `phone`, `createdAt` |
| `/providers/{uid}` | Engineering provider profile | `name`, `bio`, `isVerified`, `isFeatured`, `avgRating`, `completedProjectsCount` |
| `/services/{serviceId}` | Service packages & pricing | `providerId`, `title`, `pricingModel`, `minPriceNgn`, `packages`, `approvalStatus` |
| `/portfolios/{pfId}` | Showcase projects & case studies | `providerUid`, `title`, `description`, `previewImages`, `projectUrl`, `technologies` |
| `/enquiries/{enquiryId}` | Customer project briefs | `customerUid`, `providerId`, `budgetMinNgn`, `budgetMaxNgn`, `description` |
| `/quotations/{quoteId}` | Custom itemized proposals | `providerUid`, `customerUid`, `amountNgn`, `status`, `validUntil` |
| `/projects/{projectId}` | Milestone-tracked contracts | `totalAmountNgn`, `paidAmountNgn`, `milestones`, `status`, `deliverableUrl` |
| `/payments/{paymentId}` | Escrow payment audit records | `reference`, `grossAmountNgn`, `commissionNgn`, `providerNetNgn`, `status` |
| `/payouts/{payoutId}` | Provider withdrawal requests | `amountNgn`, `bankName`, `accountNumberLast4`, `status` |
| `/reviews/{reviewId}` | Verified post-completion ratings| `projectId`, `providerId`, `rating`, `comment`, `isVerified` |
| `/providerVerifications/{id}`| Government CAC/NIN audits | `legalName`, `registrationType`, `registrationNumber`, `status`, `adminNote` |
| `/conversations/{id}` | Direct messaging threads | `customerUid`, `providerUid`, `subject`, `lastMessageText`, `updatedAt` |
| `/disputes/{id}` | Project dispute resolution | `projectId`, `reporterUid`, `reason`, `status`, `resolutionNote` |
| `/auditLogs/{id}` | Immutable administrative log | `actorUid`, `action`, `targetType`, `summary`, `createdAt` |
| `/platformSettings/global`| Marketplace commission & config| `commissionPercent`, `marketplaceOpen`, `announcementBanner` |

---

## Installation & Local Development

### Prerequisites
* **Node.js:** v20.x or higher
* **npm:** v10.x or higher
* **Firebase Project:** Provisioned Firestore database and Google Authentication

### Step-by-Step Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com/digitalpentech/marketplace.git
   cd marketplace
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   Create a `.env` file based on `.env.example`:
   ```bash
   cp .env.example .env
   ```

4. **Verify Firestore configuration:**
   Ensure `firebase-applet-config.json` contains your Firebase project credentials.

5. **Start the development server:**
   ```bash
   npm run dev
   ```
   The application will be live at `http://localhost:3000`.

6. **Build for production:**
   ```bash
   npm run build
   npm start
   ```

---

## Environment Variables

| Variable | Required | Scope | Description |
| :--- | :---: | :--- | :--- |
| `PORT` | Optional | Server | Application port (default: `3000`) |
| `NODE_ENV` | Optional | Server | Runtime mode (`development` or `production`) |
| `APP_URL` | Recommended | Server | Public base URL for webhook callbacks and deep links |
| `PAYSTACK_SECRET_KEY` | Optional | Server | Secret key (`sk_live_...` or `sk_test_...`) for Paystack escrow |
| `TERMII_API_KEY` | Optional | Server | API key for Termii Nigerian SMS delivery |
| `TERMII_SENDER_ID` | Optional | Server | Alphanumeric sender ID registered with Nigerian NCC |
| `SENDGRID_API_KEY` | Optional | Server | API key for SendGrid transactional email dispatch |
| `SENDGRID_FROM_EMAIL` | Optional | Server | Verified sender address (e.g., `noreply@digitalpentech.com`) |
| `OFFICIAL_WHATSAPP_PHONE` | Optional | Server | Official support WhatsApp number (default: `2348069256356`) |
| `GEMINI_API_KEY` | Optional | Server | Reserved for server-side Gemini intelligence features |

---

## Testing & Verification

The codebase includes comprehensive verification across TypeScript types, unit tests, and Firestore security rules.

```bash
# 1. Run all unit and validation tests (11/11 tests)
npm test

# 2. Run TypeScript strict type-check
npm run lint

# 3. Static security rule validation with ESLint AST parser
npx eslint firestore.rules

# 4. Verify production bundle build
npm run build
```

### Test Coverage Highlights
* **Commission Math:** Integer-kobo precision verification, clamping, and zero-drift invariant testing.
* **URL & Image Sanitizers:** XSS vector elimination, javascript: scheme blocking, and trusted image CDN validation.
* **Zod Schemas:** Project enquiry budget range validation, service listing boundaries, and contact forms.
* **Transparent Ranking Formula:** Verified badge and flagship weighting assertions.
* **Dirty Dozen Matrix:** Coverage of all 12 adversarial security checks.
* **Printable Invoice Generation:** HTML injection escaping and Nigerian Naira currency formatting.

---

## Security, Invariants & Anti-Exploit Design

1. **Integer-Kobo Accounting:** No floating-point values are permitted in monetary storage or commission calculations.
2. **Strict Content-Security & Iframe Sandboxing:** External URLs are validated against dangerous schemes. Sandboxed preview iframes block direct access to cookies, parent windows, and unauthorized script injection.
3. **Proactive Intellectual Property Masking:** Code repository URLs (`github.com`, `gitlab.com`, `bitbucket.org`) are intercepted and shielded from public display, guiding providers toward hosted live sandboxes.
4. **Non-Repudiation Audit Logs:** All administrative status overrides, verifications, and financial approvals record immutable audit logs with the actor's UID, timestamp, and target reference.
5. **Rate-Limiting Protection:** API endpoints feature sliding-window rate limiters preventing brute-force attacks against payment verification or alert dispatch routes.

---

## Official Support & Contacts

* **Organization:** Digital Pen Tech
* **Tagline:** *Engineering the Future.*
* **Primary Operating Jurisdiction:** Federal Republic of Nigeria
* **Official Email:** [digitalpentech@gmail.com](mailto:digitalpentech@gmail.com)
* **Official WhatsApp:** [+234 806 925 6356](https://wa.me/2348069256356)
* **Engineering Leadership:** [muhammadibrahimvws@gmail.com](mailto:muhammadibrahimvws@gmail.com)

---

*© 2026 Digital Pen Tech. All rights reserved. Engineering the Future.*
