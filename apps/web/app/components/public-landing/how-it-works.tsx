"use client";

import { Check, RotateCw, Search } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  BosoqEyesMark,
  GlossPillButton,
  ModuleIconTile,
  type ModuleKey,
} from "./brand-icons";

const STEPS = [
  {
    num: "01",
    title: "See where your build stands",
    body: "BOSOQ runs your wiring and kinematics through deterministic checks and shows what passes, what faults, and why.",
  },
  {
    num: "02",
    title: "Fix what's missing",
    body: "For each failed checkpoint, BOSOQ highlights the exact resistor, pinout, or joint angle to adjust right beside the bench.",
  },
  {
    num: "03",
    title: "Simulate and verify again",
    body: "Re-run the deterministic 3D physics loop and confirm browser and server replay parity in under a second.",
  },
] as const;

const RUN_HISTORY: {
  when: string;
  kind: ModuleKey;
  label?: string;
  skelW?: number;
  rank?: string;
}[] = [
  { when: "Today", kind: "arm", label: "SCARA Sorting Cell" },
  { when: "Today", kind: "circuit", label: "Series LED Bench" },
  { when: "Today", kind: "sensor", label: "Ultrasonic Array" },
  { when: "Today", kind: "sim", label: "Conveyor Replay" },
  { when: "Yesterday", kind: "arm", skelW: 94 },
  { when: "Yesterday", kind: "circuit", skelW: 112 },
  { when: "Yesterday", kind: "sensor", skelW: 84 },
  { when: "Yesterday", kind: "sim", skelW: 102 },
  { when: "2 days ago", kind: "arm", skelW: 88, rank: "#4" },
];

