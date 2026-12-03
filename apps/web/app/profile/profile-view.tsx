"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Lock,
  Share2,
  SquarePen,
  X,
} from "lucide-react";
import Link from "next/link";
import {
  useMemo,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import { api, session, type Attempt, type Course } from "../api";
import { FilterDropdown } from "../components/dashboard/filter-dropdown";
import type { TimeRange } from "../components/dashboard/types";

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

function initials(name?: string) {
  if (!name) return "B";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2)
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return name.slice(0, 1).toUpperCase();
}

function makeHandle(name?: string) {
  if (!name) return "@bosoq_builder";
  const clean = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 14);
  return "@" + (clean || "builder");
}

function seededHeatmap(seed: number, cols = 34, rows = 6): number[] {
  const cells: number[] = [];
  let s = seed;
  for (let i = 0; i < cols * rows; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const r = (s % 100) / 100;
    if (r < 0.34) cells.push(0);
    else if (r < 0.56) cells.push(1);
    else if (r < 0.74) cells.push(2);
    else if (r < 0.9) cells.push(3);
    else cells.push(4);
  }
  return cells;
}

const HEATMAP_BY_RANGE: Record<TimeRange, number[]> = {
  Weekly: seededHeatmap(411),
  Monthly: seededHeatmap(877),
  Yearly: seededHeatmap(1933),
};

const COVER_PRESETS = [
  {
    id: "rover",
    label: "Studio Rover",
    src: "/images/public-hero-rover.jpg",
  },
  {
    id: "workshop",
    label: "SCARA Cell",
    src: "/images/public-workshop-3d.jpg",
  },
  {
    id: "quadruped",
    label: "Quadruped Lab",
    src: "/images/lab-quadruped.jpg",
  },
  {
    id: "drone",
    label: "Autonomous Drone",
    src: "/images/lab-drone.jpg",
  },
];

interface MonthSimSeries {
  month: string;
  startLabel: string;
  endLabel: string;
  total: number;
  bars: number[];
}

const SIM_MONTHS: MonthSimSeries[] = [
  {
    month: "October",
    startLabel: "Oct 01",
    endLabel: "Oct 31",
    total: 24,
    bars: [
      2, 5, 0, 4, 7, 3, 0, 0, 6, 8, 2, 0, 4, 6, 1, 0, 0, 5, 9, 4, 2, 0, 3, 7,
      5, 1, 0, 4, 6, 2,
    ],
  },
  {
    month: "November",
    startLabel: "Nov 01",
    endLabel: "Nov 30",
    total: 29,
    bars: [
      4, 7, 2, 0, 5, 9, 3, 1, 0, 0, 6, 8, 4, 2, 0, 5, 10, 6, 0, 2, 7, 5, 3, 0,
      4, 8, 6, 2, 5, 3,
    ],
  },
  {
    month: "December",
    startLabel: "Jun 14",
    endLabel: "Today",
    total: 32,
    bars: [
      4, 9, 7, 0, 8, 2, 0, 0, 0, 6, 0, 10, 5, 3, 0, 3, 9, 6, 0, 0, 7, 2, 4, 7,
      6, 5, 1, 8, 6, 2,
    ],
  },
  {
    month: "January",
    startLabel: "Jan 01",
    endLabel: "Today",
    total: 38,
    bars: [
      6, 8, 5, 3, 0, 7, 10, 6, 2, 0, 4, 9, 7, 5, 0, 6, 8, 11, 4, 2, 0, 5, 8, 6,
      3, 7, 9, 5, 4, 6,
    ],
  },
];

// Telemetry points matching BoardUI's jagged spline + dashed idle baseline
interface TelemetryPoint {
  day: string;
  framesK: number; // 0 = idle gap shown as dashed baseline
}

