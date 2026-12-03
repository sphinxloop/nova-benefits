# Nova Benefits · Employee self-verification

> **Demo:** all employee data is fictional. Client names are text only.

Before HR sends the group health insurance census to Nova, employees open one link on their phone and check their own details: name, date of birth, gender, and the family members on their cover. They fix what's wrong and add anyone missing. HR then downloads a clean, corrected file, and Nova's ops team watches progress across clients live.

The tool only collects **name, date of birth, gender and relation**. It never asks about health conditions, medications, medical history, or for free-text notes.

## The three routes

| Route | For | What it does |
|---|---|---|
| `/verify/[client]` (e.g. `/verify/plum`) | Employees, on a phone | Three steps: **Start → Check → Done**. `/verify` on its own picks a random client (or the one this browser already has an employee for). |
| `/hr/[client]` (e.g. `/hr/plum`) | The client's HR team | % verified, pending count, errors fixed by type, team leaderboard, live activity feed, employee list with old → new values, **Download clean file** (CSV), **Reset demo**. |
| `/` | Nova ops | All three clients (Plum, Loop Health, Pazcare): % verified ring, verified / total, errors fixed, days to 1 Apr 2027, overall totals, and **Copy employee link** on each card. |

### The employee flow
1. **Start:** "Hi Priya 👋", a countdown to cover starting on 1 Apr 2027, and team-level social proof ("78% of your Sales team has already checked"). Social proof shows counts only, never colleagues' names.
2. **Check:** one card per person (you first, then each dependent). Every field has **✓ Looks right** / **✎ Fix it** with inline validation. The last screen asks *"Is anyone missing?"* and has **+ Add a dependent** (spouse, child or parent).
3. **Done:** confetti, "You're #34 in Sales to verify", the team's progress bar animating from its old % to its new one, and **Nudge a teammate** (a pre-filled WhatsApp message with the link). There's also a **Not you? Try another employee** link.

Validation runs in the browser and again in the database:
- A date of birth can't be in the future.
- A child must be under 26.
- There can be at most one spouse (and at most two parents).
- The employee and their spouse must be 18 or older.
- Names can only contain letters, spaces, `'` and `-`.

## How the claim works (one link, a new employee per visitor)

The same link goes to many people. Each new visitor gets a different fictional employee, and a refresh brings back the same one.

1. On first visit the browser asks `GET /api/me`. With no token yet, it calls **`POST /api/claim {client}`**.
2. The route calls the Postgres function **`claim_employee(slug)`**, which, in one transaction:
   - releases claims older than **30 minutes** that were never verified back to the pool;
   - picks one `pending`, unclaimed employee with `FOR UPDATE SKIP LOCKED`, so two visitors arriving together can't get the same person;
   - sets `claim_token` (a random uuid), `claimed_at` and `status = 'claimed'`, and returns the employee with their dependents;
   - if the pool is empty, **generates a new employee with 1–2 planted errors**, so the link never breaks.
3. The token is stored in **localStorage and an httpOnly cookie**. Later visits call `GET /api/me` with it and get the same employee back.
4. **`POST /api/verify {token, changes}`** calls `verify_employee()`. In one transaction it saves the edits, writes **one `corrections` row per changed field**, adds new dependents, and sets `status = 'verified'` and `verified_at = now()`.
5. The server then sends a **Supabase Realtime broadcast** on channel `client:{slug}` containing only `{first_name, team, action, counts}`. The HR view and the Nova dashboard subscribe to it, so they update within about a second without a refresh. Tables are never streamed (no `postgres_changes`).