export function HowItWorksSection() {
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const t = window.setInterval(() => {
      setStep((s) => (s + 1) % STEPS.length);
    }, 5200);
    return () => window.clearInterval(t);
  }, [paused, step]);

  return (
    <section id="how-it-works" className="av-section">
      <div className="av-container">
        <motion.div
          className="av-center-head"
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.5 }}
        >
          <span className="av-pill-eyebrow">
            <RotateCw size={12} aria-hidden="true" /> How it works
          </span>
          <h2>Find the fault, fix the build, pass the lab</h2>
          <p>
            BOSOQ catches the exact circuit or kinematics bug blocking your
            robot, guides the adjustment, and re-verifies every run live.
          </p>
          <div className="av-center-ctas">
            <GlossPillButton href="/signup">Start Chapter 01</GlossPillButton>
            <Link href="/request-demo" className="av-soft-btn">
              Book a demo
            </Link>
          </div>
        </motion.div>

        <motion.div
          className="av-hiw-card"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55 }}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          {/* Left 3-step interactive accordion with progress bar */}
          <div className="av-hiw-steps" role="tablist" aria-label="Workflow steps">
            {STEPS.map((item, idx) => {
              const active = idx === step;
              return (
                <button
                  key={item.num}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`av-hiw-tab ${active ? "is-active" : ""}`}
                  onClick={() => setStep(idx)}
                >
                  <div className="av-hiw-tab-head">
                    <span className="av-hiw-num">{item.num}</span>
                    <strong>{item.title}</strong>
                  </div>

                  <AnimatePresence initial={false}>
                    {active && (
                      <motion.p
                        key="body"
                        className="av-hiw-tab-body"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      >
                        {item.body}
                      </motion.p>
                    )}
                  </AnimatePresence>

                  {active && (
                    <span className="av-hiw-progress-track" aria-hidden="true">
                      <motion.span
                        key={`prog-${step}-${paused ? "p" : "r"}`}
                        className="av-hiw-progress-fill"
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: paused ? 0.45 : 1 }}
                        transition={{
                          duration: paused ? 0.3 : 5.2,
                          ease: "linear",
                        }}
                      />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Right Animated Stage */}
          <div className="av-hiw-stage">
            <AnimatePresence mode="wait">
              {step === 0 && (
                <motion.div
                  key="stage-0"
                  className="av-hiw-pane"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                >
                  <div className="av-hiw-sheet">
                    <div className="av-hiw-searchbar">
                      <Search size={14} aria-hidden="true" />
                      <span>chapter 01 sorting cell kinematics</span>
                    </div>
                    <span className="av-micro-label av-hiw-sublabel">
                      Run history (126)
                    </span>
                    <div className="av-hiw-run-list">
                      {RUN_HISTORY.map((r, i) => (
                        <div
                          key={`${r.when}-${i}`}
                          className={`av-hiw-run-row ${i === 0 ? "is-first" : ""}`}
                        >
                          <span className="av-run-when">{r.when}</span>
                          <span className="av-run-mod">
                            <ModuleIconTile kind={r.kind} size="xs" />
                            {r.label ? (
                              <span>{r.label}</span>
                            ) : (
                              <span
                                className="av-skel-bar"
                                style={{ width: r.skelW }}
                              />
                            )}
                          </span>
                          {r.rank && <span className="av-run-rank">{r.rank}</span>}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Floating Elevated Inspector Card */}
                  <motion.div
                    className="av-hiw-float-card"
                    initial={{ opacity: 0, x: 18, y: 8 }}
                    animate={{ opacity: 1, x: 0, y: 0 }}
                    transition={{ delay: 0.12, duration: 0.38 }}
                  >
                    <div className="av-float-head">
                      <span className="av-float-title">
                        <ModuleIconTile kind="arm" size="xs" />
                        <strong>SCARA · chapter 01 cell…</strong>
                      </span>
                      <span className="av-float-time">Today at 9:00</span>
                    </div>
                    <span className="av-micro-label">Checks in this replay</span>
                    <div className="av-float-list">
                      <div className="av-float-item is-green">
                        <strong>
                          BOSOQ Engine <small>Passed</small>
                        </strong>
                        <p>
                          Sorted 10/10 items cleanly in 1.11 s with zero joint
                          overloads.
                        </p>
                      </div>
                      <div className="av-float-item">
                        <strong>Fixture Clearance</strong>
                        <p>Minimum arm-to-rail margin stayed above 14 mm.</p>
                      </div>
                      <div className="av-float-item">
                        <strong>Encoder Step</strong>
                        <p>Quantized feedback matched reference seed 73.</p>
                      </div>
                    </div>
                    <span className="av-micro-label">Tests it ran (3)</span>
                    <div className="av-float-pills">
                      <span>
                        <Search size={11} /> fk/ik bounds
                      </span>
                      <span>
                        <Search size={11} /> collision sweep
                      </span>
                      <span>
                        <Search size={11} /> belt timing
                      </span>
                    </div>
                  </motion.div>
                </motion.div>
              )}

              {step === 1 && (
                <motion.div
                  key="stage-1"
                  className="av-hiw-pane"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                >
                  <div className="av-hiw-sheet av-hiw-doc-sheet">
                    <div className="av-doc-meta">
                      <span className="av-doc-badge">Draft</span>
                      <span>bosoq.lab/ch01/calibration · Saved</span>
                    </div>
                    <h3>SCARA Sorting Cell Calibration</h3>
                    <p>
                      Both motion profiles place parts onto the target bin. The
                      damped trapezoidal curve reduces peak torque on Joint 2
                      and clears the divider rail with 16 mm margin.
                    </p>
                    <table className="av-doc-table">
                      <thead>
                        <tr>
                          <th />
                          <th>Calibrated</th>
                          <th>Default</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td>Zero collisions</td>
                          <td>
                            <strong>Yes</strong>
                          </td>
                          <td>No</td>
                        </tr>
                        <tr>
                          <td>Belt sync &lt; 1.25 s</td>
                          <td>
                            <strong>Yes</strong>
                          </td>
                          <td>Yes</td>
                        </tr>
                        <tr>
                          <td>Mean cycle</td>
                          <td>
                            <strong>1.11 s</strong>
                          </td>
                          <td>1.64 s</td>
                        </tr>
                      </tbody>
                    </table>
                    <div className="av-fix-lines" aria-hidden="true">
                      <span style={{ width: "62%" }} />
                      <span style={{ width: "80%" }} />
                    </div>
                  </div>

                  {/* Floating Checklist Card */}
                  <motion.div
                    className="av-hiw-float-checklist"
                    initial={{ opacity: 0, x: 18, y: 8 }}
                    animate={{ opacity: 1, x: 0, y: 0 }}
                    transition={{ delay: 0.12, duration: 0.38 }}
                  >
                    <div className="av-float-check-head">
                      <BosoqEyesMark size={16} color="#09090b" />
                      <span>What BOSOQ verifies</span>
                    </div>
                    <ul>
                      <li>
                        <span className="av-green-chk">
                          <Check size={11} strokeWidth={3} />
                        </span>
                        Joint limits within ±135°
                      </li>
                      <li>
                        <span className="av-green-chk">
                          <Check size={11} strokeWidth={3} />
                        </span>
                        Side-by-side telemetry diff
                      </li>
                      <li>
                        <span className="av-green-chk">
                          <Check size={11} strokeWidth={3} />
                        </span>
                        Safe stop latch verified
                      </li>
                    </ul>
                  </motion.div>
                </motion.div>
              )}

              {step === 2 && (
                <motion.div
                  key="stage-2"
                  className="av-hiw-pane"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                >
                  <div className="av-hiw-sheet av-hiw-doc-sheet">
                    <div className="av-doc-meta">
                      <span className="av-doc-badge is-green">Verified</span>
                      <span>bosoq.lab/ch01/replay-seed-73 · Matched</span>
                    </div>
                    <h3>Deterministic Replay Confirmed</h3>
                    <p>
                      Browser Web Worker output matched server-side grading byte
                      for byte across all ten conveyor items.
                    </p>
                    <div className="av-replay-bars">
                      <div className="av-replay-row">
                        <span>Attempt #1 · Raw wiring</span>
                        <div className="av-replay-track">
                          <motion.div
                            className="av-replay-fill is-muted"
                            initial={{ width: 0 }}
                            animate={{ width: "42%" }}
                            transition={{ duration: 0.55 }}
                          />
                        </div>
                        <strong>42%</strong>
                      </div>
                      <div className="av-replay-row">
                        <span>Attempt #2 · Resistor &amp; IK fix</span>
                        <div className="av-replay-track">
                          <motion.div
                            className="av-replay-fill is-blue"
                            initial={{ width: 0 }}
                            animate={{ width: "81%" }}
                            transition={{ duration: 0.65, delay: 0.08 }}
                          />
                        </div>
                        <strong>81%</strong>
                      </div>
                      <div className="av-replay-row">
                        <span>Attempt #3 · Final verified run</span>
                        <div className="av-replay-track">
                          <motion.div
                            className="av-replay-fill is-green"
                            initial={{ width: 0 }}
                            animate={{ width: "100%" }}
                            transition={{ duration: 0.75, delay: 0.16 }}
                          />
                        </div>
                        <strong>100%</strong>
                      </div>
                    </div>
                  </div>

                  <motion.div
                    className="av-hiw-float-checklist"
                    initial={{ opacity: 0, x: 18, y: 8 }}
                    animate={{ opacity: 1, x: 0, y: 0 }}
                    transition={{ delay: 0.12, duration: 0.38 }}
                  >
                    <div className="av-float-check-head">
                      <BosoqEyesMark size={16} color="#09090b" />
                      <span>Replay Parity</span>
                    </div>
                    <ul>
                      <li>
                        <span className="av-green-chk">
                          <Check size={11} strokeWidth={3} />
                        </span>
                        10/10 parts placed accurately
                      </li>
                      <li>
                        <span className="av-green-chk">
                          <Check size={11} strokeWidth={3} />
                        </span>
                        1.109 s detect-to-release
                      </li>
                      <li>
                        <span className="av-green-chk">
                          <Check size={11} strokeWidth={3} />
                        </span>
                        Rubric report ready for export
                      </li>
                    </ul>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

