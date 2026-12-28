@AGENTS.md

# Muscle Memory

A personal fitness tracker: workouts (strength and cardio), body weight,
measurements, and daily nutrition totals; progress photos later. One user
for now, but every user-owned row has a `userId` and every query filters on
it, so more users need no migration. Used mostly on a phone at the gym
(mobile first, an installable PWA later); desktop is for charts. Hosted on
Vercel with Supabase Postgres (separate preview and production projects);
GitHub Actions deploys, as the README's Deployment section describes.

The roadmap, data model, and phases are in the plan Fabio approved; the
current phase is noted in the README.

## Done means `npm run check` passes

`npm run check` runs lint, format check, typecheck, unit tests, and the
page-level a11y tests. Nothing is finished while it fails. The hooks in
`.claude/` enforce this (lint after each edit, `check` before a turn ends)
and CI runs the same steps on every PR.

When a check fails, fix the cause. Never disable a lint rule, weaken or
delete a test, or edit lint/test config or the hooks to get past it.

## Workflow

- Git rules are global, in `~/.claude/CLAUDE.md`: ask before every
  commit, push, or PR; never push to `main`; small commits in
  guild-manager's style.
- Prefer well-known libraries over custom code for solved problems.

## Architecture

- **Next.js 16**, App Router, `cacheComponents` on. Read the guide in
  `node_modules/next/dist/docs/` before using an API (see AGENTS.md).
- **PostgreSQL 17** locally via Docker Compose (`npm run db:up`, host port
  5434). **Prisma 7** with the `pg` driver adapter.
- Folders:
  - `app/`: routes and the root layout.
  - `components/<feature>/`: one component per file; shared ones go in
    `components/ui/`.
  - `lib/`: code safe to run anywhere (site identity, fonts, theme, and
    later units and e1RM math). `lib/auth/`: the browser auth client,
    redirect helpers, and sign-in error wording.
  - `server/`: server-only code. `server/db/client.ts` exports the single
    `db` client; `server/env.ts` validates env vars with the Zod rules in
    `server/env-schema.ts`;
    `server/auth/`: Better Auth's config, the email allowlist, and
    `getSession()` / `requireSession()`. Feature code goes in
    `server/<feature>/{queries,actions,schema}.ts`.
  - `prisma/`: the schema and migrations, read by the Prisma CLI.
  - `test/vitest/`: Vitest support. `test/e2e/`: Playwright specs.

## Conventions

### Code style

- Components are named exports, typed arrow consts with a separate props
  type: `export const Thing: FC<ThingProps> = ({ label }) => { ... }`.
  Plain `FC` when there are no props. Framework files (`page.tsx`,
  `layout.tsx`, ...) keep `export default function`.
- Braces on every `if` and loop, even one-liners. Arrow functions with a
  multi-line body use a block and an explicit `return`.
- Import types with `import type`.

### Styling

- Use the design tokens in `app/globals.css` (`bg-background`,
  `text-muted`, `border-border`, `bg-surface`, `text-accent`,
  `bg-accent text-on-accent`, `text-danger`, ...). Never a raw hex value
  or a Tailwind palette color.
- Dark mode is `data-theme="dark"` on `<html>`, set before first paint by
  the script in `lib/theme.ts`.
- `app/theme-contrast.test.ts` checks every text/background token pair is
  at least 4.5:1 in both themes. Add a pair when a new combination appears.
- Mobile first: tap targets at least 44px tall (`min-h-11`).
- Every `<Suspense>` fallback is a skeleton shaped like what it replaces:
  a `<Thing>Skeleton` component next to `<Thing>`, built on
  `components/ui/LoadingSkeleton` (token colors, a "Loading …" status for
  screen readers), with its own axe test.
- A component used by only one feature lives in that feature's folder
  (e.g. the sun and moon icons in `components/theme/`).

### Accessibility (WCAG 2.1 AA)

- ESLint runs the full jsx-a11y strict ruleset with zero warnings allowed.
- Every component gets a `vitest-axe` test asserting no violations.
- Every page is listed in `test/e2e/routes.ts`, so Playwright runs axe on
  it in both themes and at 320px wide, signed out and signed in.

### Tests

