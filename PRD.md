# ReviewFlow AI — Product Requirements Document (PRD) v2

**Multi-Tenant / Multi-Business SaaS Edition**

---

## 0. What Changed in This Revision

The v1 PRD described a **single-business** tool that happened to have a "multi-tenant ready" database. This revision turns that into a real **multi-company SaaS platform**: a platform owner (Super Admin) onboards businesses, each business gets its own isolated dashboard, credentials, and review-page configuration, and customers interact with one specific business at a time.

| Area | v1 (Before) | v2 (This Revision) |
|---|---|---|
| Roles | Customer, Admin/Owner | Customer, **Business Admin**, **Super Admin** (platform owner) |
| Who creates a business | Seeded once via `db:seed` | **Super Admin adds companies** through a real UI |
| Admin login | Single global admin, implicitly "the" business | Each company has **its own login credentials**, scoped to that company only |
| Public review page | Single fixed set of routes (`/`, `/review`, `/feedback`) | Routes are **per-business**, resolved by a unique `slug` |
| Settings page | Edits "the" business | Edits **only the logged-in admin's own business** — this is the "review page modification access" |
| Data isolation | Implicit | Explicit: every tenant-scoped query is filtered server-side by `businessId` from the session, never from client input |

Everything below supersedes the equivalent section in v1. Sections not affected by multi-tenancy (accessibility, email degradation, Google policy compliance) are carried over largely unchanged.

---

## 1. Product Overview

**ReviewFlow AI** is a multi-tenant, mobile-first Customer Feedback & Review Management **platform** for local businesses (restaurants, cafés, salons, clinics, etc.). A platform operator (Super Admin) onboards each business ("company") onto the platform. Each business gets its own branded, QR-code-driven feedback page, its own private dashboard, and its own login — completely isolated from every other business on the platform.

### Vision

Let a platform operator onboard any number of local businesses in minutes. Each business gets a fast, branded feedback page that turns every customer interaction into either a private improvement insight or a public 5-star Google review — without violating Google's review policies.

### Key Value Propositions

- **Multi-company from day one**: One deployment serves many businesses, each fully isolated (own data, own login, own branding).
- **Google-review-policy compliant**: No review gating — every customer can always reach the Google review page regardless of rating.
- **Private feedback capture**: Low ratings go to a private feedback form so the business can address issues internally.
- **QR-code driven**: Customers scan a business-specific QR code at the point of service to leave feedback instantly.
- **Self-serve review-page customization**: Each business admin edits their own branding, colors, threshold, and Google review link — no platform operator involvement required after onboarding.
- **Zero dependency on AI services**: Sentiment analysis uses a fast, deterministic rule engine — instant, private, and free to run.

---

## 2. Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15 (App Router, React Server Components, Server Actions) |
| Language | TypeScript 5.8 |
| Database | PostgreSQL via Prisma ORM |
| Styling | Tailwind CSS 4 |
| Authentication | JWT (HS256) via `jose` library, httpOnly cookies, bcryptjs password hashing — payload now carries `role` + `businessId` |
| Email | Resend API (transactional — onboarding invites, notifications) |
| Animation | Framer Motion |
| Charts | Recharts (planned) |
| Hosting | Vercel / Docker / any Node.js host |
| Package Manager | npm |

No new infrastructure is required for multi-tenancy in v2 — tenancy is handled entirely at the application layer (slug-based routing + `businessId` scoping), not via separate databases or subdomains. Subdomain/custom-domain routing is listed as a future enhancement (Section 15).

---

## 3. User Roles & Permissions

| Role | Description |
|---|---|
| **Super Admin** | Platform operator. Onboards new companies, activates/suspends accounts, has no access to any individual company's feedback content. |
| **Business Admin** | Owner/manager of one company. Manages their own dashboard, feedback inbox, analytics, and review-page settings. Cannot see any other company's data. |
| **Customer** | End user who scans a business's QR code, rates, and optionally leaves feedback. No login. |

