# ADHD Ladder — Repository operating instructions

## Authority and delivery

- Follow platform and workspace controls, then the latest explicit instruction from the owner. Keep work within the approved scope. Report material contradictions and ask the owner to resolve open product decisions.
- The owner approves product rules, frontend conventions, backend design, acceptance and integration. Technical proposals cover the change, rationale, affected resources, risks and verification. Keep proposal, implementation, review and publication separate.
- Keep one objective per commit. The owner performs Git writes. Use Conventional Commits and submit the academic PR from `stage-fullstack` to `main`. Academic acceptance and owner authorization are required for merge.
- Start from the local tree. Inspect the affected modules, consumers and tests. Internal notes, design references and installed skills can provide context when available. Use source, tests and the [TripleTen E2 checklist](docs/Etapa_2_checklist.md) on a clean clone.
- Get explicit authorization for migrations, remote database operations, schema and production changes, destructive operations, credential rotation and tools outside scope. Keep secrets in local environment variables, outside Git, client code and logs. `VITE_` variables are public configuration.

## Product and maintenance

- `client/` uses React, React Router, Vite and TypeScript. `server/` uses Node.js, Express, TypeScript and Mongoose with MongoDB Atlas. Use the npm workspace commands at the root. Preserve the development proxy, JSON error handler and public `GET /api/healthz`.
- Keep pages in `client/src/pages/` and shared UI in `client/src/components/`. Preserve the accepted frontend, [palette](docs/design/paleta-colores.md), CSS, tokens and application assets. Verify semantic controls, focus and responsive layout from 320 px where relevant.
- Keep session state in `AuthProvider` and navigation in the route guards. Guests see Landing at `/`. Signed-in users see Life at `/` and `/life`. Restore sessions through the API and clear invalid JWTs. Life, Activities, Learning and Health must support direct access regardless of mount order.
- Use typed API clients and shared account-scoped state. Keep drafts and menus local. Confirm mutations with the server, preserve failed drafts and reconcile unknown results before retrying. Check late responses, account changes, loading, errors and retries. Keep date, progress, Health and streak calculations in pure functions.

| Area | Contract |
|---|---|
| Progress | The server derives the day from the account time zone fixed at registration. Use the shared Progress snapshot. Today counts checks in the open day and Total includes closed days. Verify Life sums, the active-card denominator, the day boundary and reopening after a gap. Close days atomically on demand and reject stale-day writes. |
| Cards | Seed three cards per ladder once and keep one to four active cards. Normalize titles. An effective rename clears today's check and an equivalent title preserves it. Deletion preserves closed totals. Escape and outside dismissal preserve drafts, Cancel discards them and valid Submit confirms. |
| Health and streak | Health is independent of Progress and its writes coordinate with closure. Verify four levels, yellow at registration, decay without interaction, explicitly unchecked goals and logical expiry. Health adds zero steps. Share status with Life and base streaks on closed days. |
| Auth and persistence | Validate input at runtime, hash passwords, use expiring JWTs, limit signup and signin requests, and authorize ownership on the server. Verify redirects, restoration, logout, two-account isolation, negative responses and persistence. |
| Daily quote | [The server fetches DummyJSON](server/src/services/fetch-random-quote.ts) and keeps one current quote per account. Apply logical expiry using the account day. Verify loading, error, retry and persistence. |

## Verification and academic release

- Check the authorized behavior, direct consumers and regressions. For code changes run the applicable tests, `npm run build`, `npm run lint` and `npm run format:check`. For documentation check links and consistency. Review `git diff --check` in either case.
- Verify the public frontend, API and database, HTTPS, the real CORS origin, SPA refresh and the setup and public URLs in `README.md` before academic delivery. The E2 target is December 11, with an absolute deadline of December 14, 2026.
- Report changes, checks, results, limits and Git state in Spanish. Give the owner a reproducible check with its expected result before manual acceptance. Record objective evidence in the internal plan when available.
