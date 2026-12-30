# ApplyAtlas Design System (`DESIGN.md`)

## Aesthetic World
**Editorial Precision Utility** — a warm alabaster/ink paper-and-instrument palette with high legibility for long-form resumes, side-by-side diffs, and international visa checklists, paired with a cohesive dark studio theme.

## Modes
- **Persuade (`/`):** Editorial serif display typography (`Instrument Serif`), asymmetric hero + live Progressive Onboarding workbench, concrete before/after diff proof, restrained hierarchy.
- **Operate (`/dashboard`, `/jobs`, `/profile`, `/applications`, `/applications/[id]`, `/opportunities`, `/opportunities/[id]`, `/settings`):** Single crisp sans-serif (`Plus Jakarta Sans`) on fixed rem steps, tabular monospace (`IBM Plex Mono`, `tabular-nums`) strictly for scores, quotas, deadlines, and technical metadata.

## Core Tokens (`apps/web/src/app/globals.css`)
| Token | Light | Dark | Role |
|---|---|---|---|
| `--bg-canvas` | `#f8f6f1` | `#111316` | Page background |
| `--bg-surface` | `#ffffff` | `#171a1f` | Primary panels and cards |
| `--bg-rail` | `#f1eee7` | `#13161a` | Left navigation rail & Kanban lanes |
| `--border-hairline` | `#e2ddd3` | `#272c35` | Subtle panel separators |
| `--ink-primary` | `#14161a` | `#f0ede7` | Primary text |
| `--ink-secondary` | `#4a515d` | `#b1b8c3` | Secondary text (>= 7:1 contrast) |
| `--accent` | `#14534b` | `#3ea698` | Primary actions & active selection |
| `--success-ink` / `--success-bg` | `#165e32` / `#ebf7ef` | `#72d699` / `#13281c` | Accepted diffs, Local PK, Strong Fit |
| `--warn-ink` / `--warn-bg` | `#8c4508` / `#fdf4e5` | `#f1b866` / `#2b2011` | Honest "Things to Consider", Unclear, Follow-ups |
| `--danger-ink` / `--danger-bg` | `#9b2626` / `#fceeee` | `#f18c8c` / `#2c1617` | Diff removals, Work Permit Required, Errors |

## Impeccable Craft Floor Enforced
- Full hairline borders + subtle semantic tints (never one-sided colored left-border bars on rounded boxes).
- Zero eyebrow/kicker labels above headings, zero gradient text, zero glassmorphism decoration, zero emoji icons (consistent `lucide-react` strokes).
- Skeleton loading states, actionable empty states, themed `::selection`, `caret-color`, `:focus-visible`, and `150–250ms` purposeful state transitions.
