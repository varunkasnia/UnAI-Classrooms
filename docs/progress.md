# Progress

## Implemented slices

1. Created the monorepo, Compose and proxy configuration, initial Django migration, CI and isolated development accounts for two institutions. Dependency versions and lockfiles are tracked.
2. Added founder, dean, teacher and student access, session authentication and CSRF, expiring one-use invitations, recovery and revocation, staff TOTP, course assignments, and transactional CSV/XLSX imports.
3. Seeded exactly 15 ordered chapters. Chapter 01 contains original lessons, two labeled diagrams, worked calculations, knowledge checks, a component explorer, notes, bookmarks, progress and 12 quiz questions. The other chapters are planned. The course editor supports a draft copy, section edits/reordering, preview, review and publication. Enrollments stay pinned to their version.
4. Implemented the SCARA-inspired sorting cell with worker simulation, original Konva and SVG component art, part placement, typed connections, guided and blank scenes, revisioned drafts, latched stop and actual telemetry. The ten-part reference at seed 73 correctly placed 10/10 items with zero collisions and overloads. Mean detect-to-release time was 1.109 s. Final return was at 28.883 s. The continuous-belt variant also met the 1.25 s benchmark in an automated engine test.
5. Added trusted replay, immutable attempt inputs, computed rubric, retry history, reasoned instructor grade overrides, reports, roster and personal-data exports, and database-derived completion and mastery.
6. Ran the verification below and prepared the deployment and privacy guidance. No external deployment was performed.

## Commands and verified results

- `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` passed. Engine tests cover kinematics/branches, reach and joint limits, collision, determinism, stationary and moving-belt sorting, encoder quantization, missed pickup, overload, missing connection, emergency stop, reset and invalid inputs.
- `(cd apps/api && ../../.venv/bin/python manage.py test core)` passed seven API integration tests on SQLite and a temporary PostgreSQL 18.6 UTF-8 cluster. The tests cover tenant/user scope, guessed report URLs, staff separation, authorization, CSRF, activation and revoked codes, XLSX validation, TOTP, version pinning, trusted grading, and exports.
- `PRACTICX_PYTHON=.venv/bin/python ./scripts/schema.sh`, `manage.py check`, and `manage.py makemigrations --check --dry-run` passed. OpenAPI validated without warnings.
- `PRACTICX_PYTHON=.venv/bin/python PRACTICX_CHROME=/usr/bin/google-chrome ./scripts/e2e.sh --reporter=list` passed two Chromium scenarios. Public layout was checked at 360, 768, 1024 and 1440 px, keyboard command navigation worked, and the mobile lesson fit 360 px. The four-role scenario provisions an institution and batch, imports and activates a student, completes reading and a quiz, assembles a blank cell through labeled controls, rejects incompatible wiring, saves and restores a draft, steps and stops the cell, submits, grades, downloads a report and verifies the dean’s aggregate. This suite caught and drove fixes for dev proxy trailing slashes, the trusted development origin, rate budgets being consumed by read-only session checks, and mobile lesson overflow.
- `PRACTICX_BROWSER_MODE=production PRACTICX_PYTHON=.venv/bin/python PRACTICX_CHROME=/usr/bin/google-chrome ./scripts/e2e.sh --reporter=list` passed both Chromium scenarios against the compiled Next.js app and Web Worker. Captures include [the overview](screenshots/overview-1440.png) and the workshop at [1280 px](screenshots/workshop-1280.png) and [1440 px](screenshots/workshop-1440.png).
- The production build uses Webpack. The default Turbopack build attempted to bind an internal port blocked by the execution environment. The Next.js config uses the installed TypeScript API for build checks.
- `docker compose config --quiet` passed. `docker compose up --build --wait` could not connect to either local Docker daemon. The full container and nginx stack has yet to be booted.

## Local performance measurements

Browser QA ran with headless Chrome 151 on a 12th Gen Intel Core i5-1240P host with 16 GiB RAM. Workshop captures at 1280 and 1440 px used the standard 13-part scene. Production bundles associated with the lazy workshop import plus its Worker totalled 309,527 bytes when individually gzipped with Node zlib. This excludes the shared application shell. The entire authored art directory was 22,674 bytes on disk before compression.

`python scripts/load-smoke.py --port 8210 --students 100 --disposable-database` ran against two Gunicorn workers with two threads each and PostgreSQL 18.6 on the same host. The harness used 100 freshly provisioned synthetic sessions and synchronized the first requests. Requests went directly to the local API. This excludes nginx, TLS, external latency, and browser rendering.

| Operation | Requests | p95 (ms) |
|---|---:|---:|
| Session | 100 | 2919.1 |
| Course | 100 | 347.5 |
| Chapter | 100 | 299.4 |
| Reading progress | 20 | 252.5 |
| Draft write | 20 | 352.5 |
| Verified replay | 10 | 325.2 |