- Unit and component tests sit next to their code as `*.test.ts(x)`
  (Vitest, jsdom, Testing Library).
- Page tests are `test/e2e/*.spec.ts` (Playwright, against a production
  build). They run against `muscle_memory_test` with the settings in
  `test/e2e/env.ts` (global setup creates, migrates, and empties it).
  For signed-in pages use `signInAsNewUser(context)` from
  `test/e2e/test-auth.ts`; never add Better Auth's `testUtils` plugin to
  `server/auth/config.ts`.
- Tests never complete a Google sign-in. Signed-in tests use
  `signInAsNewUser`; tests that press "Continue with Google" stop the
  browser at accounts.google.com (`page.route`) and call
  `useOwnClientAddress(context)` first: Better Auth rate-limits
  `/api/auth/sign-in/*` per address, and parallel tests share one.
- New routes go in `test/e2e/routes.ts` (public, protected, or
  signed-out-only), so every page gets axe and reflow checks.
- A new check must be seen failing once: break the code, watch it fail,
  restore it.

### Server code and data

- Any module that touches the database, secrets, or `server/env.ts` starts
  with `import "server-only"`, so a client component importing it fails the
  build.
- Read env vars through `env` from `server/env.ts`, not `process.env`. Add
  new variables to `server/env-schema.ts` (with tests), to `.env.example`,
  to `test/e2e/env.ts`, and to CI's `env` when they're required there.
- Keep Zod schemas out of `"use client"` files: Zod adds about 27 KB
  gzipped to the browser bundle. Client code imports only the inferred
  types (`import type`).
- Store measurements in metric (kg, cm, m, seconds) as `Decimal`; convert
  only for display and input.
- Change the data model in `prisma/schema.prisma`, then run
  `npm run db:migrate -- --name what_changed`. Read the generated SQL
  (watch for `DROP` on renames), and commit it with the schema change.
  Never edit a migration that has been applied anywhere shared.
- Prisma is pinned to 7.x. 8.0 went stable on 2026-12-22; don't upgrade
  across a major without asking.

### Auth (Better Auth)

- Sign-in is Google only, through Better Auth's built-in provider: PKCE,
  with the ID token fetched straight from Google's token endpoint. No
  passwords are stored.
- Only addresses in `ALLOWED_EMAILS` get in: `allowOnlyEmails()` in
  `server/auth/allowlist.ts` is Better Auth's `user.validateUserInfo`
  gate, run on account creation, linking, and every Google sign-in, and it
  requires Google's `emailVerified`. Refusals return to
  `/sign-in?error=email_not_allowed`; `lib/auth/errors.ts` words them.
- On Vercel previews, Google sign-in goes through production with Better
  Auth's OAuth proxy (`server/auth/deployment.ts`): Google only returns
  to registered addresses, and each preview has a new one.
  `server/auth/oauth-proxy.test.ts` runs the whole round trip against a
  fake Google; keep it passing when changing auth options.
- Sign-in requests are rate limited, with counters in the `rateLimit`
  table (in-memory counters don't work across serverless instances).
- **Every protected page, route handler, and server action checks the
  session on the server** with `requireSession()` (or `getSession()`) from
  `server/auth/session.ts`. `proxy.ts` only checks that a cookie exists:
  it's an early redirect, never the security.
- A new protected section goes in both `proxy.ts`'s `matcher` and
  `protectedRoutes` in `test/e2e/routes.ts`.
- Return addresses (`callbackURL`) go through `safeCallbackPath()` from
  `lib/auth/redirect.ts`: paths on this site only.
- Fields on Better Auth's tables need **both** the config
  (`server/auth/config.ts`) and `schema.prisma` to agree. Extra fields are
  user-settable unless `input: false`.
- Regenerating Better Auth's models: its CLI (`npx auth generate`) can't
  load `server-only` files. Generate from a temporary config with the same
  schema-relevant options (adapter, `socialProviders`, `rateLimit`,
  plugins) and no server imports, into a scratch file, then copy the models
  over. Keep the extra `@@unique([providerId, accountId])` on `Account`.

## Scaffold reference

The setup follows the `scaffold-new-app` skill
(`~/.claude/skills/scaffold-new-app/`). When a convention here changes,
update the skill too.