const TELEMETRY_POINTS: TelemetryPoint[] = [
  { day: "Jun 14", framesK: 68 },
  { day: "Jun 18", framesK: 58 },
  { day: "Jun 22", framesK: 20 },
  { day: "Jun 26", framesK: 0 },
  { day: "Jul 02", framesK: 0 },
  { day: "Jul 08", framesK: 0 },
  { day: "Jul 14", framesK: 0 },
  { day: "Jul 20", framesK: 0 },
  { day: "Jul 26", framesK: 0 },
  { day: "Aug 01", framesK: 0 },
  { day: "Aug 07", framesK: 0 },
  { day: "Aug 14", framesK: 0 },
  { day: "Aug 21", framesK: 62 },
  { day: "Aug 28", framesK: 12 },
  { day: "Sep 04", framesK: 6 },
  { day: "Sep 11", framesK: 4 },
  { day: "Sep 18", framesK: 14 },
  { day: "Sep 25", framesK: 8 },
  { day: "Oct 02", framesK: 3 },
  { day: "Oct 10", framesK: 82 },
  { day: "Oct 18", framesK: 100 },
  { day: "Oct 26", framesK: 94 },
  { day: "Nov 04", framesK: 64 },
  { day: "Nov 12", framesK: 22 },
  { day: "Nov 20", framesK: 10 },
  { day: "Nov 28", framesK: 44 },
  { day: "Dec 06", framesK: 60 },
  { day: "Dec 14", framesK: 76 },
  { day: "Dec 22", framesK: 64 },
  { day: "Today", framesK: 52 },
];

interface ProfilePrefs {
  displayName: string;
  handle: string;
  badge: string;
  coverSrc: string;
}

