"use client";

import { FileText, RotateCw } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { ModuleIconTile, type ModuleKey } from "./brand-icons";

const LIVE_CHECKS: {
  name: string;
  kind: ModuleKey;
  status: string;
  tone: "green" | "red";
}[] = [
  { name: "SCARA Kinematics", kind: "arm", status: "Passed #1", tone: "green" },
  { name: "Circuit Protection", kind: "circuit", status: "Verified", tone: "green" },
  { name: "Ultrasonic Array", kind: "sensor", status: "Passed #2", tone: "green" },
  { name: "Rover PID Drive", kind: "rover", status: "Rank 2", tone: "green" },
  { name: "Conveyor Interlock", kind: "sim", status: "Fault caught", tone: "red" },
];

const MASTERY_SEGMENTS = [
  { label: "Circuits", pct: 31, color: "#ffffff" },
  { label: "Mechanics", pct: 24, color: "#52525b" },
  { label: "Control", pct: 18, color: "#3f3f46" },
  { label: "Autonomy", pct: 27, color: "#27272a" },
] as const;

export function BentoFeatures() {
  const [scanRow, setScanRow] = useState(0);
  const [applied, setApplied] = useState(true);

  useEffect(() => {
    const t = window.setInterval(() => {
      setScanRow((prev) => (prev + 1) % LIVE_CHECKS.length);
    }, 2100);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    const t = window.setInterval(() => {
      setApplied((v) => !v);
    }, 3400);
    return () => window.clearInterval(t);
  }, []);

  return (
    <section id="features" className="av-section">
      <div className="av-container">
        <motion.div
          className="av-center-head"
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.5 }}
        >
          <span className="av-pill-eyebrow">FEATURES</span>
          <h2>See how every robot comes together</h2>
          <p>
            BOSOQ checks every wire, joint, and controller loop as you build.
            Then it shows you exactly what to fix so the simulation passes.
          </p>
        </motion.div>

        <div className="av-bento-grid">
          {/* Card 1: Magnifying Glass Scanning Fault */}
          <motion.article
            className="av-bento-card"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5 }}
          >
            <div className="av-bento-stage av-mag-stage" aria-hidden="true">
              <div className="av-mag-bg-text">
                <p>
                  BOSOQ runs real-time nodal checks across every bench loop. The
                  5 V regulated DC supply feeds the series branch and switch
                  path. Unlike open-loop kits, every terminal enforces valid
                  ratings for each node. However, it flags{" "}
                  <span className="av-fault-text">no resistor limit</span> when
                  LED current exceeds 20 mA on a desktop rail. Safe loads start
                  at 330 Ω with a verified return path to ground.
                </p>
              </div>

              {/* Animated Magnifying Glass with magnified inner view */}
              <motion.div
                className="av-mag-loupe-wrap"
                animate={{
                  x: [-28, 12, 4, -28],
                  y: [-4, 6, -2, -4],
                }}
                transition={{
                  duration: 6.4,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              >
                <div className="av-mag-lens">
                  <div className="av-mag-zoom-copy">
                    <span>than 20 mA on</span>
                    <strong className="av-mag-fault-word">
                      no resistor limit
                      <svg
                        viewBox="0 0 180 10"
                        className="av-squiggle"
                        preserveAspectRatio="none"
                      >
                        <path
                          d="M0 5 Q 6 0, 12 5 T 24 5 T 36 5 T 48 5 T 60 5 T 72 5 T 84 5 T 96 5 T 108 5 T 120 5 T 132 5 T 144 5 T 156 5 T 168 5 T 180 5"
                          fill="none"
                          stroke="#ef4444"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                        />
                      </svg>
                    </strong>
                    <span>start at 330 Ω</span>
                  </div>
                </div>
                <div className="av-mag-handle" />
              </motion.div>
            </div>

            <div className="av-bento-foot">
              <h3>Catch wiring mistakes</h3>
              <p>
                BOSOQ inspects every circuit and mechanical joint in real time
                and flags shorts, overcurrent, or collisions before you run.
              </p>
            </div>
          </motion.article>

          {/* Card 2: Every lab, verified live */}
          <motion.article
            className="av-bento-card"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5, delay: 0.08 }}
          >
            <div className="av-bento-stage av-feed-stage">
              <div className="av-feed-window">
                <div className="av-feed-head">
                  <span>Daily checks · 09:00</span>
                  <span className="av-feed-ok">
                    <i className="av-dot" /> All engines checked
                  </span>
                </div>
                <div className="av-feed-list">
                  {LIVE_CHECKS.map((row, idx) => (
                    <div
                      key={row.name}
                      className={`av-feed-row ${idx === scanRow ? "is-scanning" : ""}`}
                    >
                      <span className="av-feed-row-l">
                        <ModuleIconTile kind={row.kind} size="sm" />
                        <strong>{row.name}</strong>
                      </span>
                      <span className={`av-feed-status is-${row.tone}`}>
                        <i className="av-dot" />
                        {row.status}
                      </span>
                    </div>
                  ))}
                  <div className="av-feed-skel" aria-hidden="true">
                    <span className="av-skel-sq" />
                    <span className="av-skel-bar" style={{ width: 92 }} />
                  </div>
                </div>
              </div>
            </div>

            <div className="av-bento-foot">
              <h3>Every subsystem, checked live</h3>
              <p>
                Kinematics, circuits, sensors, PID drive, and safety interlocks
                verified deterministically on every simulation step.
              </p>
            </div>
          </motion.article>

          {/* Card 3: Guided fixes, not guesswork */}
          <motion.article
            className="av-bento-card"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5, delay: 0.12 }}
          >
            <div className="av-bento-stage av-fix-stage">
              <div className="av-fix-window">
                <div className="av-fix-head">
                  <span className="av-fix-path">
                    <FileText size={14} aria-hidden="true" />
                    bosoq.lab/ch01-circuit
                  </span>
                  <button
                    type="button"
                    className={`av-fix-pill ${applied ? "is-applied" : ""}`}
                    onClick={() => setApplied((v) => !v)}
                  >
                    {applied ? "Applied" : "Apply fix"}
                  </button>
                </div>

                <div className="av-fix-lines" aria-hidden="true">
                  <span style={{ width: "44%" }} />
                  <span style={{ width: "86%" }} />
                  <span style={{ width: "68%" }} />
                </div>

                <motion.div
                  className={`av-fix-callout ${applied ? "is-applied" : ""}`}
                  animate={{
                    borderLeftColor: applied ? "#16a34a" : "#2563eb",
                  }}
                  transition={{ duration: 0.25 }}
                >
                  <div className="av-fix-callout-top">
                    <strong>Why did LED current spike?</strong>
                    <span className="av-fix-tag">
                      <RotateCw size={11} aria-hidden="true" />
                      Suggestion
                    </span>
                  </div>
                  <p>
                    Set the series resistor to 330 Ω to hold current near 9.1 mA
                    across the 5 V regulated supply.
                  </p>
                </motion.div>

                <div className="av-fix-lines" aria-hidden="true">
                  <span style={{ width: "78%" }} />
                  <span style={{ width: "54%" }} />
                </div>
              </div>
            </div>

            <div className="av-bento-foot">
              <h3>Fixes, not dead ends</h3>
              <p>
                Every failed checkpoint pinpoints the exact component or wire to
                adjust. Apply the fix and re-run to watch telemetry turn green.
              </p>
            </div>
          </motion.article>

          {/* Card 4: Dark Mastery Breakdown Card (Pure Black!) */}
          <motion.article
            className="av-bento-card is-dark"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5, delay: 0.16 }}
          >
            <div className="av-bento-stage av-dark-stage">
              <div className="av-dark-metric-wrap">
                <span className="av-dark-label">
                  Lab mastery, robotics fundamentals
                </span>
                <div className="av-dark-big-row">
                  <strong>31%</strong>
                  <span className="av-dark-delta">+9 pts in 30 days</span>
                </div>

                <div className="av-seg-bar" aria-hidden="true">
                  {MASTERY_SEGMENTS.map((seg, i) => (
                    <motion.span
                      key={seg.label}
                      className="av-seg-chunk"
                      style={{
                        flexGrow: seg.pct,
                        background: seg.color,
                      }}
                      initial={{ scaleX: 0 }}
                      whileInView={{ scaleX: 1 }}
                      viewport={{ once: true, amount: 0.4 }}
                      transition={{
                        duration: 0.65,
                        delay: 0.12 * i,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    />
                  ))}
                </div>

                <div className="av-dark-legend">
                  {MASTERY_SEGMENTS.map((seg, idx) => (
                    <div
                      key={seg.label}
                      className={`av-dark-legend-item ${idx === 0 ? "is-primary" : ""}`}
                    >
                      <span>
                        <i
                          className="av-dot"
                          style={{ background: seg.color }}
                        />
                        {seg.label}
                      </span>
                      <strong>{seg.pct}%</strong>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="av-bento-foot">
              <h3>Master the full stack</h3>
              <p>
                Track progress across circuits, mechanical assembly, controller
                tuning, and autonomous systems in one unified rubric.
              </p>
            </div>
          </motion.article>
        </div>
      </div>
    </section>
  );
}

