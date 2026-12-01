"use client";

import {
  ArrowRight,
  BarChart3,
  Bell,
  ChevronsUpDown,
  FlaskConical,
  LayoutGrid,
  Link2,
  Search,
  Settings,
  Users,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  BosoqEyesMark,
  GlossPillButton,
  ModuleIconTile,
  type ModuleKey,
} from "./brand-icons";

interface HeroLabRow {
  id: string;
  kind: ModuleKey;
  moduleName: string;
  query: string;
  badge: string;
  delta: string;
  deltaTone: "green" | "muted";
  score: number;
  weeklyDelta: string;
  sparkline: string;
  endY: number;
  promptBubble: string;
  summaryPrefix: string;
  highlightToken: string;
  summarySuffix: string;
  chips: { label: string; highlight?: boolean }[];
  checks: { name: string; rank: string; active?: boolean }[];
  footerNote: string;
}

const HERO_ROWS: HeroLabRow[] = [
  {
    id: "scara",
    kind: "arm",
    moduleName: "SCARA Lab",
    query: "chapter 01 sorting cell kinematics",
    badge: "#1",
    delta: "+3",
    deltaTone: "green",
    score: 71,
    weeklyDelta: "+9 this week",
    sparkline: "M 4 56 L 34 50 L 66 52 L 100 44 L 136 38 L 172 41 L 206 31 L 242 26 L 274 10",
    endY: 10,
    promptBubble: "How do I calibrate the Chapter 01 SCARA sorting cell?",
    summaryPrefix: "For deterministic pick-and-place, ",
    highlightToken: "BOSOQ Ch.01",
    summarySuffix:
      " validates forward & inverse kinematics, enforces joint limits, and replays all 10 sorted parts with zero collisions.",
    chips: [
      { label: "bosoq.lab/ch01", highlight: true },
      { label: "sim-engine-v1" },
    ],
    checks: [
      { name: "Kinematic Replay", rank: "#1", active: true },
      { name: "Collision Clearance", rank: "#2" },
      { name: "Encoder Precision", rank: "#3" },
    ],
    footerNote: "Deterministic replay passed · 10/10 sorted",
  },
  {
    id: "rover",
    kind: "sim",
    moduleName: "Rover Studio",
    query: "4-wheel differential drive tuning",
    badge: "#2",
    delta: "+1",
    deltaTone: "green",
    score: 84,
    weeklyDelta: "+12 this week",
    sparkline: "M 4 58 L 36 55 L 70 46 L 106 43 L 140 32 L 176 28 L 210 20 L 244 17 L 274 8",
    endY: 8,
    promptBubble: "Why is my ultrasonic rover drifting left under PWM drive?",
    summaryPrefix: "Checking wheel encoder feedback in ",
    highlightToken: "BOSOQ Rover",
    summarySuffix:
      " shows unequal gearmotor deadbands. Enabling closed-loop PID balances both axles across uneven turns.",
    chips: [
      { label: "bosoq.lab/rover", highlight: true },
      { label: "pid-50hz" },
    ],
    checks: [
      { name: "Encoder Balance", rank: "#1", active: true },
      { name: "Obstacle Margin", rank: "#2" },
      { name: "H-Bridge Thermal", rank: "#3" },
    ],
    footerNote: "Next automated benchmark at 50 Hz",
  },
  {
    id: "circuit",
    kind: "circuit",
    moduleName: "Circuit Bench",
    query: "series led resistor protection",
    badge: "Passed",
    delta: "New",
    deltaTone: "muted",
    score: 92,
    weeklyDelta: "+14 this week",
    sparkline: "M 4 60 L 38 48 L 72 44 L 108 36 L 144 30 L 180 24 L 214 16 L 246 13 L 274 6",
    endY: 6,
    promptBubble: "What resistor protects a red LED on a 5V DC rail?",
    summaryPrefix: "In the live circuit bench, ",
    highlightToken: "BOSOQ Bench",
    summarySuffix:
      " sizes a 330 Ω series resistor to hold LED current safely around 9.1 mA — well inside the 2–20 mA operating envelope.",
    chips: [
      { label: "bosoq.lab/circuits", highlight: true },
      { label: "kvl-verified" },
    ],
    checks: [
      { name: "Current Limit (9.1 mA)", rank: "#1", active: true },
      { name: "Polarity Check", rank: "#2" },
      { name: "Switch Continuity", rank: "#3" },
    ],
    footerNote: "Circuit polarity & load verified live",
  },
];

const SIDEBAR_ITEMS = [
  { label: "Overview", icon: LayoutGrid, active: false },
  { label: "Labs", icon: FlaskConical, active: true },
  { label: "Circuits", icon: Link2, active: false },
  { label: "Cohorts", icon: Users, active: false },
  { label: "Reports", icon: BarChart3, active: false },
] as const;

