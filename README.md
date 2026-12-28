# Muscle Memory

A personal fitness tracker: workouts, body weight, measurements, and
nutrition totals. Mobile first.

**Status:** Phase 0 (scaffold and Google sign-in). Next: exercise library
and workout logging. Hosting: Vercel with a Supabase database.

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
