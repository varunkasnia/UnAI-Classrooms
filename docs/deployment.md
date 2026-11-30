# Deployment and scaling

The Compose file is a loopback development baseline. It publishes nginx only and uses a persistent Postgres volume. PostgreSQL and the API are private to the Compose network. Pin tested image digests before introducing production data. Keep ports closed to direct access and terminate TLS at the public reverse proxy. Configure proxy headers so the API receives the true HTTPS scheme and trusted client IP. The checked-in nginx file assumes it terminates the connection scheme itself. When placing TLS in another proxy, explicitly configure a trusted hop or terminate TLS in nginx.

For a staged production instance set `PRACTICX_ENV=production`, a strong Django secret, allowed public host plus localhost for the internal readiness probe, matching HTTPS CSRF origin, and database credentials via environment or local secrets mechanism. Bootstrap the first operator with `manage.py create_founder` and prompt for a password. Enable TOTP before entering the platform workspace. Use the catalogue seed, and keep local demo fixtures in an isolated database.

Use readiness checks, process restarts and bounded proxy logs. Monitor CPU, memory, p95 latency, 5xx, PostgreSQL query duration and connection count, plus upload rejects and replay timeouts. Use low-cardinality metrics and avoid capturing student PII. Manage renewals in the manual license view.

## Backup and rollback

Schedule encrypted, access-restricted PostgreSQL dumps. For a local rehearsal use a private directory and verify the destination before restoring.

```bash
umask 077
docker compose exec -T db pg_dump -U practicx -d practicx -Fc > practicx-backup.dump
```

Restore the dump to a **separate** database with `pg_restore --exit-on-error`. Compare curriculum counts, access policies, enrollment history and attempts before switching over. Record the application revision and migration versions alongside the dump. For rollback, prefer a backward-compatible application version. Where schema rollback is unsafe, use a validated restore and preserve the live data needed for reconciliation. Never point restore drills at the current database.

## Scaling triggers

- Repeat the recorded 100-student API workload through the intended TLS proxy with a campus-IP traffic mix. Add logins and roster operations. Record concurrent requests and replay overlap separately from open labs.
- Investigate sustained CPU or high replay latency before increasing the worker count. Consider a bounded replay queue after measuring wait time.
- Examine query plans and optimize common cohort and attempt queries before increasing database connection limits. Separate the database only when metrics or recovery requirements justify it.
- Measure asset transfer and browser memory on the target laptops. Add immutable asset caching and optional object storage only when measured traffic or course media requirements justify it.
- Use a managed service only after evaluating data residency, backup recovery, operating load and budget.

The [verification log](progress.md#local-performance-measurements) records a local API baseline. To reproduce it, point the API and `scripts/load-smoke.py` at the same disposable database. Apply migrations, start Gunicorn with two workers and two threads on a loopback port, then run the harness with `--port`, `--students 100` and `--disposable-database`. Enable `pg_stat_statements` on that test database if query totals are needed. The harness provisions synthetic sessions and resets query statistics in that database.

No hosting price or aggregate capacity has been established.
