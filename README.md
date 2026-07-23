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
| UI | React 19, Framer Motion, Radix primitives |
| Charts | Recharts |
| Hosting | Vercel / Docker / any Node.js host |

---

## Project Structure

```
nextjs-app/
├── prisma/
│   ├── schema.prisma        # PostgreSQL schema (Prisma)
│   └── seed.ts              # Database seed script
├── src/
│   ├── app/
│   │   ├── layout.tsx       # Root layout
│   │   ├── page.tsx         # Landing page (business card + rating)
│   │   ├── globals.css      # Tailwind + brand tokens
│   │   ├── review/          # Focused rating page
│   │   ├── feedback/        # Private feedback form
│   │   ├── thank-you/       # Success page
│   │   ├── admin/
│   │   │   ├── login/       # Admin authentication
│   │   │   ├── page.tsx     # Dashboard
│   │   │   ├── analytics/   # Charts & insights
│   │   │   └── settings/    # Business settings
│   │   ├── actions/
│   │   │   ├── public.ts    # Server Actions (getBusiness, trackEvent, submitFeedback)
│   │   │   └── admin.ts     # Server Actions (login, dashboard, feedback, settings)
│   │   ├── sitemap.ts       # SEO
│   │   └── robots.ts        # SEO
│   ├── components/rf/       # All ReviewFlow UI components
│   ├── lib/
│   │   ├── db.ts            # Prisma client singleton
│   │   ├── auth.ts          # JWT session (jose)
│   │   ├── email.ts         # Resend integration
│   │   ├── sentiment.ts     # Rule-based sentiment analysis
│   │   ├── types.ts         # Shared types
│   │   └── utils.ts         # Formatting + cn helper
│   └── middleware.ts        # Security headers
├── public/assets/           # Business logo + cover
├── package.json
├── next.config.ts
├── tsconfig.json
├── Dockerfile
└── .env.example
```

---

## Quick Start

### Prerequisites

- Node.js 18+
- PostgreSQL database (local or hosted)

### 1. Install dependencies

```bash
cd nextjs-app
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env` with your PostgreSQL connection string and secrets.

### 3. Set up the database

```bash
npx prisma migrate dev --name init
npm run db:seed
```

### 4. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

**Default admin:** `admin@reviewflow.ai` / `ReviewFlow!2026`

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