"Not you?" releases the current claim (if it isn't verified) and claims another employee.

## Resetting the demo

- **In the app:** open any HR view (e.g. `/hr/plum`) → **Reset demo** → confirm.
- **In SQL:** `select reset_demo();`

Both restore the seeded state for all three clients. Open employee links then get a fresh employee.

## The clean file

**Download clean file** returns a CSV with one row per person, each employee followed by their dependents, holding current values:

`emp_code, client, team, person_type, relation, first_name, last_name, dob, gender, status, verified_at, is_new, changed_fields`

`changed_fields` lists which fields the person corrected (e.g. `dob; last_name`), or `new_dependent` for someone the employee added. Values that could be read as spreadsheet formulas are escaped.

## Data and security

- **One migration:** [`supabase/migrations/20261203000000_init.sql`](supabase/migrations/20261203000000_init.sql) holds the schema, all functions and the seed.
- **Tables:** `companies`, `teams`, `employees`, `dependents`, `corrections`.
- **RLS is on for every table, with no policies.** The `anon` and `authenticated` roles have no table or function grants. Every read and write goes through Next.js route handlers using the secret (service-role) key, which lives in [`lib/supabase/server.ts`](lib/supabase/server.ts) and is marked `server-only`.
- **The browser** only uses the publishable key to *listen* to broadcasts.
- **Employees only ever see their own record.** The token is the only way to load it.
- **No analytics or trackers.**

### Seed (deterministic, rebuilt by `reset_demo()`)
- **200 fictional employees:** Plum 80, Loop Health 70, Pazcare 50, in 4–5 teams each (Engineering, Sales, Ops, Finance, People).
- **Names:** Indian first and last names drawn from curated regional lists; no real people. Families share a surname and never share a first name.
- **Ages:** employees are 22–58, with spouses, children and parents of sensible ages.
- **Already verified:** 78% / 64% / 52% per client, with teams between 40% and 90%. `verified_at` is spread over the last 5 days, and each verified record has matching `corrections` rows, so "errors fixed by type" and the leaderboard look lived-in.
- **Planted errors:** every pending employee has **1–2** to catch:
  - date of birth off by a year, or day and month swapped;
  - a misspelt surname;
  - wrong gender;
  - a wrong dependent date of birth;
  - a missing spouse or child, which isn't stored anywhere; the employee adds them.
- **Reproducible:** the generator uses hashes of the employee number instead of `random()`, so every reset rebuilds the same people.

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind v4 · shadcn/ui (Base UI) · Framer Motion · Supabase (Postgres + Realtime Broadcast) · canvas-confetti · lucide-react · Vercel.

## Design notes

- **Mobile first, designed at 390px:**
  - tap targets of 44px or more;
  - a sticky bottom CTA on every employee screen;
  - safe-area padding and no horizontal scroll.
- **On desktop:** the employee flow is a centred phone-width card, and the dashboards use a responsive grid.
- **Feedback for every interaction:** spring tap-scale (0.97), check-marks that draw themselves, slide/fade between screens, animated counters and progress rings, skeleton loaders (no spinners), toasts, confetti, and `navigator.vibrate(10)` where supported.
- **Reduced motion:** all of this follows the device's reduced-motion setting.
- **Static first paint:** `/verify`'s static text renders on the server, so the page paints immediately while the claim loads.

## Running locally

```bash
npm install
# .env.local needs:
#   NEXT_PUBLIC_SUPABASE_URL
#   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY   (or NEXT_PUBLIC_SUPABASE_ANON_KEY)
#   SUPABASE_SECRET_KEY                    (or SUPABASE_SERVICE_ROLE_KEY)
npm run dev
```

To set up a new Supabase project, run the migration file in the SQL editor (or `supabase db push`); it seeds the data too.

## Checked before hand-off

- **Claim:** two visitors on the same link get different employees; a refresh returns the same one; an unknown token gets a fresh claim.
- **Broadcast:** a submit reaches a subscribed dashboard in about 0.5s, carrying only `first_name, team, action, counts`.
- **Validation and double submits:** a future date of birth, a child of 26 or older, a second spouse and a non-letter name are all rejected. Submitting twice is idempotent.
- **CSV:** it contains the corrected values and `changed_fields` / `new_dependent`.
- **Reset** restores the exact seed.
- **No public access:** the public key can't read tables or call functions (`42501`).
- **Lighthouse (mobile, local production build):** `/verify` scored 93–99 on performance and 100 on accessibility and best practices.