All 350 requests returned 2xx in 4.093 seconds. Response bodies totalled 2,118,941 bytes before compression. PostgreSQL recorded 3,330 statements with 94.20 ms of statement execution time across the fixture post-setup interval. The maximum sampled cumulative CPU was 96.4% for one Gunicorn worker, and the maximum sampled worker RSS was 71,872 KiB. These worker samples exclude the database and short-lived replay children. The 2.92 s session p95 includes the synchronized startup queue. The results do not establish hosting capacity or the behavior of a proxy rate limiter under a shared campus IP.

## Remaining before a production pilot

- Boot the full Compose stack and verify its PostgreSQL version, TLS and proxy headers. Rehearse restore from an encrypted backup. Validate the lesson and grading with instructors.
- Profile a representative 30-component scene for 20 minutes on an 8 GB integrated-graphics laptop. The current assembly supports one operational instance of each implemented part type. Long-session frame rate and memory behavior are unmeasured.
- Review accessibility against WCAG 2.2 AA and perform security review with production MFA, ingress limits and the intended institution retention and deletion workflow.
- Private object storage, additional chapter adapters, granular lesson assignment and roster pagination, part rotation, email/SSO delivery, recovery of locked-out MFA devices, automated erasure and spaced practice remain follow-up work. The baseline uses local instructional art and server-generated private reports.

## Local role testing

Provisioned a separate development institution and batch with a test dean, teacher and enrolled student, along with a test platform founder. Verified all four sign-ins against the running local API, teacher access to the assigned batch and review queue, the dean’s cohort enrollment count, and the founder’s institution list. The student can open all 15 chapter pages and access the Chapter 01 workshop. Chapters 02–15 retain their planned status. Credentials were kept outside the repository.

## Render and Vercel handoff

Added a Render Docker Blueprint with internal PostgreSQL, pre-deploy migrations and readiness, plus a Vercel configuration with a bounded same-origin API proxy. Hosted Django blocks direct API access, retains secure cookies and requires staff MFA. GitHub Actions gates hosted deployments behind checks, verifies the Render release commit, stages a Vercel deployment, checks the login, curriculum and cookie behavior, then promotes the frontend. Hosted CD is off by default and the owner can dispatch it from main.

Verified the Next.js production build with both Chromium scenarios through the standard and hosted-style local proxies. The hosted-style run verified direct backend denial and secure cookies. A browser rerun exposed a race in the pause assertion, which now waits for the Worker to confirm pause before sampling the clock. The nine Django tests passed on SQLite and PostgreSQL and include the proxy guard and staging account bootstrap. Production-mode Django also passed a PostgreSQL URL startup check, migrations, readiness, direct API denial and secure cookie checks. Vercel and Render configurations passed the published schemas, and the Actions workflow passed actionlint. Runtime npm and Python audits returned no known vulnerabilities. The release and smoke scripts passed mocked-provider checks, including Render failures and SHA mismatch. The four-page handoff PDF was generated and checked for readable text. No hosted resources or live deployments were created. The full container build still depends on a Docker runner and the live rollout requires the two provider projects and credentials.

## Manual Render Free demo

Added a Free Docker Web Service guide and a startup command that applies migrations, loads the catalogue and optionally creates the first platform founder from a Django password hash. The hash-generation command validates a password entered twice in hidden prompts and leaves the local database untouched. Existing founders keep their passwords. All 11 Django tests passed on SQLite. Temporary PostgreSQL with hosted settings verified a fresh startup, restart without bootstrap variables, 15 catalogue entries, readiness, direct API denial, founder sign-in and the staff MFA gate. The migration dry run and Compose configuration check passed. Hosted provisioning and the Docker image build were not run.

## Render Free startup command correction

The Render log for commit `650e68b` shows the image build succeeded. The instance exited with status 127 because its Docker Command treated the quoted chain as a single command name. Replaced the dashboard instruction with `python manage.py run_render_demo`. The launcher applies the existing preparation logic and starts Gunicorn directly on Render's `PORT`. Verified the exact launcher against fresh PostgreSQL with hosted settings. Gunicorn served readiness on the specified port, seeded all 15 chapters, and retained the API proxy guard. All 11 Django tests and the migration dry run passed. The corrected command has yet to be redeployed on Render.

## Safe restart of authenticator setup

Requesting a setup URI again with the correct password now replaces the pending authenticator secret and leaves confirmed devices intact. Verification requires a pending setup. The Django suite passed all 11 tests, including password confirmation, pending secret replacement, successful verification of the replacement, and protection of a confirmed device. Hosted deployment of this change remains pending.

## Password-only demo setting

