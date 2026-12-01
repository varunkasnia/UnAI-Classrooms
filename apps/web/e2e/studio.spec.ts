import { expect, test, type Page } from "@playwright/test";
import { randomBytes } from "node:crypto";
import { components, required } from "@practicx/simulation";

const pass = () => randomBytes(18).toString("base64url") + "A1!";
async function signIn(
  page: Page,
  username: string,
  password: string,
  slug = "",
) {
  await page.goto("/login");
  await page.getByLabel("Institution slug").fill(slug);
  await page.getByLabel("Username", { exact: true }).fill(username);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Get Started", exact: true }).click();
  await expect(page).toHaveURL(
    slug && username === "studentone" ? /catalog$/ : /studio$/,
  );
}
async function activate(page: Page, code: string, password: string) {
  await page.goto("/activate");
  await page.getByLabel("Access code").fill(code);
  await page.getByLabel("New password").fill(password);
  await page.getByRole("button", { name: "Create Account" }).click();
  await expect(
    page.getByText("Account ready!", { exact: false }),
  ).toBeVisible();
}
async function code(page: Page) {
  const secret = page.locator(".notice .code").last();
  await expect(secret).toBeVisible();
  return (await secret.innerText()).trim();
}
test("public navigation and layout at four widths", async ({ page }) => {
  for (const width of [360, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 970 });
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /Build robots with Rovers/i }),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    if (width === 1440)
      await page.screenshot({
        path: "test-results/overview-1440.png",
        fullPage: true,
      });
  }
  await page.goto("/catalog");
  await page.keyboard.press("Control+k");
  await page
    .getByRole("textbox", { name: "Search workspace destinations" })
    .fill("course");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/catalog/);
  await expect(page.locator(".catalogue-row")).toHaveCount(15);
  await expect(page.getByText("Planned", { exact: true })).toHaveCount(14);
});
test("founder, dean, teacher and student complete the studio journey", async ({
  browser,
}) => {
  const password = process.env.PRACTICX_TEST_FOUNDER_PASSWORD;
  test.skip(
    !password,
    "Set PRACTICX_TEST_FOUNDER_PASSWORD for a disposable local database.",
  );
  const slug = "e2e-" + randomBytes(5).toString("hex"),
    deanPass = pass(),
    teacherPass = pass(),
    studentPass = pass();
  const founder = await browser.newPage();
  await signIn(
    founder,
    process.env.PRACTICX_TEST_FOUNDER || "founder",
    password!,
  );
  if (process.env.PRACTICX_MFA_DISABLED === "1") {
    await founder.goto("/settings");
    await expect(
      founder.getByRole("heading", { name: "Your account" }),
    ).toBeVisible();
    await expect(
      founder.getByRole("heading", { name: "Multi-factor authentication" }),
    ).toHaveCount(0);
    await founder.goto("/login");
    await expect(
      founder.getByRole("heading", { name: "Sign in with email" }),
    ).toBeVisible();
    await expect(
      founder.getByLabel("Authenticator code, if enabled"),
    ).toHaveCount(0);
    await founder.goto("/studio");
  }
  await founder.getByLabel("Institution name").fill("Browser Robotics College");
  await founder.getByLabel("Institution slug").fill(slug);
  await founder.getByLabel("Dean name").fill("Browser Dean");
  await founder
    .getByRole("button", { name: "Create institution", exact: true })
    .click();
  const deanCode = await code(founder);
  await founder.close();

  const dean = await browser.newPage();
  await activate(dean, deanCode, deanPass);
  await signIn(dean, "dean", deanPass, slug);
  await dean.getByLabel("Department name").fill("Mechanical and Controls");
  await dean.getByRole("button", { name: "Add department" }).click();
  await dean.getByLabel("Batch name").fill("Commissioning A");
  await dean
    .getByLabel("Department", { exact: true })
    .selectOption({ label: "Mechanical and Controls" });
  await dean.getByRole("button", { name: "Add batch" }).click();
  await dean.getByLabel("Teacher name").fill("Browser Teacher");
  await dean.getByLabel("Teacher username").fill("instructor");
  await dean.getByRole("button", { name: "Create teacher invitation" }).click();
  const teacherCode = await code(dean);
  const assignment = dean
    .locator("form")
    .filter({
      has: dean.getByRole("button", { name: "Assign teacher", exact: true }),
    });
  await assignment
    .getByLabel("Batch", { exact: true })
    .selectOption({ label: "Commissioning A" });
  await assignment
    .getByLabel("Teacher", { exact: true })
    .selectOption({ label: "Browser Teacher" });
  await assignment
    .getByRole("button", { name: "Assign teacher", exact: true })
    .click();
  await expect(
    dean.getByRole("row").filter({ hasText: "Commissioning A" }).first(),
  ).toContainText("Browser Teacher");

  const teacher = await browser.newPage();
  await activate(teacher, teacherCode, teacherPass);
  await signIn(teacher, "instructor", teacherPass, slug);
  const assignCourse = teacher
    .locator("form")
    .filter({
      has: teacher.getByRole("button", { name: "Assign course", exact: true }),
    });
  await assignCourse
    .getByLabel("Batch", { exact: true })
    .selectOption({ label: "Commissioning A" });
  await assignCourse
    .getByRole("button", { name: "Assign course", exact: true })
    .click();
  await expect(
    teacher.getByRole("row").filter({ hasText: "Commissioning A" }).first(),
  ).toContainText("Robotics Engineering");
  const importForm = teacher
    .locator("form")
    .filter({ has: teacher.getByRole("button", { name: "Validate file" }) });
  await importForm
    .getByLabel("Batch", { exact: true })
    .selectOption({ label: "Commissioning A" });
  await importForm
    .getByLabel("CSV or XLSX file")
    .setInputFiles({
      name: "students.csv",
      mimeType: "text/csv",
      buffer: Buffer.from("username,name\nstudentone,Browser Student\n"),
    });
  await importForm.getByRole("button", { name: "Validate file" }).click();
  await teacher.getByRole("button", { name: "Commit import" }).click();
  const studentCode = await code(teacher);

  const student = await browser.newPage();
  await activate(student, studentCode, studentPass);
  await signIn(student, "studentone", studentPass, slug);
  await student.setViewportSize({ width: 360, height: 820 });
  await student.goto("/learn/1");
  await expect(
    student.getByRole("heading", {
      name: "Robotics Fundamentals & Architecture",
      exact: true,
    }),
  ).toBeVisible();
  expect(
    await student.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(360);
  await student.getByRole("button", { name: "Mark reading complete" }).click();
  await expect(
    student.getByRole("button", { name: "Reading complete", exact: true }),
  ).toBeVisible();
  for (const [i, answer] of [0, 1, 2, 2, 0, 0, 0, 1, 2, 1, 2, 1].entries())
    await student.locator(`input[name=q${i}][value="${answer}"]`).check();
  await student.getByRole("button", { name: "Submit quiz" }).click();
  await expect(student.getByText("12 of 12 correct.")).toBeVisible();
  await student
    .getByRole("link", { name: "Open workshop", exact: true })
    .click();
  for (const width of [1280, 1440]) {
    await student.setViewportSize({ width, height: 970 });
    await expect(
      student.getByRole("heading", { name: "Industrial sorting cell" }),
    ).toBeVisible();
    await expect(student.getByText("Guided scene loaded")).toBeVisible();
    expect(
      await student.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await student.screenshot({
      path: `test-results/workshop-${width}.png`,
      fullPage: true,
    });
  }
  await student
    .getByRole("button", { name: "Empty scene", exact: true })
    .click();
  await expect(student.getByText("0 installed")).toBeVisible();
  await student.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(student.getByText("13 installed")).toBeVisible();
  await student.getByRole("button", { name: "Redo", exact: true }).click();
  const drawer = student.locator(".parts");
  for (const part of Object.values(components)) {
    await drawer.getByRole("button", { name: new RegExp(part.name) }).click();
  }
  const output = student.getByLabel("Output port");
  const input = student.getByLabel("Input port");
  await output.selectOption("supply.bus");
  await input.selectOption("controller.detect");
  await student.getByRole("button", { name: "Connect ports" }).click();
  await expect(student.locator(".lab-alert")).toContainText(
    "Connect an output to an input of the same type",
  );
  for (const [source, target] of [
    ...required,
    ["sensor.detect", "scope.probe"],
  ]) {
    await output.selectOption(source);
    await input.selectOption(target);
    await student.getByRole("button", { name: "Connect ports" }).click();
  }
  await expect(
    student.getByText("Required connections verified."),
  ).toBeVisible();
  await student.getByRole("button", { name: "Save", exact: true }).click();
  await expect(student.getByText("Scene saved", { exact: true })).toBeVisible();
  await student.reload();
  await expect(
    student.getByText("Saved scene restored", { exact: true }),
  ).toBeVisible();
  await expect(
    student.getByText("Required connections verified."),
  ).toBeVisible();
  await student.getByRole("button", { name: "Step", exact: true }).click();
  await expect(student.getByText("0.01 s", { exact: true })).toBeVisible();
  await student
    .getByRole("button", { name: "Emergency stop", exact: true })
    .click();
  await expect(
    student.getByText("Emergency stop latched", { exact: true }),
  ).toBeVisible();
  await expect(
    student.getByRole("button", { name: "Run", exact: true }),
  ).toBeDisabled();
  await student.getByRole("button", { name: "Reset", exact: true }).click();
  await student.getByRole("button", { name: "Run", exact: true }).click();
  await student.getByRole("button", { name: "Pause", exact: true }).click();
  await expect(
    student.getByRole("button", { name: "Run", exact: true }),
  ).toBeEnabled();
  const clock = student.locator(".lab-stats>div").first().locator("strong");
  const paused = await clock.innerText();
  // Sample after a short observation interval once the worker has confirmed pause.
  await new Promise((resolve) => setTimeout(resolve, 200));
  await expect(clock).toHaveText(paused);
  await student.getByRole("button", { name: "Reset", exact: true }).click();
  await student.getByLabel("Simulation speed").selectOption("4");
  await student.getByRole("button", { name: "Run", exact: true }).click();
  await expect(student.getByText("5 / 5", { exact: true })).toBeVisible({
    timeout: 12_000,
  });
  await expect(
    student.getByRole("button", { name: "Submit and verify" }),
  ).toBeEnabled();
  await student
    .getByLabel("Observations")
    .fill("Five parts sorted into their assigned bins.");
  await student
    .getByLabel("Reflection")
    .fill("Stopping the belt holds each part while the arm moves.");
  await student.getByRole("button", { name: "Submit and verify" }).click();
  await expect(
    student.getByText("Verified score 100/100", { exact: false }),
  ).toBeVisible();
  await student.close();

  await teacher.goto("/submissions");
  await teacher
    .getByRole("row")
    .filter({ hasText: "Browser Student" })
    .getByRole("link", { name: "Open attempt" })
    .click();
  await teacher.getByLabel("Grade out of 100").fill("97");
  await teacher
    .getByLabel("Feedback")
    .fill("Discuss detector timing before the independent challenge.");
  await teacher
    .getByLabel("Audit reason")
    .fill("Verified instructor rubric adjustment");
  await teacher.getByRole("button", { name: "Save instructor grade" }).click();
  await expect(teacher.getByText("Teacher grade 97/100")).toBeVisible();
  const download = teacher.waitForEvent("download");
  await teacher.getByRole("link", { name: "Download lab report" }).click();
  expect((await download).suggestedFilename()).toBe("sorting-cell-report.txt");
  await teacher.close();

  await dean.reload();
  const outcomes = dean
    .locator("#outcomes")
    .getByRole("row")
    .filter({ hasText: "Commissioning A" });
  await expect(outcomes.getByRole("cell").nth(3)).toHaveText("1");
  await expect(outcomes.getByRole("cell").nth(4)).toHaveText("1");
  await dean.close();
});
