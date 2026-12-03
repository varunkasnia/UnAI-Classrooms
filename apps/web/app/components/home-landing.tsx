"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Bell,
  CheckCircle2,
  ChevronRight,
  FlaskConical,
  Home,
  Plus,
  X,
} from "lucide-react";
import Link from "next/link";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { api, session, type Attempt, type Course } from "../api";
import { ActiveModulesCard } from "./dashboard/active-modules-card";
import { ActivityHeatmapCard } from "./dashboard/activity-heatmap-card";
import { ExperimentsTable } from "./dashboard/experiments-table";
import { FilterDropdown } from "./dashboard/filter-dropdown";
import { KpiStrip } from "./dashboard/kpi-strip";
import { ScoreAreaChartCard } from "./dashboard/score-area-chart-card";
import type {
  AreaSeries,
  BarSeries,
  ExperimentRow,
  HeatmapSeries,
  KpiTile,
  ModuleItem,
  TimeRange,
} from "./dashboard/types";
import { XpBarChartCard } from "./dashboard/xp-bar-chart-card";

const emptySubscribe = () => () => {};
function useLoggedInPreview() {
  return useSyncExternalStore(
    emptySubscribe,
    () =>
      new URLSearchParams(window.location.search).get("preview") ===
      "logged-in",
    () => false,
  );
}

const MODULES_CATALOG: ModuleItem[] = [
  {
    id: "ch-01-scara",
    name: "SCARA Sorting Cell",
    when: "Live · Chapter 01",
    tag: "Kinematics & Replay",
    track: "Chapter 01",
    href: "/lab",
    image: "/images/lab-arm.jpg",
    initials: "SC",
  },
  {
    id: "ch-01-circuit",
    name: "Series LED Protection",
    when: "Completed today",
    tag: "DC Circuits & KVL",
    track: "Chapter 01",
    href: "/learn/1",
    image: "/images/lab-rover.jpg",
    initials: "SL",
  },
  {
    id: "ch-02-rover",
    name: "4-Wheel Arduino Rover",
    when: "Planned · Chapter 02",
    tag: "Differential Drive",
    track: "Planned",
    href: "/catalog#chapter-02",
    image: "/images/lab-rover.jpg",
    initials: "AR",
  },
  {
    id: "ch-05-quad",
    name: "Quadruped Walker",
    when: "Planned · Chapter 05",
    tag: "Servo Gait & Balance",
    track: "Planned",
    href: "/catalog#chapter-05",
    image: "/images/lab-quadruped.jpg",
    initials: "QW",
  },
  {
    id: "ch-08-arm",
    name: "6-DOF Pick & Place",
    when: "Planned · Chapter 08",
    tag: "Inverse Kinematics",
    track: "Planned",
    href: "/catalog#chapter-08",
    image: "/images/lab-arm.jpg",
    initials: "PP",
  },
  {
    id: "ch-10-line",
    name: "Line Following Bot",
    when: "Planned · Chapter 10",
    tag: "IR Array & PID",
    track: "Planned",
    href: "/catalog#chapter-10",
    image: "/images/public-line-follower.jpg",
    initials: "LF",
  },
  {
    id: "ch-12-drone",
    name: "Autonomous Quadcopter",
    when: "Planned · Chapter 12",
    tag: "Flight Stabilization",
    track: "Planned",
    href: "/catalog#chapter-12",
    image: "/images/lab-drone.jpg",
    initials: "AQ",
  },
  {
    id: "ch-15-surv",
    name: "Surveillance Rover",
    when: "Planned · Chapter 15",
    tag: "Stereo Vision Nav",
    track: "Planned",
    href: "/catalog#chapter-15",
    image: "/images/public-surveillance-rover.jpg",
    initials: "SR",
  },
];

