# ADHD Ladder

![ADHD Ladder. Small steps. Meaningful progress. A character stands beside an illustrated green staircase.](client/public/portfolio-banner.png)

Build habits, organize daily activities and develop new skills, one step at a time.

**[Open the live app](https://adhd-ladder.vercel.app)** · [API base URL](https://adhd-ladder-api.onrender.com/api) · [API health check](https://adhd-ladder-api.onrender.com/api/healthz)

[![CI](https://github.com/28Dara/project-adhd-ladder/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/28Dara/project-adhd-ladder/actions/workflows/ci.yml?query=branch%3Amain)
![Client: React and TypeScript](https://img.shields.io/badge/client-React%20%2B%20TypeScript-005c3c)
![Server: Node.js 24 and Express](https://img.shields.io/badge/server-Node.js%2024%20%2B%20Express-296a4a)

## The idea behind ADHD Ladder

When several routines compete for attention, deciding what to do next can take as much effort as doing it. ADHD Ladder grew out of the challenge of organizing everyday tasks and keeping up with them. Each ladder keeps the next steps visible and gives completed work a place to accumulate over time. The illustrated staircase, warm palette, and handwritten type make that idea visible throughout the app.
ADHD Ladder originated as the capstone project for TripleTen's Full-Stack Web Development program and was designed from the beginning to become part of my professional portfolio. Following academic approval, the project was further refined through code review, accessibility improvements, security enhancements, automated testing, and production infrastructure consolidation.

![Landing page with the staircase illustration and sign-up and log-in links](docs/portfolio/landing.webp)

## Meet the four ladders

### Life

See today's steps, the total from closed days, the current streak and Health status in one place. Reveal a quote of the day when you want one.

![Life dashboard showing daily steps, total steps, ladder summaries and a revealed quote](docs/portfolio/life.webp)

### Health

Check in on nutrition, sleep and movement. The four-level status appears here and in Life. Health can affect the streak and contributes zero steps.

![Health ladder showing four status levels and three checked goals](docs/portfolio/health.webp)

### Activities

Create, rename, check, uncheck and remove cards for everyday tasks. Today's tally reflects completed cards in the active list.

![Activities ladder with three cards and one completed step](docs/portfolio/activities.webp)

### Learning

Keep a separate list for skills and practice. Use the same card controls to adjust what you are working on and record each completed step.

![Learning ladder showing four cards, two completed steps and an open card menu](docs/portfolio/learning.webp)

## Engineering highlights

- **Atomic writes and bounded documents.** Registration creates the account and its initial progress in one transaction. Each activity and learning ladder holds one to four active cards embedded in a single `Progress` document. An atomic update can enforce ownership, the active day and card limits with stable card IDs. Deleting a card removes its current check and preserves closed-day totals.
- **Account-local days and concurrent writes.** The server uses the time zone saved at registration. It closes elapsed days on demand, folds their checks into totals, resets checks and updates the streak. A day token guards against stale writes, and a revision orders progress snapshots. Health and quotes have separate storage and expiry rules.
- **Account-scoped sessions.** The client stores an expiring JWT in `localStorage` and restores the session through the authenticated profile endpoint. Logout removes the token. The API hashes passwords with bcrypt, validates inputs, limits signup and signin requests, authorizes resources by account and restricts browser origins with CORS.
- **Loading, errors and retries.** Shared account state lets signed-in users open ladders directly. The UI shows loading and errors, supports retry on failed reads and preserves drafts when a mutation fails.
- **Tests and CI.** Node tests cover credential validation, daily closure, streaks and Health levels. GitHub Actions runs the project checks on pushes and pull requests targeting the configured branches.

## Architecture

### System overview

```mermaid
flowchart TD
    Browser["Browser · React Router and Fetch"]
    Web["Vercel · React and Vite client"]
    API["Render · Node.js and Express API"]
    DB[("MongoDB Atlas")]
    Quotes["DummyJSON · random quote"]
    Web -->|Serves the app and SPA rewrites| Browser
    Browser -->|HTTPS JSON requests| API
    API -->|Mongoose| DB
    API -->|Fetches when a new quote is needed| Quotes
```

The [client](client/) and [server](server/) share a lockfile through npm Workspaces. The [Vercel rewrite](client/vercel.json) serves client routes on a direct visit or refresh.

### Registration and automatic sign-in

```mermaid
flowchart TD
    Form["Client sends signup details and browser time zone"]
    Signup["POST /signup validates input and hashes the password"]
    Save["MongoDB transaction creates User and initial Progress"]
    Signin["Client calls POST /signin with the same credentials"]
    Token["API checks the password and issues an expiring JWT"]
    Profile["Client requests GET /users/me with the token"]
    Life["AuthProvider stores the session and routing opens Life"]
    Form --> Signup --> Save --> Signin --> Token --> Profile --> Life
```

The API requires at least eight characters for signup and at least six for sign-in. Both have a maximum of 72 UTF-8 bytes. Existing accounts with six- or seven-character passwords can still sign in with the same credentials.

### Daily progress lifecycle

```mermaid
flowchart TD
    Request["Progress access · resolve today in the account time zone"]
    Day{"Is the stored day current?"}
    Close["Close elapsed days in a transaction using the stored revision"]
    Open["Reset checks, rotate dayToken and advance revision"]
    Snapshot["Return current snapshot with dayToken and revision"]
    Write["Client sends X-Day-Token with a mutation"]
    Match{"Is the write for the active day?"}
    Stale["Reject the stale write"]
    Apply["Apply the update · effective card changes advance revision"]
    Request --> Day
    Day -->|No| Close --> Open --> Snapshot
    Day -->|Yes| Snapshot
    Snapshot --> Write --> Match
    Match -->|No| Stale
    Match -->|Yes| Apply
```

The client uses the shared Progress snapshot to discard older revisions. The server also coordinates Health writes with closure so streak calculations use the appropriate day.

## Getting started

Use **Node.js 24.x**, npm and a MongoDB deployment that supports transactions. From the repository root, install the pinned workspace dependencies.

```sh
npm ci
```

Copy [client/.env.example](client/.env.example) to `client/.env.local` and [server/.env.example](server/.env.example) to `server/.env`.

- `VITE_API_URL` is public. Use `/api` locally through Vite's proxy or the Render API base URL for the deployed frontend.
- `MONGODB_URI` is private. Include the database name in the connection string.
- `JWT_SECRET` is private. Generate at least 32 random bytes and encode them as text for the HS256 secret.
- `PORT` and `HOST` default locally to `3000` and `127.0.0.1`. On Render, use its assigned port and bind to `0.0.0.0`.
- `CLIENT_ORIGIN` accepts comma-separated exact origins. The local proxy works with it unset. Use `https://adhd-ladder.vercel.app` for the public demo.
- `TRUST_RENDER_FREE_PROXY` stays `false` by default. Enable it only for the supported Render Free deployment behind Cloudflare.

For a fresh project database, build the server and provision the collections and their unique, lookup and TTL indexes. Then start both workspaces.

```sh
npm run build --workspace server
npm run db:provision --workspace server
npm run dev
```

Open the URL printed by Vite, usually `http://localhost:5173`. The local API usually listens at `http://127.0.0.1:3000/api`. The process health check can respond even when MongoDB is unavailable.

Use `npm run dev:client` or `npm run dev:server` to run a single workspace. After building, use `npm run preview` to serve the built client or `npm run start --workspace server` to start the compiled API.

To test API calls in the client preview, set `VITE_API_URL` to an absolute API base URL such as `http://127.0.0.1:3000/api` before building and add the preview origin to the API's `CLIENT_ORIGIN`.

## API reference

Paths are relative to `/api`. Private endpoints require `Authorization: Bearer <token>`. Card, Health and quote mutations also require `X-Day-Token`.

| Method and path | Purpose |
| --- | --- |
| `GET /healthz` | Public process health check |
| `POST /signup` · `POST /signin` | Register an account or obtain a JWT |
| `GET /users/me` · `PATCH /users/me` | Read the signed-in profile or edit its display name |
| `GET /progress` | Read the account's cards and progress snapshot |
| `POST /progress/:ladder/cards` | Create a card in `activities` or `learning` |
| `PATCH /progress/:ladder/cards/:id` · `DELETE /progress/:ladder/cards/:id` | Rename or remove an owned card |
| `PUT /progress/:ladder/cards/:id/check` | Set the desired checked state |
| `GET /health/today` · `PATCH /health/today` | Read today's Health or update a goal |
| `GET /quotes/today` · `POST /quotes/today` | Read or reveal today's quote |

`User` stores identity, password hash and time zone. `Progress` stores embedded cards, the active day, totals and streak. `Health` stores account-day checks for seven calendar days. `DailyQuote` stores one current quote per account, which expires logically at the next account-day boundary.

## Testing and code quality

Run these commands from the repository root.

```sh
npm test
npm run lint
npm run format:check
npm run build
```

`npm test` builds the server and runs 15 tests with Node's test runner. The suites cover [day closure and streaks](server/test/close-progress.test.mjs), [Health level calculations](server/test/health-levels.test.mjs) and [credential validation](server/test/credentials.test.mjs). The [GitHub Actions workflow](.github/workflows/ci.yml) installs from the lockfile and runs lint, format, build and tests on `main` and `stage-fullstack`.

**iPhone Safari (QA-02).** The card interaction issue is resolved. Creating, renaming and deleting cards were verified in development and production using Safari on the physical iPhone running iOS 27.2.1.

## Deployment and maintenance

Use the public links at the top of this README to verify the demo. TripleTen approved the Stage 2 submission. The review pull request targets `main` from `stage-fullstack`.

<details>
<summary>Hosting plans, quotas and maintenance</summary>

Plan details were checked on **November 30, 2026** and may change.

- **Vercel Hobby.** Intended for personal, non-commercial use. Includes 100 GB of fast data transfer and one million CDN requests per month. Check usage before publishing. [Hobby plan](https://vercel.com/docs/plans/hobby) · [Plans and terms](https://vercel.com/pricing)
- **Render Free and Hobby.** Free instances share 750 hours per workspace each month. Hobby includes 5 GB of outbound bandwidth and 500 build minutes per month. Check Billing for usage and any charges or build restrictions when quotas are exhausted. [Free instances](https://render.com/docs/free#spinning-down-on-idle) · [Outbound bandwidth](https://render.com/docs/outbound-bandwidth) · [Build pipeline](https://render.com/docs/build-pipeline)
- **MongoDB Atlas Free.** One free cluster per project, 0.5 GB of storage, 500 connections and 100 operations per second. Atlas can pause a cluster after 30 days without connections. Monitor storage and keep copies when recovery matters. Managed backups for Free were in private preview at the time of review. [Atlas Free limits](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/)

</details>

## Known limitations

- **Render cold starts.** The free instance sleeps after 15 minutes without inbound traffic. The first request can take about a minute while the instance wakes. If a request fails during startup, wait for the [health check](https://adhd-ladder-api.onrender.com/api/healthz) to respond and try again. [Render Free documentation](https://render.com/docs/free#spinning-down-on-idle)

##How this project was built

ADHD Ladder is my own idea, and I designed what it had to do: the business rules, the features, the architecture and the folder structure. I chose the technologies after comparing options and their tradeoffs, and I defined or approved every internal name.

I built it with AI-assisted development. I wrote and discussed each task myself, and [ChatGPT] polished the spelling and structure of my instructions. Codex then wrote the code in VS Code from those instructions. I reviewed the result in a separate document, validated my corrections with the AI, and had it revise its implementation based on what I had specified.

I made every commit myself and manually verified each change with Git Bash and PowerShell, even when Codex had already run them. When I did not understand a part of the code, I asked for an explanation of its purpose before making a decision.

I am now working through tutoring sessions to master the project's logic, and I am rewriting it by hand to learn how every piece works.

## About the developer

Built by [Dara Rangel](https://github.com/28Dara).
