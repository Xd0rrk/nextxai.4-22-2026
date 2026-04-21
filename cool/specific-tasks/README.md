# NexTxAi — Multi-Agent Task Execution System

## What This Is

This folder is a structured, file-based orchestration layer for fixing the critical issues identified in the **NexTxAi Full-Stack System Audit**. Each `problem-x.md` file is a self-contained, cloud-optimized task assigned to a specific AI agent role.

## How It Works

```
cool/
├── specific-tasks/
│   ├── README.md               ← You are here
│   ├── agent-instructions.md   ← Agent operating rules
│   ├── problem-1.md            ← Fix: Gemini API key exposure
│   ├── problem-2.md            ← Fix: Agency plan DB constraint
│   ├── problem-3.md            ← Fix: Billing page credit mismatch
│   ├── problem-4.md            ← Fix: Broken /dashboard/presets route
│   ├── problem-5.md            ← Fix: Free-user credit display bug
│   ├── problem-6.md            ← Fix: Generate page cost preview
│   ├── problem-7.md            ← Fix: Multi-model routing pipeline
│   └── problem-8.md            ← Fix: R2 image domain + dependency cleanup
└── project-status.md           ← Live progress tracker
```

## Problem → Audit Issue Mapping

| File          | Audit Issue                              | Priority |
|---------------|------------------------------------------|----------|
| `problem-1.md`| `NEXT_PUBLIC_GEMINI_API_KEY` exposed     | 🔴 Critical |
| `problem-2.md`| Agency plan DB CHECK constraint broken  | 🔴 Critical |
| `problem-3.md`| Billing page shows stale credit numbers | 🟡 Major |
| `problem-4.md`| `/dashboard/presets` is a 404           | 🔴 Critical |
| `problem-5.md`| Free user credit balance shows 0        | 🟡 Major |
| `problem-6.md`| Generate page cost always shows 1 credit| 🟡 Major |
| `problem-7.md`| All models route to Gemini (premium inactive) | 🟡 Major |
| `problem-8.md`| R2 domain + dead dependencies cleanup   | 🟢 Minor |

## Execution Order

Run problems in numeric order — some have dependencies:

1. → 2 → 3 → 4 (independent)
5 → 6 (dependent: fix data source before display)
7 (independent, requires external API keys)
8 (independent, cleanup last)

## Agent Roles Used

| Role          | Responsibility                                |
|---------------|-----------------------------------------------|
| Planner       | Breaks task into steps, defines approach      |
| Builder       | Writes code / SQL / config changes            |
| Reviewer      | Checks correctness, edge cases, regressions   |
| Optimizer     | Cloud readiness, performance, modularity      |
| Documentation | Final clean explanation of what was done      |