### 3.1 Permissions Matrix

| Capability | Super Admin | Business Admin | Customer |
|---|:---:|:---:|:---:|
| Add / suspend / cancel a company | ✅ | ❌ | ❌ |
| View list of all companies + aggregate stats | ✅ | ❌ | ❌ |
| View another company's feedback content | ❌ | ❌ | ❌ |
| View own company's dashboard & analytics | — | ✅ | ❌ |
| Edit own company's review page / branding / settings | — | ✅ | ❌ |
| Manage own company's feedback inbox (status, delete, export) | — | ✅ | ❌ |
| Change own admin email / password | — | ✅ | ❌ |
| Submit a rating / feedback | ❌ | ❌ | ✅ |
| See the "Leave a Google Review" button | ❌ | ❌ | ✅ |

Super Admin is intentionally **not** granted read access to a company's raw feedback records in v1 — this is a deliberate privacy boundary between the platform operator and the businesses it hosts. A future "support impersonation" mode (Section 15) would need its own audit trail if ever added.

---

## 4. Platform Architecture: Multi-Tenant Model

### 4.1 Routing Strategy

Each business is identified by a unique, URL-safe **slug** (e.g. `lumiere-coffee`). Public customer-facing pages are namespaced under that slug:

```
/b/[businessSlug]                → Landing page
/b/[businessSlug]/review         → Review page
/b/[businessSlug]/feedback       → Feedback form
/b/[businessSlug]/thank-you      → Thank you page
```

Admin-facing routes are **not** slug-namespaced. There is one global login page; the logged-in admin's `businessId` comes from their session, not the URL:

```
/admin/login          → Business Admin login (shared page, all companies)
/admin                → Dashboard (scoped to session's businessId)
/admin/analytics
/admin/settings

/super-admin/login    → Super Admin login (separate, platform-level)
/super-admin          → Company list + "Add Company"
/super-admin/companies/new
/super-admin/companies/[businessId]
```

**Why path-based slugs instead of subdomains for v1:** a single deployment, no wildcard DNS/SSL configuration, and no per-tenant infrastructure to manage. Subdomain (`acme.reviewflow.ai`) or custom-domain support can be layered on later as a premium feature without changing the data model (see Section 15).

### 4.2 Tenant Isolation Rules (Critical)

- Every tenant-scoped Server Action (feedback, categories, analytics, settings) derives `businessId` **from the verified session JWT**, never from a client-supplied field or query param.
- Public actions resolve `businessId` **read-only**, by looking up the `slug` in the URL; the resolved `businessId` is then attached server-side to any write (feedback submission, analytics event) — the client never sends a raw `businessId`.
- Rate limiting (6 submissions / IP / 10 minutes) and duplicate-comment detection are scoped **per business**, not globally, so high traffic on one company can never throttle another.
- A business's `slug` is treated as immutable once its QR code has been generated/printed. Changing a slug breaks existing printed QR codes, so Business Admins cannot self-serve a slug change in v1 — it requires a Super Admin support action.
- Super Admin's company list shows aggregate stats only (feedback count, average rating, status) — never individual feedback records — preserving the privacy boundary in Section 3.1.

---

## 5. Company Onboarding Flow (New)

