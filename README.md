# ReviewFlow AI — Next.js + PostgreSQL + Tailwind CSS

A premium, mobile-first **Customer Feedback & Review Management System** for local
businesses. Built with Next.js 15, PostgreSQL (via Prisma), and Tailwind CSS 4.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15 (App Router, Server Actions) |
| Language | TypeScript |
| Database | PostgreSQL via Prisma ORM |
| Styling | Tailwind CSS 4 |
| Auth | JWT (HS256) via `jose` library, httpOnly cookies |
| Email | Resend API |
| UI | React 19, Framer Motion |
| Hosting | Vercel / Docker / any Node.js host |

---

## Project Structure

```
prisma/
  schema.prisma            Database schema
  migrations/              Database migrations
  seed.ts                  Demo data and the first Super Admin
src/app/
  page.tsx                 Landing page
  b/[businessSlug]/        Public pages for each business: rating, review, feedback, thank you
  admin/                   Business dashboard, analytics, settings and login
  super-admin/             Company list, new company and company details
  actions/                 Server Actions: public, admin and superadmin
src/components/rf/         ReviewFlow interface components
src/lib/                   Database, sessions, email, sentiment and helpers
src/middleware.ts          Security headers and session checks
```

---

## Quick Start

### Prerequisites

- Node.js 18+
- PostgreSQL database (local or hosted)

### 1. Install dependencies

```bash
git clone https://github.com/thedirtyastro/ReviewFlow.git
cd ReviewFlow
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env` with your PostgreSQL connection string and secrets. Always set your own `JWT_SECRET`, `SUPER_ADMIN_EMAIL` and `SUPER_ADMIN_PASSWORD`; the sample values are public.

### 3. Set up the database

```bash
npm run db:migrate
npm run db:seed
```

### 4. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Sign in at `/super-admin/login` with the Super Admin details from your `.env` file. From there you can add companies and invite their admins, who sign in at `/admin/login`. The seed script also adds demo businesses.

---

## Database Commands

```bash
npm run db:generate   # Regenerate Prisma client
npm run db:migrate    # Run migrations in dev
npm run db:push       # Push schema to DB (no migration file)
npm run db:seed       # Seed demo data
npm run db:studio     # Open Prisma Studio GUI
```

---

## Deployment

### Vercel (recommended)

1. Push to GitHub
2. Import in Vercel
3. Set environment variables (DATABASE_URL, JWT_SECRET, etc.)
4. Vercel auto-detects Next.js and deploys

### Docker

The Dockerfile copies a standalone build, so add `ENV STANDALONE=true` before its build step first.

```bash
docker build -t reviewflow-ai .
docker run -p 3000:3000 --env-file .env reviewflow-ai
```

### Any Node.js host

```bash
npm run build
npm start
```

---

## Migration Notes (from original Cloudflare Workers version)

| Original | New |
|---|---|
| TanStack Start + TanStack Router | Next.js 15 App Router |
| Cloudflare D1 (SQLite) | PostgreSQL + Prisma |
| `createServerFn` | Next.js Server Actions |
| Web Crypto (PBKDF2) | bcryptjs |
| Custom JWT (Web Crypto) | `jose` library |
| Wrangler + Workers runtime | Node.js / Vercel |
| Cloudflare bindings (`env`) | `process.env` |
| Bun package manager | npm (or any) |

All business logic, UI components, and features are preserved. The database
schema is equivalent but uses proper PostgreSQL types (boolean, timestamp, uuid).