export function ProfileView() {
  const preview = useLoggedInPreview();
  const { data: auth, isLoading } = useQuery({
    queryKey: ["session"],
    queryFn: session,
  });

  const user =
    auth?.user ||
    (preview
      ? { id: "preview", name: "Bhaumik Sharma", role: "student" as const }
      : null);

  const isRealStudent = auth?.user?.role === "student";
  const canReadAttempts =
    isRealStudent || auth?.user?.role === "teacher";

  const course = useQuery({
    queryKey: ["course"],
    queryFn: () => api<Course>("course/"),
    enabled: isRealStudent,
  });

  const attempts = useQuery({
    queryKey: ["experiments", 0],
    queryFn: () =>
      api<{ results: Attempt[]; next: number | null }>("experiments/?offset=0"),
    enabled: canReadAttempts,
  });

  const storageKey = user ? `bosoq:profile:${user.id}` : null;

  const storedRaw = useSyncExternalStore(
    emptySubscribe,
    () => {
      if (!storageKey) return null;
      try {
        return localStorage.getItem(storageKey);
      } catch {
        return null;
      }
    },
    () => null,
  );

  const [overridePrefs, setOverridePrefs] = useState<ProfilePrefs | null>(null);
  const customPrefs = useMemo<ProfilePrefs | null>(() => {
    if (overridePrefs) return overridePrefs;
    if (!storedRaw) return null;
    try {
      const parsed = JSON.parse(storedRaw) as ProfilePrefs;
      return parsed && parsed.displayName ? parsed : null;
    } catch {
      return null;
    }
  }, [overridePrefs, storedRaw]);
  const [activityRange, setActivityRange] = useState<TimeRange>("Weekly");
  const [hoverCell, setHoverCell] = useState<{
    idx: number;
    level: number;
  } | null>(null);
  const [monthIdx, setMonthIdx] = useState(2); // December default
  const [hoverBar, setHoverBar] = useState<number | null>(null);
  const [hoverTelemetry, setHoverTelemetry] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  // Edit modal form fields
  const [draftName, setDraftName] = useState("");
  const [draftHandle, setDraftHandle] = useState("");
  const [draftBadge, setDraftBadge] = useState("PRO");
  const [draftCover, setDraftCover] = useState(COVER_PRESETS[0].src);

  const displayName =
    customPrefs?.displayName || user?.name || "Bhaumik Sharma";
  const handle = customPrefs?.handle || makeHandle(displayName);
  const badge =
    customPrefs?.badge ||
    (user?.role === "student" ? "PRO" : (user?.role || "PRO").toUpperCase());
  const coverSrc = customPrefs?.coverSrc || COVER_PRESETS[0].src;

  const attemptsList = Array.isArray(attempts.data?.results)
    ? attempts.data.results
    : [];
  const verifiedAttempts = attemptsList.filter(
    (a) =>
      a.results?.verified_pass ||
      (a.results?.goal > 0 && a.results?.correct >= a.results?.goal),
  );
  const peakScorePct = attemptsList.length
    ? Math.max(
        ...attemptsList.map((a) =>
          a.results?.goal
            ? Math.round((a.results.correct / a.results.goal) * 1000) / 10
            : 0,
        ),
      )
    : 98.4;

  const completedChapters = (course.data?.chapters || []).filter(
    (ch) => ch.complete,
  ).length;

  const yearlyXp =
    preview || attemptsList.length === 0
      ? "7,462 XP"
      : `${(verifiedAttempts.length * 420 + completedChapters * 650 + 1240).toLocaleString()} XP`;

  const statTiles = [
    {
      value:
        preview || attemptsList.length === 0
          ? "142"
          : String(verifiedAttempts.length || attemptsList.length),
      label: "Verified runs",
    },
    {
      value:
        preview || attemptsList.length === 0 ? "98.4%" : `${peakScorePct}%`,
      label: "Peak accuracy",
    },
    {
      value: "12h 54m",
      label: "Longest build",
    },
    {
      value: "62 days",
      label: "Top streak",
    },
  ];

  const heatCells = HEATMAP_BY_RANGE[activityRange];
  const activeMonth = SIM_MONTHS[monthIdx];
  const maxBar = Math.max(...activeMonth.bars, 1);

  // Build SVG path segments for the Telemetry chart (solid purple segments + dashed idle bridge)
  const telemetrySvg = useMemo(() => {
    const W = 640;
    const H = 160;
    const padX = 4;
    const padTop = 12;
    const baseY = H - 10;
    const usableH = baseY - padTop;
    const stepX = (W - padX * 2) / (TELEMETRY_POINTS.length - 1);

    const coords = TELEMETRY_POINTS.map((p, idx) => ({
      x: padX + idx * stepX,
      y: baseY - (p.framesK / 105) * usableH,
      framesK: p.framesK,
      day: p.day,
    }));

    // Split into active segments (non-zero) and dashed zero bridges
    const solidPaths: string[] = [];
    const areaPaths: string[] = [];
    const dashedBridges: { x1: number; x2: number; y: number }[] = [];

    let i = 0;
    while (i < coords.length) {
      if (coords[i].framesK === 0) {
        const startIdx = i;
        while (i < coords.length && coords[i].framesK === 0) i++;
        const endIdx = i - 1;
        // Connect from startIdx to endIdx (or into next point)
        const leftX = startIdx > 0 ? coords[startIdx].x : coords[0].x;
        const rightX = coords[Math.min(endIdx, coords.length - 1)].x;
        dashedBridges.push({ x1: leftX, x2: rightX, y: baseY });
      } else {
        const startIdx = Math.max(0, i - 1);
        const segStart = i > 0 && coords[i - 1].framesK === 0 ? startIdx : i;
        const pts: typeof coords = [];
        if (segStart < i) pts.push(coords[segStart]);
        while (i < coords.length && coords[i].framesK > 0) {
          pts.push(coords[i]);
          i++;
        }
        if (i < coords.length && coords[i].framesK === 0) {
          pts.push(coords[i]);
        }
        if (pts.length >= 2) {
          const line = pts
            .map(
              (pt, idx) =>
                `${idx === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`,
            )
            .join(" ");
          solidPaths.push(line);
          const area = `${line} L${pts[pts.length - 1].x.toFixed(1)},${baseY} L${pts[0].x.toFixed(1)},${baseY} Z`;
          areaPaths.push(area);
        }
      }
    }

    return { W, H, baseY, coords, solidPaths, areaPaths, dashedBridges };
  }, []);

  function openEditModal() {
    setDraftName(displayName);
    setDraftHandle(handle.replace(/^@/, ""));
    setDraftBadge(badge);
    setDraftCover(coverSrc);
    setEditOpen(true);
  }

  function saveProfileEdits(e: FormEvent) {
    e.preventDefault();
    const cleanedName = draftName.trim() || displayName;
    const cleanedHandle =
      "@" + (draftHandle.trim().replace(/^@/, "") || "builder");
    const nextPrefs: ProfilePrefs = {
      displayName: cleanedName,
      handle: cleanedHandle,
      badge: draftBadge.trim().toUpperCase() || "PRO",
      coverSrc: draftCover,
    };
    setOverridePrefs(nextPrefs);
    if (storageKey) {
      try {
        localStorage.setItem(storageKey, JSON.stringify(nextPrefs));
      } catch {
        // ignore
      }
    }
    setEditOpen(false);
  }

  async function handleShare() {
    try {
      await navigator.clipboard?.writeText(window.location.href);
    } catch {
      // fallback silently
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  if (!isLoading && !user) {
    return (
      <div className="bui-prof-gate">
        <div className="bui-prof-gate-card">
          <span className="bui-prof-gate-icon">
            <Lock size={22} />
          </span>
          <h1>Sign in to view your BOSOQ Profile</h1>
          <p>
            Your builder profile tracks verified Chapter 01 simulations,
            activity streaks, and telemetry frames after you sign in.
          </p>
          <div className="bui-prof-gate-actions">
            <Link href="/login" className="bui-primary-btn">
              Sign in to BOSOQ
            </Link>
            <Link href="/profile?preview=logged-in" className="bui-outline-btn">
              Preview sample profile
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bui-prof-page">
      <div className="bui-prof-container">
        {/* Card 1: BoardUI Hero Profile + Stats + Activity Heatmap */}
        <section className="bui-prof-hero-card" aria-label="Builder profile">
          <div className="bui-prof-cover-wrap">
            <img
              src={coverSrc}
              alt={`${displayName} robotics banner`}
              className="bui-prof-cover-img"
            />
          </div>

          <div className="bui-prof-body">
            <div className="bui-prof-top-row">
              <div className="bui-prof-avatar" aria-hidden="true">
                {initials(displayName)}
              </div>

              <div className="bui-prof-actions">
                <button
                  type="button"
                  className="bui-prof-action-btn"
                  onClick={() => void handleShare()}
                >
                  {copied ? <Check size={14} /> : <Share2 size={14} />}
                  <span>{copied ? "Copied" : "Share"}</span>
                </button>
                <button
                  type="button"
                  className="bui-prof-action-btn"
                  onClick={openEditModal}
                >
                  <SquarePen size={14} />
                  <span>Edit</span>
                </button>
              </div>
            </div>

            <div className="bui-prof-identity">
              <h1>{displayName}</h1>
              <div className="bui-prof-handle-row">
                <span className="bui-prof-handle">{handle}</span>
                <span className="bui-prof-tier">{badge}</span>
              </div>
            </div>

            <div className="bui-prof-contrib">
              <span className="bui-prof-contrib-label">
                Lab XP this year
              </span>
              <div className="bui-prof-contrib-val-row">
                <strong>{yearlyXp}</strong>
                <span className="bui-prof-violet-pill">+14.8%</span>
              </div>
            </div>

            <div className="bui-prof-stats-grid">
              {statTiles.map((tile) => (
                <div key={tile.label} className="bui-prof-stat-tile">
                  <strong>{tile.value}</strong>
                  <span>{tile.label}</span>
                </div>
              ))}
            </div>

            {/* Activity Heatmap right inside Card 1 */}
            <div className="bui-prof-activity">
              <div className="bui-prof-activity-head">
                <div className="bui-prof-activity-title">
                  <span>Activity</span>
                  {hoverCell && (
                    <span className="bui-prof-activity-tip">
                      Day {hoverCell.idx + 1} · {hoverCell.level * 2} verified
                      runs
                    </span>
                  )}
                </div>
                <div
                  className="bui-prof-range-tabs"
                  role="tablist"
                  aria-label="Activity timeframe"
                >
                  {(["Weekly", "Monthly", "Yearly"] as TimeRange[]).map(
                    (tab) => (
                      <button
                        key={tab}
                        type="button"
                        role="tab"
                        aria-selected={activityRange === tab}
                        className={
                          "bui-prof-range-tab" +
                          (activityRange === tab ? " is-active" : "")
                        }
                        onClick={() => setActivityRange(tab)}
                      >
                        {tab}
                      </button>
                    ),
                  )}
                </div>
              </div>

              <div
                className="bui-prof-heatmap-grid"
                role="img"
                aria-label={`${activityRange} BOSOQ lab activity heatmap`}
              >
                {heatCells.map((lvl, idx) => (
                  <span
                    key={`${activityRange}-${idx}`}
                    className={`bui-prof-hcell lvl-${lvl}`}
                    onMouseEnter={() => setHoverCell({ idx, level: lvl })}
                    onMouseLeave={() => setHoverCell(null)}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Card 2: Simulations Monthly Bar Chart (BoardUI "Agents" card) */}
        <section
          className="bui-prof-chart-card"
          aria-label="Monthly lab simulations"
        >
          <div className="bui-prof-chart-head">
            <div>
              <span className="bui-prof-chart-eyebrow">Simulations</span>
              <h2 className="bui-prof-chart-big">
                {activeMonth.total} lab runs
              </h2>
            </div>

            <div className="bui-prof-month-nav">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() =>
                  setMonthIdx((i) => (i === 0 ? SIM_MONTHS.length - 1 : i - 1))
                }
              >
                <ChevronLeft size={14} />
              </button>
              <span>{activeMonth.month}</span>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => setMonthIdx((i) => (i + 1) % SIM_MONTHS.length)}
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>

          <div className="bui-prof-bars-wrap">
            {hoverBar !== null && (
              <div className="bui-prof-hover-pill">
                {activeMonth.month} {hoverBar + 1} ·{" "}
                {activeMonth.bars[hoverBar]} runs
              </div>
            )}
            <div className="bui-prof-bars">
              {activeMonth.bars.map((val, idx) => {
                const pct = val > 0 ? Math.max(10, (val / maxBar) * 100) : 0;
                return (
                  <div
                    key={`${activeMonth.month}-${idx}`}
                    className="bui-prof-bar-col"
                    onMouseEnter={() => setHoverBar(idx)}
                    onMouseLeave={() => setHoverBar(null)}
                  >
                    {val > 0 ? (
                      <div
                        className={
                          "bui-prof-bar-fill" +
                          (hoverBar === idx ? " is-hover" : "")
                        }
                        style={{ height: `${pct}%` }}
                      />
                    ) : (
                      <div className="bui-prof-bar-zero" />
                    )}
                  </div>
                );
              })}
            </div>
            <div className="bui-prof-axis-row">
              <span>{activeMonth.startLabel}</span>
              <span>{activeMonth.endLabel}</span>
            </div>
          </div>
        </section>

        {/* Card 3: Telemetry Frames Spline Chart (BoardUI "Tokens" card) */}
        <section
          className="bui-prof-chart-card"
          aria-label="Simulation telemetry frames"
        >
          <div className="bui-prof-chart-head">
            <div>
              <span className="bui-prof-chart-eyebrow">Telemetry</span>
              <div className="bui-prof-contrib-val-row">
                <h2 className="bui-prof-chart-big">667.7K frames</h2>
                <span className="bui-prof-violet-pill">+9.4%</span>
              </div>
            </div>
            {hoverTelemetry !== null && (
              <div className="bui-prof-hover-pill is-inline">
                {TELEMETRY_POINTS[hoverTelemetry].day} ·{" "}
                {TELEMETRY_POINTS[hoverTelemetry].framesK === 0
                  ? "Idle"
                  : `${(TELEMETRY_POINTS[hoverTelemetry].framesK * 6.4).toFixed(1)}K frames`}
              </div>
            )}
          </div>

          <div className="bui-prof-area-wrap">
            <svg
              viewBox={`0 0 ${telemetrySvg.W} ${telemetrySvg.H}`}
              className="bui-prof-area-svg"
              preserveAspectRatio="none"
              role="img"
              aria-label="Telemetry frames processed over time"
            >
              <defs>
                <linearGradient
                  id="buiProfVioletFill"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor="#a855f7" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="#a855f7" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {telemetrySvg.areaPaths.map((d, idx) => (
                <path
                  key={`area-${idx}`}
                  d={d}
                  fill="url(#buiProfVioletFill)"
                />
              ))}

              {telemetrySvg.dashedBridges.map((seg, idx) => (
                <line
                  key={`dash-${idx}`}
                  x1={seg.x1}
                  y1={seg.y}
                  x2={seg.x2}
                  y2={seg.y}
                  className="bui-prof-area-dash"
                  strokeWidth="1.4"
                  strokeDasharray="4 4"
                />
              ))}

              {telemetrySvg.solidPaths.map((d, idx) => (
                <path
                  key={`line-${idx}`}
                  d={d}
                  fill="none"
                  stroke="#a855f7"
                  strokeWidth="1.7"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              ))}

              {hoverTelemetry !== null && (
                <>
                  <line
                    x1={telemetrySvg.coords[hoverTelemetry].x}
                    y1={8}
                    x2={telemetrySvg.coords[hoverTelemetry].x}
                    y2={telemetrySvg.baseY}
                    stroke="#a855f7"
                    strokeOpacity="0.3"
                    strokeDasharray="3 3"
                  />
                  <circle
                    cx={telemetrySvg.coords[hoverTelemetry].x}
                    cy={telemetrySvg.coords[hoverTelemetry].y}
                    r="4.5"
                    fill="#9333ea"
                    stroke="#ffffff"
                    strokeWidth="2"
                  />
                </>
              )}

              {/* Invisible hover columns */}
              {telemetrySvg.coords.map((pt, idx) => (
                <rect
                  key={`hit-${idx}`}
                  x={pt.x - 11}
                  y={0}
                  width={22}
                  height={telemetrySvg.H}
                  fill="transparent"
                  onMouseEnter={() => setHoverTelemetry(idx)}
                  onMouseLeave={() => setHoverTelemetry(null)}
                />
              ))}
            </svg>

            <div className="bui-prof-axis-row">
              <span>Jun 14</span>
              <span>Today</span>
            </div>
          </div>
        </section>
      </div>

      {/* Edit Profile Modal */}
      {editOpen && (
        <div
          className="bui-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Edit profile"
          onClick={() => setEditOpen(false)}
        >
          <div
            className="bui-modal-card bui-prof-edit-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bui-modal-head">
              <div>
                <h2>Edit profile</h2>
                <p>Customize your BOSOQ builder display name, handle, and cover.</p>
              </div>
              <button
                type="button"
                className="bui-icon-close"
                aria-label="Close edit profile"
                onClick={() => setEditOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            <form className="bui-prof-edit-form" onSubmit={saveProfileEdits}>
              <label className="bui-prof-field">
                <span>Display name</span>
                <input
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  placeholder="Your display name"
                  required
                />
              </label>

              <div className="bui-prof-field-row">
                <label className="bui-prof-field">
                  <span>Handle</span>
                  <input
                    type="text"
                    value={draftHandle}
                    onChange={(e) => setDraftHandle(e.target.value)}
                    placeholder="bhaumik"
                  />
                </label>

                <div className="bui-prof-field">
                  <span>Track badge</span>
                  <FilterDropdown
                    ariaLabel="Select track badge"
                    value={draftBadge}
                    options={["PRO", "BUILDER", "CHAPTER 01", "PHYSICAL AI"]}
                    fullWidth
                    align="left"
                    onChange={(next) => setDraftBadge(next)}
                  />
                </div>
              </div>

              <div className="bui-prof-field">
                <span>Cover banner</span>
                <div className="bui-prof-cover-picker">
                  {COVER_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      className={
                        "bui-prof-cover-opt" +
                        (draftCover === preset.src ? " is-selected" : "")
                      }
                      onClick={() => setDraftCover(preset.src)}
                    >
                      <img src={preset.src} alt={preset.label} />
                      <span>{preset.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="bui-prof-edit-actions">
                <button
                  type="button"
                  className="bui-outline-btn"
                  onClick={() => setEditOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="bui-primary-btn">
                  Save changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
