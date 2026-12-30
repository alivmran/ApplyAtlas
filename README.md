# ApplyAtlas

**Dual-Track Career & Global Opportunity SaaS** built for software engineering students and graduates in Pakistan applying to local tech roles while planning study, scholarship, or relocation pathways to Europe and North America.

## Architecture & Stack

- **Monorepo (`npm workspaces`):**
  - `packages/shared` — Shared Zod validation schemas & TypeScript contracts
  - `apps/api` — Node.js + Express (TypeScript) REST API, Prisma + PostgreSQL, Redis (Upstash / Docker) with automatic local fallback, background reminder scheduler (`node-cron`)
  - `apps/web` — Next.js 15 (App Router, TypeScript, Tailwind CSS v4) editorial precision interface with Light/Dark themes and Impeccable design craft checks

## Core Features Implemented (SRS v1.1)

1. **Pakistan SE Job Feed, SSRF-Safe Link Drop & One-Click Capture:**
   - Curated Karachi, Lahore, Islamabad, Hybrid, and Remote roles filterable by stack, city, realism badge, and freshness.
   - Paste-a-URL extractor hardened against SSRF (private IP/DNS/metadata blocking, redirect & byte caps) with automatic graceful fallback to raw JD paste on login walls or CAPTCHAs.
   - Personal Capture API key + one-click browser Bookmarklet for LinkedIn/Indeed tabs (`POST /api/v1/jobs/capture`).
2. **Protected Master Profile + Isolated Tailored Snapshot Copies:**
   - One versioned Master Profile; every application clones an isolated snapshot copy so tailoring never mutates your base CV.
3. **Before-and-After Diff View + Honest "Things to Consider" Flag:**
   - Per-bullet Accept/Reject controls that deterministically recompute only the isolated snapshot.
   - Explicit callout flagging missing skills (e.g., Kubernetes) and experience gaps intentionally left out instead of hallucinated.
4. **Rules-First Sponsorship & Realism Signals + Beyond-Keyword 3-Part Matching:**
   - Deterministic `Local PK`, `Remote Global`, `Sponsor-Friendly`, `Work Permit Required`, and `Unclear` badges cached by SHA-256 JD hash.
   - Structured scoring across **Skills & Stack**, **Responsibilities Alignment**, and **Experience & Location Fit**.
5. **Zero-Spend Free-Tier AI Fallback Chain:**
   - Priority routing across **Google Gemini API (free tier)** → **Groq (free tier)** → **OpenRouter (`:free` models)** → **Deterministic Local Engine**, with Redis cooldowns on HTTP 429/timeouts and a built-in *"Simulate 429 Failover"* test toggle.
6. **Tailored Outreach & Persistent Kanban CRM:**
   - Copy-Ready Kit, one-click Gmail Compose deep link, optional **AES-256-GCM encrypted personal SMTP** direct send, and 5-stage Kanban (`Saved`, `Applied`, `Interview`, `Offer`, `Rejected`) with 5–7 day follow-up reminders.
7. **"Where You Want to Go" Global Opportunity Engine:**
   - Goal-to-Roadmap matcher for Germany (Public MSc, DAAD EPOS, Opportunity Card/Chancenkarte), UK (Chevening), Netherlands (MSc + Zoekjaar), and US (Fulbright Pakistan).
   - Persistent HEC attestation & document checklists, deadline alerts, and **Grounded Opportunity Q&A** strictly anchored to saved official rules.

## Security Foundations

- **Argon2id** password hashing & short-lived JWT access tokens + rotating `HttpOnly` refresh cookies with reuse-family revocation.
- **AES-256-GCM** encryption at rest for optional personal SMTP credentials.
- **SSRF protection** on external job URL fetching (blocks `localhost`, RFC1918, link-local/cloud metadata IPs, non-HTTP schemes, and unsafe redirects).
- **PII sanitizer** stripping Pakistani CNICs and secret keys before calling external free-tier AI providers.
- **Distributed rate limiting & tiered daily quotas** backed by Redis (Upstash) with automatic fallback.

## Quick Local Setup

1. **Copy environment template:**
   ```bash
   cp .env.example .env
   ```
   *(Update `DATABASE_URL` with your local Docker Postgres or a free Neon/Supabase connection string.)*

2. **Start PostgreSQL & Redis locally (optional via Docker):**
   ```bash
   docker compose up -d
   ```

3. **Install dependencies, push schema & seed curated datasets:**
   ```bash
   npm install
   npm run db:generate
   npm run db:push
   npm run db:seed
   ```
   *(In non-production mode, seeding also creates a demo account: `demo@applyatlas.app` / `ApplyAtlas2026!`.)*

4. **Run API & Web concurrently:**
   ```bash
   npm run dev
   ```
   - Web app: `http://localhost:3000`
   - Express API: `http://localhost:4000/api/v1/health`

## Verification Scripts

```bash
npm run typecheck      # Strict TypeScript check across shared, api & web
npm run build          # Production builds for shared, api & Next.js web
npm run test           # Vitest security, SSRF, realism, diff-isolation & failover tests
npm run design:detect  # Impeccable UI anti-pattern detector
```

## Free-Tier Cloud Deployment

- **Web (`apps/web`):** Deploy to **Vercel** (set Root Directory to `apps/web`, `NEXT_PUBLIC_API_URL` to your Express API URL).
- **API (`apps/api`):** Deploy to **Render** or **Railway** (Build: `npm install && npm run build -w @applyatlas/shared && npm run db:generate -w @applyatlas/api && npm run build -w @applyatlas/api`, Start: `npm run start -w @applyatlas/api`).
- **Database & Redis:** **Neon** (free Postgres) + **Upstash** (free serverless Redis).
- **Free AI Keys (Optional):** Add `GEMINI_API_KEY`, `GROQ_API_KEY`, and `OPENROUTER_API_KEY` to enable full LLM failover (app works out-of-the-box with its deterministic local engine even with zero keys).
