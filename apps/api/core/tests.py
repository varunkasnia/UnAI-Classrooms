import io
import json
import subprocess
import uuid

from django.conf import settings
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.test import TestCase, override_settings
from django_otp.oath import totp
from django_otp.plugins.otp_totp.models import TOTPDevice
from openpyxl import Workbook
from rest_framework.test import APIClient
from .models import (
    AuditEvent,
    Cohort,
    Course,
    Enrollment,
    ExperimentAttempt,
    Institution,
    Invitation,
    Membership,
    User,
)


def path(endpoint):
    return "/api/v1/" + endpoint


def scene():
    source = 'import {guided} from "./packages/simulation/src/index.ts"; console.log(JSON.stringify(guided()));'
    run = subprocess.run(
        [
            "node",
            "--disable-warning=ExperimentalWarning",
            "--experimental-strip-types",
            "--input-type=module",
            "-e",
            source,
        ],
        cwd=settings.ROOT,
        capture_output=True,
        text=True,
        check=True,
    )
    return json.loads(run.stdout)


class StudioTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_demo", stdout=io.StringIO())
        cls.north = Institution.objects.get(slug="northfield")
        cls.ridge = Institution.objects.get(slug="ridgeway")
        cls.cell = scene()

    def as_role(self, role, slug="northfield"):
        client = APIClient()
        client.force_login(
            User.objects.get(
                username="founder" if role == "founder" else f"{slug}:{role}"
            )
        )
        return client

    def experiment(self, client, **kwargs):
        payload = {
            "scene": self.cell,
            "seed": 73,
            "goal": 5,
            "ticks": 5000,
            "observations": "Five correct placements.",
            "reflection": "Belt holds each part.",
            "request_id": str(uuid.uuid4()),
            **kwargs,
        }
        return client.post(path("experiments/"), payload, format="json")

    def test_role_scope_and_cross_tenant_nested_lookup(self):
        dean = self.as_role("dean")
        teacher = self.as_role("teacher")
        student = self.as_role("student")
        foreign = Cohort.objects.get(institution=self.ridge)
        foreign_member = Membership.objects.get(institution=self.ridge, role="student")
        self.assertEqual(dean.get(path("institutions/")).status_code, 403)
        self.assertEqual(
            dean.get(path(f"institutions/{self.ridge.pk}/")).status_code, 403
        )
        self.assertEqual(
            dean.post(
                path("organization/"),
                {"action": "assign_course", "cohort": foreign.pk},
                format="json",
            ).status_code,
            404,
        )
        self.assertEqual(
            teacher.post(
                path("organization/"),
                {"action": "recover", "member": foreign_member.pk},
                format="json",
            ).status_code,
            404,
        )
        self.assertEqual(
            dean.get(path("organization/?q=Ridgeway")).json()["people"], []
        )
        self.assertEqual(student.get(path("analytics/export/")).status_code, 403)
        response = self.experiment(self.as_role("student", "ridgeway"))
        self.assertEqual(response.status_code, 201, response.data)
        foreign_id = response.data["id"]
        self.assertEqual(teacher.get(path("experiments/")).json()["results"], [])
        self.assertEqual(
            teacher.get(path(f"experiments/{foreign_id}/")).status_code, 404
        )
        self.assertEqual(
            teacher.get(path(f"experiments/{foreign_id}/report/")).status_code, 404
        )
        self.assertEqual(
            student.get(path(f"experiments/{foreign_id}/")).status_code, 404
        )
        self.assertNotIn(b"Ridgeway", dean.get(path("analytics/export/")).content)
        roster = dean.get(path("organization/roster-export/"))
        self.assertNotIn(b"Ridgeway", roster.content)
        self.assertIn(b"Northfield Student", roster.content)
        self.assertEqual(
            teacher.get(path("organization/roster-export/")).status_code, 403
        )
        self.assertEqual(
            self.as_role("founder").get(path(f"experiments/{foreign_id}/")).status_code,
            403,
        )
        staff = User.objects.create_user(
            username="staff", is_staff=True, is_superuser=True
        )
        student.force_login(staff)
        self.assertEqual(student.get(path("institutions/")).status_code, 403)

    def test_provisioning_activation_csrf_and_transactional_import(self):
        founder = self.as_role("founder")
        response = founder.post(
            path("institutions/"),
            {
                "name": "Foundry Polytechnic",
                "slug": "foundry",
                "dean": "Alma Dean",
                "seats": 12,
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201, response.data)
        csrf = APIClient(enforce_csrf_checks=True)
        code = response.json()["code"]
        payload = {"code": code, "password": "Frame-Offset!9033"}
        self.assertFalse(Invitation.objects.filter(digest=code).exists())
        self.assertEqual(
            csrf.post(path("activate/"), payload, format="json").status_code, 403
        )
        token = csrf.get(path("session/")).json()["csrf"]
        self.assertEqual(
            csrf.post(
                path("activate/"), payload, format="json", HTTP_X_CSRFTOKEN=token
            ).status_code,
            200,
        )
        self.assertEqual(
            csrf.post(
                path("activate/"), payload, format="json", HTTP_X_CSRFTOKEN=token
            ).status_code,
            400,
        )
        unauthenticated = APIClient(enforce_csrf_checks=True)
        self.assertEqual(
            unauthenticated.post(
                path("session/"),
                {"slug": "foundry", "name": "dean", "password": payload["password"]},
                format="json",
            ).status_code,
            403,
        )
        login = csrf.post(
            path("session/"),
            {"slug": "foundry", "name": "dean", "password": payload["password"]},
            format="json",
            HTTP_X_CSRFTOKEN=token,
        )
        self.assertEqual(login.status_code, 200, login.data)
        self.assertEqual(login.data["user"]["role"], "dean")
        cohort = Cohort.objects.get(institution=self.north)
        teacher = self.as_role("teacher")
        preview = lambda body: teacher.post(
            path("imports/preview/"),
            {"cohort": cohort.pk, "file": SimpleUploadedFile("roster.csv", body)},
        )
        invalid = preview(b"username,name\nnewstudent,=SUM(1)\n")
        self.assertEqual(len(invalid.data["errors"]), 1)
        self.assertEqual(
            teacher.post(
                path(f"imports/{invalid.data['id']}/commit/"), {}, format="json"
            ).status_code,
            400,
        )
        parsed = preview(b"username,name\nnewstudent,Lab Student\n")
        self.assertEqual(parsed.status_code, 200, parsed.data)
        endpoint = path(f"imports/{parsed.data['id']}/commit/")
        self.assertEqual(
            self.as_role("teacher", "ridgeway")
            .post(endpoint, {}, format="json")
            .status_code,
            404,
        )
        first = teacher.post(endpoint, {}, format="json")
        self.assertEqual(first.data["count"], 1)
        self.assertEqual(len(first.data["accounts"]), 1)
        self.assertEqual(teacher.post(endpoint, {}, format="json").data["accounts"], [])
        self.assertTrue(
            Enrollment.objects.filter(
                student__institution=self.north, student__handle="newstudent"
            ).exists()
        )

    def test_course_progress_replay_grading_and_reports(self):
        student = self.as_role("student")
        course = student.get(path("course/")).json()
        self.assertEqual([c["number"] for c in course["chapters"]], list(range(1, 16)))
        self.assertEqual(
            [c["number"] for c in course["chapters"] if c["status"] == "active"], [1]
        )
        self.assertNotIn("quiz", student.get(path("chapters/2/")).json())
        self.assertEqual(
            student.post(
                path("chapters/2/quiz/"), {"answers": []}, format="json"
            ).status_code,
            404,
        )
        self.assertEqual(
            student.patch(
                path("chapters/2/"), {"read": True}, format="json"
            ).status_code,
            404,
        )
        self.assertEqual(
            student.patch(
                path("chapters/1/"),
                {"read": True, "bookmark": True, "notes": "Test note"},
                format="json",
            ).status_code,
            200,
        )
        questions = student.get(path("chapters/1/")).json()["quiz"]
        self.assertEqual(len(questions), 12)
        self.assertNotIn("answer", questions[0])
        quiz = student.post(
            path("chapters/1/quiz/"),
            {"answers": [0, 1, 2, 2, 0, 0, 0, 1, 2, 1, 2, 1]},
            format="json",
        )
        self.assertEqual(quiz.data["correct"], 12)
        self.assertEqual(self.experiment(student, score=100).status_code, 400)
        malformed = {**self.cell, "config": {**self.cell["config"], "l1": 500}}
        self.assertEqual(self.experiment(student, scene=malformed).status_code, 400)
        draft = path("workshop/draft/")
        self.assertEqual(
            student.put(
                draft, {"scene": self.cell, "revision": 0}, format="json"
            ).json()["revision"],
            1,
        )
        self.assertEqual(
            student.put(
                draft, {"scene": self.cell, "revision": 0}, format="json"
            ).json()["revision"],
            1,
        )
        self.assertEqual(
            student.put(
                draft,
                {"scene": {**self.cell, "wires": []}, "revision": 0},
                format="json",
            ).status_code,
            409,
        )
        token = str(uuid.uuid4())
        run = self.experiment(student, request_id=token)
        self.assertEqual(run.status_code, 201, run.data)
        self.assertEqual(run.data["results"]["correct"], 5)
        self.assertEqual(run.data["score"], 100)
        self.assertEqual(self.experiment(student, request_id=token).status_code, 200)
        self.assertEqual(
            self.experiment(student, request_id=token, goal=10).status_code, 409
        )
        id = run.data["id"]
        self.assertEqual(ExperimentAttempt.objects.count(), 1)
        self.assertTrue(student.get(path("course/")).json()["chapters"][0]["complete"])
        self.assertEqual(
            len(student.get(path("profile/export/")).json()["attempts"]), 1
        )
        observer = self.as_role("teacher")
        grade = observer.post(
            path(f"experiments/{id}/"),
            {"score": 96, "feedback": "Good work.", "reason": "Timing discussion."},
            format="json",
        )
        self.assertEqual(grade.data["reviewed_score"], 96)
        self.assertTrue(
            AuditEvent.objects.filter(action="experiment.grade_override").exists()
        )
        self.assertIn(
            b"Cycle time", student.get(path(f"experiments/{id}/report/")).content
        )
        dean = self.as_role("dean")
        self.assertEqual(
            dean.get(path("analytics/")).json()["results"][0]["completed"], 1
        )

    def test_publication_preserves_existing_enrollment_and_course_count(self):
        founder = self.as_role("founder")
        for action in ["draft", "review", "publish"]:
            response = founder.post(path("author/"), {"action": action}, format="json")
            self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data["version"], 2)
        self.assertEqual(Course.objects.count(), 1)
        self.assertEqual(
            self.as_role("student").get(path("course/")).json()["version"], 1
        )

    def test_founder_can_view_only_non_student_audit_scope(self):
        attempt = self.experiment(self.as_role("student"))
        self.assertEqual(attempt.status_code, 201)
        audit = self.as_role("founder").get(path("audit/")).json()["results"]
        self.assertFalse(any(row["action"] == "experiment.submitted" for row in audit))

    def test_xlsx_formula_and_recovery_revocation(self):
        cohort = Cohort.objects.get(institution=self.north)
        teacher = self.as_role("teacher")
        book = Workbook()
        book.active.append(["username", "name"])
        book.active.append(["excel-user", "=SUM(1)"])
        content = io.BytesIO()
        book.save(content)
        response = teacher.post(
            path("imports/preview/"),
            {
                "cohort": cohort.pk,
                "file": SimpleUploadedFile("roster.xlsx", content.getvalue()),
            },
        )
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data["errors"][0]["row"], 2)
        member = Membership.objects.get(institution=self.north, role="student")
        issues = lambda action: teacher.post(
            path("organization/"),
            {"action": action, "member": member.pk},
            format="json",
        )
        code = issues("recover").data["code"]
        self.assertEqual(issues("revoke_codes").status_code, 200)
        anon = APIClient()
        self.assertEqual(
            anon.post(
                path("activate/"),
                {"code": code, "password": "A-new-frame!304"},
                format="json",
            ).status_code,
            400,
        )
        active_code = issues("recover").data["code"]
        stale = self.as_role("student")
        self.assertTrue(stale.get(path("session/")).json()["user"])
        self.assertEqual(
            anon.post(
                path("activate/"),
                {"code": active_code, "password": "Another-frame!440"},
                format="json",
            ).status_code,
            200,
        )
        self.assertIsNone(stale.get(path("session/")).json()["user"])

    @override_settings(LOGIN_MFA_REQUIRED=True)
    def test_mfa_required_before_privileged_work(self):
        staff = User.objects.get(username="northfield:teacher")
        password = "Unique-teaching-pass!45"
        staff.set_password(password)
        staff.save(update_fields=["password"])
        client = self.as_role("teacher")
        self.assertEqual(client.get(path("organization/")).status_code, 403)
        response = client.post(path("mfa/"), {"password": password}, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        self.assertIn("otpauth://totp/", response.data["uri"])
        exposed_device = TOTPDevice.objects.get(user=staff)
        denied = client.post(path("mfa/"), {"password": "incorrect"}, format="json")
        self.assertEqual(denied.status_code, 403)
        self.assertTrue(TOTPDevice.objects.filter(pk=exposed_device.pk).exists())
        regenerated = client.post(path("mfa/"), {"password": password}, format="json")
        self.assertEqual(regenerated.status_code, 200)
        self.assertNotEqual(response.data["uri"], regenerated.data["uri"])
        self.assertFalse(TOTPDevice.objects.filter(pk=exposed_device.pk).exists())
        device = TOTPDevice.objects.get(user=staff)
        number = totp(
            device.bin_key,
            step=device.step,
            t0=device.t0,
            digits=device.digits,
            drift=device.drift,
        )
        verify = client.post(
            path("mfa/"),
            {"password": password, "token": str(number).zfill(6)},
            format="json",
        )
        self.assertEqual(verify.status_code, 200, verify.data)
        self.assertEqual(client.get(path("organization/")).status_code, 200)
        self.assertTrue(client.get(path("session/")).data["user"]["mfa"])
        already_enabled = client.post(
            path("mfa/"), {"password": password}, format="json"
        )
        self.assertEqual(already_enabled.status_code, 400)
        self.assertTrue(
            TOTPDevice.objects.filter(pk=device.pk, confirmed=True).exists()
        )

    @override_settings(MFA_DISABLED=True, LOGIN_MFA_REQUIRED=True)
    def test_password_only_mode_ignores_confirmed_mfa_and_prevents_setup(self):
        founder = User.objects.get(username="founder")
        password = "Demo-password-only!396"
        founder.set_password(password)
        founder.save(update_fields=["password"])
        device = TOTPDevice.objects.create(user=founder, confirmed=True)
        client = APIClient()
        self.assertFalse(client.get(path("session/")).data["mfa_available"])
        denied = client.post(
            path("session/"), {"name": "founder", "password": "wrong"}, format="json"
        )
        self.assertEqual(denied.status_code, 403)
        login = client.post(
            path("session/"), {"name": "founder", "password": password}, format="json"
        )
        self.assertEqual(login.status_code, 200)
        self.assertFalse(login.data["mfa_available"])
        self.assertFalse(login.data["user"]["mfa"])
        self.assertEqual(client.get(path("institutions/")).status_code, 200)
        self.assertEqual(
            client.get(path("mfa/")).data,
            {"required": False, "enabled": False, "verified": False},
        )
        self.assertEqual(
            client.post(
                path("mfa/"), {"password": password}, format="json"
            ).status_code,
            403,
        )
        self.assertTrue(
            TOTPDevice.objects.filter(pk=device.pk, confirmed=True).exists()
        )


class HostedProxyTests(TestCase):
    @override_settings(HOSTED=True, HOSTED_PROXY_SECRET="defensive-proxy-test")
    def test_direct_api_requests_require_proxy_and_health_stays_available(self):
        client = APIClient()
        self.assertEqual(client.get("/ready/").status_code, 200)
        self.assertEqual(client.get(path("catalog/")).status_code, 403)
        self.assertEqual(
            client.get(
                path("catalog/"), HTTP_X_PRACTICX_PROXY_SECRET="wrong"
            ).status_code,
            403,
        )
        response = client.get(
            path("session/"), HTTP_X_PRACTICX_PROXY_SECRET="defensive-proxy-test"
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response["Cache-Control"], "private, no-store")
        self.assertIn("csrftoken", response.cookies)

    def test_qa_staging_bootstrap_preserves_existing_records(self):
        from unittest.mock import patch
        from django.core.management.base import CommandError
        from .catalog import install_catalog

        install_catalog()
        passwords = [f"Independent-test-secret!8{index}" for index in range(4)]
        with patch(
            "core.management.commands.bootstrap_qa.sys.stdin.isatty", return_value=True
        ), patch(
            "core.management.commands.bootstrap_qa.getpass", side_effect=passwords
        ):
            out = io.StringIO()
            call_command("bootstrap_qa", staging=True, stdout=out)
            self.assertFalse(any(password in out.getvalue() for password in passwords))
            with self.assertRaises(CommandError):
                call_command("bootstrap_qa", staging=True, stdout=out)
        records = [
            User.objects.get(username=name)
            for name in [
                "qa-founder",
                "practicx-qa:qa-dean",
                "practicx-qa:qa-teacher",
                "practicx-qa:qa-student",
            ]
        ]
        for user, password in zip(records, passwords):
            self.assertTrue(user.check_password(password))
        self.assertTrue(records[0].platform_admin)
        enrollment = Enrollment.objects.get(student__user=records[3])
        self.assertEqual(enrollment.version.chapters.count(), 15)
        self.assertEqual(enrollment.version.chapters.filter(active=True).count(), 1)


class RenderDemoPreparationTests(TestCase):
    @override_settings(HOSTED=True)
    def test_startup_creates_only_the_first_founder_and_never_overwrites_password(self):
        from unittest.mock import patch

        from django.contrib.auth.hashers import make_password

        password = "Render-demo-test-only!471"
        out = io.StringIO()
        with patch.dict(
            "os.environ",
            {
                "PRACTICX_FIRST_FOUNDER_USERNAME": "demo-founder",
                "PRACTICX_FIRST_FOUNDER_PASSWORD_HASH": make_password(password),
            },
        ):
            call_command("prepare_render_demo", stdout=out)
        founder = User.objects.get(username="demo-founder")
        self.assertTrue(founder.platform_admin)
        self.assertTrue(founder.check_password(password))
        self.assertNotIn(founder.password, out.getvalue())
        self.assertNotIn(password, out.getvalue())

        with patch.dict(
            "os.environ",
            {
                "PRACTICX_FIRST_FOUNDER_PASSWORD_HASH": make_password(
                    "Different-secret!441"
                )
            },
            clear=True,
        ):
            call_command("prepare_render_demo", stdout=io.StringIO())
        founder.refresh_from_db()
        self.assertTrue(founder.check_password(password))
        self.assertEqual(User.objects.filter(platform_admin=True).count(), 1)

    def test_print_password_hash_does_not_create_user(self):
        from unittest.mock import patch

        from django.contrib.auth.hashers import check_password

        output = io.StringIO()
        password = "Render-hash-test-only!518"
        with patch(
            "core.management.commands.create_founder.getpass",
            return_value=password,
        ):
            call_command(
                "create_founder",
                "demo-founder",
                print_password_hash=True,
                stdout=output,
            )
        self.assertTrue(check_password(password, output.getvalue().strip()))
        self.assertFalse(User.objects.filter(username="demo-founder").exists())
