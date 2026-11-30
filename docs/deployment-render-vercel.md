---
title: Deployment to Render and Vercel
subtitle: PracticX deployment handoff
lang: en
---

## Before you start

- Use GitHub repository [varunkasnia/UnAI-Classrooms](https://github.com/varunkasnia/UnAI-Classrooms) and branch `main`. Your GitHub account needs repository access. Authorize the Render and Vercel apps while setting up the projects, and retain their access when the repo is made private again.
- Use a **separate hosting environment for QA** if you plan to reuse the local test passwords. Keep credentials in a password manager and share them privately with the person deploying.
- Review the Render plan and storage costs before creating resources. The Blueprint requests a paid web service and a paid PostgreSQL database in the same region. The web plan supports pre-deploy migrations and the interactive shell needed for setup. Check current pricing and private-repository eligibility on the providers. [Render plans](https://render.com/docs/compute-plans) · [Vercel GitHub setup](https://vercel.com/docs/git/vercel-for-github)
- The browser makes same-origin requests to Vercel at `/api/v1/`. Vercel sends those requests to Render with a server-only shared secret. Django owns sessions and CSRF, and PostgreSQL holds application data. Render’s readiness endpoint is callable directly for health monitoring.

## 1. Reserve the Vercel project and domain

Create a Vercel project named, for example, `practicx-web`. You can create an empty project with `vercel project add practicx-web`. In Project Settings select **Next.js**, set the root directory to **`apps/web`**, enable **Include source files outside of the Root Directory**, and choose **Node.js 22.x**. Leave the package-manager install and build settings at their defaults so Vercel can use npm workspaces and the app's build script. Leave automatically exposed Vercel system environment variables enabled.

Assign the HTTPS production domain you intend to use. Copy the project ID and team or account organization ID from Vercel Settings. This repository disables Vercel’s Git auto-deploy to let GitHub Actions gate promotion. [Vercel monorepo settings](https://vercel.com/docs/monorepos) · [Vercel Git configuration](https://vercel.com/docs/project-configuration/git-configuration)

## 2. Create the Render API and database

In Render, choose **New → Blueprint** and connect the GitHub repository on `main`. Use the root `render.yaml`. Review the plan, then enter these prompted values:

| Render variable | Value |
|---|---|
| `DJANGO_SECRET_KEY` | A new 64-character random hex string |
| `PRACTICX_PROXY_SECRET` | A different 64-character random hex string. You’ll also add it to Vercel. |
| `DJANGO_CSRF_TRUSTED_ORIGINS` | Your Vercel production origin. Include `https://` and omit the trailing slash. Separate additional approved origins with commas. |

Generate each value separately using `python3 -c 'import secrets; print(secrets.token_hex(32))'` in a private terminal. Store both secrets privately. The Blueprint wires PostgreSQL internally and applies migrations plus the curriculum seed before starting the API. Leave Render service auto-deploy off. Turn off Blueprint auto-sync as well if GitHub Actions should exclusively control production changes. Review and sync Blueprint infrastructure changes separately.

Record the Render web **Service ID** (starts with `srv-`) and its public HTTPS origin. Verify `https://YOUR-SERVICE.onrender.com/ready/` returns `{"status":"ready"}`. The direct Render session endpoint should return 403. [Render Blueprint setup](https://render.com/docs/blueprint-spec) · [Render deploy lifecycle](https://render.com/docs/deploys)

## 3. Connect Vercel to Render

In **Vercel → Project Settings → Environment Variables**, set these in the **Production** environment:

| Vercel variable | Value |
|---|---|
| `PRACTICX_API_ORIGIN` | Render service origin, such as `https://YOUR-SERVICE.onrender.com` |
| `PRACTICX_PROXY_SECRET` | Exact matching Render proxy secret, marked Sensitive |
| `NEXT_PUBLIC_BRAND_NAME` | Optional, defaults to `PracticX` |

Keep the backend values server-side. Leave preview deployments disconnected from production data. If the staged Vercel deployment is protected, enable **Protection Bypass for Automation** in Vercel. You will save its value as an optional GitHub secret. [Vercel environment variables](https://vercel.com/docs/environment-variables) · [Protection bypass](https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/protection-bypass-automation)

## 4. Set up and run GitHub Actions

Go to **GitHub → Settings → Secrets and variables → Actions**.

| Location | Name | Value |
|---|---|---|
| Secret | `RENDER_API_KEY` | API key for an account with access to the Render service |
| Secret | `VERCEL_TOKEN` | Token scoped to the project’s Vercel account or team |
| Secret | `VERCEL_AUTOMATION_BYPASS_SECRET` | Optional, needed if Vercel protects the staged URL |
| Variable | `RENDER_SERVICE_ID` | Render web service ID, beginning with `srv-` |
| Variable | `VERCEL_ORG_ID` | Vercel team/account organization ID |
| Variable | `VERCEL_PROJECT_ID` | Vercel project ID |
| Variable | `VERCEL_APP_ORIGIN` | Vercel production HTTPS origin used in trusted origins |
| Variable | `ENABLE_HOSTED_CD` | Leave unset for setup. Set to `true` to deploy future pushes to `main` after checks pass. |

Open **Actions → PracticX CI and deploy → Run workflow**. Select **`main`**, check **Deploy checked main to Render and Vercel**, and run it. GitHub Actions runs checks, builds Vercel, waits for the exact commit to go live on Render, tests a staged Vercel deployment, then promotes it and checks the production domain. The smoke checks cover login page availability, the curriculum and the secure CSRF cookie. [GitHub Actions secrets](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets) · [Vercel CLI deployment](https://vercel.com/docs/cli/deploying-from-cli)

## 5. Create logins and verify the release

For a real environment, open the Render service **Shell** and run `python manage.py create_founder founder`. Set a new password in the hidden prompt and use the founder dashboard to provision other roles.

For **isolated QA only**, use this command in the Render Shell:

```bash
python manage.py bootstrap_qa --staging
```

Paste the existing local passwords into their four matching hidden prompts. The command aborts if those QA records already exist, leaving their passwords intact.

| Role | Username | Institution slug |
|---|---|---|
| Founder | `qa-founder` | Leave blank |
| Dean | `qa-dean` | `practicx-qa` |
| Teacher | `qa-teacher` | `practicx-qa` |
| Student | `qa-student` | `practicx-qa` |

Use the **Vercel domain** for sign-in. On first sign-in as a founder, dean or teacher, go to **Settings**, enter your password, add the setup URI to an authenticator and verify its six-digit code. Each staff account needs its own setup. The student can open all 15 chapter pages. Chapter 01 is executable and Chapters 02–15 are planned. Submit a Chapter 01 attempt, review it as the teacher and confirm the dean sees the batch’s results.

## If a release fails

- A 502 or 503 on `/api/v1/` warrants checking the Vercel server-side variables and Render readiness. For a 403 saying to use the web app, confirm the shared secret matches both services. For a CSRF-origin failure, check the exact Vercel HTTPS origin in Django. Re-run the workflow after fixing configuration.
- Failed checks stop the deploy job. Failed Render deployment stops Vercel promotion. Render may have advanced when Vercel staging fails, so keep API changes backward compatible while releases roll out.
- For rollback, use each provider’s previous known-good deployment, after confirming it supports the current database schema. Back up PostgreSQL before destructive migrations and rehearse restoration to a separate database. Follow the repository's [deployment guide](deployment.md) for a restore drill.