Setting `PRACTICX_MFA_DISABLED=1` on the backend allows password-only sign-in even for accounts with confirmed authenticator devices. It hides MFA setup and sign-in inputs on the updated frontend and blocks MFA enrollment while disabled. The default staff MFA policy remains in effect unless the setting is present. All 12 Django tests, the migration dry run, lint and typecheck passed. Both hosted-style Chromium scenarios passed with the setting enabled, including founder dashboard access and checking that the authenticator inputs are absent. This change has yet to be deployed to the hosted demo.

## Logged-in BOSOQ landing page & SVG brand refresh

Replaced the logged-in student landing UI on `/` with the modular BOSOQ dashboard (`apps/web/app/components/home-landing.tsx` + `apps/web/app/components/dashboard/{stat-cards,continue-learning-card,explore-labs,progress-card,learning-path-card,projects-card,types}.tsx`) while preserving the public landing view for unauthenticated visitors and keeping Chapter 01 as the sole executable workshop. Kept the BOSOQ SVG wordmark exclusively for the brand logo (`apps/web/public/bosoq-logo.svg`, `apps/web/app/components/bosoq-logo.tsx`) and added local photorealistic studio renders (`apps/web/public/images/{hero-rover,lab-rover,lab-arm,lab-quadruped,lab-drone,promo-arm}.jpg`). Updated the 260px sidebar, bottom profile row, topbar search (`Ctrl K`), notification/account/project options dropdowns, and `Manrope` + `DM Sans` + `JetBrains Mono` typography (`apps/web/app/components/shell.tsx`, `apps/web/app/globals.css`). Verified `npm run typecheck`, `npm run lint`, `npm test` (5/5), and `npm run build` (`next build --webpack`), plus visual browser verification in `agent-browser` at `1672×941` (`sidebarW=260`, `headerH=68`, `brokenImgs=0`), `1024×768`, and `390×844` (zero horizontal overflow). Limitation: Django backend API tests and live authenticated Playwright E2E were not executed in this pass; preview mode (`/?preview=logged-in`) displays reference fallback values when no Django session is active.

## BOSOQ public landing page (logged-out experience)

Replaced the logged-out root landing page on `/` with an editorial-quality public showcase (`apps/web/app/components/public-landing/{public-header,workshop-preview,public-landing}.tsx`) rendered without workspace sidebar chrome via `apps/web/app/components/shell.tsx` and `apps/web/app/page.tsx`, while keeping all authenticated workspace routes and the logged-in BOSOQ student dashboard (`/?preview=logged-in` and real Django sessions) intact. Added five studio 3D robotics renders (`apps/web/public/images/{public-hero-rover,public-workshop-3d,public-line-follower,public-surveillance-rover,public-cta-mechanism}.jpg`), preserved `apps/web/public/bosoq-logo.svg` untouched with explicit aspect-ratio sizing in `apps/web/app/components/bosoq-logo.tsx`, and kept curriculum claims factual (Chapter 01 live + planned labs, clearly labeled sample project showcase). Verified `npm run typecheck`, `npm run lint`, `npm test` (5/5), and `npm run build` (`next build --webpack`, 12/12 routes), plus live `agent-browser` checks at `1440×900`, `1024×768`, and `390×844`: all 19 images loaded (`broken=0`), header (`117×24`), footer (`107×22`), and sidebar (`117×24`) SVG logos rendered cleanly, zero console errors/warnings, zero horizontal overflow across all viewports, interactive 5-step workshop switching updated telemetry (`Step 05 / 05`), mobile drawer opened cleanly, and `/?preview=logged-in` retained the logged-in dashboard without regression. Limitation: Django backend API server, live authentication session flows, and Playwright E2E tests were not run in this pass.

## Standalone BOSOQ login & sign-up page

Removed all workspace sidebar, header, footer, and navigation chrome from `/login`, `/signup`, and `/activate` via `apps/web/app/components/shell.tsx`, rendering a distraction-free centered BOSOQ Login / Sign up box (`apps/web/app/components/auth-shell.tsx`, `apps/web/app/login/login.tsx`, `apps/web/app/components/signup-form.tsx`, `apps/web/app/signup/page.tsx`, `apps/web/app/activate/page.tsx`). Preserved existing `POST session/` and `POST activate/` fields, validation, MFA toggle, and post-login redirects, and pointed public landing sign-up CTAs to `/signup`. Verified `npm run typecheck`, `npm run lint`, `npm test` (5/5), and `npm run build` (`next build --webpack`, 13/13 routes), plus `agent-browser` visual and DOM checks on `/login`, `/signup`, and `/activate` at `1440×900` and `390×844` (`sidebar=false`, `header=false`, `footer=false`, `overflowX=0`, `logo=127×26`, zero console errors). Limitation: Live Django authentication submissions and Playwright E2E were not run against a live API in this pass.