const XP_SERIES: Record<TimeRange, BarSeries> = {
  Weekly: {
    headline: "7,462 XP",
    delta: "+14.8%",
    values: [
      { month: "Jan", value: 2800, runs: 8 },
      { month: "Feb", value: 6400, runs: 19 },
      { month: "Mar", value: 8400, runs: 24 },
      { month: "Apr", value: 6200, runs: 17 },
      { month: "May", value: 3300, runs: 11 },
      { month: "Jun", value: 2100, runs: 7 },
      { month: "Jul", value: 3500, runs: 12 },
      { month: "Aug", value: 4500, runs: 15 },
      { month: "Sep", value: 6100, runs: 18 },
      { month: "Oct", value: 4100, runs: 14 },
      { month: "Nov", value: 9800, runs: 29 },
      { month: "Dec", value: 7200, runs: 22 },
    ],
  },
  Monthly: {
    headline: "32,180 XP",
    delta: "+8.2%",
    values: [
      { month: "Jan", value: 4900, runs: 16 },
      { month: "Feb", value: 5800, runs: 20 },
      { month: "Mar", value: 6900, runs: 23 },
      { month: "Apr", value: 8400, runs: 28 },
      { month: "May", value: 9000, runs: 31 },
      { month: "Jun", value: 9900, runs: 35 },
      { month: "Jul", value: 10200, runs: 37 },
      { month: "Aug", value: 9100, runs: 30 },
      { month: "Sep", value: 8100, runs: 26 },
      { month: "Oct", value: 7000, runs: 22 },
      { month: "Nov", value: 6600, runs: 21 },
      { month: "Dec", value: 7700, runs: 25 },
    ],
  },
  Yearly: {
    headline: "94,640 XP",
    delta: "+21.4%",
    values: [
      { month: "Jan", value: 6200, runs: 21 },
      { month: "Feb", value: 7400, runs: 25 },
      { month: "Mar", value: 8100, runs: 28 },
      { month: "Apr", value: 7800, runs: 26 },
      { month: "May", value: 8900, runs: 31 },
      { month: "Jun", value: 9400, runs: 33 },
      { month: "Jul", value: 8700, runs: 29 },
      { month: "Aug", value: 9200, runs: 32 },
      { month: "Sep", value: 9600, runs: 34 },
      { month: "Oct", value: 8800, runs: 30 },
      { month: "Nov", value: 9900, runs: 36 },
      { month: "Dec", value: 9500, runs: 35 },
    ],
  },
};

const SCORE_SERIES: Record<TimeRange, AreaSeries> = {
  Weekly: {
    headline: "94.2%",
    delta: "+9.4%",
    values: [
      { month: "Jan", value: 24, detail: "Circuit basics" },
      { month: "Feb", value: 32, detail: "KVL check" },
      { month: "Mar", value: 44, detail: "Resistor sizing" },
      { month: "Apr", value: 39, detail: "Encoder setup" },
      { month: "May", value: 57, detail: "FK/IK bounds" },
      { month: "Jun", value: 52, detail: "Gripper timing" },
      { month: "Jul", value: 46, detail: "Belt sync" },
      { month: "Aug", value: 66, detail: "5-part sort" },
      { month: "Sep", value: 80, detail: "Clearance fix" },
      { month: "Oct", value: 73, detail: "Stop latch" },
      { month: "Nov", value: 63, detail: "Continuous belt" },
      { month: "Dec", value: 94, detail: "10/10 verified" },
    ],
  },
  Monthly: {
    headline: "96.8%",
    delta: "+11.2%",
    values: [
      { month: "Jan", value: 38, detail: "Ch. 01 intro" },
      { month: "Feb", value: 48, detail: "Quiz 10/12" },
      { month: "Mar", value: 55, detail: "Wiring lab" },
      { month: "Apr", value: 64, detail: "IK branches" },
      { month: "May", value: 71, detail: "5-part pass" },
      { month: "Jun", value: 76, detail: "Zero collision" },
      { month: "Jul", value: 82, detail: "1.25s target" },
      { month: "Aug", value: 85, detail: "Seed 73 match" },
      { month: "Sep", value: 89, detail: "10/10 sorted" },
      { month: "Oct", value: 92, detail: "1.11s cycle" },
      { month: "Nov", value: 95, detail: "Quiz 12/12" },
      { month: "Dec", value: 97, detail: "Verified parity" },
    ],
  },
  Yearly: {
    headline: "98.1%",
    delta: "+16.5%",
    values: [
      { month: "Jan", value: 45, detail: "Foundations" },
      { month: "Feb", value: 54, detail: "DC loops" },
      { month: "Mar", value: 60, detail: "Actuators" },
      { month: "Apr", value: 68, detail: "Kinematics" },
      { month: "May", value: 74, detail: "Sensors" },
      { month: "Jun", value: 79, detail: "PID drive" },
      { month: "Jul", value: 84, detail: "SCARA cell" },
      { month: "Aug", value: 88, detail: "Belt sync" },
      { month: "Sep", value: 91, detail: "Fault recovery" },
      { month: "Oct", value: 94, detail: "Server replay" },
      { month: "Nov", value: 96, detail: "Rubric 100%" },
      { month: "Dec", value: 98, detail: "Cohort top 5%" },
    ],
  },
};

