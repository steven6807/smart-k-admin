# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project Overview

**Smart-K** (internal codename: `arms`) is a property management admin system for **Aperito Tower**, a 76-unit residential building in Clark Freeport Zone, Philippines, operated by SPACE 888 INC. It manages tenants, leases, payments, maintenance, inspections, and parking with multi-language support (Korean, English, Filipino).

## Commands

```bash
npm run dev      # Start development server
npm run build    # Production build
npm run lint     # Run ESLint
```

There is no test suite configured.

## Stack

- **Next.js 16** with App Router — read `node_modules/next/dist/docs/` before writing any Next.js code; APIs differ from prior versions
- **React 19** — use new React 19 patterns (e.g., `use` hook, server actions if applicable)
- **TypeScript 5** (strict mode), path alias `@/*` → `src/*`
- **Tailwind CSS v4** — CSS-first config via `@tailwindcss/postcss`; no `tailwind.config.js`
- **Zustand v5** for state management
- **Supabase** (`@supabase/supabase-js`) as the backend database

## Architecture

### Routing

The app uses two Next.js route groups:
- `(auth)/login` — unauthenticated login page
- `(admin)/` — all protected pages; the layout at `src/app/(admin)/layout.tsx` acts as the auth guard and loads all application data on mount

The root `page.tsx` simply redirects to `/dashboard`.

### State Management

All domain data lives in a single Zustand store: `src/lib/api/store.ts` → `useAppStore`.

The data flow pattern is **optimistic updates**:
1. Every mutation immediately updates Zustand state via `set()`
2. The corresponding `db.*` function from `supabase-sync.ts` is called fire-and-forget (no `await`)

On app load (`(admin)/layout.tsx`), `loadFromSupabase()` fetches all data and falls back to seed data if Supabase fails. If the DB is empty, `seedIfEmpty()` seeds it from `src/lib/mock-data.ts`.

Derived data helpers (`getLeaseForUnit`, `getDashboardKPI`, etc.) are plain functions exported from `store.ts`, not store selectors.

### Data Layer

- `src/lib/types.ts` — all TypeScript interfaces (single source of truth for entity shapes)
- `src/lib/mock-data.ts` — seed data for 76 units at Aperito Tower
- `src/lib/api/supabase-sync.ts` — all Supabase CRUD operations (`dbAddLease`, `dbUpdateUnit`, etc.)
- `src/lib/supabase.ts` — Supabase client singleton

### Auth

`src/stores/auth-store.ts` (Zustand + `persist` → `localStorage` key `smart-k-auth`) handles authentication. Currently uses hardcoded demo credentials (temporary); Supabase Auth migration is pending. Three roles: `super_admin`, `admin`, `staff`.

### i18n

`src/stores/lang-store.ts` (persisted to `smart-k-lang`) stores the current language (`ko`/`en`/`fil`) and a flat translation map. Use the `useT()` hook (or equivalent) to access translation strings — never hardcode user-facing text in a single language.

### UI Conventions

- `cn()` from `src/lib/utils.ts` (clsx + tailwind-merge) for conditional class composition
- `src/components/ui/dialog.tsx` — reusable `Dialog` and `ConfirmDialog`
- `src/components/ui/toast.tsx` — toast notifications
- Lucide React for all icons
- Status colors: green = occupied/paid/active, red = vacant/overdue/urgent, amber = pending/expiring

## Domain Model

Key entities and their relationships:
- **Building → Unit** (1:many) — a unit has a `status`: `occupied | vacant | maintenance`
- **Unit → Lease** (1:active) — one active lease per unit; `terminateLease` sets unit back to `vacant`
- **Lease → Tenant** (many:1) — lease holds `tenant_id`; tenant has nationality, ID docs, emergency contacts
- **Lease → Payment** (1:many) — monthly rent + management fee + deposit payments
- **Unit → MaintenanceRequest** (1:many) — repair tickets with priority and status workflow
- **Unit → UtilityCheck** (1:many) — electricity/water readings at 15-day intervals; `is_emergency` flag triggers alerts
- **Unit → MonthlyVisit** — monthly welfare checks (currently local-only, not synced to DB)
- **FacilityInspection** — quarterly/semi-annual building-wide audits (local-only)

Payments support: cash, GCash, bank transfer, and **stablecoin** (wallet address + tx hash).

Currency: PHP base; KRW conversion at 24.5 rate. Rent range: PHP 35,000–55,000/month.

## Key Files

| File | Purpose |
|------|---------|
| `src/lib/types.ts` | All entity interfaces |
| `src/lib/api/store.ts` | Global Zustand store + mutation actions |
| `src/lib/api/supabase-sync.ts` | All DB write operations |
| `src/lib/mock-data.ts` | Seed data (76 units) |
| `src/lib/utils.ts` | `cn()`, currency/date formatters, color helpers |
| `src/lib/ai/anomaly-detector.ts` | Utility anomaly detection + predictive maintenance |
| `src/stores/auth-store.ts` | Auth state (persisted) |
| `src/stores/lang-store.ts` | Language/translations (persisted) |
| `src/app/(admin)/layout.tsx` | Auth guard + data bootstrap |
