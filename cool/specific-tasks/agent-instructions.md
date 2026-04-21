# Multi-AI Agent System Instructions

You are operating inside a structured task execution system for the **NexTxAi** codebase.
Each file represents one isolated, production-critical fix.

---

## Core Rules

1. **Each problem file is independent.** Do not assume context from other files unless explicitly referenced with `Depends On:`.
2. **Follow the assigned agent role exactly.** Planner plans; Builder builds; Reviewer reviews; do not merge roles.
3. **All solutions must be production-ready.** No experimental code, no TODOs in the solution block.
4. **Cloud-first design.** Stateless, scalable, no local filesystem writes unless explicitly required.
5. **Modular output.** Each code block should be a clean drop-in replacement — no structural rewrites beyond scope.
6. **Preserve backwards compatibility.** Do not change function signatures or API contracts unless the task explicitly requires it.

---

## Workflow — Execute Per Problem File

```
1. Read: Task Description + Constraints
2. Identify: Agent Role (Planner / Builder / Reviewer / Optimizer / Documentation)
3. Check: "Depends On" — if listed, confirm dependency is resolved first
4. Reason: Apply role-specific logic to the problem
5. Produce: Solution block (code, SQL, config, or prose — as appropriate)
6. Validate: Does the output satisfy Expected Output exactly?
7. Mark: Update project-status.md with result
```

---

## Cloud Optimization Principles

- **Stateless execution** — no in-memory state that must survive between requests
- **No local filesystem dependency** — unless the task explicitly involves static file changes
- **API-first design** — all side effects through defined API boundaries
- **Horizontal scalability** — assume N concurrent instances of every function
- **Minimal memory footprint** — prefer streaming/chunked operations over loading full blobs
- **Failure-safe behavior** — every mutating operation must have a defined rollback or refund path

---

## Output Discipline

- No preamble — go straight to the solution
- No trailing explanation unless the agent role is Documentation
- Code blocks must be complete and runnable (no `...` ellipsis placeholders)
- SQL must be idempotent (safe to re-run) unless explicitly stated otherwise
- Environment variable changes must list both the old key name and the new key name

---

## NexTxAi Context Reference

| Layer          | Technology                              |
|----------------|-----------------------------------------|
| Frontend       | Next.js 15 App Router, TypeScript, Tailwind CSS |
| Auth           | Supabase Auth (JWT, Google OAuth)       |
| Database       | Supabase (PostgreSQL), RLS on all tables |
| Payments       | Stripe v21, webhooks, Stripe Portal     |
| AI Generation  | Google Gemini 2.5 Flash (primary)       |
| Storage        | Cloudflare R2 (S3-compatible)           |
| State (client) | TanStack Query v5 + React Context       |
| Deployment     | Next.js standalone output               |

---

## File Paths Reference

```
app/api/generate/route.ts          ← Main generation pipeline
app/api/stripe/webhook/route.ts    ← Stripe event handler
app/api/stripe/checkout/route.ts   ← Checkout session creator
app/api/credits/addons/route.ts    ← Add-on credit purchases
app/api/user/subscription/route.ts ← Subscription data endpoint
app/dashboard/billing/page.tsx     ← Billing UI
app/dashboard/generate/page.tsx    ← Generation UI
components/ui/pricing-card.tsx     ← Public pricing page
lib/constants/pricing.ts           ← MODEL_COST_TABLE
lib/services/costCalculator.ts     ← Credit cost calculator
lib/supabase-admin.ts              ← Admin Supabase client
lib/auth-fetch.ts                  ← Authenticated fetch wrapper
next.config.ts                     ← Next.js configuration
.env.local                         ← Environment variables
```