```
                    ┌───────────────────────────┐
                    │  Super Admin logs in       │
                    │  (/super-admin/login)      │
                    └─────────────┬──────────────┘
                                  ▼
                    ┌───────────────────────────┐
                    │  "Add Company" form        │
                    │  - Business name           │
                    │  - Slug (auto-suggested,   │
                    │    editable, uniqueness-   │
                    │    checked live)           │
                    │  - Initial admin email     │
                    └─────────────┬──────────────┘
                                  ▼
        System creates: business record (status: TRIAL),
        6 default categories, one Business Admin user
        with a single-use invite token (no password emailed)
                                  ▼
                    ┌───────────────────────────┐
                    │  Resend sends "Welcome to  │
                    │  ReviewFlow AI" email with │
                    │  a set-password link       │
                    └─────────────┬──────────────┘
                                  ▼
                    ┌───────────────────────────┐
                    │  Business Admin sets       │
                    │  password (/admin/set-     │
                    │  password?token=...)       │
                    └─────────────┬──────────────┘
                                  ▼
                    ┌───────────────────────────┐
                    │  Business Admin logs in    │
                    │  and customizes their own  │
                    │  review page in Settings   │
                    │  (logo, colors, threshold, │
                    │  Google review URL, hours) │
                    └─────────────┬──────────────┘
                                  ▼
                    QR code generated pointing to
                    /b/[slug] and placed at point of service
```

Sending an invite token (rather than emailing a raw temporary password) avoids a plaintext password ever traveling over email — the Business Admin sets their own password on first login.

---

## 6. Customer Flow (Public Pages)

```
Customer scans a business-specific QR code
        │
        ▼
┌─────────────────────────────────────┐
│  Landing Page (/b/[slug])           │
│  - Business card (cover, logo,      │
│    rating, address, hours) —        │
│    resolved by slug, read-only      │
│  - "How was your experience?"       │
│  - Interactive star rating          │
└─────────────┬───────────────────────┘
              │
              ▼
     ┌────────┴────────┐
     │                  │
 rating >= threshold   rating < threshold
 (default: 4+ stars)   (1-3 stars)
     │                  │
     ▼                  ▼
┌──────────┐    ┌───────────────────┐
│ Thank You│    │ Feedback Form     │
│ + Confetti│   │ - Category select │
│ + Google │    │ - Comment (req)   │
│   Review │    │ - Name, email,    │
│   Button │    │   phone (opt)     │
└──────────┘    └───────┬───────────┘
                        │
                        ▼
                ┌───────────────┐
                │ Thank You     │
                │ + Google      │
                │   Review      │
                │   Button      │
                └───────────────┘
```

**Important — unchanged from v1**: The "Leave a Google Review" button is visible on **every** path — higher ratings get a more prominent prompt. Nothing is auto-submitted; the customer always decides. This holds true per business, independent of any other company on the platform.

If a slug does not resolve to an active business (unknown slug, or business status is `SUSPENDED`/`CANCELLED`), the page renders a graceful "This page is unavailable" state rather than an error.

---

## 7. Feature Specification

### 7.1 Public Pages (Customer-Facing, per business via `slug`)

#### 7.1.1 Landing Page (`/b/[slug]`)

- Business card with: cover image, logo, business name, tagline, Google rating + review count (displayed, not live-fetched), address, action buttons (Call, Directions, Website) — all pulled from that business's own settings record
- Interactive animated star rating (Framer Motion springs)
- On star selection:
  - Tracks `rating_select` analytics event, tagged with the resolved `businessId`
  - Routes to Thank You (4-5 stars) or Feedback Form (1-3 stars) based on that business's configurable threshold

#### 7.1.2 Review Page (`/b/[slug]/review`)

- Same as Landing — alternate URL for QR codes that go directly to the rating

#### 7.1.3 Feedback Form (`/b/[slug]/feedback`)

- Displays the selected star rating
- Category selection (pill buttons) — pulled from that business's own category list
- Comment textarea (required, min 4 chars)
- Optional fields: Name, Email, Phone
- Client-side validation + server-side Zod-equivalent validation
- On submit:
  - Rate limiting: max 6 submissions per IP per 10 minutes, **scoped per business**
  - Spam detection (link count, known spam phrases, gibberish)
  - Duplicate detection (normalized comment comparison within 24h), **scoped per business**
  - Sentiment analysis (lexicon-based + rating prior)
  - Keyword extraction
  - Stores feedback record with resolved `businessId` (attached server-side, not client-supplied)
  - Sends email notification to that business's admin (Resend)
  - Sends auto-acknowledgement to customer (if email provided)