function buildHeatmapCells(seed: number): number[] {
  const cells: number[] = [];
  for (let i = 0; i < 192; i++) {
    const v = Math.abs(Math.sin(i * 1.37 + seed) * 10000);
    const frac = v - Math.floor(v);
    if (frac < 0.42) cells.push(0);
    else if (frac < 0.64) cells.push(1);
    else if (frac < 0.8) cells.push(2);
    else if (frac < 0.92) cells.push(3);
    else cells.push(4);
  }
  return cells;
}

const HEATMAP_BY_RANGE: Record<TimeRange, HeatmapSeries> = {
  Weekly: {
    total: 958,
    delta: "+14.8%",
    stats: [
      { value: "18.4h", label: "Bench time" },
      { value: "10/10", label: "Peak sort run" },
      { value: "1.11s", label: "Fastest cycle" },
      { value: "62 days", label: "Top streak" },
    ],
    cells: buildHeatmapCells(11),
  },
  Monthly: {
    total: 1420,
    delta: "+19.2%",
    stats: [
      { value: "42.0h", label: "Bench time" },
      { value: "10/10", label: "Peak sort run" },
      { value: "1.09s", label: "Fastest cycle" },
      { value: "62 days", label: "Top streak" },
    ],
    cells: buildHeatmapCells(29),
  },
  Yearly: {
    total: 3840,
    delta: "+26.4%",
    stats: [
      { value: "118h", label: "Bench time" },
      { value: "10/10", label: "Peak sort run" },
      { value: "1.08s", label: "Fastest cycle" },
      { value: "84 days", label: "Top streak" },
    ],
    cells: buildHeatmapCells(73),
  },
};

