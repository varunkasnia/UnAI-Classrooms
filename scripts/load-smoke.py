"""Exercise a disposable local PracticX API under a synchronized student workload."""

import argparse
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
import io
import json
import math
import os
from pathlib import Path
import subprocess
import sys
from threading import Barrier
import time
from urllib.error import HTTPError
from urllib.request import Request, urlopen
import uuid

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "apps/api"))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")

import django

django.setup()

from django.conf import settings
from django.core.management import call_command
from django.db import connection
from django.test import Client
from core.models import (
    Cohort,
    CourseAssignment,
    Enrollment,
    InstitutionEntitlement,
    Membership,
    User,
)


def provision(count):
    call_command("seed_demo", stdout=io.StringIO())
    cohort = Cohort.objects.get(institution__slug="northfield")
    version = CourseAssignment.objects.get(cohort=cohort).version
    InstitutionEntitlement.objects.filter(
        institution=cohort.institution, course=version.course
    ).update(seats=count + 2)
    users = []
    for index in range(count):
        handle = f"load-{uuid.uuid4().hex[:12]}"
        user = User.objects.create(
            username=f"northfield:{handle}", first_name=f"Load student {index+1}"
        )
        user.set_unusable_password()
        user.save(update_fields=["password"])
        member = Membership.objects.create(
            institution=cohort.institution,
            cohort=cohort,
            user=user,
            role="student",
            handle=handle,
        )
        Enrollment.objects.create(student=member, version=version)
        client = Client()
        client.force_login(user)
        users.append(client.cookies[settings.SESSION_COOKIE_NAME].value)
    return users


def run_client(base, session, index, gate, scene):
    cookie = f"{settings.SESSION_COOKIE_NAME}={session}"
    rows = []
    csrf = ""

    def call(group, path, method="GET", data=None):
        nonlocal cookie
        headers = {"Accept": "application/json", "Cookie": cookie}
        raw = None
        if data is not None:
            raw = json.dumps(data).encode()
            headers.update({"X-CSRFToken": csrf, "Content-Type": "application/json"})
        start = time.perf_counter()
        try:
            with urlopen(
                Request(base + path, data=raw, headers=headers, method=method),
                timeout=25,
            ) as response:
                code = response.status
                content = response.read()
                cookie_header = response.headers.get("Set-Cookie")
                if cookie_header and cookie_header.startswith("csrftoken="):
                    cookie += "; " + cookie_header.split(";", 1)[0]
                resolved = json.loads(content)
        except HTTPError as exc:
            code, content, resolved = exc.code, exc.read(), {}
        rows.append((group, code, (time.perf_counter() - start) * 1000, len(content)))
        return resolved

    gate.wait()
    csrf = call("session", "session/").get("csrf", "")
    call("course", "course/")
    call("chapter", "chapters/1/")
    if index % 5 == 0:
        call("progress", "chapters/1/", "PATCH", {"read": True})
        call("draft", "workshop/draft/", "PUT", {"scene": scene, "revision": 0})
    if index % 10 == 0:
        call(
            "replay",
            "experiments/",
            "POST",
            {
                "scene": scene,
                "seed": 73,
                "goal": 5,
                "ticks": 5000,
                "observations": "Synthetic timing evidence.",
                "reflection": "Synthetic workload only.",
                "request_id": str(uuid.uuid4()),
            },
        )
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, required=True)
    parser.add_argument("--students", type=int, choices=range(1, 101), default=100)
    parser.add_argument("--disposable-database", action="store_true", required=True)
    args = parser.parse_args()
    if settings.PRODUCTION:
        parser.error("Use a disposable local environment.")
    source = 'import {guided} from "./packages/simulation/src/index.ts"; console.log(JSON.stringify(guided()));'
    scene = json.loads(
        subprocess.check_output(
            [
                "node",
                "--disable-warning=ExperimentalWarning",
                "--experimental-strip-types",
                "--input-type=module",
                "-e",
                source,
            ],
            cwd=ROOT,
            text=True,
        )
    )
    sessions = provision(args.students)
    measure_db = False
    if connection.vendor == "postgresql":
        with connection.cursor() as cursor:
            cursor.execute(
                "SELECT EXISTS (SELECT 1 FROM pg_extension WHERE extname='pg_stat_statements')"
            )
            measure_db = cursor.fetchone()[0]
            if measure_db:
                cursor.execute("SELECT pg_stat_statements_reset()")
    gate = Barrier(args.students)
    start = time.perf_counter()
    base = f"http://127.0.0.1:{args.port}/api/v1/"
    groups = defaultdict(list)
    with ThreadPoolExecutor(max_workers=args.students) as pool:
        jobs = [
            pool.submit(run_client, base, session, index, gate, scene)
            for index, session in enumerate(sessions)
        ]
        for job in jobs:
            for group, code, ms, byte_count in job.result():
                groups[group].append((code, ms, byte_count))
    failures = 0
    summary = {}
    for group, rows in groups.items():
        times = sorted(row[1] for row in rows)
        codes = {
            str(code): sum(row[0] == code for row in rows)
            for code in sorted({row[0] for row in rows})
        }
        failures += sum(1 for row in rows if not 200 <= row[0] < 300)
        summary[group] = {
            "requests": len(rows),
            "statuses": codes,
            "p95_ms": round(times[math.ceil(len(times) * 0.95) - 1], 1),
            "response_bytes": sum(row[2] for row in rows),
        }
    database = None
    if measure_db:
        with connection.cursor() as cursor:
            cursor.execute(
                "SELECT sum(calls), round(sum(total_exec_time)::numeric,2) FROM pg_stat_statements WHERE query NOT LIKE '%pg_stat_statements%'"
            )
            calls, milliseconds = cursor.fetchone()
            database = {"statements": int(calls), "exec_ms": float(milliseconds)}
    print(
        json.dumps(
            {
                "concurrent_session_start": args.students,
                "wall_seconds": round(time.perf_counter() - start, 3),
                "requests": sum(len(rows) for rows in groups.values()),
                "failures": failures,
                "endpoints": summary,
                "database": database,
            },
            indent=2,
        )
    )
    return int(failures > 0)


if __name__ == "__main__":
    sys.exit(main())