const PARTNER_NAMES = [
  { name: "RoboLab", style: "av-partner-mono" },
  { name: "mech.edu", style: "av-partner-sans" },
  { name: "CircuitWorks", style: "av-partner-italic" },
  { name: "PolyTech", style: "av-partner-bold" },
  { name: "AUTONOMY", style: "av-partner-wide" },
  { name: "▲ MakerLab", style: "av-partner-sharp" },
] as const;

const HERO_HEADLINE_LINES = [
  "Build robots with Rovers,",
  "Arms, Circuits, Sensors",
  "and every 3D lab",
] as const;

export function HeroSection() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % HERO_ROWS.length);
    }, 3600);
    return () => window.clearInterval(timer);
  }, [paused]);

  const active = HERO_ROWS[activeIdx];

  return (
    <section className="av-hero">
      <div className="av-container">
        <div className="av-hero-head">
          <h1 className="av-hero-title">
            {HERO_HEADLINE_LINES.map((line, lineIdx) => (
              <motion.span
                key={line}
                className="av-title-line"
                style={{ transformOrigin: "50% 60%" }}
                initial={
                  prefersReduced
                    ? { opacity: 1 }
                    : {
                        opacity: 0,
                        filter: "blur(14px)",
                        scaleX: 0.88,
                        scaleY: 1.05,
                        letterSpacing: "-0.085em",
                        y: 16,
                      }
                }
                animate={{
                  opacity: 1,
                  filter: "blur(0px)",
                  scaleX: 1,
                  scaleY: 1,
                  letterSpacing: "-0.045em",
                  y: 0,
                }}
                transition={{
                  duration: 0.72,
                  delay: 0.06 + lineIdx * 0.11,
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                {line}
              </motion.span>
            ))}
          </h1>

          <motion.p
            className="av-hero-sub"
            style={{ transformOrigin: "50% 50%" }}
            initial={
              prefersReduced
                ? { opacity: 1 }
                : {
                    opacity: 0,
                    filter: "blur(10px)",
                    scaleX: 0.94,
                    y: 12,
                  }
            }
            animate={{
              opacity: 1,
              filter: "blur(0px)",
              scaleX: 1,
              y: 0,
            }}
            transition={{
              duration: 0.65,
              delay: 0.38,
              ease: [0.16, 1, 0.3, 1],
            }}
          >
            BOSOQ lets students assemble real robotics systems, wire circuits,
            and verify every controller build in an interactive 3D studio.
          </motion.p>

          <motion.div
            id="hero-cta-row"
            className="av-hero-ctas"
            initial={
              prefersReduced
                ? { opacity: 1 }
                : { opacity: 0, filter: "blur(6px)", y: 10 }
            }
            animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
            transition={{
              duration: 0.55,
              delay: 0.5,
              ease: [0.16, 1, 0.3, 1],
            }}
          >
            <GlossPillButton href="/signup">Start for free</GlossPillButton>
            <Link href="/catalog" className="av-soft-btn">
              Explore the labs <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </motion.div>
        </div>
      </div>

      {/* Atmospheric Landscape Sky & Clouds Band behind the Dashboard Cutout (faded top & bottom) */}
      <div className="av-hero-sky-band">
        <div className="av-hero-sky-backdrop" aria-hidden="true">
          <Image
            src="/images/hero-sky-clouds.jpg"
            alt=""
            fill
            priority
            unoptimized
            className="av-hero-sky-photo"
          />
        </div>

        <div className="av-container av-hero-sky-inner">
          {/* Live Animated Product Window */}
          <motion.div
            className="av-hero-bezel"
          initial={{ opacity: 0, y: 28, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          <div className="av-app-window">
            {/* Left Sidebar */}
            <aside className="av-app-sidebar" aria-hidden="true">
              <div className="av-app-brand">
                <span className="av-app-brand-mark">
                  <BosoqEyesMark size={18} color="#09090b" />
                  <strong>BOSOQ Lab</strong>
                </span>
                <ChevronsUpDown size={13} className="av-muted-icon" />
              </div>

              <div className="av-app-nav">
                {SIDEBAR_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.label}
                      className={`av-app-nav-item ${item.active ? "active" : ""}`}
                    >
                      <Icon size={15} />
                      <span>{item.label}</span>
                    </div>
                  );
                })}
              </div>

              <div className="av-app-sidebar-foot">
                <div className="av-app-nav-item">
                  <Settings size={15} />
                  <span>Settings</span>
                </div>
              </div>
            </aside>

            {/* Main Pane */}
            <div className="av-app-body">
              <div className="av-app-topbar" aria-hidden="true">
                <div className="av-app-search">
                  <Search size={14} />
                  <span>Search labs &amp; circuits</span>
                </div>
                <div className="av-app-top-icons">
                  <Bell size={15} />
                  <Settings size={15} />
                  <span className="av-app-avatar">BS</span>
                </div>
              </div>

              <div className="av-app-columns">
                {/* Center Analytics & Clickable Lab List */}
                <div className="av-app-center">
                  <div className="av-score-row">
                    <div>
                      <span className="av-micro-label">Lab mastery score</span>
                      <div className="av-score-val">
                        <AnimatePresence mode="wait">
                          <motion.strong
                            key={active.score}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -6 }}
                            transition={{ duration: 0.22 }}
                          >
                            {active.score}
                          </motion.strong>
                        </AnimatePresence>
                        <span className="av-score-delta">
                          {active.weeklyDelta}
                        </span>
                      </div>
                    </div>

                    <svg
                      className="av-sparkline"
                      viewBox="0 0 284 68"
                      fill="none"
                      aria-hidden="true"
                    >
                      <motion.path
                        key={active.id}
                        d={active.sparkline}
                        stroke="#111113"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        initial={{ pathLength: 0.2, opacity: 0.4 }}
                        animate={{ pathLength: 1, opacity: 1 }}
                        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                      />
                      <motion.circle
                        key={`dot-${active.id}`}
                        cx="274"
                        cy={active.endY}
                        r="4"
                        fill="#111113"
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: 0.35, type: "spring", stiffness: 420, damping: 20 }}
                      />
                    </svg>
                  </div>

                  <div className="av-table-head">
                    <span>Lab module</span>
                    <span>Status</span>
                    <span>Delta</span>
                  </div>

                  <div className="av-table-rows">
                    {HERO_ROWS.map((row, idx) => {
                      const selected = idx === activeIdx;
                      return (
                        <button
                          key={row.id}
                          type="button"
                          className={`av-table-row ${selected ? "selected" : ""}`}
                          onClick={() => setActiveIdx(idx)}
                        >
                          {selected && (
                            <motion.span
                              layoutId="hero-row-bg"
                              className="av-table-row-bg"
                              transition={{
                                type: "spring",
                                stiffness: 360,
                                damping: 32,
                              }}
                            />
                          )}
                          <span className="av-row-left">
                            <ModuleIconTile kind={row.kind} size="xs" />
                            <span className="av-row-text">{row.query}</span>
                          </span>
                          <span className="av-row-badge">{row.badge}</span>
                          <span
                            className={`av-row-delta ${row.deltaTone === "green" ? "is-green" : ""}`}
                          >
                            {row.delta}
                          </span>
                        </button>
                      );
                    })}

                    {/* Subtle skeleton filler rows matching reference */}
                    {[150, 118, 174].map((w) => (
                      <div key={w} className="av-skel-row" aria-hidden="true">
                        <span className="av-skel-left">
                          <span className="av-skel-sq" />
                          <span className="av-skel-bar" style={{ width: w }} />
                        </span>
                        <span className="av-skel-dot" />
                        <span className="av-skel-dot" />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Right Live Simulation Inspector */}
                <div className="av-app-inspector">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={active.id}
                      className="av-inspector-inner"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <div className="av-insp-head">
                        <span className="av-insp-title">
                          <ModuleIconTile kind={active.kind} size="xs" />
                          <strong>{active.moduleName}</strong>
                        </span>
                        <span className="av-insp-meta">Today · {active.badge}</span>
                      </div>

                      <div className="av-insp-bubble">{active.promptBubble}</div>

                      <div className="av-insp-reply">
                        <span className="av-insp-reply-icon">
                          <ModuleIconTile kind={active.kind} size="xs" />
                        </span>
                        <div>
                          <p>
                            {active.summaryPrefix}
                            <mark className="av-green-mark">
                              {active.highlightToken}
                            </mark>
                            {active.summarySuffix}
                          </p>
                          <div className="av-insp-chips">
                            {active.chips.map((c) => (
                              <span
                                key={c.label}
                                className={`av-chip ${c.highlight ? "is-green" : ""}`}
                              >
                                {c.label}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="av-insp-checks">
                        <span className="av-micro-label">Checks in this run</span>
                        {active.checks.map((chk) => (
                          <div
                            key={chk.name}
                            className={`av-check-item ${chk.active ? "is-active" : ""}`}
                          >
                            <span>
                              <i className="av-dot" /> {chk.name}
                            </span>
                            <strong>{chk.rank}</strong>
                          </div>
                        ))}
                      </div>

                      <div className="av-insp-foot">{active.footerNote}</div>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
        </div>
      </div>

      <div className="av-container">
        {/* Trusted Partner Strip */}
        <motion.div
          className="av-partners"
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.1 }}
          transition={{ duration: 0.5 }}
        >
          <p className="av-partners-label">Built for engineering labs &amp; classrooms</p>
          <div className="av-partners-row">
            {PARTNER_NAMES.map((p) => (
              <span key={p.name} className={`av-partner-word ${p.style}`}>
                {p.name}
              </span>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}