const PREVIEW_RUNS: ExperimentRow[] = [
  {
    id: "run-1",
    name: "SCARA Cell Seed 73 · 10 Parts",
    initials: "SC",
    avatarBg: "#dbeafe",
    avatarFg: "#1e40af",
    image: "/images/lab-arm.jpg",
    stage: "Completed",
    status: "Verified",
    updated: "Sep 05, 2026",
    score: "10/10",
    scoreNum: 100,
    chapter: "Chapter 01",
    module: "SCARA Sorting Cell",
    href: "/submissions",
  },
  {
    id: "run-2",
    name: "Series LED 330Ω Protection",
    initials: "SL",
    avatarBg: "#dcfce7",
    avatarFg: "#166534",
    image: "/images/lab-rover.jpg",
    stage: "Completed",
    status: "Verified",
    updated: "Aug 28, 2026",
    score: "96%",
    scoreNum: 96,
    chapter: "Chapter 01",
    module: "Circuit Bench",
    href: "/learn/1",
  },
  {
    id: "run-3",
    name: "Moving-Belt 1.25s Benchmark",
    initials: "MB",
    avatarBg: "#fef3c7",
    avatarFg: "#92400e",
    image: "/images/lab-arm.jpg",
    stage: "Processing",
    status: "Calibrating",
    updated: "Aug 19, 2026",
    score: "88%",
    scoreNum: 88,
    chapter: "Chapter 01",
    module: "SCARA Sorting Cell",
    href: "/lab",
  },
  {
    id: "run-4",
    name: "Fixture Clearance Collision Test",
    initials: "FC",
    avatarBg: "#fee2e2",
    avatarFg: "#991b1b",
    stage: "Waiting",
    status: "Fault caught",
    updated: "Aug 11, 2026",
    score: "62%",
    scoreNum: 62,
    chapter: "Chapter 01",
    module: "SCARA Sorting Cell",
    href: "/lab",
  },
  {
    id: "run-5",
    name: "Chapter 01 Knowledge Quiz (12Q)",
    initials: "KQ",
    avatarBg: "#e0e7ff",
    avatarFg: "#3730a3",
    stage: "Completed",
    status: "Submitted",
    updated: "Aug 04, 2026",
    score: "12/12",
    scoreNum: 100,
    chapter: "Chapter 01",
    module: "Assessment",
    href: "/learn/1",
  },
  {
    id: "run-6",
    name: "Encoder Quantization Sweep",
    initials: "EQ",
    avatarBg: "#cffafe",
    avatarFg: "#155e75",
    image: "/images/lab-quadruped.jpg",
    stage: "Completed",
    status: "Verified",
    updated: "Jul 27, 2026",
    score: "94%",
    scoreNum: 94,
    chapter: "Chapter 01",
    module: "Kinematics",
    href: "/lab",
  },
  {
    id: "run-7",
    name: "Stop Latch & Emergency Reset",
    initials: "SL",
    avatarBg: "#f3e8ff",
    avatarFg: "#6b21a8",
    stage: "Processing",
    status: "Calibrating",
    updated: "Jul 19, 2026",
    score: "84%",
    scoreNum: 84,
    chapter: "Chapter 01",
    module: "Safety Interlock",
    href: "/lab",
  },
  {
    id: "run-8",
    name: "Rover Differential Drive Draft",
    initials: "RD",
    avatarBg: "#e0f2fe",
    avatarFg: "#075985",
    image: "/images/lab-drone.jpg",
    stage: "Completed",
    status: "Submitted",
    updated: "Jul 12, 2026",
    score: "91%",
    scoreNum: 91,
    chapter: "Chapter 02",
    module: "Rover Studio",
    href: "/catalog#chapter-02",
  },
  {
    id: "run-9",
    name: "Joint Limit Envelope Check",
    initials: "JL",
    avatarBg: "#fce7f3",
    avatarFg: "#9d174d",
    stage: "Completed",
    status: "Verified",
    updated: "Jul 02, 2026",
    score: "98%",
    scoreNum: 98,
    chapter: "Chapter 01",
    module: "Kinematics",
    href: "/lab",
  },
];

function formatDateLabel(value?: string) {
  if (!value) return "Today";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "Today";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
}

function initials(name?: string) {
  if (!name) return "BS";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2)
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

