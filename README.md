# Muscle Memory

A personal fitness tracker: workouts, body weight, measurements, and
nutrition totals. Mobile first.

**Status:** Phase 0 (scaffold, Google sign-in, and hosting). Next: exercise
library and workout logging. Hosting: Vercel with Supabase databases; see
[Deployment](#deployment).

## Requirements

- Node.js 22 (the version in `.nvmrc`; `nvm use` picks it up)
- Docker, for the local PostgreSQL database

## Setup

```sh
npm install                 # also generates the Prisma client
cp .env.example .env.local  # local settings; .env.local is never committed
npm run db:up               # start PostgreSQL in Docker (port 5434)
npm run db:deploy           # create the tables (apply the migrations)
```

Then fill in `.env.local` (each variable has a comment in `.env.example`):

1. **`BETTER_AUTH_SECRET`**: generate one with `npx auth secret` or
   `openssl rand -base64 32`.
2. **`GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`**: create an OAuth client
   in [Google Cloud Console](https://console.cloud.google.com/):
   1. Create (or pick) a project, then open **Google Auth Platform**.
   2. **Branding**: app name "Muscle Memory" and your email.
   3. **Audience**: External. While the app is in "Testing", add your
      Google address under **Test users**; only listed users can sign in.
   4. **Clients → Create client**, type **Web application**:
      - Authorized JavaScript origin: `http://localhost:3000`
      - Authorized redirect URI:
        `http://localhost:3000/api/auth/callback/google`
      - For the hosted app, also production's address as an origin, and
        `https://musclememory-umber.vercel.app/api/auth/callback/google`
        as a redirect URI. Previews need no entry: they sign in through
        production (see [Deployment](#deployment)).
   5. Copy the client ID and secret into `.env.local`.

   The app asks only for your name, email, and profile picture (the
   `openid email profile` scopes), which Google doesn't review.

3. **`ALLOWED_EMAILS`**: the Google address you'll sign in with.
   Comma-separate several. Anyone else is turned away at sign-in.

```sh
npm run dev                 # http://localhost:3000
```

The app refuses to start while a variable is missing or malformed, and says
which one.

Run `npx playwright install chromium` once before the page tests. They use
their own database, `muscle_memory_test`, in the same Postgres: it's created
and migrated automatically and emptied at the start of each run, so your dev
data is never touched. They never sign in to Google, so they don't need
real Google credentials.

## Scripts

| Script               | What it does                                                |
| -------------------- | ----------------------------------------------------------- |
| `npm run dev`        | Start the development server                                |
| `npm run build`      | Build for production                                        |
| `npm start`          | Serve the production build                                  |
| `npm run check`      | Everything below that must pass before work is done         |
| `npm run lint`       | ESLint, including the strict accessibility rules            |
| `npm run format`     | Format all files with Prettier (`format:check` only checks) |
| `npm run typecheck`  | Generate Prisma and route types, then run TypeScript        |
| `npm test`           | Unit and component tests (Vitest); `test:watch` reruns      |
| `npm run test:a11y`  | Page tests in a real browser (Playwright + axe)             |
| `npm run db:up`      | Start the database and wait until it's ready                |
| `npm run db:migrate` | Create and apply a migration, then regenerate the client    |
| `npm run db:deploy`  | Apply existing migrations (for hosted databases)            |
| `npm run db:studio`  | Browse the database in Prisma Studio                        |

Stop the database with `docker compose stop`. Its data stays in a Docker
volume until you run `docker compose down -v`.

## Deployment

GitHub Actions deploys to Vercel (`.github/workflows/ci.yml`); Vercel's own
Git deployments are off. After the checks pass:

- **Pull requests** (not drafts or forks) apply the migrations to the
  preview database and deploy a preview. The pull request links to it
  under "View deployment"; Vercel asks you to sign in to Vercel first.
- **Merges to `main`** wait for approval in the `production` environment,
  then apply the migrations to the production database and deploy
  production: <https://musclememory-umber.vercel.app>.

After each deploy, the job loads `/api/health`, which answers 200 only
when the app can reach its database, and fails if it doesn't load: a
wrong `DATABASE_URL` fails the deploy rather than sign-in. To get past
the login wall on previews, the Vercel CLI uses the project's
"Protection Bypass for Automation" secret (Vercel → Settings →
Deployment Protection), which it created on the first preview deploy;
rotate it there if needed. A failed Vercel build's log appears in the
job's log.

Vercel builds the app itself, in Washington, D.C. (`iad1`, set in
`vercel.json`); the databases are two Supabase projects in
`ca-central-1`, `muscle-memory-preview` and `muscle-memory-production`,
with the Data API off. Free Supabase projects pause after about a week
unused: restore the preview one from the Supabase dashboard if a preview
deploy can't reach it.

### Where each setting lives

Vercel project → Settings → Environment Variables (all Sensitive):

| Variable                      | Production                                | Preview                                  |
| ----------------------------- | ----------------------------------------- | ---------------------------------------- |
| `DATABASE_URL`                | production transaction pooler (port 6543) | preview transaction pooler               |
| `BETTER_AUTH_SECRET`          | its own                                   | a different one                          |
| `BETTER_AUTH_URL`             | `https://musclememory-umber.vercel.app`   | **unset**: previews use Vercel's address |
| `GOOGLE_CLIENT_ID`, `_SECRET` | the Google client                         | the same                                 |
| `ALLOWED_EMAILS`              | your Google address                       | the same                                 |
| `OAUTH_PROXY_SECRET`          | shared secret                             | **the same** shared secret               |
| `OAUTH_PROXY_PRODUCTION_URL`  | unset                                     | `https://musclememory-umber.vercel.app`  |

"Automatically expose System Environment Variables" must stay on:
previews read their address from `VERCEL_URL` and `VERCEL_BRANCH_URL`.

GitHub → Settings → Environments, `preview` and `production`, each with
its own secrets:

- `DIRECT_URL`: that database's session pooler (port 5432), used only to
  apply migrations.
- `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`.

`production` has you as required reviewer and accepts only `main`.

### Sign-in on previews

Google returns only to registered addresses, and every preview has a new
one. So a preview sends Google to production, which exchanges Google's
code and passes the profile back to the preview, sealed with
`OAUTH_PROXY_SECRET` and valid for 60 seconds. The preview applies
`ALLOWED_EMAILS` and keeps the user and session in its own database (see
`server/auth/deployment.ts`).
