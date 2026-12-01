"use client";

import { Check, Search } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import {
  BosoqEyesMark,
  GlossPillButton,
  ModuleIconTile,
  type ModuleKey,
} from "./brand-icons";

const ENGINE_ICONS: ModuleKey[] = ["arm", "circuit", "sensor", "sim", "rover"];

export function IsometricMetricsSection() {
  return (
    <section className="av-section">
      <div className="av-container">
        {/* Top Split + Animated Isometric 3D Wireframe Layers */}
        <div className="av-iso-split">
          <motion.div
            className="av-iso-copy"
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.5 }}
          >
            <h2>
              Go from first wire
              <br />
              to working robot
            </h2>
            <p>
              Textbooks explain formulas. BOSOQ lets you connect circuits,
              assemble 3D joints, and prove your robot works under real physics
              constraints before touching hardware.
            </p>
            <div className="av-iso-ctas">
              <GlossPillButton href="/signup">Start for free</GlossPillButton>
              <Link href="/catalog" className="av-outline-pill">
                See how labs work
              </Link>
            </div>
          </motion.div>

          <div className="av-iso-visual" aria-hidden="true">
            {/* Subtle Isometric Grid + 4 Stacked Wireframe Planes */}
            <svg
              className="av-iso-svg"
              viewBox="0 0 540 380"
              fill="none"
            >
              {/* Faint background isometric floor grid */}
              <g stroke="#f1f2f5" strokeWidth="1">
                {[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => (
                  <line
                    key={`a-${i}`}
                    x1={90 + i * 28}
                    y1={280 - i * 16}
                    x2={310 + i * 28}
                    y2={152 - i * 16}
                  />
                ))}
                {[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => (
                  <line
                    key={`b-${i}`}
                    x1={230 + i * 28}
                    y1={108 + i * 16}
                    x2={450 + i * 28}
                    y2={236 + i * 16}
                  />
                ))}
              </g>

              {/* Vertical dashed structural corner guides */}
              <g stroke="#18181b" strokeWidth="1" strokeOpacity="0.32">
                <line x1="270" y1="68" x2="270" y2="200" strokeDasharray="3 3" />
                <line x1="142" y1="142" x2="142" y2="274" />
                <line x1="398" y1="142" x2="398" y2="274" />
                <line x1="270" y1="216" x2="270" y2="348" />
              </g>

              {/* 4 Stacked Isometric Wireframe Planes with gentle staggered hover float */}
              {[132, 88, 44, 0].map((offsetY, idx) => (
                <motion.g
                  key={offsetY}
                  animate={{ y: [0, -3.5 - idx * 0.6, 0] }}
                  transition={{
                    duration: 5 + idx * 0.4,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                >
                  <polygon
                    points={`270,${68 + offsetY} 398,${142 + offsetY} 270,${216 + offsetY} 142,${142 + offsetY}`}
                    fill={idx === 3 ? "rgba(255,255,255,0.88)" : "rgba(255,255,255,0.42)"}
                    stroke="#18181b"
                    strokeWidth={idx === 3 ? "1.35" : "1.05"}
                  />
                  {/* Corner vertex dots */}
                  <circle cx="270" cy={68 + offsetY} r="2.2" fill="#18181b" />
                  <circle cx="398" cy={142 + offsetY} r="2.2" fill="#18181b" />
                  <circle cx="270" cy={216 + offsetY} r="2.2" fill="#18181b" />
                  <circle cx="142" cy={142 + offsetY} r="2.2" fill="#18181b" />
                </motion.g>
              ))}

              {/* Center BOSOQ eyes emblem resting flat on top isometric layer */}
              <motion.g
                animate={{ y: [0, -5.3, 0] }}
                transition={{ duration: 6.2, repeat: Infinity, ease: "easeInOut" }}
              >
                <g transform="translate(270, 142) scale(1, 0.58) rotate(-45) translate(-28, -21)">
                  <rect
                    x="0"
                    y="0"
                    width="56"
                    height="42"
                    rx="21"
                    stroke="#09090b"
                    strokeWidth="6.5"
                    fill="none"
                  />
                  <rect x="19" y="13" width="5.5" height="15" rx="2.75" fill="#09090b" />
                  <rect x="31.5" y="13" width="5.5" height="15" rx="2.75" fill="#09090b" />
                </g>
              </motion.g>
            </svg>

            {/* Floating Callout Bubble 1 (Top Right) */}
            <motion.div
              className="av-iso-bubble is-top-right"
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
            >
              <span className="av-bubble-avatar">A</span>
              <p>
                <strong>Aarav</strong> how do I keep my 5V LED safe from
                overcurrent?
              </p>
            </motion.div>

            {/* Floating Callout Bubble 2 (Mid Left) */}
            <motion.div
              className="av-iso-bubble is-mid-left"
              animate={{ y: [0, 5, 0] }}
              transition={{
                duration: 6,
                delay: 0.6,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            >
              <span className="av-bubble-dark-icon">
                <BosoqEyesMark size={14} color="#ffffff" />
              </span>
              <p>
                <strong>BOSOQ.</strong> Add a 330 Ω series resistor to hold load
                current right near 9.1 mA.
              </p>
            </motion.div>
          </div>
        </div>

        {/* Bottom 4 Metric Bento Cards */}
        <div className="av-metrics-grid">
          {/* Card 1 */}
          <motion.article
            className="av-metric-card"
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.45 }}
          >
            <div className="av-metric-preview">
              <div className="av-metric-engines">
                {ENGINE_ICONS.map((k) => (
                  <span key={k} className="av-engine-wrap">
                    <ModuleIconTile kind={k} size="sm" />
                    <span className="av-engine-chk">
                      <Check size={8} strokeWidth={3.5} />
                    </span>
                  </span>
                ))}
              </div>
              <span className="av-metric-note">Verified live in browser</span>
            </div>
            <div className="av-metric-body">
              <strong>15</strong>
              <p>Structured robotics chapters in the roadmap</p>
            </div>
          </motion.article>

          {/* Card 2 */}
          <motion.article
            className="av-metric-card"
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.45, delay: 0.07 }}
          >
            <div className="av-metric-preview av-metric-queries">
              <span>
                <Search size={11} /> series led circuit protection
              </span>
              <span>
                <Search size={11} /> scara inverse kinematics
              </span>
              <span>
                <Search size={11} /> 4-wheel differential drive
              </span>
              <span className="av-metric-query-fade">
                <Search size={11} />
              </span>
            </div>
            <div className="av-metric-body">
              <strong>300</strong>
              <p>Physics ticks verified per second</p>
            </div>
          </motion.article>

          {/* Card 3 */}
          <motion.article
            className="av-metric-card"
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.45, delay: 0.14 }}
          >
            <div className="av-metric-preview av-metric-timeline">
              <div className="av-tl-line">
                <span className="av-tl-dot is-black" />
                <motion.span
                  className="av-tl-bar"
                  initial={{ scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                />
                <span className="av-tl-dot is-green" />
              </div>
              <div className="av-tl-labels">
                <div>
                  <strong>Wired</strong>
                  <span>Step 01</span>
                </div>
                <div className="is-right">
                  <strong>Verified</strong>
                  <span className="is-green">10/10 sorted</span>
                </div>
              </div>
            </div>
            <div className="av-metric-body">
              <strong>
                1.1<small>s</small>
              </strong>
              <p>Mean detect-to-release time in Ch. 01</p>
            </div>
          </motion.article>

          {/* Card 4 */}
          <motion.article
            className="av-metric-card"
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.45, delay: 0.21 }}
          >
            <div className="av-metric-preview av-metric-checklist">
              <div>
                <span className="av-green-chk">
                  <Check size={10} strokeWidth={3} />
                </span>
                <span>Create free account</span>
              </div>
              <div>
                <span className="av-green-chk">
                  <Check size={10} strokeWidth={3} />
                </span>
                <span>Open Chapter 01 lab</span>
              </div>
              <div>
                <span className="av-green-chk">
                  <Check size={10} strokeWidth={3} />
                </span>
                <span>Run your first build</span>
              </div>
            </div>
            <div className="av-metric-body">
              <strong>
                <small className="av-prefix">Under </small>2<small> min</small>
              </strong>
              <p>To start building, with nothing to install</p>
            </div>
          </motion.article>
        </div>
      </div>
    </section>
  );
}