export function HomeLanding({ fallback }: { fallback: ReactNode }) {
  const identity = useQuery({ queryKey: ["session"], queryFn: session });
  const preview = useLoggedInPreview();

  const [notifOpen, setNotifOpen] = useState(false);
  const [launchOpen, setLaunchOpen] = useState(false);
  const [globalStatusFilter, setGlobalStatusFilter] = useState("All");

  const user =
    identity.data?.user ||
    (preview
      ? { id: "preview", name: "Bhaumik Sharma", role: "student" as const }
      : null);

  const isRealStudent = identity.data?.user?.role === "student";

  const course = useQuery({
    queryKey: ["course"],
    queryFn: () => api<Course>("course/"),
    enabled: isRealStudent,
  });

  const attempts = useQuery({
    queryKey: ["experiments", 0],
    queryFn: () =>
      api<{ results: Attempt[]; next: number | null }>("experiments/?offset=0"),
    enabled: isRealStudent,
  });

  if (!preview && (identity.isPending || !user)) {
    return <>{fallback}</>;
  }

  const firstName = user?.name?.trim().split(/\s+/)[0] || "Bhaumik";
  const chapters = course.data?.chapters ?? [];
  const completedChapters = chapters.filter((c) => c.complete).length;
  const attemptsList = attempts.data?.results ?? [];
  const verifiedRuns = attemptsList.filter(
    (a) =>
      a.results?.verified_pass ||
      (a.results?.goal > 0 && a.results?.correct >= a.results?.goal),
  ).length;

  const labsCompleted = preview ? 3 : verifiedRuns;
  const projectsBuilt = preview ? 6 : attemptsList.length;

  const kpiItems: KpiTile[] = [
    {
      id: "labs",
      label: "Labs completed",
      value: preview ? "14" : String(labsCompleted),
      delta: "+5.3%",
      tone: "positive",
      icon: "users",
    },
    {
      id: "cycle",
      label: "Avg cycle time",
      value: "1.11s",
      delta: "-2.1%",
      tone: "negative",
      icon: "box",
    },
    {
      id: "runs",
      label: "Verified runs",
      value: preview ? "1,394" : String(projectsBuilt),
      delta: "0.00%",
      tone: "neutral",
      icon: "bag",
    },
    {
      id: "quiz",
      label: "Quiz mastery",
      value: preview ? "92%" : completedChapters > 0 ? "100%" : "0%",
      delta: "+12.8%",
      tone: "positive",
      icon: "chat",
    },
  ];

  const tableRows: ExperimentRow[] =
    attemptsList.length > 0
      ? attemptsList.map((attempt, idx) => {
          const passed =
            attempt.results?.verified_pass ||
            (attempt.results?.goal > 0 &&
              attempt.results?.correct >= attempt.results?.goal);
          const pct =
            attempt.results?.goal > 0
              ? Math.round((attempt.results.correct / attempt.results.goal) * 100)
              : 0;
          return {
            id: String(attempt.id),
            name: `Sorting Cell Run #${attemptsList.length - idx}`,
            initials: "SC",
            avatarBg: passed ? "#dcfce7" : "#fee2e2",
            avatarFg: passed ? "#166534" : "#991b1b",
            image: idx % 2 === 0 ? "/images/lab-arm.jpg" : "/images/lab-rover.jpg",
            stage: passed ? "Completed" : "Waiting",
            status: passed ? "Verified" : "Fault caught",
            updated: formatDateLabel(attempt.created),
            score: `${attempt.results.correct}/${attempt.results.goal}`,
            scoreNum: pct,
            chapter: "Chapter 01",
            module: "SCARA Sorting Cell",
            href: `/submissions?attempt=${attempt.id}`,
          };
        })
      : PREVIEW_RUNS;

  return (
    <div className="bui-dash">
      {/* BoardUI Top Breadcrumb Trail */}
      <nav className="bui-crumbs" aria-label="Breadcrumb">
        <span className="bui-crumb-item">
          <span className="bui-crumb-badge is-blue">B</span>
          <span>BOSOQ Lab</span>
        </span>
        <ChevronRight size={13} className="bui-crumb-sep" aria-hidden="true" />
        <Link
          href={preview ? "/profile?preview=logged-in" : "/profile"}
          className="bui-crumb-item bui-crumb-link"
        >
          <span className="bui-crumb-badge">{initials(user?.name)}</span>
          <span>{firstName}</span>
        </Link>
        <ChevronRight size={13} className="bui-crumb-sep" aria-hidden="true" />
        <span className="bui-crumb-item is-current">
          <Home size={13} aria-hidden="true" />
          <span>Explore</span>
        </span>
      </nav>

      {/* Welcome Heading + Action Buttons Row */}
      <header className="bui-header-row">
        <h1>Welcome {firstName}</h1>

        <div className="bui-header-actions">
          {/* Notification Bell with Red Counter Badge */}
          <div className="bui-dropdown-wrap">
            <button
              type="button"
              className="bui-bell-btn"
              aria-label="Notifications"
              aria-expanded={notifOpen}
              onClick={() => {
                setNotifOpen((o) => !o);
              }}
            >
              <Bell size={17} />
              <span className="bui-bell-count">5</span>
            </button>

            {notifOpen && (
              <div className="bui-popover-menu bui-notif-pop" role="menu">
                <div className="bui-pop-title">
                  <strong>Notifications</strong>
                  <span>Live status</span>
                </div>
                <Link
                  href="/lab"
                  role="menuitem"
                  className="bui-notif-row"
                  onClick={() => setNotifOpen(false)}
                >
                  <FlaskConical size={15} />
                  <div>
                    <strong>Chapter 01 Lab Active</strong>
                    <span>SCARA replay engine ready (10/10 benchmark).</span>
                  </div>
                </Link>
                <Link
                  href="/submissions"
                  role="menuitem"
                  className="bui-notif-row"
                  onClick={() => setNotifOpen(false)}
                >
                  <CheckCircle2 size={15} />
                  <div>
                    <strong>Replay Verified</strong>
                    <span>Deterministic grading matched server output.</span>
                  </div>
                </Link>
              </div>
            )}
          </div>

          {/* Filters Button */}
          <FilterDropdown
            ariaLabel="Filter dashboard runs by status"
            leadingIcon="sliders"
            value={globalStatusFilter}
            defaultValue="All"
            displayLabel={
              globalStatusFilter === "All"
                ? "Filters"
                : `Filter: ${globalStatusFilter}`
            }
            options={[
              { value: "All", label: "All run statuses" },
              { value: "Verified", label: "Verified" },
              { value: "Fault caught", label: "Fault caught" },
              { value: "Calibrating", label: "Calibrating" },
              { value: "Submitted", label: "Submitted" },
            ]}
            onOpen={() => setNotifOpen(false)}
            onChange={(st) => setGlobalStatusFilter(st)}
          />

          {/* Royal Blue Primary CTA */}
          <button
            type="button"
            className="bui-primary-btn"
            onClick={() => setLaunchOpen(true)}
          >
            <Plus size={16} aria-hidden="true" />
            <span>Launch lab</span>
          </button>
        </div>
      </header>

      {/* Row 1: Active Modules (2x2 sub-cards) + Lab XP Capsule Bar Chart */}
      <div className="bui-row-top">
        <ActiveModulesCard modules={MODULES_CATALOG} />
        <XpBarChartCard seriesByRange={XP_SERIES} />
      </div>

      {/* Row 2: Simulation Mastery Smooth Area Chart + Activity Heatmap */}
      <div className="bui-row-mid">
        <ScoreAreaChartCard seriesByRange={SCORE_SERIES} />
        <ActivityHeatmapCard seriesByRange={HEATMAP_BY_RANGE} />
      </div>

      {/* Row 3: 4 Equal KPI Metric Cards */}
      <KpiStrip items={kpiItems} />

      {/* Row 4: Full Interactive Experiments & Submissions Table */}
      <ExperimentsTable
        initialRows={tableRows}
        externalStatusFilter={globalStatusFilter}
      />

      {/* Quick Launch Lab Modal */}
      {launchOpen && (
        <div
          className="bui-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Launch robotics lab"
          onClick={() => setLaunchOpen(false)}
        >
          <div className="bui-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="bui-modal-head">
              <div>
                <h2>Launch a robotics lab</h2>
                <p>
                  Chapter 01 is live and executable. Chapters 02–15 remain in
                  the planned roadmap.
                </p>
              </div>
              <button
                type="button"
                className="bui-icon-act"
                aria-label="Close modal"
                onClick={() => setLaunchOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="bui-modal-options">
              <Link
                href="/lab"
                className="bui-modal-option is-primary"
                onClick={() => setLaunchOpen(false)}
              >
                <FlaskConical size={18} />
                <div>
                  <strong>Chapter 01 · SCARA Sorting Cell</strong>
                  <span>Open interactive workbench &amp; run live replay</span>
                </div>
              </Link>
              <Link
                href="/learn/1"
                className="bui-modal-option"
                onClick={() => setLaunchOpen(false)}
              >
                <CheckCircle2 size={18} />
                <div>
                  <strong>Chapter 01 · Lesson &amp; 12-Item Quiz</strong>
                  <span>Review diagrams, worked calculations, and checks</span>
                </div>
              </Link>
              <Link
                href="/catalog"
                className="bui-modal-option"
                onClick={() => setLaunchOpen(false)}
              >
                <Home size={18} />
                <div>
                  <strong>Browse Full 15-Chapter Roadmap</strong>
                  <span>Inspect planned rover, arm, quadruped &amp; drone labs</span>
                </div>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
