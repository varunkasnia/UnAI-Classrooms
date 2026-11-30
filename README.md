# PracticX

PracticX is a university Robotics Engineering studio with a multi-tenant Django API, a Next.js web app, and a deterministic industrial sorting cell. Robotics Engineering contains exactly 15 chapters. **Chapter 01 is executable. Chapters 02–15 are structured plans.** The initial deployment target is a local pilot.

## Docker Compose

Requires Docker Engine with Compose v2 and permission to use the local daemon.

```bash
cp .env.example .env
```

Set a random `DJANGO_SECRET_KEY` and a distinct database password in `.env`, then run:

```bash
./scripts/bootstrap.sh
```

Open [the local studio](http://127.0.0.1:8080). Bootstrap applies migrations, installs the curriculum, and creates a labeled two-institution development fixture. Its output prints newly generated credentials once. Keep that output private. Use `founder` with an empty institution field. The demo institution slugs are `northfield` and `ridgeway`, each with `dean`, `teacher`, and `student` usernames. An existing fixture keeps its passwords when bootstrapped again.

```bash
docker compose ps
curl --fail http://127.0.0.1:8080/ready/
docker compose down
```

## Run without Docker

Use Node 22.18 or later on the Node 22 line, npm, and Python 3.13. The API uses a workspace SQLite file in this mode. Set the `POSTGRES_*` variables to use PostgreSQL instead.

```bash
npm ci
python3 -m venv .venv
.venv/bin/pip install -r apps/api/requirements.lock
.venv/bin/python apps/api/manage.py migrate
.venv/bin/python apps/api/manage.py seed_demo
DJANGO_CSRF_TRUSTED_ORIGINS=http://127.0.0.1:3000 .venv/bin/python apps/api/manage.py runserver 127.0.0.1:8000
```

In another terminal:

```bash
DEV_API_ORIGIN=http://127.0.0.1:8000 npm run dev -w @practicx/web -- --hostname 127.0.0.1
```

Open [the development studio](http://127.0.0.1:3000). Use the same hostname throughout so the origin and session cookies match. Set `NEXT_PUBLIC_BRAND_NAME` before building to change the workspace brand label.

## Walkthrough

1. The founder creates a college and shares the one-time dean code privately. The dean activates their account, creates a department and batch, invites a teacher, and assigns them to the batch.
2. The teacher assigns Robotics Engineering, previews a roster from the CSV/XLSX template, commits the import, and shares the student codes. Each student chooses a password.
3. A student opens Chapter 01, completes reading and the quiz, then enters the workshop. Run the guided cell first. For assembly, open an empty scene, place parts by clicking or dragging, then join the listed outputs and inputs. The inspector shows parameters, available ports, and missing connections.
4. Examine encoder angles, joint speed, target error, the binary timing probe and placement events. Enter observations and submit. The server replays the bounded experiment and stores verified results, including the rubric and engine version.
5. The teacher opens the attempt, reviews the evidence, and records a grade and reason. The dean views completion and mastery separately and can download cohort results.

## Verification

```bash
npm run lint
npm run typecheck
npm test
npm run build
(cd apps/api && ../../.venv/bin/python manage.py test core)
.venv/bin/python apps/api/manage.py makemigrations --check --dry-run
PRACTICX_PYTHON=.venv/bin/python ./scripts/schema.sh
docker compose config --quiet
```

For an isolated browser run with its own disposable SQLite database and local services, run `PRACTICX_PYTHON=.venv/bin/python ./scripts/e2e.sh` after installing Chromium with Playwright. To test already-running development services, use a disposable database and create a founder with `.venv/bin/python apps/api/manage.py create_founder <username>`. With Chromium installed, set `PRACTICX_TEST_FOUNDER` and `PRACTICX_TEST_FOUNDER_PASSWORD` securely in your shell, then run `npm exec -w @practicx/web -- playwright test`. Set `PRACTICX_CHROME` to use a system Chrome executable. The public browser test runs without a founder.

See [architecture](docs/architecture.md), [security](docs/security.md), [deployment](docs/deployment.md), [OpenAPI](docs/openapi.yaml), and [verification status](docs/progress.md).

## Render and Vercel

The [deployment handoff](docs/deployment-render-vercel.md) and [PDF guide](docs/deployment%20to%20render%20and%20vercel.pdf) cover provider setup, CI/CD configuration, and optional QA account provisioning. GitHub Actions runs checks on pull requests and pushes to main. Hosted deployment runs only when explicitly selected in a main-branch workflow dispatch or enabled by the repository variable.

For a temporary demo on Render Free, use the [manual Web Service and PostgreSQL setup](docs/render-free-web-service.md).