- Redirects to Thank You page

#### 7.1.4 Thank You Page (`/b/[slug]/thank-you`)

- Two modes:
  - **Celebration** (4-5 stars): Confetti animation, prominent Google Review button (that business's own review URL)
  - **Post-feedback** (after form submission): Heart icon, softer Google Review button
- "Back to start" link

### 7.2 Business Admin Pages (Owner-Facing, scoped to session's `businessId`)

#### 7.2.1 Login (`/admin/login`)

- Single shared login page for every company on the platform
- Email + password form
- JWT session issued on success (httpOnly cookie, 7-day TTL), payload includes `role: BUSINESS_ADMIN` and `businessId`
- Redirects to `/admin` (that admin's own dashboard — never asks which company, it's derived from the account)
- First login after invite forces a password-set step (`mustResetPassword` flag)

#### 7.2.2 Dashboard (`/admin`)

- Protected route (redirects to login if no session, or to `/super-admin` if the session role is Super Admin)
- All queries filtered by session's `businessId`
- Stats cards: Today, This week, This month, Total, Avg rating, Unresolved
- Rating distribution bar chart
- Overall rating display with stars
- Feedback inbox (planned: with search, filters, pagination, status management)

#### 7.2.3 Analytics (`/admin/analytics`)

- All figures scoped to the logged-in business only
- Stats cards: Total visitors, Feedback submitted, Google clicks, Avg rating, Conversion rate
- Top complaints (negative keyword tally)
- Top positive keywords
- Category breakdown
- Monthly growth percentage (vs previous 30 days)
- 14-day trend data (feedback, visitors, Google clicks)

#### 7.2.4 Settings (`/admin/settings`) — this *is* the "review page modification access"

Editable business profile (drives the public `/b/[slug]` page directly):

- Name, tagline, address, phone, contact email
- Website URL, Google Review URL, Google Place ID
- Displayed Google rating and review count
- Positive threshold (3+, 4+, or 5 only)
- Brand colors (primary + accent)
- Business hours
- Marketing integration IDs (GA4, Meta Pixel, Clarity)
- **Account subsection (new)**: change admin email, change password (current password required)
- Slug is displayed read-only with a "Request change via support" note (see Section 4.2)
- Save with real-time feedback

### 7.3 Super Admin Pages (Platform-Facing — New)

#### 7.3.1 Login (`/super-admin/login`)

- Separate login page and separate role from Business Admin — a Business Admin credential can never authenticate here
- JWT payload: `role: SUPER_ADMIN`, `businessId: null`

#### 7.3.2 Company List (`/super-admin`)

- Table of every business on the platform: name, slug, status (Trial/Active/Suspended/Cancelled), admin email, feedback count (all-time), avg rating, created date
- Search by name, filter by status
- "Add Company" button

#### 7.3.3 Add Company (`/super-admin/companies/new`)

- Form: business name, slug (auto-suggested from name, editable, uniqueness-checked live), initial admin email
- On submit: creates business (default status `TRIAL`), 6 default categories, one Business Admin user with an invite token; sends welcome email (see Section 5)

#### 7.3.4 Company Detail (`/super-admin/companies/[businessId]`)

- Read-only profile snapshot and aggregate stats (no raw feedback content — see Section 4.2)
- Status control: Activate / Suspend / Cancel
- "Resend invite" / "Force password reset" action
- Link to preview the public review page (`/b/[slug]`) in a new tab

### 7.4 SEO & Security

- `sitemap.xml` — auto-generated, now enumerates `/b/[slug]` for every business with status `ACTIVE`
- `robots.txt` — disallows `/admin` and `/super-admin`
- Security headers middleware: X-Content-Type-Options, X-Frame-Options, X-XSS-Protection, Referrer-Policy, Permissions-Policy, HSTS (production)

---

## 8. Database Schema

### 8.1 Tables

| Table | Purpose |
|---|---|
| `businesses` | One row per company/tenant. Now includes `slug` and lifecycle `status`. |
| `admin_users` | All admin logins — both Super Admin and Business Admin — distinguished by `role` and nullable `businessId`. |
| `categories` | Feedback categories, scoped by `businessId` (6 defaults per new business) |
| `feedback` | Customer feedback entries, scoped by `businessId`, with sentiment, spam flags, status |
| `analytics_events` | Event tracking (visit, rating_select, google_click, feedback_submit), scoped by `businessId` |
| `email_logs` | Resend email delivery log, scoped by `businessId` |

### 8.2 Key Fields — `businesses` table (additions in **bold**)

| Field | Type | Description |
|---|---|---|
| **slug** | **String, unique** | **URL segment for the public review page, e.g. `lumiere-coffee`** |
| **status** | **Enum: TRIAL / ACTIVE / SUSPENDED / CANCELLED** | **Platform lifecycle state, controlled by Super Admin** |
| **createdBySuperAdminId** | **String?, FK → admin_users.id** | **Which Super Admin onboarded this company (nullable for future self-signup)** |
| name, tagline, address, phone, contactEmail | String | Business profile |
| websiteUrl, googleReviewUrl, googlePlaceId | String? | External links |
| displayedGoogleRating, displayedReviewCount | Float / Int | Shown on landing page |
| positiveThreshold | Int (3/4/5) | Routes rating to celebration vs feedback form |
| primaryColor, accentColor | String | Brand colors |
| businessHours | JSON | |

### 8.3 Key Fields — `admin_users` table (updated)

| Field | Type | Description |
|---|---|---|
| id | String (cuid) | Primary key |
| **businessId** | **String?, FK → businesses.id** | **Null only when `role = SUPER_ADMIN`** |
| email | String, unique (globally) | Login identifier |
| passwordHash | String | bcrypt, 12 salt rounds |
| **role** | **Enum: SUPER_ADMIN / BUSINESS_ADMIN** | **Determines route access via middleware** |
| **mustResetPassword** | **Boolean** | **True until first login / invite is completed** |
| **inviteToken / inviteTokenExpiresAt** | **String? / DateTime?** | **Single-use token for the set-password link** |
| lastLoginAt | DateTime? | |
| createdAt | DateTime | |

A single `role`-based table (rather than a separate `super_admins` table) keeps one auth code path and one JWT shape; the middleware is the only place that needs to know the difference between roles.

### 8.4 Key Fields — `feedback` table (unchanged from v1, `businessId` FK now called out explicitly)

| Field | Type | Description |
|---|---|---|
| businessId | String, FK → businesses.id | Tenant scope — always resolved server-side, never client-supplied |
| rating | Int | 1-5 star rating |
| name, email, phone | String? | Optional contact info |
| comment | String? | Feedback text |
| category | String? | Selected category |
| sentiment | String? | positive / neutral / negative |
| sentimentScore | Float | -1 to 1 |
| keywords | String? | JSON array of extracted keywords |
| isSpam | Boolean | Spam flag (still stored, shown to admin) |
| isDuplicate | Boolean | Duplicate flag |
| status | String | new / read / resolved |
| ipHash | String? | One-way hash for rate limiting |

### 8.5 Indexes

- `businesses(slug)` — **unique, used on every public page load**
- `admin_users(email)` — unique, used on every login
- `admin_users(businessId)` — used when a Super Admin looks up a company's admin
- `feedback(businessId, createdAt DESC)` — inbox listing
- `feedback(businessId, rating)` — distribution queries
- `feedback(businessId, status)` — unresolved count
- `analytics_events(businessId, type, createdAt DESC)` — event aggregation
- `email_logs(businessId, createdAt DESC)` — delivery history

---

## 9. API (Server Actions)

### 9.1 Public Actions (`src/app/actions/public.ts`) — now slug-scoped

| Action | Method | Auth | Description |
|---|---|---|---|
| `getBusiness(slug)` | Read | None | Returns public profile + categories for the business matching `slug`; 404 if not found or not `ACTIVE`/`TRIAL` |
| `trackEvent(slug, data)` | Write | None | Fire-and-forget analytics event, `businessId` resolved server-side from `slug` |
| `submitFeedback(slug, data)` | Write | None | Submit private feedback; `businessId` resolved server-side from `slug`, never trusted from the client |

### 9.2 Business Admin Actions (`src/app/actions/admin.ts`) — `businessId` always from session

| Action | Method | Auth | Description |
|---|---|---|---|
| `login(data)` | Write | None | Authenticate + issue JWT session (`role: BUSINESS_ADMIN`) |
| `setPasswordWithInvite(token, password)` | Write | Invite token | Completes onboarding, clears `mustResetPassword` |
| `logout()` | Write | Session | Clear session cookie |
| `getDashboard()` | Read | Business Admin | Stats + recent feedback, scoped to session's `businessId` |
| `listFeedback(filters)` | Read | Business Admin | Paginated, filterable feedback list, scoped to session's `businessId` |
| `updateFeedbackStatus(data)` | Write | Business Admin | Change status (new/read/resolved) |
| `deleteFeedback(data)` | Write | Business Admin | Remove feedback entry |
| `exportFeedbackCsv()` | Read | Business Admin | Export up to 5000 rows as CSV |
| `getAnalytics()` | Read | Business Admin | Full analytics summary, scoped to session's `businessId` |
| `getSettings()` | Read | Business Admin | Current business settings |
| `updateSettings(data)` | Write | Business Admin | Update business profile (drives the public page) |
| `changeOwnCredentials(data)` | Write | Business Admin | Change own email/password |

### 9.3 Super Admin Actions (`src/app/actions/superadmin.ts`) — New

| Action | Method | Auth | Description |
|---|---|---|---|
| `loginSuperAdmin(data)` | Write | None | Authenticate + issue JWT session (`role: SUPER_ADMIN`) |
| `createBusiness(data)` | Write | Super Admin | Creates business + slug + default categories + invited Business Admin user; sends welcome email |
| `listBusinesses(filters)` | Read | Super Admin | Paginated list of all companies with aggregate stats |
| `getBusinessDetail(businessId)` | Read | Super Admin | Profile snapshot + aggregate stats (no raw feedback) |
| `updateBusinessStatus(businessId, status)` | Write | Super Admin | Activate / Suspend / Cancel a company |
| `resendInvite(businessId)` | Write | Super Admin | Regenerates and re-sends the invite token |

---

## 10. Environment Variables

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `JWT_SECRET` | Yes (prod) | Signs all admin session JWTs (both roles) |
| `SUPER_ADMIN_EMAIL` | Recommended | Seeded Super Admin login email |
| `SUPER_ADMIN_PASSWORD` | Recommended | Seeded Super Admin login password |
| `RESEND_API_KEY` | Optional | Enables onboarding invite + notification emails |
| `RESEND_FROM` | Optional | Verified from-address for emails |
| `NEXT_PUBLIC_APP_URL` | Optional | Base URL for sitemap/SEO and invite links |

`ADMIN_EMAIL` / `ADMIN_PASSWORD` from v1 are removed — Business Admin accounts are now created through onboarding (Section 5), not environment variables.

---

## 11. Seed Data

On `npm run db:seed`:

- Creates one **Super Admin** user from `SUPER_ADMIN_EMAIL` / `SUPER_ADMIN_PASSWORD`
- Creates **two** demo businesses (to prove tenant isolation works, not just one):
  - "Lumière Coffee & Kitchen" (`slug: lumiere-coffee`)
  - "Verde Salon & Spa" (`slug: verde-salon`)
- Each demo business gets its own 6 default feedback categories (Staff, Food/Service, Cleanliness, Delivery, Price, Other) and its own Business Admin login
- Demo Business Admin logins are printed to console after seeding (not hardcoded in this document, since they're now generated per business rather than fixed)

---

## 12. Non-Functional Requirements

### Performance

- All public pages server-rendered (dynamic, no static generation) — slug lookup happens per-request
- Mobile-first design, optimized for < 2s load on 4G
- Minimal JS bundle (101 kB shared + page-specific chunks)

### Security

- Passwords hashed with bcrypt (12 salt rounds)
- JWT in httpOnly secure cookie (not accessible to JS), payload scoped to `role` + `businessId`
- IP hashing for rate limiting (SHA-256, never stored raw)
- Input validation on all server actions
- Security headers on all responses
- Admin and Super Admin routes disallowed in robots.txt

### Tenant Isolation (New — see also Section 4.2)

- Every business-scoped query is filtered server-side by `businessId` from the verified session — never from client-supplied input
- Public writes attach `businessId` resolved from the URL `slug`, never from a client-passed field
- Rate limiting and duplicate detection are scoped per business
- Super Admin never has direct read access to another company's raw feedback records

### Accessibility

- ARIA labels on interactive elements (star rating radio group)
- Keyboard navigable
- Focus-visible outlines
- Reduced motion support (`prefers-reduced-motion`)

### Email Degradation

- If `RESEND_API_KEY` is not set, feedback is still stored and onboarding invites are logged instead of sent (Super Admin sees the invite link directly in the company detail page as a fallback)
- Email attempts are logged as "skipped"
- No functionality is lost — admin still sees all feedback in dashboard

### Google Review Policy Compliance

- **No review gating**: Every customer sees the Google review button, for every business
- **No auto-submission**: Customer must click and choose to leave a review
- **Clear branding**: Each business's page identifies as that business's own, not Google's

---

## 13. Project Structure

```
nextjs-app/
├── prisma/
│   ├── schema.prisma              # PostgreSQL schema (multi-tenant)
│   └── seed.ts                    # Seeds 1 Super Admin + 2 demo businesses
├── public/assets/                 # Shared platform assets (per-business logos are uploaded/stored per business)
├── src/
│   ├── app/
│   │   ├── layout.tsx             # Root layout (fonts, metadata)
│   │   ├── globals.css            # Tailwind + brand design tokens
│   │   ├── b/[businessSlug]/
│   │   │   ├── page.tsx           # Landing (/b/[slug])
│   │   │   ├── review/page.tsx    # Review (/b/[slug]/review)
│   │   │   ├── feedback/page.tsx  # Feedback form (/b/[slug]/feedback)
│   │   │   └── thank-you/page.tsx # Thank you (/b/[slug]/thank-you)
│   │   ├── admin/
│   │   │   ├── page.tsx           # Dashboard (/admin, session-scoped)
│   │   │   ├── login/page.tsx     # Business Admin login
│   │   │   ├── set-password/page.tsx  # Invite completion
│   │   │   ├── analytics/page.tsx
│   │   │   └── settings/page.tsx
│   │   ├── super-admin/
│   │   │   ├── page.tsx           # Company list
│   │   │   ├── login/page.tsx     # Super Admin login
│   │   │   └── companies/
│   │   │       ├── new/page.tsx
│   │   │       └── [businessId]/page.tsx
│   │   ├── actions/
│   │   │   ├── public.ts          # Public server actions (slug-scoped)
│   │   │   ├── admin.ts           # Business Admin server actions (session-scoped)
│   │   │   └── superadmin.ts      # Super Admin server actions (new)
│   │   ├── sitemap.ts             # Enumerates all ACTIVE business slugs
│   │   └── robots.ts
│   ├── components/rf/             # All UI components
│   ├── lib/
│   │   ├── db.ts                  # Prisma client singleton
│   │   ├── auth.ts                # JWT session management (role + businessId)
│   │   ├── email.ts                # Resend integration
│   │   ├── sentiment.ts            # Text analysis engine
│   │   ├── types.ts                # Shared TypeScript types
│   │   └── utils.ts                # Formatting helpers, slug generation/validation
│   └── middleware.ts               # Security headers + role/route enforcement
├── .env.example
├── Dockerfile
├── next.config.ts
├── package.json
├── postcss.config.mjs
├── tsconfig.json
└── README.md
```

---

## 14. Deployment Options

### Vercel (Recommended)

1. Push to GitHub
2. Import in Vercel
3. Set environment variables (including `SUPER_ADMIN_EMAIL` / `SUPER_ADMIN_PASSWORD`)
4. Auto-deploys on push

### Docker

```bash
docker build -t reviewflow-ai .
docker run -p 3000:3000 --env-file .env reviewflow-ai
```

### Self-hosted Node.js

```bash
npm run build
npm start
```

Because tenancy is path-based (`/b/[slug]`), all companies are served from the same deployment and the same domain — no per-tenant infrastructure to provision.

---

## 15. Future Enhancements (Not Yet Implemented)

- [ ] Subdomain or custom-domain support per business (`acme.reviewflow.ai` or `reviews.acme.com`)
- [ ] Multiple admins per business (a "Staff" role beneath Business Admin)
- [ ] Self-service business signup (no Super Admin required to onboard)
- [ ] Billing / subscription plans per company (trial → paid tiers)
- [ ] Super Admin "support impersonation" mode, with a mandatory audit log
- [ ] QR code generator in the Business Admin settings page
- [ ] Recharts trend charts on the analytics page
- [ ] Feedback reply/follow-up from admin
- [ ] CSV import for historical feedback
- [ ] Webhook integrations (Slack, Teams)
- [ ] Dark mode toggle in admin
- [ ] Multi-language support
- [ ] Google Places API integration for live rating sync
- [ ] Custom feedback form fields per business
- [ ] A/B testing for positive threshold
- [ ] Mobile app (React Native) for Business Admin notifications

---

## 16. Success Metrics

| Metric | Target |
|---|---|
| Page load (public, mobile 4G) | < 2 seconds |
| Feedback submission rate | > 15% of visitors, per business |
| Google review click-through | > 40% of 4-5 star raters, per business |
| Business Admin engagement | Daily dashboard check |
| **Time to onboard a new company** | **< 5 minutes from "Add Company" to invite sent** |
| **Companies onboarded per month** | **Platform growth KPI, tracked by Super Admin** |
| Uptime | 99.9% |

---

## 17. Glossary

| Term | Definition |
|---|---|
| **Tenant / Business / Company** | One customer of the platform — a single restaurant, salon, clinic, etc. Used interchangeably in this document; the schema calls it `business`. |
| **Slug** | A unique, URL-safe identifier for a business (e.g. `lumiere-coffee`), used to route public pages to the correct tenant. |
| **Super Admin** | The platform operator's role. Onboards and manages companies; has no access to any company's raw feedback content. |
| **Business Admin** | A company's own admin login. Manages only their own dashboard, feedback, and review-page settings. |
| **Tenant isolation** | The set of rules ensuring one business's data can never be read or written by another business's session. |
| **Invite token** | A single-use token emailed to a newly onboarded Business Admin, used to set their own password. |
| **Positive threshold** | The minimum star rating that routes directly to the celebration/Google review path (default: 4), configurable per business. |
| **Review gating** | The prohibited practice of only showing the Google review button to satisfied customers. |
| **Sentiment score** | A -1 to 1 float combining the star rating with lexicon-based text analysis. |
| **IP hash** | A one-way SHA-256 hash of the client IP, used for rate limiting without storing raw IPs. |