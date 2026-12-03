# Nova Benefits · Employee Self-Verification

> **Demo:** all employee data is fictional.

A working prototype for Nova Benefits, an Indian group health insurance broker. Before HR sends the insurance census to Nova, employees open one link on their phone, check their own details (name, date of birth, gender), fix anything that's wrong and add missing dependents. HR gets a clean corrected file, and Nova's ops team watches progress across clients in real time.

The tool only ever collects **name, date of birth, gender and relation**. It asks for no health information of any kind.

## The three routes

| Route | Who it's for | What it does |
|---|---|---|
| `/` | Nova ops | Progress across clients (Plum, Loop Health, Pazcare): % verified, errors fixed, days left until cover starts on 1 Apr 2027. Each client card has a "Copy employee link" button. |
| `/hr/[client]` | Client HR team | Header stats, team leaderboard, live activity feed, employee list with old → new values, **Download clean file** (CSV) and **Reset demo**. |
| `/verify/[client]` | Employees (mobile-first) | A 3-step flow (hook → check → done) for confirming or fixing your own record and adding dependents. `/verify` picks a random client. |

## How the claim works

The link is shared with lots of people, so each new visitor has to get a different fictional employee:

1. On the first visit the browser calls `POST /api/claim {client}`.
2. The server calls the Postgres function `claim_employee(slug)`. It locks one `pending`, unclaimed employee (`FOR UPDATE SKIP LOCKED`), gives it a random `claim_token`, marks it `claimed` and returns it with its dependents.
3. The token is saved in `localStorage` and an httpOnly cookie. Refreshing the page calls `GET /api/me` and brings back the same employee.
4. Claims that go 30 minutes without being verified are released back to the pool.
5. If the pool is empty, the function generates a new employee with 1–2 planted errors, so the link always works.
6. `POST /api/verify` saves the edits, writes one `corrections` row per changed field, marks the employee `verified`, and sends a Supabase Realtime **broadcast** on `client:{slug}`. The broadcast carries only first name, team, action and counts. The dashboards subscribe to this broadcast and update without a refresh.

## Stack

Next.js (App Router) · TypeScript · Tailwind · shadcn/ui · Framer Motion · Supabase (Postgres + Realtime Broadcast) · canvas-confetti · lucide-react. Deployed on Vercel.

## Security model

- Row Level Security is on for every table, and there are **no anon policies**.
- All reads and writes go through Next.js route handlers using the service role key, which is used only on the server.
- Employees only ever see their own record. Social proof shows team-level counts, never colleagues' names or details.
- No analytics or trackers.

## Environment variables

Set these in Vercel (Project → Settings → Environment Variables) and, for local development, in `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

## Database

The schema, the functions (`claim_employee`, `reset_demo`) and the seed are in `supabase/migrations/`. The seed is deterministic: 200 fictional employees (Plum 80, Loop Health 70, Pazcare 50), with a different share already verified at each client and planted errors for employees to catch.

## Local development

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Resetting the demo

- **From the app:** open any HR view (`/hr/plum`) → **Reset demo** → confirm.
- **From SQL:** `select reset_demo();`

Both restore the original seeded state.
