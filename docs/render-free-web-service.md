# Render Free Web Service for a PracticX demo

This route keeps your deployed Vercel frontend and replaces the paid Render Blueprint with a manually configured Free Docker Web Service and Free PostgreSQL database. Use a demo database without real student records. Render suspends idle Free services, which can make the first request slow. Free PostgreSQL expires after 30 days. [Render Free plan](https://render.com/docs/free)

## 1. Create the Free PostgreSQL database

In Render, close the Blueprint payment prompt. Open **New → Postgres**, select **Free**, and choose a region. Create the database, then copy its **Internal Database URL**. The Web Service must use the same region. Under the database's networking or access settings, disable external access if the dashboard allows it. The Internal Database URL is a secret. [Render PostgreSQL connections](https://render.com/docs/postgresql-creating-connecting)

## 2. Prepare the first founder

Free Web Services lack Render Shell and paid pre-deploy commands. The Docker Command in the next step applies migrations, loads the chapter catalogue, and creates the initial founder only if the database has no platform founder. [Render Shell availability](https://render.com/docs/ssh) · [Docker startup commands](https://render.com/docs/docker)

From the project directory, generate a hash from a fresh demo password with the hidden prompt. This prints a hash and leaves the local database untouched.

```bash
.venv/bin/python apps/api/manage.py create_founder founder --print-password-hash
```

Remember the password for Vercel sign-in. Paste the printed Django hash, including its dollar signs, into the Render environment setting in the next step. Treat the hash like a credential.

## 3. Create the Free Web Service

In Render, choose **New → Web Service → Git Provider** and select `varunkasnia/UnAI-Classrooms` on `main`. Use these values:

| Setting | Value |
|---|---|
| Name | `practicx-api` or an available name |
| Language | Docker |
| Region | Same as PostgreSQL |
| Instance type | Free |
| Root Directory | Leave blank |
| Dockerfile Path | `./infra/api.Dockerfile` |
| Docker Build Context Directory | `.` |
| Health Check Path | `/ready/` |
| Auto-Deploy | Off if using the existing Actions release workflow |

Under **Advanced → Docker Command**, paste this single line:

```sh
/bin/sh -ec 'python manage.py prepare_render_demo && exec gunicorn config.wsgi:application --bind "0.0.0.0:${PORT:-10000}" --workers 1 --threads 2 --timeout 20 --error-logfile -'
```

Add these environment variables in Render:

| Variable | Value |
|---|---|
| `DATABASE_URL` | Render PostgreSQL Internal Database URL |
| `PRACTICX_ENV` | `production` |
| `PRACTICX_HOSTED` | `1` |
| `DJANGO_SECRET_KEY` | A random 64-character hex string |
| `PRACTICX_PROXY_SECRET` | A different random 64-character hex string, or the value already set in Vercel |
| `DJANGO_CSRF_TRUSTED_ORIGINS` | Your Vercel HTTPS origin with no trailing slash |
| `PRACTICX_FIRST_FOUNDER_USERNAME` | `founder` or the exact username used to generate the hash |
| `PRACTICX_FIRST_FOUNDER_PASSWORD_HASH` | The full Django hash from step 2 |

Run this twice in a private terminal to generate separate secrets, if needed:

```bash
python3 -c 'import secrets; print(secrets.token_hex(32))'
```

Deploy and open the service URL ending in `/ready/`. Wait for `{"status":"ready"}` before testing the frontend. If an idle demo takes longer than the frontend proxy timeout to wake up, open `/ready/` first and retry after it becomes ready.

## 4. Connect the Vercel frontend

In the existing Vercel project's **Settings → Environment Variables**, set these in **Production**:

- `PRACTICX_API_ORIGIN` set to the new Render service's HTTPS URL, with no path or trailing slash.
- `PRACTICX_PROXY_SECRET` set to the exact corresponding Render value.

Redeploy the Vercel production deployment so the new settings apply. In the deployed site, sign in with the original founder password and leave **Institution slug** blank. Open **Settings** to finish staff MFA setup. After you verify founder access, remove both `PRACTICX_FIRST_FOUNDER_*` variables from Render. Restarts preserve the stored account and its password.

You can create an institution, invite a dean, and provision teachers and students from the app. When you later run the GitHub Actions release workflow, use the Service ID of this manually created Render Web Service.
